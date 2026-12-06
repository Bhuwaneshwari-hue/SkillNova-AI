import React, { useState } from 'react';
import { CheckCircle2, Lock, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function SettingsPage() {
  const { profile, refreshUser } = useAuth();
  const [emailNotifications, setEmailNotifications] = useState(
    Boolean(profile?.email_notifications ?? 1)
  );
  const [weeklyDigest, setWeeklyDigest] = useState(Boolean(profile?.weekly_digest ?? 1));

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    setError('');
    try {
      await api.put('/settings/preferences', { emailNotifications, weeklyDigest });
      await refreshUser();
      setFeedback('Notification preferences updated.');
    } catch {
      setError('Failed to update preferences.');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    setError('');
    try {
      await api.put('/settings/password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setFeedback('Password updated successfully.');
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not update password.');
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {feedback && (
        <div className="p-3.5 sn-alert-success flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}
      {error && <div className="p-3.5 sn-alert-error">{error}</div>}

      <div className="sn-card p-6">
        <h2 className="font-display text-lg font-bold text-white">Notification Preferences</h2>
        <p className="text-sm text-[#A5C7FF] mt-0.5">
          Control career roadmap reminders and skill gap update summaries.
        </p>

        <form onSubmit={handleSavePrefs} className="mt-5 space-y-4">
          <label className="flex items-center justify-between p-4 rounded-xl bg-[#030B2B]/65 border border-[#0066FF]/25 cursor-pointer hover:border-[#00D4FF]/45 transition-colors">
            <div>
              <p className="text-sm font-medium text-white">Roadmap Milestone Reminders</p>
              <p className="text-xs text-[#A5C7FF]">
                Receive reminders for pending roadmap phases
              </p>
            </div>
            <input
              type="checkbox"
              checked={emailNotifications}
              onChange={(e) => setEmailNotifications(e.target.checked)}
              className="w-4 h-4 rounded border-[#0066FF]/50 bg-[#030B2B] text-[#00D4FF]"
            />
          </label>

          <label className="flex items-center justify-between p-4 rounded-xl bg-[#030B2B]/65 border border-[#0066FF]/25 cursor-pointer hover:border-[#00D4FF]/45 transition-colors">
            <div>
              <p className="text-sm font-medium text-white">Weekly Readiness Summary</p>
              <p className="text-xs text-[#A5C7FF]">
                Weekly breakdown of completed skills and study hours
              </p>
            </div>
            <input
              type="checkbox"
              checked={weeklyDigest}
              onChange={(e) => setWeeklyDigest(e.target.checked)}
              className="w-4 h-4 rounded border-[#0066FF]/50 bg-[#030B2B] text-[#00D4FF]"
            />
          </label>

          <button type="submit" className="px-4 py-2.5 sn-btn-primary text-sm">
            <Save className="w-4 h-4" />
            <span>Save Preferences</span>
          </button>
        </form>
      </div>

      <div className="sn-card p-6">
        <h2 className="font-display text-lg font-bold text-white">Security & Password</h2>
        <p className="text-sm text-[#A5C7FF] mt-0.5">
          Update your account password (minimum 8 characters).
        </p>

        <form onSubmit={handleChangePassword} className="mt-5 space-y-4 max-w-md">
          <div>
            <label className="block text-xs font-medium text-[#A5C7FF] mb-1.5">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="sn-input px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#A5C7FF] mb-1.5">New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="sn-input px-3.5 py-2.5 text-sm"
            />
          </div>
          <button type="submit" className="px-4 py-2.5 sn-btn-primary text-sm">
            <Lock className="w-4 h-4" />
            <span>Update Password</span>
          </button>
        </form>
      </div>
    </div>
  );
}
