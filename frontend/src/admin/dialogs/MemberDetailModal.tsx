import React, { useEffect, useState } from 'react';
import { X, MapPin, Video, Image as ImageIcon, Mic, Monitor, ShoppingBag } from 'lucide-react';
import type { AdminMember, Order } from '../../types';
import { apiRequest, formatINR, relativeTime } from '../../lib/api';

interface MemberDetailModalProps {
  member: AdminMember;
  onClose: () => void;
  onOpenLocation: (member: AdminMember) => void;
  onOpenLiveView: (member: AdminMember) => void;
  onOpenPhotos: (member: AdminMember) => void;
}

export function MemberDetailModal({
  member,
  onClose,
  onOpenLocation,
  onOpenLiveView,
  onOpenPhotos,
}: MemberDetailModalProps) {
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    apiRequest(`/api/admin/members/${member.id}/orders`)
      .then((d) => setOrders(d.orders || []))
      .catch(() => {});
  }, [member.id]);

  return (
    <div className="fixed inset-0 z-[140] bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-outline-soft shadow-hover w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="px-6 py-5 border-b border-outline-soft flex items-start justify-between gap-4 sticky top-0 bg-white z-10">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-primary text-white font-display font-extrabold text-2xl flex items-center justify-center shadow-sm">
              {member.fullName[0]?.toUpperCase()}
            </div>
            <div>
              <h3 className="font-display font-bold text-xl text-ink flex items-center gap-2">
                {member.fullName}
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${member.role === 'admin' ? 'bg-primary-soft text-primary' : 'bg-surface-low text-ink-muted'}`}>
                  {member.role}
                </span>
              </h3>
              <p className="text-xs text-ink-subtle mt-0.5">
                {member.phone || 'No phone'} • {member.email}
              </p>
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${member.isOnline ? 'bg-success-bg text-success-ink' : 'bg-surface-low text-ink-subtle'}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${member.isOnline ? 'bg-emerald-600' : 'bg-gray-400'}`} />
                  {member.isOnline ? 'Online now' : `Last seen ${relativeTime(member.lastSeenAt)}`}
                </span>
                <span className="text-[11px] font-semibold text-ink-muted">
                  {member.orderCount} Orders • <span className="font-price">{formatINR(member.totalSpent)}</span>
                </span>
              </div>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-surface-low text-ink-subtle">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Loan-App Style Action Cards (Live Location, Live View, Shared Photos) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <button
              type="button"
              onClick={() => onOpenLocation(member)}
              className="p-4 rounded-xl border border-outline-soft hover:border-primary/50 hover:bg-primary-soft/20 text-left transition group"
            >
              <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center mb-2.5 group-hover:scale-105 transition">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="font-display font-bold text-sm text-ink">Live Location</div>
              <div className="text-[11px] text-ink-subtle mt-0.5">
                {member.locationEnabled
                  ? 'Sharing ON — Ping GPS now'
                  : member.lastLocation
                  ? 'Last pin saved (live OFF)'
                  : 'User sharing OFF'}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenLiveView(member)}
              className="p-4 rounded-xl border border-outline-soft hover:border-primary/50 hover:bg-primary-soft/20 text-left transition group"
            >
              <div className="w-10 h-10 rounded-lg bg-primary-soft text-primary flex items-center justify-center mb-2.5 group-hover:scale-105 transition">
                <Monitor className="w-5 h-5" />
              </div>
              <div className="font-display font-bold text-sm text-ink">Screen &amp; Live View</div>
              <div className="text-[11px] text-ink-subtle mt-0.5">
                {member.cameraEnabled || member.micEnabled || member.screenEnabled
                  ? 'Ready — Camera / Mic / Screen'
                  : 'User toggles are OFF'}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenPhotos(member)}
              className="p-4 rounded-xl border border-outline-soft hover:border-primary/50 hover:bg-primary-soft/20 text-left transition group"
            >
              <div className="w-10 h-10 rounded-lg bg-success-bg text-success-ink flex items-center justify-center mb-2.5 group-hover:scale-105 transition">
                <ImageIcon className="w-5 h-5" />
              </div>
              <div className="font-display font-bold text-sm text-ink">Shared Photos</div>
              <div className="text-[11px] text-ink-subtle mt-0.5">
                {member.sharedPhotoCount} photo{member.sharedPhotoCount === 1 ? '' : 's'} uploaded
              </div>
            </button>
          </div>

          {/* Explicit Consent Toggle Status Strip */}
          <div className="p-4 rounded-xl bg-surface-low border border-outline-soft">
            <div className="text-[11px] font-bold uppercase text-ink-subtle mb-2.5">
              Member Consent Toggles (Controlled by Customer App)
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Camera', on: member.cameraEnabled, icon: Video },
                { label: 'Microphone', on: member.micEnabled, icon: Mic },
                { label: 'Screen', on: member.screenEnabled, icon: Monitor },
                { label: 'Location', on: member.locationEnabled, icon: MapPin },
                { label: 'Photos', on: member.photosEnabled, icon: ImageIcon },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <span
                    key={t.label}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                      t.on
                        ? 'bg-success-bg border-success/20 text-success-ink'
                        : 'bg-white border-outline-soft text-ink-subtle'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {t.label}: {t.on ? 'ON' : 'OFF'}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Address Info */}
          <div className="p-4 rounded-xl border border-outline-soft">
            <div className="text-[11px] font-bold uppercase text-ink-subtle mb-1">Saved Address</div>
            <div className="text-sm text-ink">
              {member.addressLine
                ? `${member.addressLine}, ${member.city} — ${member.pincode}`
                : 'No address saved yet.'}
            </div>
          </div>

          {/* Member Orders */}
          <div>
            <div className="text-xs font-bold uppercase text-ink-subtle mb-2 flex items-center gap-1.5">
              <ShoppingBag className="w-3.5 h-3.5" /> Order History ({orders.length})
            </div>
            {orders.length === 0 ? (
              <p className="text-xs text-ink-subtle bg-surface-low p-4 rounded-lg">No orders placed yet.</p>
            ) : (
              <div className="space-y-2">
                {orders.map((o) => (
                  <div key={o.id} className="px-4 py-3 rounded-lg border border-outline-soft flex items-center justify-between text-xs">
                    <div>
                      <span className="font-price font-bold text-ink">{o.orderNumber}</span>
                      <span className="text-ink-subtle ml-2 capitalize">• {o.status}</span>
                    </div>
                    <span className="font-price font-bold text-primary">{formatINR(o.totalAmount)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
