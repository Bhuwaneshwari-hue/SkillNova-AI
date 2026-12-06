import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Download } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api';
import { downloadCareerReportPdf } from '../utils/pdfExport';

const PIE_COLORS = ['#10B981', '#FBBF24', '#FB7185'];

const TOOLTIP_STYLE = {
  backgroundColor: '#030B2B',
  border: '1px solid rgba(0, 212, 255, 0.35)',
  borderRadius: '12px',
  color: '#FFFFFF',
  fontSize: '12px',
};

export default function ReadinessDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="py-12 text-center text-sm text-[#A5C7FF]">
        Computing final career readiness analytics...
      </div>
    );
  }

  const {
    user,
    profile,
    selectedCareer,
    selectedJobTitle,
    selectedCompany,
    metrics,
    skillDistribution,
    categoryBreakdown,
    nextSteps,
  } = data;

  const jobMatchDistribution = [
    { name: 'Matched', value: metrics.matchedCount },
    { name: 'Weak', value: metrics.weakCount },
    { name: 'Missing', value: metrics.missingCount },
  ].filter((d) => d.value > 0);

  const readinessBreakdown = [
    { metric: 'Job Match', score: metrics.jobMatchPercentage },
    { metric: 'Roadmap Done', score: metrics.roadmapProgressPercentage },
    {
      metric: 'Skill Depth',
      score: Math.min(100, metrics.totalUserSkills * 10),
    },
    { metric: 'Overall Readiness', score: metrics.careerReadinessScore },
  ];

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div className="sn-card-deep p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#00D4FF]">
            Final Career Readiness Analytics · {user?.full_name}
          </p>
          <h2 className="font-display text-xl font-bold text-white mt-1">
            {selectedCareer} — Readiness Evaluation
          </h2>
          <p className="text-sm text-[#A5C7FF] mt-0.5">
            {profile?.college_name || 'University Student'} · {profile?.degree || ''}{' '}
            {profile?.branch || ''} · Target JD: {selectedJobTitle}
            {selectedCompany ? ` (${selectedCompany})` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={() => downloadCareerReportPdf(data)}
          className="sn-btn-primary px-5 py-2.5 text-sm shrink-0 whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          <span>Download Career Analysis Report PDF</span>
        </button>
      </div>

      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="sn-card-deep p-5">
          <p className="text-xs text-[#A5C7FF]">Career Readiness Score</p>
          <p className="font-display text-3xl font-bold text-[#00D4FF] tabular-nums mt-1">
            {metrics.careerReadinessScore}%
          </p>
          <p className="text-xs text-[#A5C7FF] mt-1">Composite readiness index</p>
        </div>

        <div className="sn-card p-5">
          <p className="text-xs text-[#A5C7FF]">Job Matching Percentage</p>
          <p className="font-display text-3xl font-bold bg-gradient-to-r from-[#00D4FF] to-[#A855F7] bg-clip-text text-transparent tabular-nums mt-1">
            {metrics.jobMatchPercentage}%
          </p>
          <p className="text-xs text-[#A5C7FF] mt-1 tabular-nums">
            {metrics.totalRequiredSkills} total required skills
          </p>
        </div>

        <div className="sn-card p-5">
          <p className="text-xs text-[#A5C7FF]">Skill Status Breakdown</p>
          <p className="font-display text-lg font-bold text-white tabular-nums mt-2">
            <span className="text-emerald-400">{metrics.matchedCount} Matched</span> ·{' '}
            <span className="text-amber-300">{metrics.weakCount} Weak</span> ·{' '}
            <span className="text-rose-400">{metrics.missingCount} Missing</span>
          </p>
          <p className="text-xs text-[#A5C7FF] mt-1">Derived from real gap engine</p>
        </div>

        <div className="sn-card p-5">
          <p className="text-xs text-[#A5C7FF]">Roadmap Execution</p>
          <p className="font-display text-3xl font-bold text-white tabular-nums mt-1">
            {metrics.completedPhases} / {metrics.totalPhases}
          </p>
          <p className="text-xs text-[#A5C7FF] mt-1 tabular-nums">
            {metrics.remainingTasks} learning tasks remaining
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Skill Distribution */}
        <div className="sn-card p-5">
          <h3 className="font-display text-sm font-bold text-white mb-4">
            Your Skill Distribution by Category
          </h3>
          {skillDistribution.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-[#A5C7FF]">
              Add skills in Skill Assessment to view distribution.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={skillDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(165, 199, 255, 0.14)" />
                  <XAxis
                    dataKey="category"
                    tick={{ fontSize: 11, fill: '#FFFFFF' }}
                    stroke="rgba(165, 199, 255, 0.35)"
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#FFFFFF' }}
                    stroke="rgba(165, 199, 255, 0.35)"
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="count" name="Skills Count" fill="#00D4FF" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Job Matching Chart */}
        <div className="sn-card p-5">
          <h3 className="font-display text-sm font-bold text-white mb-4">
            Job Requirement Match Breakdown
          </h3>
          {jobMatchDistribution.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-[#A5C7FF]">
              Run Skill Gap Analysis or select a Career Role to view match breakdown.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={jobMatchDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={88}
                    paddingAngle={3}
                    label={{ fill: '#FFFFFF', fontSize: 12 }}
                  >
                    {jobMatchDistribution.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={
                          entry.name === 'Matched'
                            ? PIE_COLORS[0]
                            : entry.name === 'Weak'
                            ? PIE_COLORS[1]
                            : PIE_COLORS[2]
                        }
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ color: '#FFFFFF', fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Category Improvement Chart */}
        <div className="sn-card p-5">
          <h3 className="font-display text-sm font-bold text-white mb-4">
            Category Coverage vs Target (%)
          </h3>
          {categoryBreakdown.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-[#A5C7FF]">
              No category coverage data yet.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(165, 199, 255, 0.14)" />
                  <XAxis
                    dataKey="shortCategory"
                    tick={{ fontSize: 11, fill: '#FFFFFF' }}
                    stroke="rgba(165, 199, 255, 0.35)"
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: '#FFFFFF' }}
                    stroke="rgba(165, 199, 255, 0.35)"
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="studentScore" name="Readiness %" fill="#7028FF" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Career Readiness Pillars */}
        <div className="sn-card p-5">
          <h3 className="font-display text-sm font-bold text-white mb-4">
            Career Readiness Score Pillars (%)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={readinessBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(165, 199, 255, 0.14)" />
                <XAxis
                  dataKey="metric"
                  tick={{ fontSize: 11, fill: '#FFFFFF' }}
                  stroke="rgba(165, 199, 255, 0.35)"
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: '#FFFFFF' }}
                  stroke="rgba(165, 199, 255, 0.35)"
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="score" name="Score %" fill="#0066FF" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recommended Next Steps */}
      <div className="sn-card p-6">
        <h3 className="font-display text-base font-bold text-white mb-4">
          Recommended Next Steps to Maximize Readiness
        </h3>
        {nextSteps.length === 0 ? (
          <p className="text-sm text-[#A5C7FF]">
            All core milestones completed! Download your Career Analysis Report PDF above for placement interviews.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {nextSteps.map((st: any, idx: number) => (
              <Link
                key={idx}
                to={st.actionPath}
                className="p-4 rounded-xl bg-[#030B2B]/65 border border-[#0066FF]/25 hover:border-[#00D4FF]/60 hover:bg-[#071A46]/80 flex items-center justify-between gap-3 transition-all"
              >
                <div>
                  <p className="text-sm font-semibold text-white">{st.title}</p>
                  <p className="text-xs text-[#A5C7FF] mt-1">{st.description}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#00D4FF] shrink-0" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
