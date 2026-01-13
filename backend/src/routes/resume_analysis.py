# routes/resume_analysis.py
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List
from src.utils.get_db import get_db
from src.services.resume_analysis import ResumeAnalysisCRUD
from src.schema.resume_analyze_schema import AnalysisResult, ReportRequest
from pydantic import BaseModel

router = APIRouter(prefix="/api/v1/resume-analysis", tags=["Resume Analysis"])


# Response models
class AnalysisResponse(BaseModel):
    id: str
    report_id: str
    user_id: str
    result: AnalysisResult
    created_at: str
    updated_at: str
    
    class Config:
        from_attributes = True


class AnalysisListItem(BaseModel):
    id: str
    report_id: str
    score: float
    matching_percentage: int
    created_at: str
    
    class Config:
        from_attributes = True


class AnalysisListResponse(BaseModel):
    total: int
    analyses: List[AnalysisListItem]


# Dependency to get current user (you'll need to implement this based on your auth)
async def get_current_user_id(
    # Add your authentication dependency here
    # For example: token: str = Depends(oauth2_scheme)
) -> str:
    """
    Extract and validate the current user from the request
    Replace this with your actual authentication logic
    """
    # TODO: Implement actual authentication
    # For now, returning a placeholder
    # In production, decode JWT token, validate session, etc.
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Authentication required"
    )
    # return user_id


@router.post("/", response_model=AnalysisResponse, status_code=status.HTTP_201_CREATED)
async def create_resume_analysis(
    report_request: ReportRequest,
    analysis_data: AnalysisResult,
    db: Session = Depends(get_db),
    user_id: str = Depends(get_current_user_id)
):
    """
    Create a new resume analysis result
    
    - **report_id**: Unique identifier for the report
    - **analysis_data**: Complete analysis results including scores and suggestions
    """
    analysis = ResumeAnalysisCRUD.create_analysis(
        db=db,
        user_id=user_id,
        report_id=report_request.report_id,
        analysis_data=analysis_data
    )
    
    return AnalysisResponse(
        id=analysis.id,
        report_id=analysis.report_id,
        user_id=analysis.user_id,
        result=ResumeAnalysisCRUD.convert_to_pydantic(analysis),
        created_at=analysis.created_at.isoformat(),
        updated_at=analysis.updated_at.isoformat()
    )


@router.get("/report/{report_id}", response_model=AnalysisResponse)
async def get_analysis_by_report(
    report_id: str,
    db: Session = Depends(get_db),
    user_id: str = Depends(get_current_user_id)
):
    """
    Get resume analysis by report ID
    
    Only the owner of the analysis can retrieve it
    """
    analysis = ResumeAnalysisCRUD.get_analysis_by_report_id(
        db=db,
        report_id=report_id,
        user_id=user_id
    )
    
    if not analysis:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Analysis with report_id {report_id} not found"
        )
    
    return AnalysisResponse(
        id=analysis.id,
        report_id=analysis.report_id,
        user_id=analysis.user_id,
        result=ResumeAnalysisCRUD.convert_to_pydantic(analysis),
        created_at=analysis.created_at.isoformat(),
        updated_at=analysis.updated_at.isoformat()
    )


@router.get("/", response_model=AnalysisListResponse)
async def get_user_analyses(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: Session = Depends(get_db),
    user_id: str = Depends(get_current_user_id)
):
    """
    Get all resume analyses for the current user (paginated)
    
    - **skip**: Number of records to skip (for pagination)
    - **limit**: Maximum number of records to return (max 100)
    """
    analyses = ResumeAnalysisCRUD.get_user_analyses(
        db=db,
        user_id=user_id,
        skip=skip,
        limit=limit
    )
    
    total = ResumeAnalysisCRUD.count_user_analyses(db=db, user_id=user_id)
    
    return AnalysisListResponse(
        total=total,
        analyses=[
            AnalysisListItem(
                id=a.id,
                report_id=a.report_id,
                score=a.score,
                matching_percentage=a.matching_percentage,
                created_at=a.created_at.isoformat()
            )
            for a in analyses
        ]
    )


@router.put("/report/{report_id}", response_model=AnalysisResponse)
async def update_resume_analysis(
    report_id: str,
    analysis_data: AnalysisResult,
    db: Session = Depends(get_db),
    user_id: str = Depends(get_current_user_id)
):
    """
    Update an existing resume analysis
    
    Only the owner of the analysis can update it
    """
    analysis = ResumeAnalysisCRUD.update_analysis(
        db=db,
        report_id=report_id,
        user_id=user_id,
        analysis_data=analysis_data
    )
    
    return AnalysisResponse(
        id=analysis.id,
        report_id=analysis.report_id,
        user_id=analysis.user_id,
        result=ResumeAnalysisCRUD.convert_to_pydantic(analysis),
        created_at=analysis.created_at.isoformat(),
        updated_at=analysis.updated_at.isoformat()
    )


@router.delete("/report/{report_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_resume_analysis(
    report_id: str,
    db: Session = Depends(get_db),
    user_id: str = Depends(get_current_user_id)
):
    """
    Delete a resume analysis
    
    Only the owner of the analysis can delete it
    """
    ResumeAnalysisCRUD.delete_analysis(
        db=db,
        report_id=report_id,
        user_id=user_id
    )
    
    return None


@router.get("/{analysis_id}", response_model=AnalysisResponse)
async def get_analysis_by_id(
    analysis_id: str,
    db: Session = Depends(get_db),
    user_id: str = Depends(get_current_user_id)
):
    """
    Get resume analysis by analysis ID
    
    Only the owner of the analysis can retrieve it
    """
    analysis = ResumeAnalysisCRUD.get_analysis_by_id(
        db=db,
        analysis_id=analysis_id,
        user_id=user_id
    )
    
    if not analysis:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Analysis with id {analysis_id} not found"
        )
    
    return AnalysisResponse(
        id=analysis.id,
        report_id=analysis.report_id,
        user_id=analysis.user_id,
        result=ResumeAnalysisCRUD.convert_to_pydantic(analysis),
        created_at=analysis.created_at.isoformat(),
        updated_at=analysis.updated_at.isoformat()
    )