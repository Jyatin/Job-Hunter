"""
Playwright Assisted-Apply Runner.
Opens a visible browser window to the job's official apply URL, automatically fills
standard candidate fields from the saved CVProfile (and attaches latest_resume.pdf if present)
across redirects and new tabs, and leaves the browser open for human review & submission.
"""

import os
import threading
from pathlib import Path
from typing import Optional


LATEST_PDF_PATH = Path(__file__).resolve().parent.parent / "latest_resume.pdf"


def _match_field_value(meta: str, profile: dict, cover_letter: str = "") -> Optional[str]:
    """Match an input's name/id/placeholder/label text to a CVProfile value."""
    m = (meta or "").lower()
    full_name = (profile.get("name") or "").strip()
    parts = full_name.split()
    first_name = parts[0] if parts else ""
    last_name = " ".join(parts[1:]) if len(parts) > 1 else ""

    if "first" in m and "name" in m:
        return first_name
    if "last" in m and "name" in m:
        return last_name
    if any(k in m for k in ("full_name", "fullname", "your name", "candidate name")) or m.strip() == "name":
        return full_name
    if "email" in m or "e-mail" in m:
        return profile.get("email") or ""
    if any(k in m for k in ("phone", "mobile", "tel", "contact number")):
        return profile.get("phone") or ""
    if "linkedin" in m:
        return profile.get("linkedin") or ""
    if "github" in m:
        return profile.get("github") or ""
    if any(k in m for k in ("portfolio", "website", "personal site", "blog", "url")):
        return profile.get("website") or profile.get("github") or ""
    if any(k in m for k in ("city", "location", "address")):
        return profile.get("city") or "India"
    if any(k in m for k in ("cover", "letter", "note", "message", "why", "summary")):
        return cover_letter or profile.get("summary") or ""
    return None


def _autofill_page(page, profile: dict, cover_letter: str, resume_path: Optional[str]):
    """Scan visible inputs, textareas, and file inputs on the current page and fill matching fields."""
    try:
        page.wait_for_timeout(800)
        inputs = page.locator(
            "input:not([type='hidden']):not([type='submit']):not([type='button']):not([type='checkbox']):not([type='radio']):not([type='search']), textarea"
        )
        count = min(inputs.count(), 45)
        for idx in range(count):
            el = inputs.nth(idx)
            try:
                if not el.is_visible():
                    continue
                input_type = (el.get_attribute("type") or "").lower()
                if input_type == "file":
                    if resume_path and os.path.exists(resume_path):
                        el.set_input_files(resume_path)
                    continue

                el_id = el.get_attribute("id") or ""
                label_text = ""
                if el_id:
                    lbl = page.locator(f"label[for='{el_id}']")
                    if lbl.count() > 0:
                        label_text = lbl.first.inner_text() or ""

                meta = " ".join(
                    filter(
                        None,
                        [
                            el.get_attribute("name"),
                            el_id,
                            el.get_attribute("placeholder"),
                            el.get_attribute("aria-label"),
                            label_text,
                        ],
                    )
                )
                val = _match_field_value(meta, profile, cover_letter)
                if val and not el.input_value():
                    el.fill(val)
            except Exception:
                continue
    except Exception:
        pass


def _run_playwright_session(apply_url: str, profile: dict, cover_letter: str, resume_path: Optional[str]):
    from playwright.sync_api import sync_playwright

    with sync_playwright() as p:
        browser = None
        for channel in ("chrome", "msedge", None):
            try:
                kwargs = {"headless": False}
                if channel:
                    kwargs["channel"] = channel
                browser = p.chromium.launch(**kwargs)
                break
            except Exception:
                continue

        if browser is None:
            return

        context = browser.new_context(viewport={"width": 1280, "height": 860})

        def attach_listeners(pg):
            pg.on("load", lambda: _autofill_page(pg, profile, cover_letter, resume_path))

        context.on("page", attach_listeners)
        page = context.new_page()
        attach_listeners(page)

        try:
            page.goto(apply_url, wait_until="domcontentloaded", timeout=25000)
            _autofill_page(page, profile, cover_letter, resume_path)

            # Keep browser open until all pages in this context are closed by the user
            while len(context.pages) > 0:
                try:
                    context.pages[0].wait_for_timeout(1000)
                except Exception:
                    break
        except Exception:
            pass
        finally:
            try:
                browser.close()
            except Exception:
                pass


def launch_assisted_apply(apply_url: str, profile: dict, cover_letter: str = "") -> dict:
    """Spawn a visible Playwright browser session in a background thread to autofill forms across tabs."""
    if not apply_url or not apply_url.startswith(("http://", "https://")):
        raise ValueError("A valid http(s) apply URL is required.")

    resume_path = str(LATEST_PDF_PATH) if LATEST_PDF_PATH.exists() else None
    t = threading.Thread(
        target=_run_playwright_session,
        args=(apply_url, profile, cover_letter, resume_path),
        daemon=True,
    )
    t.start()

    return {
        "status": "launched",
        "apply_url": apply_url,
        "resume_attached": bool(resume_path),
        "message": (
            "Opened Chrome/Edge with Autofill active across redirects and new tabs. "
            "If this page is a job description, click Apply on the site and your details will fill on the form."
        ),
    }
