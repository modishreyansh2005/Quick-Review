import React, { useEffect, useState } from 'react';
import {
  Star,
  Sparkles,
  RefreshCw,
  Send,
  Save,
  CheckCircle2,
  Clock,
  MessageSquareHeart,
  Info,
  Bot,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { Card, GoogleBadge, LoadingSpinner, ToggleSwitch } from '../components/UiPrimitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';

function StatusPill({ status }) {
  if (status === 'AUTO_REPLIED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF0FE] border border-[#D4D8FB] px-2.5 py-0.5 text-[10px] font-bold text-brand-indigo">
        <Bot className="h-3 w-3" /> Auto-Replied
      </span>
    );
  }
  if (status === 'PUBLISHED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#E9F7EE] border border-[#C5E8D1] px-2.5 py-0.5 text-[10px] font-bold text-[#1D6B36]">
        <CheckCircle2 className="h-3 w-3" /> Published
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF8E3] border border-[#F3DF98] px-2.5 py-0.5 text-[10px] font-bold text-[#8A6500]">
      <Clock className="h-3 w-3" /> Needs Approval
    </span>
  );
}

export function ReviewsPage() {
  const { activeBusiness } = useAuth();
  const toast = useToast();

  const [inbox, setInbox] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [filter, setFilter] = useState('ALL');

  const [settings, setSettings] = useState({
    enabled: true,
    replyTone: 'warm',
    replyMode: 'FOUR_PLUS_ONLY',
    signature: '',
  });
  const [savingSettings, setSavingSettings] = useState(false);

  const [draftEdits, setDraftEdits] = useState({});
  const [busyId, setBusyId] = useState(null);

  const loadInbox = async () => {
    if (!activeBusiness?.id) return;
    setLoading(true);
    try {
      const data = await api.getReviewsInbox(activeBusiness.id);
      setInbox(data);
      setSettings({
        enabled: data.settings.enabled,
        replyTone: data.settings.replyTone,
        replyMode: data.settings.replyMode,
        signature: data.settings.signature || '',
      });
      const editMap = {};
      (data.reviews || []).forEach((r) => {
        editMap[r.id] = r.aiReplyText || '';
      });
      setDraftEdits(editMap);
    } catch (err) {
      toast.error(err.message || 'Could not load reviews inbox.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInbox();
  }, [activeBusiness?.id]);

  const handleSaveSettings = async (override = settings) => {
    setSavingSettings(true);
    try {
      await api.updateAutoReplySettings(activeBusiness.id, override);
      setSettings(override);
      toast.success('AI auto-reply settings saved.');
    } catch (err) {
      toast.error(err.message || 'Could not save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleToggleEnabled = (enabled) => {
    const next = { ...settings, enabled };
    setSettings(next);
    handleSaveSettings(next);
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    try {
      const res = await api.syncAndAutoReplyReviews(activeBusiness.id);
      toast.success(
        `Fetched ${res.fetchedCount} review${res.fetchedCount === 1 ? '' : 's'} · Auto-replied ${res.autoRepliedCount}!`
      );
      await loadInbox();
    } catch (err) {
      toast.error(err.message || 'Could not fetch reviews right now.');
    } finally {
      setSyncing(false);
    }
  };

  const handleRegenerate = async (reviewId) => {
    setBusyId(reviewId);
    try {
      const updated = await api.regenerateReviewReply(activeBusiness.id, reviewId);
      setDraftEdits((prev) => ({ ...prev, [reviewId]: updated.aiReplyText || '' }));
      setInbox((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) => (r.id === reviewId ? updated : r)),
      }));
      toast.success('Fresh AI reply generated.');
    } catch (err) {
      toast.error(err.message || 'Could not regenerate reply.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveReply = async (reviewId, publish) => {
    const text = (draftEdits[reviewId] || '').trim();
    if (!text) {
      toast.error('Reply text cannot be empty.');
      return;
    }
    setBusyId(reviewId);
    try {
      const updated = await api.saveOrPublishReply(activeBusiness.id, reviewId, {
        replyText: text,
        publish,
      });
      setInbox((prev) => {
        const nextReviews = prev.reviews.map((r) => (r.id === reviewId ? updated : r));
        const repliedCount = nextReviews.filter(
          (r) => r.replyStatus === 'AUTO_REPLIED' || r.replyStatus === 'PUBLISHED'
        ).length;
        return {
          ...prev,
          repliedCount,
          pendingCount: nextReviews.length - repliedCount,
          reviews: nextReviews,
        };
      });
      toast.success(publish ? 'Reply published!' : 'Draft saved.');
    } catch (err) {
      toast.error(err.message || 'Could not save reply.');
    } finally {
      setBusyId(null);
    }
  };

  const filteredReviews = (inbox?.reviews || []).filter((r) => {
    if (filter === 'PENDING') return r.replyStatus === 'PENDING' || r.replyStatus === 'DRAFT';
    if (filter === 'REPLIED') return r.replyStatus === 'AUTO_REPLIED' || r.replyStatus === 'PUBLISHED';
    return true;
  });

  return (
    <AppShell>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-[28px] font-bold tracking-tight text-ink">AI Auto-Reply & Reviews</h1>
            {inbox?.includesDemoData && (
              <span className="rounded-full bg-[#FEF8E3] border border-[#F3DF98] px-2.5 py-0.5 text-[11px] font-semibold text-[#8A6500]">
                Demo reviews
              </span>
            )}
          </div>
          <p className="text-sm text-ink-muted mt-1">
            Fetch posted Google Business Profile reviews and automatically reply in English, हिन्दी, or ગુજરાતી.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSyncNow}
          disabled={syncing || loading}
          className="inline-flex items-center gap-2 rounded-full bg-ink text-white px-5 py-2.5 text-sm font-semibold hover:bg-ink/90 disabled:opacity-60 shadow-pill"
        >
          <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
          {syncing ? 'Fetching & Replying...' : 'Fetch Reviews & Auto-Reply'}
        </button>
      </div>

      {/* Sync Mode Callout */}
      <div className="mb-5 rounded-2xl bg-[#EDF3FE] border border-[#CFE0FC] px-4 py-3 flex items-center gap-3 text-xs text-[#1E4B9E]">
        <Info className="h-4 w-4 shrink-0" />
        <span>
          <strong>Sync Mode:</strong> Live Google Business Profile review pulling &amp; publishing activates automatically
          once OAuth tokens are connected. Right now, clicking <strong>Fetch Reviews &amp; Auto-Reply</strong> simulates
          a newly posted review so you can test the AI auto-reply engine end-to-end.
        </span>
      </div>

      {loading ? (
        <Card className="p-8">
          <LoadingSpinner label="Loading Google reviews inbox..." />
        </Card>
      ) : (
        <div className="grid xl:grid-cols-12 gap-5">
          {/* Left: Reviews Feed */}
          <div className="xl:col-span-8 space-y-4">
            {/* Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Card className="p-4">
                <div className="text-[11px] font-semibold text-ink-muted">Total Reviews</div>
                <div className="text-2xl font-bold text-ink tabular-nums mt-1">{inbox?.totalReviews ?? 0}</div>
              </Card>
              <Card className="p-4">
                <div className="text-[11px] font-semibold text-ink-muted">Average Rating</div>
                <div className="text-2xl font-bold text-ink tabular-nums mt-1 flex items-center gap-1">
                  {inbox?.averageRating ?? 0}
                  <Star className="h-4 w-4 fill-google-yellow text-[#D99B00]" />
                </div>
              </Card>
              <Card className="p-4">
                <div className="text-[11px] font-semibold text-ink-muted">Replied</div>
                <div className="text-2xl font-bold text-google-green tabular-nums mt-1">{inbox?.repliedCount ?? 0}</div>
              </Card>
              <Card className="p-4">
                <div className="text-[11px] font-semibold text-ink-muted">Needs Approval</div>
                <div className="text-2xl font-bold text-[#B48300] tabular-nums mt-1">{inbox?.pendingCount ?? 0}</div>
              </Card>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="inline-flex rounded-full bg-white border border-border p-1 shadow-sm">
                {[
                  { id: 'ALL', label: `All (${inbox?.totalReviews ?? 0})` },
                  { id: 'PENDING', label: `Needs Approval (${inbox?.pendingCount ?? 0})` },
                  { id: 'REPLIED', label: `Replied (${inbox?.repliedCount ?? 0})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilter(f.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                      filter === f.id ? 'bg-ink text-white' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <GoogleBadge text="Google Reviews" />
            </div>

            {/* Review Cards */}
            <div className="space-y-4">
              {filteredReviews.length === 0 ? (
                <Card className="p-10 text-center">
                  <MessageSquareHeart className="h-8 w-8 text-ink-muted mx-auto mb-3" />
                  <p className="text-sm font-semibold text-ink">No reviews in this filter</p>
                  <p className="text-xs text-ink-muted mt-1">Click “Fetch Reviews &amp; Auto-Reply” to pull new reviews.</p>
                </Card>
              ) : (
                filteredReviews.map((rev) => {
                  const busy = busyId === rev.id;
                  return (
                    <Card key={rev.id} className="p-5">
                      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-[#EDF3FE] text-google-blue text-sm font-bold flex items-center justify-center shrink-0">
                            {rev.reviewerName.slice(0, 1).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-bold text-ink">{rev.reviewerName}</span>
                              <span className="uppercase text-[9px] font-bold px-1.5 py-0.5 rounded bg-inset border border-border text-ink-muted">
                                {rev.languageCode}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 mt-0.5">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star
                                  key={s}
                                  className={`h-3.5 w-3.5 ${
                                    s <= rev.starRating
                                      ? 'fill-google-yellow text-[#D99B00]'
                                      : 'text-[#DDDBD3]'
                                  }`}
                                />
                              ))}
                              <span className="text-[11px] text-ink-muted ml-1.5">
                                {new Date(rev.reviewDate).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                        </div>
                        <StatusPill status={rev.replyStatus} />
                      </div>

                      <p className="text-sm text-ink leading-relaxed bg-inset/60 rounded-2xl px-4 py-3">
                        {rev.reviewComment}
                      </p>

                      {/* AI Reply Editor */}
                      <div className="mt-4 pt-3 border-t border-border">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-ink-secondary flex items-center gap-1.5">
                            <Sparkles className="h-3.5 w-3.5 text-brand-indigo" />
                            AI Owner Reply
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRegenerate(rev.id)}
                            disabled={busy}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-secondary hover:text-ink disabled:opacity-50"
                          >
                            <RefreshCw className={`h-3 w-3 ${busy ? 'animate-spin' : ''}`} />
                            Regenerate
                          </button>
                        </div>

                        <textarea
                          rows={3}
                          value={draftEdits[rev.id] ?? ''}
                          onChange={(e) => setDraftEdits((prev) => ({ ...prev, [rev.id]: e.target.value }))}
                          placeholder="AI reply will appear here..."
                          className="w-full rounded-2xl border border-border bg-white px-3.5 py-2.5 text-xs text-ink leading-relaxed outline-none focus:border-ink resize-none"
                        />

                        <div className="flex items-center justify-end gap-2 mt-2.5">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleSaveReply(rev.id, false)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-inset hover:bg-border/70 px-3.5 py-1.5 text-xs font-semibold text-ink disabled:opacity-50"
                          >
                            <Save className="h-3.5 w-3.5" /> Save Draft
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleSaveReply(rev.id, true)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-ink hover:bg-ink/90 px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                          >
                            <Send className="h-3.5 w-3.5" />
                            {rev.replyStatus === 'PUBLISHED' || rev.replyStatus === 'AUTO_REPLIED'
                              ? 'Update Reply'
                              : 'Approve & Publish'}
                          </button>
                        </div>
                      </div>
                    </Card>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Auto-Reply Automation Rules Card */}
          <div className="xl:col-span-4 space-y-5">
            <Card className="p-6 sticky top-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="h-10 w-10 rounded-full bg-[#EEF0FE] flex items-center justify-center">
                    <Bot className="h-5 w-5 text-brand-indigo" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-ink">Auto-Reply Engine</h2>
                    <p className="text-[11px] text-ink-muted">
                      {settings.enabled ? 'Active & watching' : 'Paused'}
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.enabled}
                  onChange={handleToggleEnabled}
                  label="Enable AI Auto-Reply"
                />
              </div>

              <div className="space-y-4 pt-3 border-t border-border">
                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Reply Rule</label>
                  <select
                    value={settings.replyMode}
                    onChange={(e) => setSettings({ ...settings, replyMode: e.target.value })}
                    className="w-full rounded-2xl border border-border bg-inset/60 px-3.5 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
                  >
                    <option value="ALL">Auto-reply to ALL reviews (1–5★)</option>
                    <option value="FOUR_PLUS_ONLY">Auto-reply 4–5★, draft 1–3★ for approval</option>
                    <option value="MANUAL_APPROVAL">Draft only (manual approval required)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Reply Tone</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {['warm', 'professional', 'concise'].map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setSettings({ ...settings, replyTone: t })}
                        className={`rounded-xl py-2 text-xs font-semibold capitalize border transition-colors ${
                          settings.replyTone === t
                            ? 'bg-ink text-white border-ink'
                            : 'bg-inset text-ink-secondary border-border hover:bg-border/60'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Reply Signature</label>
                  <input
                    value={settings.signature}
                    onChange={(e) => setSettings({ ...settings, signature: e.target.value })}
                    placeholder="e.g. Saffron & Bean Team"
                    className="w-full rounded-2xl border border-border bg-inset/60 px-3.5 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => handleSaveSettings(settings)}
                  disabled={savingSettings}
                  className="w-full rounded-full bg-ink text-white py-2.5 text-sm font-semibold hover:bg-ink/90 disabled:opacity-60 shadow-pill"
                >
                  {savingSettings ? 'Saving...' : 'Save Automation Rules'}
                </button>

                <div className="rounded-2xl bg-inset px-3.5 py-2.5 text-[11px] text-ink-muted leading-relaxed">
                  <strong>AI Provider:</strong>{' '}
                  {inbox?.aiProviderMode === 'OPENAI'
                    ? 'OpenAI Live (personalized context-aware replies)'
                    : 'Multilingual Smart Fallback (EN / HI / GU)'}
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
}
