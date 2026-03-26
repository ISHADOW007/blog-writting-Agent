from backend import create_app


api = create_app()


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("api:api", host="127.0.0.1", port=8000, reload=True)
