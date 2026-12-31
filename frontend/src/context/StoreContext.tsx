import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiRequest } from '../lib/api';
import { useAuth } from './AuthContext';
import type {
  CartItem,
  Category,
  Coupon,
  Notice,
  Product,
  SiteContent,
  StoreSettings,
  ThemeConfig,
} from '../types';

const CART_KEY = 'bhojwadi_cart_v1';
const SAVED_KEY = 'bhojwadi_saved_v1';
const WISHLIST_KEY = 'bhojwadi_wishlist_v1';
const RECENT_KEY = 'bhojwadi_recent_v1';
const PIN_KEY = 'bhojwadi_pincode_v1';

function hexToRgbTriplet(hex: string, fallback: string): string {
  const clean = String(hex || '').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return fallback;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `${r} ${g} ${b}`;
}

function mixWithWhite(hex: string, ratio = 0.85): string {
  const clean = String(hex || '').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '255 223 215';
  const r = Math.round(parseInt(clean.slice(0, 2), 16) * (1 - ratio) + 255 * ratio);
  const g = Math.round(parseInt(clean.slice(2, 4), 16) * (1 - ratio) + 255 * ratio);
  const b = Math.round(parseInt(clean.slice(4, 6), 16) * (1 - ratio) + 255 * ratio);
  return `${r} ${g} ${b}`;
}

export function applyThemeToDocument(theme?: ThemeConfig) {
  if (!theme || typeof document === 'undefined') return;
  const root = document.documentElement.style;
  root.setProperty('--c-primary', hexToRgbTriplet(theme.primaryColor, '150 35 5'));
  root.setProperty('--c-primary-container', hexToRgbTriplet(theme.primaryColor, '184 59 29'));
  root.setProperty('--c-primary-hover', hexToRgbTriplet(theme.primaryHover, '122 28 3'));
  root.setProperty('--c-primary-soft', mixWithWhite(theme.primaryColor, 0.86));
  root.setProperty('--c-secondary', hexToRgbTriplet(theme.secondaryColor, '140 80 0'));
  root.setProperty('--c-secondary-soft', mixWithWhite(theme.secondaryColor, 0.88));
  root.setProperty('--c-accent', hexToRgbTriplet(theme.accentColor, '217 130 24'));
  root.setProperty('--c-canvas', hexToRgbTriplet(theme.canvasColor, '251 249 245'));
  root.setProperty('--c-header-bg', theme.headerBg || '#FFFFFF');
  root.setProperty('--c-header-text', theme.headerText || '#1B1C1A');
  root.setProperty('--r-btn', theme.buttonRadius || '6px');
}

interface StoreContextValue {
  content: SiteContent | null;
  settings: StoreSettings | null;
  categories: Category[];
  products: Product[];
  notices: Notice[];
  publicCoupons: Coupon[];
  loading: boolean;
  error: string | null;
  refreshStore: () => Promise<void>;
  cart: CartItem[];
  savedForLater: CartItem[];
  addToCart: (product: Product, variantIndex?: number, qty?: number) => void;
  updateQty: (productId: number, variantLabel: string, delta: number) => void;
  removeFromCart: (productId: number, variantLabel: string) => void;
  saveForLater: (productId: number, variantLabel: string) => void;
  moveToCart: (productId: number, variantLabel: string) => void;
  removeSaved: (productId: number, variantLabel: string) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  cartMrpTotal: number;
  wishlist: number[];
  toggleWishlist: (productId: number) => void;
  isWishlisted: (productId: number) => boolean;
  recentlyViewed: number[];
  markViewed: (productId: number) => void;
  deliveryPincode: string;
  setDeliveryPincode: (pin: string) => void;
  quickViewProduct: Product | null;
  setQuickViewProduct: (p: Product | null) => void;
  toast: string | null;
  showToast: (msg: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [content, setContent] = useState<SiteContent | null>(null);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [publicCoupons, setPublicCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [savedForLater, setSavedForLater] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(SAVED_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [recentlyViewed, setRecentlyViewed] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(RECENT_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [deliveryPincode, setDeliveryPincodeState] = useState<string>(() => {
    try {
      return localStorage.getItem(PIN_KEY) || '400001';
    } catch {
      return '400001';
    }
  });

  const setDeliveryPincode = useCallback((pin: string) => {
    const clean = pin.replace(/\D/g, '').slice(0, 6);
    setDeliveryPincodeState(clean);
    try {
      localStorage.setItem(PIN_KEY, clean);
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {}
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(savedForLater));
    } catch {}
  }, [savedForLater]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {}
  }, [wishlist]);

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(recentlyViewed));
    } catch {}
  }, [recentlyViewed]);

  // Apply theme CSS vars whenever content updates
  useEffect(() => {
    if (content?.theme) {
      applyThemeToDocument(content.theme);
    }
  }, [content?.theme]);

  // Sync wishlist with server when logged in
  useEffect(() => {
    if (!user) return;
    apiRequest<{ productIds: number[] }>('/api/wishlist')
      .then((res) => {
        if (Array.isArray(res.productIds)) {
          setWishlist(res.productIds);
        }
      })
      .catch(() => {});
  }, [user?.id]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const refreshStore = useCallback(async () => {
    try {
      const [data, cpn] = await Promise.all([
        apiRequest('/api/store/bootstrap'),
        apiRequest('/api/coupons/public').catch(() => ({ coupons: [] })),
      ]);
      setContent(data.content);
      setSettings(data.settings);
      setCategories(data.categories);
      setProducts(data.products);
      setNotices(data.notices);
      setPublicCoupons(cpn.coupons || []);
      if (data.content?.theme) applyThemeToDocument(data.content.theme);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Failed to load store data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStore();
    const onCmsEvent = () => {
      refreshStore();
    };
    window.addEventListener('bhojwadi:cms-updated', onCmsEvent);
    return () => window.removeEventListener('bhojwadi:cms-updated', onCmsEvent);
  }, [refreshStore]);

  const addToCart = useCallback(
    (product: Product, variantIndex = 0, qty = 1) => {
      const variant = product.variants[variantIndex] || product.variants[0];
      if (!variant) return;
      setCart((prev) => {
        const idx = prev.findIndex(
          (i) => i.productId === product.id && i.variantLabel === variant.label
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], qty: next[idx].qty + qty };
          return next;
        }
        return [
          ...prev,
          {
            productId: product.id,
            slug: product.slug,
            name: product.name,
            variantLabel: variant.label,
            weight: variant.weight,
            price: variant.price,
            mrp: variant.mrp,
            qty,
            imageUrl: product.imageUrl,
            subtitle: `${variant.weight} • ${product.subtitle}`,
          },
        ];
      });
      showToast(`Added ${product.name} (${variant.weight}) to cart`);
    },
    [showToast]
  );

  const updateQty = useCallback((productId: number, variantLabel: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.productId === productId && i.variantLabel === variantLabel
            ? { ...i, qty: i.qty + delta }
            : i
        )
        .filter((i) => i.qty > 0)
    );
  }, []);

  const removeFromCart = useCallback((productId: number, variantLabel: string) => {
    setCart((prev) =>
      prev.filter((i) => !(i.productId === productId && i.variantLabel === variantLabel))
    );
  }, []);

  const saveForLater = useCallback(
    (productId: number, variantLabel: string) => {
      setCart((prev) => {
        const item = prev.find((i) => i.productId === productId && i.variantLabel === variantLabel);
        if (!item) return prev;
        setSavedForLater((s) =>
          s.some((x) => x.productId === productId && x.variantLabel === variantLabel)
            ? s
            : [item, ...s]
        );
        showToast(`${item.name} saved for later`);
        return prev.filter((i) => !(i.productId === productId && i.variantLabel === variantLabel));
      });
    },
    [showToast]
  );

  const moveToCart = useCallback(
    (productId: number, variantLabel: string) => {
      setSavedForLater((prev) => {
        const item = prev.find((i) => i.productId === productId && i.variantLabel === variantLabel);
        if (!item) return prev;
        setCart((c) => {
          const idx = c.findIndex((i) => i.productId === productId && i.variantLabel === variantLabel);
          if (idx >= 0) {
            const next = [...c];
            next[idx] = { ...next[idx], qty: next[idx].qty + item.qty };
            return next;
          }
          return [...c, item];
        });
        showToast(`Moved ${item.name} back to cart`);
        return prev.filter((i) => !(i.productId === productId && i.variantLabel === variantLabel));
      });
    },
    [showToast]
  );

  const removeSaved = useCallback((productId: number, variantLabel: string) => {
    setSavedForLater((prev) =>
      prev.filter((i) => !(i.productId === productId && i.variantLabel === variantLabel))
    );
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleWishlist = useCallback(
    async (productId: number) => {
      const currently = wishlist.includes(productId);
      setWishlist((prev) =>
        currently ? prev.filter((id) => id !== productId) : [productId, ...prev]
      );
      showToast(currently ? 'Removed from Wishlist' : 'Saved to Wishlist');
      if (user) {
        try {
          const res = await apiRequest<{ productIds: number[] }>('/api/wishlist/toggle', {
            method: 'POST',
            body: JSON.stringify({ productId }),
          });
          if (Array.isArray(res.productIds)) setWishlist(res.productIds);
        } catch {}
      }
    },
    [wishlist, user, showToast]
  );

  const isWishlisted = useCallback((productId: number) => wishlist.includes(productId), [wishlist]);

  const markViewed = useCallback((productId: number) => {
    setRecentlyViewed((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 8));
  }, []);

  const cartCount = cart.reduce((s, i) => s + i.qty, 0);
  const cartSubtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const cartMrpTotal = cart.reduce((s, i) => s + i.mrp * i.qty, 0);

  return (
    <StoreContext.Provider
      value={{
        content,
        settings,
        categories,
        products,
        notices,
        publicCoupons,
        loading,
        error,
        refreshStore,
        cart,
        savedForLater,
        addToCart,
        updateQty,
        removeFromCart,
        saveForLater,
        moveToCart,
        removeSaved,
        clearCart,
        cartCount,
        cartSubtotal,
        cartMrpTotal,
        wishlist,
        toggleWishlist,
        isWishlisted,
        recentlyViewed,
        markViewed,
        deliveryPincode,
        setDeliveryPincode,
        quickViewProduct,
        setQuickViewProduct,
        toast,
        showToast,
      }}
    >
      {children}
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[160] bg-heritage-950 text-white px-5 py-2.5 rounded-full text-sm font-semibold shadow-hover flex items-center gap-2 border border-white/10 animate-fade-in">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          {toast}
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
