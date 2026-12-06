import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Plus, RefreshCw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api';

const TOOLTIP_STYLE = {
  backgroundColor: '#030B2B',
  border: '1px solid rgba(0, 212, 255, 0.35)',
  borderRadius: '12px',
  color: '#FFFFFF',
  fontSize: '12px',
};

export default function ProgressTrackingPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [activityTitle, setActivityTitle] = useState('');
  const [activitySkill, setActivitySkill] = useState('');
  const [hoursSpent, setHoursSpent] = useState('2.0');
  const [notes, setNotes] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadProgress = async () => {
    try {
      const res = await api.get('/progress');
      setData(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProgress();
  }, []);

  const handleLogActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activityTitle.trim()) return;
    await api.post('/progress', {
      activityType: 'study_session',
      title: activityTitle.trim(),
      skillName: activitySkill.trim(),
      hoursSpent: Number(hoursSpent || 1),
      notes: notes.trim(),
    });
    setActivityTitle('');
    setActivitySkill('');
    setNotes('');
    setFeedback('Learning activity saved to your progress history.');
    await loadProgress();
  };

  const handleUpgradeSkill = async (skill: any, newLevel: 'Beginner' | 'Intermediate' | 'Advanced') => {
    await api.put(`/skills/${skill.id}`, {
      skillName: skill.skill_name,
      category: skill.category,
      proficiencyLevel: newLevel,
    });
    await api.post('/progress', {
      activityType: 'skill_upgrade',
      title: `Upgraded ${skill.skill_name} to ${newLevel}`,
      skillName: skill.skill_name,
      hoursSpent: 2,
      notes: 'Skill proficiency updated via Progress Tracker',
    });
    setFeedback(`Updated ${skill.skill_name} to ${newLevel}. You can now recalculate skill gaps.`);
    await loadProgress();
  };

  if (loading || !data) {
    return (
      <div className="py-12 text-center text-sm text-[#A5C7FF]">
        Loading learning progress...
      </div>
    );
  }

  const { summary, weeklyActivity, skills, records } = data;

  const skillLevelsData = [
    {
      level: 'Beginner',
      count: skills.filter((s: any) => s.proficiency_level === 'Beginner').length,
    },
    {
      level: 'Intermediate',
      count: skills.filter((s: any) => s.proficiency_level === 'Intermediate').length,
    },
    {
      level: 'Advanced',
      count: skills.filter((s: any) => s.proficiency_level === 'Advanced').length,
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="sn-card-deep p-5">
          <p className="text-xs text-[#A5C7FF]">Overall Roadmap Progress</p>
          <p className="font-display text-3xl font-bold text-[#00D4FF] tabular-nums mt-1">
            {summary.overallProgress}%
          </p>
          <p className="text-xs text-[#E2EEFF] mt-1 truncate">{summary.currentPhase}</p>
        </div>

        <div className="sn-card p-5">
          <p className="text-xs text-[#A5C7FF]">Completed / Total Skills</p>
          <p className="font-display text-3xl font-bold text-white tabular-nums mt-1">
            {summary.completedSkillsCount} / {summary.totalSkillsCount}
          </p>
          <p className="text-xs text-[#A5C7FF] mt-1">Intermediate or Advanced proficiency</p>
        </div>

        <div className="sn-card p-5">
          <p className="text-xs text-[#A5C7FF]">Completed Courses</p>
          <p className="font-display text-3xl font-bold text-emerald-400 tabular-nums mt-1">
            {summary.completedCoursesCount}
          </p>
          <p className="text-xs text-[#A5C7FF] mt-1">Verified course completions</p>
        </div>

        <div className="sn-card p-5">
          <p className="text-xs text-[#A5C7FF]">Logged Study Hours</p>
          <p className="font-display text-3xl font-bold text-white tabular-nums mt-1">
            {summary.totalLearningHours}h
          </p>
          <p className="text-xs text-[#A5C7FF] mt-1 tabular-nums">
            {summary.pendingTasksCount} roadmap phases remaining
          </p>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 sn-alert-success flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{feedback}</span>
          </div>
          <button
            type="button"
            onClick={() => navigate('/skill-gap')}
            className="sn-btn-primary px-3 py-1.5 text-xs shrink-0 whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Recalculate Skill Gap</span>
          </button>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="sn-card p-5">
          <h3 className="font-display text-sm font-bold text-white mb-4">
            Weekly Learning Activity (Hours)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyActivity}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(165, 199, 255, 0.14)" />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 12, fill: '#FFFFFF' }}
                  stroke="rgba(165, 199, 255, 0.35)"
                />
                <YAxis
                  tick={{ fontSize: 12, fill: '#FFFFFF' }}
                  stroke="rgba(165, 199, 255, 0.35)"
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="hours" name="Study Hours" fill="#00D4FF" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="sn-card p-5">
          <h3 className="font-display text-sm font-bold text-white mb-4">
            Skill Proficiency Distribution
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={skillLevelsData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(165, 199, 255, 0.14)" />
                <XAxis
                  dataKey="level"
                  tick={{ fontSize: 12, fill: '#FFFFFF' }}
                  stroke="rgba(165, 199, 255, 0.35)"
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: '#FFFFFF' }}
                  stroke="rgba(165, 199, 255, 0.35)"
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="count" name="Skills" fill="#7028FF" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Log Activity & Update Skills */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="sn-card p-6">
          <h3 className="font-display text-base font-bold text-white mb-4">
            Log Study Session or Assignment
          </h3>
          <form onSubmit={handleLogActivity} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-[#A5C7FF] mb-1">Activity Title *</label>
              <input
                type="text"
                required
                value={activityTitle}
                onChange={(e) => setActivityTitle(e.target.value)}
                placeholder="e.g. Completed SQL Joins & Window Functions Assignment"
                className="sn-input px-3.5 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#A5C7FF] mb-1">Related Skill</label>
                <input
                  type="text"
                  value={activitySkill}
                  onChange={(e) => setActivitySkill(e.target.value)}
                  placeholder="e.g. SQL"
                  className="sn-input px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A5C7FF] mb-1">Hours Spent</label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={hoursSpent}
                  onChange={(e) => setHoursSpent(e.target.value)}
                  className="sn-input px-3.5 py-2 text-sm tabular-nums"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#A5C7FF] mb-1">Notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Key takeaways or project link"
                className="sn-input px-3.5 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="sn-btn-primary px-4 py-2 text-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Log Activity</span>
            </button>
          </form>
        </div>

        <div className="sn-card p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="font-display text-base font-bold text-white">
              Update Skill Proficiency
            </h3>
            <button
              type="button"
              onClick={() => navigate('/skill-gap')}
              className="text-xs font-semibold text-[#00D4FF] hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Recalculate Skill Gaps →
            </button>
          </div>
          {skills.length === 0 ? (
            <p className="text-sm text-[#A5C7FF]">
              Add skills in Skill Assessment to track upgrades here.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {skills.map((sk: any) => (
                <div
                  key={sk.id}
                  className="p-3 rounded-xl bg-[#030B2B]/65 border border-[#0066FF]/25 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">{sk.skill_name}</p>
                    <p className="text-xs text-[#A5C7FF]">{sk.category}</p>
                  </div>
                  <select
                    value={sk.proficiency_level}
                    onChange={(e) => handleUpgradeSkill(sk, e.target.value as any)}
                    className="sn-input px-2.5 py-1.5 text-xs font-medium w-auto"
                  >
                    <option value="Beginner" className="bg-[#030B2B]">Beginner</option>
                    <option value="Intermediate" className="bg-[#030B2B]">Intermediate</option>
                    <option value="Advanced" className="bg-[#030B2B]">Advanced</option>
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Learning History & Completed Milestones */}
      <div className="sn-card p-6">
        <h3 className="font-display text-base font-bold text-white mb-4">
          Learning History & Completed Milestones ({records.length})
        </h3>
        {records.length === 0 ? (
          <p className="text-sm text-[#A5C7FF]">
            No learning activities logged yet. Complete roadmap phases, finish courses, or log study sessions above.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#00D4FF]/20 text-xs font-semibold text-[#A5C7FF]">
                  <th className="py-2.5 px-3">Activity</th>
                  <th className="py-2.5 px-3">Skill</th>
                  <th className="py-2.5 px-3">Hours</th>
                  <th className="py-2.5 px-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0066FF]/15 text-sm">
                {records.map((rec: any) => (
                  <tr key={rec.id} className="hover:bg-[#0066FF]/10 transition-colors">
                    <td className="py-2.5 px-3 font-medium text-white">{rec.title}</td>
                    <td className="py-2.5 px-3 text-[#A5C7FF]">{rec.skill_name || 'General'}</td>
                    <td className="py-2.5 px-3 tabular-nums text-[#E2EEFF]">{rec.hours_spent}h</td>
                    <td className="py-2.5 px-3 text-xs text-[#A5C7FF] tabular-nums">
                      {new Date(rec.recorded_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
