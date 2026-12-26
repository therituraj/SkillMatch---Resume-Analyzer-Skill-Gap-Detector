import os
from dotenv import load_dotenv

# Load .env once, as early as possible
load_dotenv()

def _list(value: str) -> list[str]:
    return [item.strip() for item in value.split(",") if item.strip()]


# Signs login tokens and encrypts stored Groq keys, so there is no default:
# a well-known fallback would let anyone forge an admin login.
SECRET_KEY = os.getenv("SECRET_KEY", "")
if len(SECRET_KEY) < 32:
    raise RuntimeError(
        "SECRET_KEY must be set to at least 32 characters. Copy .env.example to .env and "
        "generate one with: openssl rand -hex 32"
    )

DATABASE_URL = os.getenv(
    "DATABASE_URL", "postgresql://postgres:example@localhost:5432/skillmatch"
)
# RABBITMQ_HOST is the variable name earlier versions used for the full URL.
RABBITMQ_URL = (
    os.getenv("RABBITMQ_URL") or os.getenv("RABBITMQ_HOST") or "amqp://admin:admin@localhost:5672//"
)
CORS_ORIGINS = _list(os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"))

# The API writes uploads here and the Celery worker reads them: both need the same folder.
TEMP_DIR = os.path.abspath(os.getenv("TEMP_DIR", "temp_uploads"))
MAX_UPLOAD_BYTES = 5 * 1024 * 1024

GUEST_DAILY_LIMIT = int(os.getenv("GUEST_DAILY_LIMIT", "5"))
GUEST_RETENTION_DAYS = 7

# Used until an admin saves a key / model in the admin panel.
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
GROQ_BASE_URL = os.getenv("GROQ_BASE_URL") or None
SHARED_KEY_DAILY_LIMIT = int(os.getenv("SHARED_KEY_DAILY_LIMIT", "20"))

# Seed data: copied into the job_roles table by the migration, then edited in the admin panel.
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
