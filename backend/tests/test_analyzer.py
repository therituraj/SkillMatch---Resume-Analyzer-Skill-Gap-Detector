from datetime import date

import docx
import pytest

from src.services import analyzer
from src.services.extract import ExtractedResume, ResumeError, extract_file, tidy_lines
from src.utils.config import ROLE_SKILLS
from tests.conftest import JOB, RESUME

ALL = [s for role in ROLE_SKILLS.values() for group in role.values() for s in group] + ["go", "c++"]


def test_skills_match_whole_words_only():
    assert "java" not in analyzer.find_skills("javascript developer", ALL)
    assert "r" not in analyzer.find_skills("Our developer works on research", ALL)
    assert "r" in analyzer.find_skills("Python, R, SQL", ALL)
    assert "go" not in analyzer.find_skills("You will go far", ALL)


def test_skill_spellings():
    found = analyzer.find_skills("ReactJS, Node.js, Postgres, K8s, C++ and RESTful APIs", ALL)
    assert {"react", "node js", "postgresql", "kubernetes", "c++"} <= set(found)
    assert {"rest api", "restful"} & set(found)


@pytest.mark.parametrize("phone", ["+91 98765 43210", "9876543210", "(415) 555-0132", "415-555-0132"])
def test_phone_formats(phone):
    assert analyzer.PHONE.search(f"Call {phone} now")


def test_years_merge_overlaps():
    text = "Jan 2020 - Jan 2022\nJune 2021 - Jan 2023\n"
    assert analyzer.years_of_experience(text) == 3.0
    assert analyzer.years_of_experience("Jan 2024 - Present", today=date(2025, 1, 15)) == 1.0


def test_required_years():
    assert analyzer.required_years("3+ years of experience in React") == 3
    assert analyzer.required_years("0-1 years of experience") == 0
    assert analyzer.required_years("Our company is 25 years old") == 0


def test_fresher_with_projects_is_scored_fairly():
    result = analyzer.analyze(ExtractedResume(RESUME), JOB, [], ALL)
    assert {"react", "javascript", "typescript", "css"} <= set(result.matching_skills)
    assert {"redux", "jest"} <= set(result.missing_skills)
    assert result.verdict["level"] in ("strong", "possible")
    assert next(c for c in result.ats_checks if c["id"] == "experience")["passed"]
    assert 0 <= result.score <= 10


def test_unrelated_senior_job_is_not_a_match():
    job = "Need 8+ years of experience with Kubernetes, AWS, Docker, Jenkins, Redis and PostgreSQL."
    assert analyzer.analyze(ExtractedResume(RESUME), job, [], ALL).verdict["level"] == "weak"


def test_job_without_known_skills_says_so():
    assert analyzer.analyze(ExtractedResume(RESUME), "Friendly baker wanted", ["react"], ALL).verdict["level"] == "unclear"


def test_docx_tables_are_read_and_flagged(tmp_path):
    document = docx.Document()
    document.add_paragraph("Skills")
    document.add_table(1, 2).rows[0].cells[0].text = "Python"
    document.save(tmp_path / "r.docx")
    result = extract_file(str(tmp_path / "r.docx"))
    assert "Python" in result.text and result.has_tables


def test_unsupported_type_is_refused(tmp_path):
    with pytest.raises(ResumeError):
        extract_file(str(tmp_path / "resume.doc"))


def test_wrapped_bullets_are_rejoined():
    text = "• Built a very long bullet point that runs past the end of the\nline and continues here\n• Second"
    assert tidy_lines(text).split("\n") == [
        "• Built a very long bullet point that runs past the end of the line and continues here", "• Second"]


def test_metrics_count_numbers_but_not_years():
    def passed(*points):
        text = "\n".join(f"• {p}" for p in points)
        checks = analyzer.ats_report(ExtractedResume(text), {}, None)[1]
        return next(c for c in checks if c["id"] == "metrics")["passed"]
    assert passed("Built an app used by 300 students", "Led 3 product teams")
    assert not passed("Joined in 2023", "Graduated in 2025")
