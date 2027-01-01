import React, { useCallback, useEffect, useState } from 'react';
import {
  ShieldCheck,
  UserPlus,
  RefreshCw,
  KeyRound,
  Trash2,
  Power,
  X,
  Activity,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { AdminShell } from './AdminShell';
import { apiRequest, relativeTime } from '../lib/api';
import { useStore } from '../context/StoreContext';
import type { AdminActivityLog, AdminProfile, AdminTypePreset } from '../types';

const MODULE_OPTIONS = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'kitchen', label: 'Kitchen' },
  { key: 'orders', label: 'Orders' },
  { key: 'products', label: 'Products & 3D' },
  { key: 'cms', label: 'CMS' },
  { key: 'notices', label: 'Notices' },
  { key: 'chat', label: 'Chats' },
];

export function AdminTeamPage() {
  const { showToast } = useStore();
  const [profiles, setProfiles] = useState<AdminProfile[]>([]);
  const [types, setTypes] = useState<AdminTypePreset[]>([]);
  const [logs, setLogs] = useState<AdminActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminProfile | null>(null);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [adminType, setAdminType] = useState('store_manager');
  const [shiftLabel, setShiftLabel] = useState('General Shift (9 AM - 6 PM)');
  const [modules, setModules] = useState<string[]>(['dashboard', 'kitchen', 'orders', 'products', 'cms', 'notices', 'chat']);
  const [notes, setNotes] = useState('');
  const [makeSuperAdmin, setMakeSuperAdmin] = useState(false);
  const [isActive, setIsActive] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, tRes, lRes] = await Promise.all([
        apiRequest<{ profiles: AdminProfile[] }>('/api/admin/profiles'),
        apiRequest<{ types: AdminTypePreset[] }>('/api/admin-types'),
        apiRequest<{ logs: AdminActivityLog[] }>('/api/admin/activity'),
      ]);
      setProfiles(pRes.profiles || []);
      setTypes(tRes.types || []);
      setLogs(lRes.logs || []);
    } catch (e: any) {
      showToast(e.message || 'Could not load admin team');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setPassword('');
    const preset = types[0];
    setAdminType(preset?.key || 'store_manager');
    setShiftLabel('General Shift (9 AM - 6 PM)');
    setModules(preset?.modules || ['dashboard', 'kitchen', 'orders', 'products', 'cms', 'notices', 'chat']);
    setNotes('');
    setMakeSuperAdmin(false);
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (p: AdminProfile) => {
    setEditing(p);
    setFullName(p.fullName);
    setEmail(p.email);
    setPhone(p.phone || '');
    setPassword('');
    setAdminType(p.adminType || 'store_manager');
    setShiftLabel(p.shiftLabel || 'General Shift');
    setModules(Array.isArray(p.modules) ? p.modules : []);
    setNotes(p.notes || '');
    setMakeSuperAdmin(Boolean(p.isSuperAdmin));
    setIsActive(Boolean(p.isActive));
    setModalOpen(true);
  };

  const onSelectType = (nextKey: string) => {
    setAdminType(nextKey);
    const preset = types.find((t) => t.key === nextKey);
    if (preset) setModules(preset.modules);
  };

  const toggleModule = (mod: string) => {
    setModules((prev) => (prev.includes(mod) ? prev.filter((m) => m !== mod) : [...prev, mod]));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) {
      showToast('Name and email are required.');
      return;
    }
    if (!editing && password.trim().length < 6) {
      showToast('Enter a password (minimum 6 characters) so this admin can log in.');
      return;
    }
    if (editing && password.trim() && password.trim().length < 6) {
      showToast('New password must be at least 6 characters.');
      return;
    }

    setSaving(true);
    try {
      const payload: Record<string, any> = {
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        adminType,
        shiftLabel: shiftLabel.trim(),
        modules,
        notes: notes.trim(),
        isActive,
        makeSuperAdmin,
      };
      if (password.trim()) payload.password = password.trim();

      if (editing) {
        await apiRequest(`/api/admin/profiles/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        showToast(password.trim() ? 'Admin updated & password saved!' : 'Admin updated!');
      } else {
        await apiRequest('/api/admin/profiles', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('New Admin created with login access!');
      }
      setModalOpen(false);
      await load();
    } catch (err: any) {
      showToast(err.message || 'Failed to save admin');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (p: AdminProfile) => {
    if (p.email.toLowerCase() === 'admin@bhojwadi.com') {
      showToast('Primary Super Admin cannot be disabled.');
      return;
    }
    try {
      await apiRequest(`/api/admin/profiles/${p.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !p.isActive }),
      });
      showToast(`${p.fullName} ${p.isActive ? 'disabled' : 'enabled'}.`);
      await load();
    } catch (err: any) {
      showToast(err.message || 'Failed to update status');
    }
  };

  const handleDelete = async (p: AdminProfile) => {
    if (p.email.toLowerCase() === 'admin@bhojwadi.com') return;
    if (!window.confirm(`Remove admin "${p.fullName}" (${p.email})? They will lose admin login access.`)) return;
    try {
      await apiRequest(`/api/admin/profiles/${p.id}`, { method: 'DELETE' });
      showToast('Admin removed.');
      await load();
    } catch (err: any) {
      showToast(err.message || 'Failed to remove admin');
    }
  };

  const activeCount = profiles.filter((p) => p.isActive).length;
  const loginReadyCount = profiles.filter((p) => p.hasLogin).length;
  const missingPassCount = profiles.length - loginReadyCount;

  return (
    <AdminShell
      title="Admins & Team Management"
      subtitle="Super Admin console: create new admin accounts with login passwords, assign roles & audit logs"
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={load}
            className="p-2 rounded-lg border border-outline-soft bg-white hover:bg-surface-low"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
          >
            <UserPlus className="w-4 h-4" />
            Create Admin
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            { label: 'Total Admin Staff', value: profiles.length, tone: 'text-ink' },
            { label: 'Login Ready', value: loginReadyCount, tone: 'text-success' },
            { label: 'Active Accounts', value: activeCount, tone: 'text-primary' },
            { label: 'Password Not Set', value: missingPassCount, tone: missingPassCount > 0 ? 'text-amber-700' : 'text-ink-subtle' },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-xl border border-outline-soft p-4 shadow-admin">
              <div className="text-[11px] font-bold uppercase text-ink-subtle">{s.label}</div>
              <div className={`font-price font-bold text-2xl mt-1 ${s.tone}`}>{s.value}</div>
            </div>
          ))}
        </div>

        {/* Admin List */}
        <div className="bg-white rounded-2xl border border-outline-soft shadow-admin overflow-hidden">
          <div className="p-5 border-b border-outline-soft flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-base text-ink flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-primary" />
                Admin Accounts
              </h2>
              <p className="text-xs text-ink-subtle">
                Every admin needs a password set to sign in at <code>/admin/login</code>
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-low text-[11px] font-bold uppercase text-ink-subtle">
                <tr>
                  <th className="px-5 py-3">Admin</th>
                  <th className="px-5 py-3">Role / Dept</th>
                  <th className="px-5 py-3">Modules</th>
                  <th className="px-5 py-3">Login Status</th>
                  <th className="px-5 py-3">Active</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-soft">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-ink-subtle text-sm">
                      Loading admin accounts…
                    </td>
                  </tr>
                ) : profiles.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-ink-subtle text-sm">
                      No admins yet. Click &ldquo;Create Admin&rdquo; to add one.
                    </td>
                  </tr>
                ) : (
                  profiles.map((p) => {
                    const isPrimary = p.email.toLowerCase() === 'admin@bhojwadi.com';
                    return (
                      <tr key={p.id} className="hover:bg-canvas transition">
                        <td className="px-5 py-3.5">
                          <div className="font-bold text-ink flex items-center gap-2">
                            {p.fullName}
                            {p.isSuperAdmin && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary text-white">
                                SUPER
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-ink-subtle">{p.email}</div>
                          {p.phone && <div className="text-[11px] text-ink-subtle">{p.phone}</div>}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="text-xs font-bold text-ink">{p.departmentLabel}</div>
                          <div className="text-[11px] text-ink-subtle">{p.shiftLabel}</div>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex flex-wrap gap-1 max-w-[220px]">
                            {(p.modules || []).map((m) => (
                              <span key={m} className="px-2 py-0.5 rounded bg-surface-low text-[10px] font-semibold text-ink-muted capitalize">
                                {m}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          {p.hasLogin ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-success-bg text-success-ink">
                              <CheckCircle2 className="w-3 h-3" />
                              Login Ready
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openEdit(p)}
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 hover:bg-amber-200 transition"
                            >
                              <AlertCircle className="w-3 h-3" />
                              Set Password
                            </button>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${p.isActive ? 'bg-success-bg text-success-ink' : 'bg-red-100 text-red-800'}`}>
                            {p.isActive ? 'Active' : 'Disabled'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEdit(p)}
                              className="px-2.5 py-1.5 rounded-lg border border-outline-soft bg-white hover:bg-surface-low text-xs font-semibold inline-flex items-center gap-1"
                              title="Edit / Set Password"
                            >
                              <KeyRound className="w-3.5 h-3.5 text-primary" />
                              Edit
                            </button>
                            {!isPrimary && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => toggleActive(p)}
                                  className="p-1.5 rounded-lg border border-outline-soft bg-white hover:bg-surface-low text-ink-muted"
                                  title={p.isActive ? 'Disable login' : 'Enable login'}
                                >
                                  <Power className={`w-3.5 h-3.5 ${p.isActive ? 'text-amber-600' : 'text-success'}`} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(p)}
                                  className="p-1.5 rounded-lg border border-outline-soft bg-white hover:bg-red-50 text-red-600"
                                  title="Remove admin"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Activity Logs */}
        <div className="bg-white rounded-2xl border border-outline-soft shadow-admin overflow-hidden">
          <div className="p-5 border-b border-outline-soft flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary" />
            <h2 className="font-display font-bold text-base text-ink">Recent Admin Activity</h2>
          </div>
          <div className="divide-y divide-outline-soft max-h-80 overflow-y-auto">
            {logs.length === 0 ? (
              <div className="p-6 text-center text-xs text-ink-subtle">No activity recorded yet.</div>
            ) : (
              logs.slice(0, 25).map((l) => (
                <div key={l.id} className="px-5 py-3 flex items-start justify-between gap-3 text-xs">
                  <div>
                    <span className="font-bold text-ink">{l.adminName}</span>
                    <span className="mx-1.5 text-ink-subtle">•</span>
                    <span className="font-semibold text-primary">{l.action}</span>
                    {l.details && <div className="text-ink-muted mt-0.5">{l.details}</div>}
                  </div>
                  <span className="text-[11px] text-ink-subtle shrink-0">{relativeTime(l.createdAt)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Create / Edit Admin Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[155] bg-black/55 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-outline-soft shadow-hover w-full max-w-lg max-h-[92vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-outline-soft flex items-center justify-between sticky top-0 bg-white z-10">
              <h3 className="font-display font-bold text-lg text-ink">
                {editing ? `Edit Admin — ${editing.fullName}` : 'Create New Admin Account'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg hover:bg-surface-low">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-[11px] font-bold text-ink-subtle block mb-1">Full Name *</label>
                  <input
                    required
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Suresh Verma"
                    className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-ink-subtle block mb-1">Phone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98250 XXXXX"
                    className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Login Email *</label>
                <input
                  required
                  type="email"
                  disabled={Boolean(editing)}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="staff@bhojwadi.com"
                  className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm disabled:opacity-60"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">
                  {editing ? (editing.hasLogin ? 'Reset Password (leave blank to keep current)' : 'Set Login Password *') : 'Login Password *'}
                </label>
                <input
                  type="password"
                  required={!editing || !editing.hasLogin}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-[11px] font-bold text-ink-subtle block mb-1">Admin Type / Department</label>
                  <select
                    value={adminType}
                    onChange={(e) => onSelectType(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                  >
                    {types.map((t) => (
                      <option key={t.key} value={t.key}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-ink-subtle block mb-1">Shift</label>
                  <input
                    type="text"
                    value={shiftLabel}
                    onChange={(e) => setShiftLabel(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-ink-subtle block mb-1.5">Allowed Modules</label>
                <div className="flex flex-wrap gap-2">
                  {MODULE_OPTIONS.map((m) => {
                    const checked = modules.includes(m.key);
                    return (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => toggleModule(m.key)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                          checked
                            ? 'bg-primary text-white border-primary'
                            : 'bg-canvas text-ink-muted border-outline-soft hover:border-primary/40'
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional responsibilities or shift notes…"
                  className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    disabled={editing?.email.toLowerCase() === 'admin@bhojwadi.com'}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="rounded text-primary"
                  />
                  Account Active
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={makeSuperAdmin}
                    disabled={editing?.email.toLowerCase() === 'admin@bhojwadi.com'}
                    onChange={(e) => setMakeSuperAdmin(e.target.checked)}
                    className="rounded text-primary"
                  />
                  Grant Super Admin access
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-outline-soft">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-outline-soft text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold disabled:opacity-60"
                >
                  {saving ? 'Saving…' : editing ? 'Save Changes' : 'Create Admin Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
