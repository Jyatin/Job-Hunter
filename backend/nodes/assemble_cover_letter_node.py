from dependencies import resolve_llm_model
from graphs.state import CoverLetterState
from litellm import completion

def assemble_cover_letter_node(state: CoverLetterState) -> dict:
    # Retrieve elements
    offer = state["offer"]
    cv_matches = state.get("cv_matches", [])
    github_matches = state.get("github_matches", [])
    target_lang = offer.get("language", "English")

    # Format matches
    cv_matches_text = "\n".join([f"- {match['text']}" for match in cv_matches]) or "- Candidate profile loaded."
    github_matches_text = "\n".join([f"- {match['repo']} {match['text'][:500]}" for match in github_matches]) or "- No GitHub repositories indexed."

    messages = [
        {
            "role": "system",
            "content": f"""
            You are an expert in writing tailored, persuasive, and professional cover letters.
            You are tasked with writing a first-person cover letter in {target_lang}.
            Rely ONLY on the provided elements, without fabricating or hallucinating experiences.
            Highlight the candidate's most relevant experiences and projects directly matching the job offer.
            """
        },
        {
            "role": "user",
            "content": f"""
            Target Position: {offer.get('intitule', '')}
            Job Offer Summary: {offer.get('summary', [])}
            # Relevant Experience Found in CV:
            {cv_matches_text}
            # Relevant GitHub Projects:
            {github_matches_text}

            Write the cover letter in {target_lang}.
            """
        }
    ]
    model = resolve_llm_model(state.get("model"), state.get("api_key"))
    api_key = state.get("api_key")
    try:
        response = completion(
            model=model,
            messages=messages,
            temperature=0.7,
            api_key=api_key,
            timeout=25,
        )
        cover_letter_text = response.choices[0].message.content
    except Exception:
        cover_letter_text = (
            f"Cover letter generation is not connected to an LLM yet on this server. "
            f"Configure an API key in Settings or add GROQ_API_KEY / GEMINI_API_KEY in Render.\n\n"
            f"Matched CV highlights for {offer.get('intitule', 'this role')}:\n{cv_matches_text}"
        )
    return {"cover_letter": cover_letter_text}
