"""
Offline ranking benchmark for JobHunter job matching.
Compares Keyword Baseline vs Dense-Only vs JobHunter Hybrid (BM25 + Dense + RRF).
Computes Recall@5, Precision@5, MRR (rel >= 2), and NDCG@5 across 25 labeled pairs.
"""

import json
import math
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


def precision_at_k(relevances: list[int], k: int = 5, min_rel: int = 2) -> float:
    top = relevances[:k]
    return sum(1 for r in top if r >= min_rel) / len(top) if top else 0.0


def recall_at_k(relevances: list[int], k: int = 5, min_rel: int = 2) -> float:
    total_rel = sum(1 for r in relevances if r >= min_rel)
    if total_rel == 0:
        return 0.0
    hits = sum(1 for r in relevances[:k] if r >= min_rel)
    return hits / total_rel


def keyword_baseline_rank(profile: CVProfile, offers: list[dict]) -> list[dict]:
    skills = [s.lower() for s in (profile.tech_skills or [])]
    role_words = {w for w in profile.target_role.lower().split() if len(w) > 2}
    scored = []
    for o in offers:
        text = f"{o['title']} {' '.join(o.get('skills', []))} {o.get('description', '')}".lower()
        hits = sum(1 for s in skills if s in text) + sum(1 for w in role_words if w in o["title"].lower())
        scored.append({**o, "_kw": hits})
    scored.sort(key=lambda x: x["_kw"], reverse=True)
    return scored


def dense_only_rank(profile: CVProfile, offers: list[dict]) -> list[dict]:
    with patch("utils.rag.get_latest_cv", return_value=profile), \
         patch("utils.rag.get_user_preferences", return_value={}):
        rag.cv_rag.index_cv(profile)
        return rag.score_offers(
            offers,
            weights={
                "semantic": 1.0,
                "lexical_bm25": 0.0,
                "rrf": 0.0,
                "skill_overlap": 0.0,
                "role_alignment": 0.0,
                "preference_match": 0.0,
            },
        )


def hybrid_rank(profile: CVProfile, offers: list[dict]) -> list[dict]:
    with patch("utils.rag.get_latest_cv", return_value=profile), \
         patch("utils.rag.get_user_preferences", return_value={}):
        rag.cv_rag.index_cv(profile)
        return rag.score_offers(offers)


def evaluate_method(dataset: list[dict], rank_fn) -> dict:
    ndcgs, mrrs, p5s, r5s = [], [], [], []
    per_case = []
    for case in dataset:
        profile = CVProfile(**case["profile"])
        ranked = rank_fn(profile, case["offers"])
        rels = [item["relevance"] for item in ranked]
        case_ndcg = ndcg_at_k(rels, 5)
        case_mrr = mrr(rels, min_rel=2)
        case_p5 = precision_at_k(rels, 5, min_rel=2)
        case_r5 = recall_at_k(rels, 5, min_rel=2)
        ndcgs.append(case_ndcg)
        mrrs.append(case_mrr)
        p5s.append(case_p5)
        r5s.append(case_r5)
        per_case.append({
            "case": case["name"],
            "ndcg_at_5": round(case_ndcg, 4),
            "mrr": round(case_mrr, 4),
            "precision_at_5": round(case_p5, 4),
            "recall_at_5": round(case_r5, 4),
            "ranked_ids": [item["id"] for item in ranked],
        })
    n = len(dataset)
    return {
        "ndcg_at_5": round(sum(ndcgs) / n, 4),
        "mrr": round(sum(mrrs) / n, 4),
        "precision_at_5": round(sum(p5s) / n, 4),
        "recall_at_5": round(sum(r5s) / n, 4),
        "cases": per_case,
    }


def main():
    dataset_path = Path(__file__).resolve().parent / "ranking_dataset.json"
    dataset = json.loads(dataset_path.read_text(encoding="utf-8"))

    kw_res = evaluate_method(dataset, keyword_baseline_rank)
    dense_res = evaluate_method(dataset, dense_only_rank)
    hybrid_res = evaluate_method(dataset, hybrid_rank)

    report = {
        "dataset_version": "1.1-synthetic-annotated",
        "methodology": "5 synthetic candidate profiles x 5 graded job descriptions (relevance 0-3). Relevant threshold for MRR/P@5/R@5 is rel >= 2.",
        "dataset_size": {"queries": len(dataset), "total_pairs": sum(len(c["offers"]) for c in dataset)},
        "rag_mode": "lightweight_cosine" if rag.USE_LIGHTWEIGHT_RAG else "sentence_transformers_MiniLM",
        "keyword_baseline": kw_res,
        "dense_only": dense_res,
        "hybrid_bm25_rrf": hybrid_res,
    }

    out_path = Path(__file__).resolve().parent / "ranking_report.json"
    out_path.write_text(json.dumps(report, indent=2), encoding="utf-8")

    print(f"RAG Mode: {report['rag_mode']} | Dataset: {report['dataset_version']}")
    for label, res in [("Keyword Baseline", kw_res), ("Dense/Cosine Only", dense_res), ("Hybrid BM25+RRF", hybrid_res)]:
        print(f"{label:18s} -> NDCG@5={res['ndcg_at_5']:.4f} | MRR={res['mrr']:.4f} | P@5={res['precision_at_5']:.4f} | R@5={res['recall_at_5']:.4f}")


if __name__ == "__main__":
    main()
