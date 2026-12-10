from fastapi import APIRouter, HTTPException, Depends, Query
from pydantic import BaseModel
from dependencies import get_llm_config, get_user_id, LLMConfig
from utils.database import get_latest_cv, get_user_preferences, save_user_preferences
from utils.france_travail import france_travail
from utils.locations import COUNTRIES, DEFAULT_COUNTRY, get_country
from utils.rag import cv_rag, analyze_offer, score_offers, suggest_alternative_roles, summarize_offer, enrich_offer_detail
from utils.auto_apply import launch_assisted_apply
from providers import provider_registry

router = APIRouter(prefix="/jobs")


class SearchRequest(BaseModel):
    keywords: str = ""
    country: str = DEFAULT_COUNTRY  # Defaults to "IN" (India)
    city: str = ""
    workplace_type: str = "ANY"  # "ANY", "remote", "hybrid", "on-site"
    region: str = "11"  # Legacy France Travail region support
    type_contrat: str | None = None   # CDI, CDD, STAGE, Full-time, etc.
    experience: str | None = None     # "1", "2", "3" or text
    max_results: int = 20


class UserPreferencesRequest(BaseModel):
    preferred_country: str = "IN"
    preferred_cities: list[str] = []
    preferred_job_titles: list[str] = []
    employment_type: str = "ANY"
    workplace_preference: str = "ANY"
    experience_level: str = "ANY"
    preferred_salary: str = ""


class AnalyzeRequest(BaseModel):
    offer_id: str


class ScoreRequest(BaseModel):
    offers: list[dict]


class AutoApplyRequest(BaseModel):
    apply_url: str
    cover_letter: str = ""


def get_job_by_id_helper(offer_id: str) -> dict:
    """Retrieve full job details from the provider registry or fallback to France Travail."""
    job = provider_registry.get_job(offer_id)
    if job:
        return job
    return france_travail.get_offer(offer_id)


# --- Geolocation & Location Endpoints ---

@router.get("/locations/countries")
def list_countries():
    """Return all supported countries with coordinates, default zoom, and currency."""
    return {"countries": COUNTRIES, "default_country": DEFAULT_COUNTRY}


@router.get("/locations/cities")
def list_cities(country: str = Query(DEFAULT_COUNTRY)):
    """Return recognized tech hub cities for the selected country."""
    c_data = get_country(country)
    return {"country": c_data["code"], "cities": c_data.get("cities", [])}


@router.get("/providers/status")
def list_provider_statuses():
    """Return the health and configuration status of all international job providers."""
    return {"providers": provider_registry.get_statuses()}


@router.get("/preferences")
def get_preferences(user_id: str = Depends(get_user_id)):
    """Return current persisted user preferences."""
    return {"preferences": get_user_preferences(user_id=user_id)}


@router.post("/preferences")
def update_preferences(req: UserPreferencesRequest, user_id: str = Depends(get_user_id)):
    """Save or update user search and workplace preferences."""
    updated = save_user_preferences(req.model_dump(), user_id=user_id)
    return {"preferences": updated, "message": "Preferences saved successfully"}


# --- Legacy Support ---

@router.get("/regions")
def get_regions():
    """Return France Travail regions (backward compatibility)."""
    return france_travail.get_regions()


@router.get("/suggest-params")
def suggest_params():
    """Return pre-filled search params from the stored CV (no LLM — just target_role)."""
    cv = get_latest_cv()
    if cv is None:
        raise HTTPException(status_code=404, detail="Aucun CV trouvé.")
    return {"keywords": cv.target_role or "", "region": "11"}


# --- Job Search Endpoints ---

@router.post("/search")
def search_offers(query: SearchRequest):
    """
    Search across international providers (Adzuna, Arbeitnow, Jobicy, France Travail, Demo).
    Defaults to India ('IN') and supports nationwide, city-specific, and remote filtering.
    """
    offers = provider_registry.search_jobs(
        query=query.keywords,
        country=query.country,
        city=query.city,
        workplace_type=query.workplace_type,
        contract_type=query.type_contrat,
        experience=query.experience,
        max_results=query.max_results,
    )
    return {"offers": offers, "total": len(offers), "country": query.country, "city": query.city}


@router.get("/search")
def search_offers_get(
    keywords: str = "",
    country: str = DEFAULT_COUNTRY,
    city: str = "",
    workplace_type: str = "ANY",
    type_contrat: str | None = None,
    experience: str | None = None,
    max_results: int = 20,
):
    """GET convenience endpoint for job searching."""
    offers = provider_registry.search_jobs(
        query=keywords,
        country=country,
        city=city,
        workplace_type=workplace_type,
        contract_type=type_contrat,
        experience=experience,
        max_results=max_results,
    )
    return {"offers": offers, "total": len(offers), "country": country, "city": city}


@router.get("/suggest-roles")
def suggest_roles(role: str, llm: LLMConfig = Depends(get_llm_config)):
    """Ask the LLM to suggest 3 job titles close to `role`, based on the stored CV."""
    cv = get_latest_cv()
    if cv is None:
        raise HTTPException(status_code=404, detail="Aucun CV trouvé.")
    try:
        roles = suggest_alternative_roles(cv, searched_role=role, model=llm.model, api_key=llm.api_key)
        return {"roles": roles}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{offer_id}/enrich")
def enrich_offer(offer_id: str, llm: LLMConfig = Depends(get_llm_config)):
    """
    Fetch full offer detail, then return:
    - a 3-bullet LLM summary
    - matched_skills (CV skills found in offer)
    - missing_skills (tech skills required but absent from CV)
    - the raw description
    """
    cv = get_latest_cv()
    cv_skills = cv.tech_skills or [] if cv else []

    offer_detail = get_job_by_id_helper(offer_id)
    description = offer_detail.get("description", "")

    summary = summarize_offer(description, model=llm.model, api_key=llm.api_key)
    skill_tags = enrich_offer_detail(offer_detail, cv_skills, model=llm.model, api_key=llm.api_key)
    apply_url = (
        offer_detail.get("contact", {}).get("urlPostulation")
        or offer_detail.get("origineOffre", {}).get("urlOrigine")
        or offer_detail.get("apply_url")
    )

    return {
        "summary": summary,
        "matched_skills": skill_tags["matched_skills"],
        "missing_skills": skill_tags["missing_skills"],
        "description": description,
        "apply_url": apply_url,
    }


@router.get("/{offer_id}")
def get_offer(offer_id: str):
    """Return the full details of a specific job offer."""
    return get_job_by_id_helper(offer_id)


@router.post("/score")
def score_job_offers(request: ScoreRequest, user_id: str = Depends(get_user_id)):
    """Score and rank offers by semantic similarity against the stored CV and GitHub repos."""
    if not request.offers:
        return {"scored_offers": []}
    return {"scored_offers": score_offers(request.offers, user_id=user_id)}


@router.post("/analyze")
def analyze(
    request: AnalyzeRequest,
    llm: LLMConfig = Depends(get_llm_config),
    user_id: str = Depends(get_user_id),
):
    """Analyze the match between the stored CV and a job offer using RAG."""
    cv = get_latest_cv(user_id=user_id)
    if cv is None:
        raise HTTPException(status_code=404, detail="Aucun CV trouvé.")

    offer = get_job_by_id_helper(request.offer_id)
    if cv_rag._collection is None or cv_rag._collection.count() == 0:
        cv_rag.index_cv(cv)
    chunks = cv_rag.retrieve(
        f"{offer.get('intitule', '')} {offer.get('description', '')[:500]}",
        n_results=3,
    )
    analysis = analyze_offer(offer, chunks, model=llm.model, api_key=llm.api_key)
    return {"analysis": analysis, "matched_sections": chunks}


@router.post("/auto-apply")
def auto_apply_job(request: AutoApplyRequest, user_id: str = Depends(get_user_id)):
    """Launch a visible Playwright browser window to autofill the job application form from the stored CV."""
    cv = get_latest_cv(user_id=user_id)
    if cv is None:
        raise HTTPException(status_code=404, detail="No CV profile found. Upload a resume first.")
    try:
        return launch_assisted_apply(
            apply_url=request.apply_url,
            profile=cv.model_dump(),
            cover_letter=request.cover_letter,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
