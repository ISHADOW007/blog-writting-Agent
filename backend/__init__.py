# Re-export the FastAPI app factory so external entrypoints can stay tiny.
from .app import create_app

__all__ = ["create_app"]
