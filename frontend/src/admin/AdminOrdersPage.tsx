import React, { useEffect, useState, useCallback } from 'react';
import { Search, RefreshCw } from 'lucide-react';
import { AdminShell } from './AdminShell';
import { OrderDetailModal } from './dialogs/OrderDetailModal';
import { apiRequest, formatINR } from '../lib/api';
import type { Order } from '../types';
import { useStore } from '../context/StoreContext';

const STATUS_BADGE: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-900',
  confirmed: 'bg-blue-100 text-blue-900',
  packed: 'bg-indigo-100 text-indigo-900',
  shipped: 'bg-teal-100 text-teal-900',
  delivered: 'bg-success-bg text-success-ink',
  cancelled: 'bg-red-100 text-red-900',
};

export function AdminOrdersPage() {
  const { showToast } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Order | null>(null);

  const load = useCallback(async () => {
    const res = await apiRequest<{ orders: Order[] }>('/api/admin/orders');
    setOrders(res.orders || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.city.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <AdminShell
      title="Orders Management"
      subtitle="Track fulfillment, assign courier AWB numbers & print invoices"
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
      <div className="bg-white rounded-2xl border border-outline-soft shadow-admin overflow-hidden">
        <div className="p-5 border-b border-outline-soft flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {['all', 'pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition ${
                  statusFilter === s
                    ? 'bg-primary text-white'
                    : 'bg-surface-low text-ink-muted hover:text-ink'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search orders…"
              className="pl-8 pr-3 py-1.5 rounded-lg border border-outline-soft bg-canvas text-xs w-56"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-low text-[11px] font-bold uppercase text-ink-subtle">
              <tr>
                <th className="px-5 py-3">Order ID</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Items</th>
                <th className="px-5 py-3">Total</th>
                <th className="px-5 py-3">Tracking</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-soft">
              {filtered.map((o) => (
                <tr
                  key={o.id}
                  onClick={() => setSelected(o)}
                  className="hover:bg-canvas cursor-pointer transition"
                >
                  <td className="px-5 py-3.5 font-price font-bold text-primary text-xs">{o.orderNumber}</td>
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-ink">{o.customerName}</div>
                    <div className="text-xs text-ink-subtle">{o.city}, {o.pincode}</div>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-ink-muted">{o.items.length} item(s)</td>
                  <td className="px-5 py-3.5 font-price font-bold text-ink">{formatINR(o.totalAmount)}</td>
                  <td className="px-5 py-3.5 font-price text-xs text-ink-subtle">{o.trackingNumber || '—'}</td>
                  <td className="px-5 py-3.5">
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize ${STATUS_BADGE[o.status]}`}>
                      {o.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <OrderDetailModal
          order={selected}
          onClose={() => setSelected(null)}
          onUpdated={() => {
            load();
            showToast('Order updated.');
          }}
        />
      )}
    </AdminShell>
  );
}
