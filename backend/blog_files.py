from __future__ import annotations

import re
import zipfile
from datetime import datetime
from io import BytesIO
from pathlib import Path
from typing import List, Optional

from .config import BASE_DIR
from .schemas import BlogSummary


# File helpers are separated so switching from filesystem storage to a database later
# only affects one place instead of every route.
def safe_slug(title: str) -> str:
    value = title.strip().lower()
    value = re.sub(r"[^a-z0-9 _-]+", "", value)
    value = re.sub(r"\s+", "_", value).strip("_")
    return value or "blog"


def list_past_blogs() -> List[Path]:
    # Today we treat generated markdown files in the project folder as the "blog archive".
    files = [path for path in BASE_DIR.glob("*.md") if path.is_file()]
    files.sort(key=lambda path: path.stat().st_mtime, reverse=True)
    return files


def read_md_file(path: Path) -> str:
    return path.read_text(encoding="utf-8", errors="replace")


def extract_title_from_md(md: str, fallback: str) -> str:
    for line in md.splitlines():
        if line.startswith("# "):
            title = line[2:].strip()
            return title or fallback
    return fallback


def bundle_zip(md_text: str, md_filename: str, images_dir: Path) -> bytes:
    # Bundle the markdown and any generated local images into a single export artifact.
    buffer = BytesIO()
    with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        archive.writestr(md_filename, md_text.encode("utf-8"))
        if images_dir.exists() and images_dir.is_dir():
            for file_path in images_dir.rglob("*"):
                if file_path.is_file():
                    archive.write(file_path, arcname=str(file_path.relative_to(BASE_DIR)))
    return buffer.getvalue()


def images_zip(images_dir: Path) -> Optional[bytes]:
    # This supports the separate "download images" action in the UI.
    if not images_dir.exists() or not images_dir.is_dir():
        return None

    buffer = BytesIO()
    with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for file_path in images_dir.rglob("*"):
            if file_path.is_file():
                archive.write(file_path, arcname=str(file_path.relative_to(BASE_DIR)))
    return buffer.getvalue()


def build_blog_summaries() -> List[BlogSummary]:
    # The sidebar only needs lightweight metadata, not the full markdown body.
    items: List[BlogSummary] = []
    for path in list_past_blogs():
        md_text = read_md_file(path)
        items.append(
            BlogSummary(
                filename=path.name,
                title=extract_title_from_md(md_text, path.stem),
                modified_at=datetime.fromtimestamp(path.stat().st_mtime).isoformat(),
            )
        )
    return items
