import React, { useEffect, useState } from 'react';
import { Save, Plus, Trash2, ExternalLink, Palette, Sparkles, Clock, LayoutGrid, Image as ImageIcon, Upload, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AdminShell } from './AdminShell';
import { IconPickerModal } from '../components/IconPickerModal';
import { DynamicIcon } from '../lib/icons';
import { apiRequest, resolveAssetUrl } from '../lib/api';
import { applyThemeToDocument, useStore } from '../context/StoreContext';
import type {
  BankOffer,
  Category,
  Coupon,
  HeroSlide,
  LayoutVisibility,
  PromoBanner,
  SiteContent,
  ThemeConfig,
} from '../types';

const THEME_PRESETS: Array<{ id: string; label: string; desc: string; theme: ThemeConfig }> = [
  {
    id: 'heritage',
    label: 'Bhojwadi Heritage',
    desc: 'Warm saffron crimson & gold',
    theme: {
      preset: 'heritage',
      primaryColor: '#962305',
      primaryHover: '#7A1C03',
      secondaryColor: '#8C5000',
      accentColor: '#D98218',
      canvasColor: '#FBF9F5',
      headerStyle: 'light',
      headerBg: '#FFFFFF',
      headerText: '#1B1C1A',
      buttonRadius: '6px',
    },
  },
  {
    id: 'flipkart',
    label: 'Flipkart Royal Blue',
    desc: 'Classic blue header & yellow accent',
    theme: {
      preset: 'flipkart',
      primaryColor: '#2874F0',
      primaryHover: '#1A5DC8',
      secondaryColor: '#FB641B',
      accentColor: '#FFE500',
      canvasColor: '#F1F3F6',
      headerStyle: 'brand',
      headerBg: '#2874F0',
      headerText: '#FFFFFF',
      buttonRadius: '4px',
    },
  },
  {
    id: 'emerald',
    label: 'Organic Emerald',
    desc: 'Fresh farm grocery green',
    theme: {
      preset: 'emerald',
      primaryColor: '#0F766E',
      primaryHover: '#115E59',
      secondaryColor: '#B45309',
      accentColor: '#F59E0B',
      canvasColor: '#F4F9F7',
      headerStyle: 'brand',
      headerBg: '#0F766E',
      headerText: '#FFFFFF',
      buttonRadius: '8px',
    },
  },
  {
    id: 'midnight',
    label: 'Midnight Luxury',
    desc: 'Dark header with royal gold',
    theme: {
      preset: 'midnight',
      primaryColor: '#C2410C',
      primaryHover: '#9A3412',
      secondaryColor: '#1E293B',
      accentColor: '#EAB308',
      canvasColor: '#F8FAFC',
      headerStyle: 'dark',
      headerBg: '#0F172A',
      headerText: '#FFFFFF',
      buttonRadius: '8px',
    },
  },
];

const DEFAULT_VIS: LayoutVisibility = {
  showCategoryStrip: true,
  showHeroCarousel: true,
  showBankOffers: true,
  showDealsSection: true,
  showPromoGrid: true,
  showTrustStrip: true,
  showBestsellers: true,
  showCategoryShelves: true,
  show3dShowcase: true,
  showNotices: true,
  showHeritageStory: true,
};

function ImageUploadBtn({
  onUploaded,
  onError,
  label = 'Upload',
}: {
  onUploaded: (url: string) => void;
  onError: (msg: string) => void;
  label?: string;
}) {
  const [busy, setBusy] = useState(false);
  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      onError('File too large (max 25 MB).');
      return;
    }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiRequest<{ url: string }>('/api/admin/upload', { method: 'POST', body: fd });
      onUploaded(res.url);
    } catch (err: any) {
      onError(err.message || 'Upload failed.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <label className="px-2.5 py-2 rounded-lg border border-primary/30 bg-primary-soft/30 hover:bg-primary-soft/60 text-primary text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 transition">
      {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
      {busy ? 'Uploading…' : label}
      <input type="file" accept="image/*" onChange={handleChange} disabled={busy} className="hidden" />
    </label>
  );
}

type CmsTab =
  | 'theme'
  | 'brand'
  | 'slides'
  | 'deals'
  | 'offers'
  | 'layout'
  | 'trust'
  | 'categories'
  | 'sections'
  | 'footer'
  | 'coupons';

export function AdminCmsPage() {
  const { refreshStore, showToast } = useStore();
  const [tab, setTab] = useState<CmsTab>('theme');
  const [content, setContent] = useState<SiteContent | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [saving, setSaving] = useState(false);

  const [pickerState, setPickerState] = useState<{
    value: string;
    onSelect: (icon: string) => void;
  } | null>(null);

  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('Flame');
  const [newCatImg, setNewCatImg] = useState('/images/image_1.png');

  const [newCode, setNewCode] = useState('');
  const [newType, setNewType] = useState<'percent' | 'flat'>('percent');
  const [newVal, setNewVal] = useState(15);
  const [newMin, setNewMin] = useState(299);

  const load = async () => {
    const [cms, catRes, cpnRes] = await Promise.all([
      apiRequest<{ content: SiteContent }>('/api/admin/content'),
      apiRequest<{ categories: Category[] }>('/api/admin/categories'),
      apiRequest<{ coupons: Coupon[] }>('/api/admin/coupons'),
    ]);
    setContent(cms.content);
    setCategories(catRes.categories || []);
    setCoupons(cpnRes.coupons || []);
  };

  useEffect(() => {
    load();
  }, []);

  const updateTheme = (patch: Partial<ThemeConfig>) => {
    if (!content) return;
    const nextTheme: ThemeConfig = {
      ...THEME_PRESETS[0].theme,
      ...(content.theme || {}),
      ...patch,
    };
    setContent({ ...content, theme: nextTheme });
    applyThemeToDocument(nextTheme);
  };

  const saveContent = async () => {
    if (!content) return;
    setSaving(true);
    try {
      await apiRequest('/api/admin/content', {
        method: 'PUT',
        body: JSON.stringify({ content }),
      });
      await refreshStore();
      showToast('All theme, banners, text & layout changes saved LIVE!');
    } catch (e: any) {
      showToast(e.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const addCategory = async () => {
    if (!newCatName.trim()) return;
    await apiRequest('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify({
        name: newCatName.trim(),
        icon: newCatIcon,
        imageUrl: newCatImg.trim() || '/images/image_1.png',
        sortOrder: categories.length + 1,
      }),
    });
    setNewCatName('');
    await load();
    await refreshStore();
    showToast('Category added!');
  };

  const updateCat = async (c: Category, patch: Partial<Category>) => {
    await apiRequest(`/api/admin/categories/${c.id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await load();
    await refreshStore();
  };

  const deleteCat = async (id: number) => {
    await apiRequest(`/api/admin/categories/${id}`, { method: 'DELETE' });
    await load();
    await refreshStore();
    showToast('Category removed.');
  };

  const addCoupon = async () => {
    if (!newCode.trim()) return;
    await apiRequest('/api/admin/coupons', {
      method: 'POST',
      body: JSON.stringify({
        code: newCode.trim().toUpperCase(),
        type: newType,
        value: Number(newVal),
        minOrder: Number(newMin),
        maxDiscount: newType === 'flat' ? Number(newVal) : 500,
        description:
          newType === 'flat'
            ? `Flat ₹${newVal} off on orders above ₹${newMin}`
            : `${newVal}% off on orders above ₹${newMin}`,
      }),
    });
    setNewCode('');
    await load();
    await refreshStore();
    showToast('Coupon created!');
  };

  const deleteCoupon = async (id: number) => {
    await apiRequest(`/api/admin/coupons/${id}`, { method: 'DELETE' });
    await load();
    await refreshStore();
  };

  if (!content) {
    return (
      <AdminShell title="Storefront Customizer & CMS" subtitle="Loading CMS editor…">
        <div className="p-8 text-center text-ink-subtle">Loading content…</div>
      </AdminShell>
    );
  }

  const theme = content.theme || THEME_PRESETS[0].theme;
  const slides = content.heroSlides || [];
  const deals = content.dealsSection || {
    enabled: true,
    title: 'Deals of the Day',
    subtitle: 'Limited-time harvest offers',
    endsAt: new Date(Date.now() + 18 * 3600000).toISOString(),
    badgeText: 'LIVE SALE',
    viewAllLink: '/catalog?sort=discount',
    bgColor: '#FFFFFF',
  };
  const bankOffers = content.bankOffers || [];
  const promoBanners = content.promoBanners || [];
  const vis: LayoutVisibility = { ...DEFAULT_VIS, ...(content.layoutVisibility || {}) };

  const addSlide = () => {
    const next: HeroSlide = {
      id: `slide-${Date.now()}`,
      badge: 'Special Offer',
      title: 'Fresh New Harvest Collection',
      subtitle: 'Cold-ground single-origin masale delivered straight to your kitchen.',
      ctaText: 'Shop Now',
      ctaLink: '/catalog',
      secondaryCtaText: 'Explore Combos',
      secondaryCtaLink: '/catalog?category=masala-dabba',
      imageUrl: '/images/image_1.png',
      bgColor: '#2A1D18',
      accentColor: '#D98218',
      isActive: true,
    };
    setContent({ ...content, heroSlides: [...slides, next] });
  };

  const addBankOffer = () => {
    const next: BankOffer = {
      id: `offer-${Date.now()}`,
      icon: 'Percent',
      title: 'Extra 15% Off',
      subtitle: 'Use code SPICE15 on ₹399+',
      code: 'SPICE15',
    };
    setContent({ ...content, bankOffers: [...bankOffers, next] });
  };

  const addPromo = () => {
    const next: PromoBanner = {
      id: `promo-${Date.now()}`,
      title: 'Festive Spice Box',
      discountText: 'Up to 30% Off',
      subtitle: 'Gift-ready brass masala dabbas',
      imageUrl: '/images/image_7.png',
      link: '/catalog?category=masala-dabba',
      bgTone: '#FFF3E0',
    };
    setContent({ ...content, promoBanners: [...promoBanners, next] });
  };

  return (
    <AdminShell
      title="Flipkart-Style Storefront Customizer"
      subtitle="Customize theme colors, Flipkart presets, hero sliders, live countdown deals, promo banners, layout toggles, icons & coupons"
      actions={
        <div className="flex items-center gap-2">
          <Link
            to="/"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-outline-soft bg-white text-xs font-semibold text-ink hover:bg-surface-low"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Preview Site
          </Link>
          <button
            type="button"
            disabled={saving}
            onClick={saveContent}
            className="px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving…' : 'Publish Live'}
          </button>
        </div>
      }
    >
      {/* Section Tabs */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar mb-5">
        {[
          { id: 'theme', label: 'Theme & Colors', icon: Palette },
          { id: 'slides', label: 'Hero Slider', icon: ImageIcon },
          { id: 'deals', label: 'Deals Timer', icon: Clock },
          { id: 'offers', label: 'Offers & Promos', icon: Sparkles },
          { id: 'layout', label: 'Section Toggles', icon: LayoutGrid },
          { id: 'brand', label: 'Brand & Header' },
          { id: 'categories', label: 'Categories' },
          { id: 'trust', label: 'Trust Icons' },
          { id: 'sections', label: 'Story & Titles' },
          { id: 'footer', label: 'Footer & Links' },
          { id: 'coupons', label: 'Coupons' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as CmsTab)}
            className={`shrink-0 px-3.5 py-2 rounded-lg text-xs font-bold border transition flex items-center gap-1.5 ${
              tab === t.id
                ? 'bg-primary text-white border-primary'
                : 'bg-white text-ink border-outline-soft hover:border-primary/40'
            }`}
          >
            {t.icon && <t.icon className="w-3.5 h-3.5" />}
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-outline-soft shadow-admin p-5 md:p-6 max-w-5xl">
        {/* THEME & COLORS */}
        {tab === 'theme' && (
          <div className="space-y-6">
            <div>
              <h3 className="font-display font-bold text-lg text-ink">1-Click Theme Presets</h3>
              <p className="text-xs text-ink-subtle mt-0.5">
                Pick a preset (including Flipkart Royal Blue!) or tweak every hex color below. Changes preview instantly — click Publish Live to save for all users.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {THEME_PRESETS.map((preset) => {
                const active = theme.preset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => updateTheme(preset.theme)}
                    className={`text-left p-4 rounded-xl border-2 transition ${
                      active ? 'border-primary bg-primary-soft/25 shadow-sm' : 'border-outline-soft hover:border-primary/40'
                    }`}
                  >
                    <div className="flex gap-1.5 mb-2.5">
                      <span className="w-6 h-6 rounded-full border border-black/10" style={{ background: preset.theme.headerBg }} />
                      <span className="w-6 h-6 rounded-full border border-black/10" style={{ background: preset.theme.primaryColor }} />
                      <span className="w-6 h-6 rounded-full border border-black/10" style={{ background: preset.theme.accentColor }} />
                    </div>
                    <div className="font-display font-bold text-sm text-ink">{preset.label}</div>
                    <div className="text-[11px] text-ink-subtle mt-0.5">{preset.desc}</div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
              {[
                { key: 'primaryColor' as const, label: 'Primary Color' },
                { key: 'primaryHover' as const, label: 'Primary Hover' },
                { key: 'secondaryColor' as const, label: 'Secondary (Cart Btn)' },
                { key: 'accentColor' as const, label: 'Accent / Badges' },
                { key: 'canvasColor' as const, label: 'Page Background' },
                { key: 'headerBg' as const, label: 'Header Background' },
                { key: 'headerText' as const, label: 'Header Text Color' },
              ].map((item) => (
                <label key={item.key} className="space-y-1.5 cursor-pointer">
                  <span className="text-[11px] font-bold text-ink-subtle block">{item.label}</span>
                  <div className="flex items-center gap-2 p-2 rounded-lg border border-outline-soft bg-canvas">
                    <input
                      type="color"
                      value={theme[item.key]}
                      onChange={(e) => updateTheme({ preset: 'custom', [item.key]: e.target.value })}
                      className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent"
                    />
                    <span className="font-price text-xs text-ink uppercase">{theme[item.key]}</span>
                  </div>
                </label>
              ))}

              <label className="space-y-1.5">
                <span className="text-[11px] font-bold text-ink-subtle block">Button Radius</span>
                <select
                  value={theme.buttonRadius}
                  onChange={(e) => updateTheme({ buttonRadius: e.target.value })}
                  className="w-full h-[50px] px-3 rounded-lg border border-outline-soft bg-canvas text-sm font-semibold"
                >
                  <option value="2px">Sharp (2px — Flipkart)</option>
                  <option value="6px">Balanced (6px)</option>
                  <option value="12px">Rounded (12px)</option>
                  <option value="9999px">Pill (Full)</option>
                </select>
              </label>
            </div>
          </div>
        )}

        {/* HERO SLIDER */}
        {tab === 'slides' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-lg text-ink">Hero Banner Carousel Slides</h3>
                <p className="text-xs text-ink-subtle">Auto-rotating Flipkart-style hero banners</p>
              </div>
              <button
                type="button"
                onClick={addSlide}
                className="px-3.5 py-2 rounded-lg bg-primary text-white text-xs font-bold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Slide
              </button>
            </div>

            {slides.map((sl, idx) => (
              <div key={sl.id} className="p-4 rounded-xl border border-outline-soft bg-surface-low/50 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-primary uppercase">Slide #{idx + 1}</span>
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sl.isActive !== false}
                        onChange={(e) => {
                          const next = [...slides];
                          next[idx] = { ...next[idx], isActive: e.target.checked };
                          setContent({ ...content, heroSlides: next });
                        }}
                        className="rounded text-primary"
                      />
                      Active
                    </label>
                    <button
                      type="button"
                      onClick={() => setContent({ ...content, heroSlides: slides.filter((_, i) => i !== idx) })}
                      className="text-red-600 hover:bg-red-50 p-1.5 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    value={sl.title}
                    onChange={(e) => {
                      const next = [...slides];
                      next[idx] = { ...next[idx], title: e.target.value };
                      setContent({ ...content, heroSlides: next });
                    }}
                    placeholder="Headline"
                    className="sm:col-span-2 px-3 py-2 rounded-lg bg-white border border-outline-soft text-sm font-bold"
                  />
                  <input
                    value={sl.badge}
                    onChange={(e) => {
                      const next = [...slides];
                      next[idx] = { ...next[idx], badge: e.target.value };
                      setContent({ ...content, heroSlides: next });
                    }}
                    placeholder="Badge Pill"
                    className="px-3 py-2 rounded-lg bg-white border border-outline-soft text-xs"
                  />
                  <div className="flex items-center gap-2">
                    {sl.imageUrl && (
                      <img src={resolveAssetUrl(sl.imageUrl)} alt="" className="w-9 h-9 rounded-md object-cover border border-outline-soft shrink-0" />
                    )}
                    <input
                      value={sl.imageUrl}
                      onChange={(e) => {
                        const next = [...slides];
                        next[idx] = { ...next[idx], imageUrl: e.target.value };
                        setContent({ ...content, heroSlides: next });
                      }}
                      placeholder="Image URL"
                      className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-white border border-outline-soft text-xs"
                    />
                    <ImageUploadBtn
                      onUploaded={(url) => {
                        const next = [...slides];
                        next[idx] = { ...next[idx], imageUrl: url };
                        setContent({ ...content, heroSlides: next });
                        showToast('Slide image uploaded! Click Publish Live to save.');
                      }}
                      onError={showToast}
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={sl.subtitle}
                    onChange={(e) => {
                      const next = [...slides];
                      next[idx] = { ...next[idx], subtitle: e.target.value };
                      setContent({ ...content, heroSlides: next });
                    }}
                    placeholder="Subtitle"
                    className="sm:col-span-2 px-3 py-2 rounded-lg bg-white border border-outline-soft text-xs"
                  />
                  <input
                    value={sl.ctaText}
                    onChange={(e) => {
                      const next = [...slides];
                      next[idx] = { ...next[idx], ctaText: e.target.value };
                      setContent({ ...content, heroSlides: next });
                    }}
                    placeholder="Button Text"
                    className="px-3 py-2 rounded-lg bg-white border border-outline-soft text-xs"
                  />
                  <input
                    value={sl.ctaLink}
                    onChange={(e) => {
                      const next = [...slides];
                      next[idx] = { ...next[idx], ctaLink: e.target.value };
                      setContent({ ...content, heroSlides: next });
                    }}
                    placeholder="Button Link (e.g. /catalog)"
                    className="px-3 py-2 rounded-lg bg-white border border-outline-soft text-xs"
                  />
                  <label className="flex items-center gap-2 text-xs font-bold text-ink-subtle">
                    Banner BG
                    <input
                      type="color"
                      value={sl.bgColor || '#2A1D18'}
                      onChange={(e) => {
                        const next = [...slides];
                        next[idx] = { ...next[idx], bgColor: e.target.value };
                        setContent({ ...content, heroSlides: next });
                      }}
                      className="w-8 h-7 rounded border border-outline-soft"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs font-bold text-ink-subtle">
                    Badge Accent
                    <input
                      type="color"
                      value={sl.accentColor || '#D98218'}
                      onChange={(e) => {
                        const next = [...slides];
                        next[idx] = { ...next[idx], accentColor: e.target.value };
                        setContent({ ...content, heroSlides: next });
                      }}
                      className="w-8 h-7 rounded border border-outline-soft"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* DEALS TIMER */}
        {tab === 'deals' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-ink">Deals of the Day Countdown</h3>
              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={deals.enabled !== false}
                  onChange={(e) => setContent({ ...content, dealsSection: { ...deals, enabled: e.target.checked } })}
                  className="rounded text-primary"
                />
                Enabled
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Section Title</label>
                <input
                  value={deals.title}
                  onChange={(e) => setContent({ ...content, dealsSection: { ...deals, title: e.target.value } })}
                  className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm font-bold"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Badge Text</label>
                <input
                  value={deals.badgeText}
                  onChange={(e) => setContent({ ...content, dealsSection: { ...deals, badgeText: e.target.value } })}
                  className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Subtitle</label>
                <input
                  value={deals.subtitle}
                  onChange={(e) => setContent({ ...content, dealsSection: { ...deals, subtitle: e.target.value } })}
                  className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold text-ink-subtle block mb-1.5">Quick Reset Countdown</label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: '+6 Hours', hrs: 6 },
                    { label: '+12 Hours', hrs: 12 },
                    { label: '+24 Hours', hrs: 24 },
                    { label: '+3 Days', hrs: 72 },
                    { label: '+7 Days', hrs: 168 },
                  ].map((opt) => (
                    <button
                      key={opt.hrs}
                      type="button"
                      onClick={() =>
                        setContent({
                          ...content,
                          dealsSection: {
                            ...deals,
                            endsAt: new Date(Date.now() + opt.hrs * 3600000).toISOString(),
                          },
                        })
                      }
                      className="px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-low hover:bg-primary hover:text-white text-xs font-bold transition"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <div className="text-[11px] text-ink-subtle font-price mt-2">
                  Ends at: {new Date(deals.endsAt).toLocaleString('en-IN')}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* BANK OFFERS & PROMO BANNERS */}
        {tab === 'offers' && (
          <div className="space-y-8">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-lg text-ink">Bank &amp; Coupon Offer Strip</h3>
                <button type="button" onClick={addBankOffer} className="px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-bold">
                  + Add Offer
                </button>
              </div>
              {bankOffers.map((of, idx) => (
                <div key={of.id} className="p-3.5 rounded-xl border border-outline-soft bg-surface-low/50 flex flex-col sm:flex-row gap-2.5 items-center">
                  <button
                    type="button"
                    onClick={() =>
                      setPickerState({
                        value: of.icon,
                        onSelect: (icon) => {
                          const next = [...bankOffers];
                          next[idx] = { ...next[idx], icon };
                          setContent({ ...content, bankOffers: next });
                        },
                      })
                    }
                    className="w-10 h-10 rounded-lg bg-white border border-outline-variant text-primary flex items-center justify-center shrink-0"
                  >
                    <DynamicIcon name={of.icon} className="w-4 h-4" />
                  </button>
                  <input
                    value={of.title}
                    onChange={(e) => {
                      const next = [...bankOffers];
                      next[idx] = { ...next[idx], title: e.target.value };
                      setContent({ ...content, bankOffers: next });
                    }}
                    placeholder="Title"
                    className="flex-1 w-full px-3 py-1.5 rounded-lg bg-white border border-outline-soft text-xs font-bold"
                  />
                  <input
                    value={of.subtitle}
                    onChange={(e) => {
                      const next = [...bankOffers];
                      next[idx] = { ...next[idx], subtitle: e.target.value };
                      setContent({ ...content, bankOffers: next });
                    }}
                    placeholder="Subtitle"
                    className="flex-1 w-full px-3 py-1.5 rounded-lg bg-white border border-outline-soft text-xs"
                  />
                  <input
                    value={of.code}
                    onChange={(e) => {
                      const next = [...bankOffers];
                      next[idx] = { ...next[idx], code: e.target.value.toUpperCase() };
                      setContent({ ...content, bankOffers: next });
                    }}
                    placeholder="CODE"
                    className="w-28 px-2.5 py-1.5 rounded-lg bg-white border border-outline-soft text-xs font-price uppercase"
                  />
                  <button
                    type="button"
                    onClick={() => setContent({ ...content, bankOffers: bankOffers.filter((_, i) => i !== idx) })}
                    className="p-1.5 text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-3 pt-4 border-t border-outline-soft">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-lg text-ink">3-Column Promo Banner Cards</h3>
                <button type="button" onClick={addPromo} className="px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-bold">
                  + Add Card
                </button>
              </div>
              {promoBanners.map((b, idx) => (
                <div key={b.id} className="p-4 rounded-xl border border-outline-soft bg-surface-low/50 grid grid-cols-1 sm:grid-cols-6 gap-2.5 items-center">
                  <input
                    value={b.title}
                    onChange={(e) => {
                      const next = [...promoBanners];
                      next[idx] = { ...next[idx], title: e.target.value };
                      setContent({ ...content, promoBanners: next });
                    }}
                    placeholder="Title"
                    className="sm:col-span-2 px-3 py-1.5 rounded-lg bg-white border border-outline-soft text-xs font-bold"
                  />
                  <input
                    value={b.discountText}
                    onChange={(e) => {
                      const next = [...promoBanners];
                      next[idx] = { ...next[idx], discountText: e.target.value };
                      setContent({ ...content, promoBanners: next });
                    }}
                    placeholder="Up to 25% Off"
                    className="px-3 py-1.5 rounded-lg bg-white border border-outline-soft text-xs"
                  />
                  <div className="flex items-center gap-1.5">
                    <input
                      value={b.imageUrl}
                      onChange={(e) => {
                        const next = [...promoBanners];
                        next[idx] = { ...next[idx], imageUrl: e.target.value };
                        setContent({ ...content, promoBanners: next });
                      }}
                      placeholder="Image URL"
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-white border border-outline-soft text-xs"
                    />
                    <ImageUploadBtn
                      label=""
                      onUploaded={(url) => {
                        const next = [...promoBanners];
                        next[idx] = { ...next[idx], imageUrl: url };
                        setContent({ ...content, promoBanners: next });
                        showToast('Banner image uploaded!');
                      }}
                      onError={showToast}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={b.bgTone || '#FFF1EC'}
                      onChange={(e) => {
                        const next = [...promoBanners];
                        next[idx] = { ...next[idx], bgTone: e.target.value };
                        setContent({ ...content, promoBanners: next });
                      }}
                      className="w-8 h-7 rounded border border-outline-soft"
                    />
                    <input
                      value={b.link}
                      onChange={(e) => {
                        const next = [...promoBanners];
                        next[idx] = { ...next[idx], link: e.target.value };
                        setContent({ ...content, promoBanners: next });
                      }}
                      placeholder="/catalog"
                      className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-white border border-outline-soft text-[11px]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setContent({ ...content, promoBanners: promoBanners.filter((_, i) => i !== idx) })}
                    className="justify-self-end p-1.5 text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* LAYOUT VISIBILITY TOGGLES */}
        {tab === 'layout' && (
          <div className="space-y-4">
            <div>
              <h3 className="font-display font-bold text-lg text-ink">Homepage Section Toggles</h3>
              <p className="text-xs text-ink-subtle">Show or hide any section of your storefront in 1 click</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { key: 'showCategoryStrip' as const, label: 'Top Category Icon Strip' },
                { key: 'showHeroCarousel' as const, label: 'Multi-Slide Hero Carousel' },
                { key: 'showBankOffers' as const, label: 'Bank & Coupon Offers Strip' },
                { key: 'showDealsSection' as const, label: 'Deals of the Day Countdown' },
                { key: 'showPromoGrid' as const, label: '3-Column Promo Banner Grid' },
                { key: 'showTrustStrip' as const, label: 'Trust Badges Strip' },
                { key: 'showBestsellers' as const, label: 'Bestsellers Product Grid' },
                { key: 'showCategoryShelves' as const, label: 'Top Picks by Category Shelves' },
                { key: 'show3dShowcase' as const, label: 'Interactive WebGL 3D Showcase' },
                { key: 'showNotices' as const, label: 'Store Bulletins & Notices' },
                { key: 'showHeritageStory' as const, label: 'Heritage Story & Stats Banner' },
              ].map((item) => (
                <label
                  key={item.key}
                  className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition ${
                    vis[item.key] ? 'border-primary/40 bg-primary-soft/20' : 'border-outline-soft bg-canvas'
                  }`}
                >
                  <span className="text-sm font-bold text-ink">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(vis[item.key])}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        layoutVisibility: { ...vis, [item.key]: e.target.checked },
                      })
                    }
                    className="w-4 h-4 rounded accent-primary"
                  />
                </label>
              ))}
            </div>
          </div>
        )}

        {/* BRAND & HEADER */}
        {tab === 'brand' && (
          <div className="space-y-4">
            <h3 className="font-display font-bold text-lg text-ink">Brand Identity &amp; Top Header</h3>
            <div className="flex items-center gap-4 p-4 rounded-xl bg-surface-low border border-outline-soft">
              <div className="w-12 h-12 rounded-xl bg-primary text-white flex items-center justify-center">
                <DynamicIcon name={content.brand.iconName} className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <div className="text-xs font-bold text-ink">Logo Emblem Icon</div>
                <div className="text-[11px] text-ink-subtle">Currently: {content.brand.iconName}</div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setPickerState({
                    value: content.brand.iconName,
                    onSelect: (icon) => setContent({ ...content, brand: { ...content.brand, iconName: icon } }),
                  })
                }
                className="px-3.5 py-2 rounded-lg bg-white border border-outline-variant text-xs font-bold text-primary"
              >
                Change Icon
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Store Name</label>
                <input
                  value={content.brand.name}
                  onChange={(e) => setContent({ ...content, brand: { ...content.brand, name: e.target.value } })}
                  className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Header Tagline</label>
                <input
                  value={content.brand.tagline}
                  onChange={(e) => setContent({ ...content, brand: { ...content.brand, tagline: e.target.value } })}
                  className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Custom Logo Image URL (optional)</label>
                <div className="flex items-center gap-2">
                  {content.brand.logoUrl && (
                    <img src={resolveAssetUrl(content.brand.logoUrl)} alt="" className="w-9 h-9 rounded-lg object-cover border border-outline-soft shrink-0" />
                  )}
                  <input
                    value={content.brand.logoUrl || ''}
                    onChange={(e) => setContent({ ...content, brand: { ...content.brand, logoUrl: e.target.value } })}
                    placeholder="https://... or upload image"
                    className="flex-1 px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                  />
                  <ImageUploadBtn
                    label="Upload Logo"
                    onUploaded={(url) => {
                      setContent({ ...content, brand: { ...content.brand, logoUrl: url } });
                      showToast('Logo uploaded! Click Publish Live to save.');
                    }}
                    onError={showToast}
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Search Bar Placeholder Text</label>
                <input
                  value={content.header.searchPlaceholder}
                  onChange={(e) => setContent({ ...content, header: { ...content.header, searchPlaceholder: e.target.value } })}
                  className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Catalog Nav Label</label>
                <input
                  value={content.header.catalogLabel}
                  onChange={(e) => setContent({ ...content, header: { ...content.header, catalogLabel: e.target.value } })}
                  className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Cart Label</label>
                <input
                  value={content.header.cartLabel}
                  onChange={(e) => setContent({ ...content, header: { ...content.header, cartLabel: e.target.value } })}
                  className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={content.header.showLocationBar !== false}
                  onChange={(e) => setContent({ ...content, header: { ...content.header, showLocationBar: e.target.checked } })}
                  className="rounded accent-primary"
                />
                Show Delivery Pincode Selector in Header
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={content.header.showAnnouncementBar !== false}
                  onChange={(e) => setContent({ ...content, header: { ...content.header, showAnnouncementBar: e.target.checked } })}
                  className="rounded accent-primary"
                />
                Show Top Announcement Strip
              </label>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Brand Short Story (Footer)</label>
                <textarea
                  rows={2}
                  value={content.brand.shortStory}
                  onChange={(e) => setContent({ ...content, brand: { ...content.brand, shortStory: e.target.value } })}
                  className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Registered Office Address</label>
                <input
                  value={content.brand.officeAddress}
                  onChange={(e) => setContent({ ...content, brand: { ...content.brand, officeAddress: e.target.value } })}
                  className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {/* TRUST STRIP */}
        {tab === 'trust' && (
          <div className="space-y-4">
            <h3 className="font-display font-bold text-lg text-ink">Trust Strip Icons &amp; Badges</h3>
            {content.trustStrip.map((item, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-surface-low border border-outline-soft flex flex-col sm:flex-row sm:items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setPickerState({
                      value: item.icon,
                      onSelect: (icon) => {
                        const next = [...content.trustStrip];
                        next[idx] = { ...next[idx], icon };
                        setContent({ ...content, trustStrip: next });
                      },
                    })
                  }
                  className="w-12 h-12 rounded-xl bg-white border border-outline-variant text-primary flex items-center justify-center shrink-0 hover:bg-primary-soft/30"
                >
                  <DynamicIcon name={item.icon} className="w-5 h-5" />
                </button>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1">
                  <input
                    value={item.title}
                    onChange={(e) => {
                      const next = [...content.trustStrip];
                      next[idx] = { ...next[idx], title: e.target.value };
                      setContent({ ...content, trustStrip: next });
                    }}
                    className="px-3 py-2 rounded-lg bg-white border border-outline-soft text-sm font-semibold"
                  />
                  <input
                    value={item.subtitle}
                    onChange={(e) => {
                      const next = [...content.trustStrip];
                      next[idx] = { ...next[idx], subtitle: e.target.value };
                      setContent({ ...content, trustStrip: next });
                    }}
                    className="px-3 py-2 rounded-lg bg-white border border-outline-soft text-sm"
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* CATEGORIES & ICONS */}
        {tab === 'categories' && (
          <div className="space-y-4">
            <h3 className="font-display font-bold text-lg text-ink">Home Category Strip &amp; Icons</h3>
            <div className="flex flex-wrap gap-2 p-4 rounded-xl bg-surface-low border border-outline-soft items-center">
              <button
                type="button"
                onClick={() => setPickerState({ value: newCatIcon, onSelect: (i) => setNewCatIcon(i) })}
                className="w-10 h-10 rounded-lg bg-white border border-outline-variant text-primary flex items-center justify-center"
              >
                <DynamicIcon name={newCatIcon} className="w-5 h-5" />
              </button>
              <input
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="New category name (e.g. Whole Spices)"
                className="flex-1 min-w-[160px] px-3 py-2 rounded-lg bg-white border border-outline-soft text-sm"
              />
              <input
                value={newCatImg}
                onChange={(e) => setNewCatImg(e.target.value)}
                placeholder="Image URL"
                className="w-40 px-3 py-2 rounded-lg bg-white border border-outline-soft text-xs"
              />
              <ImageUploadBtn
                label="Upload"
                onUploaded={(url) => {
                  setNewCatImg(url);
                  showToast('Category image uploaded!');
                }}
                onError={showToast}
              />
              <button
                type="button"
                onClick={addCategory}
                className="px-4 py-2 rounded-lg bg-primary text-white text-xs font-bold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>

            <div className="space-y-2.5">
              {categories.map((c) => (
                <div key={c.id} className="p-3 rounded-xl border border-outline-soft flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPickerState({ value: c.icon, onSelect: (icon) => updateCat(c, { icon }) })}
                    className="w-10 h-10 rounded-lg bg-primary-soft/50 text-primary flex items-center justify-center shrink-0"
                  >
                    <DynamicIcon name={c.icon} className="w-5 h-5" />
                  </button>
                  <input
                    defaultValue={c.name}
                    onBlur={(e) => e.target.value !== c.name && updateCat(c, { name: e.target.value })}
                    className="flex-1 min-w-[140px] px-3 py-1.5 rounded-lg border border-outline-soft bg-canvas text-sm font-semibold"
                  />
                  {c.imageUrl && (
                    <img src={resolveAssetUrl(c.imageUrl)} alt="" className="w-9 h-9 rounded-lg object-cover border border-outline-soft shrink-0" />
                  )}
                  <input
                    key={c.imageUrl}
                    defaultValue={c.imageUrl}
                    onBlur={(e) => e.target.value !== c.imageUrl && updateCat(c, { imageUrl: e.target.value })}
                    placeholder="Image URL"
                    className="w-40 px-2.5 py-1.5 rounded-lg border border-outline-soft bg-canvas text-xs"
                  />
                  <ImageUploadBtn
                    label=""
                    onUploaded={(url) => {
                      updateCat(c, { imageUrl: url });
                      showToast('Category photo updated!');
                    }}
                    onError={showToast}
                  />
                  <button
                    type="button"
                    onClick={() => deleteCat(c.id)}
                    className="p-2 text-ink-subtle hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SECTIONS & HERITAGE */}
        {tab === 'sections' && (
          <div className="space-y-4">
            <h3 className="font-display font-bold text-lg text-ink">Page Section Headings &amp; Heritage Story</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Bestsellers Heading</label>
                <input
                  value={content.sections.bestsellersTitle}
                  onChange={(e) => setContent({ ...content, sections: { ...content.sections, bestsellersTitle: e.target.value } })}
                  className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Bestsellers Subtitle</label>
                <input
                  value={content.sections.bestsellersSubtitle}
                  onChange={(e) => setContent({ ...content, sections: { ...content.sections, bestsellersSubtitle: e.target.value } })}
                  className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">3D Section Heading</label>
                <input
                  value={content.sections.featured3dTitle}
                  onChange={(e) => setContent({ ...content, sections: { ...content.sections, featured3dTitle: e.target.value } })}
                  className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Notices Heading</label>
                <input
                  value={content.sections.noticesTitle}
                  onChange={(e) => setContent({ ...content, sections: { ...content.sections, noticesTitle: e.target.value } })}
                  className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Heritage Story Headline</label>
                <input
                  value={content.sections.heritageTitle}
                  onChange={(e) => setContent({ ...content, sections: { ...content.sections, heritageTitle: e.target.value } })}
                  className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Heritage Story Body</label>
                <textarea
                  rows={3}
                  value={content.sections.heritageBody}
                  onChange={(e) => setContent({ ...content, sections: { ...content.sections, heritageBody: e.target.value } })}
                  className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {/* FOOTER & LINKS */}
        {tab === 'footer' && (
          <div className="space-y-5">
            <h3 className="font-display font-bold text-lg text-ink">Footer Text, Links &amp; Copyright</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Shop Column Heading</label>
                <input
                  value={content.footer.shopHeading}
                  onChange={(e) => setContent({ ...content, footer: { ...content.footer, shopHeading: e.target.value } })}
                  className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-ink-subtle block mb-1">Customer Care Heading</label>
                <input
                  value={content.footer.careHeading}
                  onChange={(e) => setContent({ ...content, footer: { ...content.footer, careHeading: e.target.value } })}
                  className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <div className="text-xs font-bold text-ink-subtle uppercase">Shop Links</div>
                {content.footer.shopLinks.map((lnk, idx) => (
                  <div key={idx} className="flex gap-2">
                    <input
                      value={lnk.label}
                      onChange={(e) => {
                        const next = [...content.footer.shopLinks];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setContent({ ...content, footer: { ...content.footer, shopLinks: next } });
                      }}
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-outline-soft bg-canvas text-xs"
                    />
                    <input
                      value={lnk.to}
                      onChange={(e) => {
                        const next = [...content.footer.shopLinks];
                        next[idx] = { ...next[idx], to: e.target.value };
                        setContent({ ...content, footer: { ...content.footer, shopLinks: next } });
                      }}
                      className="w-36 px-2.5 py-1.5 rounded-lg border border-outline-soft bg-canvas text-xs"
                    />
                  </div>
                ))}
              </div>
              <div className="space-y-2">
                <div className="text-xs font-bold text-ink-subtle uppercase">Customer Care Links</div>
                {content.footer.careLinks.map((lnk, idx) => (
                  <div key={idx} className="flex gap-2">
                    <input
                      value={lnk.label}
                      onChange={(e) => {
                        const next = [...content.footer.careLinks];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setContent({ ...content, footer: { ...content.footer, careLinks: next } });
                      }}
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-outline-soft bg-canvas text-xs"
                    />
                    <input
                      value={lnk.to}
                      onChange={(e) => {
                        const next = [...content.footer.careLinks];
                        next[idx] = { ...next[idx], to: e.target.value };
                        setContent({ ...content, footer: { ...content.footer, careLinks: next } });
                      }}
                      className="w-36 px-2.5 py-1.5 rounded-lg border border-outline-soft bg-canvas text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-ink-subtle block mb-1">Copyright Line</label>
              <input
                value={content.brand.copyright}
                onChange={(e) => setContent({ ...content, brand: { ...content.brand, copyright: e.target.value } })}
                className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
              />
            </div>
          </div>
        )}

        {/* COUPONS */}
        {tab === 'coupons' && (
          <div className="space-y-4">
            <h3 className="font-display font-bold text-lg text-ink">Promo Coupons</h3>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 p-4 rounded-xl bg-surface-low border border-outline-soft">
              <input
                value={newCode}
                onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                placeholder="CODE (e.g. SPICE15)"
                className="px-3 py-2 rounded-lg bg-white border border-outline-soft text-xs font-price uppercase"
              />
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as 'percent' | 'flat')}
                className="px-3 py-2 rounded-lg bg-white border border-outline-soft text-xs"
              >
                <option value="percent">% Percent Off</option>
                <option value="flat">₹ Flat Off</option>
              </select>
              <input
                type="number"
                value={newVal}
                onChange={(e) => setNewVal(Number(e.target.value))}
                placeholder={newType === 'flat' ? '₹ off' : '% off'}
                className="px-3 py-2 rounded-lg bg-white border border-outline-soft text-xs font-price"
              />
              <input
                type="number"
                value={newMin}
                onChange={(e) => setNewMin(Number(e.target.value))}
                placeholder="Min order ₹"
                className="px-3 py-2 rounded-lg bg-white border border-outline-soft text-xs font-price"
              />
              <button
                type="button"
                onClick={addCoupon}
                className="px-4 py-2 rounded-lg bg-primary text-white text-xs font-bold"
              >
                + Add Coupon
              </button>
            </div>
            <div className="space-y-2">
              {coupons.map((cp) => (
                <div key={cp.id} className="p-3.5 rounded-xl border border-outline-soft flex items-center justify-between">
                  <div>
                    <span className="font-price font-bold text-primary text-sm">{cp.code}</span>
                    <span className="text-xs text-ink-muted ml-2">{cp.description}</span>
                  </div>
                  <button onClick={() => deleteCoupon(cp.id)} className="p-1.5 text-ink-subtle hover:text-red-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {pickerState && (
        <IconPickerModal
          value={pickerState.value}
          onSelect={pickerState.onSelect}
          onClose={() => setPickerState(null)}
        />
      )}
    </AdminShell>
  );
}
