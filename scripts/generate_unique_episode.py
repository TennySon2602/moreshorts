"""
Anti-Duplicate 30-Second Computer Networking Shorts Generator.

Enforces 3-layer uniqueness against `history/produced_episodes.json`:
  1. Never reuses any produced `topic_id` or `slug`.
  2. Computes SHA-256 fingerprint across all 6 concepts & explanations.
  3. Checks 3-gram Jaccard similarity (< 0.18) AND concept overlap against past episodes
     so every 30-second networking video teaches distinct concepts!

Modes:
  - With GEMINI_API_KEY: Calls Gemini 2.5 Flash to create a brand-new 6-concept 30s
    Vietnamese Computer Networking Short from the next unused topic in `episodes/topic_pool.json`
    (or invents a brand-new CS Networking topic once the pool finishes).
  - Without API key: Pops the next unused episode from `episodes/queue/*.json`.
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

COLORS = ["#4da6ff", "#22d3ee", "#a855f7", "#f59e0b", "#34d399", "#10b981"]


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


def episode_text(ep: dict) -> str:
    parts = [ep.get("series_title", ""), ep.get("tagline", "")]
    for c in ep.get("concepts", []):
        parts.extend([c.get("name", ""), c.get("broken_text", ""), c.get("fixed_text", ""), c.get("short_desc", "")])
    return " ".join(parts)


def sha256_episode(ep: dict) -> str:
    return hashlib.sha256(normalize_text(episode_text(ep)).encode("utf-8")).hexdigest()[:32]


def load_history() -> dict:
    if HISTORY_PATH.exists():
        return json.loads(HISTORY_PATH.read_text(encoding="utf-8"))
    return {"version": 2, "domain": "computer-networking-30s", "episodes": []}


def save_history(history: dict):
    HISTORY_PATH.parent.mkdir(parents=True, exist_ok=True)
    HISTORY_PATH.write_text(json.dumps(history, indent=2, ensure_ascii=False), encoding="utf-8")


def verify_uniqueness(candidate: dict, history: dict, max_sim: float = 0.18) -> tuple[bool, str]:
    used_ids = {e.get("topic_id") for e in history["episodes"]}
    used_slugs = {e.get("slug") for e in history["episodes"]}
    used_hashes = {e.get("script_sha256") for e in history["episodes"]}

    if candidate.get("topic_id") in used_ids:
        return False, f"Duplicate topic_id: {candidate.get('topic_id')}"
    if candidate.get("slug") in used_slugs:
        return False, f"Duplicate slug: {candidate.get('slug')}"

    h = sha256_episode(candidate)
    if h in used_hashes:
        return False, f"Duplicate content hash: {h}"

    cand_ng = extract_ngrams(episode_text(candidate), 3)
    for past in history["episodes"]:
        past_file = EPISODES_DIR / past.get("slug", "") / "episode.json"
        if past_file.exists():
            past_ep = json.loads(past_file.read_text(encoding="utf-8"))
            sim = jaccard(cand_ng, extract_ngrams(episode_text(past_ep), 3))
            if sim >= max_sim:
                return False, f"Too similar ({sim:.1%}) to '{past.get('slug')}'"

    return True, h


def generate_via_gemini(topic: dict | None, history: dict, api_key: str) -> dict:
    past_list = "\n".join(
        f"- {e['series_title']} ({', '.join(e.get('concepts', []))})"
        for e in history["episodes"]
    ) or "(none)"

    topic_hint = (
        f"Chủ đề Mạng Máy Tính được chọn: {topic['series_title']} (trọng tâm: {topic['focus']}). "
        f"Dùng topic_id='{topic['id']}' và slug='{topic['slug']}'."
        if topic
        else "Tự chọn MỘT chủ đề học tập Mạng Máy Tính hoàn toàn mới chưa có trong danh sách đã làm, đặt topic_id='net-auto-XXX' và slug viết thường gạch nối."
    )

    prompt = f"""Bạn là giảng viên Mạng Máy Tính & đạo diễn video YouTube Shorts 30 giây phong cách isometric 3D 'Every concept exists because something broke'.

{topic_hint}

CÁC TẬP ĐÃ LÀM (TUYỆT ĐỐI KHÔNG TRÙNG CHỦ ĐỀ HOẶC LẶP LẠI KHÁI NIỆM):
{past_list}

CHỈ TRẢ VỀ JSON HỢP LỆ (không markdown) với ĐÚNG 6 KHÁI NIỆM nối tiếp nhau theo cấu trúc SỰ CỐ (đỏ) → GIẢI PHÁP (xanh):
- Mỗi `broken_text` và `fixed_text` là 1 câu Tiếng Việt siêu ngắn gọn (<= 46 ký tự), dễ hiểu tức thì trong 1.8 giây.
- `short_desc` <= 28 ký tự cho bảng tổng kết cuối video.
- `m1_label`, `m1_val`, `m2_label`, `m2_broken`, `m2_fixed`, `pill_broken`, `pill_fixed` cực ngắn gọn (<= 13 ký tự).

Mẫu JSON bắt buộc:
{{
  "topic_id": "...",
  "slug": "...",
  "handle": "@moreshorts.net",
  "series_title": "TIÊU ĐỀ IN HOA NGẮN",
  "tagline": "CÂU CHỐT IN HOA NGẮN",
  "duration": 30.0,
  "concept_duration": 4.2,
  "broken_duration": 1.75,
  "concepts": [
    {{
      "id": 1,
      "name": "TÊN KHÁI NIỆM",
      "color": "#4da6ff",
      "broken_text": "...",
      "fixed_text": "...",
      "short_desc": "...",
      "m1_label": "...",
      "m1_val": "...",
      "m2_label": "...",
      "m2_broken": "...",
      "m2_fixed": "...",
      "pill_broken": "...",
      "pill_fixed": "..."
    }}
  ]
}}"""

    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={api_key}"
    body = json.dumps({
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.85, "responseMimeType": "application/json"},
    }).encode("utf-8")
    req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=45) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    raw = re.sub(r"^```json\s*|\s*```$", "", data["candidates"][0]["content"]["parts"][0]["text"].strip())
    ep = json.loads(raw)
    # Enforce consistent 6-color palette & 30s timing
    ep["duration"] = 30.0
    ep["concept_duration"] = 4.2
    ep["broken_duration"] = 1.75
    for idx, c in enumerate(ep["concepts"][:6]):
        c["id"] = idx + 1
        c["color"] = COLORS[idx % len(COLORS)]
    ep["concepts"] = ep["concepts"][:6]
    return ep


def pick_next_from_queue(history: dict, req_slug: str | None = None) -> dict | None:
    used_slugs = {e.get("slug") for e in history["episodes"]}
    used_ids = {e.get("topic_id") for e in history["episodes"]}
    if not QUEUE_DIR.exists():
        return None
    for path in sorted(QUEUE_DIR.glob("*.json")):
        ep = json.loads(path.read_text(encoding="utf-8"))
        if req_slug and ep.get("slug") != req_slug:
            continue
        if ep.get("slug") not in used_slugs and ep.get("topic_id") not in used_ids:
            return ep
    return None


def pick_next_topic_from_pool(history: dict, req_slug: str | None = None) -> dict | None:
    if not POOL_PATH.exists():
        return None
    pool = json.loads(POOL_PATH.read_text(encoding="utf-8"))
    used_ids = {e.get("topic_id") for e in history["episodes"]}
    used_slugs = {e.get("slug") for e in history["episodes"]}
    for item in pool:
        if req_slug and item.get("slug") != req_slug:
            continue
        if item["id"] not in used_ids and item["slug"] not in used_slugs:
            return item
    return None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--topic-slug", default=None)
    args = parser.parse_args()

    history = load_history()
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    candidate = None
    script_hash = ""

    if api_key:
        topic = pick_next_topic_from_pool(history, args.topic_slug)
        for attempt in range(3):
            cand = generate_via_gemini(topic, history, api_key)
            ok, info = verify_uniqueness(cand, history)
            if ok:
                candidate, script_hash = cand, info
                break
            print(f"[Anti-Duplicate] Attempt {attempt+1} rejected: {info}", file=sys.stderr)
    else:
        cand = pick_next_from_queue(history, args.topic_slug)
        if cand:
            ok, info = verify_uniqueness(cand, history)
            if not ok:
                raise SystemExit(f"Queued episode rejected: {info}")
            candidate, script_hash = cand, info
        else:
            raise SystemExit("No unused episodes in episodes/queue/ and GEMINI_API_KEY not set.")

    if not candidate:
        raise SystemExit("Failed to generate a unique non-duplicate episode.")

    slug = candidate["slug"]
    print(f"Selected unique 30s Networking Short: {slug} — {candidate['series_title']} (hash={script_hash})")

    if args.dry_run:
        print("[Dry-Run] Anti-duplicate check PASSED.")
        return

    ep_dir = EPISODES_DIR / slug
    ep_dir.mkdir(parents=True, exist_ok=True)
    ep_file = ep_dir / "episode.json"
    ep_file.write_text(json.dumps(candidate, indent=2, ensure_ascii=False), encoding="utf-8")

    history["episodes"].append({
        "topic_id": candidate["topic_id"],
        "slug": slug,
        "series_title": candidate["series_title"],
        "script_sha256": script_hash,
        "concepts": [c["name"] for c in candidate.get("concepts", [])],
        "produced_at": datetime.now(timezone.utc).isoformat(),
        "status": "generated",
    })
    save_history(history)
    print(f"Saved {ep_file} and logged in {HISTORY_PATH}")


if __name__ == "__main__":
    main()
