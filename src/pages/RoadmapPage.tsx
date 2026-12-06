import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Map,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { downloadRoadmapPdf } from '../utils/pdfExport';

const ROLE_OPTIONS = [
  'Data Analyst',
  'Business Analyst',
  'Data Scientist',
  'Machine Learning Engineer',
  'Python Developer',
  'Web Developer',
  'Software Developer',
  'AI Engineer',
];

export default function RoadmapPage() {
  const { user, profile } = useAuth();
  const [searchParams] = useSearchParams();
  const jobIdParam = searchParams.get('jobId');
  const roleParam = searchParams.get('role');

  const [roadmap, setRoadmap] = useState<any>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [targetRole, setTargetRole] = useState(
    roleParam || profile?.preferred_job_role || 'Data Analyst'
  );
  const [jobs, setJobs] = useState<any[]>([]);
  const [selectedJobId, setSelectedJobId] = useState(jobIdParam || '');

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const loadRoadmap = async () => {
    try {
      const [mapRes, jobsRes] = await Promise.all([api.get('/roadmap'), api.get('/jobs')]);
      setRoadmap(mapRes.data.roadmap);
      setTasks(mapRes.data.tasks || []);
      setJobs(jobsRes.data.jobs || []);
      if (mapRes.data.roadmap?.target_role && !roleParam) {
        setTargetRole(mapRes.data.roadmap.target_role);
      }
    } catch {
      setError('Failed to fetch your learning roadmap.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoadmap();
  }, []);

  const handleGenerate = async () => {
    setGenerating(true);
    setError('');
    setFeedback('');
    try {
      const res = await api.post('/roadmap/generate', {
        targetRole,
        jobId: selectedJobId ? Number(selectedJobId) : undefined,
      });
      setRoadmap(res.data.roadmap);
      setTasks(res.data.tasks || []);
      setFeedback(
        'Personalized roadmap generated using only your weak and missing skills — mastered skills are omitted.'
      );
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not generate roadmap.');
    } finally {
      setGenerating(false);
    }
  };

  const handleUpdateStatus = async (taskId: number, status: 'pending' | 'in_progress' | 'completed') => {
    try {
      await api.put(`/roadmap/tasks/${taskId}`, { status });
      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status } : t)));
      setFeedback(`Phase status updated to "${status.replace('_', ' ')}".`);
    } catch {
      setError('Could not update phase status.');
    }
  };

  const completedCount = tasks.filter((t) => t.status === 'completed').length;
  const pct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Control Card */}
      <div className="sn-card p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Personalized AI Learning Roadmap
            </h2>
            <p className="text-sm text-[#A5C7FF] mt-0.5">
              Sequenced by mandatory gap priority. Mastered skills are skipped automatically so you focus purely on what closes your gap.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={targetRole}
              onChange={(e) => {
                setTargetRole(e.target.value);
                setSelectedJobId('');
              }}
              className="sn-input px-3.5 py-2 text-sm w-auto"
            >
              {ROLE_OPTIONS.map((r) => (
                <option key={r} value={r} className="bg-[#030B2B]">
                  Role: {r}
                </option>
              ))}
            </select>

            {jobs.length > 0 && (
              <select
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                className="sn-input px-3.5 py-2 text-sm w-auto"
              >
                <option value="" className="bg-[#030B2B]">Or base on Analyzed JD...</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id} className="bg-[#030B2B]">
                    JD: {j.job_title} ({j.company_name})
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={handleGenerate}
              disabled={generating}
              className="sn-btn-primary px-4 py-2 text-sm whitespace-nowrap shrink-0"
            >
              {roadmap ? <RefreshCw className="w-4 h-4" /> : <Map className="w-4 h-4" />}
              <span>
                {generating
                  ? 'Building Roadmap...'
                  : roadmap
                  ? 'Regenerate Roadmap'
                  : 'Generate Roadmap'}
              </span>
            </button>

            {roadmap && tasks.length > 0 && (
              <button
                type="button"
                onClick={() => downloadRoadmapPdf(roadmap, tasks, user?.full_name || 'Student')}
                className="sn-btn-secondary px-4 py-2 text-sm whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4 text-[#00D4FF]" />
                <span>Download Roadmap PDF</span>
              </button>
            )}
          </div>
        </div>

        {feedback && (
          <div className="mt-4 p-3.5 sn-alert-success flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{feedback}</span>
          </div>
        )}
        {error && (
          <div className="mt-4 p-3.5 sn-alert-error">{error}</div>
        )}
      </div>

      {/* Progress Banner */}
      {roadmap && (
        <div className="sn-card-deep p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#00D4FF] font-medium">Active Learning Plan</p>
            <h3 className="font-display text-xl font-bold text-white mt-0.5">{roadmap.title}</h3>
            <p className="text-xs text-[#A5C7FF] mt-1 tabular-nums">
              {tasks.length} Phases · Estimated {roadmap.total_weeks} Weeks Total
            </p>
          </div>
          <div className="sm:w-64">
            <div className="flex items-center justify-between text-xs text-white mb-1.5">
              <span>Completion Progress</span>
              <span className="font-mono font-semibold text-[#00D4FF] tabular-nums">
                {completedCount}/{tasks.length} ({pct}%)
              </span>
            </div>
            <div className="w-full h-2.5 bg-[#030B2B] border border-[#0066FF]/35 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#0066FF] via-[#00D4FF] to-[#7028FF] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Vertical Timeline */}
      {loading ? (
        <div className="py-12 text-center text-sm text-[#A5C7FF]">Loading roadmap...</div>
      ) : tasks.length === 0 ? (
        <div className="sn-card border-dashed border-[#00D4FF]/30 p-10 text-center">
          <Map className="w-10 h-10 text-[#00D4FF] mx-auto" />
          <h3 className="font-display text-base font-bold text-white mt-3">
            No personalized roadmap generated yet
          </h3>
          <p className="text-sm text-[#A5C7FF] mt-1 max-w-md mx-auto">
            Select your target career role or analyzed job description above and click "Generate Roadmap" to build your phased study timeline.
          </p>
        </div>
      ) : (
        <div className="relative pl-6 sm:pl-8 space-y-6 before:content-[''] before:absolute before:left-2.5 sm:before:left-3.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-gradient-to-b before:from-[#00D4FF]/60 before:via-[#0066FF]/45 before:to-[#7028FF]/60">
          {tasks.map((task) => {
            const isDone = task.status === 'completed';
            const isProg = task.status === 'in_progress';

            return (
              <div key={task.id} className="relative">
                {/* Timeline node */}
                <div
                  className={`absolute -left-6 sm:-left-8 top-6 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                    isDone
                      ? 'bg-emerald-500 border-emerald-300 text-white shadow-[0_0_16px_rgba(16,185,129,0.65)]'
                      : isProg
                      ? 'bg-[#7028FF] border-[#00D4FF] text-white shadow-[0_0_16px_rgba(0,212,255,0.65)]'
                      : 'bg-[#030B2B] border-[#0066FF]/65'
                  }`}
                >
                  {isDone && <CheckCircle2 className="w-3 h-3" />}
                </div>

                <div className="sn-card p-6">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#00D4FF]/15">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#A5C7FF]">
                        <span className="font-mono font-semibold text-[#00D4FF]">
                          Phase {task.phase_number}
                        </span>
                        <span>·</span>
                        <span
                          className={`font-semibold ${
                            task.priority === 'High'
                              ? 'text-rose-300'
                              : task.priority === 'Medium'
                              ? 'text-amber-300'
                              : 'text-[#A5C7FF]'
                          }`}
                        >
                          {task.priority} Priority
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="w-3.5 h-3.5 text-[#00D4FF]" />
                          {task.estimated_duration}
                        </span>
                      </div>
                      <h4 className="font-display text-lg font-bold text-white mt-1">
                        {task.skill_name}
                      </h4>
                      <p className="text-sm text-[#E2EEFF] mt-1">{task.learning_objectives}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={task.status}
                        onChange={(e) => handleUpdateStatus(task.id, e.target.value as any)}
                        className="sn-input px-3 py-1.5 text-xs font-medium w-auto"
                      >
                        <option value="pending" className="bg-[#030B2B]">Pending</option>
                        <option value="in_progress" className="bg-[#030B2B]">In Progress</option>
                        <option value="completed" className="bg-[#030B2B]">Completed</option>
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateStatus(task.id, isDone ? 'pending' : 'completed')
                        }
                        className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl cursor-pointer transition-all whitespace-nowrap shrink-0 ${
                          isDone
                            ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-400/45 hover:bg-emerald-900/70'
                            : 'sn-btn-primary'
                        }`}
                      >
                        {isDone ? 'Completed' : 'Mark as Completed'}
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-5 text-sm">
                    <div>
                      <p className="text-xs font-semibold text-[#A5C7FF] mb-2">
                        Recommended Resources
                      </p>
                      <ul className="space-y-1.5">
                        {(task.resources || []).map((r: any, idx: number) => (
                          <li key={idx}>
                            <a
                              href={r.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#00D4FF] hover:text-white hover:underline transition-colors"
                            >
                              <span>{r.title}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-[#A5C7FF] mb-2">
                        Practical Exercises
                      </p>
                      <ul className="space-y-1.5 text-xs text-[#E2EEFF] list-disc pl-4">
                        {(task.exercises || []).map((ex: string, idx: number) => (
                          <li key={idx}>{ex}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-[#A5C7FF] mb-2">
                        Suggested Projects
                      </p>
                      <ul className="space-y-1.5 text-xs text-[#E2EEFF] list-disc pl-4">
                        {(task.projects || []).map((proj: string, idx: number) => (
                          <li key={idx}>{proj}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
