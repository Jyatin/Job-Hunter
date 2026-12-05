"""
Adzuna Multi-Country Job Provider.
Supports India, United States, United Kingdom, Germany, Canada, Australia, France, etc.
Requires ADZUNA_APP_ID and ADZUNA_APP_KEY in .env.
"""

import os
import httpx
from providers.base import BaseJobProvider, normalize_job
from utils.locations import get_city_coords

ADZUNA_COUNTRY_MAP = {
    "IN": "in",
    "US": "us",
    "GB": "gb",
    "DE": "de",
    "CA": "ca",
    "AU": "au",
    "FR": "fr",
    "NL": "nl",
}

class AdzunaProvider(BaseJobProvider):
    name = "adzuna"
    requires_credentials = True

    def __init__(self):
        self.app_id = os.getenv("ADZUNA_APP_ID") or os.getenv("APP_ID")
        self.app_key = os.getenv("ADZUNA_APP_KEY") or os.getenv("APP_KEY")
        self._cached_jobs: dict[str, dict] = {}

    def get_status(self) -> dict:
        has_creds = bool(self.app_id and self.app_key)
        if has_creds:
            return {
                "name": "Adzuna Global",
                "status": "WORKING",
                "message": "Connected to Adzuna API supporting India, US, UK, Germany, Canada, etc.",
                "requires_credentials": True,
            }
        return {
            "name": "Adzuna Global",
            "status": "NOT CONFIGURED",
            "message": "ADZUNA_APP_ID and ADZUNA_APP_KEY pending in .env (Add keys to enable live multi-country searches across India, US, UK).",
            "requires_credentials": True,
        }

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
        if not self.app_id or not self.app_key:
            return []

        c_code = ADZUNA_COUNTRY_MAP.get(country.upper(), "in")
        endpoint = f"https://api.adzuna.com/v1/api/jobs/{c_code}/search/1"

        params: dict = {
            "app_id": self.app_id,
            "app_key": self.app_key,
            "results_per_page": max_results,
            "content-type": "application/json",
        }
        if query:
            params["what"] = query
        if city:
            params["where"] = city

        try:
            res = httpx.get(endpoint, params=params, timeout=10.0)
            if res.status_code != 200:
                return []
            data = res.json()
            raw_jobs = data.get("results", [])
        except Exception:
            return []

        matched = []
        for j in raw_jobs:
            jid = f"adz-{j.get('id', '')}"
            title = j.get("title", "")
            comp = j.get("company", {}).get("display_name", "Leading Employer")
            desc = j.get("description", "")
            loc_data = j.get("location", {})
            loc_name = loc_data.get("display_name", f"{city}, {country}")
            lat = loc_data.get("latitude")
            lon = loc_data.get("longitude")

            if not lat or not lon:
                lat, lon = get_city_coords(country, city or loc_name)

            cat = j.get("category") or {}
            cat_label = cat.get("label") or cat.get("tag") or ""
            skills = [cat_label] if cat_label else []
            contract_raw = (j.get("contract_time") or "Full-time").replace("_", " ").title()
            curr_sym = "₹" if country.upper() == "IN" else "$"
            sal_min = j.get("salary_min")
            sal_max = j.get("salary_max")
            salary_str = f"{curr_sym}{int(sal_min):,} - {curr_sym}{int(sal_max):,}" if sal_min and sal_max else (f"{curr_sym}{int(sal_min):,}+" if sal_min else "Competitive")

            norm = normalize_job(
                id=jid,
                title=title,
                company=comp,
                description=desc,
                country=country.upper(),
                city=city or loc_name,
                latitude=lat,
                longitude=lon,
                location_label=loc_name,
                employment_type=contract_raw,
                workplace_type="remote" if "remote" in title.lower() or "remote" in desc.lower() else "on-site",
                salary=salary_str,
                skills=skills,
                experience_level="Experienced",
                apply_url=j.get("redirect_url", ""),
                source_url=j.get("redirect_url", ""),
                posted_date=j.get("created", ""),
                source="adzuna",
                is_demo=False,
            )
            self._cached_jobs[jid] = norm
            matched.append(norm)

        return matched

    def get_job(self, job_id: str) -> dict | None:
        return self._cached_jobs.get(job_id)
