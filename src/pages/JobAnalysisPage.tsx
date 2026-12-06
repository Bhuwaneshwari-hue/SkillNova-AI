import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, FileUp, GitCompare, Plus, Save, Trash2 } from 'lucide-react';
import { api } from '../services/api';

interface JobSkill {
  id?: number;
  skill_name: string;
  category: string;
  skill_type: 'technical' | 'soft';
  requirement_type: 'Mandatory' | 'Preferred';
  required_level: 'Beginner' | 'Intermediate' | 'Advanced';
}

export default function JobAnalysisPage() {
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [mode, setMode] = useState<'paste' | 'upload'>('paste');
  const [jobTitle, setJobTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const [jobs, setJobs] = useState<any[]>([]);
  const [activeJob, setActiveJob] = useState<any>(null);
  const [editableSkills, setEditableSkills] = useState<JobSkill[]>([]);

  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillReqType, setNewSkillReqType] = useState<'Mandatory' | 'Preferred'>('Mandatory');
  const [newSkillLevel, setNewSkillLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');

  const loadJobs = async () => {
    try {
      const res = await api.get('/jobs');
      const list = res.data.jobs || [];
      setJobs(list);
      if (list.length > 0 && !activeJob) {
        setActiveJob(list[0]);
        setEditableSkills(list[0].requiredSkills || []);
      }
    } catch {
      setError('Failed to fetch saved job descriptions.');
    }
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const handleAnalyzePaste = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    if (!jobTitle.trim() || !jobDescription.trim()) {
      setError('Please enter both Job Title and Job Description text.');
      return;
    }

    setAnalyzing(true);
    try {
      const res = await api.post('/jobs/analyze', {
        jobTitle: jobTitle.trim(),
        companyName: companyName.trim(),
        jobDescription: jobDescription.trim(),
      });
      const created = {
        ...res.data.job,
        requiredSkills: res.data.requiredSkills || [],
      };
      setActiveJob(created);
      setEditableSkills(created.requiredSkills);
      setFeedback('Job description analyzed and requirements extracted.');
      setJobTitle('');
      setCompanyName('');
      setJobDescription('');
      await loadJobs();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not analyze job description.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAnalyzeUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    if (!selectedFile) {
      setError('Please choose a PDF, DOCX, or TXT file.');
      return;
    }

    setAnalyzing(true);
    try {
      const fd = new FormData();
      fd.append('file', selectedFile);
      if (jobTitle.trim()) fd.append('jobTitle', jobTitle.trim());
      if (companyName.trim()) fd.append('companyName', companyName.trim());

      const res = await api.post('/jobs/analyze', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const created = {
        ...res.data.job,
        requiredSkills: res.data.requiredSkills || [],
      };
      setActiveJob(created);
      setEditableSkills(created.requiredSkills);
      setSelectedFile(null);
      setJobTitle('');
      setCompanyName('');
      setFeedback('Uploaded job description parsed and saved.');
      await loadJobs();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Failed to parse uploaded job description.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveRequirements = async () => {
    if (!activeJob) return;
    setSaving(true);
    setError('');
    setFeedback('');
    try {
      await api.put(`/jobs/${activeJob.id}`, {
        requiredSkills: editableSkills,
      });
      setFeedback('Job requirements confirmed and updated in database.');
      await loadJobs();
    } catch {
      setError('Could not save requirement updates.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddCustomRequirement = () => {
    if (!newSkillName.trim()) return;
    setEditableSkills((prev) => [
      ...prev,
      {
        skill_name: newSkillName.trim(),
        category: 'Tools and Technologies',
        skill_type: 'technical',
        requirement_type: newSkillReqType,
        required_level: newSkillLevel,
      },
    ]);
    setNewSkillName('');
  };

  const handleDeleteJob = async (id: number) => {
    try {
      await api.delete(`/jobs/${id}`);
      if (activeJob?.id === id) {
        setActiveJob(null);
        setEditableSkills([]);
      }
      await loadJobs();
    } catch {
      setError('Failed to delete job description.');
    }
  };

  const mandatory = editableSkills.filter((s) => s.requirement_type === 'Mandatory');
  const preferred = editableSkills.filter((s) => s.requirement_type === 'Preferred');
  const technical = editableSkills.filter((s) => s.skill_type === 'technical');
  const soft = editableSkills.filter((s) => s.skill_type === 'soft');

  return (
    <div className="space-y-6">
      {/* Input Section */}
      <div className="sn-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Analyze Company Job Description
            </h2>
            <p className="text-sm text-[#A5C7FF] mt-0.5">
              Paste a live job posting or upload a PDF, DOCX, or TXT file to extract mandatory & preferred skills.
            </p>
          </div>
          <div className="inline-flex p-1 bg-[#030B2B]/80 border border-[#0066FF]/30 rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => setMode('paste')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                mode === 'paste'
                  ? 'bg-gradient-to-r from-[#0066FF] to-[#7028FF] text-white'
                  : 'text-[#A5C7FF] hover:text-white'
              }`}
            >
              Paste Job Description
            </button>
            <button
              type="button"
              onClick={() => setMode('upload')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                mode === 'upload'
                  ? 'bg-gradient-to-r from-[#0066FF] to-[#7028FF] text-white'
                  : 'text-[#A5C7FF] hover:text-white'
              }`}
            >
              Upload File (PDF/DOCX/TXT)
            </button>
          </div>
        </div>

        {feedback && (
          <div className="mb-4 p-3.5 sn-alert-success flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}
        {error && <div className="mb-4 p-3.5 sn-alert-error">{error}</div>}

        {mode === 'paste' ? (
          <form onSubmit={handleAnalyzePaste} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#A5C7FF] mb-1.5">
                  Job Title *
                </label>
                <input
                  type="text"
                  required
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g. Junior Data Analyst"
                  className="sn-input px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A5C7FF] mb-1.5">
                  Company Name
                </label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g. FinSight Analytics"
                  className="sn-input px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A5C7FF] mb-1.5">
                Job Description Text *
              </label>
              <textarea
                rows={6}
                required
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the full job responsibilities, required qualifications, mandatory technical skills, and preferred skills..."
                className="sn-input px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="flex justify-end">
              <button type="submit" disabled={analyzing} className="sn-btn-primary px-5 py-2.5 text-sm">
                {analyzing ? 'Extracting Requirements...' : 'Analyse Job Description'}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleAnalyzeUpload} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#A5C7FF] mb-1.5">
                  Job Title (Optional, auto-filled from filename)
                </label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g. Business Analyst"
                  className="sn-input px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A5C7FF] mb-1.5">
                  Company Name
                </label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g. Deloitte"
                  className="sn-input px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="border-2 border-dashed border-[#0066FF]/35 rounded-2xl p-6 text-center bg-[#030B2B]/55">
              <FileUp className="w-8 h-8 text-[#00D4FF] mx-auto" />
              <p className="mt-2 text-sm font-medium text-white">
                Select a PDF, DOCX, or TXT Job Description file
              </p>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.docx,.txt"
                className="hidden"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="mt-3 sn-btn-secondary px-4 py-2 text-xs"
              >
                Choose File
              </button>
              {selectedFile && (
                <p className="mt-2 text-xs text-[#00D4FF] font-medium">
                  Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
                </p>
              )}
            </div>

            <div className="flex justify-end">
              <button type="submit" disabled={analyzing} className="sn-btn-primary px-5 py-2.5 text-sm">
                {analyzing ? 'Parsing Document...' : 'Upload & Analyse Job Description'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Saved JDs Switcher */}
      {jobs.length > 0 && (
        <div className="sn-card p-5">
          <h3 className="font-display text-sm font-bold text-white mb-3">
            Saved Job Descriptions ({jobs.length})
          </h3>
          <div className="flex flex-wrap gap-2.5">
            {jobs.map((job) => (
              <div
                key={job.id}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-sm transition-colors ${
                  activeJob?.id === job.id
                    ? 'border-[#00D4FF] bg-gradient-to-r from-[#0066FF]/30 to-[#7028FF]/30 text-white font-semibold'
                    : 'border-[#0066FF]/30 bg-[#030B2B]/65 text-[#A5C7FF] hover:text-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveJob(job);
                    setEditableSkills(job.requiredSkills || []);
                  }}
                  className="text-left cursor-pointer"
                >
                  {job.job_title} · {job.company_name}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteJob(job.id)}
                  className="text-[#A5C7FF] hover:text-rose-400 cursor-pointer"
                  aria-label="Delete job"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Extracted Requirements View */}
      {activeJob && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sn-card p-4">
              <p className="text-xs text-[#A5C7FF]">Mandatory Skills</p>
              <p className="font-display text-2xl font-bold text-[#00D4FF] tabular-nums mt-1">
                {mandatory.length}
              </p>
            </div>
            <div className="sn-card p-4">
              <p className="text-xs text-[#A5C7FF]">Preferred Skills</p>
              <p className="font-display text-2xl font-bold text-white tabular-nums mt-1">
                {preferred.length}
              </p>
            </div>
            <div className="sn-card p-4">
              <p className="text-xs text-[#A5C7FF]">Technical Skills</p>
              <p className="font-display text-2xl font-bold text-white tabular-nums mt-1">
                {technical.length}
              </p>
            </div>
            <div className="sn-card p-4">
              <p className="text-xs text-[#A5C7FF]">Soft Skills</p>
              <p className="font-display text-2xl font-bold text-white tabular-nums mt-1">
                {soft.length}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="sn-card p-5">
              <h4 className="font-display text-sm font-bold text-white mb-2">
                Educational Requirements
              </h4>
              {activeJob.educationRequirements?.length ? (
                <ul className="space-y-1.5 text-sm text-[#E2EEFF] list-disc pl-5">
                  {activeJob.educationRequirements.map((req: string, i: number) => (
                    <li key={i}>{req}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-[#A5C7FF]">No explicit degree lines detected.</p>
              )}
            </div>
            <div className="sn-card p-5">
              <h4 className="font-display text-sm font-bold text-white mb-2">
                Experience Requirements
              </h4>
              {activeJob.experienceRequirements?.length ? (
                <ul className="space-y-1.5 text-sm text-[#E2EEFF] list-disc pl-5">
                  {activeJob.experienceRequirements.map((req: string, i: number) => (
                    <li key={i}>{req}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-[#A5C7FF]">No explicit years-of-experience lines detected.</p>
              )}
            </div>
          </div>

          {/* Editable Requirements Table */}
          <div className="sn-card p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#00D4FF]/15">
              <div>
                <h3 className="font-display text-base font-bold text-white">
                  Extracted Skill Requirements — {activeJob.job_title}
                </h3>
                <p className="text-xs text-[#A5C7FF] mt-0.5">
                  Review, adjust requirement type or target proficiency, then compare against your skill profile.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleSaveRequirements}
                  disabled={saving}
                  className="sn-btn-secondary px-4 py-2 text-xs"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'Saving...' : 'Confirm Requirements'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/skill-gap?jobId=${activeJob.id}`)}
                  className="sn-btn-primary px-4 py-2 text-xs"
                >
                  <GitCompare className="w-3.5 h-3.5" />
                  <span>Run Skill Gap Analysis</span>
                </button>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#00D4FF]/20 text-xs font-semibold text-[#A5C7FF]">
                    <th className="py-2.5 px-3">Skill</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">Classification</th>
                    <th className="py-2.5 px-3">Required Level</th>
                    <th className="py-2.5 px-3 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0066FF]/15 text-sm">
                  {editableSkills.map((sk, idx) => (
                    <tr key={`${sk.skill_name}-${idx}`} className="hover:bg-[#0066FF]/10">
                      <td className="py-2.5 px-3 font-semibold text-white">{sk.skill_name}</td>
                      <td className="py-2.5 px-3 text-[#A5C7FF] text-xs">{sk.category}</td>
                      <td className="py-2.5 px-3">
                        <select
                          value={sk.requirement_type}
                          onChange={(e) =>
                            setEditableSkills((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, requirement_type: e.target.value as any } : item
                              )
                            )
                          }
                          className="sn-input px-2.5 py-1 text-xs w-auto"
                        >
                          <option value="Mandatory" className="bg-[#030B2B]">Mandatory</option>
                          <option value="Preferred" className="bg-[#030B2B]">Preferred</option>
                        </select>
                      </td>
                      <td className="py-2.5 px-3">
                        <select
                          value={sk.required_level}
                          onChange={(e) =>
                            setEditableSkills((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, required_level: e.target.value as any } : item
                              )
                            )
                          }
                          className="sn-input px-2.5 py-1 text-xs w-auto"
                        >
                          <option value="Beginner" className="bg-[#030B2B]">Beginner</option>
                          <option value="Intermediate" className="bg-[#030B2B]">Intermediate</option>
                          <option value="Advanced" className="bg-[#030B2B]">Advanced</option>
                        </select>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setEditableSkills((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1 text-[#A5C7FF] hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 pt-4 border-t border-[#00D4FF]/15 flex flex-wrap items-center gap-2.5">
              <input
                type="text"
                value={newSkillName}
                onChange={(e) => setNewSkillName(e.target.value)}
                placeholder="Add another required skill..."
                className="sn-input px-3 py-1.5 text-sm max-w-xs"
              />
              <select
                value={newSkillReqType}
                onChange={(e) => setNewSkillReqType(e.target.value as any)}
                className="sn-input px-2.5 py-1.5 text-xs w-auto"
              >
                <option value="Mandatory" className="bg-[#030B2B]">Mandatory</option>
                <option value="Preferred" className="bg-[#030B2B]">Preferred</option>
              </select>
              <select
                value={newSkillLevel}
                onChange={(e) => setNewSkillLevel(e.target.value as any)}
                className="sn-input px-2.5 py-1.5 text-xs w-auto"
              >
                <option value="Beginner" className="bg-[#030B2B]">Beginner</option>
                <option value="Intermediate" className="bg-[#030B2B]">Intermediate</option>
                <option value="Advanced" className="bg-[#030B2B]">Advanced</option>
              </select>
              <button
                type="button"
                onClick={handleAddCustomRequirement}
                className="sn-btn-primary px-3.5 py-1.5 text-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
