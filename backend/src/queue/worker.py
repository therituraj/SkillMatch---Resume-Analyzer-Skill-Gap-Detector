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
from collections import Counter
import string
from src.websocket.websocket_manager import manager
from src.utils import config
import src.models
from src.utils.get_db import SessionLocal
from src.services.resume_analysis import ResumeAnalysisCRUD
from src.schema.resume_analyze_schema import AnalysisResult
from src.utils.config import ROLE_SKILLS, RESUME_INDICATORS, RESUME_SECTIONS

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
    """Enhanced text cleaning with better preprocessing"""
    text = text.lower()
    # Replace common variations
    text = text.replace("node.js", "node js").replace("c++", "cpp").replace("c#", "csharp")
    # Remove special characters but keep spaces
    text = re.sub(r'[^\w\s]', ' ', text)
    # Remove extra whitespace
    text = re.sub(r'\s+', ' ', text).strip()
    tokens = word_tokenize(text)
    tokens = [t for t in tokens if t not in STOPWORDS and len(t) > 1]
    return tokens


def is_valid_resume(text):
    """
    Check if the document is actually a resume by looking for common resume indicators
    Returns: (is_valid, confidence_score)
    """
    if not text or len(text.strip()) < 100:
        return False, 0.0
    
    text_lower = text.lower()
    indicator_count = sum(1 for indicator in RESUME_INDICATORS if indicator in text_lower)
    
    has_email = bool(re.search(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b', text))
    
    has_phone = bool(re.search(r'\b\d{3}[-.]?\d{3}[-.]?\d{4}\b', text))
    
    confidence = (indicator_count / len(RESUME_INDICATORS)) * 0.7
    if has_email:
        confidence += 0.15
    if has_phone:
        confidence += 0.15
    
    is_valid = indicator_count >= 3 or (has_email and indicator_count >= 2)
    
    return is_valid, min(confidence, 1.0)


def flatten_role_skills(role):
    """Flatten nested skill dictionary into a single list"""
    role_data = ROLE_SKILLS.get(role, {})
    if not role_data:
        return []
    
    all_skills = []
    for category_skills in role_data.values():
        all_skills.extend(category_skills)
    return all_skills


def extract_skills(tokens, role):
    """
    Enhanced skill extraction with multi-word phrases and fuzzy matching
    """
    skills_found = set()
    text = ' '.join(tokens)
    
    all_skills = flatten_role_skills(role)
    
    for skill in all_skills:
        if skill in text:
            skills_found.add(skill)
        # Handle variations (e.g., "nodejs" vs "node js")
        elif skill.replace(" ", "") in text.replace(" ", ""):
            skills_found.add(skill)
    
    return list(skills_found)


def calculate_resume_completeness(text):
    """
    Calculate resume completeness based on presence of key sections
    Returns: completeness_score (0-100)
    """
    text_lower = text.lower()
    sections_found = 0
    total_sections = len(RESUME_SECTIONS)
    
    section_scores = {}
    for section_name, keywords in RESUME_SECTIONS.items():
        section_found = any(keyword in text_lower for keyword in keywords)
        if section_found:
            sections_found += 1
            section_scores[section_name] = True
        else:
            section_scores[section_name] = False
    
    critical_bonus = 0
    if section_scores.get("experience"):
        critical_bonus += 5
    if section_scores.get("skills"):
        critical_bonus += 5
    if section_scores.get("education"):
        critical_bonus += 5
    
    base_score = (sections_found / total_sections) * 85
    completeness = min(base_score + critical_bonus, 100)
    
    return round(completeness), section_scores


def calculate_experience_match(resume_text, job_text, matching_skills, job_skills):
    """
    Calculate how well the resume's experience matches the job requirements
    Based on: skill overlap, experience mentions, and context similarity
    """
    resume_lower = resume_text.lower()
    job_lower = job_text.lower()
    
    # 1. Skill overlap ratio (40%)
    if len(job_skills) > 0:
        skill_overlap = len(matching_skills) / len(job_skills)
    else:
        skill_overlap = 0
    
    # 2. Experience indicators (30%)
    experience_keywords = ["years", "experience", "worked", "developed", "built", "managed", "led", "created"]
    experience_count = sum(1 for keyword in experience_keywords if keyword in resume_lower)
    experience_score = min(experience_count / len(experience_keywords), 1.0)
    
    # 3. Project/responsibility mentions (30%)
    action_verbs = ["developed", "designed", "implemented", "created", "built", "managed", 
                    "led", "architected", "optimized", "deployed", "maintained", "integrated"]
    action_count = sum(resume_lower.count(verb) for verb in action_verbs)
    action_score = min(action_count / 10, 1.0)  # Normalize to max 10 mentions
    
    experience_match = (skill_overlap * 0.4) + (experience_score * 0.3) + (action_score * 0.3)
    
    return round(experience_match * 100)


def tfidf_similarity(resume_text, job_text):
    """Enhanced TF-IDF similarity with better preprocessing"""
    if not resume_text or not job_text:
        return 0.0
    
    # Use word-level tokenizer for better matching
    vectorizer = TfidfVectorizer(
        lowercase=True,
        ngram_range=(1, 2),  # Include bigrams
        max_features=1000,
        stop_words='english'
    )
    
    try:
        vectors = vectorizer.fit_transform([resume_text, job_text])
        sim_matrix = cosine_similarity(vectors)
        return sim_matrix[0][1]
    except:
        return 0.0


def calculate_score(matching_skills, missing_skills, tfidf_score, completeness_score, experience_match):
    """
    Enhanced scoring with dynamic weights and better normalization
    """
    total_required = len(matching_skills) + len(missing_skills)
    if total_required > 0:
        skill_score = len(matching_skills) / total_required
    else:
        skill_score = 0
    
    completeness_normalized = completeness_score / 100
    experience_normalized = experience_match / 100
    
    # Weighted score calculation
    # Skills: 45%, TF-IDF: 25%, Completeness: 15%, Experience: 15%
    score = (
        0.45 * skill_score + 
        0.25 * tfidf_score + 
        0.15 * completeness_normalized + 
        0.15 * experience_normalized
    )
    
    return round(score * 10, 2)


def generate_suggestions(missing_skills, section_scores, completeness_score, experience_match):
    """
    Enhanced suggestion generation with prioritization and actionable advice
    """
    suggestions = []
    
    # Priority 1: Critical missing skills (high impact)
    if missing_skills:
        skill_groups = {}
        for skill in missing_skills[:10]:  # Top 10 missing skills
            # Group by category if possible
            category = "Technical Skills"
            skill_groups.setdefault(category, []).append(skill)
        
        for category, skills in skill_groups.items():
            suggestions.append({
                "priority": "high",
                "title": f"Add {category}",
                "description": f"Include experience with: {', '.join(skills[:5])}. " +
                              f"Add specific projects or work examples demonstrating these skills.",
                "impact": "High - These are key requirements for the role"
            })
    
    # Priority 2: Missing resume sections
    missing_sections = [name for name, found in section_scores.items() if not found]
    if missing_sections and completeness_score < 80:
        suggestions.append({
            "priority": "medium",
            "title": "Improve Resume Structure",
            "description": f"Consider adding these sections: {', '.join(missing_sections[:3])}. " +
                          f"A complete resume should cover all key areas of your professional profile.",
            "impact": "Medium - Improves resume professionalism"
        })
    
    # Priority 3: Experience match improvement
    if experience_match < 70:
        suggestions.append({
            "priority": "medium",
            "title": "Strengthen Experience Descriptions",
            "description": "Use more action verbs (developed, built, managed, led) and quantify your achievements. " +
                          "Highlight specific projects and responsibilities related to the job requirements.",
            "impact": "Medium - Makes your experience more relevant"
        })
    
    # Priority 4: General improvements
    if completeness_score < 90:
        suggestions.append({
            "priority": "low",
            "title": "Enhance Resume Completeness",
            "description": "Include certifications, awards, or additional projects to showcase your full potential.",
            "impact": "Low - Nice to have additions"
        })
    
    # If everything looks good
    if not suggestions:
        suggestions.append({
            "priority": "info",
            "title": "Excellent Match!",
            "description": "Your resume aligns well with the job requirements. Consider tailoring your summary " +
                          "to emphasize the most relevant experiences for this specific role.",
            "impact": "Your profile is strong for this position"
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
    Enhanced task processing with validation and better error handling
    """
    async with message.process():
        data = json.loads(message.body)
        job_id = data.get("job_id")
        file_path = data.get("file_path")
        resume_text = data.get("resume_text", "")
        job_description = data.get("job_description", "")
        expertise = data.get("expertise", "")
        role = data.get("role", "react_frontend")

        print(f"Processing job_id: {job_id}, Role: {role}")

        try:
            # Step 1: Extract text from file if provided
            await send_update_to_queue(job_id, step="scanning_pdf", message="Scanning document...")
            
            if file_path:
                resume_text = extract_text_from_file(file_path)
            
            # Step 2: Validate if it's actually a resume
            is_resume, confidence = is_valid_resume(resume_text)
            
            if not is_resume:
                result = {
                    "score": 0.0,
                    "matchingSkills": [],
                    "missingSkills": [],
                    "suggestions": [{
                        "priority": "critical",
                        "title": "Invalid Document",
                        "description": "This doesn't appear to be a resume. Please upload a valid resume containing " +
                                      "your work experience, education, and skills. A resume should include contact information, " +
                                      "professional experience, and relevant qualifications.",
                        "impact": "Critical - Cannot analyze non-resume documents"
                    }],
                    "matchingPercentage": 0,
                    "completeness": 0,
                    "experienceMatch": 0,
                    "isValidResume": False,
                    "message": "The uploaded document doesn't appear to be a resume."
                }
                await send_update_to_queue(job_id, step="done", message="Analysis complete", result=result)
                return

            # Step 3: Text cleaning and tokenization
            await send_update_to_queue(job_id, step="extracting_text", message="Extracting text...")
            resume_tokens = clean_text(resume_text + " " + (expertise or ""))
            job_tokens = clean_text(job_description)

            # Step 4: Skill extraction
            await send_update_to_queue(job_id, step="extracting_skills", message="Extracting skills...")
            resume_skills = extract_skills(resume_tokens, role)
            job_skills = extract_skills(job_tokens, role)

            # Step 5: Calculate completeness and experience match
            completeness_score, section_scores = calculate_resume_completeness(resume_text)
            
            # Step 6: Skill matching
            await send_update_to_queue(job_id, step="matching_skills", message="Matching skills...")
            matching_skills = [skill for skill in resume_skills if skill in job_skills]
            missing_skills = [skill for skill in job_skills if skill not in matching_skills]

            # Step 7: TF-IDF similarity
            tfidf_score = tfidf_similarity(resume_text, job_description)

            # Step 8: Experience match calculation
            experience_match = calculate_experience_match(resume_text, job_description, matching_skills, job_skills)

            # Step 9: Overall score calculation
            resume_score = calculate_score(matching_skills, missing_skills, tfidf_score, completeness_score, experience_match)

            # Step 10: Generate suggestions
            suggestions = generate_suggestions(missing_skills, section_scores, completeness_score, experience_match)

            result = {
                "score": resume_score,
                "matchingSkills": matching_skills,
                "missingSkills": missing_skills,
                "suggestions": suggestions,
                "matchingPercentage": int(tfidf_score * 100),
                "completeness": completeness_score,
                "experienceMatch": experience_match,
                "isValidResume": True,
                "resumeConfidence": round(confidence * 100),
                "message": "Resume analysis completed successfully."
            }
            
            await send_update_to_queue(job_id, step="done", message="Analysis complete", result=result)
            print("Analysis Result:", json.dumps(result, indent=2))

            if data['user_id'] is not None:
                
                db = SessionLocal()
                try:
                    analysis_data = AnalysisResult(**result)

                    ResumeAnalysisCRUD.create_analysis(
                        db=db,
                        user_id=data["user_id"],
                        report_id=data["job_id"],
                        analysis_data=analysis_data
                    )

                    db.commit()
                    print("Analysis saved to database")

                except Exception as db_error:
                    db.rollback()
                    print(f"Database save failed: {db_error}")

                finally:
                    db.close()


        except Exception as e:
            print(f"Error processing job_id {job_id}: {e}")
            error_result = {
                "score": 0.0,
                "matchingSkills": [],
                "missingSkills": [],
                "suggestions": [{
                    "priority": "critical",
                    "title": "Processing Error",
                    "description": f"An error occurred while analyzing your resume: {str(e)}",
                    "impact": "Critical - Please try again"
                }],
                "matchingPercentage": 0,
                "completeness": 0,
                "experienceMatch": 0,
                "isValidResume": False,
                "message": f"Error: {str(e)}"
            }
            await send_update_to_queue(job_id, step="error", message="Analysis failed", result=error_result)


async def main():
    """
    Main worker loop - consumes tasks from RabbitMQ queue
    """
    connection = await aio_pika.connect_robust(config.RABBITMQ_HOST)
    async with connection:
        channel = await connection.channel()
        await channel.set_qos(prefetch_count=1)
        queue = await channel.declare_queue(config.QUEUE_NAME, durable=True)
        await queue.consume(process_task)
        print("Enhanced Resume Analyzer Worker started, waiting for tasks...")
        await asyncio.Future()


if __name__ == "__main__":
    asyncio.run(main())