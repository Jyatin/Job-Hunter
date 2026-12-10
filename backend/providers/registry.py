"""
Job Provider Registry and Search Aggregator.
Routes queries concurrently across live international and regional job providers with TTL caching.
"""

from concurrent.futures import ThreadPoolExecutor, as_completed
import logging
import os
import threading
import time

from providers.base import BaseJobProvider
from providers.france_travail_provider import FranceTravailProvider
from providers.arbeitnow_provider import ArbeitnowProvider
from providers.jobicy_provider import JobicyProvider
from providers.remotive_provider import RemotiveProvider
from providers.himalayas_provider import HimalayasProvider
from providers.adzuna_provider import AdzunaProvider

logger = logging.getLogger("jobhunter.providers")


class ProviderRegistry:
    def __init__(self, cache_ttl_seconds: int | None = None, provider_timeout_seconds: float = 10.0):
        self.providers: dict[str, BaseJobProvider] = {
            "adzuna": AdzunaProvider(),
            "france_travail": FranceTravailProvider(),
            "remotive": RemotiveProvider(),
            "himalayas": HimalayasProvider(),
            "jobicy": JobicyProvider(),
            "arbeitnow": ArbeitnowProvider(),
        }
        self.cache_ttl_seconds = (
            cache_ttl_seconds
            if cache_ttl_seconds is not None
            else int(os.getenv("JOB_CACHE_TTL_SECONDS", "300"))
        )
        self.provider_timeout_seconds = provider_timeout_seconds
        self._cache: dict[tuple, tuple[float, list[dict]]] = {}
        self._cache_lock = threading.Lock()

    def clear_cache(self) -> None:
        """Invalidate all cached provider search responses."""
        with self._cache_lock:
            self._cache.clear()

    def get_statuses(self) -> list[dict]:
        """Return the health and credential status of every registered live job provider."""
        return [provider.get_status() for provider in self.providers.values()]

    def _select_tasks(
        self,
        query: str,
        c_code: str,
        city: str,
        workplace_type: str,
        wp: str,
        contract_type: str | None,
        experience: str | None,
        max_results: int,
    ) -> list[tuple[str, int]]:
        tasks: list[tuple[str, int]] = []
        if c_code == "FR":
            tasks.append(("france_travail", max_results))
        tasks.append(("adzuna", max_results))
        if c_code in ("DE", "EU", "US", "GB", "NL", "IE") or wp == "remote":
            tasks.append(("arbeitnow", 10))
        if wp in ("remote", "any", ""):
            tasks.extend([("remotive", 10), ("himalayas", 10), ("jobicy", 10)])
        return tasks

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
        """Aggregate live job postings concurrently across applicable providers with TTL caching."""
        t_start = time.perf_counter()
        c_code = (country or "IN").upper().strip()
        wp = (workplace_type or "ANY").lower().strip()
        cache_key = (
            (query or "").lower().strip(),
            c_code,
            (city or "").lower().strip(),
            wp,
            contract_type or "",
            experience or "",
            max_results,
        )

        if self.cache_ttl_seconds > 0:
            with self._cache_lock:
                cached = self._cache.get(cache_key)
                if cached and (time.monotonic() - cached[0]) < self.cache_ttl_seconds:
                    logger.info("provider_search cache=hit results=%d", len(cached[1]))
                    return [dict(item) for item in cached[1]]

        tasks = self._select_tasks(query, c_code, city, workplace_type, wp, contract_type, experience, max_results)
        provider_results: dict[str, list[dict]] = {}

        def _run_provider(name: str, limit: int) -> tuple[str, list[dict], float]:
            t0 = time.perf_counter()
            jobs = self.providers[name].search(
                query=query,
                country=c_code,
                city=city,
                workplace_type=workplace_type,
                contract_type=contract_type,
                experience=experience,
                max_results=limit,
            )
            return name, jobs or [], (time.perf_counter() - t0) * 1000

        with ThreadPoolExecutor(max_workers=min(5, len(tasks) or 1)) as pool:
            future_map = {pool.submit(_run_provider, name, limit): name for name, limit in tasks}
            for future in as_completed(future_map):
                name = future_map[future]
                try:
                    _, jobs, elapsed_ms = future.result(timeout=self.provider_timeout_seconds)
                    provider_results[name] = jobs
                    logger.info("provider=%s latency_ms=%.1f count=%d", name, elapsed_ms, len(jobs))
                except Exception as exc:
                    provider_results[name] = []
                    logger.warning("provider=%s error=%s", name, exc)

        # Preserve deterministic provider priority order while deduplicating
        all_results: list[dict] = []
        seen_ids: set[str] = set()
        for name, _ in tasks:
            for job in provider_results.get(name, []):
                if job["id"] not in seen_ids:
                    seen_ids.add(job["id"])
                    all_results.append(job)

        final = all_results[:max_results]
        if self.cache_ttl_seconds > 0 and final:
            with self._cache_lock:
                self._cache[cache_key] = (time.monotonic(), [dict(item) for item in final])

        logger.info(
            "provider_search cache=miss total_ms=%.1f results=%d",
            (time.perf_counter() - t_start) * 1000,
            len(final),
        )
        return final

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


provider_registry = ProviderRegistry()
