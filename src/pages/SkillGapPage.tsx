import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, GitCompare, Map, XCircle } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api';

const LEVEL_VALUE: Record<string, number> = {
  None: 0,
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3,
};

const TOOLTIP_STYLE = {
  backgroundColor: '#030B2B',
  border: '1px solid rgba(0, 212, 255, 0.35)',
  borderRadius: '12px',
  color: '#FFFFFF',
  fontSize: '12px',
};

export default function SkillGapPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedJobId = searchParams.get('jobId');

  const [jobs, setJobs] = useState<any[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>(preselectedJobId || '');
  const [gapResult, setGapResult] = useState<any>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const init = async () => {
      try {
        const [jobsRes, gapsRes] = await Promise.all([api.get('/jobs'), api.get('/skill-gap')]);
        const jobList = jobsRes.data.jobs || [];
        setJobs(jobList);

        if (preselectedJobId) {
          setSelectedJobId(preselectedJobId);
        } else if (jobList.length > 0) {
          setSelectedJobId(String(jobList[0].id));
        }

        const existingResults = gapsRes.data.results || [];
        if (existingResults.length > 0) {
          const match = preselectedJobId
            ? existingResults.find((r: any) => String(r.jobId) === preselectedJobId)
            : existingResults[0];
          if (match) setGapResult(match);
        }
      } catch {
        setError('Unable to load job descriptions or previous analyses.');
      }
    };
    init();
  }, [preselectedJobId]);

  const handleAnalyzeGap = async () => {
    if (!selectedJobId) {
      setError('Please select a job description first.');
      return;
    }
    setAnalyzing(true);
    setError('');
    try {
      const res = await api.post('/skill-gap/analyze', { jobId: Number(selectedJobId) });
      setGapResult(res.data.gapResult);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Skill gap analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const allComparisonRows = gapResult
    ? [...(gapResult.matched || []), ...(gapResult.weak || []), ...(gapResult.missing || [])]
    : [];

  const barChartData = allComparisonRows.slice(0, 12).map((item: any) => ({
    skill: item.skill_name,
    existing: LEVEL_VALUE[item.student_level] ?? 0,
    required: LEVEL_VALUE[item.required_level] ?? 2,
  }));

  const radarData = (gapResult?.categoryBreakdown || []).map((c: any) => ({
    category: c.shortCategory,
    existing: c.studentScore,
    required: c.requiredScore,
  }));

  return (
    <div className="space-y-6">
      {/* Control Header */}
      <div className="sn-card p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              AI Skill Gap Comparison Engine
            </h2>
            <p className="text-sm text-[#A5C7FF] mt-0.5">
              Compares your confirmed skill proficiencies against analyzed job requirements using weighted proficiency scoring & TF-IDF similarity.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              className="sn-input px-3.5 py-2.5 text-sm min-w-[240px] w-auto"
            >
              <option value="" className="bg-[#030B2B]">Select Job Description...</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id} className="bg-[#030B2B]">
                  {j.job_title} ({j.company_name})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleAnalyzeGap}
              disabled={analyzing || !selectedJobId}
              className="sn-btn-primary px-5 py-2.5 text-sm"
            >
              <GitCompare className="w-4 h-4" />
              <span>{analyzing ? 'Calculating Gaps...' : 'Analyze Skill Gap'}</span>
            </button>
          </div>
        </div>

        {jobs.length === 0 && (
          <div className="mt-4 p-4 rounded-xl bg-[#030B2B]/65 border border-[#0066FF]/25 flex items-center justify-between gap-4">
            <p className="text-sm text-[#A5C7FF]">
              You have not analyzed a job description yet. Analyze a target job description first to compare skills.
            </p>
            <button
              type="button"
              onClick={() => navigate('/jobs')}
              className="sn-btn-primary px-4 py-2 text-xs shrink-0"
            >
              Analyze Job Description
            </button>
          </div>
        )}

        {error && <div className="mt-4 p-3 sn-alert-error">{error}</div>}
      </div>

      {gapResult && (
        <>
          {/* KPI Summary Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sn-card-deep p-5">
              <p className="text-xs text-[#A5C7FF]">Job Matching Percentage</p>
              <p className="font-display text-3xl font-bold text-[#00D4FF] tabular-nums mt-1">
                {gapResult.matchPercentage}%
              </p>
              <p className="text-xs text-[#A5C7FF] mt-1 tabular-nums">
                TF-IDF Cosine Similarity: {gapResult.cosineSimilarity}%
              </p>
            </div>

            <div className="sn-card p-5">
              <p className="text-xs text-[#A5C7FF]">Matched Skills</p>
              <p className="font-display text-3xl font-bold text-emerald-400 tabular-nums mt-1">
                {gapResult.matched?.length || 0}
              </p>
              <p className="text-xs text-[#A5C7FF] mt-1">At or above required proficiency</p>
            </div>

            <div className="sn-card p-5">
              <p className="text-xs text-[#A5C7FF]">Weak Skills</p>
              <p className="font-display text-3xl font-bold text-amber-300 tabular-nums mt-1">
                {gapResult.weak?.length || 0}
              </p>
              <p className="text-xs text-[#A5C7FF] mt-1">Needs level improvement</p>
            </div>

            <div className="sn-card p-5">
              <p className="text-xs text-[#A5C7FF]">Missing Skills</p>
              <p className="font-display text-3xl font-bold text-rose-400 tabular-nums mt-1">
                {gapResult.missing?.length || 0}
              </p>
              <p className="text-xs text-[#A5C7FF] mt-1">Absent from current profile</p>
            </div>
          </div>

          {/* 3 Category Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="sn-card p-5">
              <h3 className="flex items-center gap-2 font-display text-sm font-bold text-emerald-300 mb-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Matched Skills ({gapResult.matched?.length || 0})</span>
              </h3>
              <div className="space-y-2">
                {gapResult.matched?.length ? (
                  gapResult.matched.map((s: any) => (
                    <div
                      key={s.skill_name}
                      className="p-3 rounded-xl bg-emerald-950/45 border border-emerald-400/30 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">{s.skill_name}</p>
                        <p className="text-xs text-[#A5C7FF]">
                          {s.student_level} · {s.requirement_type}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-emerald-300">Matched</span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[#A5C7FF]">No skills fully matched yet.</p>
                )}
              </div>
            </div>

            <div className="sn-card p-5">
              <h3 className="flex items-center gap-2 font-display text-sm font-bold text-amber-300 mb-3">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span>Weak Skills ({gapResult.weak?.length || 0})</span>
              </h3>
              <div className="space-y-2">
                {gapResult.weak?.length ? (
                  gapResult.weak.map((s: any) => (
                    <div
                      key={s.skill_name}
                      className="p-3 rounded-xl bg-amber-950/45 border border-amber-400/30 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">{s.skill_name}</p>
                        <p className="text-xs text-[#A5C7FF]">
                          {s.student_level} → {s.required_level} · {s.requirement_type}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-amber-300">{s.priority}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[#A5C7FF]">No weak skills identified.</p>
                )}
              </div>
            </div>

            <div className="sn-card p-5">
              <h3 className="flex items-center gap-2 font-display text-sm font-bold text-rose-300 mb-3">
                <XCircle className="w-4 h-4 text-rose-400" />
                <span>Missing Skills ({gapResult.missing?.length || 0})</span>
              </h3>
              <div className="space-y-2">
                {gapResult.missing?.length ? (
                  gapResult.missing.map((s: any) => (
                    <div
                      key={s.skill_name}
                      className="p-3 rounded-xl bg-rose-950/45 border border-rose-400/30 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">{s.skill_name}</p>
                        <p className="text-xs text-[#A5C7FF]">
                          Needs {s.required_level} · {s.requirement_type}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-rose-300">{s.priority}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[#A5C7FF]">No missing skills!</p>
                )}
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="sn-card p-5">
              <h3 className="font-display text-sm font-bold text-white mb-4">
                Required vs Existing Skill Proficiency (1=Beginner, 2=Intermediate, 3=Advanced)
              </h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barChartData} margin={{ top: 10, right: 16, left: -16, bottom: 24 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(165, 199, 255, 0.14)" />
                    <XAxis
                      dataKey="skill"
                      tick={{ fontSize: 11, fill: '#FFFFFF' }}
                      stroke="rgba(165, 199, 255, 0.35)"
                      interval={0}
                      angle={-20}
                      textAnchor="end"
                    />
                    <YAxis
                      domain={[0, 3]}
                      ticks={[0, 1, 2, 3]}
                      tick={{ fontSize: 11, fill: '#FFFFFF' }}
                      stroke="rgba(165, 199, 255, 0.35)"
                    />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ color: '#FFFFFF', fontSize: '12px' }} />
                    <Bar dataKey="existing" name="Your Level" fill="#00D4FF" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="required" name="Required Level" fill="#7028FF" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="sn-card p-5">
              <h3 className="font-display text-sm font-bold text-white mb-4">
                Category Readiness Radar (%)
              </h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="rgba(165, 199, 255, 0.2)" />
                    <PolarAngleAxis dataKey="category" tick={{ fontSize: 11, fill: '#FFFFFF' }} />
                    <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#A5C7FF' }} />
                    <Radar
                      name="Your Coverage"
                      dataKey="existing"
                      stroke="#00D4FF"
                      fill="#00D4FF"
                      fillOpacity={0.35}
                    />
                    <Radar
                      name="Job Target"
                      dataKey="required"
                      stroke="#7028FF"
                      fill="#7028FF"
                      fillOpacity={0.18}
                    />
                    <Legend wrapperStyle={{ color: '#FFFFFF', fontSize: '12px' }} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Comparison Table & CTA */}
          <div className="sn-card p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <h3 className="font-display text-base font-bold text-white">
                Detailed Skill Comparison Table
              </h3>
              <button
                type="button"
                onClick={() => navigate(`/roadmap?jobId=${gapResult.jobId}`)}
                className="sn-btn-primary px-4 py-2 text-xs"
              >
                <Map className="w-4 h-4" />
                <span>Generate Personalized Roadmap for This Role</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#00D4FF]/20 text-xs font-semibold text-[#A5C7FF]">
                    <th className="py-2.5 px-3">Skill</th>
                    <th className="py-2.5 px-3">Requirement</th>
                    <th className="py-2.5 px-3">Required Level</th>
                    <th className="py-2.5 px-3">Your Level</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Gap Priority</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0066FF]/15 text-sm">
                  {allComparisonRows.map((row: any) => (
                    <tr key={row.skill_name} className="hover:bg-[#0066FF]/10">
                      <td className="py-2.5 px-3 font-semibold text-white">{row.skill_name}</td>
                      <td className="py-2.5 px-3 text-xs text-[#A5C7FF]">{row.requirement_type}</td>
                      <td className="py-2.5 px-3 text-[#E2EEFF]">{row.required_level}</td>
                      <td className="py-2.5 px-3 text-[#E2EEFF]">{row.student_level}</td>
                      <td className="py-2.5 px-3 font-semibold">
                        <span
                          className={
                            row.status === 'Matched'
                              ? 'text-emerald-300'
                              : row.status === 'Weak'
                              ? 'text-amber-300'
                              : 'text-rose-300'
                          }
                        >
                          {row.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-xs font-semibold text-[#00D4FF]">
                        {row.priority}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
