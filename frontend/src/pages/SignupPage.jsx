import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { BrandLogo } from '../components/BrandLogo';
import { GoogleBadge } from '../components/UiPrimitives';
import { GoogleBusinessConnectModal, GoogleLogo } from '../components/GoogleBusinessConnectModal';
import { api } from '../lib/api';

export function SignupPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [googleOpen, setGoogleOpen] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleGoogleClick = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      const status = await api.googleStatus();
      if (status?.oauthConfigured && status?.authorizationUrl) {
        window.location.href = status.authorizationUrl;
        return;
      }
      setGoogleOpen(true);
    } catch {
      setGoogleOpen(true);
    } finally {
      setGoogleLoading(false);
    }
  };

  const [form, setForm] = useState({
    fullName: '',
    workspaceName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        fullName: form.fullName.trim(),
        workspaceName: form.workspaceName.trim() || undefined,
        email: form.email.trim(),
        password: form.password,
      });
      toast.success('Account created! Let’s set up your business profile.');
      navigate('/onboarding', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not create account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-xl bg-white border border-border rounded-[28px] shadow-card p-7 sm:p-10">
        <div className="flex items-center justify-between mb-7">
          <BrandLogo size={36} showText />
          <GoogleBadge text="Google Reviews" />
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">Create your workspace</h1>
        <p className="text-sm text-ink-muted mt-1.5">
          Launch multilingual QR feedback for your local business in under 2 minutes.
        </p>

        <button
          type="button"
          onClick={handleGoogleClick}
          disabled={googleLoading}
          className="mt-5 w-full inline-flex items-center justify-center gap-3 rounded-full bg-white border border-border hover:border-ink/40 hover:bg-inset/50 py-3.5 px-4 text-sm font-semibold text-ink shadow-sm transition-all disabled:opacity-60"
        >
          <GoogleLogo size={18} />
          <span>{googleLoading ? 'Connecting...' : 'Continue with Google Business Profile'}</span>
        </button>

        <div className="relative my-5">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center">
            <span className="bg-white px-3 text-[11px] font-medium text-ink-muted">
              or create an account with email
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-sm text-[#B91C1C]">
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Full name *</label>
              <input
                value={form.fullName}
                onChange={(e) => update('fullName', e.target.value)}
                placeholder="Priya Shah"
                className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-3 text-sm outline-none focus:bg-white focus:border-ink"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Workspace / brand name</label>
              <input
                value={form.workspaceName}
                onChange={(e) => update('workspaceName', e.target.value)}
                placeholder="Shah Dental Clinic"
                className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-3 text-sm outline-none focus:bg-white focus:border-ink"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Work email *</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => update('email', e.target.value)}
              placeholder="priya@business.com"
              className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-3 text-sm outline-none focus:bg-white focus:border-ink"
              required
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Password *</label>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => update('password', e.target.value)}
                  placeholder="Min 8 characters"
                  className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-3 pr-10 text-sm outline-none focus:bg-white focus:border-ink"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                  aria-label="Toggle password visibility"
                >
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Confirm password *</label>
              <input
                type={showPwd ? 'text' : 'password'}
                value={form.confirmPassword}
                onChange={(e) => update('confirmPassword', e.target.value)}
                placeholder="Repeat password"
                className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-3 text-sm outline-none focus:bg-white focus:border-ink"
                required
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 text-xs text-ink-muted pt-1">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className={`h-3.5 w-3.5 ${form.password.length >= 8 ? 'text-google-green' : 'text-ink-muted/40'}`} />
              8+ characters
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className={`h-3.5 w-3.5 ${form.password && form.password === form.confirmPassword ? 'text-google-green' : 'text-ink-muted/40'}`} />
              Passwords match
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-ink text-white py-3.5 text-sm font-semibold hover:bg-ink/90 disabled:opacity-60 transition-colors shadow-pill"
          >
            {submitting ? 'Creating account...' : 'Create Account & Continue'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-7 flex items-center justify-center gap-3 text-sm text-ink-muted flex-wrap">
          <span>
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-ink underline underline-offset-4">
              Sign in
            </Link>
          </span>
          <span className="text-border">·</span>
          <Link to="/pricing" className="font-semibold text-google-blue hover:underline underline-offset-4">
            View Pricing
          </Link>
        </div>
      </div>

      <GoogleBusinessConnectModal open={googleOpen} onClose={() => setGoogleOpen(false)} />
    </div>
  );
}
