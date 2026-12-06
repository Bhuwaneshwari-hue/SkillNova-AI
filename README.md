# SkillNova AI

**An Intelligent Skill Gap Analysis, Job Description Matching and Personalized Career Roadmap Generation System**

SkillNova AI helps college students and fresh graduates understand their existing skills, extract verified competencies from resumes, analyze live company job descriptions, compute weighted skill gaps, explore matched career paths, follow prioritized learning roadmaps, and export career readiness PDF reports.

---

## Project Architecture

- **Frontend (`/src`)**: React 19, Vite, Tailwind CSS v4, React Router DOM, Axios, Lucide React, Recharts, jsPDF
- **Integrated Full-Stack Preview Server (`/server.ts` & `/server/*`)**: Express + TypeScript + SQLite (implementing all 15 relational tables and REST API endpoints on port `3000`) + real PDF (`unpdf`), DOCX (`mammoth`), and TF-IDF Cosine Similarity engine
- **Python Flask + MySQL Backend (`/backend` & `/database`)**:
  - `database/schema.sql`: Complete MySQL 8.0+ schema for all 15 tables
  - `backend/models.py`: SQLAlchemy ORM models
  - `backend/ai_modules/nlp_engine.py`: PyMuPDF (`fitz`), `python-docx`, Scikit-learn `TfidfVectorizer` + `cosine_similarity`, and rule-based proficiency matching
  - `backend/app.py`: Flask + Flask-JWT-Extended + Flask-CORS REST API server

---

## 10 Implemented Modules

1. **Module 1 — Student Registration & Login**: JWT authentication, password hashing, Remember Me, Forgot/Reset Password, protected routes, logout.
2. **Module 2 — Student Profile & Skill Assessment**: Academic profile editor + CRUD skill assessment across 7 categories (`Beginner`, `Intermediate`, `Advanced`).
3. **Module 3 — Resume Upload & AI Analysis**: Drag-and-drop PDF/DOCX upload, real text extraction, technical/soft skill detection, section extraction (Education, Projects, Certifications, Experience), and mandatory proficiency review before saving.
4. **Module 4 — Job Description Analysis**: Paste text or upload PDF/DOCX/TXT; separates Mandatory, Preferred, Technical, Soft, Education, and Experience requirements with editable confirmation.
5. **Module 5 — AI Skill Gap Analysis**: Proficiency-weighted comparison (`Matched`, `Weak`, `Missing`), TF-IDF cosine similarity, High/Medium/Low priorities, Radar & Bar charts, and comparison table.
6. **Module 6 — AI Career Recommendation**: Evaluates 8 roles (`Data Analyst`, `Business Analyst`, `Data Scientist`, `Machine Learning Engineer`, `Python Developer`, `Web Developer`, `Software Developer`, `AI Engineer`) and saves preferred career selection.
7. **Module 7 — Personalized AI Roadmap Generator**: Vertical timeline prioritizing Missing & Weak skills (skipping already-mastered skills), phase tracking, and Roadmap PDF export.
8. **Module 8 — Courses & Certifications**: Real verified links from NPTEL, Coursera, edX, freeCodeCamp, Microsoft Learn, and Google Cloud Skills Boost with search, filters, save, and completion tracking.
9. **Module 9 — Learning Progress Tracking**: Weekly activity charts, skill upgrades, study session logging, and gap recalculation triggers.
10. **Module 10 — Final Career Readiness Dashboard**: Composite readiness score, skill distribution & match charts, recommended next steps, and downloadable Career Analysis Report PDF.

---

## Running Locally with MySQL & Python Flask

### Step 1: Configure MySQL Database
1. Start MySQL 8.0+ and run the schema script:
   ```bash
   mysql -u root -p < database/schema.sql
   ```

### Step 2: Run the Python Flask Backend
1. Create a virtual environment and install Python dependencies:
   ```bash
   cd backend
   python3 -m venv venv
   source venv/bin/activate   # On Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```
2. Copy `.env.example` to `.env` and fill in your MySQL credentials:
   ```bash
   cp .env.example .env
   ```
3. Start the Flask server:
   ```bash
   python app.py
   ```

### Step 3: Run the React Application (or Integrated Full-Stack Server)
1. Install Node dependencies and start the app on port `3000`:
   ```bash
   npm install
   npm run dev
   ```
2. Open `http://localhost:3000` in your browser.
