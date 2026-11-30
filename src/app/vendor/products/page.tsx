'use client';

import React, { useState, useEffect } from 'react';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  X,
  Package,
  CheckCircle2,
  AlertCircle,
  MoreVertical,
  Upload,
  Clock,
  Check,
} from 'lucide-react';
import { Product } from '@/types';

interface VendorProductItem {
  id: string;
  name: string;
  category: string;
  price: string;
  unit: string;
  stock: number;
  image: string;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock';
  approvalStatus: 'Approved' | 'Pending' | 'Rejected';
  published: boolean;
}

export default function VendorProductsPage() {
  const [vendorSession, setVendorSession] = useState<{ id: string; businessName?: string; name?: string }>({
    id: 'vend-1',
    businessName: 'Rudresh Stores',
  });
  const [activeCategory, setActiveCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<VendorProductItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [products, setProducts] = useState<VendorProductItem[]>([]);

  // Form states for adding / editing
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState('Building');
  const [formPrice, setFormPrice] = useState('₹ 500');
  const [formUnit, setFormUnit] = useState('/ Bag');
  const [formStock, setFormStock] = useState('100');
  const [formImage, setFormImage] = useState('/assets/prod_italian_white_grand.png');

  // Preset gallery images for quick selection
  const presetImages = [
    { label: 'Cement', src: '/assets/prod_cement.svg' },
    { label: 'TMT Steel', src: '/assets/prod_steel.svg' },
    { label: 'Red Bricks', src: '/assets/prod_bricks.svg' },
    { label: 'Sand', src: '/assets/prod_sand.svg' },
    { label: 'Italian White', src: '/assets/prod_italian_white_grand.png' },
    { label: 'Black Galaxy', src: '/assets/prod_black_galaxy_grand.png' },
    { label: 'Crema Marfil', src: '/assets/prod_crema_marfil_grand.png' },
    { label: 'Statuario', src: '/assets/prod_statuario_grand.png' },
    { label: 'Travertine', src: '/assets/prod_beige_travertine.jpg' },
    { label: 'Makrana', src: '/assets/prod_makrana_white.jpg' },
  ];

  const categories = [
    { label: 'All', value: 'All' },
    { label: 'Building', value: 'Building' },
    { label: 'Marble & Stone', value: 'Marble & Stone' },
    { label: 'Electrical', value: 'Electrical' },
    { label: 'Plumbing', value: 'Plumbing' },
  ];

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const loadProducts = async (vendorId: string) => {
    try {
      setLoading(true);
      const res = await fetch(`/api/cms/products?vendorId=${vendorId}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success && Array.isArray(data.products) && data.products.length > 0) {
        const mapped: VendorProductItem[] = data.products.map((p: Product) => {
          const stock = p.availableStockSqFt || 0;
          return {
            id: p.id,
            name: p.name,
            category: p.category || 'Marble & Stone',
            price: `₹ ${p.pricePerSqFt?.toLocaleString('en-IN') || 0}`,
            unit: p.thickness ? `/ Sq.ft` : '/ Unit',
            stock,
            image: p.image || '/assets/prod_italian_white_grand.png',
            status: stock <= 0 ? 'Out of Stock' : stock < 50 ? 'Low Stock' : 'In Stock',
            approvalStatus: p.approvalStatus || 'Approved',
            published: p.published !== false,
          };
        });
        setProducts(mapped);
      } else {
        // Fallback default sample items if no vendor items exist yet
        setProducts([
          {
            id: 'vp-1',
            name: 'Cement (50 Kg)',
            category: 'Building',
            price: '₹ 415',
            unit: '/ Bag',
            stock: 320,
            image: '/assets/prod_cement.svg',
            status: 'In Stock',
            approvalStatus: 'Approved',
            published: true,
          },
          {
            id: 'vp-2',
            name: 'TMT Steel Bar (12 mm)',
            category: 'Building',
            price: '₹ 72,000',
            unit: '/ Ton',
            stock: 28,
            image: '/assets/prod_steel.svg',
            status: 'Low Stock',
            approvalStatus: 'Approved',
            published: true,
          },
          {
            id: 'vp-3',
            name: 'Red Bricks (1,000 pcs)',
            category: 'Building',
            price: '₹ 6,800',
            unit: '/ 1,000 pcs',
            stock: 450,
            image: '/assets/prod_bricks.svg',
            status: 'In Stock',
            approvalStatus: 'Approved',
            published: true,
          },
          {
            id: 'vp-5',
            name: 'Italian White Statuario Marble',
            category: 'Marble & Stone',
            price: '₹ 450',
            unit: '/ Sq.ft',
            stock: 2400,
            image: '/assets/prod_italian_white_grand.png',
            status: 'In Stock',
            approvalStatus: 'Approved',
            published: true,
          },
        ]);
      }
    } catch (err) {
      console.error('Failed to load vendor products', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let currentVendor = { id: 'vend-1', businessName: 'Rudresh Stores' };
    try {
      const stored = localStorage.getItem('rr_vendor_session');
      if (stored) {
        currentVendor = JSON.parse(stored);
      }
    } catch {}
    setVendorSession(currentVendor);
    loadProducts(currentVendor.id);
  }, []);

  const filtered = products.filter((p) => {
    const matchesCat = activeCategory === 'All' || p.category === activeCategory;
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setFormImage(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const openEdit = (product: VendorProductItem) => {
    setEditingProduct(product);
    setFormName(product.name);
    setFormCategory(product.category);
    setFormPrice(product.price);
    setFormUnit(product.unit);
    setFormStock(product.stock.toString());
    setFormImage(product.image || '/assets/prod_italian_white_grand.png');
    setModalOpen(true);
  };

  const openNew = () => {
    setEditingProduct(null);
    setFormName('');
    setFormCategory('Building');
    setFormPrice('₹ 1,200');
    setFormUnit('/ Unit');
    setFormStock('50');
    setFormImage('/assets/prod_cement.svg');
    setModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawPrice = Number(formPrice.replace(/[^0-9.]/g, '')) || 500;
    const stockVal = parseInt(formStock, 10) || 10;

    const payload: Partial<Product> = {
      id: editingProduct?.id || `vp-${Date.now()}`,
      name: formName,
      category: (formCategory === 'Building' ? 'Natural Stone' : formCategory) as any,
      pricePerSqFt: rawPrice,
      availableStockSqFt: stockVal,
      stockStatus: stockVal <= 0 ? 'Out of Stock' : 'In Stock',
      image: formImage || '/assets/prod_cement.svg',
      vendorId: vendorSession.id,
      vendorName: vendorSession.businessName || vendorSession.name || 'Rudresh Construction Supplies',
      vendorLocation: 'Hyderabad',
      approvalStatus: 'Approved',
      published: true,
      description: `High-quality ${formName} supplied by ${vendorSession.businessName || 'vendor'}.`,
    };

    try {
      const res = await fetch('/api/cms/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        showToast(editingProduct ? '✓ Product updated successfully' : '✓ Product published to catalog and live storefront');
        setModalOpen(false);
        loadProducts(vendorSession.id);
      } else {
        alert(data.message || 'Failed to save product');
      }
    } catch (err: any) {
      alert(err.message || 'Error communicating with database');
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm('Are you sure you want to remove this product from the platform?')) return;
    try {
      const res = await fetch(`/api/cms/products?id=${id}&vendorId=${vendorSession.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        showToast('✓ Product removed from catalog');
        loadProducts(vendorSession.id);
      } else {
        alert(data.message || 'Delete failed');
      }
    } catch (err: any) {
      alert(err.message || 'Error deleting product');
    }
  };

  return (
    <div className="w-full max-w-full overflow-x-hidden p-3 sm:p-6 lg:p-8 space-y-4 max-w-5xl mx-auto font-sans">
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-600 text-white text-xs font-bold px-4 py-3 rounded-xl shadow-xl flex items-center gap-2 animate-in fade-in slide-in-from-top-4 duration-300">
          <Check className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
        <div>
          <h1 className="text-lg font-black text-gray-900 tracking-tight">Products Catalog</h1>
          <p className="text-xs text-gray-500">Manage item pricing, units and live customer inventory</p>
        </div>

        <button
          onClick={openNew}
          className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-brand-600 to-pink-600 hover:from-brand-700 hover:to-pink-700 text-white font-bold rounded-xl text-xs shadow-md shadow-brand-500/25 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      {/* Search Input */}
      <div className="relative w-full max-w-full">
        <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products, materials, tiles, cement..."
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-800 placeholder:text-gray-400 outline-none focus:border-brand-500 shadow-2xs"
        />
      </div>

      {/* Filter Category Chips */}
      <div className="w-full max-w-full overflow-x-auto pb-1.5 scrollbar-none flex items-center gap-2">
        {categories.map((c) => {
          const isActive = activeCategory === c.value;
          return (
            <button
              key={c.value}
              onClick={() => setActiveCategory(c.value)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer shrink-0 ${
                isActive
                  ? 'bg-brand-500 text-white shadow-xs'
                  : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              {c.label}
            </button>
          );
        })}
      </div>

      {/* Products List */}
      <div className="space-y-3 w-full max-w-full">
        {loading ? (
          <div className="py-12 text-center text-xs text-gray-400">Loading catalog from database...</div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center bg-white rounded-2xl border border-gray-100 p-8">
            <Package className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-gray-700">No products found</h3>
            <p className="text-xs text-gray-400 mt-1">Click Add Product above to list your first item.</p>
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              className="w-full max-w-full p-3 sm:p-4 bg-white rounded-2xl border border-gray-100 shadow-2xs hover:shadow-md transition flex items-center justify-between gap-2.5 overflow-hidden"
            >
              {/* Product Thumbnail & Details */}
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-slate-50 border border-gray-200 overflow-hidden shrink-0 flex items-center justify-center p-1 shadow-2xs">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-contain rounded-lg"
                    onError={(e) => {
                      e.currentTarget.src = '/assets/cat_marbles_grand.png';
                    }}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-xs sm:text-sm text-gray-900 truncate">
                      {item.name}
                    </h3>
                    {item.approvalStatus === 'Approved' ? (
                      <span className="inline-flex items-center gap-1 text-[9px] font-bold bg-emerald-50 text-emerald-600 px-1.5 py-0.5 rounded-md">
                        <CheckCircle2 className="w-2.5 h-2.5" /> Live
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[9px] font-bold bg-amber-50 text-amber-600 px-1.5 py-0.5 rounded-md">
                        <Clock className="w-2.5 h-2.5" /> Pending Review
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-black text-gray-900 mt-0.5">
                    <span>{item.price}</span>
                    <span className="text-[10px] text-gray-400 font-semibold">{item.unit}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[10.5px] text-gray-500 mt-0.5">
                    <span>
                      Stock: <strong className="text-gray-800">{item.stock}</strong>
                    </span>
                    {item.status === 'Low Stock' && (
                      <span className="px-1.5 py-0.2 bg-amber-50 text-amber-700 font-bold rounded-md text-[9px] border border-amber-200">
                        Low Stock
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Right: Actions */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => openEdit(item)}
                  className="px-2.5 py-1.5 bg-pink-50 hover:bg-pink-100 text-brand-600 rounded-lg text-xs font-bold flex items-center gap-1 border border-pink-200 transition cursor-pointer active:scale-95"
                >
                  <Edit2 className="w-3 h-3" />
                  <span className="hidden sm:inline">Edit</span>
                </button>
                <button
                  onClick={() => handleDeleteProduct(item.id)}
                  className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-xs font-bold flex items-center transition cursor-pointer active:scale-95"
                  title="Delete Product"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Mobile Sticky Bottom Floating Add Product Button */}
      <div className="sm:hidden pt-2">
        <button
          onClick={openNew}
          className="w-full py-3.5 bg-brand-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-brand-500/30 flex items-center justify-center gap-2 cursor-pointer active:scale-98 transition"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveProduct}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 space-y-4 animate-in fade-in duration-200"
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-sm font-black text-gray-900">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs max-h-[75vh] overflow-y-auto pr-1">
              {/* Product Picture Upload & Preview */}
              <div>
                <label className="block text-gray-700 font-bold mb-1.5 flex items-center justify-between">
                  <span>Product Picture / Material Photo</span>
                  <span className="text-[10px] text-brand-600 font-semibold">Upload or Choose Preset</span>
                </label>

                <div className="flex items-center gap-3 p-2.5 bg-slate-50 border border-gray-200 rounded-xl">
                  <div className="w-16 h-16 rounded-xl bg-white border border-gray-200 overflow-hidden shrink-0 flex items-center justify-center p-1 shadow-2xs relative">
                    <img
                      src={formImage}
                      alt="Preview"
                      className="w-full h-full object-contain rounded-lg"
                      onError={(e) => {
                        e.currentTarget.src = '/assets/cat_marbles_grand.png';
                      }}
                    />
                  </div>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <label className="px-3 py-1.5 bg-white hover:bg-gray-50 border border-gray-300 rounded-lg text-xs font-bold text-gray-700 cursor-pointer shadow-2xs flex items-center gap-1.5 active:scale-95 transition">
                        <Upload className="w-3.5 h-3.5 text-brand-500" />
                        <span>Upload Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageFileChange}
                          className="hidden"
                        />
                      </label>
                      <span className="text-[10px] text-gray-400">JPG, PNG, WebP</span>
                    </div>

                    <input
                      type="text"
                      value={formImage}
                      onChange={(e) => setFormImage(e.target.value)}
                      placeholder="Or paste image URL"
                      className="w-full px-2.5 py-1 text-[11px] bg-white border border-gray-200 rounded-lg font-medium text-gray-700 outline-none focus:border-brand-500"
                    />
                  </div>
                </div>

                {/* Quick Presets */}
                <div className="mt-2 flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  <span className="text-[9.5px] font-bold text-gray-400 shrink-0">Presets:</span>
                  {presetImages.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setFormImage(p.src)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 transition ${
                        formImage === p.src
                          ? 'bg-brand-500 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1">Product / Material Name</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Italian Statuario White Marble"
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 font-bold mb-1">Category</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
                  >
                    <option value="Building">Building Material</option>
                    <option value="Marble & Stone">Marble & Stone</option>
                    <option value="Electrical">Electrical</option>
                    <option value="Plumbing">Plumbing</option>
                  </select>
                </div>
                <div>
                  <label className="block text-gray-700 font-bold mb-1">Stock Quantity</label>
                  <input
                    type="number"
                    required
                    value={formStock}
                    onChange={(e) => setFormStock(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 font-bold mb-1">Selling Price</label>
                  <input
                    type="text"
                    required
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    placeholder="₹ 450"
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-bold mb-1">Pricing Unit</label>
                  <input
                    type="text"
                    required
                    value={formUnit}
                    onChange={(e) => setFormUnit(e.target.value)}
                    placeholder="/ Bag or / Sq.ft"
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
                  />
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 bg-gray-100 font-bold rounded-xl text-xs text-gray-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-xl text-xs shadow-md shadow-brand-500/20 cursor-pointer"
              >
                Save & Publish
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
