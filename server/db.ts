import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'skillnova.db');
export const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      avatar_url TEXT DEFAULT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      reset_token TEXT NOT NULL UNIQUE,
      expires_at DATETIME NOT NULL,
      used INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS student_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      college_name TEXT NOT NULL DEFAULT '',
      degree TEXT NOT NULL DEFAULT '',
      branch TEXT NOT NULL DEFAULT '',
      current_academic_year TEXT NOT NULL DEFAULT '',
      graduation_year INTEGER DEFAULT NULL,
      career_interests TEXT NOT NULL DEFAULT '',
      preferred_job_role TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      email_notifications INTEGER DEFAULT 1,
      weekly_digest INTEGER DEFAULT 1,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS student_skills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      skill_name TEXT NOT NULL,
      category TEXT NOT NULL,
      proficiency_level TEXT NOT NULL CHECK (proficiency_level IN ('Beginner', 'Intermediate', 'Advanced')),
      source TEXT NOT NULL DEFAULT 'manual',
      verified INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, skill_name),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS resumes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      file_name TEXT NOT NULL,
      file_path TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      file_type TEXT NOT NULL,
      raw_text TEXT DEFAULT '',
      education_json TEXT DEFAULT '[]',
      projects_json TEXT DEFAULT '[]',
      certifications_json TEXT DEFAULT '[]',
      experience_json TEXT DEFAULT '[]',
      analyzed_at DATETIME DEFAULT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS resume_extracted_skills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      resume_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      skill_name TEXT NOT NULL,
      skill_type TEXT NOT NULL CHECK (skill_type IN ('technical', 'soft')),
      category TEXT NOT NULL,
      inferred_level TEXT NOT NULL CHECK (inferred_level IN ('Beginner', 'Intermediate', 'Advanced')),
      confidence REAL DEFAULT 0.75,
      evidence TEXT DEFAULT '',
      confirmed INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS job_descriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      job_title TEXT NOT NULL,
      company_name TEXT NOT NULL DEFAULT '',
      raw_text TEXT NOT NULL,
      source_type TEXT NOT NULL DEFAULT 'paste',
      education_requirements TEXT DEFAULT '[]',
      experience_requirements TEXT DEFAULT '[]',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS job_required_skills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_id INTEGER NOT NULL,
      skill_name TEXT NOT NULL,
      category TEXT NOT NULL,
      skill_type TEXT NOT NULL CHECK (skill_type IN ('technical', 'soft')),
      requirement_type TEXT NOT NULL CHECK (requirement_type IN ('Mandatory', 'Preferred')),
      required_level TEXT NOT NULL CHECK (required_level IN ('Beginner', 'Intermediate', 'Advanced')),
      FOREIGN KEY (job_id) REFERENCES job_descriptions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS skill_gap_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      job_id INTEGER NOT NULL,
      match_percentage REAL NOT NULL,
      cosine_similarity REAL NOT NULL,
      matched_skills_json TEXT NOT NULL,
      weak_skills_json TEXT NOT NULL,
      missing_skills_json TEXT NOT NULL,
      category_breakdown_json TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (job_id) REFERENCES job_descriptions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS career_roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      role_name TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL,
      required_skills_json TEXT NOT NULL,
      target_industries TEXT NOT NULL,
      avg_entry_salary TEXT NOT NULL,
      recommended_degrees TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS career_recommendations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      career_role_id INTEGER NOT NULL,
      match_percentage REAL NOT NULL,
      cosine_similarity REAL NOT NULL,
      matched_skills_json TEXT NOT NULL,
      weak_skills_json TEXT NOT NULL,
      missing_skills_json TEXT NOT NULL,
      is_selected INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (career_role_id) REFERENCES career_roles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS roadmaps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      target_role TEXT NOT NULL,
      job_id INTEGER DEFAULT NULL,
      gap_result_id INTEGER DEFAULT NULL,
      title TEXT NOT NULL,
      total_weeks INTEGER NOT NULL DEFAULT 8,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (job_id) REFERENCES job_descriptions(id) ON DELETE SET NULL,
      FOREIGN KEY (gap_result_id) REFERENCES skill_gap_results(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS roadmap_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      roadmap_id INTEGER NOT NULL,
      phase_number INTEGER NOT NULL,
      skill_name TEXT NOT NULL,
      learning_objectives TEXT NOT NULL,
      priority TEXT NOT NULL CHECK (priority IN ('High', 'Medium', 'Low')),
      estimated_duration TEXT NOT NULL,
      resources_json TEXT NOT NULL,
      exercises_json TEXT NOT NULL,
      projects_json TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
      completed_at DATETIME DEFAULT NULL,
      FOREIGN KEY (roadmap_id) REFERENCES roadmaps(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS learning_resources (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_name TEXT NOT NULL,
      platform TEXT NOT NULL,
      related_skill TEXT NOT NULL,
      course_level TEXT NOT NULL CHECK (course_level IN ('Beginner', 'Intermediate', 'Advanced')),
      pricing_type TEXT NOT NULL CHECK (pricing_type IN ('Free', 'Paid', 'Free / Audit')),
      description TEXT NOT NULL,
      course_url TEXT NOT NULL,
      duration TEXT NOT NULL DEFAULT '4-6 weeks',
      UNIQUE(course_name, platform)
    );

    CREATE TABLE IF NOT EXISTS student_courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      resource_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'saved' CHECK (status IN ('saved', 'in_progress', 'completed')),
      progress_percent INTEGER NOT NULL DEFAULT 0,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, resource_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (resource_id) REFERENCES learning_resources(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS progress_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      activity_type TEXT NOT NULL,
      title TEXT NOT NULL,
      skill_name TEXT DEFAULT '',
      hours_spent REAL NOT NULL DEFAULT 1.0,
      status TEXT NOT NULL DEFAULT 'completed',
      notes TEXT DEFAULT '',
      recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  seedCareerRoles();
  seedLearningResources();
}

function seedCareerRoles(): void {
  const roles = [
    {
      role_name: 'Data Analyst',
      description:
        'Transforms raw organizational datasets into actionable dashboards, KPI reports, and statistical insights for business stakeholders.',
      required_skills: [
        { skill: 'Excel', level: 'Advanced', weight: 'Mandatory', category: 'Data Analytics' },
        { skill: 'SQL', level: 'Intermediate', weight: 'Mandatory', category: 'Database Management' },
        { skill: 'Python', level: 'Intermediate', weight: 'Mandatory', category: 'Programming Languages' },
        { skill: 'Power BI', level: 'Intermediate', weight: 'Mandatory', category: 'Data Analytics' },
        { skill: 'Statistics', level: 'Intermediate', weight: 'Mandatory', category: 'Data Analytics' },
        { skill: 'Data Visualization', level: 'Intermediate', weight: 'Preferred', category: 'Data Analytics' },
        { skill: 'Pandas', level: 'Intermediate', weight: 'Preferred', category: 'Data Analytics' },
        { skill: 'Communication', level: 'Intermediate', weight: 'Mandatory', category: 'Soft Skills' },
      ],
      target_industries: 'FinTech, E-Commerce, Consulting, Healthcare Analytics',
      avg_entry_salary: '5.5 - 9.0 LPA',
      recommended_degrees: 'B.Tech CSE, Data Science, IT, Mathematics, Statistics',
    },
    {
      role_name: 'Business Analyst',
      description:
        'Bridges business strategy and analytics by gathering stakeholder requirements, documenting workflows, modeling KPIs, and building executive BI reports.',
      required_skills: [
        { skill: 'Advanced Excel', level: 'Advanced', weight: 'Mandatory', category: 'Data Analytics' },
        { skill: 'SQL', level: 'Intermediate', weight: 'Mandatory', category: 'Database Management' },
        { skill: 'Power BI', level: 'Intermediate', weight: 'Mandatory', category: 'Data Analytics' },
        { skill: 'Communication', level: 'Advanced', weight: 'Mandatory', category: 'Soft Skills' },
        { skill: 'Requirement Analysis', level: 'Intermediate', weight: 'Mandatory', category: 'Soft Skills' },
        { skill: 'Business Documentation', level: 'Intermediate', weight: 'Mandatory', category: 'Soft Skills' },
        { skill: 'Data Visualization', level: 'Intermediate', weight: 'Mandatory', category: 'Data Analytics' },
        { skill: 'Tableau', level: 'Beginner', weight: 'Preferred', category: 'Data Analytics' },
      ],
      target_industries: 'Management Consulting, Banking, SaaS, Enterprise Operations',
      avg_entry_salary: '6.0 - 10.0 LPA',
      recommended_degrees: 'B.Tech, BBA Analytics, MBA, Economics, Data Science',
    },
    {
      role_name: 'Data Scientist',
      description:
        'Designs predictive statistical models, runs controlled experiments, and builds end-to-end machine learning pipelines on structured and unstructured data.',
      required_skills: [
        { skill: 'Python', level: 'Advanced', weight: 'Mandatory', category: 'Programming Languages' },
        { skill: 'SQL', level: 'Intermediate', weight: 'Mandatory', category: 'Database Management' },
        { skill: 'Machine Learning', level: 'Intermediate', weight: 'Mandatory', category: 'Artificial Intelligence and Machine Learning' },
        { skill: 'Statistics', level: 'Advanced', weight: 'Mandatory', category: 'Data Analytics' },
        { skill: 'Pandas', level: 'Advanced', weight: 'Mandatory', category: 'Data Analytics' },
        { skill: 'Scikit-learn', level: 'Intermediate', weight: 'Mandatory', category: 'Artificial Intelligence and Machine Learning' },
        { skill: 'Deep Learning', level: 'Beginner', weight: 'Preferred', category: 'Artificial Intelligence and Machine Learning' },
        { skill: 'Data Visualization', level: 'Intermediate', weight: 'Preferred', category: 'Data Analytics' },
        { skill: 'Problem Solving', level: 'Intermediate', weight: 'Mandatory', category: 'Soft Skills' },
      ],
      target_industries: 'AI Startups, Product Tech, E-Commerce, Banking & Risk',
      avg_entry_salary: '8.0 - 14.0 LPA',
      recommended_degrees: 'B.Tech CSE (Data Science), M.Tech, Statistics, AI',
    },
    {
      role_name: 'Machine Learning Engineer',
      description:
        'Productionizes ML and deep learning models with scalable feature pipelines, model evaluation harnesses, APIs, and containerized deployments.',
      required_skills: [
        { skill: 'Python', level: 'Advanced', weight: 'Mandatory', category: 'Programming Languages' },
        { skill: 'Machine Learning', level: 'Advanced', weight: 'Mandatory', category: 'Artificial Intelligence and Machine Learning' },
        { skill: 'Scikit-learn', level: 'Intermediate', weight: 'Mandatory', category: 'Artificial Intelligence and Machine Learning' },
        { skill: 'TensorFlow', level: 'Intermediate', weight: 'Preferred', category: 'Artificial Intelligence and Machine Learning' },
        { skill: 'PyTorch', level: 'Intermediate', weight: 'Preferred', category: 'Artificial Intelligence and Machine Learning' },
        { skill: 'Docker', level: 'Intermediate', weight: 'Mandatory', category: 'Tools and Technologies' },
        { skill: 'Git', level: 'Intermediate', weight: 'Mandatory', category: 'Tools and Technologies' },
        { skill: 'SQL', level: 'Intermediate', weight: 'Mandatory', category: 'Database Management' },
        { skill: 'REST APIs', level: 'Intermediate', weight: 'Preferred', category: 'Web Development' },
      ],
      target_industries: 'AI Platforms, Cloud Providers, Autonomous Systems, SaaS',
      avg_entry_salary: '9.0 - 16.0 LPA',
      recommended_degrees: 'B.Tech CSE / AI & ML / Data Science',
    },
    {
      role_name: 'Python Developer',
      description:
        'Builds reliable backend services, automation tools, REST APIs, and data-intensive applications using modern Python frameworks and relational databases.',
      required_skills: [
        { skill: 'Python', level: 'Advanced', weight: 'Mandatory', category: 'Programming Languages' },
        { skill: 'Flask', level: 'Intermediate', weight: 'Mandatory', category: 'Web Development' },
        { skill: 'Django', level: 'Intermediate', weight: 'Preferred', category: 'Web Development' },
        { skill: 'SQL', level: 'Intermediate', weight: 'Mandatory', category: 'Database Management' },
        { skill: 'MySQL', level: 'Intermediate', weight: 'Mandatory', category: 'Database Management' },
        { skill: 'REST APIs', level: 'Intermediate', weight: 'Mandatory', category: 'Web Development' },
        { skill: 'Git', level: 'Intermediate', weight: 'Mandatory', category: 'Tools and Technologies' },
        { skill: 'Docker', level: 'Beginner', weight: 'Preferred', category: 'Tools and Technologies' },
        { skill: 'Problem Solving', level: 'Intermediate', weight: 'Mandatory', category: 'Soft Skills' },
      ],
      target_industries: 'Software Services, SaaS Startups, FinTech, Automation',
      avg_entry_salary: '5.5 - 10.5 LPA',
      recommended_degrees: 'B.Tech CSE, IT, MCA, BCA',
    },
    {
      role_name: 'Web Developer',
      description:
        'Crafts responsive user interfaces and full-stack web applications with modern frontend frameworks, REST services, and clean database schemas.',
      required_skills: [
        { skill: 'HTML', level: 'Advanced', weight: 'Mandatory', category: 'Web Development' },
        { skill: 'CSS', level: 'Intermediate', weight: 'Mandatory', category: 'Web Development' },
        { skill: 'JavaScript', level: 'Advanced', weight: 'Mandatory', category: 'Programming Languages' },
        { skill: 'React', level: 'Intermediate', weight: 'Mandatory', category: 'Web Development' },
        { skill: 'Tailwind CSS', level: 'Intermediate', weight: 'Preferred', category: 'Web Development' },
        { skill: 'REST APIs', level: 'Intermediate', weight: 'Mandatory', category: 'Web Development' },
        { skill: 'SQL', level: 'Beginner', weight: 'Preferred', category: 'Database Management' },
        { skill: 'Git', level: 'Intermediate', weight: 'Mandatory', category: 'Tools and Technologies' },
        { skill: 'Communication', level: 'Intermediate', weight: 'Preferred', category: 'Soft Skills' },
      ],
      target_industries: 'Product Companies, Digital Agencies, SaaS, E-Commerce',
      avg_entry_salary: '5.0 - 9.5 LPA',
      recommended_degrees: 'B.Tech CSE, IT, Computer Applications',
    },
    {
      role_name: 'Software Developer',
      description:
        'Engineers scalable, tested software components across data structures, algorithms, backend APIs, relational databases, and collaborative Git workflows.',
      required_skills: [
        { skill: 'Java', level: 'Intermediate', weight: 'Preferred', category: 'Programming Languages' },
        { skill: 'Python', level: 'Intermediate', weight: 'Mandatory', category: 'Programming Languages' },
        { skill: 'Data Structures & Algorithms', level: 'Intermediate', weight: 'Mandatory', category: 'Programming Languages' },
        { skill: 'SQL', level: 'Intermediate', weight: 'Mandatory', category: 'Database Management' },
        { skill: 'Git', level: 'Intermediate', weight: 'Mandatory', category: 'Tools and Technologies' },
        { skill: 'REST APIs', level: 'Intermediate', weight: 'Mandatory', category: 'Web Development' },
        { skill: 'Linux', level: 'Beginner', weight: 'Preferred', category: 'Tools and Technologies' },
        { skill: 'Problem Solving', level: 'Advanced', weight: 'Mandatory', category: 'Soft Skills' },
        { skill: 'Teamwork', level: 'Intermediate', weight: 'Mandatory', category: 'Soft Skills' },
      ],
      target_industries: 'Enterprise Software, Product Engineering, Cloud, FinTech',
      avg_entry_salary: '6.5 - 13.0 LPA',
      recommended_degrees: 'B.Tech CSE, IT, Software Engineering',
    },
    {
      role_name: 'AI Engineer',
      description:
        'Builds intelligent NLP, LLM, RAG, and computer-vision systems combining modern generative AI APIs, vector embeddings, and Python backend orchestration.',
      required_skills: [
        { skill: 'Python', level: 'Advanced', weight: 'Mandatory', category: 'Programming Languages' },
        { skill: 'NLP', level: 'Intermediate', weight: 'Mandatory', category: 'Artificial Intelligence and Machine Learning' },
        { skill: 'Machine Learning', level: 'Intermediate', weight: 'Mandatory', category: 'Artificial Intelligence and Machine Learning' },
        { skill: 'Deep Learning', level: 'Intermediate', weight: 'Mandatory', category: 'Artificial Intelligence and Machine Learning' },
        { skill: 'Generative AI', level: 'Intermediate', weight: 'Mandatory', category: 'Artificial Intelligence and Machine Learning' },
        { skill: 'REST APIs', level: 'Intermediate', weight: 'Mandatory', category: 'Web Development' },
        { skill: 'SQL', level: 'Intermediate', weight: 'Preferred', category: 'Database Management' },
        { skill: 'Docker', level: 'Intermediate', weight: 'Preferred', category: 'Tools and Technologies' },
        { skill: 'Communication', level: 'Intermediate', weight: 'Preferred', category: 'Soft Skills' },
      ],
      target_industries: 'GenAI Startups, Enterprise AI Labs, Research Engineering',
      avg_entry_salary: '10.0 - 18.0 LPA',
      recommended_degrees: 'B.Tech CSE (AI / Data Science), M.Tech AI',
    },
  ];

  const stmt = db.prepare(`
    INSERT INTO career_roles (role_name, description, required_skills_json, target_industries, avg_entry_salary, recommended_degrees)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(role_name) DO UPDATE SET
      description = excluded.description,
      required_skills_json = excluded.required_skills_json,
      target_industries = excluded.target_industries,
      avg_entry_salary = excluded.avg_entry_salary,
      recommended_degrees = excluded.recommended_degrees
  `);

  for (const r of roles) {
    stmt.run(
      r.role_name,
      r.description,
      JSON.stringify(r.required_skills),
      r.target_industries,
      r.avg_entry_salary,
      r.recommended_degrees
    );
  }
}

function seedLearningResources(): void {
  const resources = [
    {
      course_name: 'Python for Data Science, AI & Development',
      platform: 'Coursera',
      related_skill: 'Python',
      course_level: 'Beginner',
      pricing_type: 'Free / Audit',
      description: 'Covers Python data structures, Pandas, NumPy, and API interactions for aspiring data and AI practitioners.',
      course_url: 'https://www.coursera.org/learn/python-for-applied-data-science-ai',
      duration: '5 weeks',
    },
    {
      course_name: 'Programming, Data Structures and Algorithms using Python',
      platform: 'NPTEL',
      related_skill: 'Python',
      course_level: 'Intermediate',
      pricing_type: 'Free',
      description: 'IIT Madras NPTEL course building strong algorithmic foundations and Python problem solving.',
      course_url: 'https://onlinecourses.nptel.ac.in/',
      duration: '8 weeks',
    },
    {
      course_name: 'Data Analysis with Python Certification',
      platform: 'freeCodeCamp',
      related_skill: 'Pandas',
      course_level: 'Intermediate',
      pricing_type: 'Free',
      description: 'Hands-on certification covering NumPy, Pandas, Matplotlib, Seaborn, and real data cleaning projects.',
      course_url: 'https://www.freecodecamp.org/learn/data-analysis-with-python/',
      duration: '6 weeks',
    },
    {
      course_name: 'Databases and SQL for Data Science with Python',
      platform: 'Coursera',
      related_skill: 'SQL',
      course_level: 'Intermediate',
      pricing_type: 'Free / Audit',
      description: 'Master relational database querying, joins, aggregations, views, and stored procedures with SQL.',
      course_url: 'https://www.coursera.org/learn/sql-data-science',
      duration: '4 weeks',
    },
    {
      course_name: 'Relational Database Certification',
      platform: 'freeCodeCamp',
      related_skill: 'MySQL',
      course_level: 'Beginner',
      pricing_type: 'Free',
      description: 'Interactive curriculum teaching relational modeling, SQL queries, Bash scripting, and Git.',
      course_url: 'https://www.freecodecamp.org/learn/relational-database/',
      duration: '6 weeks',
    },
    {
      course_name: 'Microsoft Power BI Data Analyst Learning Path',
      platform: 'Microsoft Learn',
      related_skill: 'Power BI',
      course_level: 'Intermediate',
      pricing_type: 'Free',
      description: 'Official Microsoft Learn path for data modeling, DAX formulas, Power Query, and interactive executive dashboards.',
      course_url: 'https://learn.microsoft.com/en-us/training/career-paths/data-analyst',
      duration: '5 weeks',
    },
    {
      course_name: 'Excel Skills for Business Specialization',
      platform: 'Coursera',
      related_skill: 'Advanced Excel',
      course_level: 'Intermediate',
      pricing_type: 'Free / Audit',
      description: 'Master pivot tables, XLOOKUP, Power Query, conditional modeling, and automated business dashboards in Excel.',
      course_url: 'https://www.coursera.org/specializations/excel',
      duration: '6 weeks',
    },
    {
      course_name: 'Data Visualization and Analytics with Excel',
      platform: 'edX',
      related_skill: 'Excel',
      course_level: 'Beginner',
      pricing_type: 'Free / Audit',
      description: 'Practical spreadsheet modeling, data cleaning, pivot reporting, and business charts.',
      course_url: 'https://www.edx.org/learn/excel',
      duration: '4 weeks',
    },
    {
      course_name: 'Probability and Statistics for Data Science',
      platform: 'NPTEL',
      related_skill: 'Statistics',
      course_level: 'Intermediate',
      pricing_type: 'Free',
      description: 'Covers probability distributions, hypothesis testing, confidence intervals, ANOVA, and regression.',
      course_url: 'https://nptel.ac.in/',
      duration: '8 weeks',
    },
    {
      course_name: 'Machine Learning Specialization',
      platform: 'Coursera',
      related_skill: 'Machine Learning',
      course_level: 'Intermediate',
      pricing_type: 'Free / Audit',
      description: 'Supervised learning, neural networks, decision trees, and clustering taught with Python and Scikit-learn.',
      course_url: 'https://www.coursera.org/specializations/machine-learning-introduction',
      duration: '10 weeks',
    },
    {
      course_name: 'Machine Learning with Python Certification',
      platform: 'freeCodeCamp',
      related_skill: 'Scikit-learn',
      course_level: 'Intermediate',
      pricing_type: 'Free',
      description: 'Build neural networks, NLP classifiers, and recommendation engines using TensorFlow and Scikit-learn.',
      course_url: 'https://www.freecodecamp.org/learn/machine-learning-with-python/',
      duration: '6 weeks',
    },
    {
      course_name: 'Introduction to Generative AI Learning Path',
      platform: 'Google Cloud Skills Boost',
      related_skill: 'Generative AI',
      course_level: 'Beginner',
      pricing_type: 'Free',
      description: 'Foundational cloud path covering LLMs, prompt engineering, responsible AI, and vertex model workflows.',
      course_url: 'https://www.cloudskillsboost.google/paths/118',
      duration: '2 weeks',
    },
    {
      course_name: 'Natural Language Processing in Python',
      platform: 'edX',
      related_skill: 'NLP',
      course_level: 'Intermediate',
      pricing_type: 'Free / Audit',
      description: 'Tokenization, TF-IDF vectorization, text classification, named entity recognition, and transformers.',
      course_url: 'https://www.edx.org/learn/natural-language-processing',
      duration: '6 weeks',
    },
    {
      course_name: 'Front End Development Libraries (React)',
      platform: 'freeCodeCamp',
      related_skill: 'React',
      course_level: 'Intermediate',
      pricing_type: 'Free',
      description: 'Build component-driven interactive web applications with React, hooks, and modern CSS.',
      course_url: 'https://www.freecodecamp.org/learn/front-end-development-libraries/',
      duration: '5 weeks',
    },
    {
      course_name: 'Responsive Web Design (HTML & CSS)',
      platform: 'freeCodeCamp',
      related_skill: 'HTML',
      course_level: 'Beginner',
      pricing_type: 'Free',
      description: 'Accessible semantic HTML5, Flexbox, CSS Grid, and responsive web layouts.',
      course_url: 'https://www.freecodecamp.org/learn/2022/responsive-web-design/',
      duration: '4 weeks',
    },
    {
      course_name: 'JavaScript Algorithms and Data Structures',
      platform: 'freeCodeCamp',
      related_skill: 'JavaScript',
      course_level: 'Intermediate',
      pricing_type: 'Free',
      description: 'Core ES6+ JavaScript, functional programming, OOP, and algorithmic problem solving.',
      course_url: 'https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures-v8/',
      duration: '6 weeks',
    },
    {
      course_name: 'CS50 Web Programming with Python and JavaScript',
      platform: 'edX',
      related_skill: 'Flask',
      course_level: 'Intermediate',
      pricing_type: 'Free / Audit',
      description: 'Full-stack web architectures, Python backend frameworks, SQL models, REST APIs, and testing.',
      course_url: 'https://www.edx.org/learn/web-development/harvard-university-cs50-s-web-programming-with-python-and-javascript',
      duration: '12 weeks',
    },
    {
      course_name: 'Business Analysis & Requirement Engineering',
      platform: 'Microsoft Learn',
      related_skill: 'Requirement Analysis',
      course_level: 'Intermediate',
      pricing_type: 'Free',
      description: 'Elicit functional requirements, craft user stories, model business workflows, and align analytics deliverables.',
      course_url: 'https://learn.microsoft.com/en-us/training/',
      duration: '3 weeks',
    },
    {
      course_name: 'Effective Business Communication & Storytelling',
      platform: 'Coursera',
      related_skill: 'Communication',
      course_level: 'Intermediate',
      pricing_type: 'Free / Audit',
      description: 'Executive presentation framing, data storytelling, stakeholder alignment, and technical documentation.',
      course_url: 'https://www.coursera.org/learn/wharton-communication-skills',
      duration: '4 weeks',
    },
    {
      course_name: 'Containers, Docker & Kubernetes Fundamentals',
      platform: 'Google Cloud Skills Boost',
      related_skill: 'Docker',
      course_level: 'Intermediate',
      pricing_type: 'Free',
      description: 'Package Python/ML services in reproducible Docker containers and deploy cloud workloads.',
      course_url: 'https://www.cloudskillsboost.google/',
      duration: '3 weeks',
    },
    {
      course_name: 'Version Control with Git and GitHub',
      platform: 'Microsoft Learn',
      related_skill: 'Git',
      course_level: 'Beginner',
      pricing_type: 'Free',
      description: 'Branching, pull requests, conflict resolution, and collaborative engineering workflows.',
      course_url: 'https://learn.microsoft.com/en-us/training/modules/intro-to-git/',
      duration: '1 week',
    },
    {
      course_name: 'Deep Learning Fundamentals with PyTorch & TensorFlow',
      platform: 'Coursera',
      related_skill: 'Deep Learning',
      course_level: 'Advanced',
      pricing_type: 'Paid',
      description: 'Convolutional networks, sequence models, optimization, and neural architecture tuning.',
      course_url: 'https://www.coursera.org/specializations/deep-learning',
      duration: '10 weeks',
    },
    {
      course_name: 'Data Visualization with Tableau & Storytelling',
      platform: 'Coursera',
      related_skill: 'Data Visualization',
      course_level: 'Intermediate',
      pricing_type: 'Free / Audit',
      description: 'Visual encoding principles, exploratory dashboards, and executive chart design.',
      course_url: 'https://www.coursera.org/specializations/data-visualization',
      duration: '5 weeks',
    },
    {
      course_name: 'Data Structures and Algorithms in Python',
      platform: 'NPTEL',
      related_skill: 'Data Structures & Algorithms',
      course_level: 'Intermediate',
      pricing_type: 'Free',
      description: 'Trees, graphs, dynamic programming, and complexity analysis for technical interviews.',
      course_url: 'https://nptel.ac.in/',
      duration: '8 weeks',
    },
  ];

  const stmt = db.prepare(`
    INSERT INTO learning_resources (course_name, platform, related_skill, course_level, pricing_type, description, course_url, duration)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(course_name, platform) DO UPDATE SET
      related_skill = excluded.related_skill,
      course_level = excluded.course_level,
      pricing_type = excluded.pricing_type,
      description = excluded.description,
      course_url = excluded.course_url,
      duration = excluded.duration
  `);

  for (const r of resources) {
    stmt.run(
      r.course_name,
      r.platform,
      r.related_skill,
      r.course_level,
      r.pricing_type,
      r.description,
      r.course_url,
      r.duration
    );
  }
}
