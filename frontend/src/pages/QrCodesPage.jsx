import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  QrCode as QrIcon,
  Plus,
  Download,
  Copy,
  Check,
  ExternalLink,
  Trash2,
  MapPin,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { Card, EmptyState, LoadingSpinner, Modal, ToggleSwitch } from '../components/UiPrimitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';

function QrCardPreview({ url, label, code }) {
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    QRCode.toDataURL(url, {
      width: 260,
      margin: 2,
      color: { dark: '#18181B', light: '#FFFFFF' },
    })
      .then(setDataUrl)
      .catch(() => setDataUrl(''));
  }, [url]);

  const handleDownload = async () => {
    try {
      const pngUrl = await QRCode.toDataURL(url, {
        width: 1024,
        margin: 3,
        color: { dark: '#18181B', light: '#FFFFFF' },
      });
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `quick-review-${code.toLowerCase()}.png`;
      a.click();
    } catch {
      // handled gracefully
    }
  };

  return (
    <div className="flex flex-col items-center">
      <div className="bg-white rounded-2xl border border-border p-3 shadow-sm">
        {dataUrl ? (
          <img src={dataUrl} alt={`QR code for ${label}`} className="w-40 h-40 object-contain" />
        ) : (
          <div className="w-40 h-40 flex items-center justify-center bg-inset rounded-xl text-xs text-ink-muted">
            Generating...
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={handleDownload}
        className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-ink hover:text-google-blue transition-colors"
      >
        <Download className="h-3.5 w-3.5" /> Download PNG (HD)
      </button>
    </div>
  );
}

export function QrCodesPage() {
  const { activeBusiness, businesses } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [qrCodes, setQrCodes] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({
    businessId: '',
    label: '',
    locationHint: '',
    defaultLanguageCode: 'en',
    defaultServiceId: '',
  });

  const loadData = async () => {
    if (!activeBusiness?.id) return;
    setLoading(true);
    try {
      const [qrs, svcs] = await Promise.all([
        api.listQrCodes(activeBusiness.id),
        api.listServices(activeBusiness.id),
      ]);
      setQrCodes(qrs);
      setServices(svcs);
    } catch (err) {
      toast.error(err.message || 'Could not load QR codes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeBusiness?.id]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      openCreate();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams]);

  const openCreate = () => {
    setForm({
      businessId: activeBusiness?.id || '',
      label: '',
      locationHint: '',
      defaultLanguageCode: activeBusiness?.defaultLanguageCode || 'en',
      defaultServiceId: '',
    });
    setModalOpen(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.label.trim()) {
      toast.error('Please enter a label for this QR code.');
      return;
    }
    setSaving(true);
    try {
      await api.createQrCode({
        businessId: form.businessId || activeBusiness.id,
        label: form.label.trim(),
        locationHint: form.locationHint.trim() || null,
        defaultLanguageCode: form.defaultLanguageCode,
        defaultServiceId: form.defaultServiceId || null,
      });
      toast.success('Dynamic QR code generated!');
      setModalOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Could not generate QR code.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (qr, enabled) => {
    setQrCodes((prev) => prev.map((item) => (item.id === qr.id ? { ...item, enabled } : item)));
    try {
      await api.toggleQrCode(qr.id, enabled);
      toast.success(enabled ? `${qr.label} activated.` : `${qr.label} paused.`);
    } catch (err) {
      setQrCodes((prev) => prev.map((item) => (item.id === qr.id ? { ...item, enabled: !enabled } : item)));
      toast.error(err.message || 'Could not update QR code.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteQrCode(deleteTarget.id);
      toast.success('QR code deleted.');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Could not delete QR code.');
    }
  };

  const getPublicUrl = (qr) => `${window.location.origin}/r/${qr.code}`;

  const handleCopyLink = async (qr) => {
    const url = getPublicUrl(qr);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(qr.id);
      toast.success('QR link copied to clipboard.');
      setTimeout(() => setCopiedId(null), 2200);
    } catch {
      toast.error('Could not copy link.');
    }
  };

  return (
    <AppShell>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-ink">QR Codes</h1>
          <p className="text-sm text-ink-muted mt-1">
            Generate unique dynamic QR stands, download crisp PNGs, and track scans in real time.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-full bg-ink text-white px-5 py-2.5 text-sm font-semibold hover:bg-ink/90 shadow-pill"
        >
          <Plus className="h-4 w-4" /> Generate QR Code
        </button>
      </div>

      {loading ? (
        <Card className="p-8">
          <LoadingSpinner label="Loading QR codes..." />
        </Card>
      ) : qrCodes.length === 0 ? (
        <EmptyState
          icon={QrIcon}
          title="No QR codes yet"
          description="Create your first dynamic QR code to print for your counter, table tent, or takeaway bag."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 rounded-full bg-ink text-white px-5 py-2.5 text-sm font-semibold"
            >
              <Plus className="h-4 w-4" /> Create first QR Code
            </button>
          }
        />
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {qrCodes.map((qr) => {
            const liveUrl = getPublicUrl(qr);
            return (
              <Card key={qr.id} className={`p-5 flex flex-col justify-between transition-opacity ${!qr.enabled ? 'opacity-75' : ''}`}>
                <div>
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-ink truncate">{qr.label}</h3>
                      </div>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="rounded-full bg-inset border border-border px-2 py-0.5 text-[10px] font-bold tracking-wide text-ink-secondary">
                          {qr.code}
                        </span>
                        <span className="rounded-full bg-[#EDF3FE] px-2 py-0.5 text-[10px] font-bold uppercase text-google-blue">
                          {qr.defaultLanguageCode}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            qr.enabled
                              ? 'bg-[#E9F7EE] text-[#1D6B36]'
                              : 'bg-inset text-ink-muted'
                          }`}
                        >
                          {qr.enabled ? 'Active' : 'Paused'}
                        </span>
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={qr.enabled}
                      onChange={(val) => handleToggle(qr, val)}
                      label={`Toggle ${qr.label}`}
                    />
                  </div>

                  <div className="rounded-[20px] bg-inset/70 p-4 mb-4">
                    <QrCardPreview url={liveUrl} label={qr.label} code={qr.code} />
                  </div>

                  {qr.locationHint && (
                    <div className="flex items-center gap-1.5 text-xs text-ink-muted mb-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{qr.locationHint}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs bg-inset rounded-xl px-3 py-2 mb-4">
                    <span className="text-ink-muted font-medium">Total scans tracked</span>
                    <span className="font-bold text-ink tabular-nums">{qr.scanCount}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-border">
                  <button
                    type="button"
                    onClick={() => handleCopyLink(qr)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-inset hover:bg-border/70 px-3 py-2 text-xs font-semibold text-ink transition-colors"
                  >
                    {copiedId === qr.id ? <Check className="h-3.5 w-3.5 text-google-green" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedId === qr.id ? 'Copied' : 'Copy Link'}
                  </button>
                  <a
                    href={liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-ink text-white hover:bg-ink/90 px-3 py-2 text-xs font-semibold transition-colors"
                  >
                    Open <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(qr)}
                    className="h-8 w-8 rounded-full bg-inset hover:bg-[#FEF2F2] hover:text-google-red flex items-center justify-center text-ink-secondary shrink-0"
                    title="Delete QR code"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create QR Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Generate Dynamic QR Code"
        subtitle="Creates a unique scannable link tracked independently in analytics."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {businesses.length > 1 && (
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Business / Branch</label>
              <select
                value={form.businessId}
                onChange={(e) => setForm({ ...form, businessId: e.target.value })}
                className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
              >
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1.5">QR Code Label *</label>
            <input
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
              placeholder="e.g. Reception Desk Stand, Window Decal"
              className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Placement Note</label>
            <input
              value={form.locationHint}
              onChange={(e) => setForm({ ...form, locationHint: e.target.value })}
              placeholder="e.g. Next to card terminal"
              className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Default Language</label>
              <select
                value={form.defaultLanguageCode}
                onChange={(e) => setForm({ ...form, defaultLanguageCode: e.target.value })}
                className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
              >
                <option value="en">English</option>
                <option value="hi">हिन्दी (Hindi)</option>
                <option value="gu">ગુજરાતી (Gujarati)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Default Service (Optional)</label>
              <select
                value={form.defaultServiceId}
                onChange={(e) => setForm({ ...form, defaultServiceId: e.target.value })}
                className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
              >
                <option value="">None (Ask customer)</option>
                {services.filter((s) => s.enabled).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-full px-4 py-2 text-sm font-semibold text-ink-secondary hover:bg-inset"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-ink text-white px-5 py-2 text-sm font-semibold hover:bg-ink/90 disabled:opacity-60"
            >
              {saving ? 'Generating...' : 'Generate QR Code'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete QR Code?"
        maxWidth="max-w-sm"
      >
        <p className="text-sm text-ink-secondary">
          Deleting <strong>{deleteTarget?.label}</strong> ({deleteTarget?.code}) will stop printed links from working.
        </p>
        <div className="flex justify-end gap-2 mt-5">
          <button
            type="button"
            onClick={() => setDeleteTarget(null)}
            className="rounded-full px-4 py-2 text-sm font-semibold text-ink-secondary hover:bg-inset"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="rounded-full bg-google-red text-white px-5 py-2 text-sm font-semibold"
          >
            Delete
          </button>
        </div>
      </Modal>
    </AppShell>
  );
}
