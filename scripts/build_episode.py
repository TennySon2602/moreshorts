"""
Builds the synced 30s ASMR Tech Foley soundtrack (`episode_sfx.mp3`) for an episode
and sets `episodes/active.json` so both `index.html` and headless MP4 rendering load it.

Usage:
  python scripts/build_episode.py --slug net-001-core-networking
  python scripts/build_episode.py --latest
"""
import argparse
import json
from pathlib import Path
from gen_sfx_track import generate_sfx_for_episode

ROOT = Path(__file__).resolve().parent.parent
EPISODES_DIR = ROOT / "episodes"
HISTORY_PATH = ROOT / "history" / "produced_episodes.json"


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
    ep_file = EPISODES_DIR / slug / "episode.json"
    if not ep_file.exists():
        raise SystemExit(f"Missing {ep_file}")

    mp3 = generate_sfx_for_episode(ep_file)
    ep = json.loads(ep_file.read_text(encoding="utf-8"))
    ep["audio"] = mp3.relative_to(ROOT).as_posix()
    ep_file.write_text(json.dumps(ep, indent=2, ensure_ascii=False), encoding="utf-8")

    active_file = EPISODES_DIR / "active.json"
    active_file.write_text(json.dumps(ep, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Activated 30s Networking Short: {slug} -> {active_file}")


if __name__ == "__main__":
    main()
