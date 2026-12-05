from cv_model import Identity, Experience, Education, Project, SkillsSection, LanguagesSection

SECTIONS = [
    {
        "key": "identity",
        "label": "Identity",
        "is_list": False,
        "model": Identity,
        "min_user_messages": 5,
        "instructions": (
            "Collect ONLY these 5 pieces of personal identity information, one by one: "
            "(1) full name, "
            "(2) email address, "
            "(3) phone number, "
            "(4) city of residence, "
            "(5) desired job title (e.g. 'Data Scientist', 'Junior AI Engineer'). "
            "You may add [SECTION_DONE] ONLY when you have received responses to all 5 "
            "specific fields — not before, even if the user has provided some of them. "
            "Do NOT ask about past work experience, education, skills, or projects — "
            "those will be covered in separate sections. "
            "Never ask for age, date of birth, marital status, nationality, or a photo."
        ),
    },
    {
        "key": "experiences",
        "label": "work experience",
        "article": "a",
        "is_list": True,
        "min_user_messages": 4,
        "item_model": Experience,
        "instructions": (
            "Ask questions about THIS work experience (one question at a time): "
            "job title, company name, location, start and end dates, key responsibilities, "
            "and concrete achievements (with metrics or numbers if possible). "
            "You may only add [ITEM_DONE] after collecting at least the title, company, dates, "
            "and at least one responsibility or achievement. "
            "You may suggest inferred soft skills as a question — only keep them "
            "if the user explicitly confirms."
        ),
    },
    {
        "key": "education",
        "label": "education qualification",
        "article": "an",
        "is_list": True,
        "min_user_messages": 3,
        "item_model": Education,
        "instructions": (
            "Ask questions about THIS education / degree (one at a time): degree name, "
            "institution, field of study, start and end dates (or 'in progress'). "
            "You may only add [ITEM_DONE] after collecting the degree, institution, and field of study."
        ),
    },
    {
        "key": "skills",
        "label": "Technical skills",
        "is_list": False,
        "min_user_messages": 2,
        "model": SkillsSection,
        "instructions": (
            "Ask questions about technical skills (programming languages, tools, frameworks). "
            "ONLY include a soft skill if it was explicitly confirmed by the user in a previous "
            "section — otherwise keep the soft skills list empty."
        ),
    },
    {
        "key": "languages",
        "label": "Spoken languages",
        "is_list": False,
        "min_user_messages": 1,
        "model": LanguagesSection,
        "instructions": "Ask questions about spoken languages and the proficiency level for each.",
    },
    {
        "key": "projects",
        "label": "project",
        "article": "a",
        "is_list": True,
        "optional": True,
        "min_user_messages": 2,
        "item_model": Project,
        "instructions": (
            "Ask questions about THIS project (one at a time): title, description, and "
            "technologies used. You may only add [ITEM_DONE] after collecting the project title "
            "and description."
        ),
    },
]
