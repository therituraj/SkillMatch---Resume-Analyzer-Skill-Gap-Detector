"""Scores a resume against a job description. Pure functions: no database, queue or network."""
import re
from dataclasses import dataclass
from datetime import date
from typing import Iterable, Optional

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from src.services.extract import BULLET, ExtractedResume
from src.utils.config import RESUME_INDICATORS

EMAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
PHONE = re.compile(r"(?<![\w.])\+?\(?\d(?:[\s().-]{0,2}\d){9,13}(?!\w)")
PROFILE_LINK = re.compile(r"linkedin|github|gitlab|https?://|portfolio", re.I)
MONTH = r"(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?,?\s*"
DATE_RANGE = re.compile(
    rf"(?P<m1>{MONTH}|\d{{1,2}}/)?(?P<y1>(?:19|20)\d\d)\s*(?:-|–|—|to|until)\s*"
    rf"(?:(?P<now>present|current|now|ongoing|today)|(?P<m2>{MONTH}|\d{{1,2}}/)?(?P<y2>(?:19|20)\d\d))",
    re.I,
)
REQUIRED_YEARS = re.compile(r"(\d{1,2})\s*(?:\+|(?:-|–|to)\s*\d{1,2})?\s*\+?\s*(?:years?|yrs?)", re.I)
MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"]

SECTION_HEADINGS = {
    "summary": ["summary", "professional summary", "career summary", "objective", "career objective", "profile", "about", "about me"],
    "experience": ["experience", "work experience", "professional experience", "work history", "employment", "employment history", "internship", "internships", "internship experience"],
    "education": ["education", "academic background", "academics", "academic details", "educational qualifications", "education and training", "qualifications"],
    "skills": ["skills", "technical skills", "key skills", "core skills", "skills and tools", "technologies", "core competencies", "expertise"],
    "projects": ["projects", "personal projects", "academic projects", "key projects", "selected projects"],
    "certifications": ["certifications", "certificates", "licenses and certifications", "courses", "courses and certifications"],
    "achievements": ["achievements", "awards", "honors", "honours", "awards and achievements", "accomplishments", "extracurricular activities", "activities"],
}
HEADING_LOOKUP = {heading: name for name, headings in SECTION_HEADINGS.items() for heading in headings}

ACTION_VERBS = {
    "achieved", "analyzed", "architected", "automated", "built", "collaborated", "configured", "contributed",
    "coordinated", "created", "debugged", "delivered", "deployed", "designed", "developed", "engineered",
    "established", "implemented", "improved", "increased", "integrated", "launched", "led", "maintained",
    "managed", "mentored", "migrated", "optimized", "organized", "reduced", "refactored", "resolved",
    "shipped", "streamlined", "tested", "trained", "wrote",
}
# A number that is not a year, so "300 students" and "35%" count but "2024" does not.
METRIC = re.compile(r"(?<![\w.])(?!(?:19|20)\d\d\b)[$₹€£]?\d[\d,.]*")

# Different spellings of one skill. Keys and values are in normalized form.
ALIASES = {
    "nodejs": "node js", "reactjs": "react", "react js": "react", "nextjs": "next js", "vuejs": "vue",
    "vue js": "vue", "angularjs": "angular", "expressjs": "express", "express js": "express",
    "postgres": "postgresql", "k8s": "kubernetes", "js": "javascript", "ts": "typescript", "py": "python",
    "drf": "django rest framework", "sklearn": "scikit learn", "powerbi": "power bi", "golang": "go",
    "amazon web services": "aws", "google cloud": "gcp", "ci cd pipelines": "ci cd", "cicd": "ci cd",
    "restful": "rest api", "restful api": "rest api", "restful apis": "rest api", "rest apis": "rest api",
    "html5": "html", "css3": "css", "tailwindcss": "tailwind", "tailwind css": "tailwind", "mongo": "mongodb",
}
# These are ordinary English words, so only count them next to other skills in a list.
AMBIGUOUS = {"r", "go", "fetch", "context api", "mock", "spa", "async", "other", "testing", "channels", "express"}


def normalize(text: str) -> str:
    text = text.lower().replace("c++", " cpp ").replace("c#", " csharp ").replace(".net", " dotnet ")
    return f" {re.sub(r'[^a-z0-9]+', ' ', text).strip()} "


def _canonical(skill: str) -> str:
    key = normalize(skill).strip()
    return ALIASES.get(key, key)


def _in_list(skill: str, text: str) -> bool:
    """Whether the skill is an item of a comma, slash, pipe or bullet separated list."""
    item = re.escape(skill)
    return bool(re.search(rf"(?:^|[,;|/•:(])\s*{item}\s*(?:[,;|/•).]|$)", text, re.I | re.M))


def find_skills(text: str, skills: Iterable[str]) -> list[str]:
    """The skills mentioned in the text, matched as whole words. Order follows `skills`."""
    haystack = normalize(text)
    spellings: dict[str, set[str]] = {}
    labels: dict[str, str] = {}
    for skill in skills:
        key = _canonical(skill)
        labels.setdefault(key, skill)
        spellings.setdefault(key, {key}).add(normalize(skill).strip())
    for alias, key in ALIASES.items():
        if key in spellings:
            spellings[key].add(alias)
    found = []
    for key, label in labels.items():
        if key in AMBIGUOUS:
            if _in_list(label, text):
                found.append(label)
        elif any(f" {spelling} " in haystack for spelling in spellings[key] if spelling):
            found.append(label)
    return found


def split_sections(text: str) -> dict[str, str]:
    """Body text by standard section name. Sections with no recognisable heading are absent."""
    sections: dict[str, list[str]] = {}
    current: Optional[str] = None
    for line in text.splitlines():
        heading = re.sub(r"[^a-z ]", "", line.lower().replace("&", "and")).strip()
        name = HEADING_LOOKUP.get(re.sub(r"\s+", " ", heading)) if len(line) < 50 else None
        if name:
            current = name
            sections.setdefault(name, [])
        elif current:
            sections[current].append(line)
    return {name: "\n".join(lines) for name, lines in sections.items()}


def is_resume(text: str) -> bool:
    lower = text.lower()
    hits = sum(1 for word in RESUME_INDICATORS if word in lower)
    return len(text.strip()) >= 100 and (hits >= 3 or (hits >= 2 and bool(EMAIL.search(text))))


def years_of_experience(experience: str, today: Optional[date] = None) -> float:
    """Total time covered by the date ranges, counting overlapping jobs once."""
    today = today or date.today()

    def month_index(year: str, month: Optional[str], default: int) -> int:
        value = default
        if month:
            digits = re.match(r"\d+", month)
            value = int(digits.group()) if digits else MONTHS.index(month[:3].lower()) + 1
        return int(year) * 12 + value

    spans = []
    for match in DATE_RANGE.finditer(experience):
        start = month_index(match["y1"], match["m1"], 1)
        end = today.year * 12 + today.month if match["now"] else month_index(match["y2"], match["m2"], 1)
        if end >= start:
            spans.append((start, end))
    months, covered_until = 0, 0
    for start, end in sorted(spans):
        months += max(0, end - max(start, covered_until))
        covered_until = max(covered_until, end)
    return round(months / 12, 1)


def required_years(job_description: str) -> int:
    """The smallest number of years asked for near the word 'experience' (0 if none)."""
    found = [
        int(m.group(1)) for m in REQUIRED_YEARS.finditer(job_description)
        if "experience" in job_description[max(0, m.start() - 60):m.end() + 60].lower()
    ]
    return min((years for years in found if years <= 20), default=0)


def text_similarity(resume: str, job: str) -> float:
    try:
        vectors = TfidfVectorizer(ngram_range=(1, 2), stop_words="english").fit_transform([resume, job])
    except ValueError:  # nothing but stop words
        return 0.0
    return float(cosine_similarity(vectors)[0][1])


def ats_report(resume: ExtractedResume, sections: dict[str, str], keyword_coverage: Optional[float]) -> tuple[int, list[dict]]:
    text = resume.text
    lines = [line for line in text.splitlines() if line.strip()]
    words = len(text.split())
    bullets = sum(1 for line in lines if BULLET.match(line))
    verbs = {word for word in re.findall(r"[a-z]+", text.lower()) if word in ACTION_VERBS}
    metrics = sum(1 for line in lines if BULLET.match(line) and METRIC.search(line))
    garbled = text.count("(cid:") + text.count("\ufffd") + sum(1 for c in text if "\ue000" <= c <= "\uf8ff")
    checks: list[dict] = []

    def check(id_: str, label: str, passed: bool, weight: int, ok: str, fix: str) -> None:
        checks.append({"id": id_, "label": label, "passed": bool(passed), "weight": weight, "detail": ok if passed else fix})

    check("readable", "Text is machine readable", garbled <= 5, 15, "An ATS can read the text in your resume.",
          "Some characters come out as garbage. Re-export the file with a standard font such as Arial or Calibri.")
    check("email", "Email address", EMAIL.search(text), 8, "Email address found.",
          "No email address found. Put it in the body, not in the page header or an image.")
    check("phone", "Phone number", PHONE.search(text), 6, "Phone number found.",
          "No phone number found. Add one with its country code.")
    check("links", "LinkedIn, GitHub or portfolio", PROFILE_LINK.search(text), 4, "Profile link found.",
          "Add a LinkedIn, GitHub or portfolio link so recruiters can see your work.")
    check("education", "Education section", "education" in sections, 9, "Education heading recognised.",
          "Add a section with the exact heading “Education”.")
    check("experience", "Experience or Projects section", "experience" in sections or "projects" in sections, 12,
          "Experience or Projects heading recognised.",
          "Add an “Experience” section. If you are a fresher, a “Projects” section does the same job.")
    check("skills", "Skills section", "skills" in sections, 10, "Skills heading recognised.",
          "Add a section with the exact heading “Skills” that lists your tools and technologies.")
    check("bullets", "Bullet points", bullets >= 3, 5, "You use bullet points.",
          "Describe your work in short bullet points instead of paragraphs.")
    check("verbs", "Action verbs", len(verbs) >= 4, 6, "Your points use strong action verbs.",
          "Start points with verbs such as built, designed, automated or improved.")
    check("metrics", "Measurable results", metrics >= 2, 7, "You back up your work with numbers.",
          "Add numbers where you honestly can: users, percent faster, hours saved, team size.")
    too_long = words > 1100 or (resume.pages or 0) > 2
    check("length", "Length", words >= 150 and not too_long, 5, f"{words} words is a good length.",
          "Too long. Keep it to one page as a fresher, two at most." if too_long
          else f"Only {words} words. Add detail about projects, coursework or internships.")
    check("layout", "Simple layout", not resume.has_tables and not resume.has_images, 5,
          "No tables or images that could confuse an ATS." if resume.kind in ("pdf", "docx") else "Plain text has no layout problems.",
          "Tables or images found. Many ATS skip or scramble them, so use plain text sections.")
    if keyword_coverage is not None:
        check("keywords", "Keywords from the job post", keyword_coverage >= 0.6, 8,
              f"You mention {keyword_coverage:.0%} of the skills in the job post.",
              f"You mention {keyword_coverage:.0%} of the skills in the job post. Add the ones you really have.")
    total = sum(c["weight"] for c in checks)
    return round(100 * sum(c["weight"] for c in checks if c["passed"]) / total), checks


def fit_verdict(coverage: float, missing: list[str], needed_years: int, years: float, has_job_skills: bool) -> dict:
    if not has_job_skills:
        return {
            "level": "unclear", "title": "Not enough detail in the job post",
            "summary": "The job description mentions no skills we recognise, so the score uses the typical skills "
                       "for the role you picked. Paste the full job post for a reliable answer.",
        }
    gap = needed_years - years
    if coverage >= 0.7 and gap <= 1:
        level, title = "strong", "Strong candidate"
        summary = "You cover most of the skills this job asks for. Apply, and lead with the matching ones."
    elif coverage >= 0.4 and gap <= 2:
        level, title = "possible", "Possible candidate"
        summary = "You have a good part of what this job needs. Close one or two gaps to stand out."
    else:
        level, title = "weak", "Not a match yet"
        summary = "This job needs more than your resume shows today. Use the missing skills as a learning plan."
    if missing:
        summary += f" Biggest gaps: {', '.join(missing[:3])}."
    if gap > 0:
        summary += f" The post asks for {needed_years}+ years of experience and your resume shows about {years:g}."
    return {"level": level, "title": title, "summary": summary}


def _suggestions(missing: list[str], checks: list[dict], similarity: float) -> list[dict]:
    result = []
    if missing:
        result.append({
            "title": "Close your skill gaps",
            "description": f"The job asks for {', '.join(missing[:6])}. If you know them, name them in your skills and "
                           "projects. If not, one small project per skill is the fastest honest way to add them.",
        })
    failed = sorted((c for c in checks if not c["passed"] and c["id"] != "keywords"), key=lambda c: -c["weight"])
    result += [{"title": f"Fix: {c['label']}", "description": c["detail"]} for c in failed]
    if similarity < 0.1:
        result.append({
            "title": "Use the words of the job post",
            "description": "Your resume and the job post share little vocabulary. Rewrite your summary and top bullet "
                           "points for this job, using its own terms where they are true for you.",
        })
    return result or [{
        "title": "Ready to send",
        "description": "Your resume passes every check and matches the job. Tailor the summary to the company and apply.",
    }]


@dataclass
class Analysis:
    score: float
    matching_percentage: int
    completeness: int
    experience_match: int
    matching_skills: list[str]
    missing_skills: list[str]
    ats_score: int
    ats_checks: list[dict]
    verdict: dict
    suggestions: list[dict]


def analyze(resume: ExtractedResume, job_description: str, role_skills: list[str], all_skills: list[str],
            extra_skills_text: str = "") -> Analysis:
    """`all_skills` is every skill we know, so a job can ask for skills outside the chosen role."""
    known = list(dict.fromkeys([*role_skills, *all_skills]))
    sections = split_sections(resume.text)
    job_skills = find_skills(job_description, known)
    has_job_skills = bool(job_skills)
    wanted = job_skills or role_skills[:10]
    have = find_skills(f"{resume.text}\n{extra_skills_text}", wanted)
    missing = [skill for skill in wanted if skill not in have]
    coverage = len(have) / len(wanted) if wanted else 0.0

    # Keywords must be in the resume itself: an ATS never sees the extra details typed into our form.
    in_resume = len(find_skills(resume.text, wanted)) / len(wanted) if has_job_skills else None
    ats_score, checks = ats_report(resume, sections, in_resume)

    needed_years = required_years(job_description)
    years = years_of_experience(sections.get("experience", ""))
    years_score = min(years / needed_years, 1.0) if needed_years else 1.0
    similarity = text_similarity(resume.text, job_description)
    shows_work = 1.0 if sections.get("experience") else 0.7 if sections.get("projects") else 0.0
    experience_match = 0.4 * coverage + 0.3 * years_score + 0.3 * shows_work
    # Contact details plus the sections a recruiter expects. Projects can stand in for experience.
    expected = [
        EMAIL.search(resume.text), PHONE.search(resume.text), "summary" in sections, "education" in sections,
        "skills" in sections, "experience" in sections or "projects" in sections,
        "certifications" in sections or "achievements" in sections,
    ]
    completeness = sum(1 for item in expected if item) / len(expected)
    # Two real documents rarely pass 0.4 cosine similarity, so treat that as full marks.
    score = 0.5 * coverage + 0.2 * ats_score / 100 + 0.2 * experience_match + 0.1 * min(similarity / 0.4, 1)

    return Analysis(
        score=round(score * 10, 1),
        matching_percentage=round(coverage * 100),
        completeness=round(completeness * 100),
        experience_match=round(experience_match * 100),
        matching_skills=have,
        missing_skills=missing,
        ats_score=ats_score,
        ats_checks=checks,
        verdict=fit_verdict(coverage, missing, needed_years, years, has_job_skills),
        suggestions=_suggestions(missing, checks, similarity),
    )
