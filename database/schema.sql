-- SkillNova AI — MySQL 8.0+ Relational Database Schema
CREATE DATABASE IF NOT EXISTS skillnova_ai CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE skillnova_ai;

-- 1. users
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(190) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    avatar_url TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. student_profiles
CREATE TABLE IF NOT EXISTS student_profiles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    college_name VARCHAR(200) NOT NULL DEFAULT '',
    degree VARCHAR(100) NOT NULL DEFAULT '',
    branch VARCHAR(120) NOT NULL DEFAULT '',
    current_academic_year VARCHAR(50) NOT NULL DEFAULT '',
    graduation_year INT NULL,
    career_interests TEXT NULL,
    preferred_job_role VARCHAR(120) NULL,
    bio TEXT NULL,
    email_notifications TINYINT(1) DEFAULT 1,
    weekly_digest TINYINT(1) DEFAULT 1,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_profile_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. student_skills
CREATE TABLE IF NOT EXISTS student_skills (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    skill_name VARCHAR(120) NOT NULL,
    category VARCHAR(120) NOT NULL,
    proficiency_level ENUM('Beginner', 'Intermediate', 'Advanced') NOT NULL,
    source VARCHAR(50) NOT NULL DEFAULT 'manual',
    verified TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_user_skill (user_id, skill_name),
    CONSTRAINT fk_skill_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 4. resumes
CREATE TABLE IF NOT EXISTS resumes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size INT NOT NULL,
    file_type VARCHAR(20) NOT NULL,
    raw_text LONGTEXT NULL,
    education_json JSON NULL,
    projects_json JSON NULL,
    certifications_json JSON NULL,
    experience_json JSON NULL,
    analyzed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_resume_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 5. resume_extracted_skills
CREATE TABLE IF NOT EXISTS resume_extracted_skills (
    id INT AUTO_INCREMENT PRIMARY KEY,
    resume_id INT NOT NULL,
    user_id INT NOT NULL,
    skill_name VARCHAR(120) NOT NULL,
    skill_type ENUM('technical', 'soft') NOT NULL,
    category VARCHAR(120) NOT NULL,
    inferred_level ENUM('Beginner', 'Intermediate', 'Advanced') NOT NULL,
    confidence DECIMAL(4,2) DEFAULT 0.75,
    evidence TEXT NULL,
    confirmed TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_res_skill_resume FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE,
    CONSTRAINT fk_res_skill_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 6. job_descriptions
CREATE TABLE IF NOT EXISTS job_descriptions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    job_title VARCHAR(180) NOT NULL,
    company_name VARCHAR(180) NOT NULL DEFAULT '',
    raw_text LONGTEXT NOT NULL,
    source_type VARCHAR(20) NOT NULL DEFAULT 'paste',
    education_requirements JSON NULL,
    experience_requirements JSON NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_job_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 7. job_required_skills
CREATE TABLE IF NOT EXISTS job_required_skills (
    id INT AUTO_INCREMENT PRIMARY KEY,
    job_id INT NOT NULL,
    skill_name VARCHAR(120) NOT NULL,
    category VARCHAR(120) NOT NULL,
    skill_type ENUM('technical', 'soft') NOT NULL,
    requirement_type ENUM('Mandatory', 'Preferred') NOT NULL,
    required_level ENUM('Beginner', 'Intermediate', 'Advanced') NOT NULL,
    CONSTRAINT fk_jrs_job FOREIGN KEY (job_id) REFERENCES job_descriptions(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 8. skill_gap_results
CREATE TABLE IF NOT EXISTS skill_gap_results (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    job_id INT NOT NULL,
    match_percentage DECIMAL(5,2) NOT NULL,
    cosine_similarity DECIMAL(5,2) NOT NULL,
    matched_skills_json JSON NOT NULL,
    weak_skills_json JSON NOT NULL,
    missing_skills_json JSON NOT NULL,
    category_breakdown_json JSON NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_gap_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_gap_job FOREIGN KEY (job_id) REFERENCES job_descriptions(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 9. career_roles
CREATE TABLE IF NOT EXISTS career_roles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    role_name VARCHAR(150) NOT NULL UNIQUE,
    description TEXT NOT NULL,
    required_skills_json JSON NOT NULL,
    target_industries VARCHAR(255) NOT NULL,
    avg_entry_salary VARCHAR(100) NOT NULL,
    recommended_degrees VARCHAR(255) NOT NULL
) ENGINE=InnoDB;

-- 10. career_recommendations
CREATE TABLE IF NOT EXISTS career_recommendations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    career_role_id INT NOT NULL,
    match_percentage DECIMAL(5,2) NOT NULL,
    cosine_similarity DECIMAL(5,2) NOT NULL,
    matched_skills_json JSON NOT NULL,
    weak_skills_json JSON NOT NULL,
    missing_skills_json JSON NOT NULL,
    is_selected TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_crec_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_crec_role FOREIGN KEY (career_role_id) REFERENCES career_roles(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 11. roadmaps
CREATE TABLE IF NOT EXISTS roadmaps (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    target_role VARCHAR(150) NOT NULL,
    job_id INT NULL,
    gap_result_id INT NULL,
    title VARCHAR(200) NOT NULL,
    total_weeks INT NOT NULL DEFAULT 8,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_roadmap_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_roadmap_job FOREIGN KEY (job_id) REFERENCES job_descriptions(id) ON DELETE SET NULL,
    CONSTRAINT fk_roadmap_gap FOREIGN KEY (gap_result_id) REFERENCES skill_gap_results(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 12. roadmap_tasks
CREATE TABLE IF NOT EXISTS roadmap_tasks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    roadmap_id INT NOT NULL,
    phase_number INT NOT NULL,
    skill_name VARCHAR(150) NOT NULL,
    learning_objectives TEXT NOT NULL,
    priority ENUM('High', 'Medium', 'Low') NOT NULL,
    estimated_duration VARCHAR(60) NOT NULL,
    resources_json JSON NOT NULL,
    exercises_json JSON NOT NULL,
    projects_json JSON NOT NULL,
    status ENUM('pending', 'in_progress', 'completed') NOT NULL DEFAULT 'pending',
    completed_at TIMESTAMP NULL,
    CONSTRAINT fk_rtask_roadmap FOREIGN KEY (roadmap_id) REFERENCES roadmaps(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 13. learning_resources
CREATE TABLE IF NOT EXISTS learning_resources (
    id INT AUTO_INCREMENT PRIMARY KEY,
    course_name VARCHAR(200) NOT NULL,
    platform VARCHAR(100) NOT NULL,
    related_skill VARCHAR(120) NOT NULL,
    course_level ENUM('Beginner', 'Intermediate', 'Advanced') NOT NULL,
    pricing_type ENUM('Free', 'Paid', 'Free / Audit') NOT NULL,
    description TEXT NOT NULL,
    course_url VARCHAR(500) NOT NULL,
    duration VARCHAR(60) NOT NULL DEFAULT '4-6 weeks',
    UNIQUE KEY uq_course_platform (course_name, platform)
) ENGINE=InnoDB;

-- 14. student_courses
CREATE TABLE IF NOT EXISTS student_courses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    resource_id INT NOT NULL,
    status ENUM('saved', 'in_progress', 'completed') NOT NULL DEFAULT 'saved',
    progress_percent INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_user_course (user_id, resource_id),
    CONSTRAINT fk_sc_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_sc_res FOREIGN KEY (resource_id) REFERENCES learning_resources(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 15. progress_records
CREATE TABLE IF NOT EXISTS progress_records (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    activity_type VARCHAR(80) NOT NULL,
    title VARCHAR(255) NOT NULL,
    skill_name VARCHAR(120) DEFAULT '',
    hours_spent DECIMAL(5,2) NOT NULL DEFAULT 1.00,
    status VARCHAR(50) NOT NULL DEFAULT 'completed',
    notes TEXT NULL,
    recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_prog_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
