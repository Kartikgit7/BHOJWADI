import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  User,
  ShoppingCart,
  Megaphone,
  Heart,
  MapPin,
  ChevronDown,
  Package,
  MessageSquare,
  ShieldCheck,
  LogOut,
  X,
  ArrowRight,
  Store,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { DynamicIcon } from '../lib/icons';
import { apiRequest, formatINR, resolveAssetUrl } from '../lib/api';
import type { Product } from '../types';

export function StoreHeader() {
  const {
    content,
    settings,
    cartCount,
    wishlist,
    deliveryPincode,
    setDeliveryPincode,
    showToast,
  } = useStore();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [showSuggest, setShowSuggest] = useState(false);
  const [suggestProducts, setSuggestProducts] = useState<Product[]>([]);
  const [suggestCats, setSuggestCats] = useState<Array<{ slug: string; name: string; icon: string }>>([]);
  const [accountOpen, setAccountOpen] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState(deliveryPincode);

  const searchRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const headerBg = content?.theme?.headerBg || '#FFFFFF';
  const headerText = content?.theme?.headerText || '#1B1C1A';
  const isLightHeader =
    headerBg.toLowerCase() === '#ffffff' ||
    headerBg.toLowerCase() === '#fff' ||
    headerBg.toLowerCase() === '#fbf9f5';

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSuggest(false);
      }
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    if (!showSuggest) return;
    const t = setTimeout(() => {
      apiRequest(`/api/search/suggest?q=${encodeURIComponent(query.trim())}`)
        .then((res) => {
          setSuggestProducts(res.products || []);
          setSuggestCats(res.categories || []);
        })
        .catch(() => {});
    }, 180);
    return () => clearTimeout(t);
  }, [query, showSuggest]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    setShowSuggest(false);
    navigate(q ? `/catalog?q=${encodeURIComponent(q)}` : '/catalog');
  };

  const handlePinSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = pinInput.replace(/\D/g, '').slice(0, 6);
    if (clean.length !== 6) {
      showToast('Enter a valid 6-digit pincode');
      return;
    }
    setDeliveryPincode(clean);
    try {
      const res = await apiRequest(`/api/pincode/${clean}`);
      showToast(res.message);
    } catch {
      showToast(`Delivery pincode set to ${clean}`);
    }
    setPinModalOpen(false);
  };

  const showAnnouncement =
    (content?.header?.showAnnouncementBar ?? true) &&
    settings?.announcementEnabled &&
    settings?.announcementText;

  return (
    <>
      <header
        className="sticky top-0 z-40 border-b border-black/10 safe-top transition-colors duration-200"
        style={{ backgroundColor: headerBg, color: headerText }}
      >
        {showAnnouncement && (
          <div className="bg-heritage-950 text-white text-[11px] sm:text-xs font-medium px-3 py-1.5 text-center flex items-center justify-center gap-2">
            <Megaphone className="w-3.5 h-3.5 text-accent shrink-0" />
            <span className="truncate">{settings?.announcementText}</span>
          </div>
        )}

        <div className="max-w-[1320px] mx-auto px-3.5 md:px-6 h-16 md:h-[68px] flex items-center gap-3 md:gap-4">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            {content?.brand?.logoUrl ? (
              <img
                src={resolveAssetUrl(content.brand.logoUrl)}
                alt={content.brand.name}
                className="w-9 h-9 md:w-10 md:h-10 rounded-lg object-cover border border-black/10"
              />
            ) : (
              <div
                className={`w-9 h-9 md:w-10 md:h-10 rounded-lg flex items-center justify-center shadow-sm transition ${
                  isLightHeader
                    ? 'bg-primary text-white group-hover:bg-primary-hover'
                    : 'bg-white/20 text-white group-hover:bg-white/30'
                }`}
              >
                <DynamicIcon name={content?.brand.iconName || 'Flame'} className="w-5 h-5" />
              </div>
            )}
            <div className="leading-tight hidden sm:block">
              <div className="font-display font-extrabold text-[15px] md:text-[17px] tracking-tight">
                {content?.brand.name || 'Bhojwadi Masale'}
              </div>
              <div
                className={`text-[10.5px] font-bold italic flex items-center gap-1 ${
                  isLightHeader ? 'text-secondary' : 'text-amber-300'
                }`}
              >
                {content?.brand.tagline || 'Explore Plus Pure'}
              </div>
            </div>
          </Link>

          {/* Delivery Pincode Button (Desktop) */}
          {(content?.header?.showLocationBar ?? true) && (
            <button
              type="button"
              onClick={() => {
                setPinInput(deliveryPincode);
                setPinModalOpen(true);
              }}
              className={`hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-left transition shrink-0 ${
                isLightHeader ? 'hover:bg-surface-low' : 'hover:bg-white/10'
              }`}
            >
              <MapPin className={`w-4 h-4 shrink-0 ${isLightHeader ? 'text-primary' : 'text-amber-300'}`} />
              <div className="leading-tight">
                <div className={`text-[10px] ${isLightHeader ? 'text-ink-subtle' : 'text-white/75'}`}>
                  Deliver to
                </div>
                <div className="text-xs font-bold font-price">{deliveryPincode || '400001'}</div>
              </div>
            </button>
          )}

          {/* Search Bar with Live Autocomplete */}
          <div ref={searchRef} className="flex-1 min-w-0 max-w-2xl relative">
            <form onSubmit={handleSearch}>
              <div className="relative">
                <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onFocus={() => setShowSuggest(true)}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setShowSuggest(true);
                  }}
                  placeholder={
                    content?.header.searchPlaceholder ||
                    'Search for Masale, Blends, Brass Dabba & More…'
                  }
                  className="w-full h-10 md:h-[42px] pl-10 pr-9 rounded-md bg-white border border-outline-soft text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-primary/25 shadow-sm transition"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-subtle hover:text-ink"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </form>

            {showSuggest && (suggestProducts.length > 0 || suggestCats.length > 0) && (
              <div className="absolute left-0 right-0 top-[calc(100%+6px)] bg-white text-ink rounded-xl border border-outline-soft shadow-hover overflow-hidden z-50 animate-fade-in">
                {suggestCats.length > 0 && (
                  <div className="p-2.5 border-b border-outline-soft flex flex-wrap gap-1.5 bg-surface-low/60">
                    {suggestCats.map((c) => (
                      <Link
                        key={c.slug}
                        to={`/catalog?category=${encodeURIComponent(c.slug)}`}
                        onClick={() => setShowSuggest(false)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-outline-soft hover:border-primary/40 text-xs font-semibold text-ink transition"
                      >
                        <DynamicIcon name={c.icon} className="w-3 h-3 text-primary" />
                        {c.name}
                      </Link>
                    ))}
                  </div>
                )}

                <div className="divide-y divide-outline-soft/60 max-h-[340px] overflow-y-auto">
                  {suggestProducts.map((p) => {
                    const v = p.variants[0];
                    return (
                      <Link
                        key={p.id}
                        to={`/product/${p.slug}`}
                        onClick={() => setShowSuggest(false)}
                        className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-canvas transition"
                      >
                        <img
                          src={resolveAssetUrl(p.imageUrl)}
                          alt={p.name}
                          className="w-10 h-10 rounded-md object-cover bg-surface-low shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-bold text-ink truncate">{p.name}</div>
                          <div className="text-[11px] text-ink-subtle truncate">
                            {p.subtitle} • {p.origin}
                          </div>
                        </div>
                        {v && (
                          <span className="font-price font-bold text-xs text-primary shrink-0">
                            {formatINR(v.price)}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>

                {query.trim() && (
                  <button
                    type="button"
                    onClick={handleSearch}
                    className="w-full px-3.5 py-2.5 bg-surface-low hover:bg-surface-high text-xs font-bold text-primary flex items-center justify-center gap-1.5"
                  >
                    See all results for “{query.trim()}”
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Right Actions (Desktop) */}
          <nav className="hidden lg:flex items-center gap-1.5 shrink-0">
            {/* Account Dropdown */}
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setAccountOpen((o) => !o)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-semibold transition ${
                  isLightHeader ? 'hover:bg-surface-low' : 'hover:bg-white/15'
                }`}
              >
                <User className="w-4 h-4" />
                <span className="max-w-[92px] truncate">
                  {user ? user.fullName.split(' ')[0] : content?.header.signInLabel || 'Login'}
                </span>
                <ChevronDown className="w-3.5 h-3.5 opacity-80" />
              </button>

              {accountOpen && (
                <div className="absolute right-0 top-[calc(100%+6px)] w-56 bg-white text-ink rounded-xl border border-outline-soft shadow-hover py-1.5 z-50 animate-fade-in">
                  {!user ? (
                    <div className="px-4 py-2.5 border-b border-outline-soft flex items-center justify-between">
                      <span className="text-xs font-semibold text-ink-subtle">New customer?</span>
                      <Link
                        to="/auth"
                        onClick={() => setAccountOpen(false)}
                        className="text-xs font-bold text-primary hover:underline"
                      >
                        Sign Up
                      </Link>
                    </div>
                  ) : (
                    <div className="px-4 py-2.5 border-b border-outline-soft">
                      <div className="text-xs font-bold text-ink truncate">{user.fullName}</div>
                      <div className="text-[11px] text-ink-subtle truncate">{user.email}</div>
                    </div>
                  )}

                  <Link
                    to={user ? '/account' : '/auth'}
                    onClick={() => setAccountOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold hover:bg-canvas"
                  >
                    <User className="w-4 h-4 text-primary" /> My Profile
                  </Link>
                  <Link
                    to={user ? '/account?tab=orders' : '/auth'}
                    onClick={() => setAccountOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold hover:bg-canvas"
                  >
                    <Package className="w-4 h-4 text-primary" /> My Orders
                  </Link>
                  <Link
                    to={user ? '/account?tab=wishlist' : '/catalog'}
                    onClick={() => setAccountOpen(false)}
                    className="flex items-center justify-between px-4 py-2 text-xs font-semibold hover:bg-canvas"
                  >
                    <span className="flex items-center gap-2.5">
                      <Heart className="w-4 h-4 text-primary" /> Wishlist
                    </span>
                    {wishlist.length > 0 && (
                      <span className="text-[10px] font-price font-bold bg-primary-soft text-primary px-1.5 py-0.5 rounded-full">
                        {wishlist.length}
                      </span>
                    )}
                  </Link>
                  <Link
                    to={user ? '/account?tab=chat' : '/auth'}
                    onClick={() => setAccountOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold hover:bg-canvas"
                  >
                    <MessageSquare className="w-4 h-4 text-primary" /> 24×7 Support Chat
                  </Link>
                  <div className="my-1 border-t border-outline-soft" />
                  <Link
                    to="/admin"
                    onClick={() => setAccountOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-secondary hover:bg-secondary-soft/40"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    {content?.header.adminLinkLabel || 'Admin Console'}
                  </Link>
                  {user && (
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setAccountOpen(false);
                        navigate('/');
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="w-4 h-4" /> Logout
                    </button>
                  )}
                </div>
              )}
            </div>

            <Link
              to="/catalog"
              className={`flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-semibold transition ${
                isLightHeader ? 'hover:bg-surface-low' : 'hover:bg-white/15'
              }`}
            >
              <Store className="w-4 h-4" />
              {content?.header.catalogLabel || 'All Masale'}
            </Link>

            <Link
              to={user ? '/account?tab=wishlist' : '/catalog'}
              className={`relative p-2 rounded-md transition ${
                isLightHeader ? 'hover:bg-surface-low' : 'hover:bg-white/15'
              }`}
              title={content?.header.wishlistLabel || 'Wishlist'}
            >
              <Heart className="w-4 h-4" />
              {wishlist.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-accent text-white text-[9px] font-bold flex items-center justify-center font-price">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <Link
              to="/cart"
              className={`flex items-center gap-2 px-3.5 py-2 rounded-md text-sm font-bold transition ${
                isLightHeader
                  ? 'bg-surface-low hover:bg-surface-high border border-outline-soft text-ink'
                  : 'bg-white text-primary hover:bg-white/95 shadow-sm'
              }`}
            >
              <ShoppingCart className="w-4 h-4" />
              <span>{content?.header.cartLabel || 'Cart'}</span>
              {cartCount > 0 && (
                <span
                  className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center font-price ${
                    isLightHeader ? 'bg-primary text-white' : 'bg-primary text-white'
                  }`}
                >
                  {cartCount}
                </span>
              )}
            </Link>
          </nav>

          {/* Mobile / Tablet Right Icons */}
          <div className="flex lg:hidden items-center gap-1.5 shrink-0">
            <Link
              to="/cart"
              className={`relative p-2 rounded-md ${
                isLightHeader ? 'bg-surface-low text-ink' : 'bg-white/15 text-white'
              }`}
              aria-label="Cart"
            >
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-accent text-white text-[10px] font-bold flex items-center justify-center font-price">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      {/* Pincode Modal */}
      {pinModalOpen && (
        <div className="fixed inset-0 z-[150] bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handlePinSave}
            className="bg-white rounded-2xl border border-outline-soft shadow-hover w-full max-w-sm p-6 space-y-4 animate-fade-in"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-ink flex items-center gap-2">
                <MapPin className="w-5 h-5 text-primary" /> Choose Delivery Location
              </h3>
              <button
                type="button"
                onClick={() => setPinModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-surface-low"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-ink-subtle">
              Enter your 6-digit Indian pincode to see express delivery dates &amp; COD availability across the store.
            </p>
            <input
              type="text"
              maxLength={6}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
              placeholder="e.g. 400001"
              className="w-full px-4 py-2.5 rounded-lg border border-outline-soft bg-canvas font-price text-base focus:outline-none focus:border-primary"
              autoFocus
            />
            <button
              type="submit"
              className="w-full py-2.5 btn-themed bg-primary hover:bg-primary-hover text-white text-sm font-bold"
            >
              Apply Pincode
            </button>
          </form>
        </div>
      )}
    </>
  );
}
