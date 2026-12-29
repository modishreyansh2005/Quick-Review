import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  MapPin,
  Copy,
  Check,
  ExternalLink,
  ArrowLeft,
  AlertTriangle,
  RotateCcw,
  ShieldCheck,
  Loader2,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { api } from '../lib/api';
import { getCopy } from '../lib/translations';
import {
  copyTextSynchronously,
  isDirectReviewPopupUrl,
  normalizeGoogleReviewUrl,
} from '../lib/googleReviewLink';
import { BrandLogo } from '../components/BrandLogo';
import { GoogleBadge, LoadingSpinner } from '../components/UiPrimitives';

export function CustomerReviewPage() {
  const { code } = useParams();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [exp, setExp] = useState(null);

  const [sessionToken, setSessionToken] = useState('');
  // Ultra-fast 2-step flow: 1 = Language, 2 = Auto AI-Generated Reviews (zero extra pages or typing!)
  const [step, setStep] = useState(1);

  const [lang, setLang] = useState('en');
  const [serviceId, setServiceId] = useState(null);
  const [selectedTags, setSelectedTags] = useState([]);
  const [variant, setVariant] = useState(0);
  const [stepError, setStepError] = useState('');

  const [generating, setGenerating] = useState(false);
  const [feedbackId, setFeedbackId] = useState(null);
  const [drafts, setDrafts] = useState([]);
  const [selectedTone, setSelectedTone] = useState('natural');
  const [editedText, setEditedText] = useState('');
  const [aiMeta, setAiMeta] = useState(null);

  const [copied, setCopied] = useState(false);
  const [popupOpened, setPopupOpened] = useState(false);

  const copy = getCopy(lang);
  const directReviewUrl = normalizeGoogleReviewUrl(exp?.googleReviewUrl);
  const hasDirectPopupLink = isDirectReviewPopupUrl(directReviewUrl);

  useEffect(() => {
    let active = true;
    const init = async () => {
      setLoading(true);
      setLoadError('');
      try {
        const info = await api.getPublicQr(code);
        if (!active) return;
        setExp(info);
        setLang(info.defaultLanguageCode || info.languages?.[0]?.code || 'en');
        // Automatically use the QR's configured default service (if any) without asking the customer
        setServiceId(info.defaultServiceId || null);

        if (info.enabled) {
          const storageKey = `qr_sess_${info.qrCode}`;
          const existingToken = sessionStorage.getItem(storageKey) || undefined;
          const scanRes = await api.recordScan(info.qrCode, {
            sessionToken: existingToken,
            languageCode: info.defaultLanguageCode || 'en',
          });
          if (scanRes?.sessionToken) {
            sessionStorage.setItem(storageKey, scanRes.sessionToken);
            setSessionToken(scanRes.sessionToken);
          }
        }
      } catch (err) {
        if (active) setLoadError(err.message || 'Not found');
      } finally {
        if (active) setLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [code]);

  const fetchAiDrafts = async (
    nextTags = selectedTags,
    nextVariant = variant,
    goToStep2 = false,
    langOverride = lang
  ) => {
    setStepError('');
    setGenerating(true);
    try {
      const res = await api.generateDrafts(code, {
        sessionToken,
        serviceId: serviceId || null,
        languageCode: langOverride,
        feedbackText: '',
        highlights: nextTags,
        variant: nextVariant,
      });
      setFeedbackId(res.feedbackId);
      setDrafts(res.drafts || []);
      setAiMeta({ provider: res.provider, model: res.model, usedFallback: res.usedFallback });
      const preferred = res.drafts?.find((d) => d.tone === selectedTone) || res.drafts?.[0];
      if (preferred) {
        setSelectedTone(preferred.tone);
        setEditedText(preferred.text);
      }
      if (goToStep2) setStep(2);
    } catch (err) {
      setStepError(err.message || 'Could not generate AI reviews right now.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSelectLanguage = (nextLang) => {
    if (generating) return;
    setLang(nextLang);
    setSelectedTags([]);
    setVariant(0);
    fetchAiDrafts([], 0, true, nextLang);
  };

  const handleToggleTag = (tag) => {
    const nextTags = selectedTags.includes(tag)
      ? selectedTags.filter((t) => t !== tag)
      : [...selectedTags.slice(-3), tag];
    setSelectedTags(nextTags);
    fetchAiDrafts(nextTags, variant, false);
  };

  const handleRegenerate = () => {
    const nextVariant = variant + 1;
    setVariant(nextVariant);
    fetchAiDrafts(selectedTags, nextVariant, false);
  };

  const handleSelectDraft = (draft) => {
    setSelectedTone(draft.tone);
    setEditedText(draft.text);
    if (feedbackId) {
      api
        .saveSelection(code, {
          feedbackId,
          sessionToken,
          selectedTone: draft.tone,
          finalReviewText: draft.text,
          languageCode: lang,
        })
        .catch(() => {});
    }
  };

  const trackCopyAndSelection = (textToCopy) => {
    if (!textToCopy) return;
    api.recordCopy(code, { sessionToken, feedbackId, languageCode: lang }).catch(() => {});
    if (feedbackId) {
      api
        .saveSelection(code, {
          feedbackId,
          sessionToken,
          selectedTone,
          finalReviewText: textToCopy,
          languageCode: lang,
        })
        .catch(() => {});
    }
  };

  const handleCopy = () => {
    const textToCopy = editedText.trim();
    if (!textToCopy) return;
    copyTextSynchronously(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 3500);
    trackCopyAndSelection(textToCopy);
  };

  const handleCopyAndOpenGoogle = (e) => {
    // Always copy the latest edited review text synchronously BEFORE navigation
    // so iOS Safari, Android WebView, and desktop browsers keep both the clipboard
    // write AND the new-tab popup inside the same trusted user gesture.
    const textToCopy = editedText.trim();
    if (textToCopy) {
      copyTextSynchronously(textToCopy);
      setCopied(true);
      trackCopyAndSelection(textToCopy);
    }

    if (!directReviewUrl) {
      e.preventDefault();
      setStepError(copy.missingDirectLink);
      return;
    }

    setStepError('');
    setPopupOpened(true);
    // Fire click tracking asynchronously — NEVER await before opening Google popup
    api.recordClick(code, { sessionToken, feedbackId, languageCode: lang }).catch(() => {});
  };

  const handleReset = () => {
    setStep(1);
    setSelectedTags([]);
    setVariant(0);
    setDrafts([]);
    setEditedText('');
    setCopied(false);
    setPopupOpened(false);
    setFeedbackId(null);
    setStepError('');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
        <LoadingSpinner label="Opening feedback experience..." />
      </div>
    );
  }

  if (loadError || !exp) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-border rounded-[28px] shadow-card p-8 text-center">
          <div className="h-12 w-12 rounded-full bg-[#FEF2F2] flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="h-6 w-6 text-google-red" />
          </div>
          <h1 className="text-xl font-bold text-ink">{copy.notFoundTitle}</h1>
          <p className="text-sm text-ink-muted mt-2">{copy.notFoundSub}</p>
        </div>
      </div>
    );
  }

  if (!exp.enabled) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-border rounded-[28px] shadow-card p-8 text-center">
          <div className="h-12 w-12 rounded-full bg-[#FEF8E3] flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="h-6 w-6 text-[#B48300]" />
          </div>
          <h1 className="text-xl font-bold text-ink">{exp.businessName}</h1>
          <h2 className="text-sm font-semibold text-ink-secondary mt-2">{copy.disabledTitle}</h2>
          <p className="text-xs text-ink-muted mt-2 leading-relaxed">{copy.disabledSub}</p>
        </div>
      </div>
    );
  }

  const toneBadgeColor = {
    natural: 'bg-[#FEF8E3] text-[#8A6500] border-[#F3DF98]',
    professional: 'bg-[#EDF3FE] text-[#1D5FD6] border-[#CFE0FC]',
    short: 'bg-[#E9F7EE] text-[#1D6B36] border-[#C5E8D1]',
  };

  return (
    <div className="min-h-screen bg-canvas py-6 px-4 flex flex-col items-center">
      <div className="w-full max-w-[500px] space-y-4">
        {/* Business Identity Header Card */}
        <div className="bg-white border border-border rounded-[26px] shadow-card p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <GoogleBadge text={copy.welcomeTag} />
            <span className="text-[11px] font-bold text-ink-muted">Step {step}/2</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-ink leading-snug">{exp.businessName}</h1>
          <p className="text-xs font-medium text-ink-muted mt-0.5">{exp.businessCategory}</p>
          <div className="flex items-center gap-1.5 text-xs text-ink-secondary mt-2">
            <MapPin className="h-3.5 w-3.5 text-google-red shrink-0" />
            <span className="truncate">{[exp.address, exp.city, exp.country].filter(Boolean).join(', ')}</span>
          </div>

          {/* Crisp 2-Step Progress Bar */}
          <div className="grid grid-cols-2 gap-1.5 mt-4">
            {[1, 2].map((n) => (
              <div
                key={n}
                className={`h-1.5 rounded-full transition-colors ${n <= step ? 'bg-ink' : 'bg-inset'}`}
              />
            ))}
          </div>
        </div>

        {/* Main Interactive Card */}
        <div className="bg-white border border-border rounded-[26px] shadow-card p-5 sm:p-6">
          {/* STEP 1: Language Selection -> Automatically Generates AI Reviews! */}
          {step === 1 && (
            <div>
              <h2 className="text-lg font-bold text-ink">{copy.chooseLanguage}</h2>
              <p className="text-xs text-ink-muted mt-1 mb-4">{copy.chooseLanguageSub}</p>

              <div className="space-y-2.5">
                {(exp.languages || []).map((l) => {
                  const active = lang === l.code;
                  const badges = { en: 'EN', hi: 'हि', gu: 'ગુ' };
                  return (
                    <button
                      key={l.code}
                      type="button"
                      disabled={generating}
                      onClick={() => handleSelectLanguage(l.code)}
                      className={`w-full flex items-center justify-between rounded-2xl border px-4 py-3.5 transition-all disabled:opacity-75 ${
                        active
                          ? 'bg-ink text-white border-ink shadow-pill'
                          : 'bg-inset/60 text-ink border-border hover:bg-inset'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`h-9 w-9 rounded-xl flex items-center justify-center text-sm font-bold ${
                            active ? 'bg-white/15 text-white' : 'bg-white text-ink border border-border'
                          }`}
                        >
                          {badges[l.code] || l.code.toUpperCase()}
                        </span>
                        <div className="text-left">
                          <div className="text-sm font-bold">{l.nativeName}</div>
                          <div className={`text-[11px] ${active ? 'text-white/70' : 'text-ink-muted'}`}>
                            {l.name}
                          </div>
                        </div>
                      </div>
                      {active && generating ? (
                        <Loader2 className="h-4 w-4 animate-spin text-google-sun" />
                      ) : active ? (
                        <Check className="h-4 w-4 text-google-sun" />
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {generating && (
                <div className="mt-4 flex items-center justify-center gap-2 text-xs font-medium text-ink-muted">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-ink" />
                  <span>{copy.generatingTemplates}</span>
                </div>
              )}

              {stepError && <p className="text-xs text-google-red font-medium mt-3">{stepError}</p>}
            </div>
          )}

          {/* STEP 2: Auto AI-Generated Reviews (NO Service Page, NO Typing Required!) */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-ink flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-[#C28F00]" />
                  {copy.draftsHeading}
                </h2>
                <p className="text-xs text-ink-muted mt-1 leading-relaxed">{copy.draftsSub}</p>
              </div>

              {/* Optional One-Tap Experience Chips (Zero Typing!) */}
              <div className="rounded-2xl bg-inset/70 border border-border p-3.5">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-[11px] font-bold text-ink-secondary">{copy.quickTagsHeading}</span>
                  <button
                    type="button"
                    onClick={handleRegenerate}
                    disabled={generating}
                    className="inline-flex items-center gap-1 rounded-full bg-white border border-border px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-inset disabled:opacity-50 shrink-0"
                  >
                    <RefreshCw className={`h-3 w-3 ${generating ? 'animate-spin' : ''}`} />
                    {copy.regenerateButton}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(copy.quickTags || []).map((tag) => {
                    const active = selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        disabled={generating}
                        onClick={() => handleToggleTag(tag)}
                        className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all border ${
                          active
                            ? 'bg-ink text-white border-ink shadow-sm'
                            : 'bg-white text-ink-secondary border-border hover:border-ink/30'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* ALL 3 AI-Generated Reviews Visible Immediately */}
              <div className="space-y-2.5">
                {generating ? (
                  <div className="rounded-2xl border border-border bg-inset/50 py-10 flex flex-col items-center gap-2 text-ink-muted">
                    <Loader2 className="h-5 w-5 animate-spin text-ink" />
                    <span className="text-xs font-medium">{copy.generatingTemplates}</span>
                  </div>
                ) : (
                  drafts.map((d) => {
                    const active = selectedTone === d.tone;
                    const toneMeta = copy.tones[d.tone] || { title: d.tone, desc: '' };
                    const badgeCls = toneBadgeColor[d.tone] || 'bg-inset text-ink-secondary border-border';
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => handleSelectDraft(d)}
                        className={`w-full text-left rounded-2xl border p-4 transition-all ${
                          active
                            ? 'bg-white border-ink ring-1 ring-ink shadow-sm'
                            : 'bg-inset/45 border-border hover:bg-white hover:border-ink/30'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${badgeCls}`}>
                            {toneMeta.title}
                          </span>
                          <span
                            className={`h-5 w-5 rounded-full flex items-center justify-center border text-[10px] ${
                              active ? 'bg-ink text-white border-ink' : 'bg-white border-border text-transparent'
                            }`}
                          >
                            <Check className="h-3 w-3" />
                          </span>
                        </div>
                        <p className="text-sm text-ink leading-relaxed font-normal">{d.text}</p>
                      </button>
                    );
                  })
                )}
              </div>

              {aiMeta && (
                <div className="text-[10px] text-ink-muted bg-inset rounded-xl px-3 py-1.5">
                  {aiMeta.provider === 'OPENAI' ? copy.openaiNotice : copy.fallbackNotice}
                </div>
              )}

              {/* Optional Edit Box for the Selected Review */}
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                  {copy.selectedDraftLabel}
                </label>
                <textarea
                  rows={3}
                  value={editedText}
                  onChange={(e) => setEditedText(e.target.value)}
                  className="w-full rounded-2xl border border-border bg-inset/50 px-4 py-3 text-sm text-ink outline-none focus:bg-white focus:border-ink resize-none leading-relaxed"
                />
              </div>

              {/* Equal Access Transparency Banner */}
              <div className="flex items-start gap-2 rounded-2xl bg-[#E9F7EE] border border-[#C5E8D1] px-3.5 py-2.5 text-[11px] text-[#1D6B36] leading-relaxed">
                <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{copy.honestyNotice}</span>
              </div>

              {/* Primary Customer Actions — ALWAYS available regardless of rating */}
              <div className="space-y-2.5">
                {popupOpened && (
                  <div className="rounded-2xl bg-[#E9F7EE] border border-[#C5E8D1] px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold text-[#1D6B36]">
                    <Check className="h-4 w-4 shrink-0" />
                    <span>{copy.copiedAndOpening}</span>
                  </div>
                )}

                {stepError && (
                  <div className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]">
                    {stepError}
                  </div>
                )}

                {!hasDirectPopupLink && directReviewUrl && (
                  <div className="rounded-2xl bg-[#FEF8E3] border border-[#F3DF98] px-3.5 py-2.5 flex items-start gap-2 text-[11px] text-[#8A6500]">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>{copy.missingDirectLink}</span>
                  </div>
                )}

                <a
                  href={directReviewUrl || '#'}
                  target={directReviewUrl ? '_blank' : undefined}
                  rel={directReviewUrl ? 'noopener noreferrer' : undefined}
                  onClick={handleCopyAndOpenGoogle}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-ink text-white py-3.5 text-sm font-semibold hover:bg-ink/90 shadow-pill text-center"
                >
                  {copy.openGoogleButton} <ExternalLink className="h-4 w-4 shrink-0" />
                </a>

                <button
                  type="button"
                  onClick={handleCopy}
                  className={`w-full inline-flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold transition-all ${
                    copied
                      ? 'bg-google-green text-white'
                      : 'bg-inset border border-border text-ink hover:bg-border/60'
                  }`}
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? copy.copiedButton : copy.copyButton}
                </button>

                <p className="text-[11px] text-center text-ink-muted leading-relaxed px-2">
                  {copy.googleHint}
                </p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-ink-secondary hover:text-ink"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> {copy.backButton}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-ink-muted hover:text-ink"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> {copy.startOver}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Clean Footer */}
        <div className="flex flex-col items-center gap-1.5 py-2 text-center">
          <BrandLogo size={22} />
          <p className="text-[10px] font-medium text-ink-muted">{copy.poweredBy}</p>
        </div>
      </div>
    </div>
  );
}
