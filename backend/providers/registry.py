"""
Job Provider Registry and Search Aggregator.
Routes queries to live international and regional job providers.
"""

from providers.base import BaseJobProvider
from providers.france_travail_provider import FranceTravailProvider
from providers.arbeitnow_provider import ArbeitnowProvider
from providers.jobicy_provider import JobicyProvider
from providers.remotive_provider import RemotiveProvider
from providers.himalayas_provider import HimalayasProvider
from providers.adzuna_provider import AdzunaProvider


class ProviderRegistry:
    def __init__(self):
        self.providers: dict[str, BaseJobProvider] = {
            "adzuna": AdzunaProvider(),
            "france_travail": FranceTravailProvider(),
            "remotive": RemotiveProvider(),
            "himalayas": HimalayasProvider(),
            "jobicy": JobicyProvider(),
            "arbeitnow": ArbeitnowProvider(),
        }

    def get_statuses(self) -> list[dict]:
        """Return the health and credential status of every registered live job provider."""
        return [provider.get_status() for provider in self.providers.values()]

    def search_jobs(
        self,
        query: str = "",
        country: str = "IN",
        city: str = "",
        workplace_type: str = "ANY",
        contract_type: str | None = None,
        experience: str | None = None,
        max_results: int = 20,
    ) -> list[dict]:
        """
        Aggregate ONLY real, live job postings across applicable providers.
        """
        c_code = (country or "IN").upper().strip()
        wp = (workplace_type or "ANY").lower().strip()
        all_results: list[dict] = []
        seen_ids: set[str] = set()

        def _add(jobs: list[dict]):
            for j in jobs:
                if j["id"] not in seen_ids:
                    seen_ids.add(j["id"])
                    all_results.append(j)

        # 1. France: France Travail provider (official live listings)
        if c_code == "FR":
            _add(
                self.providers["france_travail"].search(
                    query=query,
                    country=c_code,
                    city=city,
                    workplace_type=workplace_type,
                    contract_type=contract_type,
                    experience=experience,
                    max_results=max_results,
                )
            )

        # 2. Adzuna: live regional listings (IN, US, GB, DE, FR, CA, AU, SG, NL) when credentials configured
        _add(
            self.providers["adzuna"].search(
                query=query,
                country=c_code,
                city=city,
                workplace_type=workplace_type,
                contract_type=contract_type,
                experience=experience,
                max_results=max_results,
            )
        )

        # 3. Arbeitnow: live for Germany, EU, US, UK, NL, IE, or remote
        if c_code in ("DE", "EU", "US", "GB", "NL", "IE") or wp == "remote":
            _add(
                self.providers["arbeitnow"].search(
                    query=query,
                    country=c_code,
                    city=city,
                    workplace_type=workplace_type,
                    contract_type=contract_type,
                    experience=experience,
                    max_results=10,
                )
            )

        # 4. Remotive, Himalayas, Jobicy: live global/India-eligible remote jobs
        if wp in ("remote", "any", ""):
            _add(
                self.providers["remotive"].search(
                    query=query,
                    country=c_code,
                    city=city,
                    workplace_type=workplace_type,
                    contract_type=contract_type,
                    experience=experience,
                    max_results=10,
                )
            )
            _add(
                self.providers["himalayas"].search(
                    query=query,
                    country=c_code,
                    city=city,
                    workplace_type=workplace_type,
                    contract_type=contract_type,
                    experience=experience,
                    max_results=10,
                )
            )
            _add(
                self.providers["jobicy"].search(
                    query=query,
                    country=c_code,
                    city=city,
                    workplace_type=workplace_type,
                    contract_type=contract_type,
                    experience=experience,
                    max_results=10,
                )
            )

        return all_results[:max_results]

    def get_job(self, job_id: str) -> dict | None:
        """Find a job offer across all registered providers."""
        for provider in self.providers.values():
            try:
                job = provider.get_job(job_id)
                if job:
                    return job
            except Exception:
                continue
        return None


# Global registry instance
provider_registry = ProviderRegistry()
