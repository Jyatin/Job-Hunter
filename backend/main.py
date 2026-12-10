from collections import defaultdict, deque
import logging
import os
import time
import uuid
os.environ["LITELLM_LOCAL_MODEL_COST_MAP"] = "True"
os.environ.setdefault("HF_HUB_OFFLINE", "1")
os.environ.setdefault("TRANSFORMERS_OFFLINE", "1")

from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, Depends, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dependencies import get_llm_config, LLMConfig
from graphs.chat_graph import graph
from utils.database import init_db
from routers.cv import router as cv_router
from routers.github import router as github_router
from routers.job_offers import router as jobs_router
from routers.cover import router as cover_router

app = FastAPI()
init_db()
app.include_router(cv_router)
app.include_router(github_router)
app.include_router(jobs_router)
app.include_router(cover_router)

_req_logger = logging.getLogger("jobhunter.http")
_rate_buckets: dict[str, deque[float]] = defaultdict(deque)
_RATE_LIMIT_PATHS = ("/chat", "/cv/import", "/cover/generate", "/jobs/analyze")


@app.middleware("http")
async def observability_and_rate_limit(request: Request, call_next):
    t0 = time.perf_counter()
    limit = int(os.getenv("RATE_LIMIT_PER_MIN", "60"))
    path = request.url.path
    if limit > 0 and any(path.startswith(p) for p in _RATE_LIMIT_PATHS):
        client_ip = request.client.host if request.client else "unknown"
        now = time.monotonic()
        bucket = _rate_buckets[f"{client_ip}:{path}"]
        while bucket and now - bucket[0] > 60.0:
            bucket.popleft()
        if len(bucket) >= limit:
            return JSONResponse(status_code=429, content={"detail": "Rate limit exceeded. Please wait a minute."})
        bucket.append(now)

    response = await call_next(request)
    duration_ms = (time.perf_counter() - t0) * 1000
    _req_logger.info("method=%s path=%s status=%d duration_ms=%.1f", request.method, path, response.status_code, duration_ms)
    return response

default_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
]
extra_origins = [
    origin.strip().rstrip("/")
    for origin in os.getenv("ALLOWED_ORIGINS", "").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=default_origins + extra_origins,
    allow_origin_regex=r"^http://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ChatRequest(BaseModel):
    message: str
    history: list[dict] = []
    thread_id: str | None = None

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/chat")
async def chat(request: ChatRequest, llm: LLMConfig = Depends(get_llm_config)):
    """Receive a user message and return a response from the tool-calling career agent."""
    thread_id = request.thread_id or str(uuid.uuid4())
    messages = request.history + [{"role": "user", "content": request.message}]
    result = graph.invoke(
        {
            "messages": messages,
            "model": llm.model,
            "api_key": llm.api_key,
            "step_count": 0,
            "tools_used": [],
        },
        config={"configurable": {"thread_id": thread_id}},
    )
    return {
        "response": result["messages"][-1]["content"],
        "thread_id": thread_id,
        "tools_used": result.get("tools_used", []),
        "evidence": result.get("evidence", []),
    }


