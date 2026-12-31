import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, Star, Heart, ShoppingCart, Zap, Box, Image as ImageIcon, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { discountPercent, formatINR, resolveAssetUrl } from '../lib/api';
import { Spice3DViewer } from './Spice3DViewer';

export function QuickViewModal() {
  const {
    quickViewProduct: product,
    setQuickViewProduct,
    addToCart,
    isWishlisted,
    toggleWishlist,
    content,
  } = useStore();
  const navigate = useNavigate();
  const [variantIdx, setVariantIdx] = useState(0);
  const [viewMode, setViewMode] = useState<'photo' | '3d'>('photo');

  if (!product) return null;
  const v = product.variants[variantIdx] || product.variants[0];
  const off = discountPercent(v.mrp, v.price);
  const saved = isWishlisted(product.id);

  return (
    <div className="fixed inset-0 z-[155] bg-black/60 flex items-center justify-center p-3 md:p-6">
      <div className="bg-white rounded-2xl border border-outline-soft shadow-hover w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col animate-fade-in">
        <div className="px-5 py-3.5 border-b border-outline-soft flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wide text-ink-subtle">
            Quick Preview • {product.origin}
          </span>
          <button
            type="button"
            onClick={() => setQuickViewProduct(null)}
            className="p-1.5 rounded-lg hover:bg-surface-low"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-5 p-5">
          <div className="md:col-span-6 space-y-3">
            <div className="inline-flex bg-surface-low p-1 rounded-lg border border-outline-soft">
              <button
                type="button"
                onClick={() => setViewMode('photo')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold ${
                  viewMode === 'photo' ? 'bg-white text-primary shadow-sm' : 'text-ink-muted'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" /> Photo
              </button>
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold ${
                  viewMode === '3d' ? 'bg-primary text-white shadow-sm' : 'text-ink-muted'
                }`}
              >
                <Box className="w-3.5 h-3.5" /> 3D 360°
              </button>
            </div>

            {viewMode === 'photo' ? (
              <div className="aspect-square rounded-xl overflow-hidden bg-surface-low border border-outline-soft">
                <img src={resolveAssetUrl(product.imageUrl)} alt={product.name} className="w-full h-full object-cover" />
              </div>
            ) : (
              <Spice3DViewer
                config={product.model3d}
                brandName={content?.brand.name || 'Bhojwadi Masale'}
                height={320}
              />
            )}
          </div>

          <div className="md:col-span-6 flex flex-col">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-bg text-success-ink text-[10px] font-bold mb-2">
                  <ShieldCheck className="w-3 h-3" /> {product.fssaiBadge || 'Pure Assured'}
                </span>
                <h3 className="font-display font-extrabold text-xl text-ink leading-tight">
                  {product.fullTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                className="p-2 rounded-full border border-outline-soft hover:bg-surface-low shrink-0"
              >
                <Heart className={`w-4 h-4 ${saved ? 'fill-red-500 text-red-500' : 'text-ink-subtle'}`} />
              </button>
            </div>

            <div className="flex items-center gap-2 mt-2.5">
              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-sm bg-success text-white text-xs font-bold">
                {product.rating.toFixed(1)} <Star className="w-3 h-3 fill-white" />
              </span>
              <span className="text-xs text-ink-subtle">
                {product.reviewCount.toLocaleString('en-IN')} ratings
              </span>
            </div>

            <div className="flex items-baseline gap-2.5 mt-4">
              <span className="font-price font-bold text-2xl text-ink">{formatINR(v.price)}</span>
              {v.mrp > v.price && (
                <span className="font-price text-sm text-ink-subtle line-through">{formatINR(v.mrp)}</span>
              )}
              {off > 0 && <span className="text-sm font-bold text-success">{off}% off</span>}
            </div>

            <p className="text-xs text-ink-muted leading-relaxed mt-3 line-clamp-3">
              {product.description}
            </p>

            <div className="mt-4">
              <div className="text-xs font-bold text-ink mb-2">Pack Size</div>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((vr, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setVariantIdx(idx)}
                    className={`px-3 py-1.5 rounded-md border text-xs font-semibold transition ${
                      variantIdx === idx
                        ? 'border-primary bg-primary-soft/50 text-primary'
                        : 'border-outline-soft hover:border-primary/40 text-ink'
                    }`}
                  >
                    {vr.weight} • {formatINR(vr.price)}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-auto pt-5 space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    addToCart(product, variantIdx, 1);
                    setQuickViewProduct(null);
                  }}
                  className="h-11 btn-themed bg-secondary hover:opacity-90 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <ShoppingCart className="w-4 h-4" /> Add to Cart
                </button>
                <button
                  type="button"
                  onClick={() => {
                    addToCart(product, variantIdx, 1);
                    setQuickViewProduct(null);
                    navigate('/cart');
                  }}
                  className="h-11 btn-themed bg-primary hover:bg-primary-hover text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Zap className="w-4 h-4" /> Buy Now
                </button>
              </div>
              <Link
                to={`/product/${product.slug}`}
                onClick={() => setQuickViewProduct(null)}
                className="block text-center text-xs font-bold text-primary hover:underline pt-1"
              >
                View Full Product Page &amp; Reviews →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
