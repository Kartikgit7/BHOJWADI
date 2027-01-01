import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Box,
  Palette,
  ShoppingBag,
  Users,
  Megaphone,
  MessageSquare,
  LogOut,
  Calendar,
  ExternalLink,
  Flame,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import type { AdminStats } from '../types';

interface AdminShellProps {
  title: string;
  subtitle: string;
  stats?: AdminStats | null;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function AdminShell({ title, subtitle, stats, actions, children }: AdminShellProps) {
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const { content } = useStore();
  const navigate = useNavigate();

  const isSuperAdmin =
    Boolean(user?.isSuperAdmin) ||
    user?.role === 'superadmin' ||
    user?.email?.toLowerCase() === 'admin@bhojwadi.com';

  const navItems = [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
    { to: '/admin/orders', label: 'Orders', icon: ShoppingBag, badge: stats?.pendingOrders, badgeTone: 'amber' },
    { to: '/admin/products', label: 'Products & 3D', icon: Box },
    { to: '/admin/cms', label: 'Website Text & Icons', icon: Palette },
    { to: '/admin/members', label: 'Members & Live', icon: Users },
    { to: '/admin/locations', label: 'Locations & Screen', icon: MapPin },
    ...(isSuperAdmin ? [{ to: '/admin/admins', label: 'Admins & Team', icon: ShieldCheck }] : []),
    { to: '/admin/notices', label: 'Notices', icon: Megaphone },
    { to: '/admin/chats', label: 'Secure Chats', icon: MessageSquare, badge: stats?.unreadChats, badgeTone: 'red' },
  ];

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  return (
    <div className="min-h-screen bg-[#F5F2EE] flex flex-col lg:flex-row">
      {/* Desktop Dark Heritage Sidebar (inspired by E:\kartik\loan app\admin_panel) */}
      <aside className="hidden lg:flex w-[256px] shrink-0 flex-col bg-gradient-to-b from-[#1D1714] via-[#2A1D18] to-[#3B2118] text-white sticky top-0 h-screen px-3.5 py-5">
        {/* Brand */}
        <Link to="/admin" className="flex items-center gap-3 px-2 mb-7">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#D98218] to-[#962305] flex items-center justify-center shadow-lg">
            <Flame className="w-5 h-5 text-white" />
          </div>
          <div className="leading-tight min-w-0">
            <div className="font-display font-bold text-[15px] text-white truncate">
              {content?.brand.name || 'Bhojwadi Masale'}
            </div>
            <div className="text-[9.5px] font-bold tracking-[1.4px] text-[#C8B8B0] uppercase">
              {isSuperAdmin ? 'Super Admin Console' : 'Admin Console'}
            </div>
          </div>
        </Link>

        <div className="text-[9.5px] font-bold tracking-[1.4px] text-white/40 px-3 mb-2">
          MAIN MENU
        </div>

        <nav className="space-y-1 flex-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === '/admin' || pathname === '/admin/'
              : pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-2.5 px-2.5 py-2.5 rounded-xl text-[13px] transition ${
                  active
                    ? 'bg-white/15 text-white font-bold border border-white/10'
                    : 'text-[#C8B8B0] hover:bg-white/5 hover:text-white font-medium'
                }`}
              >
                {active && <span className="w-1 h-4 rounded-full bg-accent -ml-1 mr-0.5" />}
                <span
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    active ? 'bg-white/15 text-white' : 'bg-white/5 text-[#C8B8B0]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span className="flex-1 truncate">{item.label}</span>
                {item.badge != null && item.badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold font-price ${
                      item.badgeTone === 'red'
                        ? 'bg-red-500 text-white'
                        : 'bg-amber-400 text-[#2A1D18]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2 pt-3 border-t border-white/10">
          <Link
            to="/"
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-amber-200 hover:bg-white/10 transition"
          >
            <ExternalLink className="w-4 h-4" />
            View Live Storefront
          </Link>

          <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center text-xs font-bold shrink-0">
              {user?.fullName?.[0]?.toUpperCase() || 'A'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white truncate">
                {user?.fullName || 'Administrator'}
              </div>
              <div className="text-[10px] text-[#C8B8B0] truncate">{user?.email}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#C8B8B0] hover:text-white hover:bg-white/5 transition"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile / Tablet Top Navigation Bar */}
      <div className="lg:hidden bg-gradient-to-r from-[#1D1714] to-[#3B2118] text-white sticky top-0 z-40 safe-top">
        <div className="px-4 py-2.5 flex items-center justify-between border-b border-white/10">
          <Link to="/admin" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#D98218] to-[#962305] flex items-center justify-center">
              <Flame className="w-4 h-4" />
            </div>
            <span className="font-display font-bold text-sm">Bhojwadi Admin</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/" className="text-[11px] font-semibold text-amber-200 px-2 py-1 rounded bg-white/10">
              Store
            </Link>
            <button onClick={handleLogout} className="p-1.5 rounded hover:bg-white/10 text-[#C8B8B0]">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="flex gap-1 overflow-x-auto no-scrollbar px-2 py-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === '/admin' || pathname === '/admin/'
              : pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  active ? 'bg-white/15 text-white' : 'text-[#C8B8B0]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-outline-soft px-4 md:px-7 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-1 h-9 rounded-full bg-gradient-to-b from-primary to-accent shrink-0" />
            <div className="min-w-0">
              <h1 className="font-display font-bold text-lg md:text-[21px] text-ink leading-tight truncate">
                {title}
              </h1>
              <p className="text-xs text-ink-subtle truncate">{subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-low border border-outline-soft text-xs font-semibold text-ink-muted">
              <Calendar className="w-3.5 h-3.5" />
              {today}
            </div>
            {actions}
          </div>
        </header>

        <div className="p-4 md:p-6 flex-1">{children}</div>
      </div>
    </div>
  );
}
