from dataclasses import dataclass
import os

from fastapi import Header


@dataclass
class LLMConfig:
    model: str
    api_key: str | None


def resolve_llm_model(requested_model: str | None, api_key: str | None = None) -> str:
    """Resolve explicit/header model, falling back to cloud env providers when Ollama is requested."""
    if requested_model and not requested_model.startswith("ollama/"):
        return requested_model
    if os.getenv("LLM_MODEL"):
        return os.getenv("LLM_MODEL")
    if os.getenv("GROQ_API_KEY"):
        return "groq/llama-3.3-70b-versatile"
    if os.getenv("GEMINI_API_KEY"):
        return "gemini/gemini-2.0-flash"
    if os.getenv("OPENAI_API_KEY"):
        return "gpt-4o-mini"
    return requested_model or "ollama/qwen2.5:7b"


def get_llm_config(
    x_llm_model: str = Header(default="ollama/qwen2.5:7b"),
    x_llm_api_key: str | None = Header(default=None),
) -> LLMConfig:
    """
    Read the LLM model and API key from request headers.

    Defaults to the local Ollama model with no key, so existing calls
    (and the frontend, until it's updated) keep working unchanged.
    """
    return LLMConfig(model=x_llm_model, api_key=x_llm_api_key)


def get_user_id(x_session_id: str | None = Header(default=None)) -> str:
    """Read per-browser/session identifier for data isolation, defaulting to 'default'."""
    cleaned = (x_session_id or "default").strip()
    return cleaned[:64] if cleaned else "default"
