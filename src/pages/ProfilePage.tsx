import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Edit3, Save, Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../components/Layout';
import { api } from '../services/api';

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

export default function ProfilePage() {
  const { user, profile, refreshUser } = useAuth();
  const [searchParams] = useSearchParams();
  const [editing, setEditing] = useState(searchParams.get('edit') === 'true');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    fullName: '',
    collegeName: '',
    degree: '',
    branch: '',
    currentAcademicYear: '',
    graduationYear: '',
    careerInterests: '',
    preferredJobRole: '',
    bio: '',
    avatarUrl: '',
  });

  useEffect(() => {
    if (user && profile) {
      setForm({
        fullName: user.full_name || '',
        collegeName: profile.college_name || '',
        degree: profile.degree || '',
        branch: profile.branch || '',
        currentAcademicYear: profile.current_academic_year || '',
        graduationYear: profile.graduation_year ? String(profile.graduation_year) : '',
        careerInterests: profile.career_interests || '',
        preferredJobRole: profile.preferred_job_role || '',
        bio: profile.bio || '',
        avatarUrl: user.avatar_url || '',
      });
    }
  }, [user, profile]);

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Please select a PNG, JPG, or WEBP image.');
      return;
    }
    if (file.size > 200 * 1024) {
      setError('Profile photo must be under 200 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, avatarUrl: reader.result as string }));
        setError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      await api.put('/profile', form);
      await refreshUser();
      setEditing(false);
      setMessage('Student profile updated successfully.');
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="sn-card p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#00D4FF]/15">
          <div className="flex items-center gap-4">
            {form.avatarUrl ? (
              <img
                src={form.avatarUrl}
                alt={form.fullName}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-full object-cover border-2 border-[#00D4FF]/50 shadow-[0_0_20px_rgba(0,212,255,0.25)]"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#0066FF] to-[#7028FF] text-white font-display font-bold text-xl flex items-center justify-center border border-[#00D4FF]/40 shadow-[0_0_20px_rgba(0,102,255,0.3)]">
                {getInitials(user?.full_name)}
              </div>
            )}
            <div>
              <h2 className="font-display text-xl font-bold text-white">{user?.full_name}</h2>
              <p className="text-sm text-[#A5C7FF]">{user?.email}</p>
              <p className="text-xs text-[#00D4FF] mt-1">
                {profile?.degree || 'Degree'} · {profile?.branch || 'Branch'} ·{' '}
                {profile?.current_academic_year || 'Academic Year'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {editing && (
              <label className="sn-btn-secondary px-3.5 py-2 text-xs">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Photo</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleAvatarUpload}
                />
              </label>
            )}
            <button
              type="button"
              onClick={() => {
                setEditing((p) => !p);
                setMessage('');
                setError('');
              }}
              className="sn-btn-secondary px-4 py-2 text-sm"
            >
              <Edit3 className="w-4 h-4" />
              <span>{editing ? 'Cancel Edit' : 'Edit Profile'}</span>
            </button>
          </div>
        </div>

        {message && (
          <div className="mt-5 p-3.5 sn-alert-success flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{message}</span>
          </div>
        )}
        {error && <div className="mt-5 p-3.5 sn-alert-error">{error}</div>}

        <form onSubmit={handleSave} className="mt-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium text-[#A5C7FF] mb-1.5">Full Name</label>
              <input
                type="text"
                disabled={!editing}
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="sn-input px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A5C7FF] mb-1.5">Email Address</label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="sn-input px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A5C7FF] mb-1.5">
                College / University
              </label>
              <input
                type="text"
                disabled={!editing}
                value={form.collegeName}
                onChange={(e) => setForm({ ...form, collegeName: e.target.value })}
                className="sn-input px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A5C7FF] mb-1.5">Degree</label>
              <input
                type="text"
                disabled={!editing}
                value={form.degree}
                onChange={(e) => setForm({ ...form, degree: e.target.value })}
                className="sn-input px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A5C7FF] mb-1.5">
                Branch / Specialization
              </label>
              <input
                type="text"
                disabled={!editing}
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
                className="sn-input px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#A5C7FF] mb-1.5">
                  Academic Year
                </label>
                <select
                  disabled={!editing}
                  value={form.currentAcademicYear}
                  onChange={(e) => setForm({ ...form, currentAcademicYear: e.target.value })}
                  className="sn-input px-3 py-2.5 text-sm"
                >
                  <option value="1st Year" className="bg-[#030B2B]">1st Year</option>
                  <option value="2nd Year" className="bg-[#030B2B]">2nd Year</option>
                  <option value="3rd Year" className="bg-[#030B2B]">3rd Year</option>
                  <option value="4th Year" className="bg-[#030B2B]">4th Year</option>
                  <option value="Fresh Graduate" className="bg-[#030B2B]">Fresh Graduate</option>
                  <option value="Postgraduate" className="bg-[#030B2B]">Postgraduate</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A5C7FF] mb-1.5">
                  Graduation Year
                </label>
                <input
                  type="number"
                  disabled={!editing}
                  value={form.graduationYear}
                  onChange={(e) => setForm({ ...form, graduationYear: e.target.value })}
                  className="sn-input px-3.5 py-2.5 text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A5C7FF] mb-1.5">
                Preferred Job Role
              </label>
              <select
                disabled={!editing}
                value={form.preferredJobRole}
                onChange={(e) => setForm({ ...form, preferredJobRole: e.target.value })}
                className="sn-input px-3.5 py-2.5 text-sm"
              >
                <option value="" className="bg-[#030B2B]">Select target role</option>
                {ROLE_OPTIONS.map((r) => (
                  <option key={r} value={r} className="bg-[#030B2B]">
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A5C7FF] mb-1.5">
                Career Interests
              </label>
              <input
                type="text"
                disabled={!editing}
                value={form.careerInterests}
                onChange={(e) => setForm({ ...form, careerInterests: e.target.value })}
                placeholder="e.g. Data Analytics, BI Dashboards, Predictive ML"
                className="sn-input px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A5C7FF] mb-1.5">
              Academic & Career Summary
            </label>
            <textarea
              rows={3}
              disabled={!editing}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              placeholder="Briefly describe your coursework, projects, and career objectives."
              className="sn-input px-3.5 py-2.5 text-sm"
            />
          </div>

          {editing && (
            <div className="flex justify-end pt-2">
              <button type="submit" disabled={saving} className="px-5 py-2.5 sn-btn-primary text-sm">
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving Changes...' : 'Save Profile'}</span>
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
