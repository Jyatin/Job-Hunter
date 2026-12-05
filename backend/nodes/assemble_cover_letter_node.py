from graphs.state import CoverLetterState
from litellm import completion

def assemble_cover_letter_node(state: CoverLetterState) -> dict:
    # Retrieve elements
    offer = state["offer"]
    cv_matches = state["cv_matches"]
    github_matches = state["github_matches"]
    target_lang = offer.get("language", "English")

    # Format matches
    cv_matches_text = "\n".join([f"- {match['text']}" for match in cv_matches])
    github_matches_text = "\n".join([f"- {match['repo']} {match['text'][:500]}" for match in github_matches])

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
    response = completion(
        model="ollama/qwen2.5:7b",
        messages=messages,
        temperature=0.7
    )
    cover_letter_text = response.choices[0].message.content
    return {"cover_letter": cover_letter_text}
