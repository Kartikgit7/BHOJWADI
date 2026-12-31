import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Star,
  ShoppingCart,
  Zap,
  Truck,
  Box,
  Image as ImageIcon,
  ShieldCheck,
  CheckCircle2,
  Heart,
  Tag,
  Copy,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { apiRequest, discountPercent, formatINR, resolveAssetUrl } from '../lib/api';
import type { Product, Review } from '../types';
import { Spice3DViewer } from '../components/Spice3DViewer';
import { ProductCard } from '../components/ProductCard';

export function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const {
    content,
    products,
    publicCoupons,
    addToCart,
    showToast,
    isWishlisted,
    toggleWishlist,
    markViewed,
    deliveryPincode,
    setDeliveryPincode,
  } = useStore();
  const { user } = useAuth();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'photo' | '3d'>('photo');
  const [activePhoto, setActivePhoto] = useState<string>('');
  const [variantIdx, setVariantIdx] = useState(0);
  const [pincode, setPincode] = useState(deliveryPincode || '400001');
  const [deliveryMsg, setDeliveryMsg] = useState<string>(
    `Free Express Delivery to ${deliveryPincode || '400001'}`
  );
  const [activeTab, setActiveTab] = useState<'details' | 'reviews'>('details');

  // Review form
  const [revName, setRevName] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [submittingRev, setSubmittingRev] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest(`/api/products/${slug}`)
      .then((data) => {
        if (!active) return;
        setProduct(data.product);
        setReviews(data.reviews || []);
        setActivePhoto(data.product.imageUrl);
        setVariantIdx(0);
        markViewed(data.product.id);
      })
      .catch(() => {
        const fallback = products.find((p) => p.slug === slug);
        if (active && fallback) {
          setProduct(fallback);
          setActivePhoto(fallback.imageUrl);
          markViewed(fallback.id);
        }
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [slug]);

  const checkPincode = async () => {
    try {
      const clean = pincode.trim();
      const res = await apiRequest(`/api/pincode/${encodeURIComponent(clean)}`);
      setDeliveryMsg(res.message);
      setDeliveryPincode(clean);
    } catch (e: any) {
      setDeliveryMsg(e.message || 'Invalid pincode.');
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || !revComment.trim()) return;
    setSubmittingRev(true);
    try {
      const res = await apiRequest(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({
          authorName: revName.trim() || user?.fullName || 'Verified Buyer',
          rating: revRating,
          comment: revComment.trim(),
        }),
      });
      setReviews((prev) => [res.review, ...prev]);
      setRevComment('');
      showToast('Thank you! Review published.');
    } catch (err: any) {
      showToast(err.message || 'Could not save review');
    } finally {
      setSubmittingRev(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 py-16 text-center text-ink-subtle">
        Loading spice details…
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 py-16 text-center">
        <p className="font-bold text-lg text-ink">Product not found.</p>
        <Link to="/catalog" className="text-primary font-semibold underline mt-2 inline-block">
          Browse All Masale
        </Link>
      </div>
    );
  }

  const v = product.variants[variantIdx] || product.variants[0];
  const off = discountPercent(v.mrp, v.price);
  const related = products.filter((p) => p.id !== product.id).slice(0, 4);
  const saved = isWishlisted(product.id);

  // Flipkart-style rating histogram
  const ratingCounts = [5, 4, 3, 2, 1].map((star) => {
    const revMatches = reviews.filter((r) => r.rating === star).length;
    const baseWeight = star === 5 ? 68 : star === 4 ? 22 : star === 3 ? 6 : star === 2 ? 2 : 2;
    const pct = reviews.length >= 3 ? Math.round((revMatches / reviews.length) * 100) : baseWeight;
    return { star, pct, color: star >= 4 ? 'bg-success' : star === 3 ? 'bg-amber-500' : 'bg-red-500' };
  });

  return (
    <main className="max-w-[1320px] mx-auto px-3.5 md:px-6 pt-5 md:pt-7">
      {/* Breadcrumb */}
      <nav className="text-xs text-ink-subtle mb-4 flex items-center gap-1.5 flex-wrap">
        <Link to="/" className="hover:text-primary">Home</Link>
        <span>/</span>
        <Link to={`/catalog?category=${product.categorySlug}`} className="hover:text-primary capitalize">
          {product.categorySlug.replace('-', ' ')}
        </Link>
        <span>/</span>
        <span className="text-ink font-medium">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-7">
        {/* Left: Photo + Interactive 3D Viewer */}
        <div className="lg:col-span-5 space-y-3 lg:sticky lg:top-24 h-fit">
          <div className="bg-white rounded-xl border border-outline-soft p-3.5 shadow-card">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="inline-flex bg-surface-low p-1 rounded-lg border border-outline-soft">
                <button
                  type="button"
                  onClick={() => setViewMode('photo')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition ${
                    viewMode === 'photo'
                      ? 'bg-white text-primary shadow-sm'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  Studio Photo
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('3d')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition ${
                    viewMode === '3d'
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Box className="w-3.5 h-3.5" />
                  3D View 360°
                </button>
              </div>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                className="p-2 rounded-full border border-outline-soft hover:bg-surface-low transition"
                title={saved ? 'Remove from Wishlist' : 'Add to Wishlist'}
              >
                <Heart className={`w-4 h-4 ${saved ? 'fill-red-500 text-red-500' : 'text-ink-subtle'}`} />
              </button>
            </div>

            {viewMode === 'photo' ? (
              <div className="aspect-square rounded-lg overflow-hidden bg-surface-low">
                <img
                  src={resolveAssetUrl(activePhoto || product.imageUrl)}
                  alt={product.fullTitle}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <Spice3DViewer
                config={product.model3d}
                brandName={content?.brand.name || 'Bhojwadi Masale'}
                height={380}
              />
            )}

            {viewMode === 'photo' && product.gallery.length > 1 && (
              <div className="flex gap-2 mt-3 overflow-x-auto no-scrollbar">
                {product.gallery.map((url, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActivePhoto(url)}
                    className={`w-16 h-16 shrink-0 rounded-md overflow-hidden border-2 transition ${
                      activePhoto === url ? 'border-primary' : 'border-transparent hover:border-outline-variant'
                    }`}
                  >
                    <img src={resolveAssetUrl(url)} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Primary Actions */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => addToCart(product, variantIdx, 1)}
              className="h-12 btn-themed bg-secondary hover:opacity-95 text-white font-bold text-sm flex items-center justify-center gap-2 transition shadow-sm"
            >
              <ShoppingCart className="w-4 h-4" />
              ADD TO CART
            </button>
            <button
              type="button"
              onClick={() => {
                addToCart(product, variantIdx, 1);
                navigate('/cart');
              }}
              className="h-12 btn-themed bg-primary hover:bg-primary-hover text-white font-bold text-sm flex items-center justify-center gap-2 transition shadow-sm"
            >
              <Zap className="w-4 h-4" />
              BUY NOW
            </button>
          </div>
        </div>

        {/* Right: Info, Offers, Variants, Delivery & Histogram */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-outline-soft p-5 md:p-7 shadow-card h-fit">
          <div className="flex flex-wrap gap-2 mb-3">
            <span className="px-2.5 py-0.5 rounded-full bg-primary-soft/75 text-primary text-xs font-bold">
              {content?.brand.name || 'Bhojwadi'} Assured
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-success-bg text-success-ink text-xs font-bold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              {product.fssaiBadge || 'FSSAI Certified'}
            </span>
          </div>

          <h1 className="font-display font-extrabold text-2xl md:text-[28px] leading-tight text-ink">
            {product.fullTitle}
          </h1>

          <div className="flex items-center gap-2.5 mt-3">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-success text-white text-xs font-bold">
              {product.rating.toFixed(1)}
              <Star className="w-3 h-3 fill-white" />
            </span>
            <span className="text-xs md:text-sm text-ink-subtle font-medium">
              {product.reviewCount.toLocaleString('en-IN')} Ratings &amp; {product.verifiedReviewsCount} Verified Reviews
            </span>
          </div>

          <div className="mt-5 pb-5 border-b border-outline-soft">
            <div className="text-xs font-bold text-success mb-1">Special Harvest Price</div>
            <div className="flex items-baseline gap-3">
              <span className="font-price font-bold text-3xl text-ink">{formatINR(v.price)}</span>
              {v.mrp > v.price && (
                <span className="font-price text-base text-ink-subtle line-through">{formatINR(v.mrp)}</span>
              )}
              {off > 0 && <span className="text-sm font-extrabold text-success">{off}% off</span>}
            </div>
            <p className="text-xs text-ink-subtle mt-1">
              Inclusive of all taxes • Packed fresh on {product.packedDate || 'Recent Batch'}
            </p>
          </div>

          {/* Available Offers (Flipkart style!) */}
          {publicCoupons.length > 0 && (
            <div className="py-4 border-b border-outline-soft space-y-2">
              <div className="text-xs font-bold uppercase tracking-wide text-ink">Available Offers</div>
              {publicCoupons.slice(0, 3).map((cp) => (
                <div key={cp.id} className="flex items-center gap-2 text-xs text-ink">
                  <Tag className="w-3.5 h-3.5 text-success shrink-0" />
                  <span className="flex-1">
                    <strong className="font-price text-primary">{cp.code}</strong> — {cp.description}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(cp.code).catch(() => {});
                      showToast(`Copied code ${cp.code}`);
                    }}
                    className="px-2 py-0.5 rounded bg-surface-low hover:bg-surface-high text-[10px] font-bold text-primary flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" /> Copy
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Pack Size Selector */}
          <div className="py-5 border-b border-outline-soft">
            <div className="text-sm font-bold text-ink mb-2.5">Select Pack Size</div>
            <div className="flex flex-wrap gap-2.5">
              {product.variants.map((variant, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setVariantIdx(idx)}
                  className={`px-4 py-2 rounded-[6px] border text-sm font-semibold transition ${
                    variantIdx === idx
                      ? 'border-primary bg-primary-soft/45 text-primary'
                      : 'border-outline-soft bg-white text-ink hover:border-primary/40'
                  }`}
                >
                  {variant.label} — <span className="font-price">{formatINR(variant.price)}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Delivery Pincode Check */}
          <div className="py-5 border-b border-outline-soft">
            <div className="text-sm font-bold text-ink mb-2">Delivery Availability</div>
            <div className="flex gap-2 max-w-sm">
              <input
                type="text"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                maxLength={6}
                placeholder="Enter 6-digit pincode"
                className="flex-1 px-3 py-2 rounded-[6px] bg-surface-low border border-outline-soft text-sm font-price focus:outline-none focus:bg-white focus:border-primary/50"
              />
              <button
                type="button"
                onClick={checkPincode}
                className="px-4 py-2 rounded-[6px] border border-outline-variant bg-white hover:bg-surface-low text-sm font-semibold text-primary transition"
              >
                Check
              </button>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-success mt-2">
              <Truck className="w-4 h-4 shrink-0" />
              {deliveryMsg}
            </div>
          </div>

          {/* Tabs: Specifications / Reviews + Histogram */}
          <div className="pt-4">
            <div className="flex gap-6 border-b border-outline-soft mb-4">
              <button
                type="button"
                onClick={() => setActiveTab('details')}
                className={`pb-2.5 text-sm font-bold border-b-2 transition ${
                  activeTab === 'details'
                    ? 'border-primary text-primary'
                    : 'border-transparent text-ink-muted hover:text-ink'
                }`}
              >
                Specifications &amp; Origin
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('reviews')}
                className={`pb-2.5 text-sm font-bold border-b-2 transition ${
                  activeTab === 'reviews'
                    ? 'border-primary text-primary'
                    : 'border-transparent text-ink-muted hover:text-ink'
                }`}
              >
                Ratings &amp; Reviews ({reviews.length})
              </button>
            </div>

            {activeTab === 'details' ? (
              <div className="space-y-4 text-sm text-ink-muted leading-relaxed">
                <p>{product.description}</p>
                <div className="rounded-lg border border-outline-soft overflow-hidden">
                  <table className="w-full text-xs">
                    <tbody className="divide-y divide-outline-soft">
                      <tr><td className="px-4 py-2.5 bg-surface-low font-bold text-ink-subtle w-40">Harvest Origin</td><td className="px-4 py-2.5 font-semibold text-ink">{product.origin}</td></tr>
                      <tr><td className="px-4 py-2.5 bg-surface-low font-bold text-ink-subtle">Shelf Life</td><td className="px-4 py-2.5 font-semibold text-ink">{product.shelfLife}</td></tr>
                      <tr><td className="px-4 py-2.5 bg-surface-low font-bold text-ink-subtle">Spice Heat Level</td><td className="px-4 py-2.5 font-semibold text-ink">{product.spiceLevel}</td></tr>
                      <tr><td className="px-4 py-2.5 bg-surface-low font-bold text-ink-subtle">Certification</td><td className="px-4 py-2.5 font-semibold text-success">{product.fssaiBadge}</td></tr>
                      <tr><td className="px-4 py-2.5 bg-surface-low font-bold text-ink-subtle">Stock Available</td><td className="px-4 py-2.5 font-semibold text-success">In Stock ({v.stock} packs)</td></tr>
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Ratings Histogram */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center p-4 rounded-xl bg-surface-low border border-outline-soft">
                  <div className="sm:col-span-4 text-center sm:border-r border-outline-soft pr-2">
                    <div className="font-display font-extrabold text-4xl text-ink flex items-center justify-center gap-1">
                      {product.rating.toFixed(1)} <Star className="w-6 h-6 fill-amber-400 text-amber-400" />
                    </div>
                    <div className="text-[11px] text-ink-subtle mt-1">
                      {product.reviewCount.toLocaleString('en-IN')} Ratings &amp; {product.verifiedReviewsCount} Reviews
                    </div>
                  </div>
                  <div className="sm:col-span-8 space-y-1.5">
                    {ratingCounts.map((rc) => (
                      <div key={rc.star} className="flex items-center gap-2 text-xs">
                        <span className="w-6 font-bold text-ink">{rc.star}★</span>
                        <div className="flex-1 h-2 bg-white rounded-full overflow-hidden border border-outline-soft">
                          <div className={`h-full rounded-full ${rc.color}`} style={{ width: `${rc.pct}%` }} />
                        </div>
                        <span className="w-9 text-right font-price text-[11px] text-ink-subtle">{rc.pct}%</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Review Form */}
                <form onSubmit={submitReview} className="p-4 rounded-lg bg-surface-low space-y-2.5">
                  <div className="text-xs font-bold text-ink">Write a review</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={revName}
                      onChange={(e) => setRevName(e.target.value)}
                      placeholder={user?.fullName || 'Your name'}
                      className="px-3 py-1.5 rounded-md bg-white border border-outline-soft text-sm"
                    />
                    <select
                      value={revRating}
                      onChange={(e) => setRevRating(Number(e.target.value))}
                      className="px-3 py-1.5 rounded-md bg-white border border-outline-soft text-sm"
                    >
                      {[5, 4, 3, 2, 1].map((s) => (
                        <option key={s} value={s}>{s} Stars</option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    value={revComment}
                    onChange={(e) => setRevComment(e.target.value)}
                    rows={2}
                    placeholder="Share the aroma, freshness, or recipe you tried…"
                    className="w-full px-3 py-2 rounded-md bg-white border border-outline-soft text-sm"
                  />
                  <button
                    type="submit"
                    disabled={submittingRev}
                    className="px-4 py-1.5 btn-themed bg-primary text-white text-xs font-bold hover:bg-primary-hover disabled:opacity-60"
                  >
                    {submittingRev ? 'Posting…' : 'Post Review'}
                  </button>
                </form>

                {reviews.length === 0 ? (
                  <p className="text-sm text-ink-subtle">No reviews yet. Be the first to review!</p>
                ) : (
                  <div className="space-y-3">
                    {reviews.map((r) => (
                      <div key={r.id} className="p-3.5 rounded-lg border border-outline-soft">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-sm bg-success text-white text-[11px] font-bold">
                            {r.rating} <Star className="w-2.5 h-2.5 fill-white" />
                          </span>
                          <span className="text-sm font-bold text-ink">{r.authorName}</span>
                          {r.verified && (
                            <span className="text-[11px] text-success font-semibold inline-flex items-center gap-0.5">
                              <CheckCircle2 className="w-3 h-3" /> Verified Buyer
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-ink-muted mt-1.5">{r.comment}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Related Spices */}
      <section className="mt-10 bg-white rounded-xl border border-outline-soft p-5 shadow-card">
        <h2 className="font-display font-bold text-xl text-ink mb-4">Similar Spices You May Love</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 md:gap-5">
          {related.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </main>
  );
}
