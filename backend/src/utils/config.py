import os
from dotenv import load_dotenv

# Load .env once, as early as possible
load_dotenv()

RABBITMQ_HOST = os.getenv("RABBITMQ_HOST")
QUEUE_NAME = os.getenv("QUEUE_NAME")
TEMP_DIR = os.getenv("TEMP_DIR", "temp_uploads")

ROLE_SKILLS = {
    "react_frontend": {
        "core": ["react", "javascript", "typescript", "html", "css", "jsx", "hooks"],
        "state_management": ["redux", "mobx", "context api", "zustand", "recoil"],
        "styling": ["css3", "sass", "scss", "styled components", "tailwind", "material ui", "bootstrap", "chakra ui"],
        "build_tools": ["webpack", "vite", "parcel", "rollup", "babel", "npm", "yarn", "pnpm"],
        "testing": ["jest", "react testing library", "enzyme", "cypress", "playwright"],
        "other": ["rest api", "graphql", "axios", "fetch", "responsive design", "spa", "pwa", "accessibility", "seo"]
    },
    "django_backend": {
        "core": ["django", "python", "django rest framework", "drf", "orm", "mvc", "mvt"],
        "databases": ["postgresql", "mysql", "sqlite", "mongodb", "redis"],
        "api": ["rest api", "restful", "graphql", "api design", "serializers", "viewsets"],
        "async": ["celery", "redis", "rabbitmq", "async", "background tasks", "cron"],
        "deployment": ["docker", "kubernetes", "aws", "gcp", "azure", "heroku", "nginx", "gunicorn"],
        "testing": ["pytest", "unittest", "django test", "tdd", "integration testing", "mock"],
        "security": ["authentication", "jwt", "oauth", "cors", "csrf", "sql injection", "xss"],
        "other": ["git", "ci cd", "linux", "bash", "microservices", "websockets", "channels"]
    },
    "fullstack_developer": {
        "frontend": ["react", "vue", "angular", "javascript", "typescript", "html", "css"],
        "backend": ["node js", "express", "django", "flask", "spring boot", "fastapi"],
        "databases": ["postgresql", "mysql", "mongodb", "redis", "sql", "nosql"],
        "devops": ["docker", "kubernetes", "ci cd", "jenkins", "github actions", "aws", "nginx"],
        "other": ["rest api", "graphql", "git", "agile", "microservices", "testing"]
    },
    "data_scientist": {
        "programming": ["python", "r", "sql", "scala", "java"],
        "ml_frameworks": ["tensorflow", "pytorch", "keras", "scikit learn", "xgboost", "lightgbm"],
        "data_processing": ["pandas", "numpy", "scipy", "pyspark", "dask"],
        "visualization": ["matplotlib", "seaborn", "plotly", "tableau", "power bi"],
        "statistics": ["statistics", "probability", "hypothesis testing", "ab testing", "regression", "classification"],
        "ml_concepts": ["machine learning", "deep learning", "nlp", "computer vision", "time series", "feature engineering"],
        "tools": ["jupyter", "git", "docker", "aws", "gcp", "hadoop", "spark"],
        "other": ["data cleaning", "etl", "model deployment", "mlops"]
    }
}



RESUME_INDICATORS = [
    "experience", "education", "skills", "projects", "certification", 
    "work history", "employment", "profile", "objective", "summary",
    "bachelor", "master", "degree", "university", "college",
    "responsibilities", "achievements", "professional", "career"
]

RESUME_SECTIONS = {
    "contact": ["email", "phone", "linkedin", "github", "portfolio", "address"],
    "summary": ["summary", "objective", "profile", "about"],
    "experience": ["experience", "work history", "employment", "professional experience"],
    "education": ["education", "academic", "qualification", "degree", "university", "college"],
    "skills": ["skills", "technical skills", "expertise", "technologies", "proficiencies"],
    "projects": ["projects", "portfolio", "work samples"],
    "certifications": ["certification", "certificate", "credentials", "license"],
    "achievements": ["achievement", "award", "honor", "recognition", "accomplishment"]
}