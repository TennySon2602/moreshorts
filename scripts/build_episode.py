"""
Builds Vietnamese Edge-TTS voiceover, word-level timings, locked documentary BGM
("Hồ Sơ Huyền Bí"), and sets `episodes/active.json` for any episode slug.

Usage:
  python scripts/build_episode.py --slug strasbourg-1518
  python scripts/build_episode.py --latest
"""
import argparse
import asyncio
import json
import subprocess
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
EPISODES_DIR = ROOT / "episodes"
HISTORY_PATH = ROOT / "history" / "produced_episodes.json"
VOICE = "vi-VN-NamMinhNeural"
RATE = "+6%"


def probe_duration(path: Path) -> float:
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(path)
    ]).decode().strip()
    return float(out)


async def build_audio(episode: dict, ep_dir: Path) -> tuple[Path, Path, list[tuple[float, float]]]:
    tmp_dir = ep_dir / "_parts"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    all_words = []
    part_paths = []
    part_ranges = []
    cursor = 0.0

    for idx, sentence in enumerate(episode["sentences"]):
        p = tmp_dir / f"part_{idx:02d}.mp3"
        clean_text = sentence.replace(":", ",")
        part_words = []
        for attempt in range(4):
            try:
                part_words = []
                comm = edge_tts.Communicate(clean_text, VOICE, rate=RATE, boundary="WordBoundary")
                with open(p, "wb") as f:
                    async for chunk in comm.stream():
                        if chunk["type"] == "audio":
                            f.write(chunk["data"])
                        elif chunk["type"] == "WordBoundary":
                            st = cursor + chunk["offset"] / 10_000_000.0
                            du = chunk["duration"] / 10_000_000.0
                            part_words.append({
                                "word": chunk["text"],
                                "start": round(st, 3),
                                "end": round(st + du, 3),
                            })
                if part_words:
                    break
            except Exception as e:
                print(f"Part {idx} attempt {attempt+1} failed: {e}")
                await asyncio.sleep(1.2)
        if not part_words:
            raise RuntimeError(f"TTS failed on sentence {idx}")
        dur = probe_duration(p)
        part_ranges.append((round(cursor, 3), round(cursor + dur, 3)))
        all_words.extend(part_words)
        part_paths.append(p)
        cursor += dur
        await asyncio.sleep(0.3)

    concat_file = tmp_dir / "list.txt"
    concat_file.write_text("\n".join(f"file '{p.as_posix()}'" for p in part_paths), encoding="utf-8")
    final_mp3 = ep_dir / "narration.mp3"
    subprocess.check_call([
        "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_file),
        "-c", "copy", str(final_mp3)
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    # Cleanup temp parts
    for p in part_paths:
        p.unlink(missing_ok=True)
    concat_file.unlink(missing_ok=True)
    tmp_dir.rmdir()

    # Build crisp 2-3 word Vietnamese pop captions
    captions = []
    i = 0
    while i < len(all_words):
        chunk_words = [all_words[i]]
        j = i + 1
        while j < len(all_words) and len(chunk_words) < 3:
            prev = chunk_words[-1]
            nxt = all_words[j]
            combined = " ".join(w["word"] for w in chunk_words) + " " + nxt["word"]
            if (
                prev["word"].endswith((".", "!", "?", ","))
                or (nxt["start"] - prev["end"]) > 0.25
                or len(combined) > 16
            ):
                break
            chunk_words.append(nxt)
            j += 1
        captions.append({
            "text": " ".join(w["word"] for w in chunk_words),
            "start": chunk_words[0]["start"],
            "end": chunk_words[-1]["end"],
        })
        i = j

    total_duration = round(cursor + 1.8, 3)
    timings_path = ep_dir / "timings.json"
    timings_path.write_text(json.dumps({
        "title": episode["title_vi"],
        "source": episode.get("source_doc", ""),
        "voice": VOICE,
        "duration": total_duration,
        "shot_ranges": part_ranges,
        "words": all_words,
        "captions": captions,
    }, indent=2, ensure_ascii=False), encoding="utf-8")

    return final_mp3, timings_path, part_ranges


def resolve_slug(args) -> str:
    if args.slug:
        return args.slug
    history = json.loads(HISTORY_PATH.read_text(encoding="utf-8"))
    if not history["episodes"]:
        raise SystemExit("No episodes found in history/produced_episodes.json")
    return history["episodes"][-1]["slug"]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--slug", default=None)
    parser.add_argument("--latest", action="store_true")
    args = parser.parse_args()

    slug = resolve_slug(args)
    ep_dir = EPISODES_DIR / slug
    ep_file = ep_dir / "episode.json"
    if not ep_file.exists():
        raise SystemExit(f"Missing {ep_file}")

    episode = json.loads(ep_file.read_text(encoding="utf-8"))

    # Ensure locked documentary BGM exists
    bgm_path = ROOT / "assets" / "audio" / "bgm_mystery_strings.mp3"
    if not bgm_path.exists():
        print("Generating locked documentary BGM: bgm_mystery_strings.mp3 ...")
        subprocess.check_call(["python", str(ROOT / "scripts" / "gen_bgm_docu.py")])

    # Reuse existing narration if already built for this episode
    audio_rel = episode.get("audio")
    timings_rel = episode.get("timings")
    if not audio_rel or not (ROOT / audio_rel).exists():
        mp3, tim, ranges = asyncio.run(build_audio(episode, ep_dir))
        episode["audio"] = mp3.relative_to(ROOT).as_posix()
        episode["timings"] = tim.relative_to(ROOT).as_posix()
        episode["shot_ranges"] = ranges
        ep_file.write_text(json.dumps(episode, indent=2, ensure_ascii=False), encoding="utf-8")

    active_file = EPISODES_DIR / "active.json"
    active_file.write_text(json.dumps(episode, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Active episode ready: {slug} -> {active_file}")


if __name__ == "__main__":
    main()
