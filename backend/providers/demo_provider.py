"""
Curated real-world demo dataset for India, US, UK, Germany, France, etc.
Clearly tagged with is_demo=True and source='demo_provider' so users are never misled.
Ensures immediate rich testing out-of-the-box for India and other countries without requiring API keys.
"""

from providers.base import BaseJobProvider, normalize_job
from utils.locations import get_city_coords

INTERNATIONAL_DEMO_JOBS = [
    # INDIA - Tech Hubs
    {
        "id": "in-job-01",
        "title": "Lead AI / ML Systems Engineer",
        "company": "Infosys AI Center of Excellence",
        "country": "IN",
        "city": "Bengaluru",
        "latitude": 12.9716,
        "longitude": 77.5946,
        "location_label": "Bengaluru, Karnataka (Electronic City)",
        "description": (
            "Infosys AI CoE is hiring a Lead AI Systems Engineer to build agentic workflows, multi-source RAG architectures, "
            "and enterprise LLM fine-tuning pipelines. Requirements: Python, LangGraph, FastAPI, PyTorch, Docker, Vector Databases "
            "(ChromaDB/Pinecone), and Kubernetes. Strong experience in building scalable backend microservices and mentoring junior developers."
        ),
        "employment_type": "Full-time",
        "workplace_type": "hybrid",
        "salary": "INR 2,800,000 - 3,800,000 / year",
        "skills": ["Python", "FastAPI", "LangGraph", "Docker", "PyTorch", "Kubernetes", "ChromaDB"],
        "experience_level": "Senior · 5+ yrs",
        "apply_url": "https://careers.infosys.example.com/ai-engineer-bengaluru",
        "posted_date": "2026-11-20",
    },
    {
        "id": "in-job-02",
        "title": "Full Stack AI Developer (React / FastAPI / GenAI)",
        "company": "Razorpay Tech",
        "country": "IN",
        "city": "Bengaluru",
        "latitude": 12.9352,
        "longitude": 77.6245,
        "location_label": "Bengaluru, Karnataka (Koramangala)",
        "description": (
            "Join Razorpay to architect generative AI tools for financial operations. You will build dynamic React frontends, "
            "REST APIs with FastAPI, integrate LLMs with Ollama/LiteLLM, and design reactive interfaces. Required: React 19, "
            "TypeScript, Python, FastAPI, Tailwind CSS, PostgreSQL, and Git."
        ),
        "employment_type": "Full-time",
        "workplace_type": "on-site",
        "salary": "INR 2,200,000 - 3,200,000 / year",
        "skills": ["React", "TypeScript", "Python", "FastAPI", "PostgreSQL", "Tailwind CSS"],
        "experience_level": "Mid-level · 3+ yrs",
        "apply_url": "https://razorpay.example.com/careers/full-stack-ai",
        "posted_date": "2026-11-22",
    },
    {
        "id": "in-job-03",
        "title": "Senior Backend Software Engineer (Python / Distributed Systems)",
        "company": "Swiggy Labs",
        "country": "IN",
        "city": "Bengaluru",
        "latitude": 12.9279,
        "longitude": 77.6271,
        "location_label": "Bengaluru, Karnataka",
        "description": (
            "Build ultra-low latency routing and logistics engines handling millions of daily orders. "
            "Tech stack: Python, FastAPI, Go, Redis, Kafka, AWS, Docker. Expertise in asynchronous I/O and caching required."
        ),
        "employment_type": "Full-time",
        "workplace_type": "hybrid",
        "salary": "INR 3,000,000 - 4,200,000 / year",
        "skills": ["Python", "FastAPI", "Redis", "Kafka", "Docker", "AWS"],
        "experience_level": "Senior · 4+ yrs",
        "apply_url": "https://swiggy.example.com/careers/backend-eng",
        "posted_date": "2026-11-24",
    },
    {
        "id": "in-job-04",
        "title": "Staff Machine Learning Engineer (Computer Vision & NLP)",
        "company": "Jio Platforms",
        "country": "IN",
        "city": "Mumbai",
        "latitude": 19.0760,
        "longitude": 72.8777,
        "location_label": "Mumbai, Maharashtra (BKC / Navi Mumbai)",
        "description": (
            "Jio Platforms is scaling foundational models for multimodal telecommunications and enterprise search. "
            "Responsibilities: model quantization, LLM agent pipelines, distributed GPU training with PyTorch/Deepspeed, "
            "and production deployments with Triton and FastAPI."
        ),
        "employment_type": "Full-time",
        "workplace_type": "on-site",
        "salary": "INR 3,500,000 - 5,000,000 / year",
        "skills": ["Python", "PyTorch", "FastAPI", "Docker", "GPU Optimization", "NLP"],
        "experience_level": "Senior · 5+ yrs",
        "apply_url": "https://jio.example.com/careers/staff-mle",
        "posted_date": "2026-11-23",
    },
    {
        "id": "in-job-05",
        "title": "AI Cloud Solutions Architect (Remote India)",
        "company": "Tata Consultancy Services (TCS Digital)",
        "country": "IN",
        "city": "Remote",
        "latitude": None,
        "longitude": None,
        "location_label": "Remote · Anywhere in India",
        "description": (
            "Work 100% remotely across India assisting enterprise clients in deploying generative AI architectures, "
            "secure RAG pipelines, and hybrid cloud infrastructures across AWS and Azure. Required: Python, Terraform, "
            "FastAPI, LangGraph/LangChain, Azure OpenAI, Docker."
        ),
        "employment_type": "Full-time",
        "workplace_type": "remote",
        "salary": "INR 2,500,000 - 3,600,000 / year",
        "skills": ["Python", "Azure", "AWS", "LangGraph", "Docker", "Terraform"],
        "experience_level": "Experienced · 4+ yrs",
        "apply_url": "https://tcs.example.com/careers/cloud-ai-remote",
        "posted_date": "2026-11-25",
    },
    {
        "id": "in-job-06",
        "title": "Junior Python / AI Developer",
        "company": "Zomato",
        "country": "IN",
        "city": "Gurugram",
        "latitude": 28.4595,
        "longitude": 77.0266,
        "location_label": "Gurugram, Haryana / Delhi NCR",
        "description": (
            "Exciting opportunity for junior engineers to work on recommendation engines and AI assistants. "
            "Skills: Python, FastAPI/Flask, SQL, Git, REST APIs. Mentorship provided by senior AI leaders."
        ),
        "employment_type": "Full-time",
        "workplace_type": "hybrid",
        "salary": "INR 1,200,000 - 1,800,000 / year",
        "skills": ["Python", "FastAPI", "SQL", "Git", "REST APIs"],
        "experience_level": "Entry-level · 1-2 yrs",
        "apply_url": "https://zomato.example.com/careers/junior-python-dev",
        "posted_date": "2026-11-26",
    },

    # UNITED STATES
    {
        "id": "us-job-01",
        "title": "Senior AI Systems Architect",
        "company": "Synthetix AI",
        "country": "US",
        "city": "San Francisco",
        "latitude": 37.7749,
        "longitude": -122.4194,
        "location_label": "San Francisco, CA (SoMa)",
        "description": (
            "Leading AI laboratory building autonomous multi-agent systems and real-time streaming RAG. "
            "Required stack: Python, LangGraph, FastAPI, Docker, ChromaDB, Kubernetes. Visa sponsorship (H-1B transfer) available."
        ),
        "employment_type": "Full-time",
        "workplace_type": "hybrid",
        "salary": "$175,000 - $225,000 + Equity",
        "skills": ["Python", "FastAPI", "LangGraph", "Docker", "ChromaDB", "Kubernetes"],
        "experience_level": "Senior · 5+ yrs",
        "apply_url": "https://synthetix.example.com/careers/ai-architect",
        "posted_date": "2026-11-21",
    },
    {
        "id": "us-job-02",
        "title": "Full Stack Engineer (React / FastAPI / AI)",
        "company": "VentureFlow",
        "country": "US",
        "city": "New York",
        "latitude": 40.7128,
        "longitude": -74.0060,
        "location_label": "New York, NY (Manhattan)",
        "description": (
            "Build modern web applications connecting venture investors with startup data intelligence. "
            "Tech: React 19, TypeScript, Python, FastAPI, Tailwind CSS, PostgreSQL. Remote-friendly hybrid schedule."
        ),
        "employment_type": "Full-time",
        "workplace_type": "hybrid",
        "salary": "$140,000 - $185,000",
        "skills": ["React", "TypeScript", "Python", "FastAPI", "PostgreSQL", "Tailwind CSS"],
        "experience_level": "Mid-level · 3+ yrs",
        "apply_url": "https://ventureflow.example.com/careers/fullstack",
        "posted_date": "2026-11-23",
    },

    # GERMANY
    {
        "id": "de-job-01",
        "title": "Senior Python Backend Engineer (RAG / AI Services)",
        "company": "DeepTech Europe GmbH",
        "country": "DE",
        "city": "Berlin",
        "latitude": 52.5200,
        "longitude": 13.4050,
        "location_label": "Berlin, Germany (Mitte)",
        "description": (
            "Scale semantic search, vector indexing, and enterprise LLM inference microservices. "
            "English-speaking team, visa sponsorship and relocation support provided to EU and non-EU candidates. "
            "Required: Python, FastAPI, Docker, ChromaDB, PostgreSQL, LangChain/LangGraph."
        ),
        "employment_type": "Full-time",
        "workplace_type": "hybrid",
        "salary": "EUR 75,000 - 92,000 / year",
        "skills": ["Python", "FastAPI", "Docker", "ChromaDB", "PostgreSQL", "LangGraph"],
        "experience_level": "Senior · 4+ yrs",
        "apply_url": "https://deeptech.example.com/careers/python-berlin",
        "posted_date": "2026-11-22",
    },

    # UNITED KINGDOM
    {
        "id": "gb-job-01",
        "title": "Machine Learning Engineer (LLMs & Multi-Agent)",
        "company": "Cambridge Cognition AI",
        "country": "GB",
        "city": "London",
        "latitude": 51.5074,
        "longitude": -0.1278,
        "location_label": "London, England (King's Cross Tech Hub)",
        "description": (
            "Develop next-generation autonomous decision agents for financial technology. "
            "Tech: Python, PyTorch, LangGraph, FastAPI, Docker, AWS. Hybrid 2 days in office."
        ),
        "employment_type": "Full-time",
        "workplace_type": "hybrid",
        "salary": "GBP 80,000 - 105,000 / year",
        "skills": ["Python", "PyTorch", "LangGraph", "FastAPI", "Docker", "AWS"],
        "experience_level": "Senior · 4+ yrs",
        "apply_url": "https://cognition.example.com/careers/mle-london",
        "posted_date": "2026-11-24",
    },
]

class DemoProvider(BaseJobProvider):
    name = "demo_provider"
    requires_credentials = False

    def __init__(self):
        self._cached: dict[str, dict] = {}
        for raw in INTERNATIONAL_DEMO_JOBS:
            norm = normalize_job(
                id=raw["id"],
                title=raw["title"],
                company=raw["company"],
                description=raw["description"],
                country=raw["country"],
                city=raw["city"],
                latitude=raw["latitude"],
                longitude=raw["longitude"],
                location_label=raw["location_label"],
                employment_type=raw["employment_type"],
                workplace_type=raw["workplace_type"],
                salary=raw["salary"],
                skills=raw["skills"],
                experience_level=raw["experience_level"],
                apply_url=raw["apply_url"],
                source_url=raw["apply_url"],
                posted_date=raw["posted_date"],
                source="demo_provider",
                is_demo=True,
            )
            self._cached[raw["id"]] = norm

    def get_status(self) -> dict:
        return {
            "name": "International Demo & Fallback Provider",
            "status": "WORKING",
            "message": "Curated offline-ready international tech jobs (India, US, UK, Germany, etc.) with verified map coordinates.",
            "requires_credentials": False,
        }

    def search(
        self,
        query: str = "",
        country: str = "IN",
        city: str = "",
        workplace_type: str = "ANY",
        contract_type: str | None = None,
        experience: str | None = None,
        max_results: int = 20,
    ) -> list[dict]:
        c_code = (country or "IN").upper().strip()
        q = (query or "").lower().strip()
        c_filter = (city or "").lower().strip()
        wp_filter = (workplace_type or "ANY").lower().strip()

        # Stop words to filter out of multi-word queries
        stop_words = {"and", "the", "for", "with", "in", "of", "to", "at", "an", "a"}
        query_tokens = [w for w in q.split() if len(w) > 1 and w not in stop_words]

        scored_matches = []
        for norm in self._cached.values():
            # Country match (skip if querying a different country unless searching worldwide)
            if c_code and c_code != "ANY" and norm["country"] != c_code:
                continue

            # City match
            if c_filter:
                loc_text = f"{norm['city']} {norm['lieuTravail']['libelle']}".lower()
                if c_filter not in loc_text:
                    continue

            # Workplace match
            if wp_filter in ("remote", "hybrid", "on-site") and norm["workplace_type"] != wp_filter:
                continue

            # Smart token/phrase matching
            score = 0
            searchable = f"{norm['title']} {norm['company']} {norm['description']} {' '.join(norm['skills'])}".lower()

            if q:
                if q in searchable:
                    score += 10  # Full phrase match
                if any(w in norm['title'].lower() for w in query_tokens):
                    score += 5   # Title token match
                matched_tokens = sum(1 for w in query_tokens if w in searchable)
                if matched_tokens == 0:
                    continue
                score += matched_tokens
            else:
                score = 1  # No query: include all in country

            scored_matches.append((score, norm))

        # Sort by relevance score descending
        scored_matches.sort(key=lambda x: x[0], reverse=True)
        return [item[1] for item in scored_matches[:max_results]]

    def get_job(self, job_id: str) -> dict | None:
        return self._cached.get(job_id)
