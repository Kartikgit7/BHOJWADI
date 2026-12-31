import React, { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { StoreProvider } from './context/StoreContext';
import { StoreHeader } from './components/StoreHeader';
import { StoreFooter } from './components/StoreFooter';
import { MobileBottomNav } from './components/MobileBottomNav';
import { LiveSupportBanner } from './components/LiveSupportBanner';
import { QuickViewModal } from './components/QuickViewModal';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartCheckoutPage } from './pages/CartCheckoutPage';
import { AuthPage } from './pages/AuthPage';
import { AccountPage } from './pages/AccountPage';
import { AdminApp } from './admin/AdminApp';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <StoreHeader />
      <div className="flex-1">{children}</div>
      <StoreFooter />
      <MobileBottomNav />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <StoreProvider>
          <ScrollToTop />
          <LiveSupportBanner />
          <QuickViewModal />
          <Routes>
            <Route path="/admin/*" element={<AdminApp />} />
            <Route path="/" element={<StoreLayout><HomePage /></StoreLayout>} />
            <Route path="/catalog" element={<StoreLayout><CatalogPage /></StoreLayout>} />
            <Route path="/product/:slug" element={<StoreLayout><ProductDetailPage /></StoreLayout>} />
            <Route path="/cart" element={<StoreLayout><CartCheckoutPage /></StoreLayout>} />
            <Route path="/auth" element={<StoreLayout><AuthPage /></StoreLayout>} />
            <Route path="/account" element={<StoreLayout><AccountPage /></StoreLayout>} />
            <Route path="*" element={<StoreLayout><HomePage /></StoreLayout>} />
          </Routes>
        </StoreProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
