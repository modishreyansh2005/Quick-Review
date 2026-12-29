import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Shield, Store, LogOut, Eye, EyeOff, Cpu, Save } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { Card } from '../components/UiPrimitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';

export function SettingsPage() {
  const { user, activeBusiness, aiMode, updateUser, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      toast.error('Please enter your full name.');
      return;
    }
    setSavingProfile(true);
    try {
      const updated = await api.updateProfile({ fullName: fullName.trim() });
      updateUser(updated);
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(err.message || 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwd.newPassword.length < 8) {
      toast.error('New password must be at least 8 characters.');
      return;
    }
    if (pwd.newPassword !== pwd.confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    setSavingPwd(true);
    try {
      await api.changePassword({
        currentPassword: pwd.currentPassword,
        newPassword: pwd.newPassword,
      });
      setPwd({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password updated successfully.');
    } catch (err) {
      toast.error(err.message || 'Could not update password.');
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <AppShell
      title="Settings"
      subtitle="Manage your personal account, password, and system configuration."
    >
      <div className="grid xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 space-y-5">
          {/* User Profile */}
          <Card className="p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="h-10 w-10 rounded-full bg-[#EDF3FE] flex items-center justify-center">
                <User className="h-4 w-4 text-google-blue" />
              </div>
              <div>
                <h2 className="text-base font-bold text-ink">User Profile</h2>
                <p className="text-xs text-ink-muted">Workspace: {user?.tenantName}</p>
              </div>
            </div>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Full Name</label>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Email Address</label>
                <input
                  value={user?.email || ''}
                  disabled
                  className="w-full rounded-2xl border border-border bg-inset px-4 py-2.5 text-sm text-ink-muted cursor-not-allowed"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center gap-2 rounded-full bg-ink text-white px-5 py-2.5 text-sm font-semibold hover:bg-ink/90 disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {savingProfile ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </Card>

          {/* Password Update */}
          <Card className="p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="h-10 w-10 rounded-full bg-[#FEF8E3] flex items-center justify-center">
                <Shield className="h-4 w-4 text-[#B48300]" />
              </div>
              <div>
                <h2 className="text-base font-bold text-ink">Update Password</h2>
                <p className="text-xs text-ink-muted">Use a strong password of at least 8 characters.</p>
              </div>
            </div>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Current Password</label>
                <div className="relative">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={pwd.currentPassword}
                    onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })}
                    className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 pr-10 text-sm outline-none focus:bg-white focus:border-ink"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted"
                  >
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1.5">New Password</label>
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={pwd.newPassword}
                    onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })}
                    className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Confirm New Password</label>
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={pwd.confirmPassword}
                    onChange={(e) => setPwd({ ...pwd, confirmPassword: e.target.value })}
                    className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
                    required
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingPwd}
                  className="rounded-full bg-ink text-white px-5 py-2.5 text-sm font-semibold hover:bg-ink/90 disabled:opacity-60"
                >
                  {savingPwd ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </Card>
        </div>

        <div className="xl:col-span-5 space-y-5">
          <Card className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-10 w-10 rounded-full bg-[#E9F7EE] flex items-center justify-center">
                <Store className="h-4 w-4 text-google-green" />
              </div>
              <div>
                <h2 className="text-base font-bold text-ink">Business Settings</h2>
                <p className="text-xs text-ink-muted">{activeBusiness?.name}</p>
              </div>
            </div>
            <p className="text-xs text-ink-secondary leading-relaxed mb-4">
              Update your business address, Google Business Profile review link, services, or customer languages anytime.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => navigate('/business')}
                className="rounded-full bg-inset hover:bg-border/70 px-4 py-2 text-xs font-semibold text-ink"
              >
                Edit Business Profile
              </button>
              <button
                type="button"
                onClick={() => navigate('/languages')}
                className="rounded-full bg-inset hover:bg-border/70 px-4 py-2 text-xs font-semibold text-ink"
              >
                Manage Languages
              </button>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="h-10 w-10 rounded-full bg-[#EEF0FE] flex items-center justify-center">
                <Cpu className="h-4 w-4 text-brand-indigo" />
              </div>
              <div>
                <h2 className="text-base font-bold text-ink">AI Assistant Status</h2>
                <p className="text-xs text-ink-muted">
                  {aiMode === 'OPENAI' ? 'OpenAI API Active' : 'Honest Local Mock Fallback Active'}
                </p>
              </div>
            </div>
            <p className="text-xs text-ink-secondary leading-relaxed">
              Set <code className="bg-inset px-1.5 py-0.5 rounded">OPENAI_API_KEY</code> on the Spring Boot backend to
              switch seamlessly from the built-in multilingual honest rewriter to live OpenAI generation.
            </p>
          </Card>

          <Card className="p-6 border-[#FECACA]">
            <h2 className="text-base font-bold text-ink">Session</h2>
            <p className="text-xs text-ink-muted mt-1 mb-4">Sign out from Quick Review on this browser.</p>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="inline-flex items-center gap-2 rounded-full bg-[#FEF2F2] text-google-red border border-[#FECACA] px-5 py-2.5 text-sm font-semibold hover:bg-[#FEE2E2] transition-colors"
            >
              <LogOut className="h-4 w-4" /> Log out
            </button>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
