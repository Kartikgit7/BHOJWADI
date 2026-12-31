import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Minus, Plus, Trash2, ShieldCheck, CheckCircle2, Tag, Crosshair, Bookmark, ShoppingCart, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { apiRequest, discountPercent, formatINR, resolveAssetUrl } from '../lib/api';
import type { Order } from '../types';

export function CartCheckoutPage() {
  const {
    cart,
    savedForLater,
    publicCoupons,
    cartSubtotal,
    cartMrpTotal,
    updateQty,
    removeFromCart,
    saveForLater,
    moveToCart,
    removeSaved,
    clearCart,
    settings,
    deliveryPincode,
    showToast,
  } = useStore();
  const { user } = useAuth();

  const [customerName, setCustomerName] = useState(user?.fullName || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [shippingAddress, setShippingAddress] = useState(user?.addressLine || '');
  const [city, setCity] = useState(user?.city || 'Mumbai');
  const [pincode, setPincode] = useState(user?.pincode || deliveryPincode || '400001');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Card' | 'COD'>('UPI');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number; description: string } | null>(null);
  const [placing, setPlacing] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [editingAddress, setEditingAddress] = useState(!user?.addressLine);

  const harvestSavings = Math.max(0, cartMrpTotal - cartSubtotal);
  const couponDiscount = appliedCoupon?.discount || 0;
  const afterDiscount = Math.max(0, cartSubtotal - couponDiscount);
  const freeMin = settings?.freeDeliveryMin || 499;
  const shippingFee = afterDiscount >= freeMin ? 0 : (settings?.shippingFee || 49);
  const amountForFree = Math.max(0, freeMin - afterDiscount);
  const finalTotal = afterDiscount + shippingFee;

  const pinCurrentLocation = () => {
    if (!navigator.geolocation) {
      showToast('GPS not supported on this device');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        showToast('Delivery GPS pin attached!');
      },
      () => showToast('Location permission denied.')
    );
  };

  const applyCoupon = async () => {
    if (!couponInput.trim()) return;
    try {
      const res = await apiRequest('/api/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code: couponInput.trim(), subtotal: cartSubtotal }),
      });
      setAppliedCoupon(res.coupon);
      showToast(`Coupon ${res.coupon.code} applied!`);
    } catch (e: any) {
      showToast(e.message || 'Invalid coupon');
    }
  };

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim() || !shippingAddress.trim() || !city.trim() || !pincode.trim()) {
      setEditingAddress(true);
      showToast('Please complete your delivery address.');
      return;
    }
    setPlacing(true);
    try {
      const res = await apiRequest('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress,
          city,
          pincode,
          latitude: coords?.lat ?? null,
          longitude: coords?.lng ?? null,
          items: cart,
          couponCode: appliedCoupon?.code || '',
          paymentMethod,
        }),
      });
      setPlacedOrder(res.order);
      clearCart();
    } catch (err: any) {
      showToast(err.message || 'Could not place order.');
    } finally {
      setPlacing(false);
    }
  };

  if (placedOrder) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-14">
        <div className="bg-white rounded-xl border border-outline-soft shadow-card p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-success-bg text-success flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h1 className="font-display font-extrabold text-2xl md:text-3xl text-ink">
            Order Placed Successfully!
          </h1>
          <p className="text-sm text-ink-muted mt-2">
            Thank you, {placedOrder.customerName}. Your freshly ground spices are being packed at our Unjha facility.
          </p>
          <div className="mt-6 p-4 rounded-lg bg-surface-low border border-outline-soft inline-flex flex-col sm:flex-row gap-4 sm:gap-8 text-left">
            <div>
              <div className="text-[11px] font-bold uppercase text-ink-subtle">Order ID</div>
              <div className="font-price font-bold text-ink">{placedOrder.orderNumber}</div>
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase text-ink-subtle">Total Paid</div>
              <div className="font-price font-bold text-primary">{formatINR(placedOrder.totalAmount)}</div>
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase text-ink-subtle">Payment</div>
              <div className="font-bold text-ink">{placedOrder.paymentMethod}</div>
            </div>
          </div>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link to="/account" className="px-5 py-2.5 rounded-[6px] bg-primary text-white text-sm font-semibold">
              Track Order
            </Link>
            <Link to="/catalog" className="px-5 py-2.5 rounded-[6px] border border-outline-variant text-ink text-sm font-semibold hover:bg-surface-low">
              Continue Shopping
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="bg-white rounded-xl border border-outline-soft p-10 shadow-card">
          <h1 className="font-display font-bold text-2xl text-ink">Your Spice Basket is Empty</h1>
          <p className="text-sm text-ink-subtle mt-2">
            Explore our cold-ground single-origin masale and heirloom brass dabbas.
          </p>
          <Link
            to="/catalog"
            className="mt-6 inline-block px-6 py-3 rounded-[6px] bg-primary hover:bg-primary-hover text-white text-sm font-semibold"
          >
            Shop Bhojwadi Masale
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-[1280px] mx-auto px-4 md:px-6 pt-6 md:pt-8">
      <form onSubmit={placeOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left column */}
        <div className="lg:col-span-8 space-y-5">
          {/* Delivery Address Card */}
          <div className="bg-white rounded-lg border border-outline-soft p-5 shadow-card">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                <div>
                  <div className="font-display font-bold text-sm md:text-base text-ink">
                    Deliver to: {customerName || 'Guest Shopper'}{pincode ? `, ${pincode}` : ''}
                  </div>
                  <div className="text-xs text-ink-subtle mt-0.5">
                    {shippingAddress ? `${shippingAddress}, ${city}` : 'Add your delivery address below'}
                  </div>
                  {coords && (
                    <span className="inline-block mt-1 px-2 py-0.5 rounded-sm bg-success-bg text-success-ink text-[10px] font-bold font-price">
                      GPS Pin: {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingAddress((v) => !v)}
                className="px-3.5 py-1.5 rounded-[6px] border border-outline-variant text-xs font-bold text-primary hover:bg-primary-soft/30"
              >
                {editingAddress ? 'Done' : 'Change'}
              </button>
            </div>

            {editingAddress && (
              <div className="mt-4 pt-4 border-t border-outline-soft grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Full Name *"
                  className="px-3 py-2 rounded-md border border-outline-soft bg-canvas text-sm"
                />
                <input
                  required
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Mobile Number *"
                  className="px-3 py-2 rounded-md border border-outline-soft bg-canvas text-sm"
                />
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="Email (for receipt)"
                  className="sm:col-span-2 px-3 py-2 rounded-md border border-outline-soft bg-canvas text-sm"
                />
                <input
                  required
                  type="text"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Flat / House No., Building, Street *"
                  className="sm:col-span-2 px-3 py-2 rounded-md border border-outline-soft bg-canvas text-sm"
                />
                <input
                  required
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City *"
                  className="px-3 py-2 rounded-md border border-outline-soft bg-canvas text-sm"
                />
                <input
                  required
                  type="text"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="6-digit Pincode *"
                  className="px-3 py-2 rounded-md border border-outline-soft bg-canvas text-sm font-price"
                />
                <button
                  type="button"
                  onClick={pinCurrentLocation}
                  className="sm:col-span-2 flex items-center justify-center gap-2 py-2 rounded-md border border-dashed border-primary/50 text-primary text-xs font-bold hover:bg-primary-soft/25 transition"
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  Attach Optional Delivery GPS Pin
                </button>
              </div>
            )}
          </div>

          {/* Basket Items */}
          <div className="bg-white rounded-lg border border-outline-soft p-5 shadow-card">
            <h2 className="font-display font-bold text-xl text-ink mb-4">
              Your Spice Basket ({cart.reduce((s, i) => s + i.qty, 0)} Items)
            </h2>
            <div className="divide-y divide-outline-soft">
              {cart.map((item) => {
                const off = discountPercent(item.mrp, item.price);
                return (
                  <div key={`${item.productId}-${item.variantLabel}`} className="py-4 flex items-center gap-4">
                    <img
                      src={resolveAssetUrl(item.imageUrl)}
                      alt={item.name}
                      className="w-20 h-20 rounded-md object-cover bg-surface-low border border-outline-soft shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <Link
                        to={`/product/${item.slug}`}
                        className="font-display font-bold text-sm md:text-base text-ink hover:text-primary line-clamp-1"
                      >
                        {item.name}
                      </Link>
                      <div className="text-xs text-ink-subtle mt-0.5">
                        {item.variantLabel} • Delivery in {settings?.deliveryPromiseDays || 2} days
                      </div>
                      <div className="flex items-baseline gap-2 mt-1.5">
                        <span className="font-price font-bold text-sm md:text-base text-ink">
                          {formatINR(item.price)}
                        </span>
                        {item.mrp > item.price && (
                          <span className="font-price text-xs text-ink-subtle line-through">
                            {formatINR(item.mrp)}
                          </span>
                        )}
                        {off > 0 && <span className="text-xs font-bold text-success">{off}% off</span>}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2">
                      <div className="inline-flex items-center border border-outline-soft rounded-md overflow-hidden">
                        <button
                          type="button"
                          onClick={() => updateQty(item.productId, item.variantLabel, -1)}
                          className="w-8 h-8 flex items-center justify-center bg-surface-low hover:bg-surface-high text-ink"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center font-price text-sm font-bold">{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.productId, item.variantLabel, 1)}
                          className="w-8 h-8 flex items-center justify-center bg-surface-low hover:bg-surface-high text-ink"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => saveForLater(item.productId, item.variantLabel)}
                        className="p-2 text-ink-subtle hover:text-primary"
                        title="Save for later"
                      >
                        <Bookmark className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId, item.variantLabel)}
                        className="p-2 text-ink-subtle hover:text-red-600"
                        title="Remove"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Save for Later (Flipkart signature feature) */}
          {savedForLater.length > 0 && (
            <div className="bg-white rounded-lg border border-outline-soft p-5 shadow-card">
              <h3 className="font-display font-bold text-base text-ink mb-3 flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-primary" />
                Saved For Later ({savedForLater.length})
              </h3>
              <div className="divide-y divide-outline-soft">
                {savedForLater.map((item) => (
                  <div key={`saved-${item.productId}-${item.variantLabel}`} className="py-3 flex items-center gap-3.5">
                    <img
                      src={resolveAssetUrl(item.imageUrl)}
                      alt={item.name}
                      className="w-16 h-16 rounded-md object-cover bg-surface-low border border-outline-soft shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <Link to={`/product/${item.slug}`} className="font-bold text-sm text-ink hover:text-primary line-clamp-1">
                        {item.name}
                      </Link>
                      <div className="text-[11px] text-ink-subtle">{item.variantLabel}</div>
                      <div className="font-price font-bold text-sm text-ink mt-0.5">{formatINR(item.price)}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => moveToCart(item.productId, item.variantLabel)}
                        className="px-3 py-1.5 rounded-md border border-primary text-primary hover:bg-primary-soft/40 text-xs font-bold flex items-center gap-1"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" /> Move to Cart
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSaved(item.productId, item.variantLabel)}
                        className="p-1.5 text-ink-subtle hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Payment Method */}
          <div className="bg-white rounded-lg border border-outline-soft p-5 shadow-card">
            <h3 className="font-display font-bold text-lg text-ink mb-3.5">Payment Method</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'UPI', label: 'UPI (GPay / PhonePe)' },
                { id: 'Card', label: 'Credit / Debit Card' },
                { id: 'COD', label: 'Cash on Delivery' },
              ].map((m) => (
                <label
                  key={m.id}
                  className={`flex items-center gap-2.5 p-3.5 rounded-md border cursor-pointer text-sm font-semibold transition ${
                    paymentMethod === m.id
                      ? 'border-primary bg-primary-soft/35 text-primary'
                      : 'border-outline-soft bg-white text-ink hover:border-primary/40'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === m.id}
                    onChange={() => setPaymentMethod(m.id as any)}
                    className="text-primary focus:ring-primary/30"
                  />
                  {m.label}
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Price Summary */}
        <aside className="lg:col-span-4">
          <div className="bg-white rounded-lg border border-outline-soft p-5 shadow-card sticky top-24 space-y-4">
            <h3 className="font-display font-bold text-lg text-ink pb-3 border-b border-outline-soft">
              Price Details
            </h3>

            {/* Free Delivery Progress Bar */}
            <div className="p-3 rounded-lg bg-surface-low border border-outline-soft">
              <div className="flex items-center gap-1.5 text-xs font-bold text-ink mb-1.5">
                <Truck className="w-3.5 h-3.5 text-success" />
                {amountForFree === 0
                  ? 'You unlocked FREE Express Delivery!'
                  : `Add ${formatINR(amountForFree)} more for FREE Delivery`}
              </div>
              <div className="h-1.5 bg-white rounded-full overflow-hidden border border-outline-soft">
                <div
                  className="h-full bg-success transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.round((afterDiscount / freeMin) * 100))}%` }}
                />
              </div>
            </div>

            {/* Coupon */}
            <div className="space-y-2">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Enter coupon code"
                    className="w-full pl-8 pr-3 py-2 rounded-md border border-outline-soft bg-canvas text-xs font-price uppercase"
                  />
                </div>
                <button
                  type="button"
                  onClick={applyCoupon}
                  className="px-3.5 py-2 rounded-md border border-outline-variant text-xs font-bold text-primary hover:bg-primary-soft/30"
                >
                  Apply
                </button>
              </div>
              {publicCoupons.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {publicCoupons.slice(0, 3).map((cp) => (
                    <button
                      key={cp.id}
                      type="button"
                      onClick={() => setCouponInput(cp.code)}
                      className="px-2 py-0.5 rounded border border-dashed border-primary/50 bg-primary-soft/25 text-[10px] font-price font-bold text-primary hover:bg-primary-soft/50"
                      title={cp.description}
                    >
                      {cp.code}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-ink-muted">Price ({cart.reduce((s, i) => s + i.qty, 0)} items)</span>
                <span className="font-price font-semibold">{formatINR(cartMrpTotal)}</span>
              </div>
              {harvestSavings > 0 && (
                <div className="flex justify-between text-success">
                  <span>Harvest Discount</span>
                  <span className="font-price font-semibold">- {formatINR(harvestSavings)}</span>
                </div>
              )}
              {couponDiscount > 0 && (
                <div className="flex justify-between text-success">
                  <span>Coupon ({appliedCoupon?.code})</span>
                  <span className="font-price font-semibold">- {formatINR(couponDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-ink-muted">Delivery Charges</span>
                <span className={`font-price font-semibold ${shippingFee === 0 ? 'text-success' : ''}`}>
                  {shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-outline-soft flex items-center justify-between">
              <span className="font-display font-bold text-base text-ink">Total Amount</span>
              <span className="font-price font-bold text-xl text-ink">{formatINR(finalTotal)}</span>
            </div>

            {harvestSavings + couponDiscount > 0 && (
              <div className="px-3 py-2 rounded-md bg-success-bg text-success-ink text-xs font-semibold">
                You save {formatINR(harvestSavings + couponDiscount)} on this Bhojwadi Masale order
              </div>
            )}

            <button
              type="submit"
              disabled={placing}
              className="w-full h-12 rounded-[6px] bg-primary hover:bg-primary-hover text-white font-semibold text-sm shadow-sm disabled:opacity-60 transition"
            >
              {placing ? 'Placing Order…' : `Place Order — ${formatINR(finalTotal)}`}
            </button>

            <p className="text-[11px] text-ink-subtle flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-success" />
              100% Authentic Spices • Safe &amp; Secure Payments
            </p>
          </div>
        </aside>
      </form>
    </main>
  );
}
