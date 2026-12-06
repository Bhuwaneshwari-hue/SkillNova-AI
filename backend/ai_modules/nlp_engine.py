import os
import re
from typing import Dict, List, Tuple

import docx
import fitz  # PyMuPDF
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

LEVEL_SCORE = {"Beginner": 1, "Intermediate": 2, "Advanced": 3}

SKILL_TAXONOMY = [
    {"canonical": "Python", "category": "Programming Languages", "type": "technical", "aliases": ["python", "python3"], "order": 30},
    {"canonical": "Java", "category": "Programming Languages", "type": "technical", "aliases": ["java", "core java"], "order": 32},
    {"canonical": "JavaScript", "category": "Programming Languages", "type": "technical", "aliases": ["javascript", "js", "es6"], "order": 25},
    {"canonical": "SQL", "category": "Database Management", "type": "technical", "aliases": ["sql", "structured query language", "pl/sql"], "order": 20},
    {"canonical": "MySQL", "category": "Database Management", "type": "technical", "aliases": ["mysql"], "order": 22},
    {"canonical": "PostgreSQL", "category": "Database Management", "type": "technical", "aliases": ["postgresql", "postgres"], "order": 24},
    {"canonical": "Advanced Excel", "category": "Data Analytics", "type": "technical", "aliases": ["advanced excel", "vlookup", "xlookup", "pivot tables", "power query"], "order": 12},
    {"canonical": "Excel", "category": "Data Analytics", "type": "technical", "aliases": ["excel", "microsoft excel", "ms excel"], "order": 10},
    {"canonical": "Power BI", "category": "Data Analytics", "type": "technical", "aliases": ["power bi", "powerbi", "dax"], "order": 45},
    {"canonical": "Tableau", "category": "Data Analytics", "type": "technical", "aliases": ["tableau"], "order": 46},
    {"canonical": "Pandas", "category": "Data Analytics", "type": "technical", "aliases": ["pandas"], "order": 32},
    {"canonical": "NumPy", "category": "Data Analytics", "type": "technical", "aliases": ["numpy"], "order": 31},
    {"canonical": "Statistics", "category": "Data Analytics", "type": "technical", "aliases": ["statistics", "hypothesis testing", "probability"], "order": 38},
    {"canonical": "Data Visualization", "category": "Data Analytics", "type": "technical", "aliases": ["data visualization", "matplotlib", "seaborn", "plotly"], "order": 44},
    {"canonical": "Machine Learning", "category": "Artificial Intelligence and Machine Learning", "type": "technical", "aliases": ["machine learning", "supervised learning", "regression", "classification"], "order": 55},
    {"canonical": "Scikit-learn", "category": "Artificial Intelligence and Machine Learning", "type": "technical", "aliases": ["scikit-learn", "sklearn"], "order": 56},
    {"canonical": "Deep Learning", "category": "Artificial Intelligence and Machine Learning", "type": "technical", "aliases": ["deep learning", "neural networks"], "order": 65},
    {"canonical": "NLP", "category": "Artificial Intelligence and Machine Learning", "type": "technical", "aliases": ["nlp", "natural language processing", "nltk", "spacy", "tf-idf"], "order": 62},
    {"canonical": "Generative AI", "category": "Artificial Intelligence and Machine Learning", "type": "technical", "aliases": ["generative ai", "llm", "rag", "prompt engineering"], "order": 70},
    {"canonical": "HTML", "category": "Web Development", "type": "technical", "aliases": ["html", "html5"], "order": 14},
    {"canonical": "CSS", "category": "Web Development", "type": "technical", "aliases": ["css", "css3"], "order": 15},
    {"canonical": "React", "category": "Web Development", "type": "technical", "aliases": ["react", "reactjs", "react.js"], "order": 37},
    {"canonical": "Flask", "category": "Web Development", "type": "technical", "aliases": ["flask"], "order": 40},
    {"canonical": "REST APIs", "category": "Web Development", "type": "technical", "aliases": ["rest api", "rest apis", "restful"], "order": 36},
    {"canonical": "Git", "category": "Tools and Technologies", "type": "technical", "aliases": ["git", "github", "version control"], "order": 18},
    {"canonical": "Docker", "category": "Tools and Technologies", "type": "technical", "aliases": ["docker", "containers"], "order": 58},
    {"canonical": "Communication", "category": "Soft Skills", "type": "soft", "aliases": ["communication", "presentation", "storytelling"], "order": 50},
    {"canonical": "Requirement Analysis", "category": "Soft Skills", "type": "soft", "aliases": ["requirement analysis", "requirements gathering", "stakeholder management"], "order": 49},
    {"canonical": "Business Documentation", "category": "Soft Skills", "type": "soft", "aliases": ["business documentation", "technical writing", "documentation"], "order": 52},
    {"canonical": "Problem Solving", "category": "Soft Skills", "type": "soft", "aliases": ["problem solving", "analytical thinking", "critical thinking"], "order": 48},
    {"canonical": "Teamwork", "category": "Soft Skills", "type": "soft", "aliases": ["teamwork", "collaboration"], "order": 51},
]


def extract_text_from_file(file_path: str) -> str:
    ext = os.path.splitext(file_path)[1].lower()
    if ext == ".txt":
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            return f.read().strip()
    if ext == ".docx":
        document = docx.Document(file_path)
        return "\n".join(p.text for p in document.paragraphs if p.text.strip()).strip()
    if ext == ".pdf":
        parts = []
        with fitz.open(file_path) as pdf:
            for page in pdf:
                parts.append(page.get_text("text"))
        return "\n".join(parts).strip()
    raise ValueError("Unsupported file extension")


def infer_proficiency(line: str) -> Tuple[str, float]:
    lower = line.lower()
    if re.search(r"\b(advanced|expert|proficient|production|architected|2\+ years|3\+ years)\b", lower):
        return "Advanced", 0.88
    if re.search(r"\b(built|developed|implemented|analyzed|created|designed|intermediate|hands-on)\b", lower):
        return "Intermediate", 0.78
    return "Beginner", 0.62


def analyze_resume_nlp(raw_text: str) -> Dict:
    lines = [ln.strip() for ln in raw_text.splitlines() if ln.strip()]
    extracted_skills = []

    for item in SKILL_TAXONOMY:
        aliases = sorted(item["aliases"], key=len, reverse=True)
        for alias in aliases:
            pattern = re.compile(rf"(^|[^a-z0-9+]){re.escape(alias)}([^a-z0-9+]|$)", re.IGNORECASE)
            match_line = next((ln for ln in lines if pattern.search(ln)), None)
            if match_line:
                level, conf = infer_proficiency(match_line)
                extracted_skills.append({
                    "skill_name": item["canonical"],
                    "skill_type": item["type"],
                    "category": item["category"],
                    "inferred_level": level,
                    "confidence": conf,
                    "evidence": match_line[:140],
                })
                break

    education = [ln for ln in lines if re.search(r"\b(b\.tech|b\.e\.|bachelor|master|university|college|cgpa|gpa)\b", ln, re.I)][:6]
    projects = [ln for ln in lines if re.search(r"\b(project|built|developed|dashboard|prediction|system)\b", ln, re.I)][:8]
    certifications = [ln for ln in lines if re.search(r"\b(certified|certification|coursera|nptel|edx|freecodecamp)\b", ln, re.I)][:6]
    experience = [ln for ln in lines if re.search(r"\b(intern|internship|analyst|developer|engineer|experience)\b", ln, re.I)][:6]

    return {
        "extracted_skills": extracted_skills,
        "education": education,
        "projects": projects,
        "certifications": certifications,
        "experience": experience,
    }


def analyze_jd_nlp(raw_text: str) -> Dict:
    lines = [ln.strip() for ln in raw_text.splitlines() if ln.strip()]
    current_req = "Mandatory"
    found: Dict[str, Dict] = {}

    for line in lines:
        lower = line.lower()
        if re.match(r"^(preferred|nice to have|bonus|optional|good to have)\b", lower):
            current_req = "Preferred"
        elif re.match(r"^(required|mandatory|must have|requirements|qualifications)\b", lower):
            current_req = "Mandatory"

        req_type = current_req
        if re.search(r"\b(preferred|nice to have|bonus|optional)\b", lower):
            req_type = "Preferred"
        elif re.search(r"\b(mandatory|required|must have|essential)\b", lower):
            req_type = "Mandatory"

        req_level = "Intermediate"
        if re.search(r"\b(advanced|expert|strong command|extensive)\b", lower):
            req_level = "Advanced"
        elif re.search(r"\b(basic|beginner|familiarity|exposure)\b", lower):
            req_level = "Beginner"

        for item in SKILL_TAXONOMY:
            aliases = sorted(item["aliases"], key=len, reverse=True)
            for alias in aliases:
                pattern = re.compile(rf"(^|[^a-z0-9+]){re.escape(alias)}([^a-z0-9+]|$)", re.IGNORECASE)
                if pattern.search(line):
                    if item["canonical"] not in found:
                        found[item["canonical"]] = {
                            "skill_name": item["canonical"],
                            "category": item["category"],
                            "skill_type": item["type"],
                            "requirement_type": req_type,
                            "required_level": req_level,
                        }
                    else:
                        if req_type == "Mandatory":
                            found[item["canonical"]]["requirement_type"] = "Mandatory"
                        if LEVEL_SCORE[req_level] > LEVEL_SCORE[found[item["canonical"]]["required_level"]]:
                            found[item["canonical"]]["required_level"] = req_level
                    break

    education_reqs = [ln for ln in lines if re.search(r"\b(b\.tech|bachelor|master|degree|graduate)\b", ln, re.I)][:5]
    experience_reqs = [ln for ln in lines if re.search(r"\b(year|years|fresher|entry-level|internship)\b", ln, re.I)][:5]

    return {
        "required_skills": list(found.values()),
        "education_requirements": education_reqs,
        "experience_requirements": experience_reqs,
    }


def compute_tfidf_cosine_similarity(text_a: str, text_b: str) -> float:
    if not text_a.strip() or not text_b.strip():
        return 0.0
    vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
    matrix = vectorizer.fit_transform([text_a, text_b])
    sim = cosine_similarity(matrix[0:1], matrix[1:2])[0][0]
    return round(float(sim) * 100, 1)


def compute_skill_gap(student_skills: List[Dict], required_skills: List[Dict], student_text: str = "", job_text: str = "") -> Dict:
    student_map = {s["skill_name"].lower(): s for s in student_skills}
    matched, weak, missing = [], [], []
    total_weight = 0.0
    earned_weight = 0.0

    for req in required_skills:
        weight = 2.0 if req["requirement_type"] == "Mandatory" else 1.0
        total_weight += weight
        req_score = LEVEL_SCORE[req["required_level"]]
        stu = student_map.get(req["skill_name"].lower())

        if not stu:
            missing.append({
                "skill_name": req["skill_name"],
                "category": req["category"],
                "requirement_type": req["requirement_type"],
                "required_level": req["required_level"],
                "student_level": "None",
                "status": "Missing",
                "priority": "High" if req["requirement_type"] == "Mandatory" else "Medium",
            })
        else:
            stu_score = LEVEL_SCORE[stu["proficiency_level"]]
            if stu_score >= req_score:
                earned_weight += weight
                matched.append({
                    "skill_name": req["skill_name"],
                    "category": req["category"],
                    "requirement_type": req["requirement_type"],
                    "required_level": req["required_level"],
                    "student_level": stu["proficiency_level"],
                    "status": "Matched",
                    "priority": "Low",
                })
            else:
                earned_weight += weight * (stu_score / req_score)
                weak.append({
                    "skill_name": req["skill_name"],
                    "category": req["category"],
                    "requirement_type": req["requirement_type"],
                    "required_level": req["required_level"],
                    "student_level": stu["proficiency_level"],
                    "status": "Weak",
                    "priority": "Medium" if req["requirement_type"] == "Mandatory" else "Low",
                })

    match_pct = round((earned_weight / total_weight) * 100, 1) if total_weight > 0 else 0.0
    stu_doc = " ".join(s["skill_name"] for s in student_skills) + " " + student_text
    job_doc = " ".join(r["skill_name"] for r in required_skills) + " " + job_text
    cos_sim = compute_tfidf_cosine_similarity(stu_doc, job_doc)

    return {
        "match_percentage": match_pct,
        "cosine_similarity": cos_sim,
        "matched": matched,
        "weak": weak,
        "missing": missing,
    }
