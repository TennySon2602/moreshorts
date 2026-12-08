"""
Anti-Duplicate Documentary Shorts Script Generator.

Guarantees every generated episode is 100% unique by enforcing 3 checks against
`history/produced_episodes.json`:
  1. Never reuses any produced `topic_id` or `slug`.
  2. Computes SHA-256 script fingerprint to block exact duplicates.
  3. Computes 3-gram Jaccard similarity (< 0.18 threshold) across all past
     episodes so opening hooks and scripts never repeat phrasing or angles.

Modes:
  - With GEMINI_API_KEY env var: Generates a brand-new Vietnamese documentary
    script via Gemini 2.5 Flash using the next unused topic in `episodes/topic_pool.json`
    (or invents a brand-new obscure true documentary once the pool is exhausted).
  - Without API key (Zero-Cost Queue Mode): Pulls the next unused pre-authored
    episode from `episodes/queue/*.json`.

Usage:
  python scripts/generate_unique_episode.py [--dry-run] [--topic-slug SLUG]
"""
import argparse
import hashlib
import json
import os
import re
import sys
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HISTORY_PATH = ROOT / "history" / "produced_episodes.json"
POOL_PATH = ROOT / "episodes" / "topic_pool.json"
QUEUE_DIR = ROOT / "episodes" / "queue"
EPISODES_DIR = ROOT / "episodes"


def normalize_text(text: str) -> str:
    text = text.lower().strip()
    text = re.sub(r"[^\w\sàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def extract_ngrams(text: str, n: int = 3) -> set[str]:
    toks = normalize_text(text).split()
    if len(toks) < n:
        return set(toks)
    return {" ".join(toks[i : i + n]) for i in range(len(toks) - n + 1)}


def jaccard(a: set[str], b: set[str]) -> float:
    if not a or not b:
        return 0.0
    return len(a & b) / max(1, len(a | b))


def sha256_script(sentences: list[str]) -> str:
    joined = normalize_text(" ".join(sentences))
    return hashlib.sha256(joined.encode("utf-8")).hexdigest()[:32]


def load_history() -> dict:
    if HISTORY_PATH.exists():
        return json.loads(HISTORY_PATH.read_text(encoding="utf-8"))
    return {"version": 1, "episodes": []}


def save_history(history: dict):
    HISTORY_PATH.parent.mkdir(parents=True, exist_ok=True)
    HISTORY_PATH.write_text(json.dumps(history, indent=2, ensure_ascii=False), encoding="utf-8")


def verify_uniqueness(candidate: dict, history: dict, max_similarity: float = 0.18) -> tuple[bool, str]:
    used_ids = {e.get("topic_id") for e in history["episodes"]}
    used_slugs = {e.get("slug") for e in history["episodes"]}
    used_hashes = {e.get("script_sha256") for e in history["episodes"]}

    if candidate.get("topic_id") in used_ids:
        return False, f"Duplicate topic_id: {candidate.get('topic_id')}"
    if candidate.get("slug") in used_slugs:
        return False, f"Duplicate slug: {candidate.get('slug')}"

    full_script = " ".join(candidate.get("sentences", []))
    h = sha256_script(candidate.get("sentences", []))
    if h in used_hashes:
        return False, f"Duplicate script hash: {h}"

    cand_ngrams = extract_ngrams(full_script, 3)
    for past in history["episodes"]:
        past_text = past.get("title_vi", "") + " " + " ".join(past.get("tokens_sample", []))
        past_ep_file = EPISODES_DIR / past.get("slug", "") / "episode.json"
        if past_ep_file.exists():
            past_ep = json.loads(past_ep_file.read_text(encoding="utf-8"))
            past_text += " " + " ".join(past_ep.get("sentences", []))
        sim = jaccard(cand_ngrams, extract_ngrams(past_text, 3))
        if sim >= max_similarity:
            return False, f"Script too similar ({sim:.2%}) to past episode '{past.get('slug')}'"

    return True, h


def generate_via_gemini(topic: dict | None, history: dict, api_key: str) -> dict:
    past_titles = [f"- {e['title_vi']} ({e['slug']})" for e in history["episodes"]]
    forbidden_block = "\n".join(past_titles) if past_titles else "(none yet)"

    topic_instruction = (
        f"Chủ đề phim tài liệu có thật được chọn: {topic['title_vi']} — {topic['source_doc']} ({topic['era']}).\n"
        f"Góc khai thác: {topic['hook_angle']}\n"
        f"Dùng đúng topic_id='{topic['id']}' và slug='{topic['slug']}'."
        if topic
        else (
            "Hãy tự chọn MỘT sự kiện có thật từ các phim tài liệu nổi tiếng đến ít nổi tiếng nhất trên thế giới "
            "(lịch sử, khoa học bí ẩn, hiện tượng y học, thảm họa kỳ lạ) HOÀN TOÀN KHÔNG TRÙNG với danh sách đã làm bên dưới. "
            "Tạo topic_id dạng 'doc-auto-XXX' và slug tiếng Anh viết thường gạch nối."
        )
    )

    prompt = f"""Bạn là biên kịch phim tài liệu ngắn (YouTube Shorts / TikTok) tiếng Việt phong cách Dark-Baroque huyền bí (như Lemmino / BBC Documentary).

{topic_instruction}

DANH SÁCH CHỦ ĐỀ ĐÃ LÀM (TUYỆT ĐỐI KHÔNG TRÙNG Ý TƯỞNG, KHÔNG LẶP CÂU MỞ ĐẦU):
{forbidden_block}

YÊU CẦU KỊCH BẢN (CHỈ TRẢ VỀ JSON HỢP LỆ, KHÔNG MARKDOWN):
- Đúng 7 câu Tiếng Việt cô đọng, giàu hình ảnh, tổng 135–175 từ (~45–52 giây đọc).
- Câu 1: Hook 3 giây đầu gây tò mò cực mạnh bằng mốc thời gian + sự kiện thật nghịch lý.
- Câu 2–3: Diễn biến leo thang & chi tiết bất thường từ nhân chứng / tư liệu.
- Câu 4–5: Cao trào hoặc sai lầm khó tin của nhân vật / chính quyền.
- Câu 6: Hai giả thuyết khoa học/lịch sử tranh cãi.
- Câu 7: Cái kết ám ảnh, đọng lại câu hỏi mở (KHÔNG kêu gọi like/subscribe).

Định dạng JSON bắt buộc:
{{
  "topic_id": "...",
  "slug": "...",
  "title_vi": "Tiêu đề ngắn dưới 48 ký tự",
  "tag_vi": "📜 Phim Tài Liệu Có Thật · NĂM",
  "source_doc": "Tên phim tài liệu / nguồn tư liệu thật",
  "bgm": "assets/audio/bgm_mystery_strings.mp3",
  "board": {{
    "header": "HỒ SƠ LỊCH SỬ · NĂM",
    "subtitle": "ĐỊA DANH IN HOA",
    "theory1_title": "GIẢ THUYẾT 1 (NGẮN)",
    "theory1_line1": "Dòng mô tả 1 (<= 28 ký tự)",
    "theory1_line2": "Dòng mô tả 2 (<= 28 ký tự)",
    "theory2_title": "GIẢ THUYẾT 2 (NGẮN)",
    "theory2_line1": "Dòng mô tả 1 (<= 28 ký tự)",
    "theory2_line2": "Dòng mô tả 2 (<= 28 ký tự)",
    "stamp": "NĂM"
  }},
  "sentences": ["Câu 1...", "Câu 2...", "Câu 3...", "Câu 4...", "Câu 5...", "Câu 6...", "Câu 7..."]
}}"""

    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={api_key}"
    body = json.dumps({
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": 0.9,
            "responseMimeType": "application/json",
        },
    }).encode("utf-8")

    req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=45) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    raw_text = data["candidates"][0]["content"]["parts"][0]["text"].strip()
    raw_text = re.sub(r"^```json\s*|\s*```$", "", raw_text)
    return json.loads(raw_text)


def pick_next_from_queue(history: dict, requested_slug: str | None = None) -> dict | None:
    used_slugs = {e.get("slug") for e in history["episodes"]}
    used_ids = {e.get("topic_id") for e in history["episodes"]}
    if not QUEUE_DIR.exists():
        return None
    for path in sorted(QUEUE_DIR.glob("*.json")):
        ep = json.loads(path.read_text(encoding="utf-8"))
        if requested_slug and ep.get("slug") != requested_slug:
            continue
        if ep.get("slug") not in used_slugs and ep.get("topic_id") not in used_ids:
            return ep
    return None


def pick_next_topic_from_pool(history: dict, requested_slug: str | None = None) -> dict | None:
    if not POOL_PATH.exists():
        return None
    pool = json.loads(POOL_PATH.read_text(encoding="utf-8"))
    used_ids = {e.get("topic_id") for e in history["episodes"]}
    used_slugs = {e.get("slug") for e in history["episodes"]}
    for item in pool:
        if requested_slug and item.get("slug") != requested_slug:
            continue
        if item["id"] not in used_ids and item["slug"] not in used_slugs:
            return item
    return None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true", help="Validate next unique episode without writing history")
    parser.add_argument("--topic-slug", default=None, help="Optionally pick a specific unused topic slug")
    args = parser.parse_args()

    history = load_history()
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()

    candidate = None
    if api_key:
        topic = pick_next_topic_from_pool(history, args.topic_slug)
        for attempt in range(3):
            cand = generate_via_gemini(topic, history, api_key)
            ok, info = verify_uniqueness(cand, history)
            if ok:
                candidate = cand
                script_hash = info
                break
            print(f"[Anti-Duplicate] Attempt {attempt+1} rejected: {info}", file=sys.stderr)
    else:
        cand = pick_next_from_queue(history, args.topic_slug)
        if cand:
            ok, info = verify_uniqueness(cand, history)
            if not ok:
                raise SystemExit(f"Queued episode rejected by anti-duplicate check: {info}")
            candidate = cand
            script_hash = info
        else:
            raise SystemExit(
                "No unused episodes left in episodes/queue/ and GEMINI_API_KEY is not set. "
                "Add GEMINI_API_KEY secret (free tier at aistudio.google.com) to auto-generate endless unique scripts!"
            )

    if not candidate:
        raise SystemExit("Failed to produce a unique non-duplicate episode after 3 attempts.")

    slug = candidate["slug"]
    print(f"Selected unique episode: {slug} — {candidate['title_vi']} (hash={script_hash})")

    if args.dry_run:
        print("[Dry-Run] Uniqueness check PASSED. No files modified.")
        return

    ep_dir = EPISODES_DIR / slug
    ep_dir.mkdir(parents=True, exist_ok=True)
    ep_file = ep_dir / "episode.json"
    ep_file.write_text(json.dumps(candidate, indent=2, ensure_ascii=False), encoding="utf-8")

    # Log permanently into Anti-Duplicate Ledger
    sample_tokens = list(extract_ngrams(" ".join(candidate["sentences"]), 3))[:12]
    history["episodes"].append({
        "topic_id": candidate["topic_id"],
        "slug": slug,
        "title_vi": candidate["title_vi"],
        "script_sha256": script_hash,
        "tokens_sample": sample_tokens,
        "produced_at": datetime.now(timezone.utc).isoformat(),
        "status": "generated",
    })
    save_history(history)
    print(f"Saved {ep_file} and updated {HISTORY_PATH}")


if __name__ == "__main__":
    main()
