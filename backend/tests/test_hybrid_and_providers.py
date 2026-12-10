from unittest.mock import MagicMock, patch
from fastapi.testclient import TestClient

from main import app
from providers.registry import ProviderRegistry
from utils.database import save_cv
from utils.rag import BM25Scorer, cv_rag, reciprocal_rank_fusion, score_offers, tokenize_tech

client = TestClient(app)


def test_tokenize_tech_preserves_exact_terms():
    tokens = tokenize_tech("Experience with C++, Node.js, PostgreSQL, CI/CD, and JWT!")
    assert "c++" in tokens
    assert "node.js" in tokens
    assert "postgresql" in tokens
    assert "ci/cd" in tokens
    assert "jwt" in tokens


def test_bm25_and_rrf_ranking():
    docs = [
        "Built microservices with C++ and Kubernetes.",
        "Frontend UI with React and Tailwind CSS.",
        "Python FastAPI backend with PostgreSQL.",
    ]
    bm25 = BM25Scorer(docs)
    scores = bm25.score_all("C++ Kubernetes")
    assert scores[0] > scores[1]
    assert scores[0] > scores[2]

    fused = reciprocal_rank_fusion([["a", "b", "c"], ["b", "a", "c"]])
    assert fused["a"] == fused["b"]
    assert fused["a"] > fused["c"]


def test_hybrid_retrieve_and_explainable_score_offers(sample_profile):
    save_cv(sample_profile)
    cv_rag.index_cv(sample_profile)
    hybrid = cv_rag.retrieve_hybrid("Python FastAPI AI Engineer", n_results=3, mode="hybrid")
    assert len(hybrid) == 3
    assert all("rrf_score" in h for h in hybrid)

    offers = [
        {"id": "1", "title": "AI Engineer", "skills": ["Python", "FastAPI"], "description": "Build AI APIs with Docker."},
        {"id": "2", "title": "Sales Rep", "skills": ["CRM"], "description": "Outbound B2B sales."},
    ]
    with patch("utils.rag.get_latest_cv", return_value=sample_profile):
        ranked = score_offers(offers)
    assert ranked[0]["id"] == "1"
    assert "score_breakdown" in ranked[0]
    assert "matched_skills" in ranked[0]
    assert "missing_skills" in ranked[0]


def test_provider_registry_concurrency_dedup_timeout_and_cache():
    reg = ProviderRegistry(cache_ttl_seconds=60, provider_timeout_seconds=1.0)
    mock_ok = MagicMock()
    mock_ok.search.return_value = [{"id": "job-1", "title": "Dev"}, {"id": "job-2", "title": "ML"}]
    mock_dup_and_fail = MagicMock()
    mock_dup_and_fail.search.side_effect = RuntimeError("provider down")

    reg.providers["adzuna"] = mock_ok
    reg.providers["remotive"] = mock_dup_and_fail
    reg.providers["himalayas"] = mock_ok
    reg.providers["jobicy"] = mock_ok

    res1 = reg.search_jobs(query="Python", country="IN", max_results=10)
    assert [j["id"] for j in res1] == ["job-1", "job-2"]  # deduplicated + survived failure
    calls_after_first = mock_ok.search.call_count

    # Cache hit should not invoke providers again
    res2 = reg.search_jobs(query="Python", country="IN", max_results=10)
    assert res2 == res1
    assert mock_ok.search.call_count == calls_after_first

    reg.clear_cache()
    reg.search_jobs(query="Python", country="IN", max_results=10)
    assert mock_ok.search.call_count > calls_after_first


def test_cv_import_rejects_invalid_pdf_header():
    res = client.post(
        "/cv/import",
        files={"file": ("fake.pdf", b"not-a-pdf-content", "application/pdf")},
    )
    assert res.status_code == 400
    assert "Invalid PDF" in res.json()["detail"]


def test_session_id_user_isolation(sample_profile):
    save_cv(sample_profile, user_id="user-alpha")
    r_alpha = client.get("/cv/latest", headers={"X-Session-Id": "user-alpha"})
    r_beta = client.get("/cv/latest", headers={"X-Session-Id": "user-beta"})
    assert r_alpha.status_code == 200
    assert r_alpha.json()["cv"]["name"] == sample_profile.name
    assert r_beta.status_code == 200
    assert r_beta.json()["cv"] is None


def test_chat_stream_sse_events(sample_profile):
    save_cv(sample_profile, user_id="stream-user")
    mock_resp = MagicMock()
    mock_resp.choices = [MagicMock(message=MagicMock(content="Hello streamed career advice", tool_calls=None))]
    with patch("graphs.chat_graph.completion", return_value=mock_resp):
        res = client.post(
            "/chat/stream",
            json={"message": "Hi", "history": [], "thread_id": "sse-1"},
            headers={"X-Session-Id": "stream-user", "X-Llm-Model": "groq/llama-3.3-70b-versatile", "X-Llm-Api-Key": "k"},
        )
    assert res.status_code == 200
    assert "event: status" in res.text
    assert "event: token" in res.text
    assert "event: done" in res.text
    assert "Hello" in res.text
