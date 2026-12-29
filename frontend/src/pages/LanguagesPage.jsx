import React, { useEffect, useState } from 'react';
import { Globe2, CheckCircle2 } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { Card, LoadingSpinner, ToggleSwitch } from '../components/UiPrimitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import { getCopy } from '../lib/translations';

const BADGE_COLORS = {
  en: { bg: 'bg-[#EDF3FE]', text: 'text-google-blue', badge: 'EN' },
  hi: { bg: 'bg-[#FFF1E8]', text: 'text-google-orange', badge: 'हि' },
  gu: { bg: 'bg-[#E9F7EE]', text: 'text-google-green', badge: 'ગુ' },
};

export function LanguagesPage() {
  const { activeBusiness, refreshBusinesses } = useAuth();
  const toast = useToast();

  const [languages, setLanguages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [previewLang, setPreviewLang] = useState('en');

  const loadLanguages = async () => {
    if (!activeBusiness?.id) return;
    setLoading(true);
    try {
      const list = await api.listLanguages(activeBusiness.id);
      setLanguages(list);
      const def = list.find((l) => l.isDefault);
      if (def) setPreviewLang(def.code);
    } catch (err) {
      toast.error(err.message || 'Could not load languages.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLanguages();
  }, [activeBusiness?.id]);

  const handleUpdate = async (code, payload) => {
    try {
      const updated = await api.updateLanguage(activeBusiness.id, code, payload);
      setLanguages(updated);
      await refreshBusinesses();
      toast.success('Language settings updated.');
    } catch (err) {
      toast.error(err.message || 'Could not update language.');
    }
  };

  const copy = getCopy(previewLang);

  return (
    <AppShell
      title="Languages"
      subtitle="Control which languages customers see after scanning your QR code and preview live translations."
    >
      {loading ? (
        <LoadingSpinner label="Loading languages..." />
      ) : (
        <div className="grid xl:grid-cols-12 gap-5">
          <div className="xl:col-span-6 space-y-4">
            {languages.map((lang) => {
              const style = BADGE_COLORS[lang.code] || BADGE_COLORS.en;
              return (
                <Card key={lang.code} className="p-5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className={`h-12 w-12 rounded-2xl ${style.bg} ${style.text} flex items-center justify-center text-base font-bold shrink-0`}>
                      {style.badge}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-bold text-ink">{lang.nativeName}</h3>
                        <span className="text-xs text-ink-muted">({lang.name})</span>
                        {lang.isDefault && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-ink text-white px-2 py-0.5 text-[10px] font-semibold">
                            <CheckCircle2 className="h-3 w-3" /> Default
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 flex items-center gap-2">
                        {!lang.isDefault && lang.enabled && (
                          <button
                            type="button"
                            onClick={() => handleUpdate(lang.code, { enabled: true, isDefault: true })}
                            className="text-xs font-semibold text-google-blue hover:underline"
                          >
                            Set as default
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setPreviewLang(lang.code)}
                          className="text-xs font-semibold text-ink-muted hover:text-ink"
                        >
                          Preview UI →
                        </button>
                      </div>
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={lang.enabled}
                    onChange={(enabled) => handleUpdate(lang.code, { enabled, isDefault: lang.isDefault })}
                    label={`Toggle ${lang.name}`}
                  />
                </Card>
              );
            })}
          </div>

          <div className="xl:col-span-6">
            <Card className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-full bg-inset flex items-center justify-center">
                    <Globe2 className="h-4 w-4 text-ink-secondary" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-ink">Customer Label Preview</h2>
                    <p className="text-xs text-ink-muted">Live translation used on the public QR screen</p>
                  </div>
                </div>
                <div className="inline-flex rounded-full bg-inset p-1 border border-border">
                  {languages.map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => setPreviewLang(l.code)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                        previewLang === l.code ? 'bg-ink text-white' : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {l.nativeName}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {[
                  { k: 'Language Prompt', v: copy.chooseLanguage },
                  { k: 'Service Prompt', v: copy.selectService },
                  { k: 'Feedback Heading', v: copy.shareFeedback },
                  { k: 'Generate Button', v: copy.generateButton },
                  { k: 'Rating Heading', v: copy.ratingHeading },
                  { k: 'Copy Button', v: copy.copyButton },
                  { k: 'Google Button', v: copy.openGoogleButton },
                  { k: 'Honesty Notice', v: copy.honestyNotice },
                ].map((row) => (
                  <div key={row.k} className="rounded-2xl bg-inset px-4 py-3">
                    <div className="text-[10px] font-bold uppercase tracking-wide text-ink-muted">{row.k}</div>
                    <div className="text-sm font-medium text-ink mt-0.5 leading-snug">{row.v}</div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
}
