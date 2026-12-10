import json
import sqlite3
from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.sqlite import SqliteSaver
from litellm import completion

from dependencies import resolve_llm_model
from graphs.state import BaseState as State
from providers import provider_registry
from utils.database import get_latest_cv
from utils.rag import cv_rag, github_rag, score_offers

SYSTEM_PROMPT = (
    "You are an expert International Career Consultant and AI Recruitment Advisor for JobHunter, an international job search platform. "
    "You assist candidates in discovering opportunities, navigating international tech job markets, optimizing resumes, and crafting applications.\n\n"
    "Your core capabilities and guidelines:\n"
    "1. Ground advice in the candidate's CV context and GitHub projects when available. Never invent skills or experience absent from their profile.\n"
    "2. Use your tools (`retrieve_cv_context`, `search_live_jobs`, `retrieve_github_projects`) whenever you need live job listings or specific resume/project details.\n"
    "3. Visa Sponsorship: Never claim or assume visa sponsorship unless explicitly confirmed in the job listing.\n"
    "4. Tone & Language: Respond in clear, concise, actionable English by default (or match the user's language)."
)

TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "retrieve_cv_context",
            "description": "Retrieve the most relevant sections from the candidate's uploaded resume.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "Skills, role, or topic to search in the CV."},
                },
                "required": ["query"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "search_live_jobs",
            "description": "Search live job listings across providers and score them against the candidate's CV.",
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
            "name": "retrieve_github_projects",
            "description": "Retrieve relevant indexed GitHub repositories for the candidate.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "Technologies or role keywords to match repos."},
                },
                "required": ["query"],
            },
        },
    },
]

MAX_TOOL_STEPS = 3


def _get_cv_rag_context(query: str) -> str:
    """Ensure CV is indexed and retrieve top matching sections for grounding."""
    cv = get_latest_cv()
    if cv is None:
        return ""
    try:
        if cv_rag._collection is None or cv_rag._collection.count() == 0:
            cv_rag.index_cv(cv)
        chunks = cv_rag.retrieve(query or (cv.target_role or "Software Engineer"), n_results=3)
        header = f"Candidate: {cv.name} | Target Role: {cv.target_role} | Skills: {', '.join((cv.tech_skills or [])[:12])}"
        sections = "\n".join(f"- [{c['section']}] {c['text']}" for c in chunks)
        return f"{header}\n{sections}"
    except Exception:
        return f"Candidate: {cv.name} | Target Role: {cv.target_role}"


def _execute_tool(name: str, args: dict) -> str:
    """Execute a registered agent tool safely and return JSON string output."""
    if name == "retrieve_cv_context":
        return _get_cv_rag_context(args.get("query", "")) or "No CV uploaded yet."
    if name == "search_live_jobs":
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
                "apply_url": j.get("apply_url"),
            }
            for j in scored[:5]
        ]
        return json.dumps(compact, ensure_ascii=False)
    if name == "retrieve_github_projects":
        try:
            repos = github_rag.retrieve(args.get("query", ""), n_results=3)
            return json.dumps(repos, ensure_ascii=False) if repos else "No GitHub repositories indexed."
        except Exception:
            return "No GitHub repositories indexed."
    return f"Unknown tool: {name}"


def agent_node(state: State) -> dict:
    """Call the LLM with CV RAG context and optional tool calling."""
    messages = list(state.get("messages", []))
    last_user = next((m.get("content", "") for m in reversed(messages) if m.get("role") == "user"), "")
    cv_context = _get_cv_rag_context(last_user)

    system_content = SYSTEM_PROMPT
    if cv_context:
        system_content += f"\n\n# Grounded Candidate CV Context\n{cv_context}"

    if not any(m.get("role") == "system" for m in messages):
        messages = [{"role": "system", "content": system_content}] + messages

    model = resolve_llm_model(state.get("model"), state.get("api_key"))
    api_key = state.get("api_key")
    step_count = state.get("step_count", 0)
    allow_tools = step_count < MAX_TOOL_STEPS and not model.startswith("ollama/")

    try:
        kwargs = {"model": model, "messages": messages, "api_key": api_key, "timeout": 25}
        if allow_tools:
            kwargs["tools"] = TOOLS
            kwargs["tool_choice"] = "auto"
        response = completion(**kwargs)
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
            return {"messages": state["messages"] + [assistant_msg]}

        assistant_msg = {"role": "assistant", "content": msg.content or ""}
        return {"messages": state["messages"] + [assistant_msg]}
    except Exception:
        # Fallback without tools if provider rejects tool-calling schema, or return setup hint
        try:
            response = completion(model=model, messages=messages, api_key=api_key, timeout=25)
            return {"messages": state["messages"] + [{"role": "assistant", "content": response.choices[0].message.content}]}
        except Exception:
            hint = (
                "AI Chat is not connected to an LLM yet on this cloud server. "
                "Add a free **GROQ_API_KEY** or **GEMINI_API_KEY** in Render **Environment** (or configure a key in **Settings**)."
            )
            return {"messages": state["messages"] + [{"role": "assistant", "content": hint}]}


def tool_node(state: State) -> dict:
    """Execute requested tool calls and append tool responses to state."""
    messages = list(state.get("messages", []))
    last_msg = messages[-1] if messages else {}
    tool_calls = last_msg.get("tool_calls") or []
    tools_used = list(state.get("tools_used") or [])
    new_messages = []

    for tc in tool_calls:
        fn = tc.get("function", {})
        name = fn.get("name", "")
        try:
            args = json.loads(fn.get("arguments") or "{}")
        except json.JSONDecodeError:
            args = {}
        result_str = _execute_tool(name, args)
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
