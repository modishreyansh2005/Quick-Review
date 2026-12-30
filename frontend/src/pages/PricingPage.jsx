import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Check,
  Sparkles,
  QrCode,
  Store,
  MapPin,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Gift,
  Clock,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { BrandLogo } from '../components/BrandLogo';
import { Card, GoogleBadge, Modal } from '../components/UiPrimitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const BILLING_PERIODS = [
  { id: 'monthly', label: 'Monthly', shortLabel: 'per month', months: 1, badge: null },
  { id: 'quarterly', label: 'Quarterly', shortLabel: 'for 3 months', months: 3, badge: 'Save ~7%' },
  { id: 'half-yearly', label: 'Half-yearly', shortLabel: 'for 6 months', months: 6, badge: 'Save ~12%' },
  { id: 'yearly', label: 'Yearly', shortLabel: 'per year', months: 12, badge: 'Best Value' },
];

const FREE_TRIAL_PLAN = {
  id: 'free-trial',
  name: '7-Day Free Trial',
  price: '₹0',
  altPrice: 'for 7 days',
  tagline: 'Try the full QR Review System risk-free before choosing a paid plan. No credit card required.',
  features: [
    '1 active dynamic QR code & instant review link',
    'Direct Google Write-a-Review popup flow',
    'Multilingual AI drafts (English, हिन्दी, ગુજરાતી)',
    'Printable QR standee preview',
    'Live scan & copy analytics',
    'No credit card or auto-charge',
  ],
};

const PLANS = [
  {
    id: 'review-system',
    name: 'Review System',
    badge: 'Starter',
    tagline: 'Smart QR review collection, printable standees, and instant low-rating alerts.',
    summaryWhat: 'Dynamic QR codes, printable standee generator, multilingual drafts & low-rating alerts',
    icon: QrCode,
    iconBg: 'bg-[#E9F7EE]',
    iconColor: 'text-google-green',
    cta: 'Choose Review System',
    pricing: {
      monthly: { amount: '₹999', perMonth: null, save: null },
      quarterly: { amount: '₹2,799', perMonth: '₹933/mo', save: 'Save ₹198' },
      'half-yearly': { amount: '₹5,299', perMonth: '₹883/mo', save: 'Save ₹695' },
      yearly: { amount: '₹9,999', perMonth: '₹833/mo', save: 'Save ₹1,989' },
    },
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
    name: 'Profile Management',
    badge: 'Most Popular',
    popular: true,
    tagline: 'Posts, photos, services optimization, and AI-drafted replies the owner approves.',
    summaryWhat: 'Everything in Review System + weekly GBP posts, photos, services & AI reply workflow',
    icon: Store,
    iconBg: 'bg-[#FEF8E3]',
    iconColor: 'text-[#B48300]',
    cta: 'Choose Profile Management',
    pricing: {
      monthly: { amount: '₹2,499', perMonth: null, save: null },
      quarterly: { amount: '₹7,199', perMonth: '₹2,400/mo', save: 'Save ₹298' },
      'half-yearly': { amount: '₹13,999', perMonth: '₹2,333/mo', save: 'Save ₹995' },
      yearly: { amount: '₹26,999', perMonth: '₹2,250/mo', save: 'Save ₹2,989' },
    },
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
    badge: 'Growth',
    tagline: 'Google Maps ranking, location pages, citations, and a monthly performance report.',
    summaryWhat: 'Everything in Profile Management + Maps ranking, location pages & monthly SEO report',
    icon: MapPin,
    iconBg: 'bg-[#EDF3FE]',
    iconColor: 'text-google-blue',
    cta: 'Book Local SEO',
    pricing: {
      monthly: { amount: '₹5,999+', perMonth: null, save: null },
      quarterly: { amount: '₹17,499+', perMonth: '₹5,833/mo', save: 'Save ₹498' },
      'half-yearly': { amount: '₹33,999+', perMonth: '₹5,667/mo', save: 'Save ₹1,995' },
      yearly: { amount: '₹65,999+', perMonth: '₹5,500/mo', save: 'Save ₹5,989' },
    },
    features: [
      'Everything in Profile Management',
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

  const [billingPeriod, setBillingPeriod] = useState('monthly');
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [contactPhone, setContactPhone] = useState(activeBusiness?.phone || '');
  const [notes, setNotes] = useState('');
  const [submittedKey, setSubmittedKey] = useState('');

  const activePeriod = BILLING_PERIODS.find((p) => p.id === billingPeriod) || BILLING_PERIODS[0];

  const handleTrialClick = () => {
    if (!isAuthenticated) {
      navigate('/signup?plan=free-trial');
      return;
    }
    setSelectedPlan({
      id: FREE_TRIAL_PLAN.id,
      name: FREE_TRIAL_PLAN.name,
      price: FREE_TRIAL_PLAN.price,
      altPrice: FREE_TRIAL_PLAN.altPrice,
      tagline: FREE_TRIAL_PLAN.tagline,
      periodLabel: '7-Day Free Trial',
    });
  };

  const handlePlanClick = (plan) => {
    const tier = plan.pricing[billingPeriod];
    if (!isAuthenticated) {
      navigate(`/signup?plan=${plan.id}&billing=${billingPeriod}`);
      return;
    }
    setSelectedPlan({
      id: plan.id,
      name: plan.name,
      price: tier.amount,
      altPrice: activePeriod.shortLabel,
      tagline: plan.tagline,
      periodLabel: activePeriod.label,
    });
  };

  const handleConfirmInquiry = (e) => {
    e.preventDefault();
    if (!selectedPlan) return;
    setSubmittedKey(`${selectedPlan.id}:${selectedPlan.periodLabel}`);
    toast.success(
      selectedPlan.id === 'free-trial'
        ? '7-Day Free Trial requested! Our team will activate your workspace shortly.'
        : `Request received for ${selectedPlan.name} (${selectedPlan.periodLabel})! Our team will reach out shortly.`
    );
    setSelectedPlan(null);
    setNotes('');
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF8E3] border border-[#F3DF98] px-3 py-1 text-xs font-semibold text-[#8A6500] mb-3">
          <Sparkles className="h-3.5 w-3.5" />
          Transparent Plans & Pricing
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-ink">
          Simple pricing for local business growth
        </h1>
        <p className="text-sm sm:text-base text-ink-muted mt-2.5 leading-relaxed">
          Start with a <strong>7-day free trial</strong> — no credit card needed. Upgrade anytime to Review System,
          Profile Management, or Local SEO.
        </p>
      </div>

      {/* 7-Day Free Trial Hero Banner */}
      <div className="rounded-[28px] border border-[#C5E8D1] bg-gradient-to-br from-[#F2FBF5] via-white to-[#FEF8E3]/55 p-6 sm:p-7 shadow-card">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E9F7EE] border border-[#B8E3C6] px-3 py-1 text-xs font-bold text-[#1D6B36]">
                <Gift className="h-3.5 w-3.5" />
                7-Day Free Trial
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white border border-border px-2.5 py-1 text-[11px] font-semibold text-ink-secondary">
                <Clock className="h-3 w-3 text-ink-muted" />
                No credit card required
              </span>
            </div>

            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-ink">
                Try Quick Review free for 7 days
              </h2>
              <p className="text-sm text-ink-muted mt-1 leading-relaxed">
                {FREE_TRIAL_PLAN.tagline}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-1">
              {FREE_TRIAL_PLAN.features.map((feat) => (
                <div key={feat} className="flex items-center gap-2 text-xs font-medium text-ink-secondary">
                  <span className="h-4 w-4 rounded-full bg-[#E9F7EE] flex items-center justify-center shrink-0">
                    <Check className="h-3 w-3 text-google-green" strokeWidth={2.8} />
                  </span>
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-3 shrink-0 lg:min-w-[200px]">
            <div className="lg:text-right">
              <div className="text-3xl sm:text-4xl font-bold tracking-tight text-ink tabular-nums">
                ₹0
              </div>
              <div className="text-xs font-medium text-ink-muted">for 7 full days</div>
            </div>

            <button
              type="button"
              onClick={handleTrialClick}
              className={`w-full sm:w-auto lg:w-full inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-all whitespace-nowrap ${
                isAuthenticated && submittedKey === 'free-trial:7-Day Free Trial'
                  ? 'bg-[#E9F7EE] text-[#1D6B36] border border-[#C5E8D1]'
                  : 'bg-[#1D6B36] text-white hover:bg-[#17572C] shadow-pill'
              }`}
            >
              {isAuthenticated && submittedKey === 'free-trial:7-Day Free Trial'
                ? 'Trial Requested'
                : 'Start 7-Day Free Trial'}
              {!(isAuthenticated && submittedKey === 'free-trial:7-Day Free Trial') && (
                <ArrowRight className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Billing Period Switcher */}
      <div className="flex flex-col items-center gap-2">
        <div
          className="inline-flex flex-wrap items-center justify-center gap-1 rounded-full bg-white border border-border p-1.5 shadow-sm"
          role="tablist"
          aria-label="Billing period"
        >
          {BILLING_PERIODS.map((period) => {
            const active = billingPeriod === period.id;
            return (
              <button
                key={period.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setBillingPeriod(period.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                  active
                    ? 'bg-ink text-white shadow-pill'
                    : 'text-ink-secondary hover:text-ink hover:bg-inset'
                }`}
              >
                <span>{period.label}</span>
                {period.badge && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      active
                        ? 'bg-[#FDE68A] text-ink'
                        : period.id === 'yearly'
                        ? 'bg-[#E9F7EE] text-[#1D6B36]'
                        : 'bg-inset text-ink-muted'
                    }`}
                  >
                    {period.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-ink-muted">
          Showing <strong>{activePeriod.label}</strong> pricing ({activePeriod.shortLabel}). Local SEO starts from the listed rate depending on competition & locations.
        </p>
      </div>

      {/* Pricing Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        {PLANS.map((plan) => {
          const Icon = plan.icon;
          const tier = plan.pricing[billingPeriod];
          const isCurrent = isAuthenticated && submittedKey === `${plan.id}:${activePeriod.label}`;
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
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <div className="text-3xl font-bold tracking-tight text-ink tabular-nums">
                      {tier.amount}
                    </div>
                    {tier.save && (
                      <span className="rounded-full bg-[#E9F7EE] border border-[#C5E8D1] px-2 py-0.5 text-[10px] font-bold text-[#1D6B36]">
                        {tier.save}
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-medium text-ink-muted mt-1 flex items-center gap-1.5 flex-wrap">
                    <span>{activePeriod.shortLabel}</span>
                    {tier.perMonth && (
                      <span className="text-ink-secondary font-semibold">· {tier.perMonth} effective</span>
                    )}
                  </div>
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

      {/* Billing Period Comparison Matrix */}
      <Card className="p-6 overflow-x-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-bold text-ink">Full Billing Period Comparison</h3>
            <p className="text-xs text-ink-muted mt-0.5">
              Tap any row to switch the plan cards above.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#E9F7EE] border border-[#C5E8D1] px-2.5 py-1 text-[11px] font-semibold text-[#1D6B36] w-fit">
            <Gift className="h-3 w-3" /> 7-Day Free Trial: ₹0
          </span>
        </div>

        <table className="w-full text-sm min-w-[540px]">
          <thead>
            <tr className="text-left text-[11px] font-bold uppercase tracking-wide text-ink-muted border-b border-border">
              <th className="pb-3 pr-4">Billing period</th>
              <th className="pb-3 px-4 text-right">Review System</th>
              <th className="pb-3 px-4 text-right">Profile Management</th>
              <th className="pb-3 pl-4 text-right">Local SEO</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {BILLING_PERIODS.map((period) => {
              const active = billingPeriod === period.id;
              return (
                <tr
                  key={period.id}
                  onClick={() => setBillingPeriod(period.id)}
                  className={`cursor-pointer transition-colors ${
                    active ? 'bg-[#FEF8E3]/65' : 'hover:bg-inset/70'
                  }`}
                >
                  <td className="py-3.5 pr-4 font-bold text-ink">
                    <div className="inline-flex items-center gap-2">
                      <span>{period.label}</span>
                      {period.id === 'yearly' && (
                        <span className="rounded-full bg-[#E9F7EE] border border-[#C5E8D1] px-2 py-0.5 text-[10px] font-bold text-[#1D6B36]">
                          Best Value
                        </span>
                      )}
                      {active && (
                        <span className="rounded-full bg-ink text-white px-2 py-0.5 text-[9px] font-bold uppercase">
                          Selected
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right font-semibold text-ink tabular-nums">
                    {PLANS[0].pricing[period.id].amount}
                  </td>
                  <td className="py-3.5 px-4 text-right font-semibold text-ink tabular-nums">
                    {PLANS[1].pricing[period.id].amount}
                  </td>
                  <td className="py-3.5 pl-4 text-right font-semibold text-ink tabular-nums">
                    {PLANS[2].pricing[period.id].amount}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      {/* Quick Service Summary */}
      <Card className="p-6 overflow-x-auto">
        <h3 className="text-base font-bold text-ink mb-4">Quick Service Summary</h3>
        <table className="w-full text-sm min-w-[540px]">
          <thead>
            <tr className="text-left text-[11px] font-bold uppercase tracking-wide text-ink-muted border-b border-border">
              <th className="pb-3 pr-4">Service</th>
              <th className="pb-3 pr-4">What the client gets</th>
              <th className="pb-3 text-right">{activePeriod.label} price</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            <tr>
              <td className="py-3.5 pr-4 font-bold text-ink">7-Day Free Trial</td>
              <td className="py-3.5 pr-4 text-ink-secondary">
                1 QR code, direct Google popup flow, multilingual drafts & basic analytics (no card needed)
              </td>
              <td className="py-3.5 text-right font-bold text-[#1D6B36] whitespace-nowrap">₹0 / 7 days</td>
            </tr>
            {PLANS.map((plan) => (
              <tr key={plan.id}>
                <td className="py-3.5 pr-4 font-bold text-ink">{plan.name}</td>
                <td className="py-3.5 pr-4 text-ink-secondary">{plan.summaryWhat}</td>
                <td className="py-3.5 text-right font-bold text-ink whitespace-nowrap tabular-nums">
                  {plan.pricing[billingPeriod].amount}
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

      {/* Upgrade / Free Trial Modal for Signed-In Users */}
      <Modal
        open={Boolean(selectedPlan)}
        onClose={() => setSelectedPlan(null)}
        title={`Activate ${selectedPlan?.name}`}
        subtitle={`${selectedPlan?.price} ${selectedPlan?.altPrice || ''}${
          selectedPlan?.periodLabel && selectedPlan?.id !== 'free-trial' ? ` (${selectedPlan.periodLabel})` : ''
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
              {selectedPlan?.id === 'free-trial' ? 'Start 7-Day Free Trial' : 'Confirm Plan Request'}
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
