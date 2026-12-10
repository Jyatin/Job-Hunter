import json
import logging
import sqlite3
import time
from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.sqlite import SqliteSaver
from litellm import completion

from dependencies import resolve_llm_model
from graphs.cover_graph import cover_graph
from graphs.state import BaseState as State
from providers import provider_registry
from utils.database import get_latest_cv
from utils.rag import (
    _extract_offer_missing_skills,
    cv_rag,
    github_rag,
    score_offers,
    tag_matched_skills,
)

logger = logging.getLogger("jobhunter.agent")

SYSTEM_PROMPT = (
    "You are an expert International Career Consultant and AI Recruitment Advisor for JobHunter. "
    "You assist candidates with job discovery, resume optimization, skill-gap analysis, and application preparation.\n\n"
    "Strict Grounding & Evidence Rules:\n"
    "1. Distinguish clearly between **Retrieved CV Evidence** (cite section names like `[Expérience]` or `[Compétences techniques]`) and **General Recommendations**.\n"
    "2. Never invent skills, companies, metrics, or experiences absent from retrieved CV/GitHub evidence. If the CV lacks information needed to answer, state that explicitly.\n"
    "3. Use tools (`retrieve_cv`, `search_jobs`, `analyze_job_fit`, `get_github_repos`, `generate_cover_letter`) only when needed.\n"
    "4. Visa Sponsorship: Never claim or assume visa sponsorship unless explicitly confirmed in the job listing.\n"
    "5. Respond concisely in clear, actionable English (or match the user's language)."
)

TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "retrieve_cv",
            "description": "Retrieve relevant sections from the candidate's uploaded CV with section citations.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "Skills, role, project, or topic to look up in the CV."},
                },
                "required": ["query"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "search_jobs",
            "description": "Search live job listings across providers and rank them against the candidate's CV.",
            "parameters": {
                "type": "object",
                "properties": {
                    "keywords": {"type": "string", "description": "Job title or technical keywords."},
                    "country": {"type": "string", "description": "2-letter country code (e.g. IN, US, GB, DE)."},
                    "workplace_type": {"type": "string", "description": "ANY, remote, hybrid, or on-site."},
                },
                "required": ["keywords"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "analyze_job_fit",
            "description": "Compare a job description against the uploaded CV to extract matching skills, missing skills, and relevant evidence.",
            "parameters": {
                "type": "object",
                "properties": {
                    "job_title": {"type": "string", "description": "Target job title."},
                    "job_description": {"type": "string", "description": "Job description or requirements text."},
                },
                "required": ["job_description"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_github_repos",
            "description": "Retrieve and inspect indexed GitHub repositories matching a query.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "Technologies or project keywords to match."},
                },
                "required": ["query"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "generate_cover_letter",
            "description": "Generate a tailored cover letter grounded in retrieved CV and GitHub evidence.",
            "parameters": {
                "type": "object",
                "properties": {
                    "job_title": {"type": "string", "description": "Target role title."},
                    "job_summary": {
                        "type": "array",
                        "items": {"type": "string"},
                        "description": "Key job requirements or summary bullets.",
                    },
                },
                "required": ["job_title"],
            },
        },
    },
]

MAX_TOOL_STEPS = 3


def _retrieve_cv_chunks(query: str, n_results: int = 3) -> list[dict]:
    """Ensure CV is indexed and retrieve top matching sections via hybrid RRF."""
    cv = get_latest_cv()
    if cv is None:
        return []
    try:
        if cv_rag._collection is None or cv_rag._collection.count() == 0:
            cv_rag.index_cv(cv)
        return cv_rag.retrieve_hybrid(query or (cv.target_role or "Software Engineer"), n_results=n_results, mode="hybrid")
    except Exception:
        return []


def _get_cv_rag_context(query: str) -> str:
    """Format retrieved CV chunks concisely for prompt grounding."""
    cv = get_latest_cv()
    if cv is None:
        return ""
    chunks = _retrieve_cv_chunks(query, n_results=3)
    header = f"Candidate: {cv.name} | Target Role: {cv.target_role}"
    if not chunks:
        return header
    sections = "\n".join(f"- [{c['section']}] {c['text']}" for c in chunks)
    return f"{header}\n{sections}"


def _execute_tool(name: str, args: dict, model: str, api_key: str | None) -> str:
    """Execute a registered agent tool safely and return JSON string output."""
    t0 = time.perf_counter()
    try:
        if name in ("retrieve_cv", "retrieve_cv_context"):
            chunks = _retrieve_cv_chunks(args.get("query", ""), n_results=3)
            out = json.dumps(chunks, ensure_ascii=False) if chunks else "No CV uploaded yet."
        elif name in ("search_jobs", "search_live_jobs"):
            offers = provider_registry.search_jobs(
                query=args.get("keywords", ""),
                country=args.get("country", "IN"),
                workplace_type=args.get("workplace_type", "ANY"),
                max_results=5,
            )
            scored = score_offers(offers) if offers else []
            compact = [
                {
                    "title": j.get("title") or j.get("intitule"),
                    "company": j.get("company"),
                    "location": j.get("location"),
                    "score": j.get("score"),
                    "matched_skills": j.get("matched_skills", []),
                    "missing_skills": j.get("missing_skills", []),
                    "apply_url": j.get("apply_url"),
                }
                for j in scored[:5]
            ]
            out = json.dumps(compact, ensure_ascii=False)
        elif name == "analyze_job_fit":
            cv = get_latest_cv()
            if cv is None:
                out = json.dumps({"error": "No CV uploaded yet."})
            else:
                offer = {
                    "intitule": args.get("job_title", ""),
                    "title": args.get("job_title", ""),
                    "description": args.get("job_description", ""),
                }
                cv_skills_lower = [s.lower() for s in (cv.tech_skills or [])]
                matched = tag_matched_skills(offer, cv_skills_lower)
                missing = _extract_offer_missing_skills(offer, cv_skills_lower)
                evidence = _retrieve_cv_chunks(f"{offer['title']} {offer['description'][:400]}", n_results=3)
                out = json.dumps({
                    "matching_skills": matched,
                    "missing_skills": missing,
                    "relevant_cv_evidence": evidence,
                    "recommended_topics": missing[:3],
                }, ensure_ascii=False)
        elif name in ("get_github_repos", "retrieve_github_projects"):
            try:
                repos = github_rag.retrieve(args.get("query", ""), n_results=3)
                out = json.dumps(repos, ensure_ascii=False) if repos else "No GitHub repositories indexed."
            except Exception:
                out = "No GitHub repositories indexed."
        elif name == "generate_cover_letter":
            cv = get_latest_cv()
            if cv is None:
                out = json.dumps({"error": "No CV uploaded yet."})
            else:
                if cv_rag._collection is None or cv_rag._collection.count() == 0:
                    cv_rag.index_cv(cv)
                res = cover_graph.invoke({
                    "offer": {
                        "intitule": args.get("job_title", ""),
                        "summary": args.get("job_summary") or [],
                    },
                    "cv_matches": [],
                    "github_matches": [],
                    "cover_letter": "",
                    "model": model,
                    "api_key": api_key,
                })
                out = res.get("cover_letter", "")
        else:
            out = f"Unknown tool: {name}"
    except Exception as exc:
        logger.warning("Tool %s failed: %s", name, exc)
        out = json.dumps({"error": f"Tool {name} execution failed."})

    logger.info("agent_tool=%s duration_ms=%.1f", name, (time.perf_counter() - t0) * 1000)
    return out


def agent_node(state: State) -> dict:
    """Call the LLM with selective CV RAG context and conditional tool calling."""
    messages = list(state.get("messages", []))
    last_user = next((m.get("content", "") for m in reversed(messages) if m.get("role") == "user"), "")
    chunks = _retrieve_cv_chunks(last_user, n_results=3)
    cv_context = _get_cv_rag_context(last_user)

    system_content = SYSTEM_PROMPT
    if cv_context:
        system_content += f"\n\n# Retrieved CV Evidence\n{cv_context}"

    if not any(m.get("role") == "system" for m in messages):
        messages = [{"role": "system", "content": system_content}] + messages

    model = resolve_llm_model(state.get("model"), state.get("api_key"))
    api_key = state.get("api_key")
    step_count = state.get("step_count", 0)
    allow_tools = step_count < MAX_TOOL_STEPS and not model.startswith("ollama/")

    t0 = time.perf_counter()
    try:
        kwargs = {"model": model, "messages": messages, "api_key": api_key, "timeout": 25}
        if allow_tools:
            kwargs["tools"] = TOOLS
            kwargs["tool_choice"] = "auto"
        response = completion(**kwargs)
        usage = getattr(response, "usage", None)
        logger.info(
            "llm_call model=%s duration_ms=%.1f retrieved_chunks=%d tokens=%s",
            model,
            (time.perf_counter() - t0) * 1000,
            len(chunks),
            getattr(usage, "total_tokens", None),
        )
        msg = response.choices[0].message
        tool_calls = getattr(msg, "tool_calls", None)

        if tool_calls:
            serialized_calls = [
                {
                    "id": tc.id,
                    "type": "function",
                    "function": {"name": tc.function.name, "arguments": tc.function.arguments},
                }
                for tc in tool_calls
            ]
            assistant_msg = {
                "role": "assistant",
                "content": msg.content or "",
                "tool_calls": serialized_calls,
            }
            return {
                "messages": state["messages"] + [assistant_msg],
                "evidence": [{"section": c["section"], "text": c["text"]} for c in chunks],
            }

        assistant_msg = {"role": "assistant", "content": msg.content or ""}
        return {
            "messages": state["messages"] + [assistant_msg],
            "evidence": [{"section": c["section"], "text": c["text"]} for c in chunks],
        }
    except Exception:
        try:
            response = completion(model=model, messages=messages, api_key=api_key, timeout=25)
            return {
                "messages": state["messages"] + [{"role": "assistant", "content": response.choices[0].message.content}],
                "evidence": [{"section": c["section"], "text": c["text"]} for c in chunks],
            }
        except Exception:
            hint = (
                "AI Chat is not connected to an LLM yet on this cloud server. "
                "Add a free **GROQ_API_KEY** or **GEMINI_API_KEY** in Render **Environment** (or configure a key in **Settings**)."
            )
            return {
                "messages": state["messages"] + [{"role": "assistant", "content": hint}],
                "evidence": [{"section": c["section"], "text": c["text"]} for c in chunks],
            }


def tool_node(state: State) -> dict:
    """Execute requested tool calls and append tool responses to state."""
    messages = list(state.get("messages", []))
    last_msg = messages[-1] if messages else {}
    tool_calls = last_msg.get("tool_calls") or []
    tools_used = list(state.get("tools_used") or [])
    model = resolve_llm_model(state.get("model"), state.get("api_key"))
    api_key = state.get("api_key")
    new_messages = []

    for tc in tool_calls:
        fn = tc.get("function", {})
        name = fn.get("name", "")
        try:
            args = json.loads(fn.get("arguments") or "{}")
        except json.JSONDecodeError:
            args = {}
        result_str = _execute_tool(name, args, model=model, api_key=api_key)
        tools_used.append(name)
        new_messages.append({
            "role": "tool",
            "tool_call_id": tc.get("id", name),
            "name": name,
            "content": result_str,
        })

    return {
        "messages": messages + new_messages,
        "step_count": state.get("step_count", 0) + 1,
        "tools_used": tools_used,
    }


def route_after_agent(state: State) -> str:
    messages = state.get("messages", [])
    last_msg = messages[-1] if messages else {}
    if last_msg.get("tool_calls") and state.get("step_count", 0) < MAX_TOOL_STEPS:
        return "tools"
    return END


_checkpoint_conn = sqlite3.connect("checkpoints.db", check_same_thread=False)
_checkpointer = SqliteSaver(_checkpoint_conn)

builder = StateGraph(State)
builder.add_node("agent", agent_node)
builder.add_node("tools", tool_node)
builder.add_edge(START, "agent")
builder.add_conditional_edges("agent", route_after_agent, {"tools": "tools", END: END})
builder.add_edge("tools", "agent")

graph = builder.compile(checkpointer=_checkpointer)
