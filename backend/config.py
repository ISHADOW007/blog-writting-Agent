# Central place for file-system paths and filename validation used by the API.
from pathlib import Path
import re

BASE_DIR = Path(__file__).resolve().parent.parent
IMAGES_DIR = BASE_DIR / "images"
IMAGES_DIR.mkdir(exist_ok=True)
FILENAME_RE = re.compile(r"^[\w.\- ]+\.md$")
