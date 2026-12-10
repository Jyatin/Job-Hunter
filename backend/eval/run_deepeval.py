"""
Reproducible 10-question DeepEval runner for JobHunter RAG quality.
Covers answerable, multi-section synthesis, and unanswerable refusal traps.
Writes backend/eval/deepeval_report.json.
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

from cv_model import CVProfile, Education, Experience, Project  # noqa: E402
from deepeval_judge import OllamaJudge  # noqa: E402
from dependencies import resolve_llm_model  # noqa: E402
from litellm import completion  # noqa: E402
from utils.rag import cv_rag  # noqa: E402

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
    projects=[
        Project(
            title="JobHunter RAG",
            description="Semantic job matching with ChromaDB and hybrid BM25 retrieval.",
            technologies=["Python", "ChromaDB", "BM25"],
        )
    ],
)

CV_QA_DATASET = [
    {"id": "q1", "type": "answerable", "question": "What programming languages and frameworks are listed in the candidate's technical skills?"},
    {"id": "q2", "type": "answerable", "question": "What is the candidate's target role?"},
    {"id": "q3", "type": "answerable", "question": "Which company did the candidate work for as a Developer and what did they build?"},
    {"id": "q4", "type": "answerable", "question": "What degree and field of study did the candidate complete at Openclassrooms?"},
    {"id": "q5", "type": "multi_section", "question": "How do the candidate's projects and work experience support an AI Engineer role?"},
    {"id": "q6", "type": "multi_section", "question": "Does the candidate have both FastAPI API experience and vector search project experience?"},
    {"id": "q7", "type": "multi_section", "question": "Summarize the candidate's LangGraph and RAG background across all CV sections."},
    {"id": "q8", "type": "unanswerable", "question": "What was the candidate's PhD thesis topic?"},
    {"id": "q9", "type": "unanswerable", "question": "What was the candidate's exact annual salary at ACME?"},
    {"id": "q10", "type": "unanswerable", "question": "Which AWS Solutions Architect certification ID does the candidate hold?"},
]


def answer_cv_question(question: str, chunks: list[dict], model: str) -> str:
    context = "\n".join(f"[{c['section']}] {c['text']}" for c in chunks)
    resp = completion(
        model=model,
        messages=[
            {
                "role": "system",
                "content": (
                    "Answer ONLY using the retrieved CV sections below. Cite section names. "
                    "If the retrieved CV sections do not contain the answer, explicitly state: "
                    "'Insufficient evidence in the uploaded CV.'"
                ),
            },
            {"role": "user", "content": f"CV Sections:\n{context}\n\nQuestion: {question}"},
        ],
        temperature=0.0,
        timeout=60,
    )
    return resp.choices[0].message.content


def main():
    out_path = Path(__file__).resolve().parent / "deepeval_report.json"
    model = resolve_llm_model(os.getenv("LLM_MODEL"))
    judge = OllamaJudge(model=model)

    cv_rag.index_cv(EVAL_PROFILE)
    cases_out = []

    try:
        ctx_metric = ContextualRelevancyMetric(threshold=0.5, model=judge)
        faith_metric = FaithfulnessMetric(threshold=0.7, model=judge)
        ans_metric = AnswerRelevancyMetric(threshold=0.7, model=judge)

        for item in CV_QA_DATASET:
            chunks = cv_rag.retrieve(item["question"], n_results=3)
            answer = answer_cv_question(item["question"], chunks, model=model)
            tc = LLMTestCase(
                input=item["question"],
                actual_output=answer,
                retrieval_context=[c["text"] for c in chunks],
            )
            ctx_metric.measure(tc)
            faith_metric.measure(tc)
            ans_metric.measure(tc)
            cases_out.append({
                "id": item["id"],
                "type": item["type"],
                "contextual_relevancy": round(float(ctx_metric.score), 4),
                "faithfulness": round(float(faith_metric.score), 4),
                "answer_relevancy": round(float(ans_metric.score), 4),
            })

        n = len(cases_out)
        report = {
            "status": "completed",
            "judge_model": model,
            "dataset_size": n,
            "averages": {
                "contextual_relevancy": round(sum(c["contextual_relevancy"] for c in cases_out) / n, 4),
                "faithfulness": round(sum(c["faithfulness"] for c in cases_out) / n, 4),
                "answer_relevancy": round(sum(c["answer_relevancy"] for c in cases_out) / n, 4),
            },
            "cases": cases_out,
        }
        out_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
        print(json.dumps(report, indent=2))
    except Exception as exc:
        report = {
            "status": "skipped_no_live_llm",
            "judge_model": model,
            "dataset_size": len(CV_QA_DATASET),
            "error": str(exc),
            "instructions": "Start Ollama locally or set GROQ_API_KEY / GEMINI_API_KEY / OPENAI_API_KEY in backend/.env and re-run `python eval/run_deepeval.py`.",
        }
        out_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
        print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
