import shutil

import pytest

from src.schema.resume_schema import ResumeData
from src.services import latex

NASTY = r"\ { } $ & # % _ ~ ^ < > | \" ` ' [X%] – — “q” … • ₹ € é ł Ž"
ALL_LETTERS = "".join(sorted(latex.T1_LETTERS)) + "".join(latex.ESCAPES)


def test_commands_are_escaped():
    tex = latex.render(ResumeData(full_name=r"\write18{ls}", summary=r"\input{x}"), "classic")
    assert r"\write18" not in tex and r"\input{x}" not in tex


def test_unprintable_characters_are_named():
    with pytest.raises(latex.ResumeRenderError, match="नि|न"):
        latex.escape("नमस्ते")


@pytest.mark.skipif(not shutil.which("pdflatex"), reason="pdflatex not installed")
@pytest.mark.parametrize("template", latex.STYLES)
def test_any_supported_text_compiles_everywhere(template):
    text = NASTY + ALL_LETTERS
    data = ResumeData.model_validate({
        "full_name": text, "headline": text, "email": "a_b%c@example.com", "phone": text, "location": text,
        "links": [{"label": text, "url": "example.com/~me?a=1&b=2#x_y%20z{}\\"}], "summary": text,
        "skills": [{"category": text, "items": text}],
        "experience": [{"title": text, "company": text, "start": "2020", "end": "Now", "bullets": ["[X%] first", text]}],
        "projects": [{"name": text, "tech": text, "link": "https://x.dev/a_b#c", "bullets": [text]}],
        "education": [{"degree": text, "institution": text, "grade": text}],
        "certifications": [text], "achievements": [text],
    })
    assert latex.compile_pdf(latex.render(data, template)).startswith(b"%PDF")
    assert latex.compile_pdf(latex.render(ResumeData(), template)).startswith(b"%PDF")
