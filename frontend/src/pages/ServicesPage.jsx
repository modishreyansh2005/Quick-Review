import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Pencil, Trash2, Sparkles, Search, Tag, ArrowUpRight } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { Card, EmptyState, LoadingSpinner, Modal, ToggleSwitch } from '../components/UiPrimitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';

const TAG_STYLES = [
  { bg: 'bg-[#FEF8E3]', text: 'text-[#9A6E00]' },
  { bg: 'bg-[#EDF3FE]', text: 'text-google-blue' },
  { bg: 'bg-[#FFF1E8]', text: 'text-google-orange' },
  { bg: 'bg-[#E9F7EE]', text: 'text-google-green' },
  { bg: 'bg-[#EEF0FE]', text: 'text-brand-indigo' },
];

export function ServicesPage() {
  const { activeBusiness } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', categoryTag: 'Service', enabled: true });
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadServices = async () => {
    if (!activeBusiness?.id) return;
    setLoading(true);
    try {
      const list = await api.listServices(activeBusiness.id);
      setServices(list);
    } catch (err) {
      toast.error(err.message || 'Could not load services.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServices();
  }, [activeBusiness?.id]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      openCreate();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams]);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', description: '', categoryTag: 'Service', enabled: true });
    setModalOpen(true);
  };

  const openEdit = (svc) => {
    setEditing(svc);
    setForm({
      name: svc.name,
      description: svc.description || '',
      categoryTag: svc.categoryTag || 'Service',
      enabled: svc.enabled,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Please enter a service name.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.updateService(activeBusiness.id, editing.id, form);
        toast.success('Service updated.');
      } else {
        await api.createService(activeBusiness.id, form);
        toast.success('Service added.');
      }
      setModalOpen(false);
      await loadServices();
    } catch (err) {
      toast.error(err.message || 'Could not save service.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (svc, enabled) => {
    setServices((prev) => prev.map((s) => (s.id === svc.id ? { ...s, enabled } : s)));
    try {
      await api.toggleService(activeBusiness.id, svc.id, enabled);
      toast.success(enabled ? `${svc.name} enabled.` : `${svc.name} disabled.`);
    } catch (err) {
      setServices((prev) => prev.map((s) => (s.id === svc.id ? { ...s, enabled: !enabled } : s)));
      toast.error(err.message || 'Could not update service.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteService(activeBusiness.id, deleteTarget.id);
      toast.success('Service deleted.');
      setDeleteTarget(null);
      await loadServices();
    } catch (err) {
      toast.error(err.message || 'Could not delete service.');
    }
  };

  const categories = useMemo(() => {
    const map = {};
    services.forEach((s) => {
      const tag = s.categoryTag || 'General';
      map[tag] = (map[tag] || 0) + 1;
    });
    return Object.entries(map);
  }, [services]);

  const filtered = services.filter((s) => {
    const matchesTag = selectedTag === 'All' || (s.categoryTag || 'General') === selectedTag;
    const matchesQuery =
      !query.trim() ||
      s.name.toLowerCase().includes(query.toLowerCase()) ||
      (s.description || '').toLowerCase().includes(query.toLowerCase());
    return matchesTag && matchesQuery;
  });

  return (
    <AppShell>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-ink">Services</h1>
          <p className="text-sm text-ink-muted mt-1">
            Customers select a service when sharing feedback so AI drafts stay accurately grounded.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-full bg-ink text-white px-5 py-2.5 text-sm font-semibold hover:bg-ink/90 shadow-pill"
        >
          <Plus className="h-4 w-4" /> Add Service
        </button>
      </div>

      {/* Category Summary Tiles (matching reference Categories row!) */}
      {categories.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-ink-secondary">Categories</h2>
            {selectedTag !== 'All' && (
              <button
                type="button"
                onClick={() => setSelectedTag('All')}
                className="text-xs font-semibold text-google-blue hover:underline"
              >
                Show all ({services.length})
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {categories.map(([tag, count], idx) => {
              const style = TAG_STYLES[idx % TAG_STYLES.length];
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(active ? 'All' : tag)}
                  className={`text-left rounded-[22px] bg-white border p-4 shadow-card transition-all relative ${
                    active ? 'border-ink ring-1 ring-ink' : 'border-border hover:border-ink/25'
                  }`}
                >
                  <ArrowUpRight className="h-4 w-4 text-ink-muted/60 absolute top-3.5 right-3.5" />
                  <div className={`h-10 w-10 rounded-full ${style.bg} flex items-center justify-center mb-3`}>
                    <Tag className={`h-4 w-4 ${style.text}`} />
                  </div>
                  <div className="text-sm font-bold text-ink truncate">{tag}</div>
                  <div className="text-xs text-ink-muted mt-0.5">
                    {count} {count === 1 ? 'service' : 'services'}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Search & List Card (matching Devices list card in reference!) */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-base font-bold text-ink">All Services ({filtered.length})</h2>
          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search services..."
              className="w-full rounded-full border border-border bg-inset/70 pl-9 pr-4 py-2 text-sm outline-none focus:bg-white focus:border-ink"
            />
          </div>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading services..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Sparkles}
            title="No services found"
            description="Add the services or areas your customers visit most often."
            action={
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-1.5 rounded-full bg-ink text-white px-5 py-2 text-sm font-semibold"
              >
                <Plus className="h-4 w-4" /> Add first service
              </button>
            }
          />
        ) : (
          <div className="divide-y divide-border">
            {filtered.map((svc, idx) => {
              const style = TAG_STYLES[idx % TAG_STYLES.length];
              return (
                <div
                  key={svc.id}
                  className="py-3.5 flex items-center justify-between gap-4 hover:bg-inset/40 -mx-2 px-2 rounded-2xl transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div className={`h-10 w-10 rounded-full ${style.bg} flex items-center justify-center shrink-0`}>
                      <Sparkles className={`h-4 w-4 ${style.text}`} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-sm font-bold ${svc.enabled ? 'text-ink' : 'text-ink-muted line-through'}`}>
                          {svc.name}
                        </span>
                        {svc.categoryTag && (
                          <span className="rounded-full bg-inset border border-border px-2 py-0.5 text-[10px] font-semibold text-ink-muted">
                            {svc.categoryTag}
                          </span>
                        )}
                      </div>
                      {svc.description && (
                        <p className="text-xs text-ink-muted truncate mt-0.5">{svc.description}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(svc)}
                      className="h-8 w-8 rounded-full bg-inset hover:bg-border/70 flex items-center justify-center text-ink-secondary"
                      title="Edit service"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(svc)}
                      className="h-8 w-8 rounded-full bg-inset hover:bg-[#FEF2F2] hover:text-google-red flex items-center justify-center text-ink-secondary"
                      title="Delete service"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <ToggleSwitch
                      checked={svc.enabled}
                      onChange={(val) => handleToggle(svc, val)}
                      label={`Toggle ${svc.name}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Add / Edit Service Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Service' : 'Add Service'}
        subtitle="Services appear in the customer QR feedback screen."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Service Name *</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Specialty Coffee Bar"
              className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Category Tag</label>
            <input
              value={form.categoryTag}
              onChange={(e) => setForm({ ...form, categoryTag: e.target.value })}
              placeholder="e.g. Beverages, Dining, Core"
              className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Short description shown to customers..."
              className="w-full rounded-2xl border border-border bg-inset/60 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-ink resize-none"
            />
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-border">
            <span className="text-sm font-medium text-ink-secondary">Enabled on QR page</span>
            <ToggleSwitch
              checked={form.enabled}
              onChange={(v) => setForm({ ...form, enabled: v })}
              label="Service enabled"
            />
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
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Service'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Service?"
        maxWidth="max-w-sm"
      >
        <p className="text-sm text-ink-secondary">
          Are you sure you want to delete <strong>{deleteTarget?.name}</strong>? Historical feedback entries will stay safe.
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
            className="rounded-full bg-google-red text-white px-5 py-2 text-sm font-semibold hover:opacity-90"
          >
            Delete
          </button>
        </div>
      </Modal>
    </AppShell>
  );
}
