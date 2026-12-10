from collections import Counter
import math
import os
import re
import json
import time
from litellm import completion
from cv_model import CVProfile
from utils.database import get_latest_cv, get_user_preferences

MODEL_NAME = "paraphrase-multilingual-MiniLM-L12-v2"  # multilingual for French support
COLLECTION_NAME = "cv_index"
GITHUB_COLLECTION_NAME = "github_projects"

TECH_TOKEN_RE = re.compile(r"[a-z0-9]+(?:[+#./-][a-z0-9+#]+)*[+#]*")

CURATED_TECH_SKILLS = [
    "python", "java", "c++", "c#", "javascript", "typescript", "go", "rust", "sql",
    "react", "next.js", "node.js", "express", "fastapi", "django", "flask", "spring",
    "postgresql", "mongodb", "redis", "sqlite", "chromadb", "docker", "kubernetes",
    "aws", "gcp", "azure", "terraform", "ci/cd", "git", "jwt", "rest", "graphql",
    "pytorch", "tensorflow", "langchain", "langgraph", "rag", "llm", "playwright",
]

RANKING_WEIGHTS = {
    "semantic": 0.35,
    "lexical_bm25": 0.25,
    "rrf": 0.15,
    "skill_overlap": 0.15,
    "role_alignment": 0.07,
    "preference_match": 0.03,
}

_LTR_WEIGHTS_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "eval", "ltr_weights.json")
if os.path.exists(_LTR_WEIGHTS_PATH):
    try:
        with open(_LTR_WEIGHTS_PATH, "r", encoding="utf-8") as _f:
            _loaded_w = json.load(_f)
        if isinstance(_loaded_w, dict) and all(k in _loaded_w for k in RANKING_WEIGHTS):
            RANKING_WEIGHTS = {k: float(_loaded_w[k]) for k in RANKING_WEIGHTS}
    except Exception:
        pass


def tokenize_tech(text: str) -> list[str]:
    """Tokenize text while preserving technical terms like c++, c#, node.js, ci/cd."""
    return [tok for tok in TECH_TOKEN_RE.findall((text or "").lower()) if len(tok) >= 2 or tok in {"c", "r"}]


class BM25Scorer:
    """Pure-Python Okapi BM25 scorer for exact technical keyword retrieval."""

    def __init__(self, documents: list[str], k1: float = 1.5, b: float = 0.75):
        self.k1 = k1
        self.b = b
        self.doc_tokens = [tokenize_tech(doc) for doc in documents]
        self.doc_lens = [len(t) for t in self.doc_tokens]
        self.avgdl = (sum(self.doc_lens) / len(self.doc_lens)) if self.doc_lens else 1.0
        self.n_docs = len(documents)
        self.df: Counter[str] = Counter()
        self.tf: list[Counter[str]] = []
        for tokens in self.doc_tokens:
            counts = Counter(tokens)
            self.tf.append(counts)
            self.df.update(counts.keys())

    def score_all(self, query: str) -> list[float]:
        q_tokens = tokenize_tech(query)
        if not q_tokens or self.n_docs == 0:
            return [0.0] * self.n_docs
        scores = []
        for idx, counts in enumerate(self.tf):
            dl = self.doc_lens[idx] or 1
            s = 0.0
            for tok in q_tokens:
                df = self.df.get(tok, 0)
                if df == 0:
                    continue
                idf = math.log(1.0 + (self.n_docs - df + 0.5) / (df + 0.5))
                freq = counts.get(tok, 0)
                if freq > 0:
                    denom = freq + self.k1 * (1.0 - self.b + self.b * (dl / self.avgdl))
                    s += idf * (freq * (self.k1 + 1.0)) / denom
            scores.append(s)
        return scores


def reciprocal_rank_fusion(ranked_lists: list[list[str]], k: int = 60) -> dict[str, float]:
    """Fuse multiple ordered item-ID lists via Reciprocal Rank Fusion (RRF)."""
    scores: dict[str, float] = {}
    for ranked in ranked_lists:
        for rank_idx, item_id in enumerate(ranked, start=1):
            scores[item_id] = scores.get(item_id, 0.0) + 1.0 / (k + rank_idx)
    return scores

USE_LIGHTWEIGHT_RAG = os.getenv("LIGHTWEIGHT_RAG", "").lower() in ("1", "true", "yes")
if not USE_LIGHTWEIGHT_RAG:
    try:
        from sentence_transformers import SentenceTransformer
        import chromadb
    except ImportError:
        USE_LIGHTWEIGHT_RAG = True


class _LightweightVectors:
    """Wrapper matching SentenceTransformer's .encode(...).tolist() call pattern."""

    def __init__(self, vectors: list[dict[str, float]]):
        self._vectors = vectors

    def tolist(self) -> list[dict[str, float]]:
        return self._vectors


class _LightweightEmbedder:
    """Zero-dependency L2-normalized token-frequency embedder for low-memory cloud hosts."""

    _TOKEN_RE = re.compile(r"[a-z0-9\+\.#]{2,}")

    def encode(self, texts: list[str], normalize_embeddings: bool = True) -> _LightweightVectors:
        vectors: list[dict[str, float]] = []
        for text in texts:
            counts = Counter(self._TOKEN_RE.findall((text or "").lower()))
            if not counts:
                vectors.append({})
                continue
            norm = math.sqrt(sum(v * v for v in counts.values())) if normalize_embeddings else 1.0
            vectors.append({k: v / norm for k, v in counts.items()})
        return _LightweightVectors(vectors)


class _LightweightCollection:
    """In-memory cosine-similarity collection compatible with ChromaDB's query interface."""

    def __init__(self):
        self._ids: list[str] = []
        self._embeddings: list[dict[str, float]] = []
        self._documents: list[str] = []
        self._metadatas: list[dict] = []

    def add(self, ids: list[str], embeddings: list[dict[str, float]], documents: list[str], metadatas: list[dict]) -> None:
        self._ids = list(ids)
        self._embeddings = list(embeddings)
        self._documents = list(documents)
        self._metadatas = list(metadatas)

    def count(self) -> int:
        return len(self._ids)

    def get(self) -> dict:
        return {"ids": self._ids, "documents": self._documents, "metadatas": self._metadatas}

    @staticmethod
    def _cosine_sim(q, emb) -> float:
        if not q or not emb:
            return 0.0
        if isinstance(q, dict) and isinstance(emb, dict):
            return sum(q.get(tok, 0.0) * emb.get(tok, 0.0) for tok in q)
        dot = sum(a * b for a, b in zip(q, emb))
        nq = math.sqrt(sum(a * a for a in q))
        ne = math.sqrt(sum(b * b for b in emb))
        return dot / (nq * ne) if nq and ne else 0.0

    def query(self, query_embeddings: list, n_results: int = 3, include: list[str] | None = None) -> dict:
        all_docs, all_metas, all_dists = [], [], []
        for q in query_embeddings:
            scored = []
            for idx, emb in enumerate(self._embeddings):
                sim = self._cosine_sim(q, emb)
                dist = max(0.0, 1.0 - sim)
                scored.append((dist, idx))
            scored.sort(key=lambda pair: pair[0])
            top = scored[:n_results]
            all_dists.append([d for d, _ in top])
            all_docs.append([self._documents[idx] for _, idx in top])
            all_metas.append([self._metadatas[idx] for _, idx in top])
        return {"documents": all_docs, "metadatas": all_metas, "distances": all_dists}


class _LightweightClient:
    """In-memory collection registry used when LIGHTWEIGHT_RAG is active."""

    def __init__(self):
        self._collections: dict[str, _LightweightCollection] = {}

    def create_collection(self, name: str, metadata: dict | None = None) -> _LightweightCollection:
        col = _LightweightCollection()
        self._collections[name] = col
        return col

    def get_or_create_collection(self, name: str, metadata: dict | None = None) -> _LightweightCollection:
        if name not in self._collections:
            self._collections[name] = _LightweightCollection()
        return self._collections[name]

    def delete_collection(self, name: str) -> None:
        self._collections.pop(name, None)


_shared_lightweight_client = _LightweightClient() if USE_LIGHTWEIGHT_RAG else None

# Single model instance shared by all RAG classes — loading once saves ~2s at startup
_embedding_model = _LightweightEmbedder() if USE_LIGHTWEIGHT_RAG else SentenceTransformer(MODEL_NAME)


class CVRagIndex:
    def __init__(self):
        self.model = _embedding_model
        self.client = _shared_lightweight_client if USE_LIGHTWEIGHT_RAG else chromadb.PersistentClient(path="./chroma_db")
        self._collection = None

    def _chunk_profile(self, profile: CVProfile) -> list[dict]:
        """Split a CVProfile into text chunks, one per meaningful section."""
        chunks = []

        if profile.summary:
            chunks.append({"id": "summary", "section": "Résumé", "text": profile.summary})

        if profile.target_role:
            chunks.append({"id": "target_role", "section": "Poste visé",
                           "text": f"Poste visé : {profile.target_role}"})

        for i, exp in enumerate(profile.experiences or []):
            text = f"{exp.title} chez {exp.company}. " + ". ".join(exp.achievements or [])
            chunks.append({"id": f"exp_{i}", "section": "Expérience", "text": text})

        for i, edu in enumerate(profile.education or []):
            text = f"{edu.degree} en {edu.field_of_study} à {edu.institution}"
            chunks.append({"id": f"edu_{i}", "section": "Formation", "text": text})

        if profile.tech_skills:
            chunks.append({"id": "tech_skills", "section": "Compétences techniques",
                           "text": "Compétences techniques : " + ", ".join(profile.tech_skills)})

        if profile.soft_skills:
            chunks.append({"id": "soft_skills", "section": "Soft skills",
                           "text": "Soft skills : " + ", ".join(profile.soft_skills)})

        for i, project in enumerate(profile.projects or []):
            text = f"Projet : {project.title}. {project.description}. Technologies : {', '.join(project.technologies or [])}"
            chunks.append({"id": f"proj_{i}", "section": "Projet", "text": text})

        return chunks

    def index_cv(self, profile: CVProfile) -> None:
        """Embed all CV sections and store them in ChromaDB."""
        chunks = self._chunk_profile(profile)

        try:
            self.client.delete_collection(COLLECTION_NAME)
        except Exception:
            pass
        # hnsw:space="cosine" tells Chroma to compare vectors by angle, not raw distance —
        # this must match normalize_embeddings=True below, otherwise the metric is inconsistent
        self._collection = self.client.create_collection(
            COLLECTION_NAME, metadata={"hnsw:space": "cosine"}
        )

        texts = [c["text"] for c in chunks]
        ids = [c["id"] for c in chunks]
        metadatas = [{"section": c["section"]} for c in chunks]
        embeddings = self.model.encode(texts, normalize_embeddings=True).tolist()

        self._collection.add(
            ids=ids,
            embeddings=embeddings,
            documents=texts,
            metadatas=metadatas,
        )

    def retrieve_hybrid(self, query_text: str, n_results: int = 3, mode: str = "hybrid") -> list[dict]:
        """
        Retrieve relevant CV sections using dense, BM25, or RRF-fused hybrid retrieval.
        """
        if self._collection is None:
            raise RuntimeError("CV not indexed yet — call index_cv first.")

        stored = self._collection.get()
        ids = stored.get("ids") or []
        docs = stored.get("documents") or []
        metas = stored.get("metadatas") or []
        if not ids:
            return []

        k_limit = min(n_results, len(ids))
        id_to_item = {
            ids[i]: {"id": ids[i], "section": metas[i]["section"], "text": docs[i]}
            for i in range(len(ids))
        }

        # Dense / cosine ranking
        dense_ranked: list[str] = []
        if mode in ("dense", "hybrid"):
            query_embedding = self.model.encode([query_text], normalize_embeddings=True).tolist()
            dense_res = self._collection.query(
                query_embeddings=query_embedding,
                n_results=len(ids),
            )
            dense_docs = dense_res["documents"][0]
            doc_to_id = {docs[i]: ids[i] for i in range(len(ids))}
            dense_ranked = [doc_to_id[d] for d in dense_docs if d in doc_to_id]

        # BM25 lexical ranking
        bm25_ranked: list[str] = []
        if mode in ("bm25", "hybrid"):
            bm25 = BM25Scorer(docs)
            bm25_scores = bm25.score_all(query_text)
            bm25_ranked = [
                ids[idx]
                for idx, _ in sorted(enumerate(bm25_scores), key=lambda p: p[1], reverse=True)
            ]

        if mode == "dense":
            ordered_ids = dense_ranked[:k_limit]
            rrf_scores = {}
        elif mode == "bm25":
            ordered_ids = bm25_ranked[:k_limit]
            rrf_scores = {}
        else:
            rrf_scores = reciprocal_rank_fusion([dense_ranked, bm25_ranked])
            ordered_ids = sorted(rrf_scores.keys(), key=lambda x: rrf_scores[x], reverse=True)[:k_limit]

        return [
            {
                "section": id_to_item[cid]["section"],
                "text": id_to_item[cid]["text"],
                "rrf_score": round(rrf_scores.get(cid, 0.0), 4),
            }
            for cid in ordered_ids
        ]

    def retrieve(self, query_text: str, n_results: int = 3) -> list[dict]:
        """Find the most relevant CV sections for a query using hybrid BM25 + dense RRF."""
        results = self.retrieve_hybrid(query_text, n_results=n_results, mode="hybrid")
        return [{"section": r["section"], "text": r["text"]} for r in results]


class GitHubRepoIndex:
    """Index GitHub repo documents in ChromaDB for multi-source RAG."""

    def __init__(self):
        self.model = _embedding_model
        self.client = _shared_lightweight_client if USE_LIGHTWEIGHT_RAG else chromadb.PersistentClient(path="./chroma_db")
        self._collection = None

    def index_repos(self, documents: list[str], repo_names: list[str]) -> None:
        """Embed repo documents and store them in ChromaDB."""
        try:
            self.client.delete_collection(GITHUB_COLLECTION_NAME)
        except Exception:
            pass
        self._collection = self.client.create_collection(GITHUB_COLLECTION_NAME, metadata={"hnsw:space": "cosine"})

        embeddings = self.model.encode(documents, normalize_embeddings=True).tolist()
        self._collection.add(
            ids=repo_names,
            embeddings=embeddings,
            documents=documents,
            metadatas=[{"repo": name} for name in repo_names],
        )

    def retrieve(self, query_text: str, n_results: int = 3) -> list[dict]:
        """Find the most relevant GitHub repos for a given job offer query."""
        if self._collection is None:
            self._collection = self.client.get_or_create_collection(GITHUB_COLLECTION_NAME, metadata={"hnsw:space": "cosine"})

        count = self._collection.count()
        if count == 0:
            return []

        query_embedding = self.model.encode([query_text], normalize_embeddings=True).tolist()
        results = self._collection.query(
            query_embeddings=query_embedding,
            n_results=min(n_results, count),
        )
        return [
            {
                "repo": results["metadatas"][0][i]["repo"],
                "text": results["documents"][0][i],
            }
            for i in range(len(results["documents"][0]))
        ]

    def list_repos(self) -> list[str]:
        """Return the names of all indexed repos."""
        if self._collection is None:
            self._collection = self.client.get_or_create_collection(GITHUB_COLLECTION_NAME, metadata={"hnsw:space": "cosine"})
        results = self._collection.get()
        return [meta["repo"] for meta in results["metadatas"]]


cv_rag = CVRagIndex()
github_rag = GitHubRepoIndex()


def analyze_offer(
    offer: dict,
    retrieved_chunks: list[dict],
    model: str = "ollama/qwen2.5:7b",
    api_key: str | None = None,
) -> str:
    """Generate a RAG-powered match analysis between a job offer and the retrieved CV sections."""
    context = "\n\n".join(
        f"[{chunk['section']}] {chunk['text']}" for chunk in retrieved_chunks
    )
    offer_text = f"{offer.get('intitule', '')}\n\n{offer.get('description', '')[:2000]}"

    messages = [
        {
            "role": "system",
            "content": (
                "You are an expert recruitment and career consultant. Analyze the match between the "
                "candidate's profile and the provided job offer. Structure your response in English in 3 clear sections:\n"
                "1. **Strengths**: What aligns strongly between the candidate's profile and the job offer\n"
                "2. **Gaps / Areas to Develop**: Missing requirements, qualifications, or skill gaps\n"
                "3. **Recommendations**: Concrete advice on how to position the application and prepare\n\n"
                "Be concise, honest, and constructive. Rely ONLY on the provided information without "
                "inventing details. Respond in professional English."
            ),
        },
        {
            "role": "user",
            "content": (
                f"# Job Offer\n{offer_text}\n\n"
                f"# Relevant CV Sections\n{context}"
            ),
        },
    ]

    response = completion(model=model, messages=messages, temperature=0.3, api_key=api_key)
    return response.choices[0].message.content


def suggest_alternative_roles(
    cv: CVProfile,
    searched_role: str,
    model: str = "ollama/qwen2.5:7b",
    api_key: str | None = None,
) -> list[str]:
    """Ask the LLM to suggest 3 job titles close to searched_role, based on the CV profile."""
    skills = ", ".join((cv.tech_skills or [])[:10]) or "not specified"

    messages = [
        {
            "role": "system",
            "content": (
                "You are a professional career counselor. "
                "Respond ONLY with a JSON array of 3 job title strings, "
                "without any extra text or markdown. "
                'Example: ["Title A", "Title B", "Title C"]'
            ),
        },
        {
            "role": "user",
            "content": (
                f"A candidate is seeking a role as **{searched_role}**.\n"
                f"Skills: {skills}\n\n"
                "Suggest 3 related or similar job titles commonly found in the job market, in English."
            ),
        },
    ]

    response = completion(model=model, messages=messages, temperature=0.7, api_key=api_key)
    content = response.choices[0].message.content.strip()
    roles = json.loads(content)
    if not isinstance(roles, list):
        raise ValueError("The LLM did not return a JSON array.")
    return [str(r) for r in roles[:3]]


def filter_technical_skills(
    skills: list[str],
    model: str = "ollama/qwen2.5:7b",
    api_key: str | None = None,
) -> list[str]:
    """
    Send a list of raw competences to the LLM.
    Returns only the technical ones (languages, frameworks, tools, methodologies).
    One single LLM call — designed to be used on a batch across all offers.
    """
    if not skills:
        return []

    messages = [
        {
            "role": "system",
            "content": (
                "You are a tech recruitment specialist. "
                "Respond ONLY with a JSON array of technical skills, "
                "without extra text or markdown. "
                "Keep: programming languages, frameworks, tools, technologies, technical methodologies (e.g. Agile, CI/CD). "
                "Exclude: soft skills, personal attributes, non-technical competences "
                "(e.g. 'Teamwork', 'Punctuality', 'Customer focus'). "
                'Example output: ["Python", "Docker", "SQL", "Agile"]'
            ),
        },
        {
            "role": "user",
            "content": f"Filter this list: {json.dumps(skills, ensure_ascii=False)}",
        },
    ]

    response = completion(model=model, messages=messages, temperature=0.1, api_key=api_key)
    content = response.choices[0].message.content.strip()
    try:
        filtered = json.loads(content)
        if isinstance(filtered, list):
            return [str(s) for s in filtered]
    except json.JSONDecodeError:
        pass
    return skills  # fallback: keep all if parsing fails


def tag_matched_skills(offer: dict, cv_skills_lower: list[str]) -> list[str]:
    """
    Return CV skills (lowercase) found by substring or normalized alias in the offer text.
    """
    offer_text = (
        f"{offer.get('title') or offer.get('intitule', '')} "
        f"{' '.join(offer.get('skills') or [])} "
        f"{offer.get('description', '')}"
    ).lower()
    matched = []
    for s in cv_skills_lower:
        base = s.replace(".js", "").strip()
        if s in offer_text or (len(base) >= 2 and base in offer_text):
            matched.append(s)
    return matched[:6]


def summarize_offer(description: str, model: str = "ollama/qwen2.5:7b", api_key: str | None = None) -> list[str]:
    """Ask the LLM to summarize an offer description in exactly 3 bullet points."""
    if not description or not description.strip():
        return []
    messages = [
        {
            "role": "system",
            "content": (
                "You are an expert recruiter. Summarize the job offer in exactly 3 key bullet points in English: "
                "the key responsibilities separated by semicolons, the required technical stack, and the candidate profile. "
                "Respond ONLY with a JSON array of 3 strings, without extra text or markdown. "
                'Example: ["Mission A; Mission B; Mission C", "Required stack", "Candidate profile"]'
            ),
        },
        {
            "role": "user",
            "content": f"Summarize this job offer in 3 points in English:\n\n{description[:3000]}",
        },
    ]
    try:
        response = completion(model=model, messages=messages, temperature=0.3, api_key=api_key, timeout=20)
        content = response.choices[0].message.content.strip()
        bullets = json.loads(content)
        if isinstance(bullets, list):
            return [str(b) for b in bullets[:3]]
    except Exception:
        pass
    return [description[:300]]  # fallback: first 300 chars


def enrich_offer_detail(offer_detail: dict, cv_skills: list[str], model: str = "ollama/qwen2.5:7b", api_key: str | None = None) -> dict:
    """
    Build enriched skill tags from a full offer detail (which includes 'competences').
    Returns matched_skills (green) and missing_skills (red) using the LLM-filtered tech stack.
    """
    cv_skills_lower = [s.lower() for s in cv_skills]

    raw_competences = [
        c["libelle"]
        for c in offer_detail.get("competences", [])
        if c.get("exigence") in ("E", "S")
    ]
    tech_competences = filter_technical_skills(raw_competences, model=model, api_key=api_key)
    tech_set_lower = {s.lower() for s in tech_competences}

    offer_text = f"{offer_detail.get('intitule', '')} {offer_detail.get('description', '')}".lower()
    matched = [s for s in cv_skills if s.lower() in offer_text][:6]
    missing = [
        s for s in tech_competences
        if not any(cv_s in s.lower() or s.lower() in cv_s for cv_s in cv_skills_lower)
        and s.lower() in tech_set_lower
    ][:5]

    return {"matched_skills": matched, "missing_skills": missing}


def _extract_offer_missing_skills(offer: dict, cv_skills_lower: list[str]) -> list[str]:
    """Identify technical skills mentioned in the offer that are absent from the CV."""
    offer_text = (
        f"{offer.get('title') or offer.get('intitule', '')} "
        f"{' '.join(offer.get('skills') or [])} "
        f"{offer.get('description', '')}"
    ).lower()
    offer_tokens = set(tokenize_tech(offer_text))
    cv_bases = {s.replace(".js", "").strip() for s in cv_skills_lower}
    missing = []
    for tech in CURATED_TECH_SKILLS:
        base = tech.replace(".js", "").strip()
        if (tech in offer_tokens or base in offer_tokens) and tech not in cv_skills_lower and base not in cv_bases:
            missing.append(tech)
    return missing[:5]


def _cv_to_query_text(cv: CVProfile) -> str:
    """Build a concise lexical query representing the candidate's core skills and target role."""
    parts = [cv.target_role or "", cv.summary or "", " ".join(cv.tech_skills or [])]
    for exp in (cv.experiences or [])[:3]:
        parts.append(f"{exp.title} {' '.join(exp.keywords or [])}")
    for proj in (cv.projects or [])[:3]:
        parts.append(f"{proj.title} {' '.join(proj.technologies or [])}")
    return " ".join(p for p in parts if p)


def score_offers(offers: list[dict], weights: dict[str, float] | None = None, user_id: str = "default") -> list[dict]:
    """
    Score and rank job offers using Hybrid Retrieval (BM25 + Dense Cosine + RRF),
    technical skill overlap, role alignment, user preferences, and GitHub projects.
    Returns offers sorted by score with explainable `score_breakdown` and `missing_skills`.
    """
    if not offers:
        return []

    w = weights or RANKING_WEIGHTS
    cv = get_latest_cv(user_id=user_id)
    cv_skills = cv.tech_skills or [] if cv else []
    cv_skills_lower = [s.lower() for s in cv_skills]
    prefs = get_user_preferences(user_id=user_id) or {}

    offer_texts = [
        f"{offer.get('title') or offer.get('intitule', '')} {' '.join(offer.get('skills') or [])} {offer.get('description', '')[:1000]}"
        for offer in offers
    ]
    offer_embeddings = _embedding_model.encode(offer_texts, normalize_embeddings=True).tolist()

    if cv_rag._collection is None:
        cv_rag._collection = cv_rag.client.get_or_create_collection(COLLECTION_NAME, metadata={"hnsw:space": "cosine"})
    if github_rag._collection is None:
        github_rag._collection = github_rag.client.get_or_create_collection(GITHUB_COLLECTION_NAME, metadata={"hnsw:space": "cosine"})

    cv_results = None
    bm25_norm_scores = [0.0] * len(offers)
    rrf_norm_scores = [0.0] * len(offers)

    if cv is not None:
        try:
            if cv_rag._collection.count() == 0:
                cv_rag.index_cv(cv)
            cv_count = cv_rag._collection.count()
            if cv_count > 0:
                cv_results = cv_rag._collection.query(
                    query_embeddings=offer_embeddings,
                    n_results=min(3, cv_count),
                    include=["distances", "metadatas"],
                )
        except Exception:
            cv_results = None

        # BM25 lexical scoring across the batch of offers
        bm25 = BM25Scorer(offer_texts)
        raw_bm25 = bm25.score_all(_cv_to_query_text(cv))
        max_bm25 = max(raw_bm25) if raw_bm25 else 0.0
        bm25_norm_scores = [round(s / max_bm25, 4) if max_bm25 > 0 else 0.0 for s in raw_bm25]

        # RRF across dense similarity ranking & BM25 ranking
        dense_sims_for_rank = []
        for idx in range(len(offers)):
            if cv_results:
                dists = cv_results["distances"][idx]
                sims = [max(0.0, 1.0 - d) for d in dists]
                dense_sims_for_rank.append(0.65 * max(sims) + 0.35 * (sum(sims) / len(sims)) if sims else 0.0)
            else:
                dense_sims_for_rank.append(0.0)

        dense_order = [str(i) for i, _ in sorted(enumerate(dense_sims_for_rank), key=lambda p: p[1], reverse=True)]
        bm25_order = [str(i) for i, _ in sorted(enumerate(raw_bm25), key=lambda p: p[1], reverse=True)]
        rrf_map = reciprocal_rank_fusion([dense_order, bm25_order])
        max_rrf = max(rrf_map.values()) if rrf_map else 1.0
        rrf_norm_scores = [round(rrf_map.get(str(i), 0.0) / max_rrf, 4) if max_rrf > 0 else 0.0 for i in range(len(offers))]

    github_results = None
    try:
        github_count = github_rag._collection.count()
        if github_count > 0:
            github_results = github_rag._collection.query(
                query_embeddings=offer_embeddings,
                n_results=min(3, github_count),
                include=["distances", "metadatas"],
            )
    except Exception:
        github_results = None

    target_tokens = {
        tok for tok in (tokenize_tech(cv.target_role) if cv and cv.target_role else [])
        if len(tok) > 2 and tok not in {"and", "the", "for"}
    }
    pref_wp = (prefs.get("workplace_preference") or "ANY").lower()
    pref_cities = {c.lower() for c in (prefs.get("preferred_cities") or [])}

    scored = []
    for i, offer in enumerate(offers):
        matched = tag_matched_skills(offer, cv_skills_lower)
        missing = _extract_offer_missing_skills(offer, cv_skills_lower)
        title_lower = (offer.get("title") or offer.get("intitule", "")).lower()
        title_hits = sum(1 for t in target_tokens if t in title_lower)
        role_alignment = min(1.0, title_hits / max(1, len(target_tokens))) if target_tokens else 0.0

        skill_denom = max(1, len(matched) + len(missing))
        skill_overlap = len(matched) / skill_denom if (matched or missing) else 0.0

        wp_offer = (offer.get("workplace_type") or "").lower()
        city_offer = (offer.get("city") or offer.get("location") or "").lower()
        pref_score = 1.0 if (
            (pref_wp == "any" or pref_wp == wp_offer)
            and (not pref_cities or any(c in city_offer for c in pref_cities))
        ) else 0.4

        semantic_score = 0.0
        if cv_results:
            cv_distances = cv_results["distances"][i]
            sims = [max(0.0, 1.0 - d) for d in cv_distances]
            best_sim = max(sims) if sims else 0.0
            avg_sim = sum(sims) / len(sims) if sims else 0.0
            semantic_score = min(1.0, (0.65 * best_sim + 0.35 * avg_sim) * 1.35)

        score_github = 0.0
        github_matches = []
        if github_results:
            gh_distances = github_results["distances"][i]
            gh_metadatas = github_results["metadatas"][i]
            gh_sims = [max(0.0, 1.0 - d) for d in gh_distances]
            avg_gh_sim = sum(gh_sims) / len(gh_sims) if gh_sims else 0.0
            score_github = min(1.0, avg_gh_sim * 1.4)
            avg_gh_dist = sum(gh_distances) / len(gh_distances)
            github_matches = [
                gh_metadatas[j]["repo"]
                for j in range(len(gh_distances))
                if gh_distances[j] < avg_gh_dist
            ]

        if cv is not None:
            cv_composite = (
                w["semantic"] * semantic_score
                + w["lexical_bm25"] * bm25_norm_scores[i]
                + w["rrf"] * rrf_norm_scores[i]
                + w["skill_overlap"] * skill_overlap
                + w["role_alignment"] * role_alignment
                + w["preference_match"] * pref_score
            )
            final_score = round(
                min(0.98, 0.80 * cv_composite + 0.20 * score_github) if github_results else min(0.98, cv_composite),
                4,
            )
        elif github_results:
            final_score = round(score_github, 4)
        else:
            final_score = None

        scored.append({
            **offer,
            "score": final_score,
            "github_matches": github_matches,
            "matched_skills": matched,
            "missing_skills": missing,
            "score_breakdown": {
                "semantic": round(semantic_score, 3),
                "lexical_bm25": round(bm25_norm_scores[i], 3),
                "rrf": round(rrf_norm_scores[i], 3),
                "skill_overlap": round(skill_overlap, 3),
                "role_alignment": round(role_alignment, 3),
                "preference_match": round(pref_score, 3),
                "github_boost": round(score_github, 3),
                "mode": "lightweight_bm25_rrf" if USE_LIGHTWEIGHT_RAG else "hybrid_minilm_bm25_rrf",
            },
        })

    scored.sort(key=lambda x: x["score"] if x["score"] is not None else -1, reverse=True)
    return scored
