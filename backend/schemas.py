from __future__ import annotations

from datetime import date
from typing import List, Optional

from pydantic import BaseModel, Field


# These API schemas define the contract between the FastAPI backend and the React frontend.
class GenerateRequest(BaseModel):
    topic: str = Field(..., min_length=1)
    as_of: str = Field(default_factory=lambda: date.today().isoformat())
    generate_images: bool = True


class BlogSummary(BaseModel):
    filename: str
    title: str
    modified_at: str


class BlogPayload(BaseModel):
    # The payload is intentionally document-shaped so it can be stored easily in MongoDB.
    plan: Optional[dict] = None
    evidence: List[dict] = Field(default_factory=list)
    image_specs: List[dict] = Field(default_factory=list)
    image_status: Optional[str] = None
    image_message: Optional[str] = None
    final: str


class GenerateResponse(BaseModel):
    result: BlogPayload
    logs: List[str]
    summaries: List[dict]
    node_trace: List[dict]
    markdown_filename: str
