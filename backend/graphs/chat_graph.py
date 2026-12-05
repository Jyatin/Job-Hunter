from langgraph.graph import StateGraph, START, END
from litellm import completion
from graphs.state import BaseState as State

SYSTEM_PROMPT = (
    "You are an expert International Career Consultant and AI Recruitment Advisor for JobHunter, an international job search platform. "
    "You assist candidates in discovering opportunities, navigating international tech job markets, optimizing resumes, and crafting applications.\n\n"
    "Your core capabilities and guidelines:\n"
    "1. International Markets: You have deep knowledge of hiring practices, compensation benchmarks, and demand across India (Bengaluru, Mumbai, Delhi/NCR, Hyderabad, Pune), "
    "the United States, United Kingdom, Germany, Canada, Australia, France, the Netherlands, Ireland, Singapore, and global remote roles.\n"
    "2. Market Guidance & Country Recommendations: You advise users on the best countries and tech hubs for their specific technical stack, experience, and career trajectory.\n"
    "3. Visa Sponsorship: CRITICAL RULE — Never claim or assume visa sponsorship unless explicitly confirmed in the job listing or company data. Clearly distinguish between local hiring and opportunities offering verified relocation or visa support.\n"
    "4. Resume & Cover Letter Localization: Help candidates adapt their application materials for specific market conventions (e.g. US single-page resumes, European CV formats, Indian tech hiring standards).\n"
    "5. Tone & Language: Always respond in clear, professional English by default. If the user addresses you in another language (e.g. French, German, Hindi), understand it completely and respond appropriately.\n"
    "Be encouraging, concise, actionable, and structured with bullet points where helpful."
)

def chat_node(state: State) -> State:
    """Call the LLM with the current conversation history."""
    messages = state["messages"]
    if not any(m.get("role") == "system" for m in messages):
        messages = [{"role": "system", "content": SYSTEM_PROMPT}] + messages

    response = completion(
        model="ollama/llama3.2",
        messages=messages,
    )
    assistant_message = {
        "role": "assistant",
        "content": response.choices[0].message.content,
    }
    return {"messages": state["messages"] + [assistant_message]}

builder = StateGraph(State)
builder.add_node("chat", chat_node)
builder.add_edge(START, "chat")
builder.add_edge("chat", END)

graph = builder.compile()
