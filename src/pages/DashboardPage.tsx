import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Briefcase,
  Compass,
  FileText,
  GitCompare,
  Map,
  SlidersHorizontal,
} from 'lucide-react';
import { api } from '../services/api';

export default function DashboardPage() {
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
        Loading your dashboard...
      </div>
    );
  }

  const { user, profile, selectedCareer, selectedJobTitle, metrics, nextSteps } = data;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="sn-card-deep p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-[#00D4FF]">
            {profile?.college_name || 'Student Workspace'} · {profile?.degree || ''}{' '}
            {profile?.branch || ''}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1.5">
            Welcome back, {user?.full_name}
          </h2>
          <p className="text-sm text-[#A5C7FF] mt-1.5 max-w-2xl">
            Target Career: <span className="font-semibold text-white">{selectedCareer}</span> ·
            Evaluated Role: <span className="font-semibold text-white">{selectedJobTitle}</span>
          </p>
        </div>

        <div className="flex items-center gap-6 shrink-0 bg-[#071A46]/70 border border-[#00D4FF]/30 rounded-2xl px-6 py-4 shadow-[0_0_24px_rgba(0,212,255,0.14)]">
          <div>
            <p className="text-xs text-[#A5C7FF]">Career Readiness</p>
            <p className="font-display text-3xl font-bold tabular-nums text-[#00D4FF] mt-0.5">
              {metrics.careerReadinessScore}%
            </p>
          </div>
          <div className="h-10 w-px bg-[#00D4FF]/25" />
          <div>
            <p className="text-xs text-[#A5C7FF]">Job Match</p>
            <p className="font-display text-3xl font-bold tabular-nums bg-gradient-to-r from-[#00D4FF] to-[#A855F7] bg-clip-text text-transparent mt-0.5">
              {metrics.jobMatchPercentage}%
            </p>
          </div>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="sn-card p-5">
          <p className="text-xs text-[#A5C7FF]">Skills in Your Profile</p>
          <p className="font-display text-3xl font-bold text-white tabular-nums mt-1.5">
            {metrics.totalUserSkills}
          </p>
          <Link
            to="/skills"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#00D4FF] hover:text-white transition-colors"
          >
            <span>Manage Skills</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="sn-card p-5">
          <p className="text-xs text-[#A5C7FF]">Matched Job Skills</p>
          <p className="font-display text-3xl font-bold text-emerald-400 tabular-nums mt-1.5">
            {metrics.matchedCount} / {metrics.totalRequiredSkills}
          </p>
          <Link
            to="/skill-gap"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#00D4FF] hover:text-white transition-colors"
          >
            <span>View Gap Breakdown</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="sn-card p-5">
          <p className="text-xs text-[#A5C7FF]">Weak & Missing Skills</p>
          <p className="font-display text-3xl font-bold text-amber-300 tabular-nums mt-1.5">
            {metrics.weakCount + metrics.missingCount}
          </p>
          <Link
            to="/courses"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#00D4FF] hover:text-white transition-colors"
          >
            <span>Browse Targeted Courses</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="sn-card p-5">
          <p className="text-xs text-[#A5C7FF]">Roadmap Phases Done</p>
          <p className="font-display text-3xl font-bold text-white tabular-nums mt-1.5">
            {metrics.completedPhases} / {metrics.totalPhases}
          </p>
          <Link
            to="/roadmap"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#00D4FF] hover:text-white transition-colors"
          >
            <span>Open AI Roadmap</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Recommended Next Steps & Quick Module Access */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 sn-card p-6">
          <h3 className="font-display text-base font-bold text-white mb-4">
            Recommended Next Steps
          </h3>
          {nextSteps.length === 0 ? (
            <p className="text-sm text-[#A5C7FF]">
              Your career intelligence workflow is up to date. Explore your Career Readiness Report for full analytics.
            </p>
          ) : (
            <div className="space-y-3">
              {nextSteps.map((step: any, i: number) => (
                <Link
                  key={i}
                  to={step.actionPath}
                  className="block p-4 rounded-xl bg-[#030B2B]/65 border border-[#0066FF]/25 hover:border-[#00D4FF]/60 hover:bg-[#071A46]/80 transition-all"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-white">{step.title}</p>
                    <ArrowRight className="w-4 h-4 text-[#00D4FF] shrink-0" />
                  </div>
                  <p className="text-xs text-[#A5C7FF] mt-1">{step.description}</p>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 sn-card p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-white mb-4">
              Platform Modules
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { to: '/skills', label: 'Skill Assessment', icon: SlidersHorizontal },
                { to: '/resume', label: 'Resume AI', icon: FileText },
                { to: '/jobs', label: 'Job Analysis', icon: Briefcase },
                { to: '/skill-gap', label: 'Skill Gap AI', icon: GitCompare },
                { to: '/careers', label: 'Career Match', icon: Compass },
                { to: '/readiness', label: 'Readiness Report', icon: Award },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="p-3.5 rounded-xl bg-[#030B2B]/65 border border-[#0066FF]/25 hover:border-[#00D4FF]/55 hover:bg-[#071A46]/85 flex items-center gap-2.5 text-sm font-medium text-white transition-all"
                  >
                    <Icon className="w-4 h-4 text-[#00D4FF] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
          <div className="mt-5 pt-4 border-t border-[#00D4FF]/15">
            <Link to="/roadmap" className="w-full py-2.5 px-4 sn-btn-primary text-sm">
              <Map className="w-4 h-4" />
              <span>View Personalized AI Roadmap</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
