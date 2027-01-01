import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AdminLoginPage } from './AdminLoginPage';
import { AdminDashboardPage } from './AdminDashboardPage';
import { AdminProductsPage } from './AdminProductsPage';
import { AdminCmsPage } from './AdminCmsPage';
import { AdminOrdersPage } from './AdminOrdersPage';
import { AdminMembersPage } from './AdminMembersPage';
import { AdminLocationsPage } from './AdminLocationsPage';
import { AdminTeamPage } from './AdminTeamPage';
import { AdminNoticesPage } from './AdminNoticesPage';
import { AdminChatsPage } from './AdminChatsPage';

function isAdminUser(user: { role?: string } | null) {
  return Boolean(user && (user.role === 'admin' || user.role === 'superadmin'));
}

function AdminGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F2EE] text-ink-subtle text-sm">
        Checking administrator session…
      </div>
    );
  }
  if (!isAdminUser(user)) {
    return <Navigate to="/admin/login" replace />;
  }
  return <>{children}</>;
}

function SuperAdminGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F2EE] text-ink-subtle text-sm">
        Checking Super Admin session…
      </div>
    );
  }
  if (!isAdminUser(user)) {
    return <Navigate to="/admin/login" replace />;
  }
  if (!user?.isSuperAdmin && user?.role !== 'superadmin' && user?.email?.toLowerCase() !== 'admin@bhojwadi.com') {
    return <Navigate to="/admin" replace />;
  }
  return <>{children}</>;
}

export function AdminApp() {
  return (
    <Routes>
      <Route path="login" element={<AdminLoginPage />} />
      <Route path="" element={<AdminGuard><AdminDashboardPage /></AdminGuard>} />
      <Route path="orders" element={<AdminGuard><AdminOrdersPage /></AdminGuard>} />
      <Route path="products" element={<AdminGuard><AdminProductsPage /></AdminGuard>} />
      <Route path="cms" element={<AdminGuard><AdminCmsPage /></AdminGuard>} />
      <Route path="members" element={<AdminGuard><AdminMembersPage /></AdminGuard>} />
      <Route path="locations" element={<AdminGuard><AdminLocationsPage /></AdminGuard>} />
      <Route path="admins" element={<SuperAdminGuard><AdminTeamPage /></SuperAdminGuard>} />
      <Route path="notices" element={<AdminGuard><AdminNoticesPage /></AdminGuard>} />
      <Route path="chats" element={<AdminGuard><AdminChatsPage /></AdminGuard>} />
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}
