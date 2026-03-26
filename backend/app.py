from __future__ import annotations

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response, StreamingResponse
from fastapi.staticfiles import StaticFiles

from .blog_files import (
    build_blog_summaries,
    bundle_zip,
    extract_title_from_md,
    images_zip,
    read_md_file,
    safe_slug,
)
from .config import BASE_DIR, FILENAME_RE, IMAGES_DIR
from .database import get_blog_from_db, list_blogs_from_db, save_blog_to_db
from .graph_service import collect_run, stream_run
from .media_service import upload_generated_images
from .schemas import BlogPayload, BlogSummary, GenerateRequest, GenerateResponse


def create_app() -> FastAPI:
    # FastAPI stays intentionally thin here:
    # routing/HTTP concerns live in this module, while blog generation logic
    # is delegated to graph_service + graph_workflow.
    app = FastAPI(title="Blog Writing Agent API")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.mount("/images", StaticFiles(directory=str(IMAGES_DIR)), name="images")

    @app.get("/api/health")
    def health_check() -> dict:
        # Small health endpoint used to confirm the API is up before testing the full UI.
        return {"status": "ok"}

    @app.get("/api/blogs", response_model=list[BlogSummary])
    def get_blogs() -> list[BlogSummary]:
        # For now, "past blogs" means markdown files already written to disk.
        db_items = list_blogs_from_db()
        return db_items if db_items is not None else build_blog_summaries()

    @app.get("/api/blogs/{filename}", response_model=BlogPayload)
    def get_blog(filename: str) -> BlogPayload:
        # Loading an older blog returns persisted markdown only; graph metadata may not exist.
        if not FILENAME_RE.fullmatch(filename):
            raise HTTPException(status_code=400, detail="Invalid blog filename.")

        db_blog = get_blog_from_db(filename)
        if db_blog is not None:
            return db_blog

        file_path = BASE_DIR / filename
        if not file_path.exists() or not file_path.is_file():
            raise HTTPException(status_code=404, detail="Blog not found.")

        return BlogPayload(
            final=read_md_file(file_path),
            plan=None,
            evidence=[],
            image_specs=[],
            image_status=None,
            image_message=None,
        )

    @app.post("/api/generate", response_model=GenerateResponse)
    def generate_blog(payload: GenerateRequest) -> GenerateResponse:
        topic = payload.topic.strip()
        if not topic:
            raise HTTPException(status_code=400, detail="Topic is required.")

        # Non-streaming generation is still useful for clients that want a single
        # final payload after the LangGraph run completes.
        run = collect_run(topic, payload.as_of, payload.generate_images)
        out = run["out"]
        if out is None:
            raise HTTPException(status_code=500, detail="Generation failed.")

        plan = out.get("plan")
        final_md = out.get("final") or ""
        blog_title = extract_title_from_md(final_md, "blog")
        if isinstance(plan, dict):
            blog_title = plan.get("blog_title") or blog_title
        markdown_filename = f"{safe_slug(blog_title)}.md"
        payload_result = BlogPayload(
            plan=plan if isinstance(plan, dict) else None,
            evidence=out.get("evidence") or [],
            image_specs=out.get("image_specs") or [],
            image_status=out.get("image_status"),
            image_message=out.get("image_message"),
            final=final_md,
        )
        payload_result = upload_generated_images(payload_result, safe_slug(blog_title))
        save_blog_to_db(
            filename=markdown_filename,
            topic=topic,
            title=blog_title,
            payload=payload_result,
            logs=run["logs"],
            summaries=run["summaries"],
            node_trace=run["node_trace"],
        )

        return GenerateResponse(
            result=payload_result,
            logs=run["logs"],
            summaries=run["summaries"],
            node_trace=run["node_trace"],
            markdown_filename=markdown_filename,
        )

    @app.post("/api/generate/stream")
    def generate_blog_stream(payload: GenerateRequest) -> StreamingResponse:
        topic = payload.topic.strip()
        if not topic:
            raise HTTPException(status_code=400, detail="Topic is required.")

        def finalize_stream_result(out: dict, logs: list[str], node_trace: list[dict]):
            plan = out.get("plan")
            final_md = out.get("final") or ""
            blog_title = extract_title_from_md(final_md, "blog")
            if isinstance(plan, dict):
                blog_title = plan.get("blog_title") or blog_title
            markdown_filename = f"{safe_slug(blog_title)}.md"
            payload_result = BlogPayload(
                plan=plan if isinstance(plan, dict) else None,
                evidence=out.get("evidence") or [],
                image_specs=out.get("image_specs") or [],
                image_status=out.get("image_status"),
                image_message=out.get("image_message"),
                final=final_md,
            )
            payload_result = upload_generated_images(payload_result, safe_slug(blog_title))
            save_blog_to_db(
                filename=markdown_filename,
                topic=topic,
                title=blog_title,
                payload=payload_result,
                logs=logs + ["[final] received final state"],
                summaries=[],
                node_trace=node_trace,
            )
            return payload_result.model_dump(), {"markdown_filename": markdown_filename}

        # The React app uses this NDJSON stream to replicate the old Streamlit feel:
        # tabs can update while the graph is still moving through nodes.
        def event_stream():
            for chunk in stream_run(topic, payload.as_of, payload.generate_images, finalize_run=finalize_stream_result):
                yield chunk

        return StreamingResponse(event_stream(), media_type="application/x-ndjson")

    @app.get("/api/download/bundle/{filename}")
    def download_bundle(filename: str) -> Response:
        # Export a blog plus any generated images as one zip download.
        if not FILENAME_RE.fullmatch(filename):
            raise HTTPException(status_code=400, detail="Invalid blog filename.")

        file_path = BASE_DIR / filename
        if not file_path.exists() or not file_path.is_file():
            raise HTTPException(status_code=404, detail="Blog not found.")

        zip_bytes = bundle_zip(read_md_file(file_path), filename, IMAGES_DIR)
        bundle_name = f"{file_path.stem}_bundle.zip"
        headers = {"Content-Disposition": f'attachment; filename="{bundle_name}"'}
        return Response(content=zip_bytes, media_type="application/zip", headers=headers)

    @app.get("/api/download/images")
    def download_images() -> Response:
        # Dedicated image export endpoint used by the Images tab.
        zip_bytes = images_zip(IMAGES_DIR)
        if zip_bytes is None:
            raise HTTPException(status_code=404, detail="No images found.")

        headers = {"Content-Disposition": 'attachment; filename="images.zip"'}
        return Response(content=zip_bytes, media_type="application/zip", headers=headers)

    return app
