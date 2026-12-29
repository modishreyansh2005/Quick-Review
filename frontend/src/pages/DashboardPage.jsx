import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  QrCode,
  MessageSquareText,
  Sparkles,
  ExternalLink,
  Copy,
  Users,
  ChevronLeft,
  ChevronRight,
  Info,
  ArrowUpRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { AppShell } from '../components/AppShell';
import { Card, LoadingSpinner } from '../components/UiPrimitives';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

const TIPS = [
  {
    title: 'Keep counter QR stands at eye level',
    body: 'Place printed cards near billing desks and waiting lounges where customers naturally pause for 30 seconds.',
  },
  {
    title: 'Never incentivize or filter ratings',
    body: 'Google Business Profile policies require every customer to have equal access to leave honest feedback regardless of stars.',
  },
  {
    title: 'Speak your customers’ language',
    body: 'Enabling English, हिन्दी, and ગુજરાતી reduces friction and helps local customers express genuine experiences comfortably.',
  },
];

function DarkChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  return (
    <div className="rounded-xl bg-ink px-3 py-2 text-xs text-white shadow-lg">
      <div className="font-bold tabular-nums">
        {item.value} {item.name}
      </div>
      <div className="text-white/70 text-[10px] mt-0.5">{label}</div>
    </div>
  );
}

export function DashboardPage() {
  const { activeBusiness } = useAuth();
  const navigate = useNavigate();

  const [days, setDays] = useState(7);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    if (!activeBusiness?.id) return;
    let active = true;
    setLoading(true);
    setError('');
    api
      .getAnalytics(activeBusiness.id, days)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load dashboard metrics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeBusiness?.id, days]);

  const summary = data?.summary;
  const conversionRate =
    summary && summary.totalQrScans > 0
      ? Math.round((summary.googleReviewClicks / summary.totalQrScans) * 100)
      : 0;

  const statusPills = [
    {
      label: 'QR Scans',
      value: summary?.totalQrScans ?? 0,
      sub: 'Total scans',
      icon: QrCode,
      bg: 'bg-[#FFF1E8]',
      iconColor: 'text-[#F97316]',
      onClick: () => navigate('/qr-codes'),
    },
    {
      label: 'Submissions',
      value: summary?.totalSubmissions ?? 0,
      sub: 'Feedback entered',
      icon: MessageSquareText,
      bg: 'bg-[#FEF8E3]',
      iconColor: 'text-[#C28F00]',
      onClick: () => navigate('/analytics'),
    },
    {
      label: 'AI Drafts',
      value: summary?.aiDraftsGenerated ?? 0,
      sub: '3-tone sets',
      icon: Sparkles,
      bg: 'bg-[#EEF0FE]',
      iconColor: 'text-brand-indigo',
      onClick: () => navigate('/analytics'),
    },
    {
      label: 'Review Clicks',
      value: summary?.googleReviewClicks ?? 0,
      sub: 'Google links',
      icon: ExternalLink,
      bg: 'bg-[#E9F7EE]',
      iconColor: 'text-google-green',
      badge: 'GBP',
      onClick: () => navigate('/analytics'),
    },
  ];

  const totalEngagement = data?.engagementBreakdown?.reduce((acc, i) => acc + i.count, 0) || 0;
  const tip = TIPS[tipIndex];

  return (
    <AppShell>
      {/* Top Title Row */}
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-[28px] font-bold tracking-tight text-ink leading-none">
              Overview
            </h1>
            {summary?.includesDemoData && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF8E3] border border-[#F3DF98] px-2.5 py-0.5 text-[11px] font-semibold text-[#8A6500]">
                Demo data included
              </span>
            )}
          </div>
          <p className="text-sm text-ink-muted mt-1.5">
            {activeBusiness?.name} · {activeBusiness?.category}
          </p>
        </div>

        {/* Period switcher matching reference dark pill */}
        <div className="inline-flex items-center rounded-full bg-white border border-border p-1 shadow-sm">
          {[
            { d: 7, label: '7 Days' },
            { d: 14, label: '14 Days' },
            { d: 30, label: '30 Days' },
          ].map((opt) => (
            <button
              key={opt.d}
              type="button"
              onClick={() => setDays(opt.d)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                days === opt.d
                  ? 'bg-ink text-white shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Top Row Status Pills (matching Security / Lights / Temp / Humidity strip) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        {statusPills.map((pill) => {
          const Icon = pill.icon;
          return (
            <button
              key={pill.label}
              type="button"
              onClick={pill.onClick}
              className="group text-left bg-white border border-border rounded-[22px] px-4 py-3.5 shadow-card hover:border-ink/20 transition-all flex items-center gap-3.5"
            >
              <div className={`h-11 w-11 rounded-full ${pill.bg} flex items-center justify-center shrink-0`}>
                <Icon className={`h-5 w-5 ${pill.iconColor}`} strokeWidth={2} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-ink-muted truncate">{pill.label}</span>
                  {pill.badge && (
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-google-green text-white">
                      {pill.badge}
                    </span>
                  )}
                </div>
                <div className="text-xl font-bold text-ink tabular-nums leading-tight mt-0.5">
                  {loading ? '—' : pill.value}
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-ink-muted/50 group-hover:text-ink transition-colors shrink-0" />
            </button>
          );
        })}
      </div>

      {error && (
        <div className="mb-5 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-sm text-[#B91C1C]">
          {error}
        </div>
      )}

      {loading ? (
        <Card className="p-8">
          <LoadingSpinner label="Loading live analytics..." />
        </Card>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left Main Column (8 cols) */}
          <div className="xl:col-span-8 space-y-5">
            {/* Warm Yellow Bar Chart Card (echoing Energy Usage chart) */}
            <Card className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                <div>
                  <h2 className="text-base font-bold text-ink">QR Scan Activity</h2>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Daily customer scans over the last {days} days
                  </p>
                </div>
                <span className="rounded-full bg-inset border border-border px-3 py-1 text-[11px] font-semibold text-ink-secondary">
                  AI Mode: {summary?.aiProviderMode === 'OPENAI' ? 'OpenAI Live' : 'Honest Mock Fallback'}
                </span>
              </div>

              <div className="h-[245px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.dailySeries || []} barCategoryGap="30%">
                    <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#ECEAE2" />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#8E8D86', fontSize: 11 }}
                    />
                    <YAxis
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#8E8D86', fontSize: 11 }}
                      width={28}
                    />
                    <Tooltip content={<DarkChartTooltip />} cursor={{ fill: '#F7F6F2', radius: 10 }} />
                    <Bar
                      dataKey="scans"
                      name="scans"
                      fill="#F6DC43"
                      radius={[10, 10, 6, 6]}
                      maxBarSize={32}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Inset Summary Strip */}
              <div className="mt-5 grid sm:grid-cols-2 gap-3 rounded-2xl bg-inset p-3.5">
                <div className="flex items-center gap-3 px-2">
                  <div className="h-9 w-9 rounded-full bg-white border border-border flex items-center justify-center">
                    <QrCode className="h-4 w-4 text-ink-secondary" />
                  </div>
                  <div>
                    <div className="text-[11px] font-medium text-ink-muted">Total QR Scans</div>
                    <div className="text-base font-bold text-ink tabular-nums">
                      {summary?.totalQrScans ?? 0} scans
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 px-2 sm:border-l border-border">
                  <div className="h-9 w-9 rounded-full bg-white border border-border flex items-center justify-center">
                    <ExternalLink className="h-4 w-4 text-google-green" />
                  </div>
                  <div>
                    <div className="text-[11px] font-medium text-ink-muted">Link-Open Rate</div>
                    <div className="text-base font-bold text-ink tabular-nums">{conversionRate}%</div>
                  </div>
                </div>
              </div>
            </Card>

            {/* Bottom Row Left: Engagement Donut Chart */}
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-bold text-ink">Customer Funnel Breakdown</h2>
                  <p className="text-xs text-ink-muted mt-0.5">Tracked interaction events across all QR codes</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/analytics')}
                  className="text-xs font-semibold text-ink-secondary hover:text-ink underline underline-offset-4"
                >
                  Full Analytics
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-6 items-center">
                <div className="relative h-[200px] w-full flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data?.engagementBreakdown || []}
                        dataKey="count"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={58}
                        outerRadius={82}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {(data?.engagementBreakdown || []).map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-ink-muted">Total Events</span>
                    <span className="text-2xl font-bold text-ink tabular-nums">{totalEngagement}</span>
                  </div>
                </div>

                <div className="space-y-3">
                  {(data?.engagementBreakdown || []).map((item) => (
                    <div key={item.name} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="font-medium text-ink-secondary">{item.name}</span>
                      </div>
                      <div className="flex items-center gap-3 tabular-nums">
                        <span className="font-bold text-ink">{item.count}</span>
                        <span className="text-xs text-ink-muted w-11 text-right">{item.percentage}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>

          {/* Right Side Stack (4 cols) */}
          <div className="xl:col-span-4 space-y-5">
            {/* Statistics Card (matching Statistics for Month card) */}
            <Card className="p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-ink">Statistics</h2>
                <span className="text-xs font-medium text-ink-muted">Last {days} days</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 mb-2.5">
                <div className="rounded-2xl bg-inset p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                    <Users className="h-3.5 w-3.5" /> Sessions
                  </div>
                  <div className="text-lg font-bold text-ink tabular-nums mt-1">
                    {summary?.uniqueSessions ?? 0}
                  </div>
                </div>
                <div className="rounded-2xl bg-inset p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                    <Copy className="h-3.5 w-3.5" /> Copies
                  </div>
                  <div className="text-lg font-bold text-ink tabular-nums mt-1">
                    {summary?.copyEvents ?? 0}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-inset p-3.5 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-medium text-ink-muted">Google Destination Clicks</div>
                  <div className="text-lg font-bold text-ink tabular-nums mt-0.5">
                    {summary?.googleReviewClicks ?? 0}
                  </div>
                </div>
                <span className="rounded-full bg-[#E9F7EE] text-[#1D6B36] px-2.5 py-1 text-[10px] font-bold">
                  Tracked Link
                </span>
              </div>

              <p className="mt-3 flex items-start gap-1.5 text-[11px] text-ink-muted leading-relaxed">
                <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-google-blue" />
                Destination clicks record link opens — not confirmed published Google reviews.
              </p>
            </Card>

            {/* Google Review Tips Card Carousel */}
            <Card className="p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-bold text-ink">Google Review Tips</h2>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setTipIndex((i) => (i - 1 + TIPS.length) % TIPS.length)}
                    className="h-7 w-7 rounded-full bg-inset hover:bg-border/70 flex items-center justify-center text-ink-secondary"
                    aria-label="Previous tip"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setTipIndex((i) => (i + 1) % TIPS.length)}
                    className="h-7 w-7 rounded-full bg-inset hover:bg-border/70 flex items-center justify-center text-ink-secondary"
                    aria-label="Next tip"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="rounded-2xl bg-[#FEF8E3]/70 border border-[#F5E4A4] p-4">
                <div className="text-sm font-bold text-ink">{tip.title}</div>
                <p className="text-xs text-ink-secondary mt-1.5 leading-relaxed">{tip.body}</p>
              </div>
              <div className="flex items-center justify-center gap-1.5 mt-3">
                {TIPS.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setTipIndex(idx)}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === tipIndex ? 'w-5 bg-ink' : 'w-1.5 bg-border'
                    }`}
                    aria-label={`Tip ${idx + 1}`}
                  />
                ))}
              </div>
            </Card>

            {/* Recent Activity Card */}
            <Card className="p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-bold text-ink">Recent Activity</h2>
                <span className="text-[11px] font-semibold text-ink-muted">Live feed</span>
              </div>
              {(data?.recentActivity || []).length === 0 ? (
                <p className="text-xs text-ink-muted py-6 text-center">No customer events yet. Share a QR code to start!</p>
              ) : (
                <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
                  {data.recentActivity.slice(0, 7).map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-start gap-3 rounded-2xl bg-inset/70 px-3 py-2.5"
                    >
                      <span
                        className={`mt-1 h-2.5 w-2.5 rounded-full shrink-0 ${
                          ev.eventType === 'REVIEW_CLICK'
                            ? 'bg-google-green'
                            : ev.eventType === 'AI_DRAFT_GENERATED'
                            ? 'bg-brand-indigo'
                            : ev.eventType === 'COPY_EVENT'
                            ? 'bg-google-orange'
                            : ev.eventType === 'QR_SCAN'
                            ? 'bg-google-yellow'
                            : 'bg-google-blue'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-ink flex items-center gap-1.5">
                          <span className="truncate">{ev.title}</span>
                          {ev.languageCode && (
                            <span className="uppercase text-[9px] font-bold px-1.5 py-0.5 rounded bg-white border border-border text-ink-muted">
                              {ev.languageCode}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-ink-muted truncate mt-0.5">{ev.detail}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
}
