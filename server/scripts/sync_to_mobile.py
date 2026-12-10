"""Copy server/app/data/words.json and tips.json into mobile/src/data/."""

from pathlib import Path
import shutil
import sys

SERVER_ROOT = Path(__file__).resolve().parent.parent
REPO_ROOT = SERVER_ROOT.parent
SERVER_DATA_DIR = SERVER_ROOT / "app" / "data"
MOBILE_DATA_DIR = REPO_ROOT / "mobile" / "src" / "data"

FILES_TO_SYNC = ("words.json", "tips.json")


def sync_to_mobile() -> int:
    """Copy canonical server JSON catalogs to the mobile app data folder."""
    MOBILE_DATA_DIR.mkdir(parents=True, exist_ok=True)

    for filename in FILES_TO_SYNC:
        src = SERVER_DATA_DIR / filename
        dst = MOBILE_DATA_DIR / filename
        if not src.exists():
            print(f"Error: missing source file {src}", file=sys.stderr)
            return 1
        shutil.copy2(src, dst)
        print(f"Synced {src} -> {dst}")

    return 0


if __name__ == "__main__":
    sys.exit(sync_to_mobile())
