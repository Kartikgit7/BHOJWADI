import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, Save, Box, Upload, Edit3, X, Loader2 } from 'lucide-react';
import { AdminShell } from './AdminShell';
import { Spice3DViewer } from '../components/Spice3DViewer';
import { apiRequest, formatINR, resolveAssetUrl } from '../lib/api';
import type { Category, Model3DConfig, Model3DFinish, Model3DShape, PackVariant, Product } from '../types';
import { useStore } from '../context/StoreContext';

const STUDIO_IMAGES = [
  '/images/image_1.png',
  '/images/image_2.png',
  '/images/image_3.png',
  '/images/image_4.png',
  '/images/image_5.png',
  '/images/image_6.png',
  '/images/image_7.png',
  '/images/image_8.png',
];

const EMPTY_MODEL: Model3DConfig = {
  shape: 'pouch',
  primaryColor: '#962305',
  accentColor: '#D98218',
  bodyColor: '#F4EADF',
  powderColor: '#6B381B',
  labelTitle: 'NEW MASALA BLEND',
  labelSubtitle: '100% PURE • 100G',
  finish: 'matte',
  autoRotate: true,
  rotationSpeed: 0.5,
};

const EMPTY_PRODUCT: Partial<Product> = {
  name: '',
  fullTitle: '',
  subtitle: '100g Aroma Lock Pouch',
  categorySlug: 'shahi-blends',
  badge: 'Fresh Batch',
  badgeTone: 'primary',
  spiceLevel: 'Medium Everyday',
  rating: 4.8,
  reviewCount: 0,
  imageUrl: '/images/image_1.png',
  gallery: ['/images/image_1.png'],
  description: '',
  origin: 'Unjha, Gujarat',
  shelfLife: '12 months in aroma-lock pouch',
  fssaiBadge: 'FSSAI Certified',
  packedDate: '25 Dec 2026',
  isBestseller: false,
  isFeatured3d: true,
  isActive: true,
  variants: [{ label: '100g Pouch', weight: '100g', price: 149, mrp: 195, stock: 50 }],
  model3d: EMPTY_MODEL,
};

export function AdminProductsPage() {
  const { content, refreshStore, showToast } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [editing, setEditing] = useState<Partial<Product> | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingGlb, setUploadingGlb] = useState(false);

  const load = useCallback(async () => {
    const [p, c] = await Promise.all([
      apiRequest<{ products: Product[] }>('/api/admin/products'),
      apiRequest<{ categories: Category[] }>('/api/admin/categories'),
    ]);
    setProducts(p.products || []);
    setCategories(c.categories || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async () => {
    if (!editing?.name?.trim()) {
      showToast('Please enter a product name.');
      return;
    }
    setSaving(true);
    try {
      if (editing.id) {
        await apiRequest(`/api/admin/products/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(editing),
        });
        showToast('Product & 3D model updated live!');
      } else {
        await apiRequest('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(editing),
        });
        showToast('New spice product created!');
      }
      setEditing(null);
      await load();
      await refreshStore();
    } catch (e: any) {
      showToast(e.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this product permanently?')) return;
    await apiRequest(`/api/admin/products/${id}`, { method: 'DELETE' });
    showToast('Product deleted.');
    await load();
    await refreshStore();
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editing) return;
    if (file.size > 25 * 1024 * 1024) {
      showToast('Image too large (max 25 MB).');
      return;
    }
    setUploadingImage(true);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await apiRequest<{ url: string }>('/api/admin/upload', { method: 'POST', body: fd });
      setEditing({ ...editing, imageUrl: res.url, gallery: [res.url, ...(editing.gallery || []).filter((u) => u !== res.url)] });
      showToast('Image uploaded!');
    } catch (err: any) {
      showToast(err.message || 'Image upload failed.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleUploadGlb = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editing) return;
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.glb') && !lower.endsWith('.gltf')) {
      showToast('Please select a .glb or .gltf 3D model file.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      showToast('3D model too large (max 25 MB).');
      return;
    }
    setUploadingGlb(true);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await apiRequest<{ url: string }>('/api/admin/upload', { method: 'POST', body: fd });
      updateModel({ glbUrl: res.url });
      showToast('.glb 3D model uploaded! Preview updated live.');
    } catch (err: any) {
      showToast(err.message || '3D model upload failed.');
    } finally {
      setUploadingGlb(false);
    }
  };

  const updateModel = (patch: Partial<Model3DConfig>) => {
    if (!editing) return;
    setEditing({
      ...editing,
      model3d: { ...(editing.model3d || EMPTY_MODEL), ...patch },
    });
  };

  const updateVariant = (idx: number, patch: Partial<PackVariant>) => {
    if (!editing) return;
    const list = [...(editing.variants || [])];
    list[idx] = { ...list[idx], ...patch };
    setEditing({ ...editing, variants: list });
  };

  return (
    <AdminShell
      title="Products & 3D Pack Studio"
      subtitle="Manage every spice, pack size variant, price, image & customize interactive 3D packaging live"
      actions={
        <button
          type="button"
          onClick={() => setEditing({ ...EMPTY_PRODUCT, model3d: { ...EMPTY_MODEL } })}
          className="px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Add Spice Product
        </button>
      }
    >
      {/* Product Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {products.map((p) => {
          const v = p.variants[0];
          return (
            <div
              key={p.id}
              className="bg-white rounded-2xl border border-outline-soft shadow-admin overflow-hidden flex flex-col"
            >
              <div className="flex gap-3 p-4">
                <img
                  src={resolveAssetUrl(p.imageUrl)}
                  alt={p.name}
                  className="w-20 h-20 rounded-xl object-cover bg-surface-low border border-outline-soft shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display font-bold text-base text-ink truncate">{p.name}</h3>
                    <span className="px-2 py-0.5 rounded-full bg-secondary-soft text-secondary text-[10px] font-bold uppercase shrink-0">
                      {p.model3d?.shape || 'pouch'}
                    </span>
                  </div>
                  <p className="text-xs text-ink-subtle truncate mt-0.5">{p.subtitle}</p>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="font-price font-bold text-primary">{formatINR(v?.price || 0)}</span>
                    <span className="text-[11px] text-ink-subtle">{p.variants.length} pack sizes</span>
                  </div>
                </div>
              </div>
              <div className="px-4 py-3 border-t border-outline-soft bg-canvas flex items-center justify-between gap-2 mt-auto">
                <div className="flex items-center gap-1.5">
                  {p.isBestseller && (
                    <span className="px-2 py-0.5 rounded-sm bg-primary-soft text-primary text-[10px] font-bold">
                      Bestseller
                    </span>
                  )}
                  {p.model3d?.glbUrl && (
                    <span className="px-2 py-0.5 rounded-sm bg-blue-50 text-blue-700 text-[10px] font-bold">
                      .GLB
                    </span>
                  )}
                  {p.isFeatured3d && (
                    <span className="px-2 py-0.5 rounded-sm bg-success-bg text-success-ink text-[10px] font-bold inline-flex items-center gap-1">
                      <Box className="w-3 h-3" /> 3D Home
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditing(JSON.parse(JSON.stringify(p)))}
                    className="px-3 py-1.5 rounded-lg bg-white border border-outline-soft hover:border-primary/50 text-xs font-bold text-ink flex items-center gap-1"
                  >
                    <Edit3 className="w-3 h-3 text-primary" />
                    Edit + 3D
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p.id)}
                    className="p-1.5 rounded-lg text-ink-subtle hover:text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Product + Live 3D Studio Modal */}
      {editing && (
        <div className="fixed inset-0 z-[140] bg-black/55 flex items-center justify-center p-3 md:p-6">
          <div className="bg-white rounded-2xl border border-outline-soft shadow-hover w-full max-w-6xl max-h-[92vh] overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-outline-soft flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-lg text-ink">
                  {editing.id ? `Edit “${editing.name}”` : 'Create New Spice Product'}
                </h3>
                <p className="text-xs text-ink-subtle">
                  Changes to 3D shape, label, and colors update live on the right preview
                </p>
              </div>
              <button type="button" onClick={() => setEditing(null)} className="p-2 rounded-lg hover:bg-surface-low">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-6 p-6">
              {/* Left Form */}
              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-ink-subtle block mb-1">Short Name *</label>
                    <input
                      type="text"
                      value={editing.name || ''}
                      onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-ink-subtle block mb-1">Category</label>
                    <select
                      value={editing.categorySlug || 'shahi-blends'}
                      onChange={(e) => setEditing({ ...editing, categorySlug: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.slug}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-bold text-ink-subtle block mb-1">Full Product Page Title</label>
                    <input
                      type="text"
                      value={editing.fullTitle || ''}
                      onChange={(e) => setEditing({ ...editing, fullTitle: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-ink-subtle block mb-1">Card Subtitle</label>
                    <input
                      type="text"
                      value={editing.subtitle || ''}
                      onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-ink-subtle block mb-1">Badge (e.g. Bestseller)</label>
                    <input
                      type="text"
                      value={editing.badge || ''}
                      onChange={(e) => setEditing({ ...editing, badge: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-ink-subtle block mb-1">Origin</label>
                    <input
                      type="text"
                      value={editing.origin || ''}
                      onChange={(e) => setEditing({ ...editing, origin: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-ink-subtle block mb-1">Spice Level</label>
                    <select
                      value={editing.spiceLevel || 'Medium Everyday'}
                      onChange={(e) => setEditing({ ...editing, spiceLevel: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                    >
                      <option>Mild &amp; Aromatic</option>
                      <option>Medium Everyday</option>
                      <option>Fiery / Extra Teekha</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-ink-subtle block mb-1">Description &amp; Ingredients</label>
                  <textarea
                    rows={3}
                    value={editing.description || ''}
                    onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-outline-soft bg-canvas text-sm"
                  />
                </div>

                {/* Image picker / upload */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-ink-subtle">Product Photo</label>
                    <label className="text-xs font-bold text-primary cursor-pointer inline-flex items-center gap-1 hover:underline">
                      {uploadingImage ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                      {uploadingImage ? 'Uploading…' : 'Upload custom'}
                      <input type="file" accept="image/*" onChange={handleUploadImage} className="hidden" disabled={uploadingImage} />
                    </label>
                  </div>
                  <div className="flex items-center gap-2.5">
                    {editing.imageUrl && (
                      <img
                        src={resolveAssetUrl(editing.imageUrl)}
                        alt=""
                        className="w-12 h-12 rounded-lg object-cover border border-outline-soft bg-surface-low shrink-0"
                      />
                    )}
                    <input
                      type="text"
                      value={editing.imageUrl || ''}
                      onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                      placeholder="Image URL or /uploads/..."
                      className="flex-1 px-3 py-1.5 rounded-lg border border-outline-soft bg-canvas text-xs"
                    />
                  </div>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {STUDIO_IMAGES.map((url) => (
                      <button
                        key={url}
                        type="button"
                        onClick={() => setEditing({ ...editing, imageUrl: url, gallery: [url] })}
                        className={`w-14 h-14 shrink-0 rounded-lg overflow-hidden border-2 transition ${
                          editing.imageUrl === url ? 'border-primary' : 'border-transparent'
                        }`}
                      >
                        <img src={url} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Pack Size Variants */}
                <div className="p-4 rounded-xl bg-surface-low border border-outline-soft space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-ink-subtle">Pack Variants &amp; Pricing</span>
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          variants: [
                            ...(editing.variants || []),
                            { label: '250g Pouch', weight: '250g', price: 299, mrp: 390, stock: 30 },
                          ],
                        })
                      }
                      className="text-xs font-bold text-primary hover:underline"
                    >
                      + Add Size
                    </button>
                  </div>
                  {(editing.variants || []).map((v, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        value={v.label}
                        onChange={(e) => updateVariant(idx, { label: e.target.value })}
                        placeholder="Label"
                        className="col-span-4 px-2.5 py-1.5 rounded bg-white border border-outline-soft text-xs"
                      />
                      <input
                        value={v.weight}
                        onChange={(e) => updateVariant(idx, { weight: e.target.value })}
                        placeholder="100g"
                        className="col-span-2 px-2 py-1.5 rounded bg-white border border-outline-soft text-xs"
                      />
                      <input
                        type="number"
                        value={v.price}
                        onChange={(e) => updateVariant(idx, { price: Number(e.target.value) })}
                        placeholder="₹ Price"
                        className="col-span-2 px-2 py-1.5 rounded bg-white border border-outline-soft text-xs font-price"
                      />
                      <input
                        type="number"
                        value={v.mrp}
                        onChange={(e) => updateVariant(idx, { mrp: Number(e.target.value) })}
                        placeholder="MRP"
                        className="col-span-2 px-2 py-1.5 rounded bg-white border border-outline-soft text-xs font-price"
                      />
                      <input
                        type="number"
                        value={v.stock}
                        onChange={(e) => updateVariant(idx, { stock: Number(e.target.value) })}
                        placeholder="Qty"
                        className="col-span-1 px-1.5 py-1.5 rounded bg-white border border-outline-soft text-xs font-price"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEditing({
                            ...editing,
                            variants: (editing.variants || []).filter((_, i) => i !== idx),
                          })
                        }
                        className="col-span-1 text-red-500 flex justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Visibility checkboxes */}
                <div className="flex flex-wrap gap-5 pt-1 text-xs font-semibold text-ink">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editing.isBestseller)}
                      onChange={(e) => setEditing({ ...editing, isBestseller: e.target.checked })}
                      className="rounded text-primary"
                    />
                    Show in Bestsellers
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editing.isFeatured3d)}
                      onChange={(e) => setEditing({ ...editing, isFeatured3d: e.target.checked })}
                      className="rounded text-primary"
                    />
                    Feature in Home 3D Showcase
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editing.isActive !== false}
                      onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
                      className="rounded text-primary"
                    />
                    Visible on Website
                  </label>
                </div>
              </div>

              {/* Right: LIVE 3D Pack Studio */}
              <div className="lg:col-span-5 space-y-4">
                <div className="p-4 rounded-xl bg-surface-low border border-outline-soft space-y-3">
                  <div className="flex items-center gap-2 text-sm font-display font-bold text-ink">
                    <Box className="w-4 h-4 text-primary" />
                    Live 3D Pack Studio
                  </div>

                  <Spice3DViewer
                    config={editing.model3d || EMPTY_MODEL}
                    brandName={content?.brand.name || 'Bhojwadi Masale'}
                    height={300}
                  />

                  {/* Custom .GLB / .GLTF 3D Model Upload */}
                  <div className="p-3 rounded-xl bg-white border border-outline-soft space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-bold text-ink flex items-center gap-1.5">
                          <Box className="w-3.5 h-3.5 text-primary" />
                          Custom 3D Model (.GLB / .GLTF)
                        </div>
                        <div className="text-[10px] text-ink-subtle">
                          Upload your own 3D file (max 25 MB) — overrides default pack shape
                        </div>
                      </div>
                      <label className="px-2.5 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1 shrink-0 transition">
                        {uploadingGlb ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
                        {uploadingGlb ? 'Uploading…' : 'Upload .GLB'}
                        <input
                          type="file"
                          accept=".glb,.gltf,model/gltf-binary,model/gltf+json"
                          onChange={handleUploadGlb}
                          disabled={uploadingGlb}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editing.model3d?.glbUrl || ''}
                        onChange={(e) => updateModel({ glbUrl: e.target.value.trim() || undefined })}
                        placeholder="https://... or /uploads/model.glb"
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-canvas border border-outline-soft text-[11px]"
                      />
                      {editing.model3d?.glbUrl && (
                        <button
                          type="button"
                          onClick={() => updateModel({ glbUrl: undefined })}
                          className="px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-700 text-[11px] font-bold shrink-0 hover:bg-red-100"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[10px] font-bold uppercase text-ink-subtle block mb-1">3D Packaging Shape</label>
                      <select
                        value={editing.model3d?.shape || 'pouch'}
                        onChange={(e) => updateModel({ shape: e.target.value as Model3DShape })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-outline-soft text-xs"
                      >
                        <option value="pouch">Aroma-Lock Pouch</option>
                        <option value="tin">Clasp Heritage Tin</option>
                        <option value="jar">Glass Apothecary Jar</option>
                        <option value="dabba">Royal Brass Dabba</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-ink-subtle block mb-1">Surface Finish</label>
                      <select
                        value={editing.model3d?.finish || 'matte'}
                        onChange={(e) => updateModel({ finish: e.target.value as Model3DFinish })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-outline-soft text-xs"
                      >
                        <option value="matte">Kraft Matte</option>
                        <option value="gloss">Glossy</option>
                        <option value="metallic">Metallic Brass</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    <input
                      type="text"
                      value={editing.model3d?.labelTitle || ''}
                      onChange={(e) => updateModel({ labelTitle: e.target.value })}
                      placeholder="3D Label Headline"
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-outline-soft text-xs font-bold uppercase"
                    />
                    <input
                      type="text"
                      value={editing.model3d?.labelSubtitle || ''}
                      onChange={(e) => updateModel({ labelSubtitle: e.target.value })}
                      placeholder="3D Label Subtitle (e.g. 100% PURE • 100G)"
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-outline-soft text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { key: 'primaryColor' as const, label: 'Band' },
                      { key: 'accentColor' as const, label: 'Gold' },
                      { key: 'bodyColor' as const, label: 'Body' },
                      { key: 'powderColor' as const, label: 'Spice' },
                    ].map((c) => (
                      <label key={c.key} className="text-center cursor-pointer">
                        <input
                          type="color"
                          value={(editing.model3d as any)?.[c.key] || '#962305'}
                          onChange={(e) => updateModel({ [c.key]: e.target.value })}
                          className="w-full h-8 rounded cursor-pointer border border-outline-soft"
                        />
                        <span className="text-[10px] font-bold text-ink-subtle block mt-0.5">{c.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-3.5 border-t border-outline-soft bg-canvas flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-lg border border-outline-soft bg-white text-xs font-semibold text-ink"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="px-5 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? 'Saving…' : 'Save Product & 3D Pack'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
