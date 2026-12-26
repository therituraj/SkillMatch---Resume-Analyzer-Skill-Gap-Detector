from datetime import datetime
from typing import List, Literal, Optional

from pydantic import BaseModel


class Suggestion(BaseModel):
    title: str
    description: str


class AtsCheck(BaseModel):
    id: str
    label: str
    passed: bool
    weight: int
    detail: str


class Verdict(BaseModel):
    level: Literal["strong", "possible", "weak", "unclear"]
    title: str
    summary: str


class AiEdit(BaseModel):
    id: str
    original: str
    suggested: str
    reason: str


class AiReview(BaseModel):
    overview: str
    edits: List[AiEdit]


class AnalysisResult(BaseModel):
    score: float
    matchingSkills: List[str]
    missingSkills: List[str]
    suggestions: List[Suggestion]
    matchingPercentage: int
    completeness: int
    experienceMatch: int
    message: str
    # Empty on analyses made before these checks existed.
    atsScore: Optional[int] = None
    atsChecks: List[AtsCheck] = []
    verdict: Optional[Verdict] = None


class AnalysisResponse(BaseModel):
    id: str
    report_id: str
    status: str
    title: Optional[str]
    role: Optional[str]
    result: AnalysisResult
    resume_text: Optional[str]
    ai_review: Optional[AiReview]
    created_at: datetime


class AnalysisListItem(BaseModel):
    id: str
    report_id: str
    status: str
    title: Optional[str]
    score: float
    matching_percentage: int
    ats_score: Optional[int]
    created_at: datetime


class AnalysisListResponse(BaseModel):
    total: int
    analyses: List[AnalysisListItem]


class JobStatus(BaseModel):
    status: str
    message: Optional[str]
