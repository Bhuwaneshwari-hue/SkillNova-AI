import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import {
  analyzeJobDescriptionText,
  analyzeResumeText,
  buildPersonalizedRoadmapPhases,
  extractDocumentText,
  performSkillGapAnalysis,
  type ProficiencyLevel,
  type RequiredSkillItem,
  SKILL_CATEGORIES,
} from './aiEngine.ts';
import {
  clearSessionCookie,
  extractAuthFromRequest,
  hashPassword,
  requireAuth,
  setSessionCookie,
  signToken,
  verifyPassword,
  verifyToken,
  type AuthedRequest,
} from './auth.ts';
import { db } from './db.ts';

const router = express.Router();

const uploadBaseDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadBaseDir)) {
  fs.mkdirSync(uploadBaseDir, { recursive: true });
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validateFileSignature(buffer: Buffer, ext: string): boolean {
  if (ext === '.pdf') {
    return buffer.subarray(0, 4).toString('ascii') === '%PDF';
  }
  if (ext === '.docx') {
    return buffer[0] === 0x50 && buffer[1] === 0x4b; // PK zip header
  }
  if (ext === '.txt') {
    return !buffer.subarray(0, 512).includes(0);
  }
  return false;
}

function getSafeUploadPath(userId: number, originalName: string): string {
  const userDir = path.resolve(uploadBaseDir, `user_${userId}`);
  if (!userDir.startsWith(uploadBaseDir + path.sep)) {
    throw new Error('Invalid upload directory path');
  }
  if (!fs.existsSync(userDir)) {
    fs.mkdirSync(userDir, { recursive: true });
  }
  const cleanName = path.basename(originalName).replace(/[^a-zA-Z0-9._-]/g, '_');
  const stampedName = `${Date.now()}_${cleanName}`;
  const targetPath = path.resolve(userDir, stampedName);
  if (!targetPath.startsWith(userDir + path.sep)) {
    throw new Error('Invalid file path');
  }
  return targetPath;
}

function getStudentSkillsForUser(userId: number) {
  return db
    .prepare(
      'SELECT id, skill_name, category, proficiency_level, source, verified, updated_at FROM student_skills WHERE user_id = ? ORDER BY category, skill_name'
    )
    .all(userId) as Array<{
    id: number;
    skill_name: string;
    category: string;
    proficiency_level: ProficiencyLevel;
    source: string;
    verified: number;
    updated_at: string;
  }>;
}

function getUserSummary(userId: number) {
  const user = db
    .prepare('SELECT id, full_name, email, avatar_url, created_at FROM users WHERE id = ?')
    .get(userId) as
    | { id: number; full_name: string; email: string; avatar_url: string | null; created_at: string }
    | undefined;
  const profile = db.prepare('SELECT * FROM student_profiles WHERE user_id = ?').get(userId);
  return { user, profile };
}

// ==========================================
// MODULE 1: AUTHENTICATION
// ==========================================

router.post('/auth/register', (req, res) => {
  try {
    const {
      fullName,
      email,
      password,
      confirmPassword,
      collegeName,
      degree,
      branch,
      currentAcademicYear,
      graduationYear,
    } = req.body || {};

    if (!fullName || !email || !password || !confirmPassword) {
      res.status(400).json({ error: 'All required fields must be filled out.' });
      return;
    }
    if (!isValidEmail(String(email).trim())) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (String(password).length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = hashPassword(String(password));
    const gradYearNum = graduationYear ? Number(graduationYear) : null;

    const tx = db.transaction(() => {
      const insertUser = db
        .prepare('INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)')
        .run(String(fullName).trim(), normalizedEmail, passwordHash);
      const userId = Number(insertUser.lastInsertRowid);

      db.prepare(
        `INSERT INTO student_profiles (
          user_id, college_name, degree, branch, current_academic_year, graduation_year
        ) VALUES (?, ?, ?, ?, ?, ?)`
      ).run(
        userId,
        String(collegeName || '').trim(),
        String(degree || '').trim(),
        String(branch || '').trim(),
        String(currentAcademicYear || '').trim(),
        Number.isFinite(gradYearNum) ? gradYearNum : null
      );

      return userId;
    });

    const userId = tx();
    const token = signToken({ userId, email: normalizedEmail }, false);
    setSessionCookie(res, token, false);

    const { user, profile } = getUserSummary(userId);
    res.status(201).json({
      message: 'Registration successful.',
      token,
      user,
      profile,
    });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Registration failed.' });
  }
});

router.post('/auth/login', (req, res) => {
  try {
    const { email, password, rememberMe } = req.body || {};
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const userRow = db
      .prepare('SELECT id, full_name, email, password_hash, avatar_url FROM users WHERE email = ?')
      .get(normalizedEmail) as
      | { id: number; full_name: string; email: string; password_hash: string; avatar_url: string | null }
      | undefined;

    if (!userRow || !verifyPassword(String(password), userRow.password_hash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const remember = Boolean(rememberMe);
    const token = signToken({ userId: userRow.id, email: userRow.email }, remember);
    setSessionCookie(res, token, remember);

    const { user, profile } = getUserSummary(userRow.id);
    res.json({
      message: 'Login successful.',
      token,
      user,
      profile,
    });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Login failed.' });
  }
});

router.post('/auth/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ message: 'Logged out successfully.' });
});

router.post('/auth/forgot-password', (req, res) => {
  const { email } = req.body || {};
  if (!email || !isValidEmail(String(email).trim())) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }
  const normalizedEmail = String(email).trim().toLowerCase();
  const user = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail) as
    | { id: number }
    | undefined;

  if (!user) {
    // Generic response to prevent account enumeration
    res.json({
      message: 'If an account matches that email, a password reset code has been generated.',
    });
    return;
  }

  const resetCode = crypto.randomInt(100000, 999999).toString();
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  db.prepare('INSERT INTO password_resets (user_id, reset_token, expires_at) VALUES (?, ?, ?)').run(
    user.id,
    resetCode,
    expiresAt
  );

  res.json({
    message: 'Password reset verification code generated (valid for 15 minutes).',
    demoResetCode: resetCode,
  });
});

router.post('/auth/reset-password', (req, res) => {
  const { email, resetCode, newPassword } = req.body || {};
  if (!email || !resetCode || !newPassword) {
    res.status(400).json({ error: 'Email, reset code, and new password are required.' });
    return;
  }
  if (String(newPassword).length < 8) {
    res.status(400).json({ error: 'New password must be at least 8 characters.' });
    return;
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail) as
    | { id: number }
    | undefined;
  if (!user) {
    res.status(400).json({ error: 'Invalid reset code or email.' });
    return;
  }

  const resetRow = db
    .prepare(
      'SELECT id, expires_at, used FROM password_resets WHERE user_id = ? AND reset_token = ? ORDER BY id DESC LIMIT 1'
    )
    .get(user.id, String(resetCode).trim()) as
    | { id: number; expires_at: string; used: number }
    | undefined;

  if (!resetRow || resetRow.used || new Date(resetRow.expires_at).getTime() < Date.now()) {
    res.status(400).json({ error: 'Invalid or expired reset code.' });
    return;
  }

  const newHash = hashPassword(String(newPassword));
  db.transaction(() => {
    db.prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(
      newHash,
      user.id
    );
    db.prepare('UPDATE password_resets SET used = 1 WHERE id = ?').run(resetRow.id);
  })();

  res.json({ message: 'Password has been reset successfully. You can now log in.' });
});

router.get('/auth/me', (req, res) => {
  const { token } = extractAuthFromRequest(req);
  if (!token) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Invalid session' });
    return;
  }
  const summary = getUserSummary(payload.userId);
  if (!summary.user) {
    res.status(401).json({ error: 'Account not found' });
    return;
  }
  res.json({ token, ...summary });
});

// ==========================================
// MODULE 2: PROFILE & SKILL ASSESSMENT
// ==========================================

router.get('/profile', requireAuth, (req: AuthedRequest, res) => {
  const summary = getUserSummary(req.user!.userId);
  res.json(summary);
});

router.put('/profile', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const {
    fullName,
    collegeName,
    degree,
    branch,
    currentAcademicYear,
    graduationYear,
    careerInterests,
    preferredJobRole,
    bio,
    avatarUrl,
  } = req.body || {};

  if (!fullName || !String(fullName).trim()) {
    res.status(400).json({ error: 'Full name cannot be empty.' });
    return;
  }

  // Validate avatarUrl if provided (allow safe https or data:image/png|jpeg|webp only, or empty)
  let safeAvatar: string | null = null;
  if (avatarUrl && typeof avatarUrl === 'string') {
    const trimmed = avatarUrl.trim();
    if (trimmed.startsWith('https://') || /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(trimmed)) {
      safeAvatar = trimmed.slice(0, 300000);
    }
  }

  db.transaction(() => {
    db.prepare(
      'UPDATE users SET full_name = ?, avatar_url = COALESCE(?, avatar_url), updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(String(fullName).trim(), safeAvatar, userId);

    db.prepare(
      `UPDATE student_profiles SET
        college_name = ?,
        degree = ?,
        branch = ?,
        current_academic_year = ?,
        graduation_year = ?,
        career_interests = ?,
        preferred_job_role = ?,
        bio = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE user_id = ?`
    ).run(
      String(collegeName || '').trim(),
      String(degree || '').trim(),
      String(branch || '').trim(),
      String(currentAcademicYear || '').trim(),
      graduationYear ? Number(graduationYear) : null,
      String(careerInterests || '').trim(),
      String(preferredJobRole || '').trim(),
      String(bio || '').trim(),
      userId
    );
  })();

  res.json({ message: 'Profile updated successfully.', ...getUserSummary(userId) });
});

router.get('/skills', requireAuth, (req: AuthedRequest, res) => {
  const skills = getStudentSkillsForUser(req.user!.userId);
  res.json({ skills, categories: SKILL_CATEGORIES });
});

router.post('/skills', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const { skillName, category, proficiencyLevel } = req.body || {};

  if (!skillName || !category || !proficiencyLevel) {
    res.status(400).json({ error: 'Skill name, category, and proficiency level are required.' });
    return;
  }
  if (!['Beginner', 'Intermediate', 'Advanced'].includes(proficiencyLevel)) {
    res.status(400).json({ error: 'Invalid proficiency level.' });
    return;
  }

  try {
    const result = db
      .prepare(
        `INSERT INTO student_skills (user_id, skill_name, category, proficiency_level, source, verified)
         VALUES (?, ?, ?, ?, 'manual', 1)
         ON CONFLICT(user_id, skill_name) DO UPDATE SET
           category = excluded.category,
           proficiency_level = excluded.proficiency_level,
           updated_at = CURRENT_TIMESTAMP`
      )
      .run(userId, String(skillName).trim(), String(category).trim(), proficiencyLevel);

    const skill = db.prepare('SELECT * FROM student_skills WHERE id = ?').get(result.lastInsertRowid) ||
      db.prepare('SELECT * FROM student_skills WHERE user_id = ? AND skill_name = ?').get(userId, String(skillName).trim());
    res.status(201).json({ message: 'Skill saved.', skill });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to save skill.' });
  }
});

router.put('/skills/:id', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const skillId = Number(req.params.id);
  const { skillName, category, proficiencyLevel } = req.body || {};

  if (!['Beginner', 'Intermediate', 'Advanced'].includes(proficiencyLevel)) {
    res.status(400).json({ error: 'Invalid proficiency level.' });
    return;
  }

  const existing = db
    .prepare('SELECT id FROM student_skills WHERE id = ? AND user_id = ?')
    .get(skillId, userId);
  if (!existing) {
    res.status(404).json({ error: 'Skill record not found.' });
    return;
  }

  db.prepare(
    `UPDATE student_skills
     SET skill_name = ?, category = ?, proficiency_level = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ? AND user_id = ?`
  ).run(String(skillName).trim(), String(category).trim(), proficiencyLevel, skillId, userId);

  const updated = db.prepare('SELECT * FROM student_skills WHERE id = ?').get(skillId);
  res.json({ message: 'Skill updated.', skill: updated });
});

router.delete('/skills/:id', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const skillId = Number(req.params.id);
  const info = db.prepare('DELETE FROM student_skills WHERE id = ? AND user_id = ?').run(skillId, userId);
  if (info.changes === 0) {
    res.status(404).json({ error: 'Skill not found.' });
    return;
  }
  res.json({ message: 'Skill deleted.' });
});

// ==========================================
// MODULE 3: RESUME UPLOAD & AI ANALYSIS
// ==========================================

router.post('/resume/upload', requireAuth, upload.single('resume'), async (req: AuthedRequest, res) => {
  try {
    const userId = req.user!.userId;
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Please select a PDF or DOCX resume file.' });
      return;
    }

    const ext = path.extname(file.originalname).toLowerCase();
    if (!['.pdf', '.docx'].includes(ext)) {
      res.status(400).json({ error: 'Only PDF and DOCX files are supported.' });
      return;
    }
    if (!validateFileSignature(file.buffer, ext)) {
      res.status(400).json({ error: 'File contents do not match the selected PDF/DOCX format.' });
      return;
    }

    const rawText = await extractDocumentText(file.buffer, ext);
    if (!rawText || rawText.length < 20) {
      res.status(400).json({
        error: 'Could not extract readable text from this resume. If it is a scanned image PDF, please upload a text-based PDF or DOCX.',
      });
      return;
    }

    const targetPath = getSafeUploadPath(userId, file.originalname);
    fs.writeFileSync(targetPath, file.buffer);

    // Replace previous resume files safely for clean single active resume tracking
    const oldResumes = db.prepare('SELECT id, file_path FROM resumes WHERE user_id = ?').all(userId) as Array<{
      id: number;
      file_path: string;
    }>;
    for (const old of oldResumes) {
      if (old.file_path && old.file_path.startsWith(uploadBaseDir + path.sep) && fs.existsSync(old.file_path)) {
        try {
          fs.unlinkSync(old.file_path);
        } catch {
          // ignore cleanup error
        }
      }
      db.prepare('DELETE FROM resumes WHERE id = ?').run(old.id);
    }

    const info = db
      .prepare(
        `INSERT INTO resumes (user_id, file_name, file_path, file_size, file_type, raw_text)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(userId, file.originalname, targetPath, file.size, ext.replace('.', '').toUpperCase(), rawText);

    const resume = db.prepare('SELECT id, file_name, file_size, file_type, raw_text, created_at FROM resumes WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json({ message: 'Resume uploaded successfully.', resume });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to upload resume.' });
  }
});

router.get('/resume', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const resume = db
    .prepare(
      'SELECT id, file_name, file_size, file_type, raw_text, education_json, projects_json, certifications_json, experience_json, analyzed_at, created_at FROM resumes WHERE user_id = ? ORDER BY id DESC LIMIT 1'
    )
    .get(userId) as any;

  if (!resume) {
    res.json({ resume: null, extractedSkills: [] });
    return;
  }

  const extractedSkills = db
    .prepare('SELECT * FROM resume_extracted_skills WHERE resume_id = ? AND user_id = ? ORDER BY skill_type, skill_name')
    .all(resume.id, userId);

  res.json({
    resume: {
      ...resume,
      education: JSON.parse(resume.education_json || '[]'),
      projects: JSON.parse(resume.projects_json || '[]'),
      certifications: JSON.parse(resume.certifications_json || '[]'),
      experience: JSON.parse(resume.experience_json || '[]'),
    },
    extractedSkills,
  });
});

router.post('/resume/analyze', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const userId = req.user!.userId;
    const resume = db
      .prepare('SELECT * FROM resumes WHERE user_id = ? ORDER BY id DESC LIMIT 1')
      .get(userId) as any;

    if (!resume) {
      res.status(404).json({ error: 'No uploaded resume found. Please upload a PDF or DOCX first.' });
      return;
    }

    const analysis = await analyzeResumeText(resume.raw_text);

    db.transaction(() => {
      db.prepare(
        `UPDATE resumes SET
          education_json = ?,
          projects_json = ?,
          certifications_json = ?,
          experience_json = ?,
          analyzed_at = CURRENT_TIMESTAMP
        WHERE id = ?`
      ).run(
        JSON.stringify(analysis.education),
        JSON.stringify(analysis.projects),
        JSON.stringify(analysis.certifications),
        JSON.stringify(analysis.experience),
        resume.id
      );

      db.prepare('DELETE FROM resume_extracted_skills WHERE resume_id = ? AND user_id = ?').run(
        resume.id,
        userId
      );

      const ins = db.prepare(
        `INSERT INTO resume_extracted_skills
          (resume_id, user_id, skill_name, skill_type, category, inferred_level, confidence, evidence, confirmed)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`
      );
      for (const s of analysis.extractedSkills) {
        ins.run(
          resume.id,
          userId,
          s.skill_name,
          s.skill_type,
          s.category,
          s.inferred_level,
          s.confidence,
          s.evidence
        );
      }
    })();

    const extractedSkills = db
      .prepare('SELECT * FROM resume_extracted_skills WHERE resume_id = ? AND user_id = ?')
      .all(resume.id, userId);

    res.json({
      message: 'Resume analyzed successfully. Please review and confirm your extracted skills.',
      education: analysis.education,
      projects: analysis.projects,
      certifications: analysis.certifications,
      experience: analysis.experience,
      extractedSkills,
    });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Resume analysis failed.' });
  }
});

router.post('/resume/confirm', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const { resumeId, skills, education, projects, certifications, experience } = req.body || {};

  const resume = db
    .prepare('SELECT id FROM resumes WHERE id = ? AND user_id = ?')
    .get(Number(resumeId), userId) as { id: number } | undefined;

  if (!resume) {
    res.status(404).json({ error: 'Resume not found.' });
    return;
  }

  const confirmedList = Array.isArray(skills) ? skills : [];

  db.transaction(() => {
    db.prepare(
      `UPDATE resumes SET
        education_json = COALESCE(?, education_json),
        projects_json = COALESCE(?, projects_json),
        certifications_json = COALESCE(?, certifications_json),
        experience_json = COALESCE(?, experience_json)
      WHERE id = ? AND user_id = ?`
    ).run(
      education ? JSON.stringify(education) : null,
      projects ? JSON.stringify(projects) : null,
      certifications ? JSON.stringify(certifications) : null,
      experience ? JSON.stringify(experience) : null,
      resume.id,
      userId
    );

    db.prepare('DELETE FROM resume_extracted_skills WHERE resume_id = ? AND user_id = ?').run(
      resume.id,
      userId
    );

    const insExt = db.prepare(
      `INSERT INTO resume_extracted_skills
        (resume_id, user_id, skill_name, skill_type, category, inferred_level, confidence, evidence, confirmed)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
    );

    const upsertStudentSkill = db.prepare(
      `INSERT INTO student_skills (user_id, skill_name, category, proficiency_level, source, verified)
       VALUES (?, ?, ?, ?, 'resume', 1)
       ON CONFLICT(user_id, skill_name) DO UPDATE SET
         category = excluded.category,
         proficiency_level = excluded.proficiency_level,
         verified = 1,
         updated_at = CURRENT_TIMESTAMP`
    );

    for (const s of confirmedList) {
      if (!s.skill_name || !['Beginner', 'Intermediate', 'Advanced'].includes(s.inferred_level)) continue;
      insExt.run(
        resume.id,
        userId,
        String(s.skill_name).trim(),
        s.skill_type === 'soft' ? 'soft' : 'technical',
        String(s.category || 'Tools and Technologies'),
        s.inferred_level,
        Number(s.confidence || 0.8),
        String(s.evidence || 'Confirmed by student')
      );
      upsertStudentSkill.run(
        userId,
        String(s.skill_name).trim(),
        String(s.category || 'Tools and Technologies'),
        s.inferred_level
      );
    }
  })();

  res.json({
    message: 'Confirmed skills saved to your profile.',
    skills: getStudentSkillsForUser(userId),
  });
});

router.delete('/resume', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const rows = db.prepare('SELECT id, file_path FROM resumes WHERE user_id = ?').all(userId) as Array<{
    id: number;
    file_path: string;
  }>;
  for (const r of rows) {
    if (r.file_path && r.file_path.startsWith(uploadBaseDir + path.sep) && fs.existsSync(r.file_path)) {
      try {
        fs.unlinkSync(r.file_path);
      } catch {
        // ignore
      }
    }
  }
  db.prepare('DELETE FROM resumes WHERE user_id = ?').run(userId);
  res.json({ message: 'Resume deleted.' });
});

// ==========================================
// MODULE 4: JOB DESCRIPTION ANALYSIS
// ==========================================

router.post('/jobs/analyze', requireAuth, upload.single('file'), async (req: AuthedRequest, res) => {
  try {
    const userId = req.user!.userId;
    let jobTitle = String(req.body?.jobTitle || '').trim();
    let companyName = String(req.body?.companyName || '').trim();
    let rawText = String(req.body?.jobDescription || '').trim();
    let sourceType = 'paste';

    if (req.file) {
      const ext = path.extname(req.file.originalname).toLowerCase();
      if (!['.pdf', '.docx', '.txt'].includes(ext)) {
        res.status(400).json({ error: 'Only PDF, DOCX, and TXT job description files are allowed.' });
        return;
      }
      if (!validateFileSignature(req.file.buffer, ext)) {
        res.status(400).json({ error: 'Uploaded file does not match its extension format.' });
        return;
      }
      rawText = await extractDocumentText(req.file.buffer, ext);
      sourceType = ext.replace('.', '').toUpperCase();
      if (!jobTitle) {
        jobTitle = path.basename(req.file.originalname, ext).replace(/[_-]+/g, ' ');
      }
    }

    if (!jobTitle) {
      res.status(400).json({ error: 'Job Title is required.' });
      return;
    }
    if (!rawText || rawText.length < 25) {
      res.status(400).json({ error: 'Please provide a full job description (at least 25 characters).' });
      return;
    }

    const parsed = analyzeJobDescriptionText(rawText);

    const jobId = db.transaction(() => {
      const insJob = db
        .prepare(
          `INSERT INTO job_descriptions
            (user_id, job_title, company_name, raw_text, source_type, education_requirements, experience_requirements)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          userId,
          jobTitle,
          companyName || 'Target Organization',
          rawText,
          sourceType,
          JSON.stringify(parsed.educationRequirements),
          JSON.stringify(parsed.experienceRequirements)
        );
      const id = Number(insJob.lastInsertRowid);

      const insSkill = db.prepare(
        `INSERT INTO job_required_skills (job_id, skill_name, category, skill_type, requirement_type, required_level)
         VALUES (?, ?, ?, ?, ?, ?)`
      );
      for (const s of parsed.requiredSkills) {
        insSkill.run(id, s.skill_name, s.category, s.skill_type, s.requirement_type, s.required_level);
      }

      return id;
    })();

    const job = db.prepare('SELECT * FROM job_descriptions WHERE id = ?').get(jobId) as any;
    const requiredSkills = db.prepare('SELECT * FROM job_required_skills WHERE job_id = ?').all(jobId);

    res.status(201).json({
      message: 'Job description analyzed and saved.',
      job: {
        ...job,
        educationRequirements: JSON.parse(job.education_requirements || '[]'),
        experienceRequirements: JSON.parse(job.experience_requirements || '[]'),
      },
      requiredSkills,
    });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Job description analysis failed.' });
  }
});

router.get('/jobs', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const jobs = db
    .prepare('SELECT * FROM job_descriptions WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId) as any[];

  const enriched = jobs.map((j) => {
    const reqSkills = db.prepare('SELECT * FROM job_required_skills WHERE job_id = ?').all(j.id);
    return {
      ...j,
      educationRequirements: JSON.parse(j.education_requirements || '[]'),
      experienceRequirements: JSON.parse(j.experience_requirements || '[]'),
      requiredSkills: reqSkills,
    };
  });

  res.json({ jobs: enriched });
});

router.get('/jobs/:id', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const jobId = Number(req.params.id);
  const job = db
    .prepare('SELECT * FROM job_descriptions WHERE id = ? AND user_id = ?')
    .get(jobId, userId) as any;

  if (!job) {
    res.status(404).json({ error: 'Job description not found.' });
    return;
  }

  const requiredSkills = db.prepare('SELECT * FROM job_required_skills WHERE job_id = ?').all(job.id);
  res.json({
    job: {
      ...job,
      educationRequirements: JSON.parse(job.education_requirements || '[]'),
      experienceRequirements: JSON.parse(job.experience_requirements || '[]'),
    },
    requiredSkills,
  });
});

router.put('/jobs/:id', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const jobId = Number(req.params.id);
  const { requiredSkills, educationRequirements, experienceRequirements } = req.body || {};

  const job = db
    .prepare('SELECT id FROM job_descriptions WHERE id = ? AND user_id = ?')
    .get(jobId, userId);
  if (!job) {
    res.status(404).json({ error: 'Job description not found.' });
    return;
  }

  db.transaction(() => {
    if (educationRequirements || experienceRequirements) {
      db.prepare(
        `UPDATE job_descriptions SET
          education_requirements = COALESCE(?, education_requirements),
          experience_requirements = COALESCE(?, experience_requirements)
         WHERE id = ?`
      ).run(
        educationRequirements ? JSON.stringify(educationRequirements) : null,
        experienceRequirements ? JSON.stringify(experienceRequirements) : null,
        jobId
      );
    }

    if (Array.isArray(requiredSkills)) {
      db.prepare('DELETE FROM job_required_skills WHERE job_id = ?').run(jobId);
      const ins = db.prepare(
        `INSERT INTO job_required_skills (job_id, skill_name, category, skill_type, requirement_type, required_level)
         VALUES (?, ?, ?, ?, ?, ?)`
      );
      for (const s of requiredSkills) {
        if (!s.skill_name) continue;
        ins.run(
          jobId,
          String(s.skill_name).trim(),
          String(s.category || 'Tools and Technologies'),
          s.skill_type === 'soft' ? 'soft' : 'technical',
          s.requirement_type === 'Preferred' ? 'Preferred' : 'Mandatory',
          ['Beginner', 'Intermediate', 'Advanced'].includes(s.required_level)
            ? s.required_level
            : 'Intermediate'
        );
      }
    }
  })();

  const updatedSkills = db.prepare('SELECT * FROM job_required_skills WHERE job_id = ?').all(jobId);
  res.json({ message: 'Job requirements updated.', requiredSkills: updatedSkills });
});

router.delete('/jobs/:id', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const jobId = Number(req.params.id);
  const info = db.prepare('DELETE FROM job_descriptions WHERE id = ? AND user_id = ?').run(jobId, userId);
  if (info.changes === 0) {
    res.status(404).json({ error: 'Job description not found.' });
    return;
  }
  res.json({ message: 'Job description deleted.' });
});

// ==========================================
// MODULE 5: AI-BASED SKILL GAP ANALYSIS
// ==========================================

router.post('/skill-gap/analyze', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const { jobId } = req.body || {};

  if (!jobId) {
    res.status(400).json({ error: 'Please select an analyzed job description.' });
    return;
  }

  const job = db
    .prepare('SELECT * FROM job_descriptions WHERE id = ? AND user_id = ?')
    .get(Number(jobId), userId) as any;

  if (!job) {
    res.status(404).json({ error: 'Selected job description not found.' });
    return;
  }

  const requiredSkills = db
    .prepare('SELECT * FROM job_required_skills WHERE job_id = ?')
    .all(job.id) as RequiredSkillItem[];

  if (requiredSkills.length === 0) {
    res.status(400).json({ error: 'This job description has no extracted skill requirements to compare.' });
    return;
  }

  const studentSkills = getStudentSkillsForUser(userId);
  const resume = db.prepare('SELECT raw_text FROM resumes WHERE user_id = ? ORDER BY id DESC LIMIT 1').get(userId) as
    | { raw_text: string }
    | undefined;

  const result = performSkillGapAnalysis(
    studentSkills,
    requiredSkills,
    resume?.raw_text || '',
    job.raw_text || ''
  );

  const insert = db
    .prepare(
      `INSERT INTO skill_gap_results (
        user_id, job_id, match_percentage, cosine_similarity,
        matched_skills_json, weak_skills_json, missing_skills_json, category_breakdown_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      userId,
      job.id,
      result.matchPercentage,
      result.cosineSimilarity,
      JSON.stringify(result.matched),
      JSON.stringify(result.weak),
      JSON.stringify(result.missing),
      JSON.stringify(result.categoryBreakdown)
    );

  res.status(201).json({
    message: 'Skill gap analysis completed.',
    gapResult: {
      id: Number(insert.lastInsertRowid),
      jobId: job.id,
      jobTitle: job.job_title,
      companyName: job.company_name,
      matchPercentage: result.matchPercentage,
      cosineSimilarity: result.cosineSimilarity,
      matched: result.matched,
      weak: result.weak,
      missing: result.missing,
      categoryBreakdown: result.categoryBreakdown,
    },
  });
});

router.get('/skill-gap', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const rows = db
    .prepare(
      `SELECT g.*, j.job_title, j.company_name
       FROM skill_gap_results g
       JOIN job_descriptions j ON j.id = g.job_id
       WHERE g.user_id = ?
       ORDER BY g.created_at DESC`
    )
    .all(userId) as any[];

  const results = rows.map((r) => ({
    id: r.id,
    jobId: r.job_id,
    jobTitle: r.job_title,
    companyName: r.company_name,
    matchPercentage: r.match_percentage,
    cosineSimilarity: r.cosine_similarity,
    matched: JSON.parse(r.matched_skills_json),
    weak: JSON.parse(r.weak_skills_json),
    missing: JSON.parse(r.missing_skills_json),
    categoryBreakdown: JSON.parse(r.category_breakdown_json),
    createdAt: r.created_at,
  }));

  res.json({ results });
});

router.get('/skill-gap/:id', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const gapId = Number(req.params.id);
  const r = db
    .prepare(
      `SELECT g.*, j.job_title, j.company_name
       FROM skill_gap_results g
       JOIN job_descriptions j ON j.id = g.job_id
       WHERE g.id = ? AND g.user_id = ?`
    )
    .get(gapId, userId) as any;

  if (!r) {
    res.status(404).json({ error: 'Skill gap analysis not found.' });
    return;
  }

  res.json({
    gapResult: {
      id: r.id,
      jobId: r.job_id,
      jobTitle: r.job_title,
      companyName: r.company_name,
      matchPercentage: r.match_percentage,
      cosineSimilarity: r.cosine_similarity,
      matched: JSON.parse(r.matched_skills_json),
      weak: JSON.parse(r.weak_skills_json),
      missing: JSON.parse(r.missing_skills_json),
      categoryBreakdown: JSON.parse(r.category_breakdown_json),
      createdAt: r.created_at,
    },
  });
});

// ==========================================
// MODULE 6: AI CAREER RECOMMENDATION
// ==========================================

router.get('/careers', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const roles = db.prepare('SELECT * FROM career_roles ORDER BY id').all() as any[];
  const savedRecs = db
    .prepare('SELECT * FROM career_recommendations WHERE user_id = ?')
    .all(userId) as any[];

  const recByRole = new Map<number, any>();
  for (const rec of savedRecs) {
    recByRole.set(rec.career_role_id, rec);
  }

  const studentSkills = getStudentSkillsForUser(userId);
  const profile = db.prepare('SELECT * FROM student_profiles WHERE user_id = ?').get(userId) as any;

  const careers = roles.map((role) => {
    const reqSkillsRaw = JSON.parse(role.required_skills_json) as Array<{
      skill: string;
      level: ProficiencyLevel;
      weight: 'Mandatory' | 'Preferred';
      category: string;
    }>;

    const reqSkills: RequiredSkillItem[] = reqSkillsRaw.map((rs) => ({
      skill_name: rs.skill,
      category: rs.category,
      skill_type: rs.category === 'Soft Skills' ? 'soft' : 'technical',
      requirement_type: rs.weight,
      required_level: rs.level,
    }));

    const gap = performSkillGapAnalysis(
      studentSkills,
      reqSkills,
      `${profile?.career_interests || ''} ${profile?.branch || ''} ${profile?.degree || ''}`,
      `${role.role_name} ${role.description}`
    );

    const saved = recByRole.get(role.id);
    const isSelected = saved ? Boolean(saved.is_selected) : profile?.preferred_job_role === role.role_name;

    return {
      id: role.id,
      roleName: role.role_name,
      description: role.description,
      targetIndustries: role.target_industries,
      avgEntrySalary: role.avg_entry_salary,
      recommendedDegrees: role.recommended_degrees,
      requiredSkills: reqSkills,
      matchPercentage: gap.matchPercentage,
      cosineSimilarity: gap.cosineSimilarity,
      matchedSkills: gap.matched,
      weakSkills: gap.weak,
      missingSkills: gap.missing,
      isSelected,
    };
  });

  careers.sort((a, b) => b.matchPercentage - a.matchPercentage);
  res.json({ careers });
});

router.post('/careers/recommend', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const roles = db.prepare('SELECT * FROM career_roles ORDER BY id').all() as any[];
  const studentSkills = getStudentSkillsForUser(userId);
  const profile = db.prepare('SELECT * FROM student_profiles WHERE user_id = ?').get(userId) as any;
  const resume = db.prepare('SELECT raw_text FROM resumes WHERE user_id = ? ORDER BY id DESC LIMIT 1').get(userId) as
    | { raw_text: string }
    | undefined;

  const existingSelected = db
    .prepare('SELECT career_role_id FROM career_recommendations WHERE user_id = ? AND is_selected = 1')
    .get(userId) as { career_role_id: number } | undefined;

  const computed: any[] = [];

  db.transaction(() => {
    db.prepare('DELETE FROM career_recommendations WHERE user_id = ?').run(userId);

    const ins = db.prepare(
      `INSERT INTO career_recommendations (
        user_id, career_role_id, match_percentage, cosine_similarity,
        matched_skills_json, weak_skills_json, missing_skills_json, is_selected
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );

    for (const role of roles) {
      const reqSkillsRaw = JSON.parse(role.required_skills_json) as Array<{
        skill: string;
        level: ProficiencyLevel;
        weight: 'Mandatory' | 'Preferred';
        category: string;
      }>;
      const reqSkills: RequiredSkillItem[] = reqSkillsRaw.map((rs) => ({
        skill_name: rs.skill,
        category: rs.category,
        skill_type: rs.category === 'Soft Skills' ? 'soft' : 'technical',
        requirement_type: rs.weight,
        required_level: rs.level,
      }));

      const gap = performSkillGapAnalysis(
        studentSkills,
        reqSkills,
        `${profile?.career_interests || ''} ${profile?.branch || ''} ${resume?.raw_text || ''}`,
        `${role.role_name} ${role.description}`
      );

      // Small interest & education alignment bonus (capped cleanly within 100%)
      let alignmentBoost = 0;
      const interestStr = `${profile?.career_interests || ''} ${profile?.branch || ''}`.toLowerCase();
      if (interestStr.includes(role.role_name.toLowerCase())) alignmentBoost += 5;
      if (role.role_name.toLowerCase().includes('data') && interestStr.includes('data')) alignmentBoost += 3;
      const finalMatch = Math.min(100, Number((gap.matchPercentage + alignmentBoost).toFixed(1)));

      const isSelected =
        existingSelected?.career_role_id === role.id || profile?.preferred_job_role === role.role_name ? 1 : 0;

      ins.run(
        userId,
        role.id,
        finalMatch,
        gap.cosineSimilarity,
        JSON.stringify(gap.matched),
        JSON.stringify(gap.weak),
        JSON.stringify(gap.missing),
        isSelected
      );

      computed.push({
        id: role.id,
        roleName: role.role_name,
        description: role.description,
        targetIndustries: role.target_industries,
        avgEntrySalary: role.avg_entry_salary,
        recommendedDegrees: role.recommended_degrees,
        requiredSkills: reqSkills,
        matchPercentage: finalMatch,
        cosineSimilarity: gap.cosineSimilarity,
        matchedSkills: gap.matched,
        weakSkills: gap.weak,
        missingSkills: gap.missing,
        isSelected: Boolean(isSelected),
      });
    }
  })();

  computed.sort((a, b) => b.matchPercentage - a.matchPercentage);
  res.json({ message: 'AI career recommendations updated.', careers: computed });
});

router.post('/careers/select', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const { careerRoleId, roleName } = req.body || {};

  const role = careerRoleId
    ? (db.prepare('SELECT * FROM career_roles WHERE id = ?').get(Number(careerRoleId)) as any)
    : (db.prepare('SELECT * FROM career_roles WHERE role_name = ?').get(String(roleName)) as any);

  if (!role) {
    res.status(404).json({ error: 'Career role not found.' });
    return;
  }

  db.transaction(() => {
    db.prepare('UPDATE career_recommendations SET is_selected = 0 WHERE user_id = ?').run(userId);
    const existing = db
      .prepare('SELECT id FROM career_recommendations WHERE user_id = ? AND career_role_id = ?')
      .get(userId, role.id);
    if (existing) {
      db.prepare('UPDATE career_recommendations SET is_selected = 1 WHERE user_id = ? AND career_role_id = ?').run(
        userId,
        role.id
      );
    } else {
      db.prepare(
        `INSERT INTO career_recommendations (
          user_id, career_role_id, match_percentage, cosine_similarity,
          matched_skills_json, weak_skills_json, missing_skills_json, is_selected
        ) VALUES (?, ?, 0, 0, '[]', '[]', '[]', 1)`
      ).run(userId, role.id);
    }
    db.prepare('UPDATE student_profiles SET preferred_job_role = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?').run(
      role.role_name,
      userId
    );
  })();

  res.json({ message: `Selected ${role.role_name} as your target career.`, selectedRole: role.role_name });
});

// ==========================================
// MODULE 7: PERSONALIZED AI ROADMAP GENERATOR
// ==========================================

router.post('/roadmap/generate', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const { jobId, targetRole } = req.body || {};

  const studentSkills = getStudentSkillsForUser(userId);
  const profile = db.prepare('SELECT * FROM student_profiles WHERE user_id = ?').get(userId) as any;

  let resolvedRole = String(targetRole || profile?.preferred_job_role || '').trim();
  let weakSkills: any[] = [];
  let missingSkills: any[] = [];
  let resolvedJobId: number | null = null;
  let resolvedGapId: number | null = null;

  if (jobId) {
    const job = db.prepare('SELECT * FROM job_descriptions WHERE id = ? AND user_id = ?').get(Number(jobId), userId) as any;
    if (job) {
      resolvedJobId = job.id;
      resolvedRole = job.job_title;
      const reqSkills = db.prepare('SELECT * FROM job_required_skills WHERE job_id = ?').all(job.id) as RequiredSkillItem[];
      const gap = performSkillGapAnalysis(studentSkills, reqSkills);
      weakSkills = gap.weak;
      missingSkills = gap.missing;

      const latestGap = db
        .prepare('SELECT id FROM skill_gap_results WHERE user_id = ? AND job_id = ? ORDER BY id DESC LIMIT 1')
        .get(userId, job.id) as { id: number } | undefined;
      resolvedGapId = latestGap?.id || null;
    }
  }

  if (weakSkills.length === 0 && missingSkills.length === 0) {
    // Use selected career role or latest gap result
    if (!resolvedRole) resolvedRole = 'Data Analyst';
    const roleRow = db
      .prepare('SELECT * FROM career_roles WHERE LOWER(role_name) = LOWER(?)')
      .get(resolvedRole) as any;

    if (roleRow) {
      resolvedRole = roleRow.role_name;
      const reqSkillsRaw = JSON.parse(roleRow.required_skills_json) as Array<{
        skill: string;
        level: ProficiencyLevel;
        weight: 'Mandatory' | 'Preferred';
        category: string;
      }>;
      const reqSkills: RequiredSkillItem[] = reqSkillsRaw.map((rs) => ({
        skill_name: rs.skill,
        category: rs.category,
        skill_type: rs.category === 'Soft Skills' ? 'soft' : 'technical',
        requirement_type: rs.weight,
        required_level: rs.level,
      }));
      const gap = performSkillGapAnalysis(studentSkills, reqSkills);
      weakSkills = gap.weak;
      missingSkills = gap.missing;
    } else {
      const latestGap = db
        .prepare('SELECT * FROM skill_gap_results WHERE user_id = ? ORDER BY id DESC LIMIT 1')
        .get(userId) as any;
      if (latestGap) {
        resolvedGapId = latestGap.id;
        resolvedJobId = latestGap.job_id;
        weakSkills = JSON.parse(latestGap.weak_skills_json);
        missingSkills = JSON.parse(latestGap.missing_skills_json);
      }
    }
  }

  const { phases, totalWeeks } = buildPersonalizedRoadmapPhases(resolvedRole, weakSkills, missingSkills);

  const roadmapId = db.transaction(() => {
    db.prepare('DELETE FROM roadmaps WHERE user_id = ?').run(userId);
    const insMap = db
      .prepare(
        `INSERT INTO roadmaps (user_id, target_role, job_id, gap_result_id, title, total_weeks)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(
        userId,
        resolvedRole,
        resolvedJobId,
        resolvedGapId,
        `Personalized ${resolvedRole} Learning Roadmap`,
        totalWeeks
      );
    const id = Number(insMap.lastInsertRowid);

    const insTask = db.prepare(
      `INSERT INTO roadmap_tasks (
        roadmap_id, phase_number, skill_name, learning_objectives, priority,
        estimated_duration, resources_json, exercises_json, projects_json, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`
    );

    for (const p of phases) {
      insTask.run(
        id,
        p.phase_number,
        p.skill_name,
        p.learning_objectives,
        p.priority,
        p.estimated_duration,
        JSON.stringify(p.resources),
        JSON.stringify(p.exercises),
        JSON.stringify(p.projects)
      );
    }

    return id;
  })();

  const roadmap = db.prepare('SELECT * FROM roadmaps WHERE id = ?').get(roadmapId);
  const tasks = db
    .prepare('SELECT * FROM roadmap_tasks WHERE roadmap_id = ? ORDER BY phase_number')
    .all(roadmapId) as any[];

  res.status(201).json({
    message: 'Personalized AI roadmap generated.',
    roadmap,
    tasks: tasks.map((t) => ({
      ...t,
      resources: JSON.parse(t.resources_json),
      exercises: JSON.parse(t.exercises_json),
      projects: JSON.parse(t.projects_json),
    })),
  });
});

router.get('/roadmap', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const roadmap = db
    .prepare('SELECT * FROM roadmaps WHERE user_id = ? ORDER BY created_at DESC LIMIT 1')
    .get(userId) as any;

  if (!roadmap) {
    res.json({ roadmap: null, tasks: [] });
    return;
  }

  const tasks = db
    .prepare('SELECT * FROM roadmap_tasks WHERE roadmap_id = ? ORDER BY phase_number')
    .all(roadmap.id) as any[];

  res.json({
    roadmap,
    tasks: tasks.map((t) => ({
      ...t,
      resources: JSON.parse(t.resources_json),
      exercises: JSON.parse(t.exercises_json),
      projects: JSON.parse(t.projects_json),
    })),
  });
});

router.put('/roadmap/tasks/:id', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const taskId = Number(req.params.id);
  const { status } = req.body || {};

  if (!['pending', 'in_progress', 'completed'].includes(status)) {
    res.status(400).json({ error: 'Invalid task status.' });
    return;
  }

  const task = db
    .prepare(
      `SELECT rt.*, r.user_id
       FROM roadmap_tasks rt
       JOIN roadmaps r ON r.id = rt.roadmap_id
       WHERE rt.id = ? AND r.user_id = ?`
    )
    .get(taskId, userId) as any;

  if (!task) {
    res.status(404).json({ error: 'Roadmap task not found.' });
    return;
  }

  db.transaction(() => {
    db.prepare(
      `UPDATE roadmap_tasks
       SET status = ?, completed_at = CASE WHEN ? = 'completed' THEN CURRENT_TIMESTAMP ELSE NULL END
       WHERE id = ?`
    ).run(status, status, taskId);

    if (status === 'completed') {
      db.prepare(
        `INSERT INTO progress_records (user_id, activity_type, title, skill_name, hours_spent, status, notes)
         VALUES (?, 'roadmap_phase', ?, ?, 3.0, 'completed', ?)`
      ).run(
        userId,
        `Completed Phase ${task.phase_number}: ${task.skill_name}`,
        task.skill_name.replace(/\s*\(.*\)$/, ''),
        task.learning_objectives
      );
    }
  })();

  const updated = db.prepare('SELECT * FROM roadmap_tasks WHERE id = ?').get(taskId) as any;
  res.json({
    message: 'Roadmap task updated.',
    task: {
      ...updated,
      resources: JSON.parse(updated.resources_json),
      exercises: JSON.parse(updated.exercises_json),
      projects: JSON.parse(updated.projects_json),
    },
  });
});

// ==========================================
// MODULE 8: COURSES & CERTIFICATIONS
// ==========================================

router.get('/courses', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const resources = db.prepare('SELECT * FROM learning_resources ORDER BY id').all() as any[];
  const userCourses = db
    .prepare('SELECT * FROM student_courses WHERE user_id = ?')
    .all(userId) as Array<{ resource_id: number; status: string; progress_percent: number }>;

  const statusMap = new Map<number, { status: string; progress_percent: number }>();
  for (const uc of userCourses) {
    statusMap.set(uc.resource_id, { status: uc.status, progress_percent: uc.progress_percent });
  }

  // Determine student's weak & missing skills from latest gap result or selected career
  const latestGap = db
    .prepare('SELECT weak_skills_json, missing_skills_json FROM skill_gap_results WHERE user_id = ? ORDER BY id DESC LIMIT 1')
    .get(userId) as { weak_skills_json: string; missing_skills_json: string } | undefined;

  const prioritySkills = new Set<string>();
  if (latestGap) {
    const w = JSON.parse(latestGap.weak_skills_json || '[]');
    const m = JSON.parse(latestGap.missing_skills_json || '[]');
    for (const item of [...w, ...m]) {
      prioritySkills.add(String(item.skill_name).toLowerCase());
    }
  } else {
    const profile = db.prepare('SELECT preferred_job_role FROM student_profiles WHERE user_id = ?').get(userId) as any;
    const roleName = profile?.preferred_job_role || 'Data Analyst';
    const role = db.prepare('SELECT required_skills_json FROM career_roles WHERE role_name = ?').get(roleName) as any;
    if (role) {
      const stuSet = new Set(getStudentSkillsForUser(userId).map((s) => s.skill_name.toLowerCase()));
      for (const reqSkill of JSON.parse(role.required_skills_json)) {
        if (!stuSet.has(String(reqSkill.skill).toLowerCase())) {
          prioritySkills.add(String(reqSkill.skill).toLowerCase());
        }
      }
    }
  }

  const courses = resources.map((r) => {
    const saved = statusMap.get(r.id);
    const isRecommended = prioritySkills.has(r.related_skill.toLowerCase());
    return {
      ...r,
      isRecommended,
      userStatus: saved?.status || null,
      progressPercent: saved?.progress_percent || 0,
    };
  });

  // Sort recommended courses to the top
  courses.sort((a, b) => Number(b.isRecommended) - Number(a.isRecommended));
  res.json({ courses });
});

router.post('/courses/save', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const { resourceId, status } = req.body || {};
  const validStatus = ['saved', 'in_progress', 'completed'].includes(status) ? status : 'saved';
  const progress = validStatus === 'completed' ? 100 : validStatus === 'in_progress' ? 50 : 0;

  const resource = db.prepare('SELECT * FROM learning_resources WHERE id = ?').get(Number(resourceId)) as any;
  if (!resource) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }

  db.transaction(() => {
    db.prepare(
      `INSERT INTO student_courses (user_id, resource_id, status, progress_percent)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(user_id, resource_id) DO UPDATE SET
         status = excluded.status,
         progress_percent = excluded.progress_percent,
         updated_at = CURRENT_TIMESTAMP`
    ).run(userId, resource.id, validStatus, progress);

    if (validStatus === 'completed') {
      db.prepare(
        `INSERT INTO progress_records (user_id, activity_type, title, skill_name, hours_spent, status, notes)
         VALUES (?, 'course_completed', ?, ?, 4.0, 'completed', ?)`
      ).run(userId, `Completed Course: ${resource.course_name}`, resource.related_skill, resource.platform);
    }
  })();

  res.json({ message: 'Course status saved.', resourceId: resource.id, status: validStatus, progressPercent: progress });
});

router.put('/courses/:id', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const resourceId = Number(req.params.id);
  const { status } = req.body || {};
  const validStatus = ['saved', 'in_progress', 'completed'].includes(status) ? status : 'completed';
  const progress = validStatus === 'completed' ? 100 : validStatus === 'in_progress' ? 50 : 0;

  const resource = db.prepare('SELECT * FROM learning_resources WHERE id = ?').get(resourceId) as any;
  if (!resource) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }

  db.prepare(
    `INSERT INTO student_courses (user_id, resource_id, status, progress_percent)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, resource_id) DO UPDATE SET
       status = excluded.status,
       progress_percent = excluded.progress_percent,
       updated_at = CURRENT_TIMESTAMP`
  ).run(userId, resourceId, validStatus, progress);

  res.json({ message: 'Course updated.', resourceId, status: validStatus, progressPercent: progress });
});

// ==========================================
// MODULE 9: LEARNING PROGRESS TRACKING
// ==========================================

router.get('/progress', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const records = db
    .prepare('SELECT * FROM progress_records WHERE user_id = ? ORDER BY recorded_at DESC')
    .all(userId) as any[];

  const skills = getStudentSkillsForUser(userId);
  const roadmap = db.prepare('SELECT * FROM roadmaps WHERE user_id = ? ORDER BY id DESC LIMIT 1').get(userId) as any;
  const tasks = roadmap
    ? (db.prepare('SELECT * FROM roadmap_tasks WHERE roadmap_id = ? ORDER BY phase_number').all(roadmap.id) as any[])
    : [];

  const completedTasks = tasks.filter((t) => t.status === 'completed');
  const pendingTasks = tasks.filter((t) => t.status !== 'completed');
  const currentPhase = pendingTasks[0] || tasks[tasks.length - 1] || null;

  const completedCourses = db
    .prepare(
      `SELECT lr.*, sc.status, sc.progress_percent, sc.updated_at
       FROM student_courses sc
       JOIN learning_resources lr ON lr.id = sc.resource_id
       WHERE sc.user_id = ? AND sc.status = 'completed'`
    )
    .all(userId);

  const totalTasks = tasks.length;
  const roadmapProgress = totalTasks > 0 ? Math.round((completedTasks.length / totalTasks) * 100) : 0;

  // Build weekly activity series (last 7 days from progress_records)
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const weeklyMap = new Map<string, { day: string; hours: number; activities: number }>();
  for (const d of days) weeklyMap.set(d, { day: d, hours: 0, activities: 0 });

  for (const rec of records) {
    const dt = new Date(rec.recorded_at || Date.now());
    const dayIdx = (dt.getDay() + 6) % 7;
    const label = days[dayIdx];
    const bucket = weeklyMap.get(label)!;
    bucket.hours = Number((bucket.hours + Number(rec.hours_spent || 1)).toFixed(1));
    bucket.activities += 1;
  }

  res.json({
    summary: {
      overallProgress: roadmapProgress,
      completedSkillsCount: skills.filter((s) => s.proficiency_level !== 'Beginner').length,
      totalSkillsCount: skills.length,
      completedTasksCount: completedTasks.length,
      pendingTasksCount: pendingTasks.length,
      completedCoursesCount: completedCourses.length,
      currentPhase: currentPhase
        ? `Phase ${currentPhase.phase_number}: ${currentPhase.skill_name}`
        : 'Not started',
      totalLearningHours: records.reduce((acc, r) => acc + Number(r.hours_spent || 0), 0),
    },
    records,
    weeklyActivity: Array.from(weeklyMap.values()),
    skills,
    tasks,
    completedCourses,
  });
});

router.post('/progress', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const { activityType, title, skillName, hoursSpent, notes } = req.body || {};
  if (!title) {
    res.status(400).json({ error: 'Activity title is required.' });
    return;
  }
  const info = db
    .prepare(
      `INSERT INTO progress_records (user_id, activity_type, title, skill_name, hours_spent, status, notes)
       VALUES (?, ?, ?, ?, ?, 'completed', ?)`
    )
    .run(
      userId,
      String(activityType || 'study_session'),
      String(title).trim(),
      String(skillName || '').trim(),
      Number(hoursSpent || 1.5),
      String(notes || '').trim()
    );

  const record = db.prepare('SELECT * FROM progress_records WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ message: 'Learning activity logged.', record });
});

router.put('/progress/:id', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const id = Number(req.params.id);
  const { status, hoursSpent, notes } = req.body || {};

  const existing = db.prepare('SELECT id FROM progress_records WHERE id = ? AND user_id = ?').get(id, userId);
  if (!existing) {
    res.status(404).json({ error: 'Progress record not found.' });
    return;
  }

  db.prepare(
    `UPDATE progress_records
     SET status = COALESCE(?, status), hours_spent = COALESCE(?, hours_spent), notes = COALESCE(?, notes)
     WHERE id = ? AND user_id = ?`
  ).run(status || null, hoursSpent !== undefined ? Number(hoursSpent) : null, notes ?? null, id, userId);

  const updated = db.prepare('SELECT * FROM progress_records WHERE id = ?').get(id);
  res.json({ message: 'Progress record updated.', record: updated });
});

// ==========================================
// MODULE 10: FINAL CAREER READINESS DASHBOARD
// ==========================================

router.get('/dashboard', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const { user, profile } = getUserSummary(userId) as any;
  const skills = getStudentSkillsForUser(userId);
  const resume = db
    .prepare('SELECT id, file_name, analyzed_at FROM resumes WHERE user_id = ? ORDER BY id DESC LIMIT 1')
    .get(userId);

  const jobs = db
    .prepare('SELECT id, job_title, company_name, created_at FROM job_descriptions WHERE user_id = ? ORDER BY id DESC')
    .all(userId) as any[];

  const latestGap = db
    .prepare(
      `SELECT g.*, j.job_title, j.company_name
       FROM skill_gap_results g
       JOIN job_descriptions j ON j.id = g.job_id
       WHERE g.user_id = ?
       ORDER BY g.id DESC LIMIT 1`
    )
    .get(userId) as any;

  const selectedCareerRow = db
    .prepare(
      `SELECT cr.*, rec.match_percentage
       FROM career_recommendations rec
       JOIN career_roles cr ON cr.id = rec.career_role_id
       WHERE rec.user_id = ? AND rec.is_selected = 1
       LIMIT 1`
    )
    .get(userId) as any;

  const selectedCareer = selectedCareerRow?.role_name || profile?.preferred_job_role || 'Not selected yet';

  const roadmap = db.prepare('SELECT * FROM roadmaps WHERE user_id = ? ORDER BY id DESC LIMIT 1').get(userId) as any;
  const roadmapTasks = roadmap
    ? (db.prepare('SELECT * FROM roadmap_tasks WHERE roadmap_id = ? ORDER BY phase_number').all(roadmap.id) as any[])
    : [];

  const completedPhases = roadmapTasks.filter((t) => t.status === 'completed').length;
  const remainingTasks = roadmapTasks.filter((t) => t.status !== 'completed').length;
  const roadmapPct = roadmapTasks.length > 0 ? (completedPhases / roadmapTasks.length) * 100 : 0;

  const completedCoursesCount = (
    db
      .prepare("SELECT COUNT(*) as cnt FROM student_courses WHERE user_id = ? AND status = 'completed'")
      .get(userId) as { cnt: number }
  ).cnt;

  const progressRecordsCount = (
    db.prepare('SELECT COUNT(*) as cnt FROM progress_records WHERE user_id = ?').get(userId) as { cnt: number }
  ).cnt;

  // Determine matched/weak/missing from latest gap or fallback to selected career role
  let matchedSkills: any[] = [];
  let weakSkills: any[] = [];
  let missingSkills: any[] = [];
  let jobMatchPercentage = 0;
  let categoryBreakdown: any[] = [];
  let selectedJobTitle = latestGap?.job_title || (jobs[0]?.job_title ?? 'No Job Description Analyzed');
  let selectedCompany = latestGap?.company_name || (jobs[0]?.company_name ?? '');

  if (latestGap) {
    matchedSkills = JSON.parse(latestGap.matched_skills_json);
    weakSkills = JSON.parse(latestGap.weak_skills_json);
    missingSkills = JSON.parse(latestGap.missing_skills_json);
    jobMatchPercentage = latestGap.match_percentage;
    categoryBreakdown = JSON.parse(latestGap.category_breakdown_json);
  } else if (selectedCareer !== 'Not selected yet') {
    const roleRow = db.prepare('SELECT * FROM career_roles WHERE role_name = ?').get(selectedCareer) as any;
    if (roleRow) {
      const reqSkills = JSON.parse(roleRow.required_skills_json).map((rs: any) => ({
        skill_name: rs.skill,
        category: rs.category,
        skill_type: rs.category === 'Soft Skills' ? 'soft' : 'technical',
        requirement_type: rs.weight,
        required_level: rs.level,
      }));
      const gap = performSkillGapAnalysis(skills, reqSkills);
      matchedSkills = gap.matched;
      weakSkills = gap.weak;
      missingSkills = gap.missing;
      jobMatchPercentage = gap.matchPercentage;
      categoryBreakdown = gap.categoryBreakdown;
    }
  }

  const totalRequiredSkills = matchedSkills.length + weakSkills.length + missingSkills.length;

  // Career Readiness Score calculation from actual database metrics:
  // 45% Job/Role Match % + 25% Roadmap Completion % + 15% Profile & Skill Depth + 15% Course & Activity Consistency
  const skillCoverageScore = Math.min(100, skills.length * 10);
  const activityScore = Math.min(100, completedCoursesCount * 25 + progressRecordsCount * 10);
  const careerReadinessScore = Number(
    (
      jobMatchPercentage * 0.45 +
      roadmapPct * 0.25 +
      skillCoverageScore * 0.15 +
      activityScore * 0.15
    ).toFixed(1)
  );

  // Skill distribution by category
  const distMap = new Map<string, number>();
  for (const s of skills) {
    const short = s.category
      .replace('Artificial Intelligence and Machine Learning', 'AI & ML')
      .replace('Programming Languages', 'Programming')
      .replace('Database Management', 'Databases')
      .replace('Tools and Technologies', 'Tools');
    distMap.set(short, (distMap.get(short) || 0) + 1);
  }
  const skillDistribution = Array.from(distMap.entries()).map(([category, count]) => ({
    category,
    count,
  }));

  // Recommended next steps based on actual state
  const nextSteps: Array<{ title: string; actionPath: string; description: string }> = [];
  if (skills.length < 3) {
    nextSteps.push({
      title: 'Complete your Skill Assessment',
      actionPath: '/skills',
      description: 'Add your core technical and soft skills with accurate proficiency levels.',
    });
  }
  if (!resume) {
    nextSteps.push({
      title: 'Upload & Analyze your Resume',
      actionPath: '/resume',
      description: 'Extract verified projects, education, and skills from your PDF or DOCX resume.',
    });
  }
  if (jobs.length === 0) {
    nextSteps.push({
      title: 'Analyze a Target Job Description',
      actionPath: '/jobs',
      description: 'Paste or upload a real job description to benchmark your readiness.',
    });
  }
  if (!latestGap && jobs.length > 0) {
    nextSteps.push({
      title: 'Run AI Skill Gap Analysis',
      actionPath: '/skill-gap',
      description: 'Compare your confirmed skills against your analyzed job requirements.',
    });
  }
  if (roadmapTasks.length === 0) {
    nextSteps.push({
      title: 'Generate your Personalized AI Roadmap',
      actionPath: '/roadmap',
      description: 'Create a phased learning plan prioritizing your high-impact missing skills.',
    });
  } else if (remainingTasks > 0) {
    const nextTask = roadmapTasks.find((t) => t.status !== 'completed');
    if (nextTask) {
      nextSteps.push({
        title: `Complete Phase ${nextTask.phase_number}: ${nextTask.skill_name}`,
        actionPath: '/roadmap',
        description: nextTask.learning_objectives,
      });
    }
  }

  res.json({
    user,
    profile,
    selectedCareer,
    selectedJobTitle,
    selectedCompany,
    metrics: {
      totalUserSkills: skills.length,
      totalRequiredSkills,
      matchedCount: matchedSkills.length,
      weakCount: weakSkills.length,
      missingCount: missingSkills.length,
      jobMatchPercentage,
      careerReadinessScore,
      completedPhases,
      totalPhases: roadmapTasks.length,
      remainingTasks,
      completedCoursesCount,
      roadmapProgressPercentage: Number(roadmapPct.toFixed(1)),
    },
    matchedSkills,
    weakSkills,
    missingSkills,
    categoryBreakdown,
    skillDistribution,
    roadmap,
    roadmapTasks: roadmapTasks.map((t) => ({
      ...t,
      resources: JSON.parse(t.resources_json),
      exercises: JSON.parse(t.exercises_json),
      projects: JSON.parse(t.projects_json),
    })),
    nextSteps: nextSteps.slice(0, 4),
    hasResume: Boolean(resume),
    jobsCount: jobs.length,
  });
});

// ==========================================
// SETTINGS
// ==========================================

router.put('/settings/preferences', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const { emailNotifications, weeklyDigest } = req.body || {};
  db.prepare(
    `UPDATE student_profiles SET
      email_notifications = ?,
      weekly_digest = ?,
      updated_at = CURRENT_TIMESTAMP
     WHERE user_id = ?`
  ).run(emailNotifications ? 1 : 0, weeklyDigest ? 1 : 0, userId);
  res.json({ message: 'Notification preferences updated.' });
});

router.put('/settings/password', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword || String(newPassword).length < 8) {
    res.status(400).json({ error: 'Current password and a new password (8+ chars) are required.' });
    return;
  }

  const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(userId) as
    | { password_hash: string }
    | undefined;
  if (!user || !verifyPassword(String(currentPassword), user.password_hash)) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }

  const newHash = hashPassword(String(newPassword));
  db.prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(newHash, userId);
  res.json({ message: 'Password updated successfully.' });
});

export default router;
