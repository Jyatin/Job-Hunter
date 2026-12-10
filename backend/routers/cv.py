import os
import re
import uuid
import json
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from dependencies import get_llm_config, get_user_id, LLMConfig
from pydantic import BaseModel
from pypdf import PdfReader
from io import BytesIO
from litellm import completion
from graphs.cv_graph import cv_graph, SESSION_STORE
from graphs.state import DEFAULT_CV_STATE
from utils.database import get_latest_cv, save_cv
from utils.rag import cv_rag
from cv_model import CVProfile
from sections import SECTIONS

router = APIRouter(prefix="/cv")


class CVChatRequest(BaseModel):
    message: str
    thread_id: str | None = None


@router.post("/chat")
async def cv_chat(request: CVChatRequest):
    """Receive a user message and advance the CV builder agent's session."""
    thread_id = request.thread_id or str(uuid.uuid4())

    current_state = SESSION_STORE.get(thread_id, dict(DEFAULT_CV_STATE))
    updated_context = current_state["context_messages"] + [{"role": "user", "content": request.message}]
    input_state = {**current_state, "context_messages": updated_context}

    result = cv_graph.invoke(input_state)

    SESSION_STORE[thread_id] = result

    raw_message = result["context_messages"][-1]["content"] if result["context_messages"] else ""
    last_message = raw_message.replace("[SECTION_DONE]", "").replace("[ITEM_DONE]", "").strip()
    cv_ready = result.get("cv_data") is not None
    section_index = result.get("section_index", 0)
    current_section = SECTIONS[section_index]["label"] if section_index < len(SECTIONS) else "Completed"

    if cv_ready:
        cv = get_latest_cv()
        if cv:
            cv_rag.index_cv(cv)

    return {
        "response": last_message,
        "cv_ready": cv_ready,
        "thread_id": thread_id,
        "current_section": current_section,
    }


@router.get("/latest")
async def latest_cv(user_id: str = Depends(get_user_id)):
    """Get the latest CV profile from the database."""
    cv = get_latest_cv(user_id=user_id)
    if cv is None:
        return {"cv": None}
    return {"cv": cv.model_dump()}


MAX_PDF_BYTES = 10 * 1024 * 1024  # 10 MB


@router.post("/import")
async def import_cv(
    file: UploadFile = File(...),
    llm: LLMConfig = Depends(get_llm_config),
    user_id: str = Depends(get_user_id),
):
    """Extract text from a PDF, parse into CVProfile, save to SQLite and index in ChromaDB."""
    if not (file.filename or "").lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted.")

    content = await file.read()
    if len(content) > MAX_PDF_BYTES:
        raise HTTPException(status_code=413, detail="PDF file exceeds 10 MB limit.")
    if not content.lstrip().startswith(b"%PDF"):
        raise HTTPException(status_code=400, detail="Invalid PDF file header.")
    try:
        with open("latest_resume.pdf", "wb") as f:
            f.write(content)
        reader = PdfReader(BytesIO(content))
        raw_text = "\n".join(page.extract_text() or "" for page in reader.pages)
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Could not read PDF file: {exc}")

    if not raw_text.strip():
        raise HTTPException(status_code=422, detail="Unable to extract text from this PDF.")

    messages = [
        {
            "role": "system",
            "content": (
                "Extract information from the provided CV/resume and return it in structured format. "
                "Do not invent any information absent from the document. "
                "For fields not found, use an empty string or empty list."
            ),
        },
        {"role": "user", "content": raw_text[:4000]},
    ]

    profile = None
    skip_local_ollama = llm.model.startswith("ollama/") and os.getenv("LIGHTWEIGHT_RAG", "").lower() in ("1", "true", "yes")
    if not skip_local_ollama:
        try:
            response = completion(
                model=llm.model,
                messages=messages,
                response_format=CVProfile,
                temperature=0.1,
                timeout=15,
                api_key=llm.api_key,
            )
            profile = CVProfile.model_validate_json(response.choices[0].message.content)
        except Exception:
            profile = None

    if profile is None:
        # Fast deterministic fallback if local LLM is unavailable or times out
        existing = get_latest_cv(user_id=user_id)
        lines = [ln.strip() for ln in raw_text.splitlines() if ln.strip()]
        email_m = re.search(r"[\w.+-]+@[\w-]+\.[\w.-]+", raw_text)
        phone_m = re.search(r"(\+?\d[\d\s-]{8,14}\d)", raw_text)
        known_skills = [
            "JavaScript", "TypeScript", "Python", "Java", "C++", "SQL", "React", "React.js",
            "Next.js", "Node.js", "Express.js", "FastAPI", "MongoDB", "PostgreSQL", "Redis",
            "Docker", "Git", "GitHub", "Tailwind CSS", "Redux", "PyTorch", "RAG", "Gemini API",
            "REST APIs", "JWT", "Jest", "WebSockets",
        ]
        found_skills = [s for s in known_skills if s.lower() in raw_text.lower()]
        profile = CVProfile(
            name=lines[0] if lines else (existing.name if existing else "Candidate"),
            email=email_m.group(0) if email_m else (existing.email if existing else ""),
            phone=phone_m.group(0).strip() if phone_m else (existing.phone if existing else None),
            city=existing.city if existing else "India",
            linkedin=existing.linkedin if existing else None,
            github=existing.github if existing else None,
            website=existing.website if existing else None,
            summary=raw_text[:400].strip(),
            target_role=existing.target_role if existing else "Software Engineer",
            output_language="en",
            tech_skills=found_skills or (existing.tech_skills if existing else []),
            soft_skills=existing.soft_skills if existing else [],
            spoken_languages=existing.spoken_languages if existing else ["English"],
            experiences=existing.experiences if existing else [],
            education=existing.education if existing else [],
            certifications=existing.certifications if existing else [],
            projects=existing.projects if existing else [],
        )

    # Preserve social links if LLM omitted them
    existing_cv = get_latest_cv(user_id=user_id)
    if existing_cv:
        if not profile.linkedin:
            profile.linkedin = existing_cv.linkedin
        if not profile.github:
            profile.github = existing_cv.github
        if not profile.website:
            profile.website = existing_cv.website

    try:
        save_cv(profile, user_id=user_id)
        cv_rag.index_cv(profile)  # deletes old vectors and re-indexes the new CV
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to save or index CV: {exc}")

    return {"cv": profile.model_dump(), "message": "CV imported and indexed successfully."}
