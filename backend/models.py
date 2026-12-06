from datetime import datetime
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    full_name = db.Column(db.String(150), nullable=False)
    email = db.Column(db.String(190), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    avatar_url = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    profile = db.relationship("StudentProfile", backref="user", uselist=False, cascade="all, delete-orphan")


class StudentProfile(db.Model):
    __tablename__ = "student_profiles"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    college_name = db.Column(db.String(200), default="", nullable=False)
    degree = db.Column(db.String(100), default="", nullable=False)
    branch = db.Column(db.String(120), default="", nullable=False)
    current_academic_year = db.Column(db.String(50), default="", nullable=False)
    graduation_year = db.Column(db.Integer, nullable=True)
    career_interests = db.Column(db.Text, default="")
    preferred_job_role = db.Column(db.String(120), default="")
    bio = db.Column(db.Text, default="")
    email_notifications = db.Column(db.Boolean, default=True)
    weekly_digest = db.Column(db.Boolean, default=True)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class StudentSkill(db.Model):
    __tablename__ = "student_skills"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    skill_name = db.Column(db.String(120), nullable=False)
    category = db.Column(db.String(120), nullable=False)
    proficiency_level = db.Column(db.Enum("Beginner", "Intermediate", "Advanced"), nullable=False)
    source = db.Column(db.String(50), default="manual", nullable=False)
    verified = db.Column(db.Boolean, default=True, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class Resume(db.Model):
    __tablename__ = "resumes"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    file_name = db.Column(db.String(255), nullable=False)
    file_path = db.Column(db.String(500), nullable=False)
    file_size = db.Column(db.Integer, nullable=False)
    file_type = db.Column(db.String(20), nullable=False)
    raw_text = db.Column(db.Text, default="")
    education_json = db.Column(db.JSON, default=list)
    projects_json = db.Column(db.JSON, default=list)
    certifications_json = db.Column(db.JSON, default=list)
    experience_json = db.Column(db.JSON, default=list)
    analyzed_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class ResumeExtractedSkill(db.Model):
    __tablename__ = "resume_extracted_skills"

    id = db.Column(db.Integer, primary_key=True)
    resume_id = db.Column(db.Integer, db.ForeignKey("resumes.id", ondelete="CASCADE"), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    skill_name = db.Column(db.String(120), nullable=False)
    skill_type = db.Column(db.Enum("technical", "soft"), nullable=False)
    category = db.Column(db.String(120), nullable=False)
    inferred_level = db.Column(db.Enum("Beginner", "Intermediate", "Advanced"), nullable=False)
    confidence = db.Column(db.Float, default=0.75)
    evidence = db.Column(db.Text, default="")
    confirmed = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class JobDescription(db.Model):
    __tablename__ = "job_descriptions"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    job_title = db.Column(db.String(180), nullable=False)
    company_name = db.Column(db.String(180), default="")
    raw_text = db.Column(db.Text, nullable=False)
    source_type = db.Column(db.String(20), default="paste")
    education_requirements = db.Column(db.JSON, default=list)
    experience_requirements = db.Column(db.JSON, default=list)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class JobRequiredSkill(db.Model):
    __tablename__ = "job_required_skills"

    id = db.Column(db.Integer, primary_key=True)
    job_id = db.Column(db.Integer, db.ForeignKey("job_descriptions.id", ondelete="CASCADE"), nullable=False)
    skill_name = db.Column(db.String(120), nullable=False)
    category = db.Column(db.String(120), nullable=False)
    skill_type = db.Column(db.Enum("technical", "soft"), nullable=False)
    requirement_type = db.Column(db.Enum("Mandatory", "Preferred"), nullable=False)
    required_level = db.Column(db.Enum("Beginner", "Intermediate", "Advanced"), nullable=False)


class SkillGapResult(db.Model):
    __tablename__ = "skill_gap_results"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    job_id = db.Column(db.Integer, db.ForeignKey("job_descriptions.id", ondelete="CASCADE"), nullable=False)
    match_percentage = db.Column(db.Float, nullable=False)
    cosine_similarity = db.Column(db.Float, nullable=False)
    matched_skills_json = db.Column(db.JSON, nullable=False)
    weak_skills_json = db.Column(db.JSON, nullable=False)
    missing_skills_json = db.Column(db.JSON, nullable=False)
    category_breakdown_json = db.Column(db.JSON, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class CareerRole(db.Model):
    __tablename__ = "career_roles"

    id = db.Column(db.Integer, primary_key=True)
    role_name = db.Column(db.String(150), unique=True, nullable=False)
    description = db.Column(db.Text, nullable=False)
    required_skills_json = db.Column(db.JSON, nullable=False)
    target_industries = db.Column(db.String(255), nullable=False)
    avg_entry_salary = db.Column(db.String(100), nullable=False)
    recommended_degrees = db.Column(db.String(255), nullable=False)


class CareerRecommendation(db.Model):
    __tablename__ = "career_recommendations"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    career_role_id = db.Column(db.Integer, db.ForeignKey("career_roles.id", ondelete="CASCADE"), nullable=False)
    match_percentage = db.Column(db.Float, nullable=False)
    cosine_similarity = db.Column(db.Float, nullable=False)
    matched_skills_json = db.Column(db.JSON, nullable=False)
    weak_skills_json = db.Column(db.JSON, nullable=False)
    missing_skills_json = db.Column(db.JSON, nullable=False)
    is_selected = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class Roadmap(db.Model):
    __tablename__ = "roadmaps"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    target_role = db.Column(db.String(150), nullable=False)
    job_id = db.Column(db.Integer, db.ForeignKey("job_descriptions.id", ondelete="SET NULL"), nullable=True)
    gap_result_id = db.Column(db.Integer, db.ForeignKey("skill_gap_results.id", ondelete="SET NULL"), nullable=True)
    title = db.Column(db.String(200), nullable=False)
    total_weeks = db.Column(db.Integer, default=8)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class RoadmapTask(db.Model):
    __tablename__ = "roadmap_tasks"

    id = db.Column(db.Integer, primary_key=True)
    roadmap_id = db.Column(db.Integer, db.ForeignKey("roadmaps.id", ondelete="CASCADE"), nullable=False)
    phase_number = db.Column(db.Integer, nullable=False)
    skill_name = db.Column(db.String(150), nullable=False)
    learning_objectives = db.Column(db.Text, nullable=False)
    priority = db.Column(db.Enum("High", "Medium", "Low"), nullable=False)
    estimated_duration = db.Column(db.String(60), nullable=False)
    resources_json = db.Column(db.JSON, nullable=False)
    exercises_json = db.Column(db.JSON, nullable=False)
    projects_json = db.Column(db.JSON, nullable=False)
    status = db.Column(db.Enum("pending", "in_progress", "completed"), default="pending", nullable=False)
    completed_at = db.Column(db.DateTime, nullable=True)


class LearningResource(db.Model):
    __tablename__ = "learning_resources"

    id = db.Column(db.Integer, primary_key=True)
    course_name = db.Column(db.String(200), nullable=False)
    platform = db.Column(db.String(100), nullable=False)
    related_skill = db.Column(db.String(120), nullable=False)
    course_level = db.Column(db.Enum("Beginner", "Intermediate", "Advanced"), nullable=False)
    pricing_type = db.Column(db.Enum("Free", "Paid", "Free / Audit"), nullable=False)
    description = db.Column(db.Text, nullable=False)
    course_url = db.Column(db.String(500), nullable=False)
    duration = db.Column(db.String(60), default="4-6 weeks")


class StudentCourse(db.Model):
    __tablename__ = "student_courses"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    resource_id = db.Column(db.Integer, db.ForeignKey("learning_resources.id", ondelete="CASCADE"), nullable=False)
    status = db.Column(db.Enum("saved", "in_progress", "completed"), default="saved", nullable=False)
    progress_percent = db.Column(db.Integer, default=0, nullable=False)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class ProgressRecord(db.Model):
    __tablename__ = "progress_records"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    activity_type = db.Column(db.String(80), nullable=False)
    title = db.Column(db.String(255), nullable=False)
    skill_name = db.Column(db.String(120), default="")
    hours_spent = db.Column(db.Float, default=1.0, nullable=False)
    status = db.Column(db.String(50), default="completed", nullable=False)
    notes = db.Column(db.Text, default="")
    recorded_at = db.Column(db.DateTime, default=datetime.utcnow)
