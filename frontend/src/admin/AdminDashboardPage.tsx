import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  Clock,
  CheckCircle2,
  Users,
  RefreshCw,
  Sliders,
  Search,
  Save,
  Box,
  Palette,
} from 'lucide-react';
import { AdminShell } from './AdminShell';
import { OrderDetailModal } from './dialogs/OrderDetailModal';
import { apiRequest, formatINR } from '../lib/api';
import type { AdminStats, Order, StoreSettings } from '../types';
import { useStore } from '../context/StoreContext';

const STATUS_BADGE: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-900',
  confirmed: 'bg-blue-100 text-blue-900',
  packed: 'bg-indigo-100 text-indigo-900',
  shipped: 'bg-teal-100 text-teal-900',
  delivered: 'bg-success-bg text-success-ink',
  cancelled: 'bg-red-100 text-red-900',
};

export function AdminDashboardPage() {
  const { refreshStore, showToast } = useStore();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, o, c] = await Promise.all([
        apiRequest<AdminStats>('/api/admin/stats'),
        apiRequest<{ orders: Order[] }>('/api/admin/orders'),
        apiRequest<{ settings: StoreSettings }>('/api/admin/content'),
      ]);
      setStats(s);
      setOrders(o.orders || []);
      setSettings(c.settings);
    } catch {}
  }, []);

  useEffect(() => {
    load();
    const onEvent = () => load();
    window.addEventListener('bhojwadi:order-updated', onEvent);
    window.addEventListener('bhojwadi:admin-event', onEvent);
    return () => {
      window.removeEventListener('bhojwadi:order-updated', onEvent);
      window.removeEventListener('bhojwadi:admin-event', onEvent);
    };
  }, [load]);

  const saveSettings = async () => {
    if (!settings) return;
    setSavingSettings(true);
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({ settings }),
      });
      await refreshStore();
      showToast('Store settings saved live!');
    } catch (e: any) {
      showToast(e.message || 'Could not save settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        o.city.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <AdminShell
      title="Dashboard"
      subtitle="Bhojwadi Masale revenue, orders, store controls & live activity at a glance"
      stats={stats}
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={load}
            className="p-2 rounded-lg border border-outline-soft bg-white hover:bg-surface-low text-ink-muted"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <Link
            to="/admin/products"
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-white text-xs font-bold hover:bg-primary-hover"
          >
            <Box className="w-3.5 h-3.5" />
            3D Studio
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        {/* 4 KPI Cards (Loan-App patterned aesthetic) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-outline-soft p-5 shadow-admin kpi-pattern-wave">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-ink-subtle">Total Revenue</span>
              <span className="w-9 h-9 rounded-xl bg-primary-soft text-primary flex items-center justify-center">
                <IndianRupee className="w-4 h-4" />
              </span>
            </div>
            <div className="font-price font-bold text-2xl text-ink mt-2">
              {formatINR(stats?.totalRevenue || 0)}
            </div>
            <div className="text-xs text-ink-subtle mt-1">{stats?.totalOrders || 0} total orders</div>
          </div>

          <div className="bg-white rounded-2xl border border-amber-200 p-5 shadow-admin kpi-pattern-amber">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-amber-900">Pending Orders</span>
              <span className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </span>
            </div>
            <div className="font-price font-bold text-2xl text-amber-950 mt-2">
              {stats?.pendingOrders || 0}
            </div>
            <div className="text-xs text-amber-800/80 mt-1">Ready to pack &amp; dispatch</div>
          </div>

          <div className="bg-white rounded-2xl border border-outline-soft p-5 shadow-admin kpi-pattern-green">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-ink-subtle">Delivered</span>
              <span className="w-9 h-9 rounded-xl bg-success-bg text-success flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </span>
            </div>
            <div className="font-price font-bold text-2xl text-ink mt-2">
              {stats?.deliveredOrders || 0}
            </div>
            <div className="text-xs text-ink-subtle mt-1">{stats?.shippedOrders || 0} in transit</div>
          </div>

          <div className="bg-white rounded-2xl border border-outline-soft p-5 shadow-admin kpi-pattern-wave">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-ink-subtle">Customers</span>
              <span className="w-9 h-9 rounded-xl bg-surface-low text-ink flex items-center justify-center">
                <Users className="w-4 h-4" />
              </span>
            </div>
            <div className="font-price font-bold text-2xl text-ink mt-2">
              {stats?.totalCustomers || 0}
            </div>
            <div className="text-xs text-success font-semibold mt-1">
              {stats?.onlineCustomers || 0} online right now
            </div>
          </div>
        </div>

        {/* Store Settings Card (mirroring LoanSettingsCard from E:\kartik\loan app) */}
        {settings && (
          <div className="bg-white rounded-2xl border border-outline-soft p-5 shadow-admin">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-primary-soft text-primary flex items-center justify-center">
                  <Sliders className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-base text-ink">
                    Live Store Settings
                  </h2>
                  <p className="text-xs text-ink-subtle">
                    Updates shipping threshold, GST, and announcement bar instantly across the website
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  to="/admin/cms"
                  className="px-3 py-1.5 rounded-lg border border-outline-soft text-xs font-semibold text-ink hover:bg-surface-low inline-flex items-center gap-1.5"
                >
                  <Palette className="w-3.5 h-3.5 text-primary" />
                  Edit All Website Text
                </Link>
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={saveSettings}
                  className="px-4 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingSettings ? 'Saving…' : 'Save Settings'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div>
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Free Delivery Min (₹)</label>
                <input
                  type="number"
                  value={settings.freeDeliveryMin}
                  onChange={(e) => setSettings({ ...settings, freeDeliveryMin: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm font-price"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Shipping Fee (₹)</label>
                <input
                  type="number"
                  value={settings.shippingFee}
                  onChange={(e) => setSettings({ ...settings, shippingFee: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm font-price"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">GST Rate (%)</label>
                <input
                  type="number"
                  value={settings.gstPercent}
                  onChange={(e) => setSettings({ ...settings, gstPercent: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm font-price"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Delivery Promise (Days)</label>
                <input
                  type="number"
                  value={settings.deliveryPromiseDays}
                  onChange={(e) => setSettings({ ...settings, deliveryPromiseDays: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm font-price"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-4">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-bold text-ink-subtle">Top Announcement Bar Text</label>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.announcementEnabled)}
                      onChange={(e) => setSettings({ ...settings, announcementEnabled: e.target.checked })}
                      className="rounded text-primary"
                    />
                    Show on website
                  </label>
                </div>
                <input
                  type="text"
                  value={settings.announcementText}
                  onChange={(e) => setSettings({ ...settings, announcementText: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {/* Recent Orders Table */}
        <div className="bg-white rounded-2xl border border-outline-soft shadow-admin overflow-hidden">
          <div className="p-5 border-b border-outline-soft flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-base text-ink">Recent Orders</h2>
              <p className="text-xs text-ink-subtle">Click any order row to view invoice, GPS pin &amp; update status</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search order #, name, city…"
                  className="pl-8 pr-3 py-1.5 rounded-lg border border-outline-soft bg-canvas text-xs w-52"
                />
              </div>
              {['all', 'pending', 'shipped', 'delivered'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition ${
                    statusFilter === st
                      ? 'bg-primary text-white'
                      : 'bg-surface-low text-ink-muted hover:text-ink'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-low text-[11px] font-bold uppercase text-ink-subtle">
                <tr>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">City</th>
                  <th className="px-5 py-3">Payment</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-soft">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-ink-subtle text-sm">
                      No matching orders found.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((o) => (
                    <tr
                      key={o.id}
                      onClick={() => setSelectedOrder(o)}
                      className="hover:bg-canvas cursor-pointer transition"
                    >
                      <td className="px-5 py-3.5 font-price font-bold text-primary text-xs">{o.orderNumber}</td>
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-ink">{o.customerName}</div>
                        <div className="text-xs text-ink-subtle">{o.customerPhone}</div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-ink-muted">{o.city}</td>
                      <td className="px-5 py-3.5 text-xs font-semibold text-ink">{o.paymentMethod}</td>
                      <td className="px-5 py-3.5 font-price font-bold text-ink">{formatINR(o.totalAmount)}</td>
                      <td className="px-5 py-3.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize ${STATUS_BADGE[o.status] || 'bg-surface-low'}`}>
                          {o.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onUpdated={() => {
            load();
            showToast('Order updated successfully.');
          }}
        />
      )}
    </AdminShell>
  );
}
