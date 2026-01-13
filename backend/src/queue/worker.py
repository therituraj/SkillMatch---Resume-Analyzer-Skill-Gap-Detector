import asyncio
import aio_pika
import json
import re
from PyPDF2 import PdfReader
import docx
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from nltk.tokenize import word_tokenize
from nltk.corpus import stopwords
from src.websocket.websocket_manager import manager
# import nltk
# nltk.download('punkt')
# nltk.download('punkt_tab')
# nltk.download('stopwords')

from src.utils import config

STOPWORDS = set(stopwords.words('english'))

def extract_text_from_file(file_path):
    """Extract text from PDF, DOCX, or TXT files"""
    if file_path.endswith(".pdf"):
        reader = PdfReader(file_path)
        return "\n".join(page.extract_text() for page in reader.pages if page.extract_text())
    elif file_path.endswith(".docx"):
        doc = docx.Document(file_path)
        return "\n".join(p.text for p in doc.paragraphs)
    elif file_path.endswith(".txt"):
        with open(file_path, "r", encoding="utf-8") as f:
            return f.read()
    return ""


def clean_text(text):
    """Lowercase, remove non-alphanumeric, tokenize, remove stopwords"""
    text = text.lower()
    text = re.sub(r'\W+', ' ', text)
    tokens = word_tokenize(text)
    tokens = [t for t in tokens if t not in STOPWORDS]
    return tokens

ROLE_SKILLS = {
    "react_frontend": [
        "react", "javascript", "typescript", "html", "css",
        "redux", "webpack", "babel", "npm", "git", "rest api", "responsive design", "material ui"
    ],
    "django_backend": [
        "django", "python", "rest framework", "sql", "postgresql", "mysql",
        "git", "docker", "celery", "redis", "aws", "pytest", "unit testing"
    ]
}


def extract_skills(tokens, role):
    """
    Extract skills from tokens based on role-specific dataset
    using a simple rule-based matching approach.
    """
    skills_found = set()
    text = ' '.join(tokens)
    for skill in ROLE_SKILLS.get(role, []):
        if skill in text:
            skills_found.add(skill)
    return list(skills_found)


def tfidf_similarity(resume_text, job_text):
    """
        using TF-IDF for the similarity
    """
    vectorizer = TfidfVectorizer()
    vectors = vectorizer.fit_transform([resume_text, job_text])
    sim_matrix = cosine_similarity(vectors)
    return sim_matrix[0][1]  # similarity between resume/text & job desc


def calculate_score(matching_skills, missing_skills, tfidf_score, resume_sections=0.8):
    """
        calculate the score/rating against resume for the matching or missing skills
    """
    skill_score = len(matching_skills) / (len(matching_skills) + len(missing_skills) + 1e-6)
    score = 0.6 * skill_score + 0.3 * tfidf_score + 0.1 * resume_sections
    return round(score * 10, 2)


def generate_suggestions(missing_skills):
    """
        generating suggestion for the improvement
    """
    suggestions = []
    for skill in missing_skills:
        suggestions.append({
            "title": f"Add {skill} Experience",
            "description": f"The job requires {skill} experience. Consider adding projects, certifications, or skills in this area."
        })
    if not suggestions:
        suggestions.append({
            "title": "Good Job!",
            "description": "Your resume already contains most of the required skills."
        })
    return suggestions


async def send_update_to_queue(job_id: str, step: str, message: str, result=None):
    connection = await aio_pika.connect_robust(config.RABBITMQ_HOST)
    async with connection:
        channel = await connection.channel()
        exchange = await channel.declare_exchange("job_updates", aio_pika.ExchangeType.FANOUT)

        payload = {"job_id": job_id, "step": step, "message": message}
        if result:
            payload["result"] = result

        await exchange.publish(
            aio_pika.Message(body=json.dumps(payload).encode()),
            routing_key=""
        )

async def process_task(message: aio_pika.IncomingMessage):
    """
        worker handing the task form the queue and proces it
    """
    async with message.process():
        data = json.loads(message.body)
        job_id = data.get("job_id")
        file_path = data.get("file_path")
        resume_text = data.get("resume_text", "")
        job_description = data.get("job_description", "")
        expertise = data.get("expertise", "")
        role = data.get("role", "react_frontend")  # default role

        if file_path:
            resume_text = extract_text_from_file(file_path)

        resume_tokens = clean_text(resume_text + " " + (expertise or ""))
        job_tokens = clean_text(job_description)
        print(f"Processing job_id: {job_id}, Role: {role}")
        try:
            await send_update_to_queue(job_id, step="scanning_pdf", message="Scanning PDF...")
            print(f"WebSocket update sent for job_id {job_id} at scanning_pdf")
        except Exception as e:
            print(f"WebSocket update failed for job_id {job_id} at scanning_pdf: {e}")


        resume_skills = extract_skills(resume_tokens, role)
        job_skills = extract_skills(job_tokens, role)
        await send_update_to_queue(job_id, step="extracting_text", message="Extracting text...")



        tfidf_score = tfidf_similarity(resume_text, job_description)
        await send_update_to_queue(job_id, step="extracting_skills", message="Extracting skills...")


        matching_skills = [skill for skill in resume_skills if skill in job_skills]
        missing_skills = [skill for skill in job_skills if skill not in matching_skills]
        await send_update_to_queue(job_id, step="matching_skills", message="Matching skills...")

        resume_score = calculate_score(matching_skills, missing_skills, tfidf_score)

        suggestions = generate_suggestions(missing_skills)

        result = {
            "score": resume_score,
            "matchingSkills": matching_skills,
            "missingSkills": missing_skills,
            "suggestions": suggestions,
            "matchingPercentage": int(tfidf_score * 100),
            "completeness": 80,
            "experienceMatch": 90,
            "message": "Resume analysis completed successfully."
        }
        await send_update_to_queue(job_id, step="done", message="Analysis complete", result=result)
        print("Analysis Result:", json.dumps(result, indent=2))


async def main():
    """
        consuming the queue and Running the worker independently
    """
    connection = await aio_pika.connect_robust(config.RABBITMQ_HOST)
    async with connection:
        channel = await connection.channel()
        await channel.set_qos(prefetch_count=1)
        queue = await channel.declare_queue(config.QUEUE_NAME, durable=True)
        await queue.consume(process_task)
        print("Worker started, waiting for tasks...")
        await asyncio.Future()  # run forever

if __name__ == "__main__":
    asyncio.run(main())