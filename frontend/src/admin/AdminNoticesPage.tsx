import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, Edit3, X } from 'lucide-react';
import { AdminShell } from './AdminShell';
import { apiRequest, relativeTime } from '../lib/api';
import type { Notice } from '../types';
import { useStore } from '../context/StoreContext';

const CATEGORIES = ['General', 'Harvest', 'Offer', 'Important', 'Event'];

export function AdminNoticesPage() {
  const { refreshStore, showToast } = useStore();
  const [notices, setNotices] = useState<Notice[]>([]);
  const [editing, setEditing] = useState<Partial<Notice> | null>(null);

  const load = useCallback(async () => {
    const res = await apiRequest<{ notices: Notice[] }>('/api/admin/notices');
    setNotices(res.notices || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    if (!editing?.title?.trim() || !editing?.message?.trim()) {
      showToast('Enter both title and message.');
      return;
    }
    if (editing.id) {
      await apiRequest(`/api/admin/notices/${editing.id}`, {
        method: 'PATCH',
        body: JSON.stringify(editing),
      });
      showToast('Notice updated!');
    } else {
      await apiRequest('/api/admin/notices', {
        method: 'POST',
        body: JSON.stringify(editing),
      });
      showToast('Notice published to website!');
    }
    setEditing(null);
    await load();
    await refreshStore();
  };

  const remove = async (id: number) => {
    if (!confirm('Delete this notice?')) return;
    await apiRequest(`/api/admin/notices/${id}`, { method: 'DELETE' });
    await load();
    await refreshStore();
    showToast('Notice deleted.');
  };

  return (
    <AdminShell
      title="Notices & Announcements"
      subtitle="Bulletins published live to the storefront and customer apps (mirroring loan app Notices)"
      actions={
        <button
          type="button"
          onClick={() => setEditing({ title: '', message: '', category: 'Harvest', isPublished: true })}
          className="px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> New Notice
        </button>
      }
    >
      <div className="space-y-3.5 max-w-4xl">
        {notices.map((n) => (
          <div key={n.id} className="bg-white rounded-2xl border border-outline-soft p-5 shadow-admin flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-secondary-soft text-secondary">
                  {n.category}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${n.isPublished ? 'bg-success-bg text-success-ink' : 'bg-surface-low text-ink-subtle'}`}>
                  {n.isPublished ? 'Published' : 'Draft'}
                </span>
                <span className="text-[11px] text-ink-subtle">{relativeTime(n.createdAt)}</span>
              </div>
              <h3 className="font-display font-bold text-lg text-ink">{n.title}</h3>
              <p className="text-sm text-ink-muted mt-1 leading-relaxed">{n.message}</p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setEditing({ ...n })}
                className="p-2 rounded-lg hover:bg-surface-low text-ink-muted"
              >
                <Edit3 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => remove(n.id)}
                className="p-2 rounded-lg hover:bg-red-50 text-ink-muted hover:text-red-600"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-[150] bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-outline-soft shadow-hover w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-ink">
                {editing.id ? 'Edit Notice' : 'Create Notice'}
              </h3>
              <button onClick={() => setEditing(null)} className="p-1.5 rounded-lg hover:bg-surface-low">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={editing.title || ''}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              placeholder="Notice headline…"
              className="w-full px-3.5 py-2.5 rounded-lg border border-outline-soft bg-canvas text-sm"
            />
            <textarea
              rows={4}
              value={editing.message || ''}
              onChange={(e) => setEditing({ ...editing, message: e.target.value })}
              placeholder="Write announcement details…"
              className="w-full px-3.5 py-2.5 rounded-lg border border-outline-soft bg-canvas text-sm"
            />
            <div className="flex items-center justify-between gap-3">
              <select
                value={editing.category || 'General'}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                className="px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
              >
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isPublished !== false}
                  onChange={(e) => setEditing({ ...editing, isPublished: e.target.checked })}
                  className="rounded text-primary"
                />
                Publish immediately
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-outline-soft text-xs font-semibold">
                Cancel
              </button>
              <button onClick={save} className="px-5 py-2 rounded-lg bg-primary text-white text-xs font-bold">
                Save Notice
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
