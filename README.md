# SkillMatch - Resume Analyzer & Skill Gap Detector

**SkillMatch** is an intelligent platform that analyzes resumes, detects skill gaps, and provides actionable insights to help users align their profiles with desired job requirements. It leverages advanced text processing and skill-matching algorithms to generate a detailed analysis of a candidate’s skills, experience, and overall resume completeness.

---

## Features

* Upload resumes and receive a unique Job ID for tracking.
* Real-time progress updates at every stage of resume processing.
* Skill extraction using NLP and TF-IDF bi-gram analysis.
* Matching of candidate skills against job requirements.
* Provides actionable suggestions to improve resume quality.
* Fan-out architecture ensures updates are sent to all subscribed clients in real time.

---

## Tech Stack

**Frontend**

* TypeScript
* React.js
* Tailwind CSS
* Axios

**Backend**

* uv
* Python
* FastAPI
* SQLAlchemy
* PostgreSQL
* Docker

**Other**

* RabbitMQ for background processing
* WebSockets
* Pub-Sub/Fanout Architecture for real-time updates

---

## Architecture & Flow

1. **User Uploads Resume**

   * The user uploads a resume via the frontend.
   * A unique Job ID is generated and the resume is added to the processing queue.

2. **Queue Processing**

   * Worker picks the job from the queue and starts processing.
   * Steps include:
     * `scanning_pdf`
     * `extracting_text`
     * `extracting_skills`
     * `matching_skills`
     * `done`

3. **Skill Analysis & Matching**

   * Resume text is normalized and tokenized.
   * TF-IDF frequency analysis with bi-grams is performed to extract and match skills.
   * Final result conforms to the following interface:

4. **Real-time Updates**

   * The system sends real-time progress updates to the frontend at each stage

5. **Fan-out Architecture**
   * Once the analysis is complete, results are published to all subscribers, ensuring instant availability to all connected clients.

---

## Installation

## Clone the Repo
```bash
git clone https://github.com/enrituraj/SkillMatch---Resume-Analyzer-Skill-Gap-Detector/
cd SkillMatch---Resume-Analyzer-Skill-Gap-Detector
```

### Frontend

```bash
cd client
npm install
```

### Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

### Worker

```bash
python -m src.queue.worker
```

---

## Running via Docker

```bash
docker compose up -d
```

---

## Usage

1. Start the frontend and backend servers.
2. Upload a resume via the UI.
3. Track the progress in real-time as each processing step completes.
4. View the detailed analysis and skill gap report once processing is finished.

---

## Folder Structure
```bash
.
├── backend
│   ├── alembic
│   │   ├── env.py
│   │   ├── README
│   │   ├── script.py.mako
│   │   └── versions
│   │       └── c9332264160e_create_users_table_and_resume_analysis_.py
│   ├── alembic.ini
│   ├── Dockerfile
│   ├── main.py
│   ├── pyproject.toml
│   ├── README.md
│   ├── src
│   │   ├── models
│   │   │   ├── __init__.py
│   │   │   ├── resume_analysis.py
│   │   │   └── user_db.py
│   │   ├── queue
│   │   │   ├── queue.py
│   │   │   └── worker.py
│   │   ├── routes
│   │   │   ├── auth.py
│   │   │   └── resume_analysis.py
│   │   ├── schema
│   │   │   ├── resume_analyze_schema.py
│   │   │   └── user_schema.py
│   │   ├── services
│   │   │   ├── auth.py                                                                                                                                                                                                                    
│   │   │   └── resume_analysis.py                                                                                                                                                                                                         
│   │   ├── utils                                                                                                                                                                                                                          
│   │   │   ├── auth.py                                                                                                                                                                                                                    
│   │   │   ├── config.py                                                                                                                                                                                                                  
│   │   │   └── get_db.py                                                                                                                                                                                                                  
│   │   └── websocket                                                                                                                                                                                                                      
│   │       └── websocket_manager.py                                                                                                                                                                                                       
│   ├── temp_uploads                                                                                                                                                                                                                       
│   └── uv.lock                                                                                                                                                                                                                            
├── client                                                                                                                                                                                                                                 
│   ├── components.json                                                                                                                                                                                                                    
│   ├── Dockerfile                                                                                                                                                                                                                         
│   ├── eslint.config.js                                                                                                                                                                                                                   
│   ├── index.html                                                                                                                                                                                                                         
│   ├── package.json                                                                                                                                                                                                                       
│   ├── package-lock.json                                                                                                                                                                                                                  
│   ├── public                                                                                                                                                                                                                             
│   │   └── vite.svg                                                                                                                                                                                                                       
│   ├── README.md                                                                                                                                                                                                                          
│   ├── src                                                                                                                                                                                                                                
│   │   ├── api
│   │   │   └── axiosInstance.ts
│   │   ├── App.tsx
│   │   ├── assets
│   │   │   ├── grid-01.svg
│   │   │   ├── react.svg
│   │   │   └── resume.png
│   │   ├── components
│   │   │   ├── component-example.tsx
│   │   │   ├── example.tsx
│   │   │   └── ui
│   │   │       ├── alert-dialog.tsx
│   │   │       ├── alert.tsx
│   │   │       ├── badge.tsx
│   │   │       ├── button.tsx
│   │   │       ├── card.tsx
│   │   │       ├── combobox.tsx
│   │   │       ├── container-scroll-animation.tsx
│   │   │       ├── dropdown-menu.tsx
│   │   │       ├── field.tsx
│   │   │       ├── input-group.tsx
│   │   │       ├── input.tsx
│   │   │       ├── label.tsx
│   │   │       ├── select.tsx
│   │   │       ├── separator.tsx
│   │   │       └── textarea.tsx
│   │   ├── hooks
│   │   │   ├── auth
│   │   │   │   ├── useLogin.ts
│   │   │   │   └── useSignup.ts
│   │   │   └── resumeAnalyzer
│   │   ├── index.css
│   │   ├── lib
│   │   │   └── utils.ts
│   │   ├── main.tsx
│   │   ├── page
│   │   │   ├── admin
│   │   │   │   └── AdminDashboard.tsx
│   │   │   ├── Dashboard
│   │   │   │   ├── Dashboard_Layout.tsx
│   │   │   │   └── Dashboard.tsx
│   │   │   ├── LandingPage
│   │   │   │   ├── CTA.tsx
│   │   │   │   ├── FeatureSection.tsx
│   │   │   │   ├── Footer.tsx
│   │   │   │   ├── HeroSection.tsx
│   │   │   │   ├── HowItWorks.tsx
│   │   │   │   ├── LandingPage.css
│   │   │   │   ├── LandingPage.tsx
│   │   │   │   ├── Navigation.tsx
│   │   │   │   ├── ResumeCard.tsx
│   │   │   │   └── SkillMatchSections.tsx
│   │   │   ├── MyAnalysis
│   │   │   │   ├── MyAnalysisPage.tsx
│   │   │   │   ├── MyAnalysis.tsx
│   │   │   │   └── TableView.tsx
│   │   │   ├── Results
│   │   │   │   └── ResumeAnalyzerResults.tsx
│   │   │   ├── ResumeAnalyzer
│   │   │   │   ├── ResumeAnalyzer1.tsx
│   │   │   │   └── ResumeAnalyzer.tsx
│   │   │   ├── SignIn
│   │   │   │   └── SignIn.tsx
│   │   │   └── Signup
│   │   │       └── Signup.tsx
│   │   ├── store
│   │   │   └── useAuthStore.ts
│   │   └── types
│   │       └── types.ts
│   ├── tsconfig.app.json
│   ├── tsconfig.json
│   ├── tsconfig.node.json
│   └── vite.config.ts
├── docker-compose.yml
└── README.md


```


## Future Improvements

* Add AI-based suggestions for missing skills.
* Multi-language support for resumes.
* Adding intractivity in real time for the real time feedback
* Adding the feature to for free try for first 5 then singup/pricing