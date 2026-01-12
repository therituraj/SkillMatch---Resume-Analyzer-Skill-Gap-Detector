# SkillMatch - Resume Analyzer  & Skill Gap Detector

SkillMatch is a plateform to to analyze resume and detect the gaps in resume and assist you.

## Tech stack
    -Frontend
        - Typescript
        - React js
        - Tailwindcss
    -Backend
        - Python
        - FastAPI
        - PostgressSQL
        - Docker

## Installation
```bash

    # installing frontend
    cd client
    npm install

    # back to root
    cd .. 

    # installing backend with uv
    cd backend
    uv sync

    # back to root
    cd .. 
```

## Running the file
```bash
    # Running the forntend
    cd client
    npm run dev

    # Running the backend server
    cd backend
    uvicorn main:app --reload

    # In new terminal run the worker
    python -m src.queue.worker
```


## via docker

```bash
    # via docker
    docker compose up -d
```