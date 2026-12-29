import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, Sparkles, Star, QrCode, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { BrandLogo } from '../components/BrandLogo';
import { GoogleBadge } from '../components/UiPrimitives';
import { GoogleBusinessConnectModal, GoogleLogo } from '../components/GoogleBusinessConnectModal';
import { api } from '../lib/api';

export function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleOpen, setGoogleOpen] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // Show OAuth rejection error (e.g., personal Gmail with no Google Business Profile!)
  useEffect(() => {
    const oauthError = searchParams.get('error');
    if (oauthError) {
      setError(oauthError);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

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

  const fillDemo = () => {
    setEmail('demo@quickreview.app');
    setPassword('DemoUser@2026');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await login({ email: email.trim(), password });
      toast.success(`Welcome back, ${res.user.fullName}!`);
      if (res.hasCompletedOnboarding) {
        navigate('/dashboard', { replace: true });
      } else {
        navigate('/onboarding', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl grid lg:grid-cols-2 gap-6 items-stretch">
        {/* Left Form Card */}
        <div className="bg-white border border-border rounded-[28px] shadow-card p-7 sm:p-10 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-8">
              <BrandLogo size={36} showText />
              <GoogleBadge text="Google Reviews" />
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">Sign in to Quick Review</h1>
            <p className="text-sm text-ink-muted mt-2">
              Manage your multilingual QR stands, services, and honest Google Business Profile feedback.
            </p>

            {/* Demo Quick Fill Box */}
            <div className="mt-5 rounded-2xl bg-[#FEF8E3] border border-[#F5E29E] px-4 py-3 flex items-center justify-between gap-3">
              <div className="text-xs leading-relaxed text-[#6B5000]">
                <div className="font-bold">Try Demo Workspace (Saffron & Bean Café)</div>
                <div>demo@quickreview.app · DemoUser@2026</div>
              </div>
              <button
                type="button"
                onClick={fillDemo}
                className="shrink-0 rounded-full bg-ink text-white px-3.5 py-1.5 text-xs font-semibold hover:bg-ink/90 transition-colors"
              >
                Use Demo
              </button>
            </div>

            {/* Mandatory Google Business Profile Sign-In Button */}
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
                  or sign in with email
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-sm text-[#B91C1C] flex items-start gap-2.5">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span className="leading-snug">{error}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Email address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@business.com"
                  autoComplete="email"
                  className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-3 text-sm outline-none focus:bg-white focus:border-ink transition-colors"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Password</label>
                <div className="relative">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-3 pr-11 text-sm outline-none focus:bg-white focus:border-ink transition-colors"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                    aria-label={showPwd ? 'Hide password' : 'Show password'}
                  >
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-ink text-white py-3.5 text-sm font-semibold hover:bg-ink/90 disabled:opacity-60 transition-colors shadow-pill"
              >
                {submitting ? 'Signing in...' : 'Sign In'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>

          <div className="mt-8 flex items-center justify-center gap-3 text-sm text-ink-muted flex-wrap">
            <span>
              New to Quick Review?{' '}
              <Link to="/signup" className="font-semibold text-ink underline underline-offset-4 hover:text-brand-indigo">
                Create account
              </Link>
            </span>
            <span className="text-border">·</span>
            <Link to="/pricing" className="font-semibold text-google-blue hover:underline underline-offset-4">
              View Pricing
            </Link>
          </div>
        </div>

        {/* Right Warm Light Preview Panel */}
        <div className="hidden lg:flex flex-col justify-between bg-[#ECEAE3] rounded-[28px] border border-border p-8">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink border border-border">
              <Sparkles className="h-3.5 w-3.5 text-google-yellow" />
              Warm Light SaaS MVP
            </span>
            <h2 className="text-2xl font-bold text-ink mt-5 leading-tight">
              Turn counter QR scans into honest, multilingual Google reviews.
            </h2>
            <p className="text-sm text-ink-secondary mt-3 leading-relaxed">
              Customers scan your QR code, pick English, हिन्दी, or ગુજરાતી, enter their genuine experience, and polish
              their wording with 3 editable drafts — with zero preselected ratings or sentiment filtering.
            </p>
          </div>

          <div className="space-y-3 mt-8">
            <div className="bg-white rounded-[22px] border border-border p-4 shadow-card flex items-center gap-4">
              <div className="h-11 w-11 rounded-2xl bg-[#FEF8E3] flex items-center justify-center shrink-0">
                <QrCode className="h-5 w-5 text-[#B48300]" />
              </div>
              <div>
                <div className="text-sm font-bold text-ink">Dynamic QR Codes & Live PNG Export</div>
                <div className="text-xs text-ink-muted">Track scans, sessions, drafts, copies & destination clicks.</div>
              </div>
            </div>

            <div className="bg-white rounded-[22px] border border-border p-4 shadow-card flex items-center gap-4">
              <div className="h-11 w-11 rounded-2xl bg-[#E9F7EE] flex items-center justify-center shrink-0">
                <Star className="h-5 w-5 text-google-green" />
              </div>
              <div>
                <div className="text-sm font-bold text-ink">100% Customer-Controlled Ratings</div>
                <div className="text-xs text-ink-muted">Ethical Google Business Profile flow with full transparency.</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <GoogleBusinessConnectModal open={googleOpen} onClose={() => setGoogleOpen(false)} />
    </div>
  );
}
