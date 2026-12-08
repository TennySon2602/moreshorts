"""
Muxes an exported WebM video with the Vietnamese narration MP3 + "Hồ Sơ Huyền Bí"
documentary BGM (with broadcast sidechain auto-ducking) and burns crisp SRT subtitles
into a final TikTok / YouTube Shorts-ready 1080x1920 MP4 (H.264 + AAC).

Usage:
  python scripts/mux_mp4.py path/to/strasbourg-1518-baroque-3d-short.webm
"""
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AUDIO_DIR = ROOT / "assets" / "audio"
OUT_DIR = ROOT / "out"


def sec_to_srt(s: float) -> str:
    ms = int(round(s * 1000))
    hh, rem = divmod(ms, 3600_000)
    mm, rem = divmod(rem, 60_000)
    ss, ms = divmod(rem, 1000)
    return f"{hh:02d}:{mm:02d}:{ss:02d},{ms:03d}"


def build_srt(timings_path: Path, srt_path: Path):
    data = json.loads(timings_path.read_text(encoding="utf-8"))
    lines = []
    for idx, cap in enumerate(data["captions"], start=1):
        lines.append(f"{idx}\n{sec_to_srt(cap['start'])} --> {sec_to_srt(cap['end'])}\n{cap['text']}\n")
    srt_path.write_text("\n".join(lines), encoding="utf-8")


def main():
    if len(sys.argv) < 2:
        print("Usage: python scripts/mux_mp4.py <recorded_video.webm>")
        sys.exit(1)

    webm = Path(sys.argv[1]).resolve()
    OUT_DIR.mkdir(exist_ok=True)
    narration = AUDIO_DIR / "narration_1518.mp3"
    bgm = AUDIO_DIR / "bgm_mystery_strings.mp3"
    timings = AUDIO_DIR / "timings_1518.json"
    srt = OUT_DIR / "captions_vi.srt"
    out_mp4 = OUT_DIR / "strasbourg_1518_final.mp4"

    build_srt(timings, srt)

    # Mix narration + "Hồ Sơ Huyền Bí" BGM with smooth broadcast sidechain auto-ducking
    srt_escaped = str(srt).replace("\\", "/").replace(":", "\\:")
    vf = (
        f"scale=1080:1920:force_original_aspect_ratio=decrease,"
        f"pad=1080:1920:(ow-iw)/2:(oh-ih)/2,"
        f"subtitles='{srt_escaped}':force_style='FontName=Arial Black,FontSize=20,"
        f"PrimaryColour=&H00D9F4FF,OutlineColour=&H000A0814,BorderStyle=1,Outline=3,Shadow=2,Alignment=2,MarginV=120'"
    )
    af = (
        "[2:a]volume=0.30,aloop=loop=-1:size=2e+09[bgm];"
        "[1:a]asplit=2[voice][voice_sc];"
        "[bgm][voice_sc]sidechaincompress=threshold=0.025:ratio=4:attack=35:release=320[bgm_ducked];"
        "[voice][bgm_ducked]amix=inputs=2:duration=first:dropout_transition=2,loudnorm=I=-14:TP=-1.5:LRA=8[aout]"
    )

    cmd = [
        "ffmpeg", "-y",
        "-i", str(webm),
        "-i", str(narration),
        "-i", str(bgm),
        "-vf", vf,
        "-filter_complex", af,
        "-map", "0:v:0",
        "-map", "[aout]",
        "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k",
        "-shortest",
        str(out_mp4),
    ]
    subprocess.check_call(cmd)
    print(f"Exported final Shorts MP4: {out_mp4}")


if __name__ == "__main__":
    main()
