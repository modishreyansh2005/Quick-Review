import React, { useEffect, useState } from 'react';
import { Store, Save, ExternalLink, MapPin, Globe, Phone, CheckCircle2, AlertTriangle } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { Card, GoogleBadge, LoadingSpinner } from '../components/UiPrimitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import {
  isDirectReviewPopupUrl,
  isValidPlaceId,
  normalizeGoogleReviewUrl,
} from '../lib/googleReviewLink';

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

export function BusinessProfilePage() {
  const { activeBusiness, refreshBusinesses } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (activeBusiness) {
      setForm({
        name: activeBusiness.name || '',
        category: activeBusiness.category || CATEGORIES[0],
        description: activeBusiness.description || '',
        address: activeBusiness.address || '',
        city: activeBusiness.city || '',
        country: activeBusiness.country || '',
        phone: activeBusiness.phone || '',
        website: activeBusiness.website || '',
        googleReviewUrl: activeBusiness.googleReviewUrl || '',
        googlePlaceId: activeBusiness.googlePlaceId || '',
        defaultLanguageCode: activeBusiness.defaultLanguageCode || 'en',
        supportedLanguageCodes: activeBusiness.supportedLanguageCodes || ['en', 'hi', 'gu'],
      });
    }
  }, [activeBusiness]);

  if (!form) {
    return (
      <AppShell title="Business Profile">
        <LoadingSpinner />
      </AppShell>
    );
  }

  const update = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handlePlaceIdChange = (val) => {
    setForm((p) => {
      const trimmed = val.trim();
      const shouldAutoFill =
        isValidPlaceId(trimmed) &&
        (!p.googleReviewUrl.trim() ||
          p.googleReviewUrl.includes('writereview?placeid=') ||
          !isDirectReviewPopupUrl(p.googleReviewUrl));
      return {
        ...p,
        googlePlaceId: val,
        googleReviewUrl: shouldAutoFill
          ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(trimmed)}`
          : p.googleReviewUrl,
      };
    });
  };

  const normalizedReviewUrl = normalizeGoogleReviewUrl(form.googleReviewUrl, form.googlePlaceId);
  const directPopupReady = isDirectReviewPopupUrl(normalizedReviewUrl);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.address.trim() || !form.country.trim()) {
      setError('Business name, address, and country are required.');
      return;
    }
    if (!normalizedReviewUrl.trim()) {
      setError('Google Business Profile Review URL or valid Place ID is mandatory.');
      return;
    }
    setSaving(true);
    try {
      await api.updateBusiness(activeBusiness.id, {
        ...form,
        googleReviewUrl: normalizedReviewUrl,
      });
      await refreshBusinesses();
      toast.success('Business profile saved successfully.');
    } catch (err) {
      setError(err.message || 'Could not update business profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Business Profile"
      subtitle="Manage the public identity and Google Business Profile link shown after customers scan your QR code."
    >
      <form onSubmit={handleSave} className="grid xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 space-y-5">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-2xl bg-[#EDF3FE] flex items-center justify-center">
                  <Store className="h-5 w-5 text-google-blue" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-ink">Business Details</h2>
                  <p className="text-xs text-ink-muted">Visible at the top of your customer feedback page</p>
                </div>
              </div>
              {activeBusiness?.isDemo && (
                <span className="rounded-full bg-[#FEF8E3] border border-[#F3DF98] px-2.5 py-1 text-[11px] font-semibold text-[#8A6500]">
                  Demo Workspace
                </span>
              )}
            </div>

            {error && (
              <div className="mb-4 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-sm text-[#B91C1C]">
                {error}
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Business Name *</label>
                <input
                  value={form.name}
                  onChange={(e) => update('name', e.target.value)}
                  className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => update('category', e.target.value)}
                  className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Short Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => update('description', e.target.value)}
                  placeholder="Describe your business briefly for visitors..."
                  className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink resize-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Address *</label>
                <input
                  value={form.address}
                  onChange={(e) => update('address', e.target.value)}
                  className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">City</label>
                <input
                  value={form.city}
                  onChange={(e) => update('city', e.target.value)}
                  className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Country *</label>
                <input
                  value={form.country}
                  onChange={(e) => update('country', e.target.value)}
                  className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Phone</label>
                <input
                  value={form.phone}
                  onChange={(e) => update('phone', e.target.value)}
                  placeholder="+91 79 4001 2288"
                  className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Website</label>
                <input
                  value={form.website}
                  onChange={(e) => update('website', e.target.value)}
                  placeholder="https://example.com"
                  className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
                />
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-ink">Google Business Profile Review Link</h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  Where customers are directed when they click “Open Google Reviews”.
                </p>
              </div>
              <GoogleBadge text="Verified Flow" />
            </div>

            <div className="space-y-4">
              <div>
                <label className="flex items-center justify-between text-xs font-semibold text-ink-secondary mb-1.5">
                  <span>Google Business Profile Review URL *</span>
                  <span className="rounded-full bg-ink text-white px-2 py-0.5 text-[9px] font-bold uppercase">
                    Mandatory
                  </span>
                </label>
                <div className="flex gap-2">
                  <input
                    value={form.googleReviewUrl}
                    onChange={(e) => update('googleReviewUrl', e.target.value)}
                    placeholder="https://search.google.com/local/writereview?placeid=..."
                    className="flex-1 rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
                    required
                  />
                  {normalizedReviewUrl && (
                    <a
                      href={normalizedReviewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-inset border border-border px-4 py-2 text-xs font-semibold text-ink hover:bg-border/60 shrink-0"
                    >
                      Test Popup <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
                {form.googleReviewUrl.trim() && (
                  <div
                    className={`mt-2 inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-medium ${
                      directPopupReady
                        ? 'bg-[#E9F7EE] text-[#1D6B36] border border-[#C5E8D1]'
                        : 'bg-[#FEF8E3] text-[#8A6500] border border-[#F3DF98]'
                    }`}
                  >
                    {directPopupReady ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        <span>Direct Google Write-a-Review popup link ready!</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          Use a <strong>g.page/r/.../review</strong> link or enter your <strong>Place ID</strong> below so Google opens the Write-a-Review popup directly.
                        </span>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                  Google Place ID (auto-builds the direct review popup link)
                </label>
                <input
                  value={form.googlePlaceId}
                  onChange={(e) => handlePlaceIdChange(e.target.value)}
                  placeholder="ChIJ..."
                  className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-full bg-ink text-white px-6 py-2.5 text-sm font-semibold hover:bg-ink/90 disabled:opacity-60 shadow-pill"
                >
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </Card>
        </div>

        {/* Live Public Header Preview */}
        <div className="xl:col-span-4 space-y-5">
          <Card className="p-5 sticky top-5">
            <div className="text-xs font-bold uppercase tracking-wide text-ink-muted mb-3">
              Customer Card Preview
            </div>
            <div className="rounded-[22px] bg-canvas border border-border p-4">
              <div className="bg-white rounded-2xl border border-border p-4 shadow-sm">
                <GoogleBadge text="Google Reviews" />
                <h3 className="text-lg font-bold text-ink mt-3">{form.name || 'Your Business Name'}</h3>
                <p className="text-xs font-medium text-ink-muted mt-0.5">{form.category}</p>
                {form.description && (
                  <p className="text-xs text-ink-secondary mt-2.5 leading-relaxed">{form.description}</p>
                )}
                <div className="mt-3 pt-3 border-t border-border space-y-1.5 text-xs text-ink-secondary">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-google-red shrink-0" />
                    <span className="truncate">
                      {[form.address, form.city, form.country].filter(Boolean).join(', ')}
                    </span>
                  </div>
                  {form.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 text-google-green shrink-0" />
                      <span>{form.phone}</span>
                    </div>
                  )}
                  {form.website && (
                    <div className="flex items-center gap-2">
                      <Globe className="h-3.5 w-3.5 text-google-blue shrink-0" />
                      <span className="truncate">{form.website}</span>
                    </div>
                  )}
                </div>
                <div className="mt-3 flex items-center gap-1.5 text-[11px] font-semibold text-[#1D6B36]">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Ready for QR scans
                </div>
              </div>
            </div>
          </Card>
        </div>
      </form>
    </AppShell>
  );
}
