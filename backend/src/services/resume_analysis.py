from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from fastapi import HTTPException, status
from typing import List, Optional
from src.models.resume_analysis import ResumeAnalysisDB, SuggestionDB
from src.schema.resume_analyze_schema import AnalysisResult, Suggestion
import uuid


class ResumeAnalysisCRUD:
    """CRUD operations for Resume Analysis with user authorization"""
    
    @staticmethod
    def create_analysis(
        db: Session,
        user_id: str,
        report_id: str,
        analysis_data: AnalysisResult
    ) -> ResumeAnalysisDB:
        """
        Create a new resume analysis record
        
        Args:
            db: Database session
            user_id: ID of the user who owns this analysis
            report_id: Unique report identifier
            analysis_data: Analysis result data
            
        Returns:
            Created ResumeAnalysisDB instance
        """
        try:
            # Create the main analysis record
            analysis = ResumeAnalysisDB(
                id=str(uuid.uuid4()),
                report_id=report_id,
                user_id=user_id,
                score=analysis_data.score,
                matching_percentage=analysis_data.matchingPercentage,
                completeness=analysis_data.completeness,
                experience_match=analysis_data.experienceMatch,
                matching_skills=analysis_data.matchingSkills,
                missing_skills=analysis_data.missingSkills,
                message=analysis_data.message
            )
            
            db.add(analysis)
            db.flush()  # Get the analysis ID
            
            # Create suggestion records
            for suggestion_data in analysis_data.suggestions:
                suggestion = SuggestionDB(
                    id=str(uuid.uuid4()),
                    analysis_id=analysis.id,
                    title=suggestion_data.title,
                    description=suggestion_data.description
                )
                db.add(suggestion)
            
            db.commit()
            db.refresh(analysis)
            return analysis
            
        except IntegrityError as e:
            db.rollback()
            if "report_id" in str(e):
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"Report with ID {report_id} already exists"
                )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed to create analysis record"
            )
        except Exception as e:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Error creating analysis: {str(e)}"
            )
    
    @staticmethod
    def get_analysis_by_report_id(
        db: Session,
        report_id: str,
        user_id: str
    ) -> Optional[ResumeAnalysisDB]:
        """
        Get analysis by report ID (with user authorization check)
        
        Args:
            db: Database session
            report_id: Report identifier
            user_id: ID of the requesting user
            
        Returns:
            ResumeAnalysisDB instance or None
        """
        analysis = db.query(ResumeAnalysisDB).filter(
            ResumeAnalysisDB.report_id == report_id
        ).first()
        
        if analysis and analysis.user_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You don't have permission to access this analysis"
            )
        
        return analysis
    
    @staticmethod
    def get_analysis_by_id(
        db: Session,
        analysis_id: str,
        user_id: str
    ) -> Optional[ResumeAnalysisDB]:
        """
        Get analysis by ID (with user authorization check)
        
        Args:
            db: Database session
            analysis_id: Analysis identifier
            user_id: ID of the requesting user
            
        Returns:
            ResumeAnalysisDB instance or None
        """
        analysis = db.query(ResumeAnalysisDB).filter(
            ResumeAnalysisDB.id == analysis_id
        ).first()
        
        if analysis and analysis.user_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You don't have permission to access this analysis"
            )
        
        return analysis
    
    @staticmethod
    def get_user_analyses(
        db: Session,
        user_id: str,
        skip: int = 0,
        limit: int = 100
    ) -> List[ResumeAnalysisDB]:
        """
        Get all analyses for a specific user (paginated)
        
        Args:
            db: Database session
            user_id: User identifier
            skip: Number of records to skip
            limit: Maximum number of records to return
            
        Returns:
            List of ResumeAnalysisDB instances
        """
        return db.query(ResumeAnalysisDB).filter(
            ResumeAnalysisDB.user_id == user_id
        ).order_by(
            ResumeAnalysisDB.created_at.desc()
        ).offset(skip).limit(limit).all()
    
    @staticmethod
    def update_analysis(
        db: Session,
        report_id: str,
        user_id: str,
        analysis_data: AnalysisResult
    ) -> ResumeAnalysisDB:
        """
        Update an existing analysis (with user authorization check)
        
        Args:
            db: Database session
            report_id: Report identifier
            user_id: ID of the requesting user
            analysis_data: New analysis data
            
        Returns:
            Updated ResumeAnalysisDB instance
        """
        analysis = ResumeAnalysisCRUD.get_analysis_by_report_id(db, report_id, user_id)
        
        if not analysis:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Analysis with report_id {report_id} not found"
            )
        
        try:
            # Update main analysis fields
            analysis.score = analysis_data.score
            analysis.matching_percentage = analysis_data.matchingPercentage
            analysis.completeness = analysis_data.completeness
            analysis.experience_match = analysis_data.experienceMatch
            analysis.matching_skills = analysis_data.matchingSkills
            analysis.missing_skills = analysis_data.missingSkills
            analysis.message = analysis_data.message
            
            # Delete old suggestions
            db.query(SuggestionDB).filter(
                SuggestionDB.analysis_id == analysis.id
            ).delete()
            
            # Create new suggestions
            for suggestion_data in analysis_data.suggestions:
                suggestion = SuggestionDB(
                    id=str(uuid.uuid4()),
                    analysis_id=analysis.id,
                    title=suggestion_data.title,
                    description=suggestion_data.description
                )
                db.add(suggestion)
            
            db.commit()
            db.refresh(analysis)
            return analysis
            
        except Exception as e:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Error updating analysis: {str(e)}"
            )
    
    @staticmethod
    def delete_analysis(
        db: Session,
        report_id: str,
        user_id: str
    ) -> bool:
        """
        Delete an analysis (with user authorization check)
        
        Args:
            db: Database session
            report_id: Report identifier
            user_id: ID of the requesting user
            
        Returns:
            True if deleted successfully
        """
        analysis = ResumeAnalysisCRUD.get_analysis_by_report_id(db, report_id, user_id)
        
        if not analysis:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Analysis with report_id {report_id} not found"
            )
        
        try:
            db.delete(analysis)
            db.commit()
            return True
        except Exception as e:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Error deleting analysis: {str(e)}"
            )
    
    @staticmethod
    def count_user_analyses(db: Session, user_id: str) -> int:
        """
        Count total analyses for a user
        
        Args:
            db: Database session
            user_id: User identifier
            
        Returns:
            Total count of analyses
        """
        return db.query(ResumeAnalysisDB).filter(
            ResumeAnalysisDB.user_id == user_id
        ).count()
    
    @staticmethod
    def convert_to_pydantic(analysis: ResumeAnalysisDB) -> AnalysisResult:
        """
        Convert SQLAlchemy model to Pydantic model
        
        Args:
            analysis: ResumeAnalysisDB instance
            
        Returns:
            AnalysisResult Pydantic model
        """
        return AnalysisResult(
            score=analysis.score,
            matchingSkills=analysis.matching_skills,
            missingSkills=analysis.missing_skills,
            suggestions=[
                Suggestion(title=s.title, description=s.description)
                for s in analysis.suggestions
            ],
            matchingPercentage=analysis.matching_percentage,
            completeness=analysis.completeness,
            experienceMatch=analysis.experience_match,
            message=analysis.message
        )