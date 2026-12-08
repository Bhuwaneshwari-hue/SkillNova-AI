import os
import secrets
from datetime import timedelta

from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_jwt_extended import (
    JWTManager,
    create_access_token,
    get_jwt_identity,
    jwt_required,
)
from werkzeug.security import check_password_hash, generate_password_hash
from werkzeug.utils import secure_filename

from ai_modules.nlp_engine import (
    analyze_jd_nlp,
    analyze_resume_nlp,
    compute_skill_gap,
    extract_text_from_file,
)
from models import (
    CareerRecommendation,
    CareerRole,
    JobDescription,
    JobRequiredSkill,
    LearningResource,
    ProgressRecord,
    Resume,
    ResumeExtractedSkill,
    Roadmap,
    RoadmapTask,
    SkillGapResult,
    StudentCourse,
    StudentProfile,
    StudentSkill,
    User,
    db,
)

load_dotenv()

app = Flask(__name__)


mysql_user = os.getenv("MYSQL_USER", "")
mysql_pass = os.getenv("MYSQL_PASSWORD", "")
mysql_host = os.getenv("MYSQL_HOST", "localhost")
mysql_port = os.getenv("MYSQL_PORT", "3306")
mysql_db = os.getenv("MYSQL_DATABASE", "skillnova_ai")

if mysql_user and mysql_pass:
    app.config["SQLALCHEMY_DATABASE_URI"] = (
        f"mysql+pymysql://{mysql_user}:{mysql_pass}@{mysql_host}:{mysql_port}/{mysql_db}"
        "?ssl_verify_cert=true&ssl_verify_identity=true"
    )
else:
    app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///skillnova_local.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY") or secrets.token_hex(32)
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(hours=24)
app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024  # 5 MB

UPLOAD_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "uploads"))
os.makedirs(UPLOAD_ROOT, exist_ok=True)

CORS(
    app,
    origins=[os.getenv("FRONTEND_ORIGIN", "http://localhost:3000")],
    supports_credentials=True,
)
db.init_app(app)
jwt = JWTManager(app)
with app.app_context():
    db.create_all()

@app.post("/api/auth/register")
def register():
    data = request.get_json() or {}
    full_name = (data.get("fullName") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    confirm = data.get("confirmPassword") or ""

    if not full_name or not email or len(password) < 8 or password != confirm:
        return jsonify({"error": "Invalid registration fields or mismatched passwords."}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"error": "An account with this email already exists."}), 409

    user = User(
        full_name=full_name,
        email=email,
        password_hash=generate_password_hash(password),
    )
    db.session.add(user)
    db.session.flush()

    profile = StudentProfile(
        user_id=user.id,
        college_name=(data.get("collegeName") or "").strip(),
        degree=(data.get("degree") or "").strip(),
        branch=(data.get("branch") or "").strip(),
        current_academic_year=(data.get("currentAcademicYear") or "").strip(),
        graduation_year=data.get("graduationYear"),
    )
    db.session.add(profile)
    db.session.commit()

    token = create_access_token(identity=str(user.id))
    return jsonify({
        "token": token,
        "user": {"id": user.id, "full_name": user.full_name, "email": user.email},
    }), 201


@app.post("/api/auth/login")
def login():
    data = request.get_json() or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    user = User.query.filter_by(email=email).first()
    if not user or not check_password_hash(user.password_hash, password):
        return jsonify({"error": "Invalid email or password."}), 401

    token = create_access_token(identity=str(user.id))
    return jsonify({
        "token": token,
        "user": {"id": user.id, "full_name": user.full_name, "email": user.email},
    })


@app.post("/api/auth/logout")
@jwt_required()
def logout():
    return jsonify({"message": "Logged out successfully."})


@app.get("/api/auth/me")
@jwt_required()
def me():
    user_id = int(get_jwt_identity())
    user = User.query.get_or_404(user_id)
    profile = StudentProfile.query.filter_by(user_id=user_id).first()
    return jsonify({
        "user": {"id": user.id, "full_name": user.full_name, "email": user.email},
        "profile": {
            "college_name": profile.college_name if profile else "",
            "degree": profile.degree if profile else "",
            "branch": profile.branch if profile else "",
            "current_academic_year": profile.current_academic_year if profile else "",
            "graduation_year": profile.graduation_year if profile else None,
            "preferred_job_role": profile.preferred_job_role if profile else "",
            "career_interests": profile.career_interests if profile else "",
        },
    })


@app.route("/api/profile", methods=["GET", "PUT"])
@jwt_required()
def profile_handler():
    user_id = int(get_jwt_identity())
    user = User.query.get_or_404(user_id)
    profile = StudentProfile.query.filter_by(user_id=user_id).first_or_404()

    if request.method == "PUT":
        data = request.get_json() or {}
        if data.get("fullName"):
            user.full_name = data["fullName"].strip()
        profile.college_name = data.get("collegeName", profile.college_name)
        profile.degree = data.get("degree", profile.degree)
        profile.branch = data.get("branch", profile.branch)
        profile.current_academic_year = data.get("currentAcademicYear", profile.current_academic_year)
        profile.graduation_year = data.get("graduationYear", profile.graduation_year)
        profile.career_interests = data.get("careerInterests", profile.career_interests)
        profile.preferred_job_role = data.get("preferredJobRole", profile.preferred_job_role)
        db.session.commit()

    return jsonify({
        "user": {"id": user.id, "full_name": user.full_name, "email": user.email},
        "profile": {
            "college_name": profile.college_name,
            "degree": profile.degree,
            "branch": profile.branch,
            "current_academic_year": profile.current_academic_year,
            "graduation_year": profile.graduation_year,
            "career_interests": profile.career_interests,
            "preferred_job_role": profile.preferred_job_role,
        },
    })


@app.route("/api/skills", methods=["GET", "POST"])
@jwt_required()
def skills_collection():
    user_id = int(get_jwt_identity())
    if request.method == "GET":
        rows = StudentSkill.query.filter_by(user_id=user_id).all()
        return jsonify({
            "skills": [
                {
                    "id": r.id,
                    "skill_name": r.skill_name,
                    "category": r.category,
                    "proficiency_level": r.proficiency_level,
                    "source": r.source,
                }
                for r in rows
            ]
        })

    data = request.get_json() or {}
    skill = StudentSkill(
        user_id=user_id,
        skill_name=data["skillName"].strip(),
        category=data["category"].strip(),
        proficiency_level=data["proficiencyLevel"],
    )
    db.session.add(skill)
    db.session.commit()
    return jsonify({"id": skill.id, "skill_name": skill.skill_name}), 201


@app.route("/api/skills/<int:skill_id>", methods=["PUT", "DELETE"])
@jwt_required()
def skill_item(skill_id: int):
    user_id = int(get_jwt_identity())
    skill = StudentSkill.query.filter_by(id=skill_id, user_id=user_id).first_or_404()
    if request.method == "DELETE":
        db.session.delete(skill)
        db.session.commit()
        return jsonify({"message": "Deleted"})

    data = request.get_json() or {}
    skill.skill_name = data.get("skillName", skill.skill_name)
    skill.category = data.get("category", skill.category)
    skill.proficiency_level = data.get("proficiencyLevel", skill.proficiency_level)
    db.session.commit()
    return jsonify({"message": "Updated"})


@app.post("/api/resume/upload")
@jwt_required()
def upload_resume():
    user_id = int(get_jwt_identity())
    file = request.files.get("resume")
    if not file or not file.filename:
        return jsonify({"error": "Resume file is required."}), 400

    filename = secure_filename(file.filename)
    ext = os.path.splitext(filename)[1].lower()
    if ext not in {".pdf", ".docx"}:
        return jsonify({"error": "Only PDF and DOCX files are supported."}), 400

    user_dir = os.path.abspath(os.path.join(UPLOAD_ROOT, f"user_{user_id}"))
    if not user_dir.startswith(UPLOAD_ROOT + os.sep):
        return jsonify({"error": "Invalid directory path."}), 400
    os.makedirs(user_dir, exist_ok=True)

    target_path = os.path.abspath(os.path.join(user_dir, filename))
    if not target_path.startswith(user_dir + os.sep):
        return jsonify({"error": "Invalid target path."}), 400

    file.save(target_path)
    raw_text = extract_text_from_file(target_path)

    resume = Resume(
        user_id=user_id,
        file_name=filename,
        file_path=target_path,
        file_size=os.path.getsize(target_path),
        file_type=ext.replace(".", "").upper(),
        raw_text=raw_text,
    )
    db.session.add(resume)
    db.session.commit()
    return jsonify({"id": resume.id, "file_name": resume.file_name}), 201


@app.post("/api/resume/analyze")
@jwt_required()
def analyze_resume():
    user_id = int(get_jwt_identity())
    resume = Resume.query.filter_by(user_id=user_id).order_by(Resume.id.desc()).first_or_404()
    result = analyze_resume_nlp(resume.raw_text or "")
    resume.education_json = result["education"]
    resume.projects_json = result["projects"]
    resume.certifications_json = result["certifications"]
    resume.experience_json = result["experience"]

    ResumeExtractedSkill.query.filter_by(resume_id=resume.id, user_id=user_id).delete()
    for sk in result["extracted_skills"]:
        db.session.add(ResumeExtractedSkill(resume_id=resume.id, user_id=user_id, **sk))
    db.session.commit()
    return jsonify(result)
@app.get("/api/resume")
@jwt_required()
def get_resume():
    user_id = int(get_jwt_identity())

    resume = (
        Resume.query
        .filter_by(user_id=user_id)
        .order_by(Resume.id.desc())
        .first()
    )

    if not resume:
        return jsonify({
            "resume": None,
            "extractedSkills": []
        }), 200

    skills = ResumeExtractedSkill.query.filter_by(
        resume_id=resume.id,
        user_id=user_id
    ).order_by(ResumeExtractedSkill.id.asc()).all()

    resume_data = {
        "id": resume.id,
        "file_name": resume.file_name,
        "file_size": resume.file_size,
        "file_type": resume.file_type,
        "created_at": (
            resume.created_at.isoformat()
            if resume.created_at else None
        ),
        "education": resume.education_json or [],
        "projects": resume.projects_json or [],
        "certifications": resume.certifications_json or [],
        "experience": resume.experience_json or []
    }

    extracted_skills = [
        {
            "id": skill.id,
            "skill_name": skill.skill_name,
            "skill_type": skill.skill_type,
            "category": skill.category,
            "inferred_level": skill.inferred_level,
            "confidence": skill.confidence,
            "evidence": skill.evidence,
            "confirmed": skill.confirmed
        }
        for skill in skills
    ]

    return jsonify({
        "resume": resume_data,
        "extractedSkills": extracted_skills
    }), 200


@app.post("/api/resume/confirm")
@jwt_required()
def confirm_resume():
    user_id = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}

    resume_id = data.get("resumeId")

    if not resume_id:
        return jsonify({"error": "Resume ID is required."}), 400

    resume = Resume.query.filter_by(
        id=resume_id,
        user_id=user_id
    ).first()

    if not resume:
        return jsonify({"error": "Resume not found."}), 404

    skills = data.get("skills", [])

    if not isinstance(skills, list):
        return jsonify({"error": "Skills must be a list."}), 400

    # Save the confirmed resume sections.
    resume.education_json = data.get("education", [])
    resume.projects_json = data.get("projects", [])
    resume.certifications_json = data.get("certifications", [])
    resume.experience_json = data.get("experience", [])

    # Remove previous extracted skills for this resume.
    ResumeExtractedSkill.query.filter_by(
        resume_id=resume.id,
        user_id=user_id
    ).delete()

    # Refresh only the skills previously added from a resume.
    StudentSkill.query.filter_by(
        user_id=user_id,
        source="resume"
    ).delete()

    seen_skills = set()

    for item in skills:
        if not isinstance(item, dict):
            continue

        skill_name = str(item.get("skill_name", "")).strip()
        skill_type = item.get("skill_type", "technical")
        category = str(item.get("category", "Other")).strip()
        level = item.get("inferred_level", "Beginner")

        if not skill_name or skill_name.lower() in seen_skills:
            continue

        if skill_type not in ("technical", "soft"):
            skill_type = "technical"

        if level not in ("Beginner", "Intermediate", "Advanced"):
            level = "Beginner"

        seen_skills.add(skill_name.lower())

        extracted_skill = ResumeExtractedSkill(
            resume_id=resume.id,
            user_id=user_id,
            skill_name=skill_name,
            skill_type=skill_type,
            category=category or "Other",
            inferred_level=level,
            confidence=float(item.get("confidence", 0.75) or 0.75),
            evidence=str(item.get("evidence", "")),
            confirmed=True
        )
        db.session.add(extracted_skill)

        # Add the confirmed skill to the student's Skill Assessment profile.
        student_skill = StudentSkill(
            user_id=user_id,
            skill_name=skill_name,
            category=category or "Other",
            proficiency_level=level,
            source="resume",
            verified=True
        )
        db.session.add(student_skill)

    db.session.commit()

    return jsonify({
        "message": "Resume details and confirmed skills saved successfully."
    }), 200


@app.delete("/api/resume")
@jwt_required()
def delete_resume():
    user_id = int(get_jwt_identity())

    resume = (
        Resume.query
        .filter_by(user_id=user_id)
        .order_by(Resume.id.desc())
        .first()
    )

    if not resume:
        return jsonify({"error": "No resume found."}), 404

    # Delete extracted skills belonging to this resume.
    ResumeExtractedSkill.query.filter_by(
        resume_id=resume.id,
        user_id=user_id
    ).delete()

    # Delete the saved file if it still exists.
    if resume.file_path and os.path.isfile(resume.file_path):
        try:
            os.remove(resume.file_path)
        except OSError:
            pass

    db.session.delete(resume)
    db.session.commit()

    return jsonify({
        "message": "Resume deleted successfully."
    }), 200

@app.post("/api/jobs/analyze")
@jwt_required()
def analyze_job():
    user_id = int(get_jwt_identity())

    data = request.form if request.files else (request.get_json(silent=True) or {})
    job_title = str(data.get("jobTitle", "")).strip()
    company_name = str(data.get("companyName", "")).strip()
    raw_text = str(data.get("jobDescription", "")).strip()
    source_type = "paste"

    uploaded_file = request.files.get("file")

    if uploaded_file:
        filename = secure_filename(uploaded_file.filename or "")
        ext = os.path.splitext(filename)[1].lower()

        if ext not in {".pdf", ".docx", ".txt"}:
            return jsonify({
                "error": "Only PDF, DOCX, and TXT files are supported."
            }), 400

        if not job_title:
            job_title = os.path.splitext(filename)[0].replace("_", " ").replace("-", " ")

        temp_name = f"job_{user_id}_{secrets.token_hex(8)}{ext}"
        temp_path = os.path.join(UPLOAD_ROOT, temp_name)

        try:
            uploaded_file.save(temp_path)
            raw_text = extract_text_from_file(temp_path)
            source_type = ext.replace(".", "").upper()
        finally:
            if os.path.exists(temp_path):
                os.remove(temp_path)

    if not job_title:
        return jsonify({"error": "Job Title is required."}), 400

    if not raw_text or len(raw_text) < 25:
        return jsonify({
            "error": "Please provide a full job description (at least 25 characters)."
        }), 400

    parsed = analyze_jd_nlp(raw_text)

    job = JobDescription(
        user_id=user_id,
        job_title=job_title,
        company_name=company_name or "Target Organization",
        raw_text=raw_text,
        source_type=source_type,
        education_requirements=parsed["education_requirements"],
        experience_requirements=parsed["experience_requirements"]
    )

    db.session.add(job)
    db.session.flush()

    for item in parsed["required_skills"]:
        db.session.add(
            JobRequiredSkill(job_id=job.id, **item)
        )

    db.session.commit()

    required_skills = JobRequiredSkill.query.filter_by(
        job_id=job.id
    ).all()

    return jsonify({
        "message": "Job description analyzed and saved successfully.",
        "job": {
            "id": job.id,
            "job_title": job.job_title,
            "company_name": job.company_name,
            "raw_text": job.raw_text,
            "source_type": job.source_type,
            "educationRequirements": job.education_requirements or [],
            "experienceRequirements": job.experience_requirements or []
        },
        "requiredSkills": [
            {
                "id": s.id,
                "skill_name": s.skill_name,
                "category": s.category,
                "skill_type": s.skill_type,
                "requirement_type": s.requirement_type,
                "required_level": s.required_level
            }
            for s in required_skills
        ]
    }), 201
@app.get("/api/jobs")
@jwt_required()
def get_jobs():
    user_id = int(get_jwt_identity())

    jobs = JobDescription.query.filter_by(
        user_id=user_id
    ).order_by(JobDescription.created_at.desc()).all()

    result = []

    for job in jobs:
        skills = JobRequiredSkill.query.filter_by(
            job_id=job.id
        ).all()

        result.append({
            "id": job.id,
            "jobTitle": job.job_title,
            "companyName": job.company_name,
            "rawText": job.raw_text,
            "requiredSkills": [
                {
                    "id": s.id,
                    "skill_name": s.skill_name,
                    "category": s.category,
                    "skill_type": s.skill_type,
                    "requirement_type": s.requirement_type,
                    "required_level": s.required_level
                }
                for s in skills
            ]
        })

    return jsonify({"jobs": result}), 200

@app.post("/api/skill-gap/analyze")
@jwt_required()
def analyze_gap():
    user_id = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}
    job_id = data.get("jobId")

    if not job_id:
        return jsonify({
            "error": "Please select a job description."
        }), 400

    job = JobDescription.query.filter_by(
        id=job_id,
        user_id=user_id
    ).first()

    if not job:
        return jsonify({
            "error": "Selected job description not found."
        }), 404

    required_records = JobRequiredSkill.query.filter_by(
        job_id=job.id
    ).all()

    if not required_records:
        return jsonify({
            "error": "This job has no extracted skills to compare."
        }), 400

    student_records = StudentSkill.query.filter_by(
        user_id=user_id
    ).all()

    student_skills = [
        {
            "skill_name": s.skill_name,
            "category": s.category,
            "proficiency_level": s.proficiency_level
        }
        for s in student_records
    ]

    required_skills = [
        {
            "skill_name": s.skill_name,
            "category": s.category,
            "skill_type": s.skill_type,
            "requirement_type": s.requirement_type,
            "required_level": s.required_level
        }
        for s in required_records
    ]

    resume = (
        Resume.query
        .filter_by(user_id=user_id)
        .order_by(Resume.id.desc())
        .first()
    )

    gap = compute_skill_gap(
        student_skills,
        required_skills,
        student_text=resume.raw_text if resume else "",
        job_text=job.raw_text or ""
    )

    # Prepare category-wise comparison for the radar chart.
    level_score = {
        "None": 0,
        "Beginner": 1,
        "Intermediate": 2,
        "Advanced": 3
    }

    student_map = {
        s["skill_name"].lower(): s["proficiency_level"]
        for s in student_skills
    }

    categories = {}

    for required in required_skills:
        category = required["category"] or "Other"

        if category not in categories:
            categories[category] = {
                "student_total": 0,
                "required_total": 0,
                "count": 0
            }

        current_level = student_map.get(
            required["skill_name"].lower(),
            "None"
        )

        categories[category]["student_total"] += level_score[current_level]
        categories[category]["required_total"] += level_score[
            required["required_level"]
        ]
        categories[category]["count"] += 1

    category_breakdown = []

    for category, values in categories.items():
        count = values["count"]

        category_breakdown.append({
            "category": category,
            "shortCategory": category[:15],
            "studentScore": round(
                values["student_total"] / (count * 3) * 100, 1
            ),
            "requiredScore": round(
                values["required_total"] / (count * 3) * 100, 1
            )
        })

    record = SkillGapResult(
        user_id=user_id,
        job_id=job.id,
        match_percentage=gap["match_percentage"],
        cosine_similarity=gap["cosine_similarity"],
        matched_skills_json=gap["matched"],
        weak_skills_json=gap["weak"],
        missing_skills_json=gap["missing"],
        category_breakdown_json=category_breakdown
    )

    db.session.add(record)
    db.session.commit()

    return jsonify({
        "message": "Skill gap analysis completed successfully.",
        "gapResult": {
            "id": record.id,
            "jobId": job.id,
            "jobTitle": job.job_title,
            "companyName": job.company_name,
            "matchPercentage": gap["match_percentage"],
            "cosineSimilarity": gap["cosine_similarity"],
            "matched": gap["matched"],
            "weak": gap["weak"],
            "missing": gap["missing"],
            "categoryBreakdown": category_breakdown
        }
    }), 201
@app.get("/api/skill-gap")
@jwt_required()
def get_skill_gaps():
    user_id = int(get_jwt_identity())

    results = (
        SkillGapResult.query
        .filter_by(user_id=user_id)
        .order_by(SkillGapResult.id.desc())
        .all()
    )

    response = []

    for result in results:
        job = JobDescription.query.filter_by(
            id=result.job_id,
            user_id=user_id
        ).first()

        if not job:
            continue

        response.append({
            "id": result.id,
            "jobId": result.job_id,
            "jobTitle": job.job_title,
            "companyName": job.company_name,
            "matchPercentage": result.match_percentage,
            "cosineSimilarity": result.cosine_similarity,
            "matched": result.matched_skills_json or [],
            "weak": result.weak_skills_json or [],
            "missing": result.missing_skills_json or [],
            "categoryBreakdown": result.category_breakdown_json or [],
            "createdAt": (
                result.created_at.isoformat()
                if result.created_at else None
            )
        })

    return jsonify({"results": response}), 200
@app.get("/api/careers")
@jwt_required()
def get_careers():
    user_id = int(get_jwt_identity())

    roles = CareerRole.query.order_by(CareerRole.id.asc()).all()
    student_skills = StudentSkill.query.filter_by(user_id=user_id).all()
    profile = StudentProfile.query.filter_by(user_id=user_id).first()

    saved = CareerRecommendation.query.filter_by(
        user_id=user_id
    ).all()

    saved_by_role = {item.career_role_id: item for item in saved}

    student_skill_data = [
        {
            "skill_name": skill.skill_name,
            "proficiency_level": skill.proficiency_level
        }
        for skill in student_skills
    ]

    profile_text = ""
    if profile:
        profile_text = " ".join([
            profile.career_interests or "",
            profile.branch or "",
            profile.degree or ""
        ])

    careers = []

    for role in roles:
        raw_skills = role.required_skills_json or []

        required_skills = [
            {
                "skill_name": item.get("skill", ""),
                "category": item.get("category", "General"),
                "skill_type": (
                    "soft" if item.get("category") == "Soft Skills"
                    else "technical"
                ),
                "requirement_type": item.get("weight", "Mandatory"),
                "required_level": item.get("level", "Beginner")
            }
            for item in raw_skills
        ]

        gap = compute_skill_gap(
            student_skill_data,
            required_skills,
            student_text=profile_text,
            job_text=role.role_name + " " + role.description
        )

        saved_item = saved_by_role.get(role.id)

        careers.append({
            "id": role.id,
            "roleName": role.role_name,
            "description": role.description,
            "targetIndustries": role.target_industries,
            "avgEntrySalary": role.avg_entry_salary,
            "recommendedDegrees": role.recommended_degrees,
            "requiredSkills": required_skills,
            "matchPercentage": (
                saved_item.match_percentage if saved_item
                else gap["match_percentage"]
            ),
            "cosineSimilarity": (
                saved_item.cosine_similarity if saved_item
                else gap["cosine_similarity"]
            ),
            "matchedSkills": (
                saved_item.matched_skills_json if saved_item
                else gap["matched"]
            ),
            "weakSkills": (
                saved_item.weak_skills_json if saved_item
                else gap["weak"]
            ),
            "missingSkills": (
                saved_item.missing_skills_json if saved_item
                else gap["missing"]
            ),
            "isSelected": saved_item.is_selected if saved_item else False
        })

    careers.sort(
        key=lambda item: item["matchPercentage"],
        reverse=True
    )

    return jsonify({"careers": careers}), 200

@app.post("/api/careers/recommend")
@jwt_required()
def recommend_careers():
    user_id = int(get_jwt_identity())

    roles = CareerRole.query.order_by(CareerRole.id.asc()).all()
    student_skills = StudentSkill.query.filter_by(user_id=user_id).all()
    profile = StudentProfile.query.filter_by(user_id=user_id).first()
    resume = Resume.query.filter_by(user_id=user_id).order_by(
        Resume.id.desc()
    ).first()

    if not roles:
        return jsonify({
            "error": "No career roles found in the database."
        }), 404

    student_skill_data = [
        {
            "skill_name": skill.skill_name,
            "proficiency_level": skill.proficiency_level
        }
        for skill in student_skills
    ]

    profile_text = ""
    if profile:
        profile_text = " ".join([
            profile.career_interests or "",
            profile.branch or "",
            profile.degree or "",
            resume.raw_text if resume else ""
        ])

    existing_selected = CareerRecommendation.query.filter_by(
        user_id=user_id,
        is_selected=True
    ).first()

    CareerRecommendation.query.filter_by(
        user_id=user_id
    ).delete(synchronize_session=False)

    computed = []

    for role in roles:
        raw_skills = role.required_skills_json or []

        required_skills = [
            {
                "skill_name": item.get("skill", ""),
                "category": item.get("category", "General"),
                "skill_type": (
                    "soft" if item.get("category") == "Soft Skills"
                    else "technical"
                ),
                "requirement_type": item.get("weight", "Mandatory"),
                "required_level": item.get("level", "Beginner")
            }
            for item in raw_skills
        ]

        gap = compute_skill_gap(
            student_skill_data,
            required_skills,
            student_text=profile_text,
            job_text=role.role_name + " " + role.description
        )

        alignment_boost = 0
        interest_text = (
            (profile.career_interests or "") + " " +
            (profile.branch or "")
        ).lower() if profile else ""

        if role.role_name.lower() in interest_text:
            alignment_boost += 5

        if "data" in role.role_name.lower() and "data" in interest_text:
            alignment_boost += 3

        final_match = min(
            100,
            round(gap["match_percentage"] + alignment_boost, 1)
        )

        is_selected = (
            existing_selected.career_role_id == role.id
            if existing_selected
            else (
                profile.preferred_job_role == role.role_name
                if profile else False
            )
        )

        recommendation = CareerRecommendation(
            user_id=user_id,
            career_role_id=role.id,
            match_percentage=final_match,
            cosine_similarity=gap["cosine_similarity"],
            matched_skills_json=gap["matched"],
            weak_skills_json=gap["weak"],
            missing_skills_json=gap["missing"],
            is_selected=is_selected
        )

        db.session.add(recommendation)

        computed.append({
            "id": role.id,
            "roleName": role.role_name,
            "description": role.description,
            "targetIndustries": role.target_industries,
            "avgEntrySalary": role.avg_entry_salary,
            "recommendedDegrees": role.recommended_degrees,
            "requiredSkills": required_skills,
            "matchPercentage": final_match,
            "cosineSimilarity": gap["cosine_similarity"],
            "matchedSkills": gap["matched"],
            "weakSkills": gap["weak"],
            "missingSkills": gap["missing"],
            "isSelected": bool(is_selected)
        })

    db.session.commit()

    computed.sort(
        key=lambda item: item["matchPercentage"],
        reverse=True
    )

    return jsonify({
        "message": "AI career recommendations updated.",
        "careers": computed
    }), 200

@app.get("/api/dashboard")
@jwt_required()
def dashboard():
    user_id = int(get_jwt_identity())

    user = User.query.get_or_404(user_id)
    profile = StudentProfile.query.filter_by(user_id=user_id).first()

    # Student skills
    skills = StudentSkill.query.filter_by(user_id=user_id).all()

    # Latest resume
    resume = (
        Resume.query
        .filter_by(user_id=user_id)
        .order_by(Resume.id.desc())
        .first()
    )

    # Jobs analyzed by this student
    jobs = (
        JobDescription.query
        .filter_by(user_id=user_id)
        .order_by(JobDescription.id.desc())
        .all()
    )

    # Latest skill-gap result
    latest_gap = (
        SkillGapResult.query
        .filter_by(user_id=user_id)
        .order_by(SkillGapResult.id.desc())
        .first()
    )

    # Selected career
    selected_recommendation = (
        CareerRecommendation.query
        .filter_by(user_id=user_id, is_selected=True)
        .order_by(CareerRecommendation.id.desc())
        .first()
    )

    selected_career = "Not selected yet"

    if selected_recommendation:
        career_role = CareerRole.query.get(
            selected_recommendation.career_role_id
        )
        if career_role:
            selected_career = career_role.role_name
    elif profile and profile.preferred_job_role:
        selected_career = profile.preferred_job_role

    # Latest roadmap and tasks
    roadmap = (
        Roadmap.query
        .filter_by(user_id=user_id)
        .order_by(Roadmap.id.desc())
        .first()
    )

    roadmap_tasks = []

    if roadmap:
        roadmap_tasks = (
            RoadmapTask.query
            .filter_by(roadmap_id=roadmap.id)
            .order_by(RoadmapTask.phase_number)
            .all()
        )

    completed_phases = sum(
        1 for task in roadmap_tasks if task.status == "completed"
    )

    remaining_tasks = sum(
        1 for task in roadmap_tasks if task.status != "completed"
    )

    roadmap_percentage = (
        (completed_phases / len(roadmap_tasks)) * 100
        if roadmap_tasks else 0
    )

    # Course and activity counts
    completed_courses = StudentCourse.query.filter_by(
        user_id=user_id,
        status="completed"
    ).count()

    progress_count = ProgressRecord.query.filter_by(
        user_id=user_id
    ).count()

    # Skill-gap information
    matched_skills = []
    weak_skills = []
    missing_skills = []
    category_breakdown = []
    job_match_percentage = 0

    if latest_gap:
        matched_skills = latest_gap.matched_skills_json or []
        weak_skills = latest_gap.weak_skills_json or []
        missing_skills = latest_gap.missing_skills_json or []
        category_breakdown = latest_gap.category_breakdown_json or []
        job_match_percentage = latest_gap.match_percentage

    total_required_skills = (
        len(matched_skills) +
        len(weak_skills) +
        len(missing_skills)
    )

    # Career readiness score
    skill_coverage_score = min(100, len(skills) * 10)
    activity_score = min(
        100,
        completed_courses * 25 + progress_count * 10
    )

    career_readiness_score = round(
        job_match_percentage * 0.45 +
        roadmap_percentage * 0.25 +
        skill_coverage_score * 0.15 +
        activity_score * 0.15,
        1
    )

    # Skill distribution
    distribution = {}

    for skill in skills:
        category = skill.category or "Other"
        distribution[category] = distribution.get(category, 0) + 1

    skill_distribution = [
        {"category": category, "count": count}
        for category, count in distribution.items()
    ]

    # Job information
    selected_job_title = "No Job Description Analyzed"
    selected_company = ""

    if jobs:
        selected_job_title = jobs[0].job_title
        selected_company = jobs[0].company_name or ""

    # Recommended next steps
    next_steps = []

    if len(skills) < 3:
        next_steps.append({
            "title": "Complete your Skill Assessment",
            "actionPath": "/skills",
            "description": "Add your technical and soft skills."
        })

    if not resume:
        next_steps.append({
            "title": "Upload & Analyze your Resume",
            "actionPath": "/resume",
            "description": "Upload your resume to extract skills and projects."
        })

    if not jobs:
        next_steps.append({
            "title": "Analyze a Target Job Description",
            "actionPath": "/jobs",
            "description": "Analyze a job description to understand its required skills."
        })

    if not latest_gap and jobs:
        next_steps.append({
            "title": "Run AI Skill Gap Analysis",
            "actionPath": "/skill-gap",
            "description": "Compare your skills with job requirements."
        })

    if not roadmap_tasks:
        next_steps.append({
            "title": "Generate your Personalized AI Roadmap",
            "actionPath": "/roadmap",
            "description": "Create a learning roadmap for your target career."
        })
    elif remaining_tasks > 0:
        next_task = next(
            (task for task in roadmap_tasks if task.status != "completed"),
            None
        )

        if next_task:
            next_steps.append({
                "title": f"Complete Phase {next_task.phase_number}: {next_task.skill_name}",
                "actionPath": "/roadmap",
                "description": next_task.learning_objectives
            })

    # Response data
    return jsonify({
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email
        },
        "profile": {
            "college_name": profile.college_name if profile else "",
            "degree": profile.degree if profile else "",
            "branch": profile.branch if profile else "",
            "current_academic_year": profile.current_academic_year if profile else "",
            "graduation_year": profile.graduation_year if profile else None
        },
        "selectedCareer": selected_career,
        "selectedJobTitle": selected_job_title,
        "selectedCompany": selected_company,
        "metrics": {
            "totalUserSkills": len(skills),
            "totalRequiredSkills": total_required_skills,
            "matchedCount": len(matched_skills),
            "weakCount": len(weak_skills),
            "missingCount": len(missing_skills),
            "jobMatchPercentage": round(job_match_percentage, 1),
            "careerReadinessScore": career_readiness_score,
            "completedPhases": completed_phases,
            "totalPhases": len(roadmap_tasks),
            "remainingTasks": remaining_tasks,
            "completedCoursesCount": completed_courses,
            "roadmapProgressPercentage": round(roadmap_percentage, 1)
        },
        "matchedSkills": matched_skills,
        "weakSkills": weak_skills,
        "missingSkills": missing_skills,
        "categoryBreakdown": category_breakdown,
        "skillDistribution": skill_distribution,
        "roadmap": {
            "id": roadmap.id,
            "target_role": roadmap.target_role,
            "title": roadmap.title,
            "total_weeks": roadmap.total_weeks
        } if roadmap else None,
        "roadmapTasks": [
            {
                "id": task.id,
                "phase_number": task.phase_number,
                "skill_name": task.skill_name,
                "learning_objectives": task.learning_objectives,
                "priority": task.priority,
                "estimated_duration": task.estimated_duration,
                "status": task.status,
                "resources": task.resources_json or [],
                "exercises": task.exercises_json or [],
                "projects": task.projects_json or []
            }
            for task in roadmap_tasks
        ],
        "nextSteps": next_steps[:4],
        "hasResume": bool(resume),
        "jobsCount": len(jobs)
    })
if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.getenv("FLASK_PORT", 5000)),
        debug=False
    )
