from __future__ import annotations

import os
from pathlib import Path

import cloudinary
import cloudinary.uploader

from .config import IMAGES_DIR
from .schemas import BlogPayload


def cloudinary_enabled() -> bool:
    return all(
        [
            os.getenv("CLOUDINARY_CLOUD_NAME"),
            os.getenv("CLOUDINARY_API_KEY"),
            os.getenv("CLOUDINARY_API_SECRET"),
        ]
    )


def configure_cloudinary() -> bool:
    if not cloudinary_enabled():
        return False

    cloudinary.config(
        cloud_name=os.getenv("CLOUDINARY_CLOUD_NAME"),
        api_key=os.getenv("CLOUDINARY_API_KEY"),
        api_secret=os.getenv("CLOUDINARY_API_SECRET"),
        secure=True,
    )
    return True


def upload_generated_images(payload: BlogPayload, slug: str) -> BlogPayload:
    if not configure_cloudinary():
        return payload

    final_markdown = payload.final
    for spec in payload.image_specs or []:
        filename = spec.get("filename")
        if not filename:
            continue

        local_path = IMAGES_DIR / filename
        if not local_path.exists():
            continue

        upload = cloudinary.uploader.upload(
            str(local_path),
            folder="blog-writing-agent",
            public_id=f"{slug}-{Path(filename).stem}",
            overwrite=True,
            resource_type="image",
        )
        secure_url = upload.get("secure_url")
        if secure_url:
            final_markdown = final_markdown.replace(f"(images/{filename})", f"({secure_url})")
            final_markdown = final_markdown.replace(f"(./images/{filename})", f"({secure_url})")

    return BlogPayload(
        plan=payload.plan,
        evidence=payload.evidence,
        image_specs=payload.image_specs,
        image_status=payload.image_status,
        image_message=payload.image_message,
        final=final_markdown,
    )
