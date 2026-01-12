from typing import Union
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Optional
from fastapi import File
from src.schema.resume_analyze_schema import AnalysisResult, Suggestion, ReportRequest
from fastapi import FastAPI,UploadFile, Form, HTTPException

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)    
    
@app.get("/")
def read_root():
    return {"Hello": "World"}

@app.post("/api/analyze-resume", response_model=AnalysisResult)
async def analyze_resume(
    resume_file: Optional[UploadFile] = File(None),
    resume_text: str = Form(...),
    job_description: str = Form(...),
    expertise: Optional[str] = Form(None)
):
    try:
        print("Received resume file:", resume_file.filename if resume_file else "No file")
        print("Received resume text:", resume_text)
        print("Received job description:", job_description)
        print("Received expertise:", expertise)


        result = AnalysisResult(
            score=0.5,
            matchingSkills=[
                'Python', 'JavaScript', 'React', 'Node.js', 'SQL', 'Git',
                'TypeScript', 'REST APIs', 'MongoDB', 'Express', 'HTML/CSS', 'Agile'
            ],
            missingSkills=['Docker', 'Kubernetes', 'AWS'],
            suggestions=[
                Suggestion(
                    title='Add Cloud Platform Experience',
                    description="The job requires AWS experience. Consider adding your AWS certifications or any cloud projects you've worked on."
                ),
                Suggestion(
                    title='Highlight DevOps Skills',
                    description='Mention your experience with Docker and CI/CD pipelines more prominently in your technical skills section.'
                ),
                Suggestion(
                    title='Quantify Your Achievements',
                    description='Add metrics to your accomplishments (e.g., "Improved application performance by 40%" instead of "Improved application performance").'
                ),
                Suggestion(
                    title='Update Technical Skills Section',
                    description='Include Kubernetes in your skills list if you have any experience, even if minimal. The job posting mentions it as a preferred skill.'
                ),
            ],
            matchingPercentage=80,
            completeness=75,
            experienceMatch=90,
            message="Resume analysis completed successfully."
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    return result



@app.post("/api/download-report")
async def download_report(request: ReportRequest):
    print("Received report download request for report_id:", request.report_id)
    return {"message": f"Report download requested for {request.report_id}"}

