from datetime import datetime
from typing import Annotated, Any, List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator

Short = Annotated[str, Field(max_length=300)]
Long = Annotated[str, Field(max_length=3000)]
Bullets = Annotated[List[Annotated[str, Field(max_length=1000)]], Field(max_length=20)]
Template = Literal["classic", "modern", "compact"]


class Part(BaseModel):
    @model_validator(mode="before")
    @classmethod
    def drop_nulls(cls, value: Any) -> Any:
        """The AI import writes null for facts it cannot find; fall back to the empty default."""
        return {k: v for k, v in value.items() if v is not None} if isinstance(value, dict) else value


class Link(Part):
    label: Short = ""
    url: Annotated[str, Field(max_length=1000)] = ""


class Experience(Part):
    title: Short = ""
    company: Short = ""
    location: Short = ""
    start: Short = ""
    end: Short = ""
    bullets: Bullets = []


class Project(Part):
    name: Short = ""
    tech: Short = ""
    link: Annotated[str, Field(max_length=1000)] = ""
    bullets: Bullets = []


class Education(Part):
    degree: Short = ""
    institution: Short = ""
    location: Short = ""
    start: Short = ""
    end: Short = ""
    grade: Short = ""


class SkillGroup(Part):
    category: Short = ""
    items: Annotated[str, Field(max_length=1000)] = ""


class ResumeData(Part):
    full_name: Short = ""
    headline: Short = ""
    email: Short = ""
    phone: Short = ""
    location: Short = ""
    links: Annotated[List[Link], Field(max_length=10)] = []
    summary: Long = ""
    skills: Annotated[List[SkillGroup], Field(max_length=20)] = []
    experience: Annotated[List[Experience], Field(max_length=20)] = []
    projects: Annotated[List[Project], Field(max_length=20)] = []
    education: Annotated[List[Education], Field(max_length=10)] = []
    certifications: Bullets = []
    achievements: Bullets = []


class ResumeCreate(BaseModel):
    title: Annotated[str, Field(min_length=1, max_length=120)]
    template: Template = "classic"
    data: ResumeData = ResumeData()


class ResumeUpdate(BaseModel):
    title: Annotated[Optional[str], Field(min_length=1, max_length=120)] = None
    template: Optional[Template] = None
    data: Optional[ResumeData] = None


class ResumeSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    template: Template
    created_at: datetime
    updated_at: datetime


class ResumeOut(ResumeSummary):
    data: ResumeData
