"""
Offline ranking benchmark for JobHunter job matching.
Computes NDCG@5, MRR (rel >= 2), and Precision@3 across a 25-pair labeled dataset.
"""

import json
import math
import os
import sys
from pathlib import Path
from unittest.mock import patch

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from cv_model import CVProfile  # noqa: E402
from utils import rag  # noqa: E402


def dcg_at_k(relevances: list[int], k: int = 5) -> float:
    return sum((2**rel - 1) / math.log2(idx + 2) for idx, rel in enumerate(relevances[:k]))


def ndcg_at_k(relevances: list[int], k: int = 5) -> float:
    ideal = sorted(relevances, reverse=True)
    idcg = dcg_at_k(ideal, k)
    return dcg_at_k(relevances, k) / idcg if idcg > 0 else 0.0


def mrr(relevances: list[int], min_rel: int = 2) -> float:
    for idx, rel in enumerate(relevances):
        if rel >= min_rel:
            return 1.0 / (idx + 1)
    return 0.0


def precision_at_k(relevances: list[int], k: int = 3, min_rel: int = 2) -> float:
    top = relevances[:k]
    return sum(1 for r in top if r >= min_rel) / len(top) if top else 0.0


def keyword_baseline_rank(profile: CVProfile, offers: list[dict]) -> list[dict]:
    """Simple keyword-overlap baseline (no semantic embeddings)."""
    skills = [s.lower() for s in (profile.tech_skills or [])]
    role_words = {w for w in profile.target_role.lower().split() if len(w) > 2}
    scored = []
    for o in offers:
        text = f"{o['title']} {' '.join(o.get('skills', []))} {o.get('description', '')}".lower()
        hits = sum(1 for s in skills if s in text) + sum(1 for w in role_words if w in o["title"].lower())
        scored.append({**o, "_kw": hits})
    scored.sort(key=lambda x: x["_kw"], reverse=True)
    return scored


def evaluate_method(dataset: list[dict], rank_fn) -> dict:
    ndcgs, mrrs, p3s = [], [], []
    per_case = []
    for case in dataset:
        profile = CVProfile(**case["profile"])
        ranked = rank_fn(profile, case["offers"])
        rels = [item["relevance"] for item in ranked]
        case_ndcg = ndcg_at_k(rels, 5)
        case_mrr = mrr(rels, min_rel=2)
        case_p3 = precision_at_k(rels, 3, min_rel=2)
        ndcgs.append(case_ndcg)
        mrrs.append(case_mrr)
        p3s.append(case_p3)
        per_case.append({
            "case": case["name"],
            "ndcg_at_5": round(case_ndcg, 4),
            "mrr": round(case_mrr, 4),
            "precision_at_3": round(case_p3, 4),
            "ranked_ids": [item["id"] for item in ranked],
        })
    n = len(dataset)
    return {
        "ndcg_at_5": round(sum(ndcgs) / n, 4),
        "mrr": round(sum(mrrs) / n, 4),
        "precision_at_3": round(sum(p3s) / n, 4),
        "cases": per_case,
    }


def main():
    dataset_path = Path(__file__).resolve().parent / "ranking_dataset.json"
    dataset = json.loads(dataset_path.read_text(encoding="utf-8"))

    # 1. Keyword-only baseline
    kw_res = evaluate_method(dataset, keyword_baseline_rank)

    # 2. JobHunter score_offers() using active rag backend
    def jobhunter_rank(profile: CVProfile, offers: list[dict]) -> list[dict]:
        with patch("utils.rag.get_latest_cv", return_value=profile):
            rag.cv_rag.index_cv(profile)
            return rag.score_offers(offers)

    jh_res = evaluate_method(dataset, jobhunter_rank)

    report = {
        "dataset_size": {"queries": len(dataset), "total_pairs": sum(len(c["offers"]) for c in dataset)},
        "rag_mode": "lightweight_cosine" if rag.USE_LIGHTWEIGHT_RAG else "sentence_transformers_MiniLM",
        "keyword_baseline": kw_res,
        "jobhunter_score_offers": jh_res,
    }

    out_path = Path(__file__).resolve().parent / "ranking_report.json"
    out_path.write_text(json.dumps(report, indent=2), encoding="utf-8")

    print(f"RAG Mode: {report['rag_mode']}")
    print(f"Dataset: {report['dataset_size']['queries']} queries, {report['dataset_size']['total_pairs']} pairs")
    print(f"Keyword Baseline   -> NDCG@5={kw_res['ndcg_at_5']:.4f} | MRR={kw_res['mrr']:.4f} | P@3={kw_res['precision_at_3']:.4f}")
    print(f"JobHunter Matcher  -> NDCG@5={jh_res['ndcg_at_5']:.4f} | MRR={jh_res['mrr']:.4f} | P@3={jh_res['precision_at_3']:.4f}")
    print(f"Saved report to {out_path}")


if __name__ == "__main__":
    main()
