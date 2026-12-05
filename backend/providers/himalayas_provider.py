"""
Himalayas Remote & Global Tech Job Provider.
Free, live international remote job listings with zero credentials needed.
API: https://himalayas.app/jobs/api
"""

import datetime
import html
import re
import httpx
from providers.base import BaseJobProvider, normalize_job

API_URL = "https://himalayas.app/jobs/api"


def _strip_html(raw: str) -> str:
    text = re.sub(r"<[^>]+>", " ", raw or "")
    text = html.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


class HimalayasProvider(BaseJobProvider):
    name = "himalayas"
    requires_credentials = False

    def __init__(self):
        self._cached_jobs: dict[str, dict] = {}

    def get_status(self) -> dict:
        return {
            "name": "Himalayas Global Remote",
            "status": "WORKING",
            "message": "Live worldwide remote tech & engineering jobs feed (No API key required).",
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

        try:
            response = httpx.get(
                API_URL,
                params={"limit": 50},
                timeout=8.0,
                headers={"User-Agent": "JobHunter-Agent/2.0"},
            )
            if response.status_code != 200:
                return []
            raw_jobs = response.json().get("jobs", [])
        except Exception:
            return []

        c_code = (country or "IN").upper().strip()
        country_names = {
            "IN": ("india", "apac", "asia", "worldwide", "global"),
            "US": ("united states", "usa", "us", "worldwide", "global"),
            "GB": ("united kingdom", "uk", "europe", "worldwide", "global"),
            "DE": ("germany", "europe", "worldwide", "global"),
            "FR": ("france", "europe", "worldwide", "global"),
            "CA": ("canada", "worldwide", "global"),
            "AU": ("australia", "apac", "worldwide", "global"),
            "SG": ("singapore", "apac", "asia", "worldwide", "global"),
            "NL": ("netherlands", "europe", "worldwide", "global"),
            "IE": ("ireland", "europe", "worldwide", "global"),
        }.get(c_code, ("worldwide", "global"))

        q_tokens = [t for t in (query or "").lower().split() if len(t) > 1]
        matched = []

        for job in raw_jobs:
            title = job.get("title", "")
            comp = job.get("companyName", "")
            desc = _strip_html(job.get("description") or job.get("excerpt") or "")
            restrictions = [str(r) for r in (job.get("locationRestrictions") or [])]

            # Empty locationRestrictions means worldwide
            if restrictions:
                joined_loc = " ".join(restrictions).lower()
                if not any(k in joined_loc for k in country_names):
                    continue

            if q_tokens:
                cats = " ".join(job.get("categories") or [])
                searchable = f"{title} {comp} {cats} {desc[:400]}".lower()
                if not any(t in searchable for t in q_tokens):
                    continue

            loc_label = f"Remote · {', '.join(restrictions)}" if restrictions else "Remote · Worldwide"
            url = job.get("applicationLink") or job.get("guid") or ""
            slug = (job.get("guid") or title + comp).split("/")[-1][:24]
            jid = f"hm-{slug}"

            min_sal = job.get("minSalary")
            max_sal = job.get("maxSalary")
            curr = job.get("currency") or "USD"
            if min_sal and max_sal:
                salary = f"{curr} {min_sal:,} - {max_sal:,}"
            elif min_sal:
                salary = f"{curr} {min_sal:,}+"
            else:
                salary = "Competitive"

            pub_ts = job.get("pubDate")
            posted = ""
            if isinstance(pub_ts, (int, float)):
                try:
                    posted = datetime.datetime.fromtimestamp(pub_ts, tz=datetime.timezone.utc).strftime("%Y-%m-%d")
                except Exception:
                    posted = ""

            seniority = job.get("seniority") or []
            exp_lvl = seniority[0] if isinstance(seniority, list) and seniority else "Experienced"

            norm = normalize_job(
                id=jid,
                title=title,
                company=comp,
                description=desc,
                country=c_code,
                city="Remote",
                latitude=None,
                longitude=None,
                location_label=loc_label,
                employment_type=job.get("employmentType") or "Full-time",
                workplace_type="remote",
                salary=salary,
                skills=[c.replace("-", " ") for c in (job.get("categories") or [])[:6]],
                experience_level=exp_lvl,
                apply_url=url,
                source_url=url,
                posted_date=posted,
                source="himalayas",
                is_demo=False,
            )
            self._cached_jobs[jid] = norm
            matched.append(norm)
            if len(matched) >= max_results:
                break

        return matched

    def get_job(self, job_id: str) -> dict | None:
        return self._cached_jobs.get(job_id)
