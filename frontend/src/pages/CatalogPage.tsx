import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { discountPercent } from '../lib/api';

const PACK_SIZES = ['100g', '200g', '250g', '500g'];
const SPICE_LEVELS = ['Mild & Aromatic', 'Medium Everyday', 'Fiery / Extra Teekha'];

export function CatalogPage() {
  const { content, categories, products } = useStore();
  const [params, setParams] = useSearchParams();

  const urlCat = params.get('category') || '';
  const urlSort = params.get('sort') || '';
  const searchQuery = (params.get('q') || '').trim().toLowerCase();

  const [selectedCats, setSelectedCats] = useState<string[]>(urlCat ? [urlCat] : []);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [selectedSpice, setSelectedSpice] = useState<string>('');
  const [minRating, setMinRating] = useState<number>(0);
  const [minDiscount, setMinDiscount] = useState<number>(0);
  const [maxPrice, setMaxPrice] = useState<number>(2000);
  const [sortBy, setSortBy] = useState<'popular' | 'low' | 'high' | 'discount' | 'new'>(
    (urlSort === 'discount' ? 'discount' : 'popular')
  );
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Sync URL ?category= changes
  useEffect(() => {
    setSelectedCats(urlCat ? [urlCat] : []);
  }, [urlCat]);

  useEffect(() => {
    if (urlSort === 'discount') setSortBy('discount');
  }, [urlSort]);

  const toggleCat = (slug: string) => {
    setSelectedCats((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const toggleSize = (size: string) => {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  };

  const clearAll = () => {
    setSelectedCats([]);
    setSelectedSizes([]);
    setSelectedSpice('');
    setMinRating(0);
    setMinDiscount(0);
    setMaxPrice(2000);
    setParams({});
  };

  const activeFilterCount =
    selectedCats.length +
    selectedSizes.length +
    (selectedSpice ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (minDiscount > 0 ? 1 : 0) +
    (maxPrice < 2000 ? 1 : 0);

  const filtered = useMemo(() => {
    let list = [...products];
    if (searchQuery) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(searchQuery) ||
          p.fullTitle.toLowerCase().includes(searchQuery) ||
          p.subtitle.toLowerCase().includes(searchQuery) ||
          p.description.toLowerCase().includes(searchQuery) ||
          p.origin.toLowerCase().includes(searchQuery) ||
          p.categorySlug.toLowerCase().includes(searchQuery)
      );
    }
    if (selectedCats.length > 0) {
      list = list.filter((p) => selectedCats.includes(p.categorySlug));
    }
    if (selectedSizes.length > 0) {
      list = list.filter((p) =>
        p.variants.some((v) =>
          selectedSizes.some((sz) => v.weight.toLowerCase().includes(sz.toLowerCase()))
        )
      );
    }
    if (selectedSpice) {
      list = list.filter((p) => p.spiceLevel === selectedSpice);
    }
    if (minRating > 0) {
      list = list.filter((p) => p.rating >= minRating);
    }
    if (minDiscount > 0) {
      list = list.filter((p) =>
        discountPercent(p.variants[0]?.mrp || 0, p.variants[0]?.price || 0) >= minDiscount
      );
    }
    if (maxPrice < 2000) {
      list = list.filter((p) => (p.variants[0]?.price || 0) <= maxPrice);
    }

    if (sortBy === 'low') {
      list.sort((a, b) => (a.variants[0]?.price || 0) - (b.variants[0]?.price || 0));
    } else if (sortBy === 'high') {
      list.sort((a, b) => (b.variants[0]?.price || 0) - (a.variants[0]?.price || 0));
    } else if (sortBy === 'discount') {
      list.sort(
        (a, b) =>
          discountPercent(b.variants[0]?.mrp || 0, b.variants[0]?.price || 0) -
          discountPercent(a.variants[0]?.mrp || 0, a.variants[0]?.price || 0)
      );
    } else if (sortBy === 'new') {
      list.sort((a, b) => b.id - a.id);
    } else {
      list.sort((a, b) => b.reviewCount - a.reviewCount);
    }
    return list;
  }, [products, searchQuery, selectedCats, selectedSizes, selectedSpice, minRating, minDiscount, maxPrice, sortBy]);

  const filterPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-outline-soft">
        <h3 className="font-display font-bold text-lg text-ink">
          Filters {activeFilterCount > 0 && <span className="text-xs text-primary">({activeFilterCount})</span>}
        </h3>
        <button
          type="button"
          onClick={clearAll}
          className="text-xs font-bold text-primary hover:underline"
        >
          CLEAR ALL
        </button>
      </div>

      {/* Active Chips */}
      {activeFilterCount > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedCats.map((slug) => (
            <button
              key={slug}
              type="button"
              onClick={() => toggleCat(slug)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-surface-low text-[11px] font-semibold text-ink hover:bg-surface-high"
            >
              {slug.replace('-', ' ')} <X className="w-3 h-3" />
            </button>
          ))}
          {selectedSpice && (
            <button
              type="button"
              onClick={() => setSelectedSpice('')}
              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-surface-low text-[11px] font-semibold text-ink"
            >
              {selectedSpice} <X className="w-3 h-3" />
            </button>
          )}
          {minDiscount > 0 && (
            <button
              type="button"
              onClick={() => setMinDiscount(0)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-surface-low text-[11px] font-semibold text-ink"
            >
              {minDiscount}%+ off <X className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      {/* Price Range */}
      <div>
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-ink-subtle mb-2">
          <span>Max Price</span>
          <span className="font-price text-primary">₹{maxPrice}</span>
        </div>
        <input
          type="range"
          min={100}
          max={2000}
          step={50}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-primary cursor-pointer"
        />
        <div className="flex justify-between text-[10px] font-price text-ink-subtle mt-1">
          <span>₹100</span>
          <span>₹2,000+</span>
        </div>
      </div>

      {/* Category */}
      <div>
        <div className="text-xs font-bold uppercase tracking-wide text-ink-subtle mb-2.5">
          Category
        </div>
        <div className="space-y-2">
          {categories.map((c) => {
            const count = products.filter((p) => p.categorySlug === c.slug).length;
            return (
              <label key={c.id} className="flex items-center gap-2.5 text-sm text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedCats.includes(c.slug)}
                  onChange={() => toggleCat(c.slug)}
                  className="rounded border-outline-variant text-primary focus:ring-primary/30"
                />
                <span className="flex-1">{c.name}</span>
                <span className="text-xs text-ink-subtle">({count})</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Discount */}
      <div>
        <div className="text-xs font-bold uppercase tracking-wide text-ink-subtle mb-2.5">
          Discount
        </div>
        <div className="space-y-2">
          {[10, 20, 25].map((d) => (
            <label key={d} className="flex items-center gap-2.5 text-sm text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={minDiscount === d}
                onChange={() => setMinDiscount(minDiscount === d ? 0 : d)}
                className="rounded border-outline-variant text-primary focus:ring-primary/30"
              />
              <span>{d}% or more</span>
            </label>
          ))}
        </div>
      </div>

      {/* Pack Size */}
      <div>
        <div className="text-xs font-bold uppercase tracking-wide text-ink-subtle mb-2.5">
          Pack Size
        </div>
        <div className="flex flex-wrap gap-2">
          {PACK_SIZES.map((sz) => {
            const active = selectedSizes.includes(sz);
            return (
              <button
                key={sz}
                type="button"
                onClick={() => toggleSize(sz)}
                className={`px-3 py-1.5 rounded-[6px] text-xs font-semibold border transition ${
                  active
                    ? 'bg-primary-soft/60 border-primary text-primary'
                    : 'bg-white border-outline-soft text-ink hover:border-primary/40'
                }`}
              >
                {sz}
              </button>
            );
          })}
        </div>
      </div>

      {/* Spice Level */}
      <div>
        <div className="text-xs font-bold uppercase tracking-wide text-ink-subtle mb-2.5">
          Spice Level
        </div>
        <div className="space-y-2">
          {SPICE_LEVELS.map((lvl) => (
            <label key={lvl} className="flex items-center gap-2.5 text-sm text-ink cursor-pointer">
              <input
                type="radio"
                name="spiceLevel"
                checked={selectedSpice === lvl}
                onChange={() => setSelectedSpice(lvl)}
                className="border-outline-variant text-primary focus:ring-primary/30"
              />
              <span>{lvl}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Ratings */}
      <div>
        <div className="text-xs font-bold uppercase tracking-wide text-ink-subtle mb-2.5">
          Customer Ratings
        </div>
        <div className="space-y-2">
          {[4.5, 4.0].map((r) => (
            <label key={r} className="flex items-center gap-2.5 text-sm text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={minRating === r}
                onChange={() => setMinRating(minRating === r ? 0 : r)}
                className="rounded border-outline-variant text-primary focus:ring-primary/30"
              />
              <span>{r.toFixed(1)} ★ &amp; above</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <main className="max-w-[1320px] mx-auto px-3.5 md:px-6 pt-5 md:pt-7">
      <div className="flex flex-col lg:flex-row gap-5">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-[270px] shrink-0">
          <div className="bg-white rounded-xl border border-outline-soft p-5 shadow-card sticky top-24">
            {filterPanel}
          </div>
        </aside>

        {/* Mobile Filter Drawer */}
        {mobileFilterOpen && (
          <div className="fixed inset-0 z-50 bg-black/45 lg:hidden flex justify-end">
            <div className="w-[310px] max-w-full bg-white h-full p-5 overflow-y-auto shadow-hover">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-outline-soft">
                <span className="font-display font-bold">Filter Masale</span>
                <button onClick={() => setMobileFilterOpen(false)} className="p-1.5 rounded-lg hover:bg-surface-low">
                  <X className="w-5 h-5" />
                </button>
              </div>
              {filterPanel}
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="mt-6 w-full py-2.5 btn-themed bg-primary text-white text-sm font-semibold"
              >
                Show {filtered.length} Products
              </button>
            </div>
          </div>
        )}

        {/* Results */}
        <section className="flex-1 min-w-0 bg-white rounded-xl border border-outline-soft p-4 md:p-6 shadow-card">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
            <div>
              <h1 className="font-display font-extrabold text-xl md:text-[24px] text-ink">
                {content?.sections.catalogTitle || 'Pure Indian Masale'}
                {searchQuery && <span className="text-primary"> — “{searchQuery}”</span>}
              </h1>
              <p className="text-xs text-ink-subtle mt-0.5">
                Showing {filtered.length} of {products.length} products
              </p>
            </div>

            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-low border border-outline-soft text-xs font-bold text-ink"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-primary" />
              Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
            </button>
          </div>

          {/* Sort Tabs (Flipkart style) */}
          <div className="flex items-center gap-4 overflow-x-auto no-scrollbar border-b border-outline-soft mb-5 text-xs md:text-sm">
            <span className="text-ink-subtle shrink-0 pb-2.5 font-bold">Sort By</span>
            {[
              { id: 'popular', label: 'Popularity' },
              { id: 'low', label: 'Price — Low to High' },
              { id: 'high', label: 'Price — High to Low' },
              { id: 'discount', label: 'Biggest Discount' },
              { id: 'new', label: 'Newest First' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSortBy(tab.id as any)}
                className={`shrink-0 pb-2.5 font-semibold border-b-2 transition ${
                  sortBy === tab.id
                    ? 'border-primary text-primary'
                    : 'border-transparent text-ink-muted hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="py-14 text-center">
              <p className="text-ink font-semibold">No spices match your filters.</p>
              <button
                type="button"
                onClick={clearAll}
                className="mt-3 px-4 py-2 btn-themed bg-primary text-white text-sm font-semibold"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 xl:grid-cols-3 gap-3.5 md:gap-5">
              {filtered.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
