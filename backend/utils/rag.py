from collections import Counter
import math
import os
import re
import json
from litellm import completion
from cv_model import CVProfile
from utils.database import get_latest_cv

MODEL_NAME = "paraphrase-multilingual-MiniLM-L12-v2"  # multilingual for French support
COLLECTION_NAME = "cv_index"
GITHUB_COLLECTION_NAME = "github_projects"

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

    def retrieve(self, query_text: str, n_results: int = 3) -> list[dict]:
        """Find the most semantically similar CV sections for a given job offer text."""
        if self._collection is None:
            raise RuntimeError("CV not indexed yet — call index_cv first.")

        query_embedding = self.model.encode([query_text], normalize_embeddings=True).tolist()
        results = self._collection.query(
            query_embeddings=query_embedding,
            n_results=n_results,
        )
        return [
            {
                "section": results["metadatas"][0][i]["section"],
                "text": results["documents"][0][i],
            }
            for i in range(len(results["documents"][0]))
        ]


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


def score_offers(offers: list[dict]) -> list[dict]:
    """
    Score each offer against the CV and GitHub repos using embedding similarity.
    Returns the offers sorted by relevance, each enriched with 'score' and 'github_matches'.
    """
    cv = get_latest_cv()
    cv_skills = cv.tech_skills or [] if cv else []
    cv_skills_lower = [s.lower() for s in cv_skills]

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
            try:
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
        w for w in (cv.target_role.lower().replace("&", " ").split() if cv and cv.target_role else [])
        if len(w) > 2 and w not in {"and", "the", "for"}
    }

    scored = []
    for i, offer in enumerate(offers):
        matched = tag_matched_skills(offer, cv_skills_lower)
        title_lower = (offer.get("title") or offer.get("intitule", "")).lower()
        title_hits = sum(1 for t in target_tokens if t in title_lower)
        role_boost = min(0.32, title_hits * 0.11)

        # CV score: calibrated from cosine distance (1 - distance) + role alignment + matched skill overlap
        score_cv = 0.0
        if cv_results:
            cv_distances = cv_results["distances"][i]
            sims = [max(0.0, 1.0 - d) for d in cv_distances]
            best_sim = max(sims) if sims else 0.0
            avg_sim = sum(sims) / len(sims) if sims else 0.0
            semantic_score = 0.65 * best_sim + 0.35 * avg_sim
            calibrated = min(0.85, max(0.20, semantic_score * 1.45))
            skill_boost = min(0.20, len(matched) * 0.05)
            score_cv = min(0.96, calibrated + role_boost + skill_boost)

        # GitHub score + matches (only weighted when GitHub repos are actually indexed)
        score_github = 0.0
        github_matches = []
        if github_results:
            gh_distances = github_results["distances"][i]
            gh_metadatas = github_results["metadatas"][i]
            gh_sims = [max(0.0, 1.0 - d) for d in gh_distances]
            avg_gh_sim = sum(gh_sims) / len(gh_sims) if gh_sims else 0.0
            score_github = min(0.95, avg_gh_sim * 1.4)
            avg_gh_dist = sum(gh_distances) / len(gh_distances)
            github_matches = [
                gh_metadatas[j]["repo"]
                for j in range(len(gh_distances))
                if gh_distances[j] < avg_gh_dist
            ]

        if cv_results and github_results:
            final_score = round(0.75 * score_cv + 0.25 * score_github, 4)
        elif cv_results:
            final_score = round(score_cv, 4)
        elif github_results:
            final_score = round(score_github, 4)
        else:
            final_score = None

        scored.append({
            **offer,
            "score": final_score,
            "github_matches": github_matches,
            "matched_skills": matched,
        })

    scored.sort(key=lambda x: x["score"] if x["score"] is not None else -1, reverse=True)
    return scored
