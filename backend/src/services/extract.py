"""Turns an uploaded resume into text, plus facts about the file that matter to an ATS."""
import os
import re
from dataclasses import dataclass

import docx
from pypdf import PdfReader

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt"}
BULLET = re.compile(r"^\s*[•●▪■◦‣∙·*\-–—]\s*(?=\S)")


class ResumeError(ValueError):
    """A problem with the user's file, shown to them as is."""


@dataclass
class ExtractedResume:
    text: str
    kind: str = "text"  # pdf, docx, txt or text (pasted)
    pages: int | None = None
    has_tables: bool = False
    has_images: bool = False


def extract_file(path: str) -> ExtractedResume:
    extension = os.path.splitext(path)[1].lower()
    if extension == ".pdf":
        reader = PdfReader(path)
        if reader.is_encrypted and not reader.decrypt(""):
            raise ResumeError("This PDF is password protected. Upload an unlocked copy.")
        text = "\n".join(page.extract_text() or "" for page in reader.pages)
        return ExtractedResume(text, "pdf", len(reader.pages), has_images=_pdf_has_images(reader))
    if extension == ".docx":
        document = docx.Document(path)
        lines = [p.text for p in document.paragraphs]
        for table in document.tables:
            for row in table.rows:
                # Merged cells are repeated by python-docx.
                lines.append(" | ".join(dict.fromkeys(c.text.strip() for c in row.cells if c.text.strip())))
        return ExtractedResume(
            "\n".join(lines), "docx", has_tables=bool(document.tables), has_images=bool(document.inline_shapes)
        )
    if extension == ".txt":
        with open(path, "rb") as f:
            raw = f.read()
        try:
            text = raw.decode("utf-8-sig")
        except UnicodeDecodeError:
            text = raw.decode("cp1252", errors="replace")
        return ExtractedResume(text, "txt")
    raise ResumeError("Unsupported file type. Upload a PDF, DOCX or TXT file.")


def _pdf_has_images(reader: PdfReader) -> bool:
    for page in reader.pages:
        try:
            objects = page.get("/Resources", {}).get("/XObject", {})
            if any(objects[name].get("/Subtype") == "/Image" for name in objects):
                return True
        except Exception:  # malformed resources: not worth failing an analysis over
            continue
    return False


def tidy_lines(text: str) -> str:
    """Drop blank lines and rejoin sentences that the page layout wrapped.

    AI edits are anchored to lines, so one bullet should be one line.
    """
    # Postgres text columns reject NUL, which broken PDFs do produce.
    text = text.replace("\x00", "")
    lines: list[str] = []
    for raw in text.splitlines():
        line = re.sub(r"\s+", " ", raw).strip()
        if not line:
            continue
        previous = lines[-1] if lines else ""
        continues = (
            len(previous) > 50
            and not BULLET.match(line)
            and not previous.endswith((".", ":", "|"))
            and (line[0].islower() or previous.endswith((",", "-", " and", " with", " of", " to")))
        )
        if continues:
            lines[-1] = previous[:-1] + line if re.search(r"[a-z]-$", previous) else f"{previous} {line}"
        else:
            lines.append(line)
    return "\n".join(lines)
