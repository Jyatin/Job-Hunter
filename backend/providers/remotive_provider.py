"""
Remotive Remote Tech Job Provider.
Free, live international remote job listings with zero credentials needed.
API: https://remotive.com/api/remote-jobs
"""

import html
import re
import httpx
from providers.base import BaseJobProvider, normalize_job

API_URL = "https://remotive.com/api/remote-jobs"


def _strip_html(raw: str) -> str:
    text = re.sub(r"<[^>]+>", " ", raw or "")
    text = html.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


class RemotiveProvider(BaseJobProvider):
    name = "remotive"
    requires_credentials = False

    def __init__(self):
        self._cached_jobs: dict[str, dict] = {}

    def get_status(self) -> dict:
        return {
            "name": "Remotive Global Remote",
            "status": "WORKING",
            "message": "Live global remote tech job listings feed (No API key required).",
            "requires_credentials": False,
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
        if (workplace_type or "").lower().strip() == "on-site":
            return []

        params = {"limit": 50}
        if query:
            params["search"] = query

        try:
            response = httpx.get(
                API_URL,
                params=params,
                timeout=8.0,
                headers={"User-Agent": "JobHunter-Agent/2.0"},
            )
            if response.status_code != 200:
                return []
            raw_jobs = response.json().get("jobs", [])
        except Exception:
            return []

        c_code = (country or "IN").upper().strip()
        country_keywords = {
            "IN": ("india", "apac", "asia", "worldwide", "anywhere", "global"),
            "US": ("usa", "united states", "americas", "north america", "worldwide", "anywhere"),
            "GB": ("uk", "united kingdom", "europe", "emea", "worldwide", "anywhere"),
            "DE": ("germany", "europe", "emea", "worldwide", "anywhere"),
            "FR": ("france", "europe", "emea", "worldwide", "anywhere"),
            "CA": ("canada", "north america", "americas", "worldwide", "anywhere"),
            "AU": ("australia", "apac", "worldwide", "anywhere"),
            "SG": ("singapore", "apac", "asia", "worldwide", "anywhere"),
            "NL": ("netherlands", "europe", "emea", "worldwide", "anywhere"),
            "IE": ("ireland", "europe", "emea", "worldwide", "anywhere"),
        }.get(c_code, ("worldwide", "anywhere"))

        q_tokens = [t for t in (query or "").lower().split() if len(t) > 1]
        matched = []

        for job in raw_jobs:
            title = job.get("title", "")
            comp = (job.get("company_name") or "").strip()
            desc = _strip_html(job.get("description", ""))
            loc = job.get("candidate_required_location", "Worldwide") or "Worldwide"
            loc_lower = loc.lower()

            # Check country eligibility for remote roles
            if not any(k in loc_lower for k in country_keywords):
                continue

            if q_tokens:
                tags_str = " ".join(job.get("tags") or [])
                searchable = f"{title} {comp} {tags_str} {desc[:400]}".lower()
                if not any(t in searchable for t in q_tokens):
                    continue

            jid = f"rm-{job.get('id', abs(hash(title + comp)))}"
            url = job.get("url", "")
            pub_date = (job.get("publication_date") or "")[:10]
            norm = normalize_job(
                id=jid,
                title=title,
                company=comp,
                description=desc,
                country=c_code,
                city="Remote",
                latitude=None,
                longitude=None,
                location_label=f"Remote · {loc}",
                employment_type=(job.get("job_type") or "Full-time").replace("_", " ").title(),
                workplace_type="remote",
                salary=job.get("salary") or "Competitive",
                skills=[str(s) for s in (job.get("tags") or [])[:8]],
                experience_level="Experienced",
                apply_url=url,
                source_url=url,
                posted_date=pub_date,
                source="remotive",
                is_demo=False,
            )
            self._cached_jobs[jid] = norm
            matched.append(norm)
            if len(matched) >= max_results:
                break

        return matched

    def get_job(self, job_id: str) -> dict | None:
        return self._cached_jobs.get(job_id)
