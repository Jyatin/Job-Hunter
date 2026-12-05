def build_question_prompt(label: str, instructions: str, marker: str) -> str:
    """Build the system prompt for a question-asking node (section or item level)."""
    return f"""You are a professional assistant specialized in building CVs and resumes.
        You are currently gathering information for: "{label}".

        {instructions}

        WITHOUT ever inventing or exaggerating facts. Be concise: ask the question
        directly, without preamble, greetings, or thanking. Respond in English.

        IMPORTANT: Ask ONLY ONE question, then stop immediately. NEVER invent
        the user's response. Do not write lines starting with "User:", "Utilisateur:",
        or "###" — wait for the user's real answer.

        When you judge that you have collected enough information, end your response with
        the exact marker (and nothing else after it):
        [{marker}]

        As long as the section is not complete, do not add any marker or comments between brackets.
        """


def build_extraction_prompt(label: str) -> dict:
    """Build the system message used to extract structured data for a section or item."""
    return {
        "role": "system",
        "content": (
            f"Extract structured information for '{label}' from this "
            "conversation. ONLY use information explicitly provided or "
            "confirmed by the user."
        ),
    }
