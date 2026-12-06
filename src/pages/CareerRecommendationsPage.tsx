import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Compass, Eye, Map, Sparkles, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function CareerRecommendationsPage() {
  const { refreshUser } = useAuth();
  const navigate = useNavigate();

  const [careers, setCareers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [detailCareer, setDetailCareer] = useState<any>(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const loadCareers = async () => {
    try {
      const res = await api.get('/careers');
      setCareers(res.data.careers || []);
    } catch {
      setError('Failed to load career recommendations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCareers();
  }, []);

  const handleRunRecommendation = async () => {
    setRefreshing(true);
    setError('');
    setFeedback('');
    try {
      const res = await api.post('/careers/recommend');
      setCareers(res.data.careers || []);
      setFeedback('AI career matching recalculated from your skills, education, and resume.');
    } catch {
      setError('Could not recalculate recommendations.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleSelectCareer = async (career: any) => {
    setError('');
    setFeedback('');
    try {
      await api.post('/careers/select', {
        careerRoleId: career.id,
        roleName: career.roleName,
      });
      await refreshUser();
      setFeedback(`"${career.roleName}" saved as your selected target career.`);
      await loadCareers();
    } catch {
      setError('Failed to save selected career.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="sn-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-white">
            AI-Recommended Career Paths
          </h2>
          <p className="text-sm text-[#A5C7FF] mt-0.5">
            Ranked by proficiency-weighted matching, TF-IDF cosine similarity, education, and interests across 8 core tech & analytics roles.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRunRecommendation}
          disabled={refreshing}
          className="sn-btn-primary px-4 py-2.5 text-sm shrink-0 whitespace-nowrap"
        >
          <Sparkles className="w-4 h-4" />
          <span>{refreshing ? 'Recalculating...' : 'Refresh AI Match'}</span>
        </button>
      </div>

      {feedback && (
        <div className="p-3.5 sn-alert-success flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>{feedback}</span>
        </div>
      )}
      {error && (
        <div className="p-3.5 sn-alert-error">{error}</div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-[#A5C7FF]">
          Analyzing career compatibility...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {careers.map((career) => (
            <div
              key={career.id}
              className={`rounded-2xl p-6 backdrop-blur-xl transition-all flex flex-col justify-between ${
                career.isSelected
                  ? 'bg-[#071A46]/75 border border-[#00D4FF]/65 ring-1 ring-[#7028FF]/60 shadow-[0_16px_48px_rgba(3,11,43,0.78),0_0_32px_rgba(0,212,255,0.22)]'
                  : 'sn-card hover:border-[#00D4FF]/40'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Compass className="w-4 h-4 text-[#00D4FF] shrink-0" />
                      <h3 className="font-display text-lg font-bold text-white">
                        {career.roleName}
                      </h3>
                    </div>
                    <p className="text-xs text-[#A5C7FF] mt-1">
                      {career.avgEntrySalary} · {career.targetIndustries}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-display text-2xl font-bold text-[#00D4FF] tabular-nums">
                      {career.matchPercentage}%
                    </span>
                    <p className="text-xs text-[#A5C7FF]">Match</p>
                  </div>
                </div>

                <p className="mt-3 text-sm text-[#E2EEFF] leading-relaxed">{career.description}</p>

                <div className="mt-4 pt-4 border-t border-[#00D4FF]/15 space-y-2 text-xs">
                  <div>
                    <span className="font-semibold text-white">Required Skills: </span>
                    <span className="text-[#A5C7FF]">
                      {career.requiredSkills.map((s: any) => s.skill_name).join(' · ')}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-rose-300">Missing Skills: </span>
                    <span className="text-[#A5C7FF]">
                      {career.missingSkills?.length
                        ? career.missingSkills.map((s: any) => s.skill_name).join(' · ')
                        : 'None — all required skills present'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-[#00D4FF]/15 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setDetailCareer(career)}
                  className="sn-btn-secondary px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  <Eye className="w-3.5 h-3.5 text-[#00D4FF]" />
                  <span>View Details</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSelectCareer(career)}
                    className={`px-4 py-2 text-xs font-semibold rounded-xl cursor-pointer transition-all whitespace-nowrap shrink-0 ${
                      career.isSelected
                        ? 'bg-emerald-600/90 hover:bg-emerald-500 text-white border border-emerald-400/50 shadow-[0_0_20px_rgba(16,185,129,0.3)]'
                        : 'sn-btn-primary'
                    }`}
                  >
                    {career.isSelected ? 'Selected Career' : 'Select Career'}
                  </button>
                  {career.isSelected && (
                    <button
                      type="button"
                      onClick={() => navigate(`/roadmap?role=${encodeURIComponent(career.roleName)}`)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-gradient-to-r from-[#7028FF] to-[#00D4FF] hover:opacity-95 text-white rounded-xl cursor-pointer shadow-[0_0_18px_rgba(112,40,255,0.35)] whitespace-nowrap shrink-0"
                    >
                      <Map className="w-3.5 h-3.5" />
                      <span>Roadmap</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Details Modal */}
      {detailCareer && (
        <div className="fixed inset-0 z-50 bg-[#030B2B]/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#071A46]/95 backdrop-blur-xl border border-[#00D4FF]/35 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-[0_24px_64px_rgba(3,11,43,0.9),0_0_40px_rgba(0,102,255,0.22)]">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#00D4FF]/20">
              <div>
                <h3 className="font-display text-xl font-bold text-white">
                  {detailCareer.roleName}
                </h3>
                <p className="text-xs text-[#A5C7FF] mt-1">
                  Recommended Degrees: {detailCareer.recommendedDegrees}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailCareer(null)}
                className="p-1.5 rounded-lg text-[#A5C7FF] hover:text-white hover:bg-[#0066FF]/20 transition-colors cursor-pointer"
                aria-label="Close details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <p className="text-sm text-[#E2EEFF] leading-relaxed">{detailCareer.description}</p>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-xl bg-[#030B2B]/75 border border-[#00D4FF]/25">
                  <p className="text-xs text-[#A5C7FF]">Match Score</p>
                  <p className="font-display text-xl font-bold text-[#00D4FF] tabular-nums mt-0.5">
                    {detailCareer.matchPercentage}%
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-400/35">
                  <p className="text-xs text-emerald-300">Matched</p>
                  <p className="font-display text-xl font-bold text-emerald-300 tabular-nums mt-0.5">
                    {detailCareer.matchedSkills?.length || 0}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-400/35">
                  <p className="text-xs text-rose-300">Missing / Weak</p>
                  <p className="font-display text-xl font-bold text-rose-300 tabular-nums mt-0.5">
                    {(detailCareer.missingSkills?.length || 0) + (detailCareer.weakSkills?.length || 0)}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-[#A5C7FF] mb-2">Role Skill Matrix</h4>
                <div className="bg-[#030B2B]/70 border border-[#0066FF]/25 rounded-xl divide-y divide-[#0066FF]/15">
                  {detailCareer.requiredSkills.map((rs: any) => (
                    <div key={rs.skill_name} className="px-3.5 py-2.5 flex items-center justify-between text-sm">
                      <span className="font-medium text-white">{rs.skill_name}</span>
                      <span className="text-xs text-[#A5C7FF]">
                        {rs.required_level} · {rs.requirement_type}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setDetailCareer(null)}
                  className="sn-btn-secondary px-4 py-2 text-sm"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleSelectCareer(detailCareer);
                    setDetailCareer(null);
                  }}
                  className="sn-btn-primary px-4 py-2 text-sm"
                >
                  Select Career
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
