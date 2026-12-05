"""
Jobicy Remote Job Provider.
Free, live international remote job listings with zero credentials needed.
API: https://jobicy.com/api/v2/remote-jobs
"""

import httpx
from providers.base import BaseJobProvider, normalize_job

API_URL = "https://jobicy.com/api/v2/remote-jobs"

class JobicyProvider(BaseJobProvider):
    name = "jobicy"
    requires_credentials = False

    def __init__(self):
        self._cached_jobs: dict[str, dict] = {}

    def get_status(self) -> dict:
        return {
            "name": "Jobicy Worldwide Remote",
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
        # If user explicitly requested strictly on-site, skip remote provider
        if (workplace_type or "").lower().strip() == "on-site":
            return []

        params = {"count": 30}
        if query:
            params["tag"] = query

        try:
            response = httpx.get(
                API_URL,
                params=params,
                timeout=8.0,
                headers={"User-Agent": "JobHunter-Agent/2.0"},
            )
            if response.status_code != 200:
                return []
            data = response.json()
            raw_jobs = data.get("jobs", [])
        except Exception:
            return []

        q = (query or "").lower().strip()
        matched = []

        for job in raw_jobs:
            title = job.get("jobTitle", "")
            comp = job.get("companyName", "")
            desc = job.get("jobDescription", "")
            geo = job.get("jobGeo", "Anywhere")
            url = job.get("url", "")
            pub_date = job.get("pubDate", "")
            job_type = job.get("jobType", ["Full-Time"])
            emp_type = job_type[0] if isinstance(job_type, list) and job_type else "Full-time"

            if q:
                searchable = f"{title} {comp} {desc} {geo}".lower()
                if q not in searchable:
                    continue

            jid = f"jb-{job.get('id', hash(title + comp))}"
            norm = normalize_job(
                id=jid,
                title=title,
                company=comp,
                description=desc,
                country=country.upper() if country else "REMOTE",
                city="Remote",
                latitude=None,  # Pure remote
                longitude=None,
                location_label=f"Remote · {geo}",
                employment_type=emp_type,
                workplace_type="remote",
                salary=job.get("annualSalaryMin", "") and f"${job.get('annualSalaryMin')} - ${job.get('annualSalaryMax', '')}" or "Competitive",
                skills=[s.strip() for s in job.get("jobIndustry", []) if s],
                experience_level=job.get("jobLevel", "Experienced"),
                apply_url=url,
                source_url=url,
                posted_date=pub_date,
                source="jobicy",
                is_demo=False,
            )
            self._cached_jobs[jid] = norm
            matched.append(norm)

            if len(matched) >= max_results:
                break

        return matched

    def get_job(self, job_id: str) -> dict | None:
        if job_id in self._cached_jobs:
            return self._cached_jobs[job_id]
        self.search(max_results=30)
        return self._cached_jobs.get(job_id)
