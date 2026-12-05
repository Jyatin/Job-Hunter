import time
import os
import httpx
from dotenv import load_dotenv

load_dotenv()

TOKEN_URL = "https://entreprise.francetravail.fr/connexion/oauth2/access_token?realm=%2Fpartenaire"
API_BASE = "https://api.francetravail.io/partenaire/offresdemploi/v2"
SCOPE = "api_offresdemploiv2 o2dsoffre"

DEFAULT_REGION = "11"  # Île-de-France

FALLBACK_OFFERS = [
    {
        "id": "job-sample-01",
        "intitule": "Senior AI Engineer (Python / LangGraph / RAG)",
        "description": (
            "We are looking for an experienced AI Engineer to lead the design and deployment of agentic systems "
            "and multi-source RAG pipelines. Responsibilities include building scalable FastAPI backends, integrating "
            "local and cloud LLMs with LiteLLM, deploying vector indexes with ChromaDB, and mentoring junior developers. "
            "Required stack: Python, FastAPI, LangGraph, Docker, React basics. Competitive salary with equity."
        ),
        "typeContrat": "CDI",
        "typeContratLibelle": "Permanent (CDI)",
        "salaire": {"libelle": "60,000 - 75,000 EUR / year"},
        "experienceLibelle": "Experienced · 3+ yrs",
        "entreprise": {"nom": "Synthetix AI Labs"},
        "lieuTravail": {"libelle": "Paris 8e (75)", "latitude": 48.8722, "longitude": 2.3126},
        "competences": [
            {"libelle": "Python", "exigence": "E"},
            {"libelle": "FastAPI", "exigence": "E"},
            {"libelle": "LangGraph", "exigence": "E"},
            {"libelle": "Docker", "exigence": "E"},
            {"libelle": "React", "exigence": "S"},
        ],
        "contact": {"urlPostulation": "https://synthetix-ai.example.com/careers/ai-eng"},
        "origineOffre": {"urlOrigine": "https://francetravail.fr"},
    },
    {
        "id": "job-sample-02",
        "intitule": "Full Stack Developer (React / FastAPI / Python)",
        "description": (
            "Join our rapid product engineering team to build modern AI-powered web applications. "
            "You will develop responsive user interfaces with React 19, Tailwind CSS, and Leaflet, as well as "
            "high-performance async REST APIs using FastAPI and SQLite/PostgreSQL. Required skills: Python, React, "
            "JavaScript/TypeScript, REST APIs, Git. French and English working proficiency required."
        ),
        "typeContrat": "CDI",
        "typeContratLibelle": "Permanent (CDI)",
        "salaire": {"libelle": "48,000 - 58,000 EUR / year"},
        "experienceLibelle": "Junior · 1-3 yrs",
        "entreprise": {"nom": "Hexagon Cloud Solutions"},
        "lieuTravail": {"libelle": "Lyon (69)", "latitude": 45.7640, "longitude": 4.8357},
        "competences": [
            {"libelle": "React", "exigence": "E"},
            {"libelle": "Python", "exigence": "E"},
            {"libelle": "FastAPI", "exigence": "E"},
            {"libelle": "Tailwind CSS", "exigence": "S"},
        ],
        "contact": {"urlPostulation": "https://hexagon.example.com/apply"},
        "origineOffre": {"urlOrigine": "https://francetravail.fr"},
    },
    {
        "id": "job-sample-03",
        "intitule": "Machine Learning Engineer (NLP & LLMs)",
        "description": (
            "Innovative FinTech startup is hiring an ML Engineer to fine-tune open-weight models, evaluate "
            "generation quality with DeepEval and Weave, and optimize local inference with Ollama and HuggingFace "
            "transformers. You will collaborate closely with data science and DevOps teams."
        ),
        "typeContrat": "CDI",
        "typeContratLibelle": "Permanent (CDI)",
        "salaire": {"libelle": "55,000 - 68,000 EUR / year"},
        "experienceLibelle": "Junior · 1-3 yrs",
        "entreprise": {"nom": "AlgoPulse Financial"},
        "lieuTravail": {"libelle": "Paris 11e (75)", "latitude": 48.8590, "longitude": 2.3780},
        "competences": [
            {"libelle": "Python", "exigence": "E"},
            {"libelle": "PyTorch", "exigence": "E"},
            {"libelle": "HuggingFace", "exigence": "E"},
            {"libelle": "Docker", "exigence": "S"},
        ],
        "contact": {"urlPostulation": "https://algopulse.example.com/jobs"},
        "origineOffre": {"urlOrigine": "https://francetravail.fr"},
    },
    {
        "id": "job-sample-04",
        "intitule": "Data Scientist / AI Apprentice",
        "description": (
            "Exciting work-study apprenticeship position for a student in Data Science or AI Engineering. "
            "You will work on feature engineering, automated web scraping, data validation, and building "
            "smart assistants with modern LLMs."
        ),
        "typeContrat": "ALTERNANCE",
        "typeContratLibelle": "Apprenticeship / Work-study",
        "salaire": {"libelle": "18,000 - 24,000 EUR (Apprenticeship scale)"},
        "experienceLibelle": "Entry level · ≤ 1 yr",
        "entreprise": {"nom": "DataSphere Innovation"},
        "lieuTravail": {"libelle": "Bordeaux (33)", "latitude": 44.8378, "longitude": -0.5792},
        "competences": [
            {"libelle": "Python", "exigence": "E"},
            {"libelle": "SQL", "exigence": "E"},
            {"libelle": "Machine Learning", "exigence": "E"},
        ],
        "contact": {"urlPostulation": "https://datasphere.example.com/apprentice"},
        "origineOffre": {"urlOrigine": "https://francetravail.fr"},
    },
]

FALLBACK_REGIONS = [
    {"code": "11", "libelle": "Île-de-France"},
    {"code": "84", "libelle": "Auvergne-Rhône-Alpes"},
    {"code": "27", "libelle": "Bourgogne-Franche-Comté"},
    {"code": "53", "libelle": "Bretagne"},
    {"code": "24", "libelle": "Centre-Val de Loire"},
    {"code": "94", "libelle": "Corse"},
    {"code": "44", "libelle": "Grand Est"},
    {"code": "32", "libelle": "Hauts-de-France"},
    {"code": "28", "libelle": "Normandie"},
    {"code": "75", "libelle": "Nouvelle-Aquitaine"},
    {"code": "76", "libelle": "Occitanie"},
    {"code": "52", "libelle": "Pays de la Loire"},
    {"code": "93", "libelle": "Provence-Alpes-Côte d'Azur"},
]


class FranceTravailClient:
    """Client for the France Travail (Pôle Emploi) job offers API."""

    def __init__(self):
        self._client_id = os.getenv("CLIENT_ID")
        self._client_secret = os.getenv("CLIENT_SECRET")
        self._token: str | None = None
        self._expires_at: float = 0

    def _get_token(self) -> str:
        """Return a valid OAuth2 token, refreshing it if necessary."""
        if self._token and time.time() < self._expires_at - 60:
            return self._token

        response = httpx.post(
            TOKEN_URL,
            data={
                "grant_type": "client_credentials",
                "client_id": self._client_id,
                "client_secret": self._client_secret,
                "scope": SCOPE,
            },
            headers={"Content-Type": "application/x-www-form-urlencoded"},
        )
        response.raise_for_status()
        data = response.json()
        self._token = data["access_token"]
        self._expires_at = time.time() + data["expires_in"]
        return self._token

    def _headers(self) -> dict:
        return {
            "Authorization": f"Bearer {self._get_token()}",
            "Accept": "application/json",
        }

    def get_regions(self) -> list[dict]:
        """Return all regions from France Travail's referentiel, with fallback if unauthenticated."""
        try:
            if not self._client_id or not self._client_secret:
                return FALLBACK_REGIONS
            response = httpx.get(
                f"{API_BASE}/referentiel/regions",
                headers=self._headers(),
                timeout=10.0,
            )
            response.raise_for_status()
            return response.json()
        except Exception:
            return FALLBACK_REGIONS

    def find_region(self, region_name: str) -> dict | None:
        """Find the best matching region by name (exact match first, then partial)."""
        results = self.get_regions()
        if not results:
            return None
        search = region_name.upper().strip()
        for region in results:
            if region.get("libelle", "").upper() == search:
                return region
        for region in results:
            if search in region.get("libelle", "").upper():
                return region
        return None

    def search_offers(
        self,
        mots_cles: str,
        region: str = DEFAULT_REGION,
        experience: str | None = None,
        type_contrat: str | None = None,
        alternance: bool = False,
        max_results: int = 10,
    ) -> list[dict]:
        """Search for job offers in a region (INSEE 2-digit code, default: Île-de-France)."""
        if not self._client_id or not self._client_secret:
            q = (mots_cles or "").lower().strip()
            filtered = [
                o for o in FALLBACK_OFFERS
                if not q or q in o["intitule"].lower() or q in o["description"].lower()
                or any(q in s.get("libelle", "").lower() for s in o.get("competences", []))
            ]
            return filtered or FALLBACK_OFFERS

        params: dict = {
            "motsCles": mots_cles,
            "region": region,
            "range": f"0-{max_results - 1}",
        }
        if experience:
            params["experience"] = experience
        if type_contrat:
            params["typeContrat"] = type_contrat
        if alternance:
            params["alternance"] = "true"

        try:
            response = httpx.get(
                f"{API_BASE}/offres/search",
                params=params,
                headers=self._headers(),
                timeout=10.0,
            )
            response.raise_for_status()
            if not response.content:
                return []
            data = response.json()
            return data.get("resultats", [])
        except Exception:
            return []

    def get_offer(self, offer_id: str) -> dict:
        """Return the full details of a specific job offer."""
        for o in FALLBACK_OFFERS:
            if o["id"] == offer_id:
                return o

        if not self._client_id or not self._client_secret:
            return {"id": offer_id, "intitule": "Job Offer", "description": ""}
        try:
            response = httpx.get(
                f"{API_BASE}/offres/{offer_id}",
                headers=self._headers(),
                timeout=10.0,
            )
            response.raise_for_status()
            return response.json()
        except Exception:
            return {"id": offer_id, "intitule": "Job Offer", "description": ""}

    def get_education_levels(self) -> list[dict]:
        """Return all education levels from France Travail's referentiel."""
        if not self._client_id or not self._client_secret:
            return []
        try:
            response = httpx.get(
                f"{API_BASE}/referentiel/niveauxFormations",
                headers=self._headers(),
            )
            response.raise_for_status()
            return response.json()
        except Exception:
            return []


france_travail = FranceTravailClient()
