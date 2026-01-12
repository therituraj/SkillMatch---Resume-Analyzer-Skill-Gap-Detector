from pydantic import BaseModel
from typing import List



class ReportRequest(BaseModel):
    report_id: str

# reposnse schema for the resume analysis result
class Suggestion(BaseModel):
    title: str
    description: str

class AnalysisResult(BaseModel):
    score: float
    matchingSkills: List[str]
    missingSkills: List[str]
    suggestions: List[Suggestion]
    matchingPercentage: int
    completeness: int
    experienceMatch: int
    message:str
