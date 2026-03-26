from __future__ import annotations

import json
from typing import Any, Dict, Iterator, List, Optional, Tuple

from bwa_backend import app as graph_app


# Graph service helpers sit between FastAPI and LangGraph.
# They normalize stream payloads and keep API route code compact.
def try_stream(inputs: Dict[str, Any]) -> Iterator[Tuple[str, Any]]:
    try:
        for step in graph_app.stream(inputs, stream_mode="updates"):
            yield ("updates", step)
        out = graph_app.invoke(inputs)
        yield ("final", out)
        return
    except Exception:
        pass

    try:
        for step in graph_app.stream(inputs, stream_mode="values"):
            yield ("values", step)
        out = graph_app.invoke(inputs)
        yield ("final", out)
        return
    except Exception:
        pass

    out = graph_app.invoke(inputs)
    yield ("final", out)


def extract_latest_state(current_state: Dict[str, Any], step_payload: Any) -> Dict[str, Any]:
    # LangGraph can emit nested node payloads; flatten them into one progressive state view.
    if isinstance(step_payload, dict):
        if len(step_payload) == 1 and isinstance(next(iter(step_payload.values())), dict):
            inner = next(iter(step_payload.values()))
            current_state.update(inner)
        else:
            current_state.update(step_payload)
    return current_state


def model_to_jsonable(value: Any) -> Any:
    # Convert Pydantic objects and nested structures into plain JSON-safe values for the API.
    if hasattr(value, "model_dump"):
        return value.model_dump()
    if isinstance(value, list):
        return [model_to_jsonable(item) for item in value]
    if isinstance(value, dict):
        return {key: model_to_jsonable(item) for key, item in value.items()}
    return value


def build_summary(current_state: Dict[str, Any]) -> dict:
    # These lightweight metrics drive the live progress cards shown in the React UI.
    return {
        "mode": current_state.get("mode"),
        "needs_research": current_state.get("needs_research"),
        "queries": (current_state.get("queries") or [])[:5],
        "evidence_count": len(current_state.get("evidence") or []),
        "tasks": len((current_state.get("plan") or {}).get("tasks", []))
        if isinstance(current_state.get("plan"), dict)
        else None,
        "images": len(current_state.get("image_specs") or []),
        "image_status": current_state.get("image_status"),
        "sections_done": len(current_state.get("sections") or []),
    }


def build_inputs(topic: str, as_of: str, generate_images: bool) -> Dict[str, Any]:
    # Build the initial graph state expected by the compiled LangGraph app.
    return {
        "topic": topic,
        "generate_images": generate_images,
        "mode": "",
        "needs_research": False,
        "queries": [],
        "evidence": [],
        "plan": None,
        "as_of": as_of,
        "recency_days": 7,
        "sections": [],
        "merged_md": "",
        "md_with_placeholders": "",
        "image_specs": [],
        "image_status": "pending",
        "image_message": "",
        "final": "",
    }


def collect_run(topic: str, as_of: str, generate_images: bool) -> dict:
    # Collect a full run into one final payload for non-streaming clients and downloads.
    inputs = build_inputs(topic, as_of, generate_images)
    logs: List[str] = []
    summaries: List[dict] = []
    node_trace: List[dict] = []
    current_state: Dict[str, Any] = {}
    out: Optional[Dict[str, Any]] = None

    for kind, step_payload in try_stream(inputs):
        if kind in ("updates", "values"):
            node_name: Optional[str] = None
            if isinstance(step_payload, dict) and len(step_payload) == 1:
                first_value = next(iter(step_payload.values()))
                if isinstance(first_value, dict):
                    node_name = next(iter(step_payload.keys()))

            current_state = extract_latest_state(current_state, step_payload)
            summary = build_summary(current_state)
            summaries.append(summary)
            node_trace.append(
                {
                    "kind": kind,
                    "node": node_name,
                    "summary": summary,
                    "payload": model_to_jsonable(step_payload),
                }
            )
            logs.append(f"[{kind}] {json.dumps(model_to_jsonable(step_payload), default=str)[:1200]}")
        elif kind == "final":
            out = model_to_jsonable(step_payload)
            logs.append("[final] received final state")

    return {
        "out": out,
        "logs": logs,
        "summaries": summaries,
        "node_trace": node_trace,
    }


def stream_run(topic: str, as_of: str, generate_images: bool, finalize_run=None) -> Iterator[str]:
    # Stream the run as NDJSON so the frontend can update node-by-node while generation happens.
    inputs = build_inputs(topic, as_of, generate_images)
    current_state: Dict[str, Any] = {}
    logs: List[str] = []
    node_trace: List[dict] = []

    for kind, step_payload in try_stream(inputs):
        if kind in ("updates", "values"):
            node_name: Optional[str] = None
            if isinstance(step_payload, dict) and len(step_payload) == 1:
                first_value = next(iter(step_payload.values()))
                if isinstance(first_value, dict):
                    node_name = next(iter(step_payload.keys()))

            current_state = extract_latest_state(current_state, step_payload)
            summary = build_summary(current_state)
            trace_entry = {
                "kind": kind,
                "node": node_name,
                "summary": summary,
                "payload": model_to_jsonable(step_payload),
            }
            node_trace.append(trace_entry)
            log_line = f"[{kind}] {json.dumps(model_to_jsonable(step_payload), default=str)[:1200]}"
            logs.append(log_line)
            yield json.dumps(
                {
                    "type": "progress",
                    "summary": summary,
                    "node_trace_entry": trace_entry,
                    "log": log_line,
                    "state": model_to_jsonable(current_state),
                }
            ) + "\n"
        elif kind == "final":
            out = model_to_jsonable(step_payload)
            final_payload = out
            final_meta = {}
            if finalize_run is not None:
                final_payload, final_meta = finalize_run(out, logs, node_trace)
            yield json.dumps(
                {
                    "type": "final",
                    "result": final_payload,
                    "logs": logs + ["[final] received final state"],
                    "node_trace": node_trace,
                    **final_meta,
                }
            ) + "\n"
