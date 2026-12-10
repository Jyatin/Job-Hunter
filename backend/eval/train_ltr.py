"""
Train and cross-validate a Learning-to-Rank (LTR) feature combiner for JobHunter
using 10-fold Leave-One-Query-Out Cross-Validation (LOOCV) on ranking_dataset.json.
Saves learned weights to backend/eval/ltr_weights.json and metrics to ltr_report.json.
"""

import json
import sys
from pathlib import Path
from unittest.mock import patch

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from cv_model import CVProfile  # noqa: E402
from eval.benchmark_ranking import mrr, ndcg_at_k, precision_at_k, recall_at_k  # noqa: E402
from utils import rag  # noqa: E402

FEATURE_KEYS = ["semantic", "lexical_bm25", "rrf", "skill_overlap", "role_alignment", "preference_match"]


def extract_features_for_dataset(dataset: list[dict]) -> list[dict]:
    """Compute feature vectors and ground-truth relevance for all query-offer pairs."""
    extracted = []
    for case in dataset:
        profile = CVProfile(**case["profile"])
        with patch("utils.rag.get_latest_cv", return_value=profile), \
             patch("utils.rag.get_user_preferences", return_value={}):
            rag.cv_rag.index_cv(profile)
            scored = rag.score_offers(case["offers"])
        by_id = {item["id"]: item for item in scored}
        rows = []
        for o in case["offers"]:
            bd = by_id[o["id"]]["score_breakdown"]
            rows.append({
                "id": o["id"],
                "relevance": o["relevance"],
                "features": [float(bd[k]) for k in FEATURE_KEYS],
            })
        extracted.append({"name": case["name"], "rows": rows})
    return extracted


def fit_nonneg_ridge_gd(X: list[list[float]], y: list[float], l2: float = 0.5, lr: float = 0.05, epochs: int = 400) -> list[float]:
    """Fit non-negative normalized weights via L2-regularized projected gradient descent."""
    n_feat = len(FEATURE_KEYS)
    w = [1.0 / n_feat] * n_feat
    n = max(1, len(X))
    for _ in range(epochs):
        grads = [0.0] * n_feat
        for xi, yi in zip(X, y):
            pred = sum(wj * xij for wj, xij in zip(w, xi))
            err = pred - (yi / 3.0)
            for j in range(n_feat):
                grads[j] += (2.0 / n) * err * xi[j]
        for j in range(n_feat):
            w[j] = max(0.0, w[j] - lr * (grads[j] + 2.0 * l2 * w[j]))
        total = sum(w)
        if total > 0:
            w = [wj / total for wj in w]
        else:
            w = [1.0 / n_feat] * n_feat
    return [round(wj, 4) for wj in w]


def main():
    dataset_path = Path(__file__).resolve().parent / "ranking_dataset.json"
    dataset = json.loads(dataset_path.read_text(encoding="utf-8"))
    groups = extract_features_for_dataset(dataset)

    # 10-fold Leave-One-Query-Out Cross-Validation
    loocv_ndcg, loocv_mrr, loocv_p5, loocv_r5 = [], [], [], []
    for hold_idx in range(len(groups)):
        X_train, y_train = [], []
        for idx, g in enumerate(groups):
            if idx == hold_idx:
                continue
            for r in g["rows"]:
                X_train.append(r["features"])
                y_train.append(float(r["relevance"]))
        fold_w = fit_nonneg_ridge_gd(X_train, y_train)

        test_rows = groups[hold_idx]["rows"]
        ranked = sorted(
            test_rows,
            key=lambda r: sum(wj * xij for wj, xij in zip(fold_w, r["features"])),
            reverse=True,
        )
        rels = [r["relevance"] for r in ranked]
        loocv_ndcg.append(ndcg_at_k(rels, 5))
        loocv_mrr.append(mrr(rels, min_rel=2))
        loocv_p5.append(precision_at_k(rels, 5, min_rel=2))
        loocv_r5.append(recall_at_k(rels, 5, min_rel=2))

    # Fit final weights on all 10 queries
    X_all = [r["features"] for g in groups for r in g["rows"]]
    y_all = [float(r["relevance"]) for g in groups for r in g["rows"]]
    final_w = fit_nonneg_ridge_gd(X_all, y_all)
    weights_dict = {k: v for k, v in zip(FEATURE_KEYS, final_w)}

    weights_path = Path(__file__).resolve().parent / "ltr_weights.json"
    weights_path.write_text(json.dumps(weights_dict, indent=2), encoding="utf-8")

    n = len(groups)
    report = {
        "method": "10-fold Leave-One-Query-Out CV (Projected Ridge GD)",
        "rag_mode": "lightweight_cosine" if rag.USE_LIGHTWEIGHT_RAG else "sentence_transformers_MiniLM",
        "loocv_metrics": {
            "ndcg_at_5": round(sum(loocv_ndcg) / n, 4),
            "mrr": round(sum(loocv_mrr) / n, 4),
            "precision_at_5": round(sum(loocv_p5) / n, 4),
            "recall_at_5": round(sum(loocv_r5) / n, 4),
        },
        "learned_weights": weights_dict,
    }
    report_path = Path(__file__).resolve().parent / "ltr_report.json"
    report_path.write_text(json.dumps(report, indent=2), encoding="utf-8")

    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
