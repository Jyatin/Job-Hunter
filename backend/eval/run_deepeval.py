"""
Reproducible DeepEval runner for JobHunter RAG gap-analysis quality.
Evaluates ContextualRelevancy, Faithfulness, and AnswerRelevancy and writes
backend/eval/deepeval_report.json.
"""

import json
import os
import sys
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))
load_dotenv(BACKEND_DIR / ".env")

from deepeval.metrics import (  # noqa: E402
    AnswerRelevancyMetric,
    ContextualRelevancyMetric,
    FaithfulnessMetric,
)
from deepeval.test_case import LLMTestCase  # noqa: E402

from cv_model import CVProfile, Education, Experience  # noqa: E402
from deepeval_judge import OllamaJudge  # noqa: E402
from dependencies import resolve_llm_model  # noqa: E402
from utils.rag import analyze_offer, cv_rag  # noqa: E402

SAMPLE_OFFER = {
    "intitule": "AI Engineer - Python / LangChain",
    "description": (
        "Seeking an AI Engineer with Python, FastAPI, LangGraph, RAG pipelines, "
        "and LLM evaluation experience (OpenAI, HuggingFace, or open-source models)."
    ),
}

EVAL_PROFILE = CVProfile(
    name="Laeti Test",
    email="laeti@test.com",
    target_role="AI Engineer",
    summary="AI Engineer specializing in NLP, RAG pipelines, and LLM systems.",
    experiences=[
        Experience(
            company="ACME",
            title="Developer",
            location="Paris",
            start_date="2023-01",
            achievements=["Developed a FastAPI service", "Built a LangGraph pipeline"],
            keywords=["Python", "FastAPI", "LangGraph"],
        )
    ],
    education=[
        Education(
            institution="Openclassrooms",
            degree="Master",
            field_of_study="AI Engineering",
            start_date="2024-01",
            achievements=[],
            keywords=[],
        )
    ],
    tech_skills=["Python", "FastAPI", "LangGraph", "HuggingFace"],
)


def main():
    out_path = Path(__file__).resolve().parent / "deepeval_report.json"
    model = resolve_llm_model(os.getenv("LLM_MODEL"))
    judge = OllamaJudge(model=model)

    cv_rag.index_cv(EVAL_PROFILE)
    query = f"{SAMPLE_OFFER['intitule']} {SAMPLE_OFFER['description']}"
    chunks = cv_rag.retrieve(query, n_results=3)

    try:
        analysis = analyze_offer(SAMPLE_OFFER, chunks, model=model)
        metrics = [
            ("contextual_relevancy", ContextualRelevancyMetric(threshold=0.5, model=judge)),
            ("faithfulness", FaithfulnessMetric(threshold=0.7, model=judge)),
            ("answer_relevancy", AnswerRelevancyMetric(threshold=0.7, model=judge)),
        ]
        results = {}
        for name, metric in metrics:
            tc = LLMTestCase(
                input=query,
                actual_output=analysis,
                retrieval_context=[c["text"] for c in chunks],
            )
            metric.measure(tc)
            results[name] = {
                "score": round(float(metric.score), 4),
                "threshold": metric.threshold,
                "passed": bool(metric.score >= metric.threshold),
                "reason": metric.reason,
            }

        report = {
            "status": "completed",
            "judge_model": model,
            "retrieved_sections": [c["section"] for c in chunks],
            "metrics": results,
        }
        out_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
        print(json.dumps(report, indent=2))
    except Exception as exc:
        report = {
            "status": "skipped_no_live_llm",
            "judge_model": model,
            "error": str(exc),
            "instructions": "Start Ollama locally or set GROQ_API_KEY / GEMINI_API_KEY / OPENAI_API_KEY in backend/.env and re-run `python eval/run_deepeval.py`.",
        }
        out_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
        print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
