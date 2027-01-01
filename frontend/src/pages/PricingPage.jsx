import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Check,
  Sparkles,
  Zap,
  QrCode,
  TrendingUp,
  Crown,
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
    id: 'quick-trial',
    name: 'Quick Trial',
    originalPrice: null,
    price: '₹7',
    period: '/7 days',
    dailyText: 'Just ₹1/day',
    dailyHighlight: false,
    savings: null,
    badge: null,
    featured: false,
    icon: Zap,
    iconBg: 'bg-[#FEF8E3]',
    iconColor: 'text-[#B48300]',
    cta: 'Get Started for ₹7',
    tagline: '7-day trial. Affordable plans. No long-term commitment required for the trial.',
    summary: {
      locations: '1',
      qrCodes: '1 dynamic QR',
      scans: 'Up to 50 tracked',
      analytics: 'Basic dashboard',
      aiReplies: '—',
    },
    features: [
      '1 business location',
      '1 dynamic QR code',
      'Google review collection link',
      'Downloadable QR code',
      'Basic dashboard',
      'Up to 50 tracked scans',
    ],
  },
  {
    id: 'starter',
    name: 'Starter',
    originalPrice: null,
    price: '₹299',
    period: '/month',
    dailyText: 'Approx. ₹10/day',
    dailyHighlight: false,
    savings: null,
    badge: null,
    featured: false,
    icon: QrCode,
    iconBg: 'bg-[#E9F7EE]',
    iconColor: 'text-google-green',
    cta: 'Choose Starter',
    tagline: 'Everything a single local business needs for daily Google review collection.',
    summary: {
      locations: '1',
      qrCodes: '1 dynamic QR',
      scans: 'Unlimited',
      analytics: 'Basic scan & click',
      aiReplies: '—',
    },
    features: [
      '1 business location',
      '1 dynamic review QR code',
      'Unlimited QR scans',
      'Printable QR sticker',
      'English, Hindi & Gujarati support',
      'Basic scan and click analytics',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    originalPrice: '₹1,794',
    price: '₹999',
    period: '/6 months',
    dailyText: 'Approx. ₹5.50/day',
    dailyHighlight: false,
    savings: 'Save ₹795 (44%)',
    badge: null,
    featured: false,
    icon: TrendingUp,
    iconBg: 'bg-[#EDF3FE]',
    iconColor: 'text-google-blue',
    cta: 'Choose Growth',
    tagline: 'Custom branding, multiple QR codes, and AI review reply drafts for growing businesses.',
    summary: {
      locations: '1',
      qrCodes: 'Up to 3 dynamic',
      scans: 'Unlimited',
      analytics: 'Advanced scan',
      aiReplies: '30 drafts/month',
    },
    features: [
      'Everything in Starter',
      'Up to 3 dynamic QR codes',
      'Custom business review page',
      'Custom logo and brand colors',
      'Advanced scan analytics',
      '30 AI review reply drafts/month',
    ],
  },
  {
    id: 'business-pro',
    name: 'Business Pro',
    originalPrice: '₹3,588',
    price: '₹1,499',
    period: '/year',
    dailyText: 'Just ₹4.11/day',
    dailyHighlight: true,
    savings: 'Save ₹2,089 (58%)',
    badge: 'Best value',
    featured: true,
    icon: Crown,
    iconBg: 'bg-[#F3EFFE]',
    iconColor: 'text-[#6D28D9]',
    cta: 'Choose Business Pro',
    tagline: 'Maximum value with up to 5 QR codes, CSV exports, and unlimited AI reply drafts.',
    summary: {
      locations: '1',
      qrCodes: 'Up to 5 dynamic',
      scans: 'Unlimited',
      analytics: 'Advanced dashboard + CSV',
      aiReplies: 'Unlimited*',
    },
    features: [
      'Everything in Growth',
      'Up to 5 dynamic QR codes',
      'Multiple QR sticker templates',
      'Advanced analytics dashboard',
      'CSV report export',
      'Unlimited AI review reply drafts*',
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
  const [submittedPlan, setSubmittedPlan] = useState('');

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
    toast.success(
      selectedPlan.id === 'quick-trial'
        ? 'Quick Trial (₹7 / 7 days) requested! Our team will activate your workspace shortly.'
        : `Request received for ${selectedPlan.name} (${selectedPlan.price}${selectedPlan.period})! Our team will reach out shortly.`
    );
    setSelectedPlan(null);
    setNotes('');
  };

  const quickTrialPlan = PLANS[0];

  return (
    <div className="space-y-8">
      {/* Exclusive Launch Offer Hero Banner */}
      <div className="rounded-[28px] border border-[#DDD6FE] bg-gradient-to-br from-[#F6F3FF] via-white to-[#FEF8E3]/60 px-6 py-8 sm:px-10 sm:py-10 text-center shadow-card">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F3EFFE] border border-[#DDD6FE] px-3.5 py-1 text-[11px] font-bold tracking-wider uppercase text-[#6D28D9] mb-4">
          <Sparkles className="h-3.5 w-3.5" />
          EXCLUSIVE LAUNCH OFFER
        </div>

        <h1 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">
          More Reviews. More Trust. More Customers.
        </h1>

        <div className="text-3xl sm:text-5xl font-extrabold tracking-tight text-ink mt-2">
          Start for Just <span className="text-[#6D28D9]">₹1/Day</span>
        </div>

        <p className="text-sm sm:text-base text-ink-muted mt-2.5">
          Grow your business reputation with Quick Review.
        </p>

        <div className="max-w-xl mx-auto border-t border-border/80 mt-6 pt-6 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={() => handlePlanClick(quickTrialPlan)}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-ink text-white px-7 py-3.5 text-sm font-semibold hover:bg-ink/90 shadow-pill transition-all"
          >
            Get Started for ₹7
            <ArrowRight className="h-4 w-4" />
          </button>
          <p className="text-xs text-ink-muted">
            7-day trial. Affordable plans. No long-term commitment required for the trial.
          </p>
        </div>
      </div>

      {/* Pricing Cards Grid */}
      <div className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-4 gap-5 items-stretch">
          {PLANS.map((plan) => {
            const Icon = plan.icon;
            const isCurrent = isAuthenticated && submittedPlan === plan.id;
            return (
              <div
                key={plan.id}
                className={`rounded-[26px] border p-6 flex flex-col justify-between transition-all bg-white relative ${
                  plan.featured
                    ? 'border-[#7C3AED] ring-1 ring-[#7C3AED]/70 shadow-xl'
                    : 'border-border shadow-card hover:border-ink/25'
                }`}
              >
                <div>
                  {/* Card Header Row */}
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`h-10 w-10 rounded-2xl ${plan.iconBg} flex items-center justify-center shrink-0`}>
                        <Icon className={`h-5 w-5 ${plan.iconColor}`} />
                      </div>
                      <h2 className="text-lg font-bold text-ink truncate">{plan.name}</h2>
                    </div>
                    {plan.badge && (
                      <span className="rounded-full bg-[#E9F7EE] border border-[#B8E3C6] px-2.5 py-1 text-[10px] font-bold text-[#1D6B36] whitespace-nowrap shrink-0">
                        {plan.badge}
                      </span>
                    )}
                  </div>

                  {/* Pricing Block */}
                  <div className="pb-5 border-b border-border min-h-[126px] flex flex-col justify-end">
                    {plan.originalPrice && (
                      <div className="text-sm font-medium text-ink-muted line-through tabular-nums mb-0.5">
                        {plan.originalPrice}
                      </div>
                    )}
                    <div className="flex items-baseline gap-1 flex-wrap">
                      <span className="text-3xl sm:text-4xl font-bold tracking-tight text-ink tabular-nums">
                        {plan.price}
                      </span>
                      <span className="text-sm font-medium text-ink-muted">{plan.period}</span>
                    </div>
                    <div
                      className={`text-xs font-semibold mt-1.5 ${
                        plan.dailyHighlight ? 'text-[#6D28D9]' : 'text-ink-muted'
                      }`}
                    >
                      {plan.dailyText}
                    </div>
                    {plan.savings && (
                      <div className="mt-2">
                        <span className="inline-flex items-center rounded-full bg-[#E9F7EE] border border-[#C5E8D1] px-2.5 py-0.5 text-[11px] font-bold text-[#1D6B36]">
                          {plan.savings}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Features */}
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
                  className={`mt-7 w-full inline-flex items-center justify-center gap-2 rounded-full py-3.5 text-sm font-semibold transition-all whitespace-nowrap ${
                    isCurrent
                      ? 'bg-[#E9F7EE] text-[#1D6B36] border border-[#C5E8D1]'
                      : plan.featured
                      ? 'bg-[#6D28D9] text-white hover:bg-[#5B21B6] shadow-pill'
                      : plan.id === 'quick-trial'
                      ? 'bg-ink text-white hover:bg-ink/90 shadow-pill'
                      : 'bg-inset border border-border text-ink hover:bg-border/70'
                  }`}
                >
                  {isCurrent ? 'Selected Plan' : plan.cta}
                  {!isCurrent && <ArrowRight className="h-4 w-4 shrink-0" />}
                </button>
              </div>
            );
          })}
        </div>

        <p className="text-[11px] text-ink-muted text-right pr-1">
          *Fair usage policy applies to unlimited AI review reply drafts.
        </p>
      </div>

      {/* Side-by-Side Plan Comparison Table */}
      <Card className="p-6 overflow-x-auto">
        <h3 className="text-base font-bold text-ink mb-4">Quick Plan Comparison</h3>
        <table className="w-full text-sm min-w-[680px]">
          <thead>
            <tr className="text-left text-[11px] font-bold uppercase tracking-wide text-ink-muted border-b border-border">
              <th className="pb-3 pr-4">Plan</th>
              <th className="pb-3 px-3">Price</th>
              <th className="pb-3 px-3">Daily Cost</th>
              <th className="pb-3 px-3">QR Codes</th>
              <th className="pb-3 px-3">Scans</th>
              <th className="pb-3 px-3">Analytics</th>
              <th className="pb-3 pl-3 text-right">AI Reply Drafts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {PLANS.map((plan) => (
              <tr key={plan.id} className={plan.featured ? 'bg-[#F6F3FF]/70' : 'hover:bg-inset/50'}>
                <td className="py-3.5 pr-4 font-bold text-ink whitespace-nowrap">
                  <div className="inline-flex items-center gap-2">
                    <span>{plan.name}</span>
                    {plan.badge && (
                      <span className="rounded-full bg-[#E9F7EE] border border-[#B8E3C6] px-2 py-0.5 text-[10px] font-bold text-[#1D6B36]">
                        {plan.badge}
                      </span>
                    )}
                  </div>
                </td>
                <td className="py-3.5 px-3 font-semibold text-ink whitespace-nowrap tabular-nums">
                  {plan.originalPrice && (
                    <span className="text-xs text-ink-muted line-through mr-1.5">{plan.originalPrice}</span>
                  )}
                  {plan.price}
                  <span className="text-xs font-normal text-ink-muted">{plan.period}</span>
                </td>
                <td className="py-3.5 px-3 text-ink-secondary whitespace-nowrap">{plan.dailyText}</td>
                <td className="py-3.5 px-3 text-ink-secondary whitespace-nowrap">{plan.summary.qrCodes}</td>
                <td className="py-3.5 px-3 text-ink-secondary whitespace-nowrap">{plan.summary.scans}</td>
                <td className="py-3.5 px-3 text-ink-secondary whitespace-nowrap">{plan.summary.analytics}</td>
                <td className="py-3.5 pl-3 text-right font-semibold text-ink whitespace-nowrap">
                  {plan.summary.aiReplies}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <div className="flex items-center justify-center gap-2 text-xs text-ink-muted text-center">
        <ShieldCheck className="h-4 w-4 text-google-green shrink-0" />
        <span>
          All plans follow 100% transparent Google Business Profile review policies — zero fake reviews or rating gating.
        </span>
      </div>

      {/* Activation Modal for Signed-In Users */}
      <Modal
        open={Boolean(selectedPlan)}
        onClose={() => setSelectedPlan(null)}
        title={`Activate ${selectedPlan?.name}`}
        subtitle={`${selectedPlan?.price || ''}${selectedPlan?.period || ''}${
          selectedPlan?.savings ? ` · ${selectedPlan.savings}` : ''
        } · ${activeBusiness?.name || ''}`}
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
              placeholder="Tell us how many QR codes or branches you need..."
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
              {selectedPlan?.id === 'quick-trial' ? 'Get Started for ₹7' : 'Confirm Plan Request'}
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
