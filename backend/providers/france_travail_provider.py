"""
France Travail (Pôle Emploi) provider implementation.
Maintains full support for French national job offers.
"""

import os
from providers.base import BaseJobProvider, normalize_job
from utils.france_travail import france_travail, FALLBACK_OFFERS

class FranceTravailProvider(BaseJobProvider):
    name = "france_travail"
    requires_credentials = True

    def __init__(self):
        self.client = france_travail

    def get_status(self) -> dict:
        has_creds = bool(os.getenv("CLIENT_ID") and os.getenv("CLIENT_SECRET"))
        if has_creds:
            return {
                "name": "France Travail",
                "status": "WORKING",
                "message": "Connected via France Travail OAuth2 API for French listings.",
                "requires_credentials": True,
            }
        return {
            "name": "France Travail",
            "status": "NOT CONFIGURED",
            "message": "CLIENT_ID and CLIENT_SECRET not configured in .env (falling back to offline sample offers for France).",
            "requires_credentials": True,
        }

    def search(
        self,
        query: str = "",
        country: str = "FR",
        city: str = "",
        workplace_type: str = "ANY",
        contract_type: str | None = None,
        experience: str | None = None,
        max_results: int = 15,
    ) -> list[dict]:
        # Only activate for France
        if country.upper() != "FR":
            return []

        has_creds = bool(os.getenv("CLIENT_ID") and os.getenv("CLIENT_SECRET"))
        results = self.client.search_offers(
            mots_cles=f"{query} {city}".strip(),
            region="11",
            experience=experience,
            type_contrat=contract_type,
            max_results=max_results,
        )

        normalized = []
        for raw in results:
            lieu = raw.get("lieuTravail", {})
            contact = raw.get("contact", {})
            origine = raw.get("origineOffre", {})
            comp = raw.get("competences", [])

            normalized.append(
                normalize_job(
                    id=raw.get("id", "ft-unknown"),
                    title=raw.get("intitule", "Offre d'emploi"),
                    company=raw.get("entreprise", {}).get("nom", "Confidentiel"),
                    description=raw.get("description", ""),
                    country="FR",
                    city=city or lieu.get("libelle", "France"),
                    latitude=lieu.get("latitude"),
                    longitude=lieu.get("longitude"),
                    location_label=lieu.get("libelle", "France"),
                    employment_type=raw.get("typeContratLibelle") or raw.get("typeContrat") or "CDI",
                    workplace_type="remote" if "télétravail" in raw.get("description", "").lower() else "on-site",
                    salary=raw.get("salaire", {}).get("libelle", ""),
                    skills=comp,
                    experience_level=raw.get("experienceLibelle", ""),
                    apply_url=contact.get("urlPostulation", ""),
                    source_url=origine.get("urlOrigine", "https://francetravail.fr"),
                    posted_date=raw.get("dateCreation", ""),
                    source="france_travail",
                    is_demo=not has_creds,
                )
            )
        return normalized

    def get_job(self, job_id: str) -> dict | None:
        raw = self.client.get_offer(job_id)
        if not raw or not raw.get("id"):
            return None
        has_creds = bool(os.getenv("CLIENT_ID") and os.getenv("CLIENT_SECRET"))
        lieu = raw.get("lieuTravail", {})
        contact = raw.get("contact", {})
        origine = raw.get("origineOffre", {})
        return normalize_job(
            id=raw.get("id"),
            title=raw.get("intitule", ""),
            company=raw.get("entreprise", {}).get("nom", ""),
            description=raw.get("description", ""),
            country="FR",
            city=lieu.get("libelle", ""),
            latitude=lieu.get("latitude"),
            longitude=lieu.get("longitude"),
            location_label=lieu.get("libelle", ""),
            employment_type=raw.get("typeContratLibelle") or raw.get("typeContrat") or "CDI",
            workplace_type="remote" if "télétravail" in raw.get("description", "").lower() else "on-site",
            salary=raw.get("salaire", {}).get("libelle", ""),
            skills=raw.get("competences", []),
            experience_level=raw.get("experienceLibelle", ""),
            apply_url=contact.get("urlPostulation", ""),
            source_url=origine.get("urlOrigine", ""),
            posted_date=raw.get("dateCreation", ""),
            source="france_travail",
            is_demo=not has_creds,
        )
