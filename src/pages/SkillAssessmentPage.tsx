import React, { useEffect, useState } from 'react';
import { CheckCircle2, Edit2, Plus, Search, Trash2, X } from 'lucide-react';
import { api, type StudentSkill } from '../services/api';

const CATEGORIES = [
  'Programming Languages',
  'Database Management',
  'Data Analytics',
  'Artificial Intelligence and Machine Learning',
  'Web Development',
  'Tools and Technologies',
  'Soft Skills',
];

const QUICK_SUGGESTIONS: Record<string, string[]> = {
  'Programming Languages': ['Python', 'Java', 'JavaScript', 'C++', 'R', 'Data Structures & Algorithms'],
  'Database Management': ['SQL', 'MySQL', 'PostgreSQL', 'MongoDB', 'Database Design'],
  'Data Analytics': ['Excel', 'Advanced Excel', 'Power BI', 'Tableau', 'Pandas', 'Statistics', 'Data Visualization'],
  'Artificial Intelligence and Machine Learning': ['Machine Learning', 'Scikit-learn', 'Deep Learning', 'NLP', 'Generative AI'],
  'Web Development': ['HTML', 'CSS', 'React', 'Flask', 'Tailwind CSS', 'REST APIs'],
  'Tools and Technologies': ['Git', 'Docker', 'Linux', 'AWS', 'Jupyter Notebook'],
  'Soft Skills': ['Communication', 'Requirement Analysis', 'Business Documentation', 'Problem Solving', 'Teamwork'],
};

const LEVELS: Array<'Beginner' | 'Intermediate' | 'Advanced'> = ['Beginner', 'Intermediate', 'Advanced'];

export default function SkillAssessmentPage() {
  const [skills, setSkills] = useState<StudentSkill[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [newSkillName, setNewSkillName] = useState('');
  const [newCategory, setNewCategory] = useState(CATEGORIES[0]);
  const [newLevel, setNewLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({
    skillName: '',
    category: CATEGORIES[0],
    proficiencyLevel: 'Intermediate' as 'Beginner' | 'Intermediate' | 'Advanced',
  });

  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const loadSkills = async () => {
    try {
      const res = await api.get('/skills');
      setSkills(res.data.skills || []);
    } catch {
      setError('Unable to load your saved skills.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSkills();
  }, []);

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    if (!newSkillName.trim()) {
      setError('Please enter a skill name.');
      return;
    }

    try {
      await api.post('/skills', {
        skillName: newSkillName.trim(),
        category: newCategory,
        proficiencyLevel: newLevel,
      });
      setNewSkillName('');
      setFeedback(`Saved "${newSkillName.trim()}" (${newLevel}) to your skill profile.`);
      await loadSkills();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not save skill.');
    }
  };

  const handleQuickAdd = async (skillName: string, category: string) => {
    setError('');
    setFeedback('');
    try {
      await api.post('/skills', {
        skillName,
        category,
        proficiencyLevel: newLevel,
      });
      setFeedback(`Added "${skillName}" at ${newLevel} level.`);
      await loadSkills();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Failed to add skill.');
    }
  };

  const startEdit = (skill: StudentSkill) => {
    setEditingId(skill.id);
    setEditForm({
      skillName: skill.skill_name,
      category: skill.category,
      proficiencyLevel: skill.proficiency_level,
    });
  };

  const handleSaveEdit = async (id: number) => {
    setError('');
    try {
      await api.put(`/skills/${id}`, editForm);
      setEditingId(null);
      setFeedback('Skill proficiency updated.');
      await loadSkills();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Failed to update skill.');
    }
  };

  const handleDelete = async (id: number) => {
    setError('');
    try {
      await api.delete(`/skills/${id}`);
      setFeedback('Skill removed from your assessment.');
      await loadSkills();
    } catch {
      setError('Failed to delete skill.');
    }
  };

  const filteredSkills = skills.filter((s) => {
    const matchesCat = activeCategory === 'All' || s.category === activeCategory;
    const matchesSearch =
      !searchQuery.trim() ||
      s.skill_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const levelTextStyle = (lvl: string) => {
    if (lvl === 'Advanced') return 'text-emerald-300 bg-emerald-950/60 border-emerald-400/35';
    if (lvl === 'Intermediate') return 'text-[#00D4FF] bg-[#0066FF]/20 border-[#00D4FF]/35';
    return 'text-amber-300 bg-amber-950/60 border-amber-400/35';
  };

  return (
    <div className="space-y-6">
      {/* Add Skill Form */}
      <div className="sn-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Self-Assess & Register Your Skills
            </h2>
            <p className="text-sm text-[#A5C7FF] mt-0.5">
              Select across 7 core technical and soft-skill categories. Accurate levels power your AI skill gap score.
            </p>
          </div>
          <div className="text-sm font-medium text-[#00D4FF] tabular-nums">
            Total Assessed: {skills.length} skills
          </div>
        </div>

        {feedback && (
          <div className="mb-4 p-3 sn-alert-success flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}
        {error && <div className="mb-4 p-3 sn-alert-error">{error}</div>}

        <form onSubmit={handleAddSkill} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label className="block text-xs font-medium text-[#A5C7FF] mb-1">Skill Name</label>
            <input
              type="text"
              value={newSkillName}
              onChange={(e) => setNewSkillName(e.target.value)}
              placeholder="e.g. Python, SQL, Power BI"
              className="sn-input px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="md:col-span-4">
            <label className="block text-xs font-medium text-[#A5C7FF] mb-1">Category</label>
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="sn-input px-3.5 py-2.5 text-sm"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat} className="bg-[#030B2B]">
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-[#A5C7FF] mb-1">Proficiency</label>
            <select
              value={newLevel}
              onChange={(e) => setNewLevel(e.target.value as any)}
              className="sn-input px-3.5 py-2.5 text-sm"
            >
              {LEVELS.map((lvl) => (
                <option key={lvl} value={lvl} className="bg-[#030B2B]">
                  {lvl}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <button type="submit" className="w-full py-2.5 px-4 sn-btn-primary text-sm">
              <Plus className="w-4 h-4" />
              <span>Save Skill</span>
            </button>
          </div>
        </form>

        {/* Quick Select Suggestions */}
        <div className="mt-5 pt-4 border-t border-[#00D4FF]/15">
          <p className="text-xs font-medium text-[#A5C7FF] mb-2">
            Quick add for {newCategory} (adds at {newLevel} level):
          </p>
          <div className="flex flex-wrap gap-2">
            {(QUICK_SUGGESTIONS[newCategory] || []).map((item) => {
              const alreadyAdded = skills.some((s) => s.skill_name.toLowerCase() === item.toLowerCase());
              return (
                <button
                  key={item}
                  type="button"
                  disabled={alreadyAdded}
                  onClick={() => handleQuickAdd(item, newCategory)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    alreadyAdded
                      ? 'bg-[#030B2B]/50 border-[#0066FF]/15 text-[#A5C7FF]/45 cursor-not-allowed'
                      : 'bg-[#030B2B]/80 border-[#0066FF]/35 text-[#E2EEFF] hover:border-[#00D4FF] hover:text-white cursor-pointer'
                  }`}
                >
                  {alreadyAdded ? `${item} (Added)` : `+ ${item}`}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Filter & Saved Skills Table */}
      <div className="sn-card p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setActiveCategory('All')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeCategory === 'All'
                  ? 'bg-gradient-to-r from-[#0066FF] to-[#7028FF] text-white'
                  : 'bg-[#030B2B]/70 border border-[#0066FF]/25 text-[#A5C7FF] hover:text-white'
              }`}
            >
              All ({skills.length})
            </button>
            {CATEGORIES.map((cat) => {
              const count = skills.filter((s) => s.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    activeCategory === cat
                      ? 'bg-gradient-to-r from-[#0066FF] to-[#7028FF] text-white'
                      : 'bg-[#030B2B]/70 border border-[#0066FF]/25 text-[#A5C7FF] hover:text-white'
                  }`}
                >
                  {cat.replace('Artificial Intelligence and Machine Learning', 'AI & ML')} ({count})
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-64 shrink-0">
            <Search className="w-4 h-4 text-[#00D4FF] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search skills..."
              className="sn-input pl-9 pr-3 py-2 text-sm"
            />
          </div>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-[#A5C7FF]">
            Loading your skill assessment...
          </div>
        ) : filteredSkills.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-[#00D4FF]/25 rounded-xl bg-[#030B2B]/40">
            <p className="text-sm font-medium text-white">No skills recorded in this view yet.</p>
            <p className="text-xs text-[#A5C7FF] mt-1">
              Add skills above or upload your resume to extract and confirm them automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#00D4FF]/20 text-xs font-semibold text-[#A5C7FF]">
                  <th className="py-3 px-4">Skill</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Proficiency Level</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0066FF]/15 text-sm">
                {filteredSkills.map((skill) => (
                  <tr key={skill.id} className="hover:bg-[#0066FF]/10 transition-colors">
                    {editingId === skill.id ? (
                      <>
                        <td className="py-2.5 px-4">
                          <input
                            type="text"
                            value={editForm.skillName}
                            onChange={(e) => setEditForm({ ...editForm, skillName: e.target.value })}
                            className="sn-input px-2.5 py-1.5 text-sm"
                          />
                        </td>
                        <td className="py-2.5 px-4">
                          <select
                            value={editForm.category}
                            onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                            className="sn-input px-2.5 py-1.5 text-sm"
                          >
                            {CATEGORIES.map((c) => (
                              <option key={c} value={c} className="bg-[#030B2B]">
                                {c}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2.5 px-4">
                          <select
                            value={editForm.proficiencyLevel}
                            onChange={(e) =>
                              setEditForm({ ...editForm, proficiencyLevel: e.target.value as any })
                            }
                            className="sn-input px-2.5 py-1.5 text-sm"
                          >
                            {LEVELS.map((l) => (
                              <option key={l} value={l} className="bg-[#030B2B]">
                                {l}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2.5 px-4 text-[#A5C7FF] text-xs capitalize">
                          {skill.source}
                        </td>
                        <td className="py-2.5 px-4 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(skill.id)}
                            className="px-3 py-1 sn-btn-primary text-xs"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="p-1 text-[#A5C7FF] hover:text-white cursor-pointer"
                            aria-label="Cancel edit"
                          >
                            <X className="w-4 h-4 inline" />
                          </button>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="py-3 px-4 font-semibold text-white">{skill.skill_name}</td>
                        <td className="py-3 px-4 text-[#A5C7FF]">{skill.category}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-block px-2.5 py-0.5 text-xs font-medium border rounded-md ${levelTextStyle(
                              skill.proficiency_level
                            )}`}
                          >
                            {skill.proficiency_level}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-[#A5C7FF] capitalize">
                          {skill.source} · {skill.verified ? 'Verified' : 'Unverified'}
                        </td>
                        <td className="py-3 px-4 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => startEdit(skill)}
                            className="p-1.5 text-[#A5C7FF] hover:text-[#00D4FF] rounded-md hover:bg-[#0066FF]/15 cursor-pointer"
                            aria-label={`Edit ${skill.skill_name}`}
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(skill.id)}
                            className="p-1.5 text-[#A5C7FF] hover:text-rose-400 rounded-md hover:bg-rose-950/40 cursor-pointer"
                            aria-label={`Delete ${skill.skill_name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </>
                    )}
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
