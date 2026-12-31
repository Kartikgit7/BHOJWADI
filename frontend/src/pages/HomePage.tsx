import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Megaphone, Box, Clock, Copy, Check, History, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { DynamicIcon } from '../lib/icons';
import { ProductCard } from '../components/ProductCard';
import { Spice3DViewer } from '../components/Spice3DViewer';
import { HeroCarousel } from '../components/HeroCarousel';
import { discountPercent, resolveAssetUrl } from '../lib/api';

function useCountdown(endsAt?: string) {
  const [left, setLeft] = useState('00 : 00 : 00');
  useEffect(() => {
    if (!endsAt) return;
    const tick = () => {
      const diff = Math.max(0, new Date(endsAt).getTime() - Date.now());
      const hrs = Math.floor(diff / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      const pad = (n: number) => String(n).padStart(2, '0');
      setLeft(`${pad(hrs)}h : ${pad(mins)}m : ${pad(secs)}s`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endsAt]);
  return left;
}

export function HomePage() {
  const { content, categories, products, notices, recentlyViewed, showToast, loading } = useStore();
  const featured3dProducts = products.filter((p) => p.isFeatured3d);
  const [active3dSlug, setActive3dSlug] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState<string>('');

  const vis = {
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
    ...(content?.layoutVisibility || {}),
  };

  const countdown = useCountdown(content?.dealsSection?.endsAt);

  const selected3d =
    featured3dProducts.find((p) => p.slug === active3dSlug) ||
    featured3dProducts[0] ||
    products[0];

  const dealProducts = useMemo(() => {
    return [...products]
      .sort((a, b) => {
        const da = discountPercent(a.variants[0]?.mrp || 0, a.variants[0]?.price || 0);
        const db = discountPercent(b.variants[0]?.mrp || 0, b.variants[0]?.price || 0);
        return db - da;
      })
      .slice(0, 6);
  }, [products]);

  const bestsellers = products.filter((p) => p.isBestseller);
  const displayBestsellers = bestsellers.length > 0 ? bestsellers : products.slice(0, 4);

  const recentProducts = useMemo(() => {
    return recentlyViewed
      .map((id) => products.find((p) => p.id === id))
      .filter(Boolean) as typeof products;
  }, [recentlyViewed, products]);

  const slides =
    content?.heroSlides && content.heroSlides.length > 0
      ? content.heroSlides
      : content?.hero
      ? [
          {
            id: 'default',
            badge: content.hero.badgeText,
            title: content.hero.headline,
            subtitle: content.hero.subtitle,
            ctaText: content.hero.primaryCta,
            ctaLink: '/catalog',
            secondaryCtaText: content.hero.secondaryCta,
            secondaryCtaLink: '/product/royal-brass-masala-dabba',
            imageUrl: content.hero.imageUrl,
            bgColor: '#2A1D18',
            accentColor: '#D98218',
            isActive: true,
          },
        ]
      : [];

  const copyOfferCode = (code: string) => {
    if (!code) return;
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    showToast(`Coupon "${code}" copied! Apply at checkout.`);
    setTimeout(() => setCopiedCode(''), 1800);
  };

  if (loading || !content) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 md:px-6 py-16 text-center text-ink-subtle">
        <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-3" />
        Loading Bhojwadi Masale…
      </div>
    );
  }

  return (
    <main className="max-w-[1320px] mx-auto px-3.5 md:px-6 pt-4 md:pt-5 space-y-6 md:space-y-8">
      {/* 1. Flipkart-style Category Strip */}
      {vis.showCategoryStrip && categories.length > 0 && (
        <section className="bg-white rounded-xl border border-outline-soft shadow-card px-3 py-3 md:px-4 md:py-3.5">
          <div className="flex gap-3 md:gap-4 overflow-x-auto no-scrollbar">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/catalog?category=${encodeURIComponent(cat.slug)}`}
                className="shrink-0 w-[88px] md:flex-1 md:min-w-[105px] flex flex-col items-center gap-1.5 group"
              >
                <div className="w-14 h-14 md:w-16 md:h-16 rounded-2xl overflow-hidden bg-surface-low border border-outline-soft group-hover:border-primary/50 group-hover:scale-105 transition shadow-sm">
                  <img
                    src={resolveAssetUrl(cat.imageUrl)}
                    alt={cat.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="text-[11px] md:text-xs font-bold text-ink text-center leading-tight group-hover:text-primary transition line-clamp-1">
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 2. Multi-Slide Hero Carousel */}
      {vis.showHeroCarousel && slides.length > 0 && <HeroCarousel slides={slides} />}

      {/* 3. Bank & Coupon Offers Strip */}
      {vis.showBankOffers && content.bankOffers && content.bankOffers.length > 0 && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {content.bankOffers.map((offer) => (
            <button
              key={offer.id}
              type="button"
              onClick={() => copyOfferCode(offer.code)}
              className="text-left bg-white rounded-lg border border-outline-soft hover:border-primary/50 p-3.5 flex items-center gap-3 shadow-card transition group"
            >
              <div className="w-10 h-10 rounded-lg bg-primary-soft/70 text-primary flex items-center justify-center shrink-0">
                <DynamicIcon name={offer.icon} className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-extrabold text-ink truncate">{offer.title}</div>
                <div className="text-[11px] text-ink-subtle truncate">{offer.subtitle}</div>
              </div>
              {offer.code && (
                <span className="shrink-0 px-2 py-1 rounded bg-surface-low text-[10px] font-price font-bold text-primary flex items-center gap-1 group-hover:bg-primary group-hover:text-white transition">
                  {copiedCode === offer.code ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  {offer.code}
                </span>
              )}
            </button>
          ))}
        </section>
      )}

      {/* 4. Deals of the Day (with LIVE Countdown Timer) */}
      {vis.showDealsSection && (content.dealsSection?.enabled ?? true) && dealProducts.length > 0 && (
        <section
          className="rounded-xl border border-outline-soft shadow-card overflow-hidden"
          style={{ backgroundColor: content.dealsSection?.bgColor || '#FFFFFF' }}
        >
          <div className="px-4 md:px-6 py-4 border-b border-outline-soft flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-primary-soft/40 via-white to-secondary-soft/40">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display font-extrabold text-xl md:text-2xl text-ink">
                    {content.dealsSection?.title || 'Deals of the Day'}
                  </h2>
                  {content.dealsSection?.badgeText && (
                    <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-extrabold animate-pulse">
                      {content.dealsSection.badgeText}
                    </span>
                  )}
                </div>
                <p className="text-xs text-ink-subtle mt-0.5">
                  {content.dealsSection?.subtitle || 'Grab limited harvest deals before time runs out'}
                </p>
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-heritage-950 text-amber-300 font-price font-bold text-xs shadow-sm">
                <Clock className="w-3.5 h-3.5" />
                {countdown} Left
              </div>
            </div>

            <Link
              to={content.dealsSection?.viewAllLink || '/catalog?sort=discount'}
              className="px-4 py-2 btn-themed bg-primary hover:bg-primary-hover text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
            >
              View All Deals <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="p-4 md:p-5 flex gap-3.5 overflow-x-auto no-scrollbar">
            {dealProducts.map((p) => (
              <div key={p.id} className="w-[215px] md:w-[240px] shrink-0">
                <ProductCard product={p} compact />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 5. 3-Column Flipkart Promo Banner Grid */}
      {vis.showPromoGrid && content.promoBanners && content.promoBanners.length > 0 && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {content.promoBanners.map((b) => (
            <Link
              key={b.id}
              to={b.link || '/catalog'}
              className="rounded-xl border border-outline-soft p-5 flex items-center justify-between gap-4 hover:shadow-hover transition group overflow-hidden"
              style={{ backgroundColor: b.bgTone || '#FFF1EC' }}
            >
              <div className="min-w-0">
                <span className="inline-block px-2 py-0.5 rounded bg-white/85 text-primary text-[10.5px] font-extrabold mb-1.5">
                  {b.discountText}
                </span>
                <h3 className="font-display font-extrabold text-lg text-ink group-hover:text-primary transition">
                  {b.title}
                </h3>
                <p className="text-xs text-ink-muted mt-1 line-clamp-2">{b.subtitle}</p>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-primary mt-3">
                  Shop Now <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
              <img
                src={resolveAssetUrl(b.imageUrl || '/images/image_1.png')}
                alt={b.title}
                className="w-24 h-24 md:w-28 md:h-28 rounded-xl object-cover shadow-sm shrink-0 group-hover:scale-105 transition"
              />
            </Link>
          ))}
        </section>
      )}

      {/* 6. Trust Strip */}
      {vis.showTrustStrip && (
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          {(content.trustStrip || []).map((item, idx) => (
            <div
              key={idx}
              className="bg-white rounded-lg border border-outline-soft p-3.5 md:p-4 flex items-center gap-3 shadow-card"
            >
              <div className="w-10 h-10 rounded-full bg-primary-soft/65 text-primary flex items-center justify-center shrink-0">
                <DynamicIcon name={item.icon} className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs md:text-sm font-bold text-ink truncate">{item.title}</div>
                <div className="text-[11px] md:text-xs text-ink-subtle truncate">{item.subtitle}</div>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* 7. Bestsellers Grid */}
      {vis.showBestsellers && (
        <section className="bg-white rounded-xl border border-outline-soft p-4 md:p-6 shadow-card">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-primary mb-1">
                <Sparkles className="w-3.5 h-3.5" /> Customer Favorites
              </div>
              <h2 className="font-display font-extrabold text-xl md:text-[26px] text-ink tracking-tight">
                {content.sections.bestsellersTitle}
              </h2>
              <p className="text-xs md:text-sm text-ink-subtle mt-0.5">
                {content.sections.bestsellersSubtitle}
              </p>
            </div>
            <Link
              to="/catalog"
              className="inline-flex items-center gap-1.5 text-xs md:text-sm font-bold text-primary hover:underline"
            >
              {content.sections.viewAllLabel} ({products.length})
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 md:gap-5">
            {displayBestsellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 8. Category-Wise Explore Shelves (Flipkart Style) */}
      {vis.showCategoryShelves && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {categories.slice(0, 2).map((cat) => {
            const catItems = products.filter((p) => p.categorySlug === cat.slug);
            const displayItems = catItems.length > 0 ? catItems.slice(0, 4) : products.slice(0, 2);
            return (
              <div
                key={cat.id}
                className="bg-white rounded-xl border border-outline-soft p-5 shadow-card flex flex-col"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-primary-soft/60 text-primary flex items-center justify-center">
                      <DynamicIcon name={cat.icon} className="w-4 h-4" />
                    </div>
                    <h3 className="font-display font-bold text-lg text-ink">Top in {cat.name}</h3>
                  </div>
                  <Link
                    to={`/catalog?category=${encodeURIComponent(cat.slug)}`}
                    className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center hover:bg-primary-hover transition"
                    title={`Explore ${cat.name}`}
                  >
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {displayItems.map((item) => (
                    <Link
                      key={item.id}
                      to={`/product/${item.slug}`}
                      className="rounded-lg border border-outline-soft p-2.5 hover:border-primary/40 hover:shadow-card transition group"
                    >
                      <div className="aspect-[4/3] rounded-md overflow-hidden bg-surface-low mb-2">
                        <img
                          src={resolveAssetUrl(item.imageUrl)}
                          alt={item.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition"
                        />
                      </div>
                      <div className="text-xs font-bold text-ink truncate">{item.name}</div>
                      <div className="text-[11px] font-bold text-success mt-0.5">
                        {discountPercent(item.variants[0]?.mrp || 0, item.variants[0]?.price || 0) > 0
                          ? `Min. ${discountPercent(item.variants[0]?.mrp || 0, item.variants[0]?.price || 0)}% Off`
                          : item.subtitle}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* 9. Interactive 3D Packaging Showcase */}
      {vis.show3dShowcase && selected3d && (
        <section className="bg-white rounded-xl border border-outline-soft shadow-card overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 p-6 md:p-9 flex flex-col justify-center">
            <span className="inline-flex w-fit items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-soft text-secondary text-xs font-bold mb-3">
              <Box className="w-3.5 h-3.5" />
              Live WebGL 3D Preview
            </span>
            <h2 className="font-display font-bold text-2xl md:text-3xl text-ink leading-tight">
              {content.sections.featured3dTitle}
            </h2>
            <p className="text-sm text-ink-muted leading-relaxed mt-3">
              {content.sections.featured3dSubtitle}
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              {featured3dProducts.slice(0, 5).map((p) => {
                const active = p.id === selected3d.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setActive3dSlug(p.slug)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition ${
                      active
                        ? 'bg-primary text-white border-primary'
                        : 'bg-surface-low text-ink border-outline-soft hover:border-primary/40'
                    }`}
                  >
                    {p.name}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex items-center gap-3">
              <Link
                to={`/product/${selected3d.slug}`}
                className="px-5 py-2.5 btn-themed bg-primary hover:bg-primary-hover text-white text-sm font-semibold transition"
              >
                Inspect {selected3d.name} →
              </Link>
              <span className="text-xs font-price font-bold text-ink-subtle uppercase">
                Shape: {selected3d.model3d?.shape || 'pouch'}
              </span>
            </div>
          </div>

          <div className="lg:col-span-7 p-4 md:p-6">
            <Spice3DViewer
              config={selected3d.model3d}
              brandName={content.brand.name}
              height={390}
            />
          </div>
        </section>
      )}

      {/* 10. Recently Viewed */}
      {recentProducts.length > 0 && (
        <section className="bg-white rounded-xl border border-outline-soft p-4 md:p-6 shadow-card">
          <div className="flex items-center gap-2 mb-4">
            <History className="w-5 h-5 text-primary" />
            <h2 className="font-display font-bold text-lg md:text-xl text-ink">Recently Viewed</h2>
          </div>
          <div className="flex gap-3.5 overflow-x-auto no-scrollbar">
            {recentProducts.map((p) => (
              <div key={p.id} className="w-[205px] shrink-0">
                <ProductCard product={p} compact />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 11. Store Notices & Fresh Harvest Bulletins */}
      {vis.showNotices && notices.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Megaphone className="w-5 h-5 text-primary" />
            <h2 className="font-display font-bold text-xl md:text-2xl text-ink">
              {content.sections.noticesTitle}
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {notices.slice(0, 3).map((n) => (
              <div
                key={n.id}
                className="bg-white rounded-lg border border-outline-soft p-4 shadow-card"
              >
                <span className="inline-block px-2 py-0.5 rounded-sm text-[11px] font-bold bg-secondary-soft text-secondary mb-2">
                  {n.category}
                </span>
                <h3 className="font-display font-bold text-base text-ink">{n.title}</h3>
                <p className="text-xs text-ink-muted mt-1.5 leading-relaxed">{n.message}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 12. Heritage Story Banner */}
      {vis.showHeritageStory && (
        <section className="rounded-xl overflow-hidden kpi-pattern-dark text-white p-7 md:p-11 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <h2 className="font-display font-extrabold text-2xl md:text-3xl leading-tight">
              {content.sections.heritageTitle}
            </h2>
            <p className="text-sm md:text-base text-white/80 leading-relaxed mt-3 max-w-2xl">
              {content.sections.heritageBody}
            </p>
          </div>
          <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
            {(content.sections.heritageStats || []).map((st, idx) => (
              <div
                key={idx}
                className="rounded-lg bg-white/10 border border-white/15 p-4 backdrop-blur-sm"
              >
                <div className="font-display font-extrabold text-2xl md:text-3xl text-amber-300">
                  {st.value}
                </div>
                <div className="text-xs text-white/85 mt-0.5">{st.label}</div>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
