import asyncio
import json
import subprocess
from pathlib import Path
import edge_tts

SENTENCES = [
    ("Tháng bảy năm 1518, một người phụ nữ bước ra con phố đá ở Strasbourg, và bắt đầu nhảy múa không ngừng nghỉ suốt sáu ngày liền.", "Tháng bảy năm 1518, một người phụ nữ bước ra con phố đá ở Strasbourg, và bắt đầu nhảy múa không ngừng nghỉ suốt sáu ngày liền."),
    ("Không có nhạc. Không ai ép buộc. Nhưng chỉ một tuần sau, hơn ba mươi người khác cũng bị cuốn theo, rồi lên tới hàng trăm người.", "Không có nhạc. Không ai ép buộc. Nhưng chỉ một tuần sau, hơn ba mươi người khác cũng bị cuốn theo, rồi lên tới hàng trăm người."),
    ("Thay vì ngăn lại, hội đồng thành phố lại đưa ra quyết định điên rồ nhất lịch sử.", "Thay vì ngăn lại, hội đồng thành phố lại đưa ra quyết định điên rồ nhất lịch sử."),
    ("Họ dựng hẳn sân khấu gỗ, thuê nhạc công thổi sáo đánh trống, để cả đám đông nhảy cho hết bệnh.", "Họ dựng hẳn sân khấu gỗ, thuê nhạc công thổi sáo đánh trống, để cả đám đông nhảy cho hết bệnh."),
    ("Kết quả là thảm họa. Đám đông ngày càng điên cuồng đến kiệt sức giữa đêm rực lửa.", "Kết quả là thảm họa. Đám đông ngày càng điên cuồng đến kiệt sức giữa đêm rực lửa."),
    ("Suốt năm trăm năm, giới khoa học tranh cãi: do nấm cựa gà gây ảo giác trong bánh mì lúa mạch, hay do cơn cuồng loạn tập thể sau nhiều năm đói kém?", "Suốt năm trăm năm, giới khoa học tranh cãi: do nấm cựa gà gây ảo giác trong bánh mì lúa mạch, hay do cơn cuồng loạn tập thể sau nhiều năm đói kém?"),
    ("Cuối cùng, chính quyền phải cấm nhạc, đưa họ lên đền thờ cầu nguyện, và dịch nhảy múa bí ẩn biến mất, không để lại một lời giải đáp.", "Cuối cùng, chính quyền phải cấm nhạc, đưa họ lên đền thờ cầu nguyện, và dịch nhảy múa bí ẩn biến mất, không để lại một lời giải đáp."),
]

VOICE = "vi-VN-NamMinhNeural"
RATE = "+6%"

def probe_duration(path: Path) -> float:
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(path)
    ]).decode().strip()
    return float(out)

async def main():
    out_dir = Path(r"C:\Users\ASUS\.gemini\antigravity\scratch\docu-baroque-3d-vi\assets\audio")
    out_dir.mkdir(parents=True, exist_ok=True)
    tmp_dir = out_dir / "parts"
    tmp_dir.mkdir(exist_ok=True)

    all_words = []
    part_paths = []
    cursor = 0.0

    for idx, (spoken, _display) in enumerate(SENTENCES):
        p = tmp_dir / f"part_{idx:02d}.mp3"
        clean_text = spoken.replace(":", ",")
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
            raise RuntimeError(f"Failed part {idx}")
        dur = probe_duration(p)
        all_words.extend(part_words)
        part_paths.append(p)
        print(f"Part {idx}: {cursor:5.2f}s -> {cursor+dur:5.2f}s ({len(part_words)} words)")
        cursor += dur
        await asyncio.sleep(0.35)

    # Concatenate parts cleanly with ffmpeg
    concat_file = tmp_dir / "list.txt"
    concat_file.write_text("\n".join(f"file '{p.as_posix()}'" for p in part_paths), encoding="utf-8")
    final_mp3 = out_dir / "narration_1518.mp3"
    subprocess.check_call([
        "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_file),
        "-c", "copy", str(final_mp3)
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    # Group into crisp 2-3 word Vietnamese pop captions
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
    payload = {
        "title": "Dịch Nhảy Múa Năm 1518 — Strasbourg",
        "source": "Historical Documentary (Strasbourg 1518 Chronicles / John Waller)",
        "voice": VOICE,
        "duration": total_duration,
        "words": all_words,
        "captions": captions,
    }
    json_path = out_dir / "timings_1518.json"
    json_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"DONE: {final_mp3} ({final_mp3.stat().st_size} bytes), {len(all_words)} words, total {total_duration}s")

if __name__ == "__main__":
    asyncio.run(main())
