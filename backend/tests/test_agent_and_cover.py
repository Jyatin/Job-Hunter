from unittest.mock import MagicMock, patch
from fastapi.testclient import TestClient

from main import app
from utils.database import save_cv
from graphs.chat_graph import _get_cv_rag_context
from utils.rag import cv_rag

client = TestClient(app)


def test_cover_generate_respects_llm_headers(sample_profile):
    save_cv(sample_profile)
    mock_resp = MagicMock()
    mock_resp.choices = [MagicMock(message=MagicMock(content="Dear Hiring Manager, tailored letter."))]

    with patch("nodes.assemble_cover_letter_node.completion", return_value=mock_resp) as mock_comp:
        res = client.post(
            "/cover/generate",
            json={"intitule": "AI Engineer", "summary": ["Build RAG pipelines"]},
            headers={"X-Llm-Model": "groq/llama-3.3-70b-versatile", "X-Llm-Api-Key": "test-key"},
        )

    assert res.status_code == 200
    assert "tailored letter" in res.json()["cover_letter"]
    call_kwargs = mock_comp.call_args.kwargs
    assert call_kwargs["model"] == "groq/llama-3.3-70b-versatile"
    assert call_kwargs["api_key"] == "test-key"


def test_chat_tool_calling_and_cv_rag_grounding(sample_profile):
    save_cv(sample_profile)
    cv_rag.index_cv(sample_profile)

    ctx = _get_cv_rag_context("FastAPI Python")
    assert "Laeti Test" in ctx
    assert "Python" in ctx

    # First LLM turn requests retrieve_cv_context tool; second turn returns final answer
    tc = MagicMock()
    tc.id = "call_1"
    tc.function.name = "retrieve_cv_context"
    tc.function.arguments = '{"query": "Python FastAPI"}'

    turn1 = MagicMock()
    turn1.choices = [MagicMock(message=MagicMock(content="", tool_calls=[tc]))]
    turn2 = MagicMock()
    turn2.choices = [MagicMock(message=MagicMock(content="Based on your CV, highlight FastAPI.", tool_calls=None))]

    with patch("graphs.chat_graph.completion", side_effect=[turn1, turn2]):
        res = client.post(
            "/chat",
            json={"message": "What should I highlight?", "history": [], "thread_id": "test-thread-1"},
            headers={"X-Llm-Model": "groq/llama-3.3-70b-versatile", "X-Llm-Api-Key": "test-key"},
        )

    assert res.status_code == 200
    data = res.json()
    assert data["thread_id"] == "test-thread-1"
    assert "retrieve_cv_context" in data["tools_used"]
    assert "FastAPI" in data["response"]
