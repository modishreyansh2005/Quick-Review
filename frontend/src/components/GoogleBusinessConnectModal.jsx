import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Info, CheckCircle2, ArrowRight } from 'lucide-react';
import { Modal } from './UiPrimitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function GoogleLogo({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

export function GoogleBusinessConnectModal({ open, onClose }) {
  const { connectGoogleBusiness } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    businessName: '',
    category: 'Café & Artisan Bakery',
    address: '',
    city: '',
    country: 'India',
    googleReviewUrl: '',
    googlePlaceId: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handlePlaceIdChange = (val) => {
    setForm((p) => ({
      ...p,
      googlePlaceId: val,
      googleReviewUrl:
        val.trim() && (!p.googleReviewUrl || p.googleReviewUrl.includes('writereview?placeid='))
          ? `https://search.google.com/local/writereview?placeid=${val.trim()}`
          : p.googleReviewUrl,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.fullName.trim() || !form.email.trim() || !form.businessName.trim()) {
      setError('Full name, Google email, and Business Name are required.');
      return;
    }
    if (!form.googleReviewUrl.trim() && !form.googlePlaceId.trim()) {
      setError('Google Business Profile Review URL or Place ID is mandatory.');
      return;
    }

    setSubmitting(true);
    try {
      await connectGoogleBusiness({
        ...form,
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        businessName: form.businessName.trim(),
        googleReviewUrl: form.googleReviewUrl.trim() || undefined,
        googlePlaceId: form.googlePlaceId.trim() || undefined,
      });
      toast.success('Google Business Profile connected!');
      onClose();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not connect Google Business Profile.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Continue with Google Business Profile"
      subtitle="Link your Google Business Profile to activate your dashboard and QR code."
      maxWidth="max-w-lg"
    >
      <div className="mb-4 rounded-2xl bg-[#EDF3FE] border border-[#CFE0FC] px-3.5 py-3 flex items-start gap-2.5 text-[11px] text-[#1E4B9E] leading-relaxed">
        <Info className="h-4 w-4 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div>
            <strong>Strict Google Business Profile OAuth is built in!</strong> To enable live Google Sign-In
            verification (which automatically checks for a Business account and rejects personal Gmail accounts):
          </div>
          <ol className="list-decimal list-inside space-y-0.5 text-[10px]">
            <li>Enable <strong>My Business Account Management API</strong> &amp; <strong>Business Information API</strong> in Google Cloud Console.</li>
            <li>Set Redirect URI: <code className="bg-white/80 px-1 rounded">http://localhost:8080/api/auth/google/callback</code></li>
            <li>Set env vars <code className="bg-white/80 px-1 rounded">GOOGLE_CLIENT_ID</code> &amp; <code className="bg-white/80 px-1 rounded">GOOGLE_CLIENT_SECRET</code> and restart the backend.</li>
          </ol>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-2.5 text-xs font-medium text-[#B91C1C]">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1">Owner Full Name *</label>
            <input
              value={form.fullName}
              onChange={(e) => update('fullName', e.target.value)}
              placeholder="Aarav Patel"
              className="w-full rounded-2xl border border-border bg-inset/60 px-3.5 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1">Google Account Email *</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => update('email', e.target.value)}
              placeholder="owner@gmail.com"
              className="w-full rounded-2xl border border-border bg-inset/60 px-3.5 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
              required
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1">Business Name *</label>
            <input
              value={form.businessName}
              onChange={(e) => update('businessName', e.target.value)}
              placeholder="Your Google Business Name"
              className="w-full rounded-2xl border border-border bg-inset/60 px-3.5 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1">Category</label>
            <select
              value={form.category}
              onChange={(e) => update('category', e.target.value)}
              className="w-full rounded-2xl border border-border bg-inset/60 px-3.5 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
            >
              <option>Café & Artisan Bakery</option>
              <option>Restaurant & Dining</option>
              <option>Dental & Healthcare Clinic</option>
              <option>Salon & Wellness Spa</option>
              <option>Retail Store</option>
              <option>Hotel & Hospitality</option>
              <option>Professional Services</option>
              <option>Other</option>
            </select>
          </div>
        </div>

        <div className="rounded-2xl bg-[#FEF8E3]/70 border border-[#F3DF98] p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-ink flex items-center gap-1.5">
              <GoogleLogo size={14} /> Google Business Profile Link
            </span>
            <span className="rounded-full bg-ink text-white px-2 py-0.5 text-[9px] font-bold uppercase">
              Mandatory
            </span>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-ink-secondary mb-1">
              Google Place ID (auto-builds your review link)
            </label>
            <input
              value={form.googlePlaceId}
              onChange={(e) => handlePlaceIdChange(e.target.value)}
              placeholder="ChIJ..."
              className="w-full rounded-xl border border-border bg-white px-3 py-2 text-xs outline-none focus:border-ink"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-ink-secondary mb-1">
              Google Business Review URL *
            </label>
            <input
              value={form.googleReviewUrl}
              onChange={(e) => update('googleReviewUrl', e.target.value)}
              placeholder="https://g.page/r/YOUR-LINK/review"
              className="w-full rounded-xl border border-border bg-white px-3 py-2 text-xs outline-none focus:border-ink"
              required={!form.googlePlaceId.trim()}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-[#1D6B36]">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>Automatically enables English, हिन्दी & ગુજરાતી + generates your first QR code.</span>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-4 py-2.5 text-sm font-semibold text-ink-secondary hover:bg-inset"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-full bg-ink text-white px-5 py-2.5 text-sm font-semibold hover:bg-ink/90 disabled:opacity-60 shadow-pill"
          >
            {submitting ? 'Connecting...' : 'Connect & Open Dashboard'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>
    </Modal>
  );
}
