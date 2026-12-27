import os
import tempfile

_folder = tempfile.mkdtemp(prefix="skillmatch-tests-")
os.environ.update(
    SECRET_KEY="test-secret-key-that-is-long-enough-123456",
    DATABASE_URL=f"sqlite:///{_folder}/test.db",
    TEMP_DIR=f"{_folder}/uploads",
    GROQ_API_KEY="",
    GUEST_DAILY_LIMIT="2",
    SHARED_KEY_DAILY_LIMIT="2",
)

import pytest
from fastapi.testclient import TestClient

import main
from src.models.admin import JobRoleDB
from src.models.user_db import UserDB
from src.queue import tasks
from src.utils.config import ROLE_SKILLS
from src.utils.get_db import Base, SessionLocal, engine

RESUME = """Asha Verma
asha.verma@example.com | +91 98765 43210 | github.com/asha
Summary
Computer science graduate who builds web applications.
Skills
React, JavaScript, TypeScript, HTML, CSS, Git, Python
Projects
Campus Marketplace
• Built a React and TypeScript marketplace used by 300 users on campus
• Designed reusable components and reduced page load time by 40%
• Implemented search and deployed the site with GitHub Actions
Education
B.Tech in Computer Science, Pune University, 2021 - 2025
Certifications
• Meta Front-End Developer
"""
JOB = "We need a React developer who knows JavaScript, TypeScript, Redux, Jest and CSS. 0-1 years of experience."


@pytest.fixture
def db():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    with SessionLocal() as session:
        for name, groups in ROLE_SKILLS.items():
            session.add(JobRoleDB(name=name, display_name=name, skills=[s for g in groups.values() for s in g]))
        session.commit()
        yield session


@pytest.fixture
def client(db, monkeypatch):
    """The API with the Celery task run inline instead of through RabbitMQ."""
    monkeypatch.setattr(tasks, "publish_progress", lambda *a: None)
    monkeypatch.setattr(tasks.analyze_resume, "delay", lambda *a: tasks.analyze_resume(*a))
    return TestClient(main.app)  # not used as a context manager, so the RabbitMQ listener stays off


@pytest.fixture
def account(client, db):
    def create(email: str, admin: bool = False) -> dict:
        client.post("/api/auth/signup", json={"email": email, "password": "password123", "full_name": "Test User"})
        if admin:
            db.query(UserDB).filter(UserDB.email == email).update({"is_superuser": True})
            db.commit()
        token = client.post("/api/auth/signin", json={"email": email, "password": "password123"}).json()["access_token"]
        return {"Authorization": f"Bearer {token}"}
    return create
