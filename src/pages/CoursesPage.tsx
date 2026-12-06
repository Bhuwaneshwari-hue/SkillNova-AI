import React, { useEffect, useState } from 'react';
import { Bookmark, CheckCircle2, ExternalLink, Search } from 'lucide-react';
import { api } from '../services/api';

const PLATFORMS = [
  'All',
  'NPTEL',
  'Coursera',
  'edX',
  'freeCodeCamp',
  'Microsoft Learn',
  'Google Cloud Skills Boost',
];

const LEVELS = ['All', 'Beginner', 'Intermediate', 'Advanced'];

export default function CoursesPage() {
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [platformFilter, setPlatformFilter] = useState('All');
  const [levelFilter, setLevelFilter] = useState('All');
  const [skillFilter, setSkillFilter] = useState('All');
  const [onlyRecommended, setOnlyRecommended] = useState(false);
  const [feedback, setFeedback] = useState('');

  const loadCourses = async () => {
    try {
      const res = await api.get('/courses');
      setCourses(res.data.courses || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

  const handleUpdateCourse = async (resourceId: number, status: 'saved' | 'completed') => {
    try {
      await api.post('/courses/save', { resourceId, status });
      setFeedback(
        status === 'completed'
          ? 'Course marked as completed and recorded in your learning progress.'
          : 'Course saved to your learning list.'
      );
      await loadCourses();
    } catch {
      // ignore
    }
  };

  const uniqueSkills = ['All', ...Array.from(new Set(courses.map((c) => c.related_skill))).sort()];

  const filtered = courses.filter((c) => {
    if (onlyRecommended && !c.isRecommended) return false;
    if (platformFilter !== 'All' && c.platform !== platformFilter) return false;
    if (levelFilter !== 'All' && c.course_level !== levelFilter) return false;
    if (skillFilter !== 'All' && c.related_skill !== skillFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        c.course_name.toLowerCase().includes(q) ||
        c.related_skill.toLowerCase().includes(q) ||
        c.platform.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="sn-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Recommended Courses & Certifications
            </h2>
            <p className="text-sm text-[#A5C7FF] mt-0.5">
              Curated real courses from NPTEL, Coursera, edX, freeCodeCamp, Microsoft Learn, and Google Cloud Skills Boost.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-sm font-medium text-[#E2EEFF] cursor-pointer shrink-0 select-none">
            <input
              type="checkbox"
              checked={onlyRecommended}
              onChange={(e) => setOnlyRecommended(e.target.checked)}
              className="w-4 h-4 rounded border-[#0066FF]/50 bg-[#030B2B] accent-[#00D4FF]"
            />
            <span>Gap-Matched Only</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#A5C7FF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search courses or skills..."
              className="sn-input pl-9 pr-3 py-2 text-sm"
            />
          </div>

          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="sn-input px-3 py-2 text-sm"
          >
            {PLATFORMS.map((p) => (
              <option key={p} value={p} className="bg-[#030B2B]">
                Platform: {p}
              </option>
            ))}
          </select>

          <select
            value={skillFilter}
            onChange={(e) => setSkillFilter(e.target.value)}
            className="sn-input px-3 py-2 text-sm"
          >
            {uniqueSkills.map((sk) => (
              <option key={sk} value={sk} className="bg-[#030B2B]">
                Skill: {sk}
              </option>
            ))}
          </select>

          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="sn-input px-3 py-2 text-sm"
          >
            {LEVELS.map((l) => (
              <option key={l} value={l} className="bg-[#030B2B]">
                Difficulty: {l}
              </option>
            ))}
          </select>
        </div>

        {feedback && (
          <div className="p-3 sn-alert-success flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{feedback}</span>
          </div>
        )}
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#A5C7FF]">Loading learning catalog...</div>
      ) : filtered.length === 0 ? (
        <div className="sn-card border-dashed border-[#00D4FF]/30 p-10 text-center text-sm text-[#A5C7FF]">
          No courses match your current filter selection.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((course) => (
            <div
              key={course.id}
              className={`rounded-2xl p-5 backdrop-blur-xl flex flex-col justify-between transition-all ${
                course.isRecommended
                  ? 'bg-[#071A46]/70 border border-[#00D4FF]/45 shadow-[0_14px_42px_rgba(3,11,43,0.75),0_0_24px_rgba(0,212,255,0.16)]'
                  : 'sn-card hover:border-[#00D4FF]/40'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#A5C7FF]">
                  <span className="font-semibold text-white">{course.platform}</span>
                  <span>
                    {course.course_level} · {course.pricing_type}
                  </span>
                </div>

                <h3 className="font-display text-base font-bold text-white mt-2 leading-snug">
                  {course.course_name}
                </h3>

                <p className="text-xs text-[#00D4FF] font-medium mt-1.5">
                  Related Skill: {course.related_skill}
                  {course.isRecommended ? ' · Recommended for your skill gap' : ''}
                </p>

                <p className="text-sm text-[#E2EEFF] mt-2.5 leading-relaxed">{course.description}</p>
              </div>

              <div className="mt-5 pt-4 border-t border-[#00D4FF]/15 flex flex-wrap items-center justify-between gap-2">
                <a
                  href={course.course_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sn-btn-primary px-3.5 py-2 text-xs whitespace-nowrap shrink-0"
                >
                  <span>Start Learning</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleUpdateCourse(course.id, 'saved')}
                    className={`p-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                      course.userStatus === 'saved'
                        ? 'border-[#00D4FF]/60 bg-[#0066FF]/30 text-[#00D4FF]'
                        : 'border-[#0066FF]/30 bg-[#030B2B]/65 text-[#A5C7FF] hover:text-white hover:border-[#00D4FF]/50'
                    }`}
                    title="Save course"
                    aria-label="Save course"
                  >
                    <Bookmark className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdateCourse(course.id, 'completed')}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                      course.userStatus === 'completed'
                        ? 'border-emerald-400/50 bg-emerald-950/60 text-emerald-300'
                        : 'border-[#0066FF]/30 bg-[#030B2B]/65 text-[#E2EEFF] hover:text-white hover:border-[#00D4FF]/50'
                    }`}
                  >
                    {course.userStatus === 'completed' ? 'Completed' : 'Mark Completed'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
