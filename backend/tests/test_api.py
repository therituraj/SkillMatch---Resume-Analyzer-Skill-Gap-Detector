import io
import os

import pytest

from src.models.user_db import UserDB
from src.queue import tasks
from src.services import ai
from src.utils import config
from tests.conftest import JOB, RESUME


def submit(client, headers=None, **changes):
    form = {"resume_text": RESUME, "job_description": JOB, "role": "react_frontend", **changes}
    files = form.pop("files", None)
    return client.post("/api/analyze-resume", data=form, files=files, headers=headers)


def test_every_admin_route_refuses_guests_and_users(client, account):
    user = account("user@example.com")
    paths = client.app.openapi()["paths"]
    checked = 0
    for path, methods in paths.items():
        if path.startswith("/api/admin"):
            for method in methods:
                url = path.replace("{user_id}", "x").replace("{role_id}", "x")
                assert client.request(method, url).status_code == 401, (method, path)
                assert client.request(method, url, headers=user, json={}).status_code == 403, (method, path)
                checked += 1
    assert checked >= 10


def test_old_open_user_routes_are_gone(client):
    assert client.get("/api/auth/users").status_code == 404
    assert client.delete("/api/auth/users/x").status_code == 404


def test_signup_rules(client, account):
    account("a@example.com")
    body = {"email": "A@Example.com", "password": "password123", "full_name": "Other"}
    assert client.post("/api/auth/signup", json=body).status_code == 400
    assert client.post("/api/auth/signup", json={**body, "email": "b@example.com", "password": "short"}).status_code == 422
    # is_superuser in the body must be ignored
    made = client.post("/api/auth/signup", json={**body, "email": "c@example.com", "is_superuser": True})
    assert made.json()["user"]["is_superuser"] is False


def test_pasted_text_analysis_is_saved_and_private(client, account):
    owner, other = account("a@example.com"), account("b@example.com")
    response = submit(client, owner)
    assert response.status_code == 202
    url = f"/api/v1/resume-analysis/report/{response.json()['job_id']}"
    report = client.get(url, headers=owner).json()
    assert report["status"] == "done" and report["result"]["verdict"] and report["result"]["atsScore"] > 50
    assert client.get(url, headers=other).status_code == 404
    assert client.get(url).status_code == 404
    assert client.delete(url, headers=other).status_code == 404
    assert client.get("/api/v1/resume-analysis", headers=owner).json()["total"] == 1
    assert client.delete(url, headers=owner).status_code == 204


def test_upload_name_cannot_escape_and_file_is_removed(client, account):
    files = {"resume_file": ("../../evil.txt", io.BytesIO(RESUME.encode()), "text/plain")}
    job = submit(client, account("a@example.com"), files=files).json()["job_id"]
    assert os.listdir(config.TEMP_DIR) == []
    assert not os.path.exists(os.path.join(config.TEMP_DIR, "../../evil.txt"))
    assert client.get(f"/api/v1/resume-analysis/report/{job}/status", headers=account("a@example.com")).json()["status"] == "done"


def test_upload_limits(client, account):
    user = account("a@example.com")
    assert submit(client, user, files={"resume_file": ("r.doc", b"x", "application/msword")}).status_code == 400
    big = b"x" * (config.MAX_UPLOAD_BYTES + 1)
    assert submit(client, user, files={"resume_file": ("r.txt", big, "text/plain")}).status_code == 413


def test_non_resume_reports_an_error(client, account):
    user = account("a@example.com")
    job = submit(client, user, resume_text="hello " * 50).json()["job_id"]
    body = client.get(f"/api/v1/resume-analysis/report/{job}/status", headers=user).json()
    assert body["status"] == "error" and "look like a resume" in body["message"]


def test_guest_limit_is_enforced_by_the_server(client):
    first = submit(client)
    assert first.status_code == 202
    assert client.get(f"/api/v1/resume-analysis/report/{first.json()['job_id']}").json()["status"] == "done"
    assert submit(client).status_code == 202
    assert submit(client).status_code == 429
    assert client.get("/api/guest-limit").json()["remaining"] == 0


def test_queue_down_gives_503(client, account, monkeypatch):
    def down(*_):
        raise ConnectionError("no broker")
    monkeypatch.setattr(tasks.analyze_resume, "delay", down)
    assert submit(client, account("a@example.com")).status_code == 503


def test_disabled_user_is_locked_out(client, account, db):
    user, admin = account("a@example.com"), account("admin@example.com", admin=True)
    user_id = client.get("/api/auth/me", headers=user).json()["id"]
    assert client.patch(f"/api/admin/users/{user_id}", json={"is_active": False}, headers=admin).status_code == 200
    assert client.get("/api/auth/me", headers=user).status_code == 401


def test_admin_cannot_change_self(client, account):
    admin = account("admin@example.com", admin=True)
    me = client.get("/api/auth/me", headers=admin).json()["id"]
    assert client.patch(f"/api/admin/users/{me}", json={"is_superuser": False}, headers=admin).status_code == 400
    assert client.delete(f"/api/admin/users/{me}", headers=admin).status_code == 400


def test_ai_key_order_and_permission(client, account, db, monkeypatch):
    """No key -> refused; allowed by the admin -> shared key with a daily limit; own key -> always wins."""
    monkeypatch.setattr(ai, "check_key", lambda key: None)
    used = []

    class FakeGroq:
        def __init__(self, api_key, **_):
            used.append(api_key)

        def with_structured_output(self, *_, **__):
            return self

        def invoke(self, _):
            return ai.Review(overview="ok", edits=[
                ai.Edit(id="3", suggested="Better summary.", reason="Clearer"),
                ai.Edit(id="8", suggested="Engineered a marketplace", reason="Verb"),
                ai.Edit(id="999", suggested="Unknown field", reason="dropped"),
            ])
    monkeypatch.setattr(ai, "ChatGroq", FakeGroq)

    user, admin = account("a@example.com"), account("admin@example.com", admin=True)
    saved = client.put("/api/admin/settings", json={"groq_api_key": "gsk_shared_key_1234"}, headers=admin)
    assert saved.json()["groq_api_key"] == "••••1234"
    url = f"/api/v1/resume-analysis/report/{submit(client, user).json()['job_id']}/ai-review"

    assert client.post(url, headers=user).status_code == 403
    user_id = client.get("/api/auth/me", headers=user).json()["id"]
    client.patch(f"/api/admin/users/{user_id}", json={"can_use_shared_key": True}, headers=admin)
    review = client.post(url, headers=user)
    assert [e["id"] for e in review.json()["edits"]] == ["3", "8"]
    assert review.json()["edits"][1]["suggested"] == "• Engineered a marketplace"
    assert review.json()["edits"][0]["original"].startswith("Computer science graduate")
    assert client.post(url, headers=user).status_code == 200
    assert client.post(url, headers=user).status_code == 429

    own = client.put("/api/auth/me/ai", json={"api_key": "gsk_own_key_9876"}, headers=user).json()
    assert own["source"] == "own" and own["own_key"] == "••••9876"
    assert client.post(url, headers=user).status_code == 200
    assert used == ["gsk_shared_key_1234"] * 2 + ["gsk_own_key_9876"]
    db.expire_all()
    assert "gsk_own" not in db.get(UserDB, user_id).groq_api_key_encrypted


@pytest.mark.parametrize("template", ["classic", "modern", "compact"])
def test_builder_pdf_and_privacy(client, account, template):
    owner, other = account("a@example.com"), account("b@example.com")
    data = {"full_name": "Asha Verma", "email": "a@example.com", "summary": r"\input{/etc/passwd} 100% & $5 _x_"}
    made = client.post("/api/v1/resumes", json={"title": "My CV", "template": template, "data": data}, headers=owner)
    url = f"/api/v1/resumes/{made.json()['id']}"
    pdf = client.get(f"{url}/pdf", headers=owner)
    assert pdf.status_code == 200 and pdf.content.startswith(b"%PDF")
    for suffix in ("", "/pdf", "/tex"):
        assert client.get(url + suffix, headers=other).status_code == 404
    assert client.put(url, json={"title": "x"}, headers=other).status_code == 404


def test_builder_resume_can_be_analyzed(client, account):
    user = account("a@example.com")
    data = {
        "full_name": "Asha Verma", "email": "a@example.com", "phone": "+91 98765 43210",
        "summary": "Computer science graduate who builds web applications for students.",
        "skills": [{"category": "Frontend", "items": "React, TypeScript, CSS"}],
        "projects": [{"name": "Marketplace", "bullets": ["Built a React site for 300 users"]}],
        "education": [{"degree": "B.Tech", "institution": "Pune University", "start": "2021", "end": "2025"}],
    }
    resume = client.post("/api/v1/resumes", json={"title": "CV", "data": data}, headers=user).json()
    job = client.post(f"/api/v1/resumes/{resume['id']}/analyze", json={"job_description": JOB, "role": "react_frontend"}, headers=user)
    report = client.get(f"/api/v1/resume-analysis/report/{job.json()['job_id']}", headers=user).json()
    assert report["status"] == "done", report
    passed = {c["id"] for c in report["result"]["atsChecks"] if c["passed"]}
    assert {"readable", "email", "phone", "education", "skills", "experience", "layout"} <= passed
