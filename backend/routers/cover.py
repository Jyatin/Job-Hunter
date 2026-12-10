from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from dependencies import get_llm_config, get_user_id, LLMConfig
from utils.database import get_latest_cv
from utils.rag import cv_rag
from graphs.cover_graph import cover_graph

router = APIRouter(prefix="/cover")


class CoverRequest(BaseModel):
    intitule: str
    summary: list[str] = []


@router.post("/generate")
def generate_cover_letter(
    request: CoverRequest,
    llm: LLMConfig = Depends(get_llm_config),
    user_id: str = Depends(get_user_id),
):
    """Run the cover letter multi-agent graph and return the generated letter."""
    cv = get_latest_cv(user_id=user_id)
    if cv is None:
        raise HTTPException(status_code=404, detail="No CV profile found. Upload a resume first.")
    cv_rag.index_cv(cv)

    try:
        result = cover_graph.invoke({
            "offer": {"intitule": request.intitule, "summary": request.summary},
            "cv_matches": [],
            "github_matches": [],
            "cover_letter": "",
            "model": llm.model,
            "api_key": llm.api_key,
        })
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Cover letter generation failed: {exc}")

    return {"cover_letter": result.get("cover_letter", "")}
