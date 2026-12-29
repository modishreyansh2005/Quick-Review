import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Info, QrCode, Users, MessageSquareText, Sparkles, Copy, ExternalLink } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { Card, LoadingSpinner } from '../components/UiPrimitives';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

export function AnalyticsPage() {
  const { activeBusiness } = useAuth();
  const [days, setDays] = useState(14);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [eventFilter, setEventFilter] = useState('ALL');

  useEffect(() => {
    if (!activeBusiness?.id) return;
    setLoading(true);
    api
      .getAnalytics(activeBusiness.id, days)
      .then(setData)
      .finally(() => setLoading(false));
  }, [activeBusiness?.id, days]);

  const s = data?.summary;
  const kpis = [
    { label: 'QR Scans', value: s?.totalQrScans ?? 0, icon: QrCode, bg: 'bg-[#FFF1E8]', color: 'text-google-orange' },
    { label: 'Unique Sessions', value: s?.uniqueSessions ?? 0, icon: Users, bg: 'bg-[#EDF3FE]', color: 'text-google-blue' },
    { label: 'Submissions', value: s?.totalSubmissions ?? 0, icon: MessageSquareText, bg: 'bg-[#FEF8E3]', color: 'text-[#B48300]' },
    { label: 'AI Draft Sets', value: s?.aiDraftsGenerated ?? 0, icon: Sparkles, bg: 'bg-[#EEF0FE]', color: 'text-brand-indigo' },
    { label: 'Copy Events', value: s?.copyEvents ?? 0, icon: Copy, bg: 'bg-[#F4F3EF]', color: 'text-ink-secondary' },
    { label: 'Destination Clicks', value: s?.googleReviewClicks ?? 0, icon: ExternalLink, bg: 'bg-[#E9F7EE]', color: 'text-google-green' },
  ];

  const filteredEvents = (data?.recentActivity || []).filter(
    (e) => eventFilter === 'ALL' || e.eventType === eventFilter
  );

  return (
    <AppShell>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-ink">Analytics</h1>
          <p className="text-sm text-ink-muted mt-1">
            End-to-end funnel events tracked cleanly per business and QR code.
          </p>
        </div>

        <div className="inline-flex items-center rounded-full bg-white border border-border p-1 shadow-sm">
          {[7, 14, 30, 90].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                days === d ? 'bg-ink text-white' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {/* Explicit Transparency Callout */}
      <div className="mb-5 rounded-2xl bg-[#EDF3FE] border border-[#CFE0FC] px-4 py-3 flex items-center gap-3 text-xs text-[#1E4B9E]">
        <Info className="h-4 w-4 shrink-0" />
        <span>
          <strong>Transparency note:</strong> “Google Review Destination Clicks” only count when customers open your
          configured Google Review URL. They do <strong>not</strong> represent confirmed published Google reviews.
          {s?.includesDemoData && ' Current metrics include seeded demo records for Saffron & Bean Café.'}
        </span>
      </div>

      {loading ? (
        <Card className="p-8">
          <LoadingSpinner label="Crunching analytics..." />
        </Card>
      ) : (
        <div className="space-y-5">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
            {kpis.map((k) => {
              const Icon = k.icon;
              return (
                <Card key={k.label} className="p-4">
                  <div className={`h-9 w-9 rounded-full ${k.bg} flex items-center justify-center mb-3`}>
                    <Icon className={`h-4 w-4 ${k.color}`} />
                  </div>
                  <div className="text-2xl font-bold text-ink tabular-nums">{k.value}</div>
                  <div className="text-[11px] font-medium text-ink-muted mt-0.5">{k.label}</div>
                </Card>
              );
            })}
          </div>

          {/* Daily Trend Chart */}
          <Card className="p-6">
            <h2 className="text-base font-bold text-ink mb-1">Daily Funnel Trend</h2>
            <p className="text-xs text-ink-muted mb-5">Scans vs. feedback submissions vs. Google destination clicks</p>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.dailySeries || []}>
                  <defs>
                    <linearGradient id="fillScans" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FBBC05" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#FBBC05" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="fillClicks" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#34A853" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#34A853" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#ECEAE2" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#8E8D86', fontSize: 11 }} />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#8E8D86', fontSize: 11 }} width={28} />
                  <Tooltip />
                  <Area type="monotone" dataKey="scans" name="QR Scans" stroke="#EAB308" strokeWidth={2.5} fill="url(#fillScans)" />
                  <Area type="monotone" dataKey="submissions" name="Submissions" stroke="#4285F4" strokeWidth={2} fill="transparent" />
                  <Area type="monotone" dataKey="clicks" name="Google Clicks" stroke="#34A853" strokeWidth={2.5} fill="url(#fillClicks)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <div className="grid xl:grid-cols-12 gap-5">
            {/* Language Donut */}
            <Card className="xl:col-span-5 p-6">
              <h2 className="text-base font-bold text-ink mb-4">Language Usage</h2>
              <div className="grid grid-cols-2 gap-4 items-center">
                <div className="h-[175px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data?.languageBreakdown || []}
                        dataKey="count"
                        nameKey="name"
                        innerRadius={45}
                        outerRadius={70}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {(data?.languageBreakdown || []).map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-3">
                  {(data?.languageBreakdown || []).map((item) => (
                    <div key={item.name} className="text-xs">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-ink">{item.name}</span>
                        <span className="font-bold tabular-nums">{item.percentage}%</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-inset overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${item.percentage}%`, backgroundColor: item.color }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>

            {/* QR Code Performance */}
            <Card className="xl:col-span-7 p-6">
              <h2 className="text-base font-bold text-ink mb-4">QR Code Performance</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-[11px] font-semibold uppercase tracking-wide text-ink-muted border-b border-border">
                      <th className="pb-2.5">QR Code</th>
                      <th className="pb-2.5">Status</th>
                      <th className="pb-2.5 text-right">Scans</th>
                      <th className="pb-2.5 text-right">Submissions</th>
                      <th className="pb-2.5 text-right">Google Clicks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(data?.qrPerformance || []).map((qr) => (
                      <tr key={qr.qrCodeId}>
                        <td className="py-3">
                          <div className="font-semibold text-ink">{qr.label}</div>
                          <div className="text-[11px] text-ink-muted">{qr.code}</div>
                        </td>
                        <td className="py-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              qr.enabled ? 'bg-[#E9F7EE] text-[#1D6B36]' : 'bg-inset text-ink-muted'
                            }`}
                          >
                            {qr.enabled ? 'Active' : 'Paused'}
                          </span>
                        </td>
                        <td className="py-3 text-right font-bold tabular-nums">{qr.scans}</td>
                        <td className="py-3 text-right tabular-nums text-ink-secondary">{qr.submissions}</td>
                        <td className="py-3 text-right font-semibold tabular-nums text-google-green">{qr.clicks}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          {/* Recent Event Log */}
          <Card className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="text-base font-bold text-ink">Event Log</h2>
              <select
                value={eventFilter}
                onChange={(e) => setEventFilter(e.target.value)}
                className="rounded-full border border-border bg-inset px-3.5 py-1.5 text-xs font-semibold outline-none"
              >
                <option value="ALL">All events</option>
                <option value="QR_SCAN">QR Scans</option>
                <option value="FEEDBACK_SUBMITTED">Feedback</option>
                <option value="AI_DRAFT_GENERATED">AI Drafts</option>
                <option value="COPY_EVENT">Copy Events</option>
                <option value="REVIEW_CLICK">Google Clicks</option>
              </select>
            </div>
            <div className="divide-y divide-border max-h-80 overflow-y-auto">
              {filteredEvents.map((ev) => (
                <div key={ev.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-ink flex items-center gap-2">
                      <span>{ev.title}</span>
                      {ev.isDemo && (
                        <span className="rounded bg-[#FEF8E3] px-1.5 py-0.5 text-[9px] font-bold text-[#8A6500]">DEMO</span>
                      )}
                    </div>
                    <div className="text-ink-muted truncate mt-0.5">{ev.detail}</div>
                  </div>
                  <div className="text-right shrink-0 text-ink-muted tabular-nums">
                    <div>{new Date(ev.createdAt).toLocaleDateString()}</div>
                    <div className="text-[10px]">{new Date(ev.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
