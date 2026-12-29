import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Check,
  Sparkles,
  MessageCircle,
  Store,
  MapPin,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { BrandLogo } from '../components/BrandLogo';
import { Card, GoogleBadge, Modal } from '../components/UiPrimitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const PLANS = [
  {
    id: 'review-system',
    name: 'Review System',
    price: 'Free – ₹999',
    altPrice: 'per month',
    tagline: 'WhatsApp request to every customer, plus alerts for bad reviews.',
    badge: 'Starter',
    icon: MessageCircle,
    iconBg: 'bg-[#E9F7EE]',
    iconColor: 'text-google-green',
    cta: 'Choose Review System',
    features: [
      'Dynamic QR codes & instant customer review link',
      'Printable QR standee generator (A5 / table-tent ready)',
      'Instant alerts when a low-rating review arrives',
      'Multilingual support (English, हिन्दी, ગુજરાતી)',
      'Basic scan & destination-click analytics',
    ],
  },
  {
    id: 'gbp-management',
    name: 'Google Profile Management',
    price: '₹5,000–8,000',
    altPrice: 'per month',
    tagline: 'Posts, photos, services, and AI-drafted replies the owner approves.',
    badge: 'Most Popular',
    popular: true,
    icon: Store,
    iconBg: 'bg-[#FEF8E3]',
    iconColor: 'text-[#B48300]',
    cta: 'Choose Profile Management',
    features: [
      'Everything in Review System',
      'Weekly Google Business Profile posts & photo updates',
      'Full services & business category optimization',
      'AI-drafted review replies with owner approval workflow',
      'Priority review inbox & tone customization',
    ],
  },
  {
    id: 'local-seo',
    name: 'Local SEO',
    price: '₹15,000–20,000',
    altPrice: 'per month',
    tagline: 'Maps ranking, location pages, and a monthly performance report.',
    badge: 'Growth',
    icon: MapPin,
    iconBg: 'bg-[#EDF3FE]',
    iconColor: 'text-google-blue',
    cta: 'Book Local SEO',
    features: [
      'Everything in Google Profile Management',
      'Google Maps local pack ranking optimization',
      'SEO-optimized location & service landing pages',
      'Local citations, NAP consistency & competitor tracking',
      'Comprehensive monthly ranking & growth report',
    ],
  },
];

function PricingContent({ isAuthenticated }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { user, activeBusiness } = useAuth();

  const [selectedPlan, setSelectedPlan] = useState(null);
  const [contactPhone, setContactPhone] = useState(activeBusiness?.phone || '');
  const [notes, setNotes] = useState('');
  const [submittedPlan, setSubmittedPlan] = useState('review-system');

  const handlePlanClick = (plan) => {
    if (!isAuthenticated) {
      navigate(`/signup?plan=${plan.id}`);
      return;
    }
    setSelectedPlan(plan);
  };

  const handleConfirmInquiry = (e) => {
    e.preventDefault();
    if (!selectedPlan) return;
    setSubmittedPlan(selectedPlan.id);
    toast.success(`Request received for ${selectedPlan.name}! Our team will reach out shortly.`);
    setSelectedPlan(null);
    setNotes('');
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF8E3] border border-[#F3DF98] px-3 py-1 text-xs font-semibold text-[#8A6500] mb-3">
          <Sparkles className="h-3.5 w-3.5" />
          Transparent Plans & Services
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-ink">
          Simple pricing for local business growth
        </h1>
        <p className="text-sm sm:text-base text-ink-muted mt-2.5 leading-relaxed">
          Start free with our QR Review System, or upgrade to full Google Business Profile management and Local SEO.
        </p>
      </div>

      {/* Pricing Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        {PLANS.map((plan) => {
          const Icon = plan.icon;
          const isCurrent = isAuthenticated && submittedPlan === plan.id;
          return (
            <div
              key={plan.id}
              className={`rounded-[26px] border p-6 flex flex-col justify-between transition-all bg-white ${
                plan.popular
                  ? 'border-ink ring-1 ring-ink shadow-xl relative'
                  : 'border-border shadow-card hover:border-ink/25'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-ink text-white px-3.5 py-1 text-[11px] font-bold shadow-sm whitespace-nowrap">
                  ★ {plan.badge}
                </div>
              )}

              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className={`h-11 w-11 rounded-2xl ${plan.iconBg} flex items-center justify-center`}>
                    <Icon className={`h-5 w-5 ${plan.iconColor}`} />
                  </div>
                  {!plan.popular && (
                    <span className="rounded-full bg-inset border border-border px-2.5 py-1 text-[10px] font-bold text-ink-secondary">
                      {plan.badge}
                    </span>
                  )}
                </div>

                <h2 className="text-xl font-bold text-ink">{plan.name}</h2>
                <p className="text-xs text-ink-muted mt-1.5 leading-relaxed min-h-[36px]">{plan.tagline}</p>

                <div className="mt-5 pb-5 border-b border-border">
                  <div className="text-3xl font-bold tracking-tight text-ink tabular-nums">{plan.price}</div>
                  <div className="text-xs font-medium text-ink-muted mt-0.5">{plan.altPrice}</div>
                </div>

                <ul className="mt-5 space-y-3">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5 text-sm text-ink-secondary">
                      <span className="mt-0.5 h-4 w-4 rounded-full bg-[#E9F7EE] flex items-center justify-center shrink-0">
                        <Check className="h-3 w-3 text-google-green" strokeWidth={2.8} />
                      </span>
                      <span className="leading-snug">{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => handlePlanClick(plan)}
                className={`mt-7 w-full inline-flex items-center justify-center gap-2 rounded-full py-3.5 text-sm font-semibold transition-all ${
                  isCurrent
                    ? 'bg-[#E9F7EE] text-[#1D6B36] border border-[#C5E8D1]'
                    : plan.popular
                    ? 'bg-ink text-white hover:bg-ink/90 shadow-pill'
                    : 'bg-inset border border-border text-ink hover:bg-border/70'
                }`}
              >
                {isCurrent ? 'Selected Plan' : plan.cta}
                {!isCurrent && <ArrowRight className="h-4 w-4" />}
              </button>
            </div>
          );
        })}
      </div>

      {/* Comparison Table */}
      <Card className="p-6 overflow-x-auto">
        <h3 className="text-base font-bold text-ink mb-4">Quick Service Summary</h3>
        <table className="w-full text-sm min-w-[540px]">
          <thead>
            <tr className="text-left text-[11px] font-bold uppercase tracking-wide text-ink-muted border-b border-border">
              <th className="pb-3 pr-4">Service</th>
              <th className="pb-3 pr-4">What the client gets</th>
              <th className="pb-3 text-right">Suggested price</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            <tr>
              <td className="py-3.5 pr-4 font-bold text-ink">Review system</td>
              <td className="py-3.5 pr-4 text-ink-secondary">
                WhatsApp request to every customer, plus alerts for bad reviews
              </td>
              <td className="py-3.5 text-right font-bold text-ink whitespace-nowrap">Free – ₹999/month</td>
            </tr>
            <tr>
              <td className="py-3.5 pr-4 font-bold text-ink">Google profile management</td>
              <td className="py-3.5 pr-4 text-ink-secondary">
                Posts, photos, services, and AI-drafted replies the owner approves
              </td>
              <td className="py-3.5 text-right font-bold text-ink whitespace-nowrap">₹5,000–8,000/month</td>
            </tr>
            <tr>
              <td className="py-3.5 pr-4 font-bold text-ink">Local SEO</td>
              <td className="py-3.5 pr-4 text-ink-secondary">
                Maps ranking, location pages, monthly report
              </td>
              <td className="py-3.5 text-right font-bold text-ink whitespace-nowrap">₹15,000–20,000/month</td>
            </tr>
          </tbody>
        </table>
      </Card>

      <div className="flex items-center justify-center gap-2 text-xs text-ink-muted">
        <ShieldCheck className="h-4 w-4 text-google-green" />
        <span>All plans follow 100% transparent Google Business Profile review policies — zero fake reviews or rating gating.</span>
      </div>

      {/* Upgrade / Consultation Modal for Signed-In Users */}
      <Modal
        open={Boolean(selectedPlan)}
        onClose={() => setSelectedPlan(null)}
        title={`Activate ${selectedPlan?.name}`}
        subtitle={`${selectedPlan?.price} ${selectedPlan?.altPrice || ''} · ${activeBusiness?.name || ''}`}
      >
        <form onSubmit={handleConfirmInquiry} className="space-y-4">
          <div className="rounded-2xl bg-inset p-3.5 text-xs text-ink-secondary leading-relaxed">
            {selectedPlan?.tagline}
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Business Email</label>
            <input
              value={user?.email || ''}
              disabled
              className="w-full rounded-2xl border border-border bg-inset px-4 py-2.5 text-sm text-ink-muted"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1.5">WhatsApp / Phone Number</label>
            <input
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Notes (optional)</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tell us how many branches or locations you manage..."
              className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink resize-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSelectedPlan(null)}
              className="rounded-full px-4 py-2 text-sm font-semibold text-ink-secondary hover:bg-inset"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-ink text-white px-5 py-2 text-sm font-semibold hover:bg-ink/90 shadow-pill"
            >
              Confirm Plan Request
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function PricingPage() {
  const { isAuthenticated, activeBusiness } = useAuth();

  if (isAuthenticated && activeBusiness?.onboardingCompleted) {
    return (
      <AppShell>
        <PricingContent isAuthenticated />
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen bg-canvas">
      <header className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-4 flex items-center justify-between gap-4">
        <Link to="/login" className="hover:opacity-90">
          <BrandLogo size={34} showText />
        </Link>
        <div className="flex items-center gap-2.5">
          <GoogleBadge text="Google Reviews" />
          <Link
            to="/login"
            className="inline-flex items-center gap-1 rounded-full bg-white border border-border px-4 py-2 text-xs font-semibold text-ink hover:bg-inset transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Sign In
          </Link>
          <Link
            to="/signup"
            className="hidden sm:inline-flex items-center gap-1 rounded-full bg-ink text-white px-4 py-2 text-xs font-semibold hover:bg-ink/90 shadow-pill"
          >
            Get Started
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 pb-14">
        <PricingContent isAuthenticated={false} />
      </main>
    </div>
  );
}
