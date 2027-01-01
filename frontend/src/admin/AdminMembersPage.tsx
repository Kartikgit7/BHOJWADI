import React, { useEffect, useState, useCallback } from 'react';
import { Search, RefreshCw, MapPin, Video, Image as ImageIcon, Mic, Monitor } from 'lucide-react';
import { AdminShell } from './AdminShell';
import { MemberDetailModal } from './dialogs/MemberDetailModal';
import { MemberLocationModal } from './dialogs/MemberLocationModal';
import { LiveViewModal } from './dialogs/LiveViewModal';
import { MemberPhotosModal } from './dialogs/MemberPhotosModal';
import { apiRequest, formatINR, relativeTime } from '../lib/api';
import type { AdminMember } from '../types';

export function AdminMembersPage() {
  const [members, setMembers] = useState<AdminMember[]>([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<AdminMember | null>(null);
  const [locMember, setLocMember] = useState<AdminMember | null>(null);
  const [liveMember, setLiveMember] = useState<AdminMember | null>(null);
  const [photoMember, setPhotoMember] = useState<AdminMember | null>(null);

  const load = useCallback(async () => {
    const res = await apiRequest<{ members: AdminMember[] }>('/api/admin/members');
    setMembers(res.members || []);
  }, []);

  useEffect(() => {
    load();
    const onAdminEvent = () => load();
    window.addEventListener('bhojwadi:admin-event', onAdminEvent);
    return () => window.removeEventListener('bhojwadi:admin-event', onAdminEvent);
  }, [load]);

  const filtered = members.filter((m) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      m.fullName.toLowerCase().includes(q) ||
      m.email.toLowerCase().includes(q) ||
      m.phone.toLowerCase().includes(q) ||
      m.city.toLowerCase().includes(q)
    );
  });

  const onlineCount = members.filter((m) => m.isOnline).length;
  const liveReadyCount = members.filter((m) => m.cameraEnabled || m.micEnabled || m.screenEnabled).length;
  const locReadyCount = members.filter((m) => m.locationEnabled).length;

  return (
    <AdminShell
      title="Members & Live Support"
      subtitle="Tap any member to view orders, live location map, live camera/mic view & shared photos"
      actions={
        <button
          type="button"
          onClick={load}
          className="p-2 rounded-lg border border-outline-soft bg-white hover:bg-surface-low"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      }
    >
      <div className="space-y-5">
        {/* Summary Strip (mirroring admin_members_screen.dart) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            { label: 'Total Members', value: members.length, tone: 'text-ink' },
            { label: 'Online Right Now', value: onlineCount, tone: 'text-success' },
            { label: 'Location Sharing ON', value: locReadyCount, tone: 'text-amber-700' },
            { label: 'Cam / Mic Ready', value: liveReadyCount, tone: 'text-primary' },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-xl border border-outline-soft p-4 shadow-admin">
              <div className="text-[11px] font-bold uppercase text-ink-subtle">{s.label}</div>
              <div className={`font-price font-bold text-2xl mt-1 ${s.tone}`}>{s.value}</div>
            </div>
          ))}
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl border border-outline-soft shadow-admin overflow-hidden">
          <div className="p-5 border-b border-outline-soft flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display font-bold text-base text-ink">All Members</h2>
            <div className="relative">
              <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, phone, email, city…"
                className="pl-9 pr-3 py-2 rounded-lg border border-outline-soft bg-canvas text-xs w-64 sm:w-80"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-low text-[11px] font-bold uppercase text-ink-subtle">
                <tr>
                  <th className="px-5 py-3">Member</th>
                  <th className="px-5 py-3">Phone &amp; City</th>
                  <th className="px-5 py-3">Orders / Spent</th>
                  <th className="px-5 py-3">Consent Toggles</th>
                  <th className="px-5 py-3">Photos</th>
                  <th className="px-5 py-3">Presence</th>
                  <th className="px-5 py-3 text-right">Quick Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-soft">
                {filtered.map((m) => (
                  <tr
                    key={m.id}
                    onClick={() => setSelected(m)}
                    className="hover:bg-canvas cursor-pointer transition"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary-soft text-primary font-bold text-xs flex items-center justify-center shrink-0">
                          {m.fullName[0]?.toUpperCase()}
                        </div>
                        <div>
                          <div className="font-bold text-ink">{m.fullName}</div>
                          <div className="text-xs text-ink-subtle">{m.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-ink-muted">
                      <div>{m.phone || '—'}</div>
                      <div className="text-ink-subtle">{m.city || '—'}</div>
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      <div className="font-bold text-ink">{m.orderCount} orders</div>
                      <div className="font-price text-ink-subtle">{formatINR(m.totalSpent)}</div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <span className={`p-1.5 rounded-md ${m.cameraEnabled ? 'bg-success-bg text-success' : 'bg-surface-low text-ink-subtle/60'}`} title={`Camera ${m.cameraEnabled ? 'ON' : 'OFF'}`}>
                          <Video className="w-3.5 h-3.5" />
                        </span>
                        <span className={`p-1.5 rounded-md ${m.micEnabled ? 'bg-success-bg text-success' : 'bg-surface-low text-ink-subtle/60'}`} title={`Mic ${m.micEnabled ? 'ON' : 'OFF'}`}>
                          <Mic className="w-3.5 h-3.5" />
                        </span>
                        <span className={`p-1.5 rounded-md ${m.screenEnabled ? 'bg-indigo-100 text-indigo-700' : 'bg-surface-low text-ink-subtle/60'}`} title={`Screen ${m.screenEnabled ? 'ON' : 'OFF'}`}>
                          <Monitor className="w-3.5 h-3.5" />
                        </span>
                        <span className={`p-1.5 rounded-md ${m.locationEnabled ? 'bg-success-bg text-success' : 'bg-surface-low text-ink-subtle/60'}`} title={`Location ${m.locationEnabled ? 'ON' : 'OFF'}`}>
                          <MapPin className="w-3.5 h-3.5" />
                        </span>
                        <span className={`p-1.5 rounded-md ${m.photosEnabled ? 'bg-success-bg text-success' : 'bg-surface-low text-ink-subtle/60'}`} title={`Photos ${m.photosEnabled ? 'ON' : 'OFF'}`}>
                          <ImageIcon className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-price text-xs text-ink-muted">{m.sharedPhotoCount}</td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${m.isOnline ? 'bg-success-bg text-success-ink' : 'bg-surface-low text-ink-subtle'}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${m.isOnline ? 'bg-emerald-600' : 'bg-gray-400'}`} />
                        {m.isOnline ? 'Online' : relativeTime(m.lastSeenAt)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setLocMember(m)}
                          className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800"
                          title="Open Location Map"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setLiveMember(m)}
                          className="p-1.5 rounded-lg bg-primary-soft/60 hover:bg-primary-soft border border-primary/20 text-primary"
                          title="Open Screen / Live View"
                        >
                          <Monitor className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPhotoMember(m)}
                          className="p-1.5 rounded-lg bg-surface-low hover:bg-gray-200 border border-outline-soft text-ink-muted"
                          title="Open Shared Photos"
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {selected && (
        <MemberDetailModal
          member={selected}
          onClose={() => setSelected(null)}
          onOpenLocation={(m) => {
            setSelected(null);
            setLocMember(m);
          }}
          onOpenLiveView={(m) => {
            setSelected(null);
            setLiveMember(m);
          }}
          onOpenPhotos={(m) => {
            setSelected(null);
            setPhotoMember(m);
          }}
        />
      )}

      {locMember && <MemberLocationModal member={locMember} onClose={() => setLocMember(null)} />}
      {liveMember && <LiveViewModal member={liveMember} onClose={() => setLiveMember(null)} />}
      {photoMember && <MemberPhotosModal member={photoMember} onClose={() => setPhotoMember(null)} />}
    </AdminShell>
  );
}
