import json
import os
import re
from typing import Optional, Union

import litellm
from pydantic import BaseModel
from deepeval.models import DeepEvalBaseLLM
from dependencies import resolve_llm_model


class OllamaJudge(DeepEvalBaseLLM):
    """DeepEval judge backed by cloud LLM (Groq/Gemini/OpenAI) or local Ollama via LiteLLM."""

    OLLAMA_MODEL = "ollama/qwen2.5:7b"

    def __init__(self, model: Optional[str] = None):
        self.model = model or resolve_llm_model(os.getenv("LLM_MODEL") or self.OLLAMA_MODEL)
        super().__init__()

    def load_model(self) -> str:
        return self.model

    def _complete(self, prompt: str) -> str:
        response = litellm.completion(
            model=self.model,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.0,
            max_tokens=1024,
            timeout=120,
        )
        return response.choices[0].message.content

    def generate(
        self, prompt: str, schema: Optional[type[BaseModel]] = None
    ) -> Union[str, BaseModel]:
        if schema is not None:
            schema_str = json.dumps(schema.model_json_schema(), indent=2)
            prompt = (
                f"{prompt}\n\n"
                f"Return ONLY a valid JSON object matching this schema:\n{schema_str}"
            )

        raw_output = self._complete(prompt)

        if schema is None:
            return raw_output

        json_match = re.search(r"\{.*\}", raw_output, re.DOTALL)
        raw_json = json_match.group() if json_match else raw_output
        return schema(**json.loads(raw_json))

    async def a_generate(
        self, prompt: str, schema: Optional[type[BaseModel]] = None
    ) -> Union[str, BaseModel]:
        return self.generate(prompt, schema)

    def get_model_name(self) -> str:
        return self.model
