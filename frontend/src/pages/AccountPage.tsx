import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Package,
  Megaphone,
  MessageSquare,
  Shield,
  Video,
  Mic,
  Monitor,
  MapPin,
  Image as ImageIcon,
  Send,
  Upload,
  LogOut,
  Trash2,
  Crosshair,
  Heart,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { apiRequest, formatINR, relativeTime, resolveAssetUrl } from '../lib/api';
import { ProductCard } from '../components/ProductCard';
import type { ChatMessage, Order, SharedPhoto } from '../types';

const ORDER_STEPS = ['pending', 'confirmed', 'packed', 'shipped', 'delivered'];

const STATUS_STYLE: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-900',
  confirmed: 'bg-blue-100 text-blue-900',
  packed: 'bg-indigo-100 text-indigo-900',
  shipped: 'bg-teal-100 text-teal-900',
  delivered: 'bg-success-bg text-success-ink',
  cancelled: 'bg-red-100 text-red-900',
};

export function AccountPage() {
  const { user, loading, logout, updateSharing } = useAuth();
  const { notices, products, wishlist, showToast } = useStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [tab, setTab] = useState<'orders' | 'wishlist' | 'notices' | 'chat' | 'sharing'>(
    (params.get('tab') as any) || 'orders'
  );

  useEffect(() => {
    const t = params.get('tab');
    if (t && ['orders', 'wishlist', 'notices', 'chat', 'sharing'].includes(t)) {
      setTab(t as any);
    }
  }, [params]);

  const wishlistProducts = products.filter((p) => wishlist.includes(p.id));

  const [orders, setOrders] = useState<Order[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [photos, setPhotos] = useState<SharedPhoto[]>([]);
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate('/auth');
  }, [loading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    apiRequest('/api/orders/mine').then((d) => setOrders(d.orders || [])).catch(() => {});
    apiRequest('/api/chat/messages').then((d) => setMessages(d.messages || [])).catch(() => {});
    apiRequest('/api/shared-photos').then((d) => setPhotos(d.photos || [])).catch(() => {});

    const onChat = (e: any) => {
      const m = e.detail;
      if (m && m.userId === user.id) {
        setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
      }
    };
    const onOrder = () => {
      apiRequest('/api/orders/mine').then((d) => setOrders(d.orders || [])).catch(() => {});
    };
    window.addEventListener('bhojwadi:chat-message', onChat);
    window.addEventListener('bhojwadi:order-updated', onOrder);
    return () => {
      window.removeEventListener('bhojwadi:chat-message', onChat);
      window.removeEventListener('bhojwadi:order-updated', onOrder);
    };
  }, [user]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    try {
      const res = await apiRequest('/api/chat/messages', {
        method: 'POST',
        body: JSON.stringify({ body: chatInput.trim() }),
      });
      setMessages((prev) => [...prev, res.message]);
      setChatInput('');
    } catch (err: any) {
      showToast(err.message || 'Could not send message');
    }
  };

  const toggleConsent = async (
    key: 'cameraEnabled' | 'micEnabled' | 'screenEnabled' | 'locationEnabled' | 'photosEnabled',
    label: string
  ) => {
    if (!user) return;
    const nextVal = !user[key];
    try {
      await updateSharing({ [key]: nextVal });
      showToast(`${label} turned ${nextVal ? 'ON' : 'OFF'}`);
    } catch (err: any) {
      showToast(err.message || 'Failed to update sharing setting');
    }
  };

  const shareLocationNow = () => {
    if (!user?.locationEnabled) {
      showToast('Turn ON "Share Live Location" toggle first.');
      return;
    }
    if (!navigator.geolocation) {
      showToast('Geolocation not supported on this browser/device.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await apiRequest('/api/location', {
            method: 'POST',
            body: JSON.stringify({
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
              accuracy: pos.coords.accuracy,
            }),
          });
          showToast('Live location shared with Bhojwadi Support!');
        } catch (err: any) {
          showToast(err.message);
        }
      },
      () => showToast('Location permission denied.')
    );
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('photo', file);
      fd.append('caption', caption.trim());
      const res = await apiRequest('/api/shared-photos', { method: 'POST', body: fd });
      setPhotos((prev) => [res.photo, ...prev]);
      setCaption('');
      showToast('Photo shared with support team.');
    } catch (err: any) {
      showToast(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const deletePhoto = async (id: number) => {
    try {
      await apiRequest(`/api/shared-photos/${id}`, { method: 'DELETE' });
      setPhotos((prev) => prev.filter((p) => p.id !== id));
      showToast('Shared photo removed.');
    } catch (err: any) {
      showToast(err.message);
    }
  };

  if (!user) return null;

  return (
    <main className="max-w-[1280px] mx-auto px-4 md:px-6 pt-6 md:pt-8">
      {/* Header strip */}
      <div className="bg-white rounded-xl border border-outline-soft p-5 md:p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-primary text-white font-display font-extrabold text-xl flex items-center justify-center">
            {user.fullName[0]?.toUpperCase()}
          </div>
          <div>
            <h1 className="font-display font-bold text-xl text-ink">{user.fullName}</h1>
            <p className="text-xs text-ink-subtle">
              {user.email} {user.phone ? `• ${user.phone}` : ''}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="px-4 py-2 rounded-[6px] border border-outline-soft hover:bg-surface-low text-xs font-semibold text-ink inline-flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar mb-5">
        {[
          { id: 'orders', label: 'My Orders', icon: Package },
          { id: 'wishlist', label: `Wishlist (${wishlistProducts.length})`, icon: Heart },
          { id: 'notices', label: 'Bulletins & Notices', icon: Megaphone },
          { id: 'chat', label: 'Support Chat', icon: MessageSquare },
          { id: 'sharing', label: 'Privacy & Live Support', icon: Shield },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as any)}
              className={`shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold border transition ${
                active
                  ? 'bg-primary text-white border-primary shadow-sm'
                  : 'bg-white text-ink border-outline-soft hover:border-primary/40'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ORDERS */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white rounded-xl border border-outline-soft p-10 text-center">
              <p className="font-semibold text-ink">No orders placed yet.</p>
              <Link to="/catalog" className="text-primary text-sm font-bold underline mt-2 inline-block">
                Explore Bhojwadi Masale
              </Link>
            </div>
          ) : (
            orders.map((o) => (
              <div key={o.id} className="bg-white rounded-xl border border-outline-soft p-5 shadow-card">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-outline-soft">
                  <div>
                    <span className="font-price font-bold text-ink">{o.orderNumber}</span>
                    <span className="text-xs text-ink-subtle ml-3">
                      {new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold capitalize ${STATUS_STYLE[o.status] || 'bg-surface-low'}`}>
                    {o.status}
                  </span>
                </div>
                <div className="py-3 flex flex-wrap gap-3">
                  {o.items.map((i, idx) => (
                    <div key={idx} className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-surface-low text-xs">
                      <span className="font-bold text-ink">{i.name}</span>
                      <span className="text-ink-subtle">({i.variantLabel}) × {i.qty}</span>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-ink-muted">
                  <span>
                    Payment: <strong>{o.paymentMethod}</strong> ({o.paymentStatus})
                    {o.trackingNumber && <span className="ml-3 font-price">AWB: {o.trackingNumber}</span>}
                  </span>
                  <span className="font-price font-bold text-base text-ink">{formatINR(o.totalAmount)}</span>
                </div>

                {/* Flipkart-style 5-step Order Tracker */}
                {o.status !== 'cancelled' && (
                  <div className="mt-4 pt-4 border-t border-outline-soft">
                    <div className="grid grid-cols-5 gap-1">
                      {ORDER_STEPS.map((st, idx) => {
                        const curIdx = ORDER_STEPS.indexOf(o.status);
                        const done = idx <= (curIdx === -1 ? 0 : curIdx);
                        return (
                          <div key={st} className="flex flex-col items-center text-center">
                            <div
                              className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold mb-1 ${
                                done ? 'bg-success text-white' : 'bg-surface-low text-ink-subtle border border-outline-soft'
                              }`}
                            >
                              {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : idx + 1}
                            </div>
                            <span className={`text-[10px] font-semibold capitalize ${done ? 'text-success' : 'text-ink-subtle'}`}>
                              {st}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* WISHLIST */}
      {tab === 'wishlist' && (
        <div>
          {wishlistProducts.length === 0 ? (
            <div className="bg-white rounded-xl border border-outline-soft p-10 text-center">
              <Heart className="w-10 h-10 text-ink-subtle/40 mx-auto mb-2" />
              <p className="font-semibold text-ink">Your Wishlist is empty.</p>
              <Link to="/catalog" className="text-primary text-sm font-bold underline mt-2 inline-block">
                Save your favourite masale
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {wishlistProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* NOTICES */}
      {tab === 'notices' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {notices.map((n) => (
            <div key={n.id} className="bg-white rounded-xl border border-outline-soft p-5 shadow-card">
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-secondary-soft text-secondary mb-2">
                {n.category}
              </span>
              <h3 className="font-display font-bold text-lg text-ink">{n.title}</h3>
              <p className="text-sm text-ink-muted mt-1.5 leading-relaxed">{n.message}</p>
              <div className="text-[11px] text-ink-subtle mt-3">{relativeTime(n.createdAt)}</div>
            </div>
          ))}
        </div>
      )}

      {/* SECURE 1-TO-1 CHAT */}
      {tab === 'chat' && (
        <div className="bg-white rounded-xl border border-outline-soft shadow-card overflow-hidden flex flex-col h-[500px]">
          <div className="px-5 py-3.5 border-b border-outline-soft bg-surface-low flex items-center justify-between">
            <div>
              <div className="font-display font-bold text-sm text-ink">Bhojwadi Support Chat</div>
              <div className="text-[11px] text-ink-subtle">Private one-to-one conversation with our store team</div>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-success-bg text-success-ink text-[11px] font-bold">
              Secure
            </span>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-canvas/50">
            {messages.length === 0 ? (
              <p className="text-center text-sm text-ink-subtle py-12">
                Ask us about spice freshness, bulk orders, or your delivery status.
              </p>
            ) : (
              messages.map((m) => {
                const mine = m.senderRole === 'customer';
                return (
                  <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-sm ${
                        mine
                          ? 'bg-primary text-white rounded-br-sm'
                          : 'bg-white border border-outline-soft text-ink rounded-bl-sm'
                      }`}
                    >
                      <p>{m.body}</p>
                      <div className={`text-[10px] mt-1 ${mine ? 'text-white/75' : 'text-ink-subtle'}`}>
                        {relativeTime(m.createdAt)}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
          <form onSubmit={sendMessage} className="p-3 border-t border-outline-soft bg-white flex gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Write a message to Bhojwadi Support…"
              className="flex-1 px-4 py-2.5 rounded-lg border border-outline-soft bg-canvas text-sm focus:outline-none focus:border-primary"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-lg bg-primary hover:bg-primary-hover text-white font-semibold text-sm flex items-center gap-1.5"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>
        </div>
      )}

      {/* PRIVACY & CONSENT-BASED LIVE SUPPORT SHARING (Loan-App Parity, strictly opt-in) */}
      {tab === 'sharing' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-outline-soft p-5 md:p-6 shadow-card space-y-4">
            <div>
              <h2 className="font-display font-bold text-lg text-ink">
                Live Support Sharing Controls
              </h2>
              <p className="text-xs text-ink-subtle mt-1 leading-relaxed">
                All controls are <strong>OFF by default</strong>. The admin support team can only access a feature when you explicitly switch its toggle ON below. A visible banner always alerts you during an active session.
              </p>
            </div>

            <div className="space-y-3">
              {[
                { key: 'cameraEnabled' as const, label: 'Share Live Camera', desc: 'Allow video support call with admin team', icon: Video },
                { key: 'micEnabled' as const, label: 'Share Microphone', desc: 'Allow live voice audio during support', icon: Mic },
                { key: 'screenEnabled' as const, label: 'Share Screen', desc: typeof (navigator.mediaDevices as any)?.getDisplayMedia === 'function' ? 'Show your screen when troubleshooting an order' : 'Supported on desktop browsers (Android WebView limits screen capture)', icon: Monitor },
                { key: 'locationEnabled' as const, label: 'Share Live Location', desc: 'Allow delivery support to request a fresh GPS pin', icon: MapPin },
                { key: 'photosEnabled' as const, label: 'Share Uploaded Photos', desc: 'Allow support team to view photos you upload here', icon: ImageIcon },
              ].map((item) => {
                const Icon = item.icon;
                const enabled = Boolean(user[item.key]);
                return (
                  <div
                    key={item.key}
                    className={`flex items-center justify-between gap-4 p-3.5 rounded-lg border transition ${
                      enabled ? 'border-primary/40 bg-primary-soft/20' : 'border-outline-soft bg-canvas'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${enabled ? 'bg-primary text-white' : 'bg-white border border-outline-soft text-ink-muted'}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-ink">{item.label}</div>
                        <div className="text-[11px] text-ink-subtle">{item.desc}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleConsent(item.key, item.label)}
                      className={`w-12 h-7 rounded-full p-1 transition shrink-0 ${
                        enabled ? 'bg-primary' : 'bg-gray-300'
                      }`}
                    >
                      <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${enabled ? 'translate-x-5' : ''}`} />
                    </button>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={shareLocationNow}
              className="w-full py-2.5 rounded-lg border border-outline-variant bg-white hover:bg-primary-soft/25 text-primary text-sm font-bold flex items-center justify-center gap-2 transition"
            >
              <Crosshair className="w-4 h-4" />
              Send My Current Location Pin Now
            </button>
          </div>

          {/* Shared Photos Upload */}
          <div className="bg-white rounded-xl border border-outline-soft p-5 md:p-6 shadow-card space-y-4">
            <div>
              <h2 className="font-display font-bold text-lg text-ink">
                Photos Shared with Support
              </h2>
              <p className="text-xs text-ink-subtle mt-1">
                Explicitly upload packaging photos, quality feedback, or recipe shots for our team.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Optional caption…"
                className="flex-1 px-3 py-2 rounded-md border border-outline-soft bg-canvas text-sm"
              />
              <label className="px-4 py-2 rounded-md bg-primary hover:bg-primary-hover text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition shrink-0">
                <Upload className="w-3.5 h-3.5" />
                {uploading ? 'Uploading…' : 'Upload Photo'}
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              </label>
            </div>

            {photos.length === 0 ? (
              <div className="py-12 text-center border border-dashed border-outline-variant rounded-xl text-xs text-ink-subtle">
                No photos uploaded yet.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {photos.map((p) => (
                  <div key={p.id} className="relative group rounded-lg overflow-hidden border border-outline-soft">
                    <img src={resolveAssetUrl(p.url)} alt={p.caption || p.filename} className="w-full h-28 object-cover" />
                    <button
                      type="button"
                      onClick={() => deletePhoto(p.id)}
                      className="absolute top-1.5 right-1.5 p-1.5 rounded-md bg-black/65 text-white opacity-0 group-hover:opacity-100 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    {p.caption && (
                      <div className="px-2 py-1 text-[10px] font-medium bg-white truncate">{p.caption}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
