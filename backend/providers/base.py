"""
Base interface and normalization structure for all international job providers.
Guarantees consistent field access for the UI, RAG, and agent systems.
"""

from abc import ABC, abstractmethod
from typing import Any

class BaseJobProvider(ABC):
    """Abstract base class for all job search providers."""

    name: str = "base"
    requires_credentials: bool = False

    @abstractmethod
    def search(
        self,
        query: str = "",
        country: str = "IN",
        city: str = "",
        workplace_type: str = "ANY",
        contract_type: str | None = None,
        experience: str | None = None,
        max_results: int = 15,
    ) -> list[dict]:
        """Search job postings matching the criteria."""
        pass

    @abstractmethod
    def get_job(self, job_id: str) -> dict | None:
        """Fetch full details for a single job posting by ID."""
        pass

    @abstractmethod
    def get_status(self) -> dict:
        """
        Return provider health status:
        {"name": str, "status": "WORKING"|"PARTIALLY WORKING"|"NOT CONFIGURED", "message": str, "requires_credentials": bool}
        """
        pass


def normalize_job(
    *,
    id: str,
    title: str,
    company: str,
    description: str,
    country: str = "IN",
    city: str = "",
    latitude: float | None = None,
    longitude: float | None = None,
    location_label: str = "",
    employment_type: str = "Full-time",
    workplace_type: str = "on-site",  # "remote" | "hybrid" | "on-site"
    salary: str | dict = "",
    skills: list[str] | list[dict] | None = None,
    experience_level: str = "",
    apply_url: str = "",
    source_url: str = "",
    posted_date: str = "",
    source: str = "generic",
    is_demo: bool = False,
    extra: dict | None = None,
) -> dict:
    """
    Produce a standard job structure that satisfies both new international requirements
    and backward-compatibility with existing France Travail frontends and RAG components.
    """
    loc_label = location_label or (f"{city}, {country}" if city else country)

    # Format salary
    if isinstance(salary, dict):
        salary_dict = salary
    elif salary:
        salary_dict = {"libelle": str(salary)}
    else:
        salary_dict = {"libelle": "Competitive / Unspecified"}

    # Format competences
    norm_skills: list[dict] = []
    if skills:
        for s in skills:
            if isinstance(s, dict):
                norm_skills.append({
                    "libelle": s.get("libelle") or s.get("name") or str(s),
                    "exigence": s.get("exigence", "E"),
                })
            else:
                norm_skills.append({"libelle": str(s), "exigence": "E"})

    # Ensure valid workplace type
    wp = (workplace_type or "on-site").lower().strip()
    if wp not in ("remote", "hybrid", "on-site"):
        wp = "on-site"

    return {
        # Core identification
        "id": str(id),
        "title": title,
        "intitule": title,  # Legacy alias for backward compatibility

        # Company
        "company": company,
        "entreprise": {"nom": company},  # Legacy alias

        # Location
        "country": country.upper(),
        "city": city,
        "lieuTravail": {
            "libelle": loc_label,
            "latitude": latitude,
            "longitude": longitude,
        },

        # Detailed content
        "description": description,
        "employment_type": employment_type,
        "typeContrat": employment_type,  # Legacy alias
        "typeContratLibelle": employment_type,  # Legacy alias
        "workplace_type": wp,
        "is_remote": wp == "remote",

        # Compensation & Skills
        "salaire": salary_dict,
        "salary": salary_dict.get("libelle", ""),
        "competences": norm_skills,
        "skills": [s["libelle"] for s in norm_skills],
        "experienceLibelle": experience_level or "Not specified",

        # Application & Source
        "contact": {"urlPostulation": apply_url or source_url},
        "origineOffre": {"urlOrigine": source_url or apply_url},
        "apply_url": apply_url or source_url,
        "posted_date": posted_date,
        "source": source,
        "is_demo": is_demo,
        "extra": extra or {},
    }
