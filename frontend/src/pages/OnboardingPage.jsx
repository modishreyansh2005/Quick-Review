import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Store, Globe2, Sparkles, ArrowRight, ArrowLeft, Plus, Trash2, Check, AlertTriangle } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { isDirectReviewPopupUrl, isValidPlaceId, normalizeGoogleReviewUrl } from '../lib/googleReviewLink';
import { BrandLogo } from '../components/BrandLogo';

const CATEGORIES = [
  'Café & Artisan Bakery',
  'Restaurant & Dining',
  'Dental & Healthcare Clinic',
  'Salon & Wellness Spa',
  'Retail Store',
  'Fitness & Studio',
  'Auto Service',
  'Hotel & Hospitality',
  'Professional Services',
  'Other',
];

const LANG_OPTIONS = [
  { code: 'en', name: 'English', nativeName: 'English', badge: 'EN' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', badge: 'हि' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', badge: 'ગુ' },
];

export function OnboardingPage() {
  const { refreshBusinesses, selectBusiness } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [business, setBusiness] = useState({
    name: '',
    category: CATEGORIES[0],
    address: '',
    city: '',
    country: 'India',
    phone: '',
    googleReviewUrl: '',
    googlePlaceId: '',
    description: '',
  });
  const [supportedLanguages, setSupportedLanguages] = useState(['en', 'hi', 'gu']);
  const [defaultLanguage, setDefaultLanguage] = useState('en');
  const [services, setServices] = useState([
    { name: 'Main Service / Visit', description: 'General customer experience', categoryTag: 'Core' },
  ]);
  const [newServiceName, setNewServiceName] = useState('');

  const toggleLanguage = (code) => {
    setSupportedLanguages((prev) => {
      if (prev.includes(code)) {
        if (prev.length === 1) return prev;
        const next = prev.filter((c) => c !== code);
        if (defaultLanguage === code) setDefaultLanguage(next[0]);
        return next;
      }
      return [...prev, code];
    });
  };

  const addServiceRow = () => {
    if (!newServiceName.trim()) return;
    setServices((prev) => [
      ...prev,
      { name: newServiceName.trim(), description: '', categoryTag: 'Service' },
    ]);
    setNewServiceName('');
  };

  const normalizedReviewUrl = normalizeGoogleReviewUrl(business.googleReviewUrl, business.googlePlaceId);
  const directPopupReady = isDirectReviewPopupUrl(normalizedReviewUrl);

  const handlePlaceIdChange = (val) => {
    setBusiness((prev) => {
      const trimmed = val.trim();
      const shouldAutoFill =
        isValidPlaceId(trimmed) &&
        (!prev.googleReviewUrl.trim() ||
          prev.googleReviewUrl.includes('writereview?placeid=') ||
          !isDirectReviewPopupUrl(prev.googleReviewUrl));
      return {
        ...prev,
        googlePlaceId: val,
        googleReviewUrl: shouldAutoFill
          ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(trimmed)}`
          : prev.googleReviewUrl,
      };
    });
  };

  const handleNext = () => {
    setError('');
    if (step === 1) {
      if (!business.name.trim() || !business.address.trim() || !business.country.trim()) {
        setError('Please complete Business Name, Address, and Country.');
        return;
      }
      if (!normalizedReviewUrl.trim()) {
        setError('Your Google Business Profile Review URL or Place ID is mandatory to continue.');
        return;
      }
    }
    setStep((s) => Math.min(3, s + 1));
  };

  const handleComplete = async () => {
    setError('');
    setSubmitting(true);
    try {
      const created = await api.completeOnboarding({
        ...business,
        googleReviewUrl: normalizedReviewUrl,
        defaultLanguageCode: defaultLanguage,
        supportedLanguageCodes: supportedLanguages,
        initialServices: services.filter((s) => s.name.trim()),
      });
      await api.createQrCode({
        businessId: created.id,
        label: 'Main Counter Stand',
        locationHint: 'Front reception or billing counter',
        defaultLanguageCode: defaultLanguage,
      });
      await refreshBusinesses();
      selectBusiness(created.id);
      toast.success('Business & first QR code ready!');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not save onboarding details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-2xl bg-white border border-border rounded-[28px] shadow-card p-6 sm:p-10">
        <div className="flex items-center justify-between mb-6">
          <BrandLogo size={34} showText />
          <span className="rounded-full bg-[#FEF8E3] border border-[#F3DF98] px-3 py-1 text-xs font-semibold text-[#8A6500]">
            Step {step} of 3
          </span>
        </div>

        {/* Step Indicator */}
        <div className="grid grid-cols-3 gap-2 mb-7">
          {[
            { num: 1, label: 'Business Info', icon: Store },
            { num: 2, label: 'Languages', icon: Globe2 },
            { num: 3, label: 'Initial Services', icon: Sparkles },
          ].map((s) => {
            const Icon = s.icon;
            const active = step === s.num;
            const done = step > s.num;
            return (
              <div
                key={s.num}
                className={`rounded-2xl px-3 py-2.5 flex items-center gap-2 border text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-ink text-white border-ink'
                    : done
                    ? 'bg-[#E9F7EE] text-[#1D6B36] border-[#C5E8D1]'
                    : 'bg-inset text-ink-muted border-border'
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
                <span className="truncate">{s.label}</span>
              </div>
            );
          })}
        </div>

        {error && (
          <div className="mb-5 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-sm text-[#B91C1C]">
            {error}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <h1 className="text-xl font-bold text-ink">Tell us about your business</h1>
              <p className="text-sm text-ink-muted mt-0.5">Customers will see this when they scan your QR code.</p>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Business Name *</label>
                <input
                  value={business.name}
                  onChange={(e) => setBusiness({ ...business, name: e.target.value })}
                  placeholder="Sunrise Bakery"
                  className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Category *</label>
                <select
                  value={business.category}
                  onChange={(e) => setBusiness({ ...business, category: e.target.value })}
                  className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Street Address *</label>
              <input
                value={business.address}
                onChange={(e) => setBusiness({ ...business, address: e.target.value })}
                placeholder="123 Main Street, Suite 4"
                className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">City</label>
                <input
                  value={business.city}
                  onChange={(e) => setBusiness({ ...business, city: e.target.value })}
                  placeholder="Ahmedabad"
                  className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Country *</label>
                <input
                  value={business.country}
                  onChange={(e) => setBusiness({ ...business, country: e.target.value })}
                  placeholder="India"
                  className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
                />
              </div>
            </div>
            <div>
              <label className="flex items-center justify-between text-xs font-semibold text-ink-secondary mb-1.5">
                <span>Google Business Profile Review URL *</span>
                <span className="rounded-full bg-ink text-white px-2 py-0.5 text-[9px] font-bold uppercase">
                  Mandatory
                </span>
              </label>
              <input
                value={business.googleReviewUrl}
                onChange={(e) => setBusiness({ ...business, googleReviewUrl: e.target.value })}
                placeholder="https://g.page/r/YOUR-LINK/review"
                className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
                required
              />
              {business.googleReviewUrl.trim() ? (
                <p
                  className={`text-[11px] mt-1.5 inline-flex items-center gap-1 font-medium ${
                    directPopupReady ? 'text-[#1D6B36]' : 'text-[#8A6500]'
                  }`}
                >
                  {directPopupReady ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Direct Write-a-Review popup link ready!
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-3.5 w-3.5" /> Use a g.page/r/.../review link or add your Place ID below for the direct popup.
                    </>
                  )}
                </p>
              ) : (
                <p className="text-[11px] text-ink-muted mt-1">
                  Required so customers open your direct Google Write-a-Review popup after copying.
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                Google Place ID (Optional — auto-builds the direct popup link)
              </label>
              <input
                value={business.googlePlaceId}
                onChange={(e) => handlePlaceIdChange(e.target.value)}
                placeholder="ChIJ..."
                className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <h1 className="text-xl font-bold text-ink">Choose customer languages</h1>
              <p className="text-sm text-ink-muted mt-0.5">Enable the languages customers can select when writing feedback.</p>
            </div>
            <div className="space-y-3">
              {LANG_OPTIONS.map((lang) => {
                const enabled = supportedLanguages.includes(lang.code);
                const isDefault = defaultLanguage === lang.code;
                return (
                  <div
                    key={lang.code}
                    className={`rounded-2xl border p-4 flex items-center justify-between transition-colors ${
                      enabled ? 'bg-white border-ink/20' : 'bg-inset/50 border-border opacity-75'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleLanguage(lang.code)}
                      className="flex items-center gap-3.5 text-left flex-1"
                    >
                      <span className={`h-10 w-10 rounded-2xl flex items-center justify-center text-sm font-bold ${
                        enabled ? 'bg-[#EDF3FE] text-google-blue' : 'bg-inset text-ink-muted'
                      }`}>
                        {lang.badge}
                      </span>
                      <div>
                        <div className="text-sm font-bold text-ink">{lang.nativeName}</div>
                        <div className="text-xs text-ink-muted">{lang.name}</div>
                      </div>
                    </button>
                    <div className="flex items-center gap-2">
                      {enabled && (
                        <button
                          type="button"
                          onClick={() => setDefaultLanguage(lang.code)}
                          className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                            isDefault
                              ? 'bg-ink text-white'
                              : 'bg-inset text-ink-secondary hover:bg-border/70'
                          }`}
                        >
                          {isDefault ? 'Default' : 'Set default'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleLanguage(lang.code)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          enabled ? 'bg-[#E9F7EE] text-[#1D6B36]' : 'bg-inset text-ink-muted'
                        }`}
                      >
                        {enabled ? 'Enabled' : 'Enable'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div>
              <h1 className="text-xl font-bold text-ink">Add initial services</h1>
              <p className="text-sm text-ink-muted mt-0.5">Customers choose a service so AI drafts stay accurately grounded.</p>
            </div>
            <div className="flex gap-2">
              <input
                value={newServiceName}
                onChange={(e) => setNewServiceName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addServiceRow())}
                placeholder="e.g. Espresso Bar, Dental Cleaning, Takeaway..."
                className="flex-1 rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
              />
              <button
                type="button"
                onClick={addServiceRow}
                className="inline-flex items-center gap-1.5 rounded-full bg-ink text-white px-4 py-2.5 text-sm font-semibold hover:bg-ink/90"
              >
                <Plus className="h-4 w-4" /> Add
              </button>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {services.map((s, idx) => (
                <div key={idx} className="flex items-center justify-between rounded-2xl bg-inset px-4 py-3">
                  <div>
                    <div className="text-sm font-semibold text-ink">{s.name}</div>
                    {s.description && <div className="text-xs text-ink-muted">{s.description}</div>}
                  </div>
                  <button
                    type="button"
                    onClick={() => setServices((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-ink-muted hover:text-google-red p-1"
                    aria-label="Remove service"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-8 pt-5 border-t border-border flex items-center justify-between">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            disabled={step === 1}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold text-ink-secondary hover:bg-inset disabled:opacity-30"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 rounded-full bg-ink text-white px-6 py-2.5 text-sm font-semibold hover:bg-ink/90 shadow-pill"
            >
              Continue <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleComplete}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-full bg-ink text-white px-6 py-2.5 text-sm font-semibold hover:bg-ink/90 disabled:opacity-60 shadow-pill"
            >
              {submitting ? 'Setting up...' : 'Finish & Generate QR Code'}
              <Check className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
