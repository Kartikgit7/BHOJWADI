import React, { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapPin,
  Monitor,
  Video,
  Mic,
  Image as ImageIcon,
  RefreshCw,
  Crosshair,
  ExternalLink,
  Search,
} from 'lucide-react';
import { AdminShell } from './AdminShell';
import { MemberLocationModal } from './dialogs/MemberLocationModal';
import { LiveViewModal } from './dialogs/LiveViewModal';
import { MemberPhotosModal } from './dialogs/MemberPhotosModal';
import { apiRequest, relativeTime } from '../lib/api';
import type { AdminMember } from '../types';

export function AdminLocationsPage() {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [members, setMembers] = useState<AdminMember[]>([]);
  const [search, setSearch] = useState('');
  const [locMember, setLocMember] = useState<AdminMember | null>(null);
  const [liveMember, setLiveMember] = useState<AdminMember | null>(null);
  const [photoMember, setPhotoMember] = useState<AdminMember | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<{ members: AdminMember[] }>('/api/admin/locations');
      setMembers(res.members || []);
    } catch {
      const res = await apiRequest<{ members: AdminMember[] }>('/api/admin/members');
      setMembers((res.members || []).filter((m) => m.role === 'customer'));
    }
  }, []);

  useEffect(() => {
    load();
    const onEvent = () => load();
    window.addEventListener('bhojwadi:admin-event', onEvent);
    return () => window.removeEventListener('bhojwadi:admin-event', onEvent);
  }, [load]);

  const pinnedMembers = members.filter((m) => m.lastLocation);

  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (!mapRef.current) {
      mapRef.current = L.map(mapContainerRef.current).setView([22.5, 75.5], 5);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
      }).addTo(mapRef.current);
      layerGroupRef.current = L.layerGroup().addTo(mapRef.current);
    }

    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    const coords: Array<[number, number]> = [];
    for (const m of pinnedMembers) {
      if (!m.lastLocation) continue;
      const lat = m.lastLocation.latitude;
      const lng = m.lastLocation.longitude;
      coords.push([lat, lng]);
      const marker = L.circleMarker([lat, lng], {
        radius: 9,
        fillColor: m.locationEnabled ? '#16A34A' : '#962305',
        color: '#FFFFFF',
        weight: 2.5,
        fillOpacity: 0.95,
      });
      marker.bindPopup(
        `<div style="font-family:sans-serif;min-width:150px">
          <strong>${m.fullName}</strong><br/>
          <span style="font-size:11px;color:#555">${m.city || ''} ${m.lastLocation.source === 'order_pin' ? '• Order Pin' : '• Live GPS'}</span><br/>
          <span style="font-size:11px;color:${m.locationEnabled ? '#15803d' : '#b45309'}">${m.locationEnabled ? 'Live Sharing ON' : 'Live Sharing OFF'}</span>
        </div>`
      );
      marker.on('click', () => setLocMember(m));
      marker.addTo(group);
    }

    if (coords.length > 0 && mapRef.current) {
      mapRef.current.fitBounds(L.latLngBounds(coords), { padding: [40, 40], maxZoom: 12 });
    }
    setTimeout(() => mapRef.current?.invalidateSize(), 150);
  }, [pinnedMembers.length, members]);

  useEffect(() => {
    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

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

  const liveLocOn = members.filter((m) => m.locationEnabled).length;
  const screenOn = members.filter((m) => m.screenEnabled).length;
  const camMicOn = members.filter((m) => m.cameraEnabled || m.micEnabled).length;

  return (
    <AdminShell
      title="Locations, Screen & Live Support"
      subtitle="All customer GPS pins, order delivery locations, camera/mic & screen sharing controls in one place"
      actions={
        <button
          type="button"
          onClick={load}
          className="p-2 rounded-lg border border-outline-soft bg-white hover:bg-surface-low"
          title="Refresh"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      }
    >
      <div className="space-y-5">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            { label: 'Saved GPS / Order Pins', value: pinnedMembers.length, tone: 'text-ink' },
            { label: 'Live Location ON', value: liveLocOn, tone: 'text-success' },
            { label: 'Screen Share ON', value: screenOn, tone: 'text-indigo-700' },
            { label: 'Camera / Mic ON', value: camMicOn, tone: 'text-primary' },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-xl border border-outline-soft p-4 shadow-admin">
              <div className="text-[11px] font-bold uppercase text-ink-subtle">{s.label}</div>
              <div className={`font-price font-bold text-2xl mt-1 ${s.tone}`}>{s.value}</div>
            </div>
          ))}
        </div>

        {/* All Pins Overview Map */}
        <div className="bg-white rounded-2xl border border-outline-soft shadow-admin overflow-hidden">
          <div className="px-5 py-3.5 border-b border-outline-soft flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-primary" />
              <h2 className="font-display font-bold text-base text-ink">Customer Locations Map</h2>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-semibold text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> Live Sharing ON
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#962305]" /> Saved Order / Last Pin
              </span>
            </div>
          </div>
          <div ref={mapContainerRef} className="w-full h-72 md:h-80 bg-surface-low z-0" />
          <div className="px-5 py-2.5 bg-amber-50/70 border-t border-amber-200/70 text-[11px] text-amber-900">
            Live GPS, Camera, Mic &amp; Screen Share work strictly when the customer turns them <strong>ON</strong> in{' '}
            <strong>Account → Privacy &amp; Live Support</strong>. Saved checkout delivery pins appear automatically.
          </div>
        </div>

        {/* Member Controls Table */}
        <div className="bg-white rounded-2xl border border-outline-soft shadow-admin overflow-hidden">
          <div className="p-5 border-b border-outline-soft flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display font-bold text-base text-ink">Location &amp; Screen Controls per Member</h2>
            <div className="relative">
              <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer, city, phone…"
                className="pl-9 pr-3 py-2 rounded-lg border border-outline-soft bg-canvas text-xs w-64"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-low text-[11px] font-bold uppercase text-ink-subtle">
                <tr>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Last Pin</th>
                  <th className="px-5 py-3">Toggles (Loc / Cam / Mic / Screen / Photo)</th>
                  <th className="px-5 py-3 text-right">Quick Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-soft">
                {filtered.map((m) => (
                  <tr key={m.id} className="hover:bg-canvas transition">
                    <td className="px-5 py-3.5">
                      <div className="font-bold text-ink flex items-center gap-2">
                        {m.fullName}
                        <span className={`w-2 h-2 rounded-full ${m.isOnline ? 'bg-emerald-500' : 'bg-gray-300'}`} />
                      </div>
                      <div className="text-xs text-ink-subtle">{m.city || '—'} • {m.phone || m.email}</div>
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      {m.lastLocation ? (
                        <div>
                          <div className="font-price font-bold text-ink">
                            {m.lastLocation.latitude.toFixed(4)}, {m.lastLocation.longitude.toFixed(4)}
                          </div>
                          <div className="text-[11px] text-ink-subtle">
                            {m.lastLocation.source === 'order_pin' ? 'Checkout Pin' : 'GPS'} • {relativeTime(m.lastLocation.updatedAt)}
                          </div>
                        </div>
                      ) : (
                        <span className="text-ink-subtle">No pin yet</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <span className={`p-1.5 rounded-md ${m.locationEnabled ? 'bg-success-bg text-success' : 'bg-surface-low text-ink-subtle/60'}`} title={`Location ${m.locationEnabled ? 'ON' : 'OFF'}`}>
                          <MapPin className="w-3.5 h-3.5" />
                        </span>
                        <span className={`p-1.5 rounded-md ${m.cameraEnabled ? 'bg-success-bg text-success' : 'bg-surface-low text-ink-subtle/60'}`} title={`Camera ${m.cameraEnabled ? 'ON' : 'OFF'}`}>
                          <Video className="w-3.5 h-3.5" />
                        </span>
                        <span className={`p-1.5 rounded-md ${m.micEnabled ? 'bg-success-bg text-success' : 'bg-surface-low text-ink-subtle/60'}`} title={`Mic ${m.micEnabled ? 'ON' : 'OFF'}`}>
                          <Mic className="w-3.5 h-3.5" />
                        </span>
                        <span className={`p-1.5 rounded-md ${m.screenEnabled ? 'bg-indigo-100 text-indigo-700' : 'bg-surface-low text-ink-subtle/60'}`} title={`Screen ${m.screenEnabled ? 'ON' : 'OFF'}`}>
                          <Monitor className="w-3.5 h-3.5" />
                        </span>
                        <span className={`p-1.5 rounded-md ${m.photosEnabled ? 'bg-success-bg text-success' : 'bg-surface-low text-ink-subtle/60'}`} title={`Photos ${m.photosEnabled ? 'ON' : 'OFF'}`}>
                          <ImageIcon className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => setLocMember(m)}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold inline-flex items-center gap-1"
                        >
                          <Crosshair className="w-3.5 h-3.5" />
                          Location
                        </button>
                        <button
                          type="button"
                          onClick={() => setLiveMember(m)}
                          className="px-2.5 py-1.5 rounded-lg bg-primary-soft/60 hover:bg-primary-soft border border-primary/20 text-primary text-xs font-bold inline-flex items-center gap-1"
                        >
                          <Monitor className="w-3.5 h-3.5" />
                          Screen / Live
                        </button>
                        <button
                          type="button"
                          onClick={() => setPhotoMember(m)}
                          className="px-2.5 py-1.5 rounded-lg bg-surface-low hover:bg-gray-200 border border-outline-soft text-ink text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                          {m.sharedPhotoCount}
                        </button>
                        {m.lastLocation && (
                          <a
                            href={`https://www.google.com/maps?q=${m.lastLocation.latitude},${m.lastLocation.longitude}`}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded-lg border border-outline-soft hover:bg-surface-low text-ink-muted"
                            title="Open in Google Maps"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {locMember && <MemberLocationModal member={locMember} onClose={() => setLocMember(null)} />}
      {liveMember && <LiveViewModal member={liveMember} onClose={() => setLiveMember(null)} />}
      {photoMember && <MemberPhotosModal member={photoMember} onClose={() => setPhotoMember(null)} />}
    </AdminShell>
  );
}
