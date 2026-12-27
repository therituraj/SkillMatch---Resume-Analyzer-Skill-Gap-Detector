"""Renders ResumeData to LaTeX and compiles it to PDF.

Users fill in a form, never raw LaTeX: every value is escaped here, so nobody can run TeX commands
on the server. Templates only use packages from texlive-latex-recommended to keep the image small.
"""
import os
import subprocess
import tempfile
import unicodedata
from urllib.parse import quote

from src.schema.resume_schema import ResumeData

ESCAPES = {
    "\\": r"\textbackslash{}", "{": r"\{", "}": r"\}", "$": r"\$", "&": r"\&", "#": r"\#", "%": r"\%",
    "_": r"\_", "~": r"\textasciitilde{}", "^": r"\textasciicircum{}", "<": r"\textless{}", ">": r"\textgreater{}",
    "|": r"\textbar{}", '"': r"\textquotedbl{}", "`": r"\textasciigrave{}",
    "–": "--", "—": "---", "‘": "`", "’": "'", "“": "``", "”": "''", "…": r"\ldots{}", "•": r"\textbullet{}",
    "₹": "Rs. ", "€": r"\texteuro{}", "™": r"\texttrademark{}", "→": r"$\rightarrow$", "≥": r"$\geq$", "≤": r"$\leq$",
    "×": r"$\times$", "°": r"\textdegree{}", "±": r"$\pm$", "\u00a0": " ", "\u2011": "-", "\u200b": "", "\ufeff": "",
    "\u00ad": "",
}
# Letters that T1 fonts can print directly. Everything else must be in ESCAPES.
T1_LETTERS = set(
    "¡¿§£©®ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖØÙÚÛÜÝÞßàáâãäåæçèéêëìíîïðñòóôõöøùúûüýþÿ"
    "ĂăĄąĆćČčĎďĐđĘęĚěĞğİıŁłŃńŇňŐőŒœŔŕŘřŚśŞşŠšŢţŤťŮůŰűŸŹźŻżŽž"
)


class ResumeRenderError(ValueError):
    """Shown to the user as is."""


def escape(value: str) -> str:
    out, unsupported = [], []
    for char in unicodedata.normalize("NFC", value):
        if char in ESCAPES:
            out.append(ESCAPES[char])
        elif char.isspace():
            out.append(" ")
        elif " " <= char <= "~" or char in T1_LETTERS:
            out.append(char)
        else:
            unsupported.append(char)
    if unsupported:
        shown = " ".join(dict.fromkeys(c if c.isprintable() else f"U+{ord(c):04X}" for c in unsupported))
        raise ResumeRenderError(f"These characters cannot be printed in the PDF, please remove them: {shown}")
    return "".join(out).strip()


def _href(url: str, label: str) -> str:
    url = url.strip()
    if not url:
        return escape(label)
    if not url.lower().startswith(("http://", "https://", "mailto:")):
        url = f"https://{url}"
    safe = quote(url, safe=":/?#[]@!$&'()*+,;=%-._").replace("~", "%7E")
    for char in "%#&_$":
        safe = safe.replace(char, f"\\{char}")
    return rf"\href{{{safe}}}{{{escape(label)}}}"


PREAMBLE = r"""\documentclass[%(size)s,a4paper]{article}
\usepackage[T1]{fontenc}
\usepackage[utf8]{inputenc}
\usepackage{textcomp}
\usepackage{lmodern}
\usepackage[margin=%(margin)s]{geometry}
\usepackage{xcolor}
\usepackage[hidelinks]{hyperref}
%% Keep the PDF text selectable and readable for applicant tracking systems.
\input{glyphtounicode}
\pdfgentounicode=1
\definecolor{accent}{HTML}{%(accent)s}
\pagestyle{empty}
\setlength{\parindent}{0pt}
\setlength{\parskip}{0pt}
\raggedbottom
\emergencystretch=2em
%(font)s
\newcommand{\resumesection}[1]{\par\vspace{%(gap)s}{\large\bfseries\color{accent}%(heading)s{#1}}\par\vspace{4pt}{\color{accent}\hrule height 0.6pt}\vspace{4pt}}
\newenvironment{points}{\begin{list}{\textbullet}{\setlength{\leftmargin}{1.2em}\setlength{\labelwidth}{0.8em}\setlength{\labelsep}{0.4em}\setlength{\topsep}{1pt}\setlength{\itemsep}{%(itemsep)s}\setlength{\parsep}{0pt}\setlength{\partopsep}{0pt}}}{\end{list}}
\begin{document}
"""

STYLES = {
    "classic": dict(size="11pt", margin="0.75in", accent="000000", font="", gap="9pt", heading=r"\MakeUppercase", itemsep="1pt"),
    "modern": dict(size="11pt", margin="0.7in", accent="0D7377", font=r"\renewcommand{\familydefault}{\sfdefault}", gap="10pt", heading="", itemsep="2pt"),
    "compact": dict(size="10pt", margin="0.5in", accent="1F2937", font="", gap="5pt", heading="", itemsep="0pt"),
}


def _points(items: list[str]) -> list[str]:
    # `\item{}` so that a point starting with "[" is not read as an optional argument.
    rows = [rf"\item{{}} {escape(item)}" for item in items if item.strip()]
    return [r"\begin{points}", *rows, r"\end{points}"] if rows else []


def _row(left: str, right: str) -> str:
    return rf"{left}\hfill\mbox{{{right}}}\par" if right else rf"{left}\par"


def _dates(start: str, end: str) -> str:
    return " -- ".join(escape(part) for part in (start, end) if part.strip())


def _joined(*parts: str) -> str:
    return ", ".join(escape(part) for part in parts if part.strip())


def render(data: ResumeData, template: str) -> str:
    body: list[str] = []
    contact = [escape(part) for part in (data.phone, data.location) if part.strip()]
    if data.email.strip():
        contact.insert(0, _href(f"mailto:{data.email.strip()}", data.email))
    contact += [_href(link.url, link.label or link.url) for link in data.links if (link.url or link.label).strip()]
    align = "flushleft" if template == "modern" else "center"
    body.append(rf"\begin{{{align}}}")
    body.append(rf"{{\LARGE\bfseries\color{{accent}} {escape(data.full_name) or 'Your Name'}}}\par")
    if data.headline.strip():
        body.append(rf"\vspace{{3pt}}{{\large {escape(data.headline)}}}\par")
    if contact:
        separator = r" \enspace\textbar{}\enspace "
        body.append(rf"\vspace{{4pt}}{{\small {separator.join(contact)}}}\par")
    body.append(rf"\end{{{align}}}")

    def section(title: str, content: list[str]) -> None:
        if content:
            body.append(rf"\resumesection{{{title}}}")
            body.extend(content)

    section("Summary", [rf"{escape(data.summary)}\par"] if data.summary.strip() else [])
    section("Skills", [
        (rf"\textbf{{{escape(g.category)}:}} " if g.category.strip() else "") + rf"{escape(g.items)}\par"
        for g in data.skills if g.items.strip()
    ])

    experience: list[str] = []
    for job in data.experience:
        if (job.title + job.company).strip():
            experience.append(_row(rf"\textbf{{{escape(job.title or job.company)}}}", _dates(job.start, job.end)))
            place = _joined(job.company if job.title.strip() else "", job.location)
            if place:
                experience.append(rf"\textit{{{place}}}\par")
            experience += [*_points(job.bullets), r"\vspace{4pt}"]
    section("Experience", experience)

    projects: list[str] = []
    for project in data.projects:
        if project.name.strip():
            link = project.link.strip().split("://")[-1].rstrip("/")
            projects.append(_row(rf"\textbf{{{escape(project.name)}}}", _href(project.link, link) if link else ""))
            if project.tech.strip():
                projects.append(rf"\textit{{{escape(project.tech)}}}\par")
            projects += [*_points(project.bullets), r"\vspace{4pt}"]
    section("Projects", projects)

    education: list[str] = []
    for item in data.education:
        if (item.degree + item.institution).strip():
            education.append(_row(rf"\textbf{{{escape(item.degree or item.institution)}}}", _dates(item.start, item.end)))
            place = _joined(item.institution if item.degree.strip() else "", item.location, item.grade)
            if place:
                education.append(rf"{place}\par")
            education.append(r"\vspace{3pt}")
    section("Education", education)
    section("Certifications", _points(data.certifications))
    section("Achievements", _points(data.achievements))

    return PREAMBLE % STYLES[template] + "\n".join(body) + "\n\\end{document}\n"


def compile_pdf(tex: str) -> bytes:
    with tempfile.TemporaryDirectory(prefix="resume-") as folder:
        with open(os.path.join(folder, "resume.tex"), "w", encoding="utf-8") as f:
            f.write(tex)
        try:
            result = subprocess.run(
                ["pdflatex", "-no-shell-escape", "-interaction=nonstopmode", "-halt-on-error", "resume.tex"],
                cwd=folder, capture_output=True, timeout=30, stdin=subprocess.DEVNULL,
                # Second line of defence behind escape(): TeX may only open files in its own folder.
                env={**os.environ, "openin_any": "p", "openout_any": "p"},
            )
        except FileNotFoundError as error:
            raise RuntimeError("pdflatex is not installed on the server (see README).") from error
        except subprocess.TimeoutExpired as error:
            raise ResumeRenderError("The PDF took too long to build. Try shortening the resume.") from error
        path = os.path.join(folder, "resume.pdf")
        if result.returncode != 0 or not os.path.exists(path):
            log = result.stdout.decode("utf-8", "replace")
            reason = next((line for line in log.splitlines() if line.startswith("!")), "unknown LaTeX error")
            raise RuntimeError(f"LaTeX failed: {reason}")
        with open(path, "rb") as f:
            return f.read()
