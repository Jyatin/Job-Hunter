from graphs.state import CoverLetterState
from utils.database import get_latest_cv
from utils.rag import cv_rag

def analyze_cv_matches_node(state: CoverLetterState) -> dict:
    offer = state["offer"]
    summary_text = " ".join(offer.get("summary", []))
    query = f"{offer.get('intitule', '')} {summary_text}"
    if cv_rag._collection is None:
        cv = get_latest_cv()
        if cv is not None:
            cv_rag.index_cv(cv)
        else:
            return {"cv_matches": []}
    matches = cv_rag.retrieve(query)
    return {
        "cv_matches": matches,
    }
