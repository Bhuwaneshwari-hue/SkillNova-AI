import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Briefcase,
  CheckCircle2,
  Cpu,
  FileText,
  FolderGit2,
  GraduationCap,
  RefreshCw,
  Save,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { api } from '../services/api';

interface ExtractedSkill {
  id?: number;
  skill_name: string;
  skill_type: 'technical' | 'soft';
  category: string;
  inferred_level: 'Beginner' | 'Intermediate' | 'Advanced';
  confidence: number;
  evidence: string;
  confirmed?: number;
}

export default function ResumeAnalysisPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [resume, setResume] = useState<any>(null);
  const [extractedSkills, setExtractedSkills] = useState<ExtractedSkill[]>([]);
  const [education, setEducation] = useState<string[]>([]);
  const [projects, setProjects] = useState<string[]>([]);
  const [certifications, setCertifications] = useState<string[]>([]);
  const [experience, setExperience] = useState<string[]>([]);

  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const loadResume = async () => {
    try {
      const res = await api.get('/resume');
      const r = res.data.resume;
      setResume(r);
      setExtractedSkills(res.data.extractedSkills || []);
      if (r) {
        setEducation(r.education || []);
        setProjects(r.projects || []);
        setCertifications(r.certifications || []);
        setExperience(r.experience || []);
      } else {
        setEducation([]);
        setProjects([]);
        setCertifications([]);
        setExperience([]);
      }
    } catch {
      setError('Failed to load resume data.');
    }
  };

  useEffect(() => {
    loadResume();
  }, []);

  const handleFilePicked = (file?: File) => {
    if (!file) return;
    const name = file.name.toLowerCase();
    if (!name.endsWith('.pdf') && !name.endsWith('.docx')) {
      setError('Only PDF and DOCX files are supported.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('File size exceeds 5 MB limit.');
      return;
    }
    setError('');
    setFeedback('');
    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError('Please select a resume file first.');
      return;
    }
    setUploading(true);
    setUploadProgress(0);
    setError('');
    setFeedback('');

    try {
      const formData = new FormData();
      formData.append('resume', selectedFile);

      await api.post('/resume/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (evt.total) {
            setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
          }
        },
      });
      setSelectedFile(null);
      setFeedback('Resume uploaded and text extracted. Click "Analyse Resume" to detect skills and sections.');
      await loadResume();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Resume upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleAnalyze = async () => {
    setAnalyzing(true);
    setError('');
    setFeedback('');
    try {
      const res = await api.post('/resume/analyze');
      setExtractedSkills(res.data.extractedSkills || []);
      setEducation(res.data.education || []);
      setProjects(res.data.projects || []);
      setCertifications(res.data.certifications || []);
      setExperience(res.data.experience || []);
      setFeedback(
        'Analysis complete. Mentioning a technology does not assume mastery — review and confirm your proficiency levels below before saving.'
      );
      await loadResume();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Failed to analyze resume.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDeleteResume = async () => {
    setError('');
    setFeedback('');
    try {
      await api.delete('/resume');
      setSelectedFile(null);
      setResume(null);
      setExtractedSkills([]);
      setEducation([]);
      setProjects([]);
      setCertifications([]);
      setExperience([]);
      setFeedback('Resume removed.');
    } catch {
      setError('Could not delete resume.');
    }
  };

  const updateSkillLevel = (idx: number, level: 'Beginner' | 'Intermediate' | 'Advanced') => {
    setExtractedSkills((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, inferred_level: level } : item))
    );
  };

  const removeExtractedSkill = (idx: number) => {
    setExtractedSkills((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleConfirmSave = async () => {
    if (!resume) return;
    setSaving(true);
    setError('');
    setFeedback('');
    try {
      await api.post('/resume/confirm', {
        resumeId: resume.id,
        skills: extractedSkills,
        education,
        projects,
        certifications,
        experience,
      });
      setFeedback('Confirmed resume skills and sections saved to your Skill Assessment profile.');
      await loadResume();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Failed to confirm skills.');
    } finally {
      setSaving(false);
    }
  };

  const technicalSkills = extractedSkills
    .map((s, idx) => ({ ...s, _idx: idx }))
    .filter((s) => s.skill_type === 'technical');
  const softSkills = extractedSkills
    .map((s, idx) => ({ ...s, _idx: idx }))
    .filter((s) => s.skill_type === 'soft');

  return (
    <div className="space-y-6">
      {/* Upload Card */}
      <div className="sn-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Upload & Parse Your Resume
            </h2>
            <p className="text-sm text-[#A5C7FF] mt-0.5">
              Supports real PDF and DOCX documents (max 5 MB). Extracted skills require your confirmation.
            </p>
          </div>
          {resume && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="sn-btn-secondary px-3.5 py-2 text-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Replace Resume</span>
            </button>
          )}
        </div>

        {feedback && (
          <div className="mb-4 p-3.5 sn-alert-success flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}
        {error && <div className="mb-4 p-3.5 sn-alert-error">{error}</div>}

        {/* Drag and drop zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            handleFilePicked(e.dataTransfer.files?.[0]);
          }}
          className={`border-2 border-dashed rounded-2xl p-8 text-center transition-colors ${
            dragActive
              ? 'border-[#00D4FF] bg-[#0066FF]/15'
              : 'border-[#0066FF]/35 bg-[#030B2B]/55'
          }`}
        >
          <UploadCloud className="w-10 h-10 text-[#00D4FF] mx-auto" />
          <p className="mt-3 text-sm font-semibold text-white">
            Drag and drop your resume here
          </p>
          <p className="text-xs text-[#A5C7FF] mt-1">PDF or DOCX format · Up to 5 MB</p>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx"
            className="hidden"
            onChange={(e) => handleFilePicked(e.target.files?.[0])}
          />

          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="sn-btn-secondary px-4 py-2 text-sm"
            >
              Browse Files
            </button>
            {selectedFile && (
              <button
                type="button"
                onClick={handleUpload}
                disabled={uploading}
                className="sn-btn-primary px-4 py-2 text-sm"
              >
                {uploading ? `Uploading (${uploadProgress}%)...` : 'Upload Resume'}
              </button>
            )}
          </div>

          {selectedFile && (
            <div className="mt-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#071A46]/80 border border-[#00D4FF]/30 text-xs text-white">
              <FileText className="w-4 h-4 text-[#00D4FF]" />
              <span className="font-medium">{selectedFile.name}</span>
              <span className="text-[#A5C7FF] tabular-nums">
                ({(selectedFile.size / 1024).toFixed(1)} KB)
              </span>
            </div>
          )}

          {uploading && (
            <div className="mt-4 max-w-xs mx-auto bg-[#030B2B] rounded-full h-2 overflow-hidden border border-[#0066FF]/30">
              <div
                className="bg-gradient-to-r from-[#00D4FF] to-[#7028FF] h-2 transition-all"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          )}
        </div>

        {/* Active Uploaded Resume Bar */}
        {resume && (
          <div className="mt-5 p-4 rounded-xl border border-[#00D4FF]/25 bg-[#030B2B]/65 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0066FF] to-[#7028FF] text-white flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">{resume.file_name}</p>
                <p className="text-xs text-[#A5C7FF] tabular-nums">
                  {resume.file_type} · {(resume.file_size / 1024).toFixed(1)} KB · Uploaded{' '}
                  {new Date(resume.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={analyzing}
                className="sn-btn-primary px-4 py-2 text-sm"
              >
                {analyzing ? 'Analyzing Document...' : 'Analyse Resume'}
              </button>
              <button
                type="button"
                onClick={handleDeleteResume}
                className="p-2.5 border border-[#00D4FF]/25 bg-[#071A46]/70 text-[#A5C7FF] hover:text-rose-400 hover:border-rose-400/40 rounded-xl cursor-pointer transition-colors"
                aria-label="Delete resume"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Extracted Review Results */}
      {resume && (extractedSkills.length > 0 || education.length > 0 || projects.length > 0) && (
        <>
          <div className="sn-card p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#00D4FF]/15">
              <div>
                <h3 className="font-display text-base font-bold text-white">
                  Review & Confirm Extracted Skills ({extractedSkills.length})
                </h3>
                <p className="text-xs text-[#A5C7FF] mt-0.5">
                  Adjust proficiency levels based on actual project mastery, remove false matches, then save to your profile.
                </p>
              </div>
              <button
                type="button"
                onClick={handleConfirmSave}
                disabled={saving}
                className="sn-btn-primary px-4 py-2.5 text-sm shrink-0"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Confirm & Save to Profile'}</span>
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <h4 className="flex items-center gap-2 text-sm font-semibold text-white mb-3">
                  <Cpu className="w-4 h-4 text-[#00D4FF]" />
                  <span>Technical Skills ({technicalSkills.length})</span>
                </h4>
                {technicalSkills.length === 0 ? (
                  <p className="text-xs text-[#A5C7FF]">No technical skills matched yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {technicalSkills.map((skill) => (
                      <div
                        key={skill.skill_name}
                        className="p-3.5 rounded-xl bg-[#030B2B]/65 border border-[#0066FF]/25 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white">{skill.skill_name}</p>
                          <p className="text-xs text-[#00D4FF] truncate">{skill.category}</p>
                          {skill.evidence && (
                            <p className="text-xs text-[#A5C7FF]/80 truncate mt-0.5">
                              {skill.evidence}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <select
                            value={skill.inferred_level}
                            onChange={(e) => updateSkillLevel(skill._idx, e.target.value as any)}
                            className="sn-input px-2.5 py-1.5 text-xs font-medium"
                          >
                            <option value="Beginner" className="bg-[#030B2B]">Beginner</option>
                            <option value="Intermediate" className="bg-[#030B2B]">Intermediate</option>
                            <option value="Advanced" className="bg-[#030B2B]">Advanced</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => removeExtractedSkill(skill._idx)}
                            className="p-1.5 text-[#A5C7FF] hover:text-rose-400 cursor-pointer"
                            aria-label={`Remove ${skill.skill_name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h4 className="flex items-center gap-2 text-sm font-semibold text-white mb-3">
                  <Briefcase className="w-4 h-4 text-[#7028FF]" />
                  <span>Soft Skills ({softSkills.length})</span>
                </h4>
                {softSkills.length === 0 ? (
                  <p className="text-xs text-[#A5C7FF]">No soft skills detected in resume text.</p>
                ) : (
                  <div className="space-y-2.5">
                    {softSkills.map((skill) => (
                      <div
                        key={skill.skill_name}
                        className="p-3.5 rounded-xl bg-[#030B2B]/65 border border-[#0066FF]/25 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white">{skill.skill_name}</p>
                          <p className="text-xs text-[#A5C7FF] truncate">{skill.evidence}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <select
                            value={skill.inferred_level}
                            onChange={(e) => updateSkillLevel(skill._idx, e.target.value as any)}
                            className="sn-input px-2.5 py-1.5 text-xs font-medium"
                          >
                            <option value="Beginner" className="bg-[#030B2B]">Beginner</option>
                            <option value="Intermediate" className="bg-[#030B2B]">Intermediate</option>
                            <option value="Advanced" className="bg-[#030B2B]">Advanced</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => removeExtractedSkill(skill._idx)}
                            className="p-1.5 text-[#A5C7FF] hover:text-rose-400 cursor-pointer"
                            aria-label={`Remove ${skill.skill_name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="sn-card p-5">
              <h4 className="flex items-center gap-2 font-display text-sm font-bold text-white mb-3">
                <GraduationCap className="w-4 h-4 text-[#00D4FF]" />
                <span>Extracted Education</span>
              </h4>
              {education.length === 0 ? (
                <p className="text-xs text-[#A5C7FF]">No education lines extracted.</p>
              ) : (
                <ul className="space-y-2 text-sm text-[#E2EEFF] list-disc pl-5">
                  {education.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="sn-card p-5">
              <h4 className="flex items-center gap-2 font-display text-sm font-bold text-white mb-3">
                <FolderGit2 className="w-4 h-4 text-[#00D4FF]" />
                <span>Extracted Projects</span>
              </h4>
              {projects.length === 0 ? (
                <p className="text-xs text-[#A5C7FF]">No project lines extracted.</p>
              ) : (
                <ul className="space-y-2 text-sm text-[#E2EEFF] list-disc pl-5">
                  {projects.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="sn-card p-5">
              <h4 className="flex items-center gap-2 font-display text-sm font-bold text-white mb-3">
                <Award className="w-4 h-4 text-[#7028FF]" />
                <span>Extracted Certifications</span>
              </h4>
              {certifications.length === 0 ? (
                <p className="text-xs text-[#A5C7FF]">No certifications detected.</p>
              ) : (
                <ul className="space-y-2 text-sm text-[#E2EEFF] list-disc pl-5">
                  {certifications.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="sn-card p-5">
              <h4 className="flex items-center gap-2 font-display text-sm font-bold text-white mb-3">
                <Briefcase className="w-4 h-4 text-[#7028FF]" />
                <span>Extracted Experience & Internships</span>
              </h4>
              {experience.length === 0 ? (
                <p className="text-xs text-[#A5C7FF]">No internship or work experience lines detected.</p>
              ) : (
                <ul className="space-y-2 text-sm text-[#E2EEFF] list-disc pl-5">
                  {experience.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
