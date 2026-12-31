import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Box, Heart, Eye, ShieldCheck, ShoppingCart } from 'lucide-react';
import type { Product } from '../types';
import { discountPercent, formatINR, resolveAssetUrl } from '../lib/api';
import { useStore } from '../context/StoreContext';

interface ProductCardProps {
  product: Product;
  compact?: boolean;
}

const BADGE_CLASSES: Record<string, string> = {
  primary: 'bg-primary text-white',
  amber: 'bg-amber-500 text-heritage-950',
  green: 'bg-success text-white',
  teal: 'bg-teal-700 text-white',
};

export function ProductCard({ product, compact = false }: ProductCardProps) {
  const { addToCart, isWishlisted, toggleWishlist, setQuickViewProduct } = useStore();
  const [variantIdx, setVariantIdx] = useState(0);
  const v =
    product.variants[variantIdx] ||
    product.variants[0] || { label: '100g', weight: '100g', price: 149, mrp: 195, stock: 10 };
  const off = discountPercent(v.mrp, v.price);
  const saved = isWishlisted(product.id);

  return (
    <article className="group bg-white rounded-lg border border-outline-soft hover:border-primary/40 shadow-card hover:shadow-hover transition-all duration-200 overflow-hidden flex flex-col">
      <div className="relative aspect-[4/3] bg-surface-low overflow-hidden">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <img
            src={resolveAssetUrl(product.imageUrl)}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
          />
        </Link>

        {product.badge && (
          <span
            className={`absolute top-2 left-2 px-2 py-0.5 rounded-sm text-[10px] font-extrabold uppercase tracking-wide shadow-sm ${
              BADGE_CLASSES[product.badgeTone] || BADGE_CLASSES.primary
            }`}
          >
            {product.badge}
          </span>
        )}

        {/* Wishlist + Quick View floating controls */}
        <div className="absolute top-2 right-2 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              toggleWishlist(product.id);
            }}
            aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
            className="w-7 h-7 rounded-full bg-white/95 hover:bg-white shadow-sm flex items-center justify-center transition"
          >
            <Heart
              className={`w-3.5 h-3.5 ${
                saved ? 'fill-red-500 text-red-500' : 'text-ink-subtle'
              }`}
            />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              setQuickViewProduct(product);
            }}
            aria-label="Quick view"
            className="w-7 h-7 rounded-full bg-white/95 hover:bg-white shadow-sm flex items-center justify-center transition opacity-90 group-hover:opacity-100"
          >
            <Eye className="w-3.5 h-3.5 text-ink-muted" />
          </button>
        </div>

        <span
          className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded-sm bg-heritage-950/75 text-white text-[10px] font-semibold flex items-center gap-1 backdrop-blur-[2px]"
          title="Interactive 3D view available"
        >
          <Box className="w-3 h-3" />
          3D
        </span>
      </div>

      <div className="p-3 md:p-3.5 flex flex-col flex-1">
        <Link to={`/product/${product.slug}`} className="block">
          <h3 className="font-display font-bold text-[14px] md:text-[15px] text-ink group-hover:text-primary transition line-clamp-1">
            {product.name}
          </h3>
          <p className="text-[11px] text-ink-subtle mt-0.5 line-clamp-1">{product.subtitle}</p>
        </Link>

        {/* Rating + Assured */}
        <div className="flex items-center justify-between gap-2 mt-2">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-sm bg-success text-white text-[10.5px] font-bold">
              {product.rating.toFixed(1)}
              <Star className="w-2.5 h-2.5 fill-white" />
            </span>
            <span className="text-[11px] text-ink-subtle">
              ({product.reviewCount.toLocaleString('en-IN')})
            </span>
          </div>
          {!compact && (
            <span className="hidden sm:inline-flex items-center gap-0.5 text-[10px] font-bold text-primary">
              <ShieldCheck className="w-3 h-3" /> Pure
            </span>
          )}
        </div>

        {/* Inline Pack Size Pills */}
        {!compact && product.variants.length > 1 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {product.variants.slice(0, 3).map((vr, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setVariantIdx(idx)}
                className={`px-2 py-0.5 rounded text-[10px] font-bold border transition ${
                  variantIdx === idx
                    ? 'border-primary bg-primary-soft/50 text-primary'
                    : 'border-outline-soft text-ink-subtle hover:border-primary/40'
                }`}
              >
                {vr.weight}
              </button>
            ))}
          </div>
        )}

        {/* Pricing */}
        <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5 mt-2.5 mb-3">
          <span className="font-price font-bold text-base md:text-lg text-ink">
            {formatINR(v.price)}
          </span>
          {v.mrp > v.price && (
            <span className="font-price text-[11px] text-ink-subtle line-through">
              {formatINR(v.mrp)}
            </span>
          )}
          {off > 0 && <span className="text-[11px] font-extrabold text-success">{off}% off</span>}
        </div>

        <button
          type="button"
          onClick={() => addToCart(product, variantIdx, 1)}
          className="mt-auto w-full h-9 btn-themed bg-primary hover:bg-primary-hover active:scale-[0.99] text-white text-xs md:text-[13px] font-bold flex items-center justify-center gap-1.5 transition"
        >
          <ShoppingCart className="w-3.5 h-3.5" />
          Add to Cart
        </button>
      </div>
    </article>
  );
}
