"""
Arbeitnow international job provider.
Free open job board API with legitimate live listings for Germany, Europe, US, and Worldwide Remote.
API: https://www.arbeitnow.com/api/job-board-api
"""

import httpx
from providers.base import BaseJobProvider, normalize_job
from utils.locations import get_city_coords

API_URL = "https://www.arbeitnow.com/api/job-board-api"

class ArbeitnowProvider(BaseJobProvider):
    name = "arbeitnow"
    requires_credentials = False

    def __init__(self):
        self._cached_jobs: dict[str, dict] = {}

    def get_status(self) -> dict:
        return {
            "name": "Arbeitnow International",
            "status": "WORKING",
            "message": "Live open international job feed for Europe, Germany, and Worldwide Remote (No API key required).",
            "requires_credentials": False,
        }

    def search(
        self,
        query: str = "",
        country: str = "DE",
        city: str = "",
        workplace_type: str = "ANY",
        contract_type: str | None = None,
        experience: str | None = None,
        max_results: int = 15,
    ) -> list[dict]:
        try:
            response = httpx.get(API_URL, timeout=8.0, headers={"User-Agent": "JobHunter-Agent/2.0"})
            if response.status_code != 200:
                return []
            data = response.json()
            raw_jobs = data.get("data", [])
        except Exception:
            # Network or timeout failure handled gracefully
            return []

        q = (query or "").lower().strip()
        c_filter = (city or "").lower().strip()
        wp_filter = (workplace_type or "ANY").lower().strip()

        matched = []
        for job in raw_jobs:
            title = job.get("title", "")
            desc = job.get("description", "")
            comp = job.get("company_name", "")
            loc = job.get("location", "")
            is_remote = bool(job.get("remote"))
            tags = job.get("tags", [])

            # Filter by query
            if q:
                searchable = f"{title} {comp} {' '.join(tags)} {loc}".lower()
                if q not in searchable:
                    continue

            # Filter by city if specified
            if c_filter and c_filter not in loc.lower():
                continue

            # Filter by workplace type
            wp = "remote" if is_remote else "on-site"
            if wp_filter == "remote" and not is_remote:
                continue
            if wp_filter == "on-site" and is_remote:
                continue

            slug = job.get("slug") or str(hash(title + comp))
            job_id = f"an-{slug[:24]}"

            lat, lon = get_city_coords(country, loc)

            norm = normalize_job(
                id=job_id,
                title=title,
                company=comp,
                description=desc,
                country=country.upper() if country else "DE",
                city=loc or city,
                latitude=lat,
                longitude=lon,
                location_label=f"{loc} (Remote)" if is_remote else loc,
                employment_type="Full-time",
                workplace_type=wp,
                salary="Competitive",
                skills=tags,
                experience_level="Experienced",
                apply_url=job.get("url", ""),
                source_url=job.get("url", ""),
                posted_date=str(job.get("created_at", "")),
                source="arbeitnow",
                is_demo=False,
            )
            self._cached_jobs[job_id] = norm
            matched.append(norm)

            if len(matched) >= max_results:
                break

        return matched

    def get_job(self, job_id: str) -> dict | None:
        if job_id in self._cached_jobs:
            return self._cached_jobs[job_id]
        # Refresh search cache if not found
        self.search(max_results=50)
        return self._cached_jobs.get(job_id)
