import React, { useState } from 'react';
import { X, Printer, MapPin, CheckCircle2, Truck, Package } from 'lucide-react';
import type { Order } from '../../types';
import { apiRequest, formatINR, resolveAssetUrl } from '../../lib/api';

interface OrderDetailModalProps {
  order: Order;
  onClose: () => void;
  onUpdated: (order: Order) => void;
}

const STATUSES: Order['status'][] = [
  'pending',
  'confirmed',
  'packed',
  'shipped',
  'delivered',
  'cancelled',
];

export function OrderDetailModal({ order, onClose, onUpdated }: OrderDetailModalProps) {
  const [status, setStatus] = useState<Order['status']>(order.status);
  const [trackingNumber, setTrackingNumber] = useState(order.trackingNumber || '');
  const [paymentStatus, setPaymentStatus] = useState(order.paymentStatus || 'Paid');
  const [adminNotes, setAdminNotes] = useState(order.adminNotes || '');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const res = await apiRequest(`/api/admin/orders/${order.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, trackingNumber, paymentStatus, adminNotes }),
      });
      onUpdated(res.order);
      onClose();
    } catch (e: any) {
      alert(e.message || 'Could not update order');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[140] bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-outline-soft shadow-hover w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-outline-soft flex items-center justify-between sticky top-0 bg-white z-10">
          <div>
            <h3 className="font-display font-bold text-lg text-ink flex items-center gap-2">
              Order <span className="font-price text-primary">{order.orderNumber}</span>
            </h3>
            <p className="text-xs text-ink-subtle">
              Placed {new Date(order.createdAt).toLocaleString('en-IN')}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print px-3 py-1.5 rounded-lg border border-outline-soft hover:bg-surface-low text-xs font-semibold flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Invoice
            </button>
            <button
              type="button"
              onClick={onClose}
              className="no-print p-2 rounded-lg hover:bg-surface-low text-ink-subtle"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {/* Customer & Shipping */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-surface-low border border-outline-soft">
              <div className="text-[11px] font-bold uppercase text-ink-subtle mb-1">Customer</div>
              <div className="font-bold text-ink">{order.customerName}</div>
              <div className="text-xs text-ink-muted mt-0.5">{order.customerPhone}</div>
              {order.customerEmail && (
                <div className="text-xs text-ink-muted">{order.customerEmail}</div>
              )}
            </div>
            <div className="p-4 rounded-xl bg-surface-low border border-outline-soft">
              <div className="text-[11px] font-bold uppercase text-ink-subtle mb-1 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-primary" /> Delivery Address
              </div>
              <div className="text-xs text-ink leading-relaxed">
                {order.shippingAddress}<br />
                {order.city} — <span className="font-price font-bold">{order.pincode}</span>
              </div>
              {order.latitude != null && order.longitude != null && (
                <a
                  href={`https://www.google.com/maps?q=${order.latitude},${order.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block mt-1.5 text-[11px] font-bold text-primary hover:underline"
                >
                  Open Pin in Google Maps →
                </a>
              )}
            </div>
          </div>

          {/* Items */}
          <div className="rounded-xl border border-outline-soft overflow-hidden">
            <div className="px-4 py-2.5 bg-surface-low text-xs font-bold uppercase text-ink-subtle flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5" /> Ordered Spices
            </div>
            <div className="divide-y divide-outline-soft">
              {order.items.map((item, idx) => (
                <div key={idx} className="px-4 py-3 flex items-center justify-between text-sm">
                  <div className="flex items-center gap-3">
                    {item.imageUrl && (
                      <img src={resolveAssetUrl(item.imageUrl)} alt="" className="w-10 h-10 rounded-md object-cover bg-surface-low" />
                    )}
                    <div>
                      <div className="font-bold text-ink">{item.name}</div>
                      <div className="text-xs text-ink-subtle">{item.variantLabel} × {item.qty}</div>
                    </div>
                  </div>
                  <div className="font-price font-bold text-ink">
                    {formatINR(item.price * item.qty)}
                  </div>
                </div>
              ))}
            </div>
            <div className="px-4 py-3 bg-canvas border-t border-outline-soft space-y-1 text-xs">
              <div className="flex justify-between text-ink-muted">
                <span>Subtotal</span>
                <span className="font-price">{formatINR(order.subtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-success">
                  <span>Discount {order.couponCode ? `(${order.couponCode})` : ''}</span>
                  <span className="font-price">- {formatINR(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-ink-muted">
                <span>Shipping</span>
                <span className="font-price">{order.shippingFee === 0 ? 'FREE' : formatINR(order.shippingFee)}</span>
              </div>
              <div className="flex justify-between font-bold text-sm text-ink pt-1 border-t border-outline-soft">
                <span>Total ({order.paymentMethod})</span>
                <span className="font-price text-primary">{formatINR(order.totalAmount)}</span>
              </div>
            </div>
          </div>

          {/* Workflow Controls */}
          <div className="no-print p-4 rounded-xl bg-primary-soft/20 border border-outline-variant/60 space-y-3">
            <div className="text-xs font-bold uppercase text-primary flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5" /> Update Order Workflow
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Order Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as Order['status'])}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-outline-soft text-sm capitalize"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Payment Status</label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-outline-soft text-sm"
                >
                  <option value="Paid">Paid</option>
                  <option value="Pending">Pending (COD)</option>
                  <option value="Refunded">Refunded</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Courier / AWB Tracking Number</label>
                <input
                  type="text"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="e.g. BLUEDART-8829104"
                  className="w-full px-3 py-2 rounded-lg bg-white border border-outline-soft text-sm font-price"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Internal Admin Notes</label>
                <textarea
                  rows={2}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Packing instructions, special gift wrap note…"
                  className="w-full px-3 py-2 rounded-lg bg-white border border-outline-soft text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-outline-soft bg-white text-xs font-semibold text-ink"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={save}
                className="px-5 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-60"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
