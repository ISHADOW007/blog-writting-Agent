from __future__ import annotations

import os
from datetime import datetime
from typing import Optional

from pymongo import MongoClient

from .schemas import BlogPayload, BlogSummary


def get_mongo_collection():
    uri = os.getenv("MONGODB_URI")
    db_name = os.getenv("MONGODB_DB_NAME", "blog_writing_agent")
    collection_name = os.getenv("MONGODB_COLLECTION", "blogs")
    if not uri:
        return None
    if "<db_password>" in uri:
        raise RuntimeError("MONGODB_URI still contains the <db_password> placeholder. Replace it with your actual Atlas password.")

    client = MongoClient(uri, serverSelectionTimeoutMS=5000)
    client.admin.command("ping")
    return client[db_name][collection_name]


def list_blogs_from_db() -> Optional[list[BlogSummary]]:
    collection = get_mongo_collection()
    if collection is None:
        return None

    items: list[BlogSummary] = []
    for document in collection.find({}, {"filename": 1, "title": 1, "updated_at": 1}).sort("updated_at", -1):
        items.append(
            BlogSummary(
                filename=document.get("filename", ""),
                title=document.get("title", document.get("filename", "blog")),
                modified_at=(document.get("updated_at") or datetime.utcnow()).isoformat(),
            )
        )
    return items


def get_blog_from_db(filename: str) -> Optional[BlogPayload]:
    collection = get_mongo_collection()
    if collection is None:
        return None

    document = collection.find_one({"filename": filename})
    if not document:
        return None

    return BlogPayload(
        plan=document.get("plan"),
        evidence=document.get("evidence") or [],
        image_specs=document.get("image_specs") or [],
        image_status=document.get("image_status"),
        image_message=document.get("image_message"),
        final=document.get("final", ""),
    )


def save_blog_to_db(
    *,
    filename: str,
    topic: str,
    title: str,
    payload: BlogPayload,
    logs: list[str],
    summaries: list[dict],
    node_trace: list[dict],
) -> None:
    collection = get_mongo_collection()
    if collection is None:
        return

    now = datetime.utcnow()
    collection.update_one(
        {"filename": filename},
        {
            "$set": {
                "topic": topic,
                "title": title,
                "plan": payload.plan,
                "evidence": payload.evidence,
                "image_specs": payload.image_specs,
                "image_status": payload.image_status,
                "image_message": payload.image_message,
                "final": payload.final,
                "logs": logs,
                "summaries": summaries,
                "node_trace": node_trace,
                "updated_at": now,
            },
            "$setOnInsert": {"created_at": now},
        },
        upsert=True,
    )
