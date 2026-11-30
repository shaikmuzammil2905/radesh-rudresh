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
  XCircle,
  HelpCircle,
  DollarSign,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import { Product, ProductApprovalStatus } from '@/types';

interface VendorProductItem {
  id: string;
  name: string;
  category: string;
  vendorPrice: number;
  adminFinalPrice?: number;
  priceFormatted: string;
  unit: string;
  stock: number;
  image: string;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock';
  approvalStatus: ProductApprovalStatus;
  published: boolean;
  adminFeedback?: string;
  submittedAt?: string;
  description?: string;
  type?: string;
  finish?: string;
  thickness?: string;
  usage?: string;
}

type TabType = 'All' | 'Published' | 'Pending' | 'Changes Requested' | 'Rejected';

export default function VendorProductsPage() {
  const [vendorSession, setVendorSession] = useState<{ id: string; businessName?: string; name?: string }>({
    id: 'vend-1',
    businessName: 'Rudresh Stores',
  });
  const [activeTab, setActiveTab] = useState<TabType>('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<VendorProductItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [products, setProducts] = useState<VendorProductItem[]>([]);

  // Form states for adding / editing
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState('Building');
  const [formPrice, setFormPrice] = useState('450');
  const [formUnit, setFormUnit] = useState('/ Sq.ft');
  const [formStock, setFormStock] = useState('1000');
  const [formImage, setFormImage] = useState('/assets/prod_italian_white_grand.png');
  const [formType, setFormType] = useState('Natural Stone');
  const [formFinish, setFormFinish] = useState('Polished High Gloss');
  const [formThickness, setFormThickness] = useState('18mm - 20mm');
  const [formUsage, setFormUsage] = useState('Flooring, Countertops, Wall Cladding');
  const [formDescription, setFormDescription] = useState('');

  // Preset gallery images for quick selection
  const presetImages = [
    { label: 'Italian White', src: '/assets/prod_italian_white_grand.png' },
    { label: 'Black Galaxy', src: '/assets/prod_black_galaxy_grand.png' },
    { label: 'Crema Marfil', src: '/assets/prod_crema_marfil_grand.png' },
    { label: 'Statuario', src: '/assets/prod_statuario_grand.png' },
    { label: 'Travertine', src: '/assets/prod_beige_travertine.jpg' },
    { label: 'Cement', src: '/assets/prod_cement.svg' },
    { label: 'TMT Steel', src: '/assets/prod_steel.svg' },
    { label: 'Red Bricks', src: '/assets/prod_bricks.svg' },
    { label: 'Sand', src: '/assets/prod_sand.svg' },
  ];

  const categories = [
    { label: 'Marble & Stone', value: 'Marble & Stone' },
    { label: 'Building Material', value: 'Building' },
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
          const vPrice = p.vendorPrice || p.pricePerSqFt;
          return {
            id: p.id,
            name: p.name,
            category: p.category || 'Marble & Stone',
            vendorPrice: vPrice,
            adminFinalPrice: p.adminFinalPrice,
            priceFormatted: `₹ ${vPrice.toLocaleString('en-IN')}`,
            unit: p.thickness ? `/ Sq.ft` : '/ Unit',
            stock,
            image: p.image || '/assets/prod_italian_white_grand.png',
            status: stock <= 0 ? 'Out of Stock' : stock < 50 ? 'Low Stock' : 'In Stock',
            approvalStatus: (p.approvalStatus || (p.published ? 'Published' : 'Pending')) as ProductApprovalStatus,
            published: Boolean(p.published),
            adminFeedback: p.adminFeedback,
            submittedAt: p.submittedAt,
            description: p.description,
            type: p.type,
            finish: p.finish,
            thickness: p.thickness,
            usage: p.usage,
          };
        });
        setProducts(mapped);
      } else {
        setProducts([]);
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

  const counts = {
    All: products.length,
    Published: products.filter((p) => p.published || p.approvalStatus === 'Published').length,
    Pending: products.filter((p) => p.approvalStatus === 'Pending' || p.approvalStatus === 'Under Review').length,
    'Changes Requested': products.filter((p) => p.approvalStatus === 'Changes Requested').length,
    Rejected: products.filter((p) => p.approvalStatus === 'Rejected').length,
  };

  const filtered = products.filter((p) => {
    let matchesTab = true;
    if (activeTab === 'Published') matchesTab = p.published || p.approvalStatus === 'Published';
    else if (activeTab === 'Pending') matchesTab = (p.approvalStatus === 'Pending' || p.approvalStatus === 'Under Review') && !p.published;
    else if (activeTab === 'Changes Requested') matchesTab = p.approvalStatus === 'Changes Requested';
    else if (activeTab === 'Rejected') matchesTab = p.approvalStatus === 'Rejected';

    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.category.toLowerCase().includes(search.toLowerCase());
    return matchesTab && matchesSearch;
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
    setFormPrice(product.vendorPrice.toString());
    setFormUnit(product.unit);
    setFormStock(product.stock.toString());
    setFormImage(product.image || '/assets/prod_italian_white_grand.png');
    setFormType(product.type || 'Natural Stone');
    setFormFinish(product.finish || 'Polished High Gloss');
    setFormThickness(product.thickness || '18mm - 20mm');
    setFormUsage(product.usage || 'Flooring, Countertops, Wall Cladding');
    setFormDescription(product.description || '');
    setModalOpen(true);
  };

  const openNew = () => {
    setEditingProduct(null);
    setFormName('');
    setFormCategory('Marble & Stone');
    setFormPrice('350');
    setFormUnit('/ Sq.ft');
    setFormStock('1000');
    setFormImage('/assets/prod_italian_white_grand.png');
    setFormType('Natural Stone');
    setFormFinish('Mirror Polished');
    setFormThickness('18mm');
    setFormUsage('Flooring & Wall Cladding');
    setFormDescription('');
    setModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawPrice = Number(formPrice.replace(/[^0-9.]/g, '')) || 350;
    const stockVal = parseInt(formStock, 10) || 100;

    const payload: Partial<Product> = {
      id: editingProduct?.id,
      name: formName,
      category: (formCategory === 'Building' ? 'Natural Stone' : formCategory) as any,
      pricePerSqFt: rawPrice,
      vendorPrice: rawPrice,
      vendorBasePrice: rawPrice,
      availableStockSqFt: stockVal,
      stockStatus: stockVal <= 0 ? 'Out of Stock' : 'In Stock',
      image: formImage || '/assets/prod_italian_white_grand.png',
      type: formType,
      finish: formFinish,
      thickness: formThickness,
      usage: formUsage,
      description: formDescription,
      vendorId: vendorSession.id,
      vendorName: vendorSession.businessName || vendorSession.name || 'Vendor Partner',
      vendorLocation: 'Hyderabad',
      approvalStatus: 'Pending',
      published: false, // Vendor submissions always start unlisted until Admin approves & publishes
    };

    try {
      const isUpdating = Boolean(editingProduct?.id);
      const res = await fetch('/api/cms/products', {
        method: isUpdating ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success) {
        showToast(
          editingProduct?.approvalStatus === 'Changes Requested'
            ? '✓ Product revised and resubmitted for Admin Approval'
            : isUpdating
            ? '✓ Product details updated'
            : '✓ Product submitted for Admin Price Review & Approval'
        );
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
    if (!confirm('Are you sure you want to withdraw this product submission?')) return;
    try {
      const res = await fetch(`/api/cms/products?id=${id}&vendorId=${vendorSession.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        showToast('✓ Product withdrawn from catalog');
        loadProducts(vendorSession.id);
      } else {
        alert(data.message || 'Delete failed');
      }
    } catch (err: any) {
      alert(err.message || 'Error deleting product');
    }
  };

  const getStatusBadge = (item: VendorProductItem) => {
    if (item.published || item.approvalStatus === 'Published') {
      return (
        <span className="inline-flex items-center gap-1 text-[9.5px] font-black bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200">
          <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Live on Storefront
        </span>
      );
    }
    switch (item.approvalStatus) {
      case 'Approved':
        return (
          <span className="inline-flex items-center gap-1 text-[9.5px] font-black bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-200">
            <Check className="w-3 h-3 text-blue-600" /> Approved (Queued for Publish)
          </span>
        );
      case 'Under Review':
        return (
          <span className="inline-flex items-center gap-1 text-[9.5px] font-black bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full border border-purple-200">
            <Clock className="w-3 h-3 text-purple-600" /> Under Admin Review
          </span>
        );
      case 'Changes Requested':
        return (
          <span className="inline-flex items-center gap-1 text-[9.5px] font-black bg-amber-50 text-amber-800 px-2 py-0.5 rounded-full border border-amber-300 animate-pulse">
            <AlertTriangle className="w-3 h-3 text-amber-600" /> Changes Requested
          </span>
        );
      case 'Rejected':
        return (
          <span className="inline-flex items-center gap-1 text-[9.5px] font-black bg-rose-50 text-rose-700 px-2 py-0.5 rounded-full border border-rose-200">
            <XCircle className="w-3 h-3 text-rose-600" /> Rejected
          </span>
        );
      case 'Pending':
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[9.5px] font-black bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full border border-amber-200">
            <Clock className="w-3 h-3 text-amber-600" /> Pending Admin Approval
          </span>
        );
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
          <h1 className="text-lg font-black text-gray-900 tracking-tight">My Product Requests &amp; Catalog</h1>
          <p className="text-xs text-gray-500">
            Submit marble slabs with your quoted wholesale price. Admin reviews and publishes products live.
          </p>
        </div>

        <button
          onClick={openNew}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-gradient-to-r from-brand-600 to-pink-600 hover:from-brand-700 hover:to-pink-700 text-white font-bold rounded-xl text-xs shadow-md shadow-brand-500/25 transition cursor-pointer active:scale-95 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Submit New Product</span>
        </button>
      </div>

      {/* Search Input */}
      <div className="relative w-full max-w-full">
        <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search your submitted products, materials, stone..."
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-800 placeholder:text-gray-400 outline-none focus:border-brand-500 shadow-2xs"
        />
      </div>

      {/* Filter Status Tabs (PHASE 6: MY PRODUCT REQUESTS) */}
      <div className="w-full max-w-full overflow-x-auto pb-1.5 scrollbar-none flex items-center gap-2">
        {(['All', 'Published', 'Pending', 'Changes Requested', 'Rejected'] as TabType[]).map((tab) => {
          const isActive = activeTab === tab;
          const count = counts[tab];
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer shrink-0 flex items-center gap-1.5 ${
                isActive
                  ? 'bg-brand-500 text-white shadow-xs'
                  : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              <span>{tab}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                  isActive ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-700'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Products List */}
      <div className="space-y-3 w-full max-w-full">
        {loading ? (
          <div className="py-12 text-center text-xs text-gray-400">Loading your submissions...</div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center bg-white rounded-2xl border border-gray-100 p-8 space-y-2">
            <Package className="w-10 h-10 text-gray-300 mx-auto" />
            <h3 className="text-sm font-bold text-gray-700">No products found</h3>
            <p className="text-xs text-gray-400">Click &ldquo;Submit New Product&rdquo; above to list your marble slabs for admin review.</p>
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              className="w-full max-w-full p-3.5 sm:p-4 bg-white rounded-2xl border border-gray-100 shadow-2xs hover:shadow-md transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 overflow-hidden"
            >
              {/* Product Thumbnail & Details */}
              <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
                <div className="w-16 h-16 rounded-xl bg-slate-50 border border-gray-200 overflow-hidden shrink-0 flex items-center justify-center p-1 shadow-2xs">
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
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-xs sm:text-sm text-gray-900 truncate">
                      {item.name}
                    </h3>
                    {getStatusBadge(item)}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs mt-1">
                    <div>
                      <span className="text-[10px] text-gray-400 uppercase font-semibold">Your Quoted Price: </span>
                      <strong className="text-gray-900 font-black">₹{item.vendorPrice}{item.unit}</strong>
                    </div>

                    {item.published && item.adminFinalPrice && (
                      <div className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-md">
                        <span className="text-[10px] uppercase font-semibold">Live Selling Price: </span>
                        <span>₹{item.adminFinalPrice}{item.unit}</span>
                      </div>
                    )}

                    <div className="text-gray-500 text-[11px]">
                      Stock: <strong className="text-gray-800">{item.stock} Sq.ft</strong>
                    </div>
                  </div>

                  {/* Admin Feedback banner if Changes Requested or Rejected */}
                  {item.adminFeedback && (
                    <div className="mt-2 p-2 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-900 flex items-start gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <strong>Admin Feedback: </strong>
                        <span>{item.adminFeedback}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Actions */}
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                {item.approvalStatus === 'Changes Requested' && (
                  <button
                    onClick={() => openEdit(item)}
                    className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-xs transition cursor-pointer active:scale-95"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Edit &amp; Resubmit</span>
                  </button>
                )}

                {item.approvalStatus !== 'Changes Requested' && (
                  <button
                    onClick={() => openEdit(item)}
                    className="px-3 py-1.5 bg-pink-50 hover:bg-pink-100 text-brand-600 rounded-xl text-xs font-bold flex items-center gap-1 border border-pink-200 transition cursor-pointer active:scale-95"
                  >
                    <Edit2 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                )}

                {/* Only allow deleting if not published or if changes requested/rejected */}
                {!item.published && (
                  <button
                    onClick={() => handleDeleteProduct(item.id)}
                    className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-bold flex items-center transition cursor-pointer active:scale-95"
                    title="Withdraw Submission"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveProduct}
            className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 animate-in fade-in duration-200 my-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-sm font-black text-gray-900">
                  {editingProduct
                    ? editingProduct.approvalStatus === 'Changes Requested'
                      ? 'Revise & Resubmit Product'
                      : 'Edit Product Submission'
                    : 'Submit New Product for Admin Review'}
                </h3>
                <p className="text-[11px] text-gray-500">
                  Enter your quoted price. Admin reviews and publishes to live marketplace.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* If Changes Requested, display feedback at top of modal */}
            {editingProduct?.adminFeedback && (
              <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 text-xs text-amber-900 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>Admin Feedback to Address:</span>
                </div>
                <p className="text-[11.5px] leading-relaxed">{editingProduct.adminFeedback}</p>
              </div>
            )}

            <div className="space-y-3 text-xs max-h-[70vh] overflow-y-auto pr-1">
              {/* Product Picture Upload & Preview */}
              <div>
                <label className="block text-gray-700 font-bold mb-1 flex items-center justify-between">
                  <span>Product Image *</span>
                  <span className="text-[10px] text-brand-600 font-semibold">Choose preset or upload</span>
                </label>

                <div className="flex items-center gap-3 p-2.5 bg-slate-50 border border-gray-200 rounded-2xl">
                  <div className="w-14 h-14 rounded-xl bg-white border border-gray-200 overflow-hidden shrink-0 flex items-center justify-center p-1 shadow-2xs">
                    <img
                      src={formImage}
                      alt="Preview"
                      className="w-full h-full object-contain rounded-lg"
                      onError={(e) => {
                        e.currentTarget.src = '/assets/cat_marbles_grand.png';
                      }}
                    />
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <label className="px-3 py-1 bg-white hover:bg-gray-50 border border-gray-300 rounded-lg text-xs font-bold text-gray-700 cursor-pointer shadow-2xs flex items-center gap-1.5 active:scale-95 transition">
                        <Upload className="w-3 h-3 text-brand-500" />
                        <span>Upload Photo</span>
                        <input type="file" accept="image/*" onChange={handleImageFileChange} className="hidden" />
                      </label>
                      <span className="text-[10px] text-gray-400">JPG, PNG</span>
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
                <div className="mt-1.5 flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  <span className="text-[9.5px] font-bold text-gray-400 shrink-0">Presets:</span>
                  {presetImages.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setFormImage(p.src)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 transition ${
                        formImage === p.src ? 'bg-brand-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Product Title */}
              <div>
                <label className="block text-gray-700 font-bold mb-1">Product Title / Stone Name *</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Italian Statuario White Marble Slab"
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
                />
              </div>

              {/* Category & Available Stock */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 font-bold mb-1">Category</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
                  >
                    {categories.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-gray-700 font-bold mb-1">Available Stock (Sq.ft) *</label>
                  <input
                    type="number"
                    required
                    value={formStock}
                    onChange={(e) => setFormStock(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              {/* CRITICAL: VENDOR QUOTED WHOLESALE PRICE */}
              <div className="p-3 bg-brand-50/50 rounded-2xl border border-brand-200 space-y-1.5">
                <label className="block font-black text-brand-900 text-xs">
                  Your Quoted Wholesale Price (₹ / Sq.ft) *
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-base font-black text-brand-600">₹</span>
                  <input
                    type="number"
                    required
                    step="1"
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    placeholder="e.g. 350"
                    disabled={Boolean(editingProduct?.published)}
                    className="w-full px-3 py-2 bg-white border border-brand-300 rounded-xl font-black text-sm text-gray-900 outline-none focus:border-brand-600 disabled:bg-gray-100 disabled:text-gray-500"
                  />
                </div>
                {editingProduct?.published ? (
                  <p className="text-[10.5px] text-gray-500">
                    This product is published live. To request a price modification, submit a change request through Admin.
                  </p>
                ) : (
                  <p className="text-[10.5px] text-brand-700 font-medium">
                    This is your base quote to Radhesh &amp; Rudresh. The final public marketplace selling price is reviewed and confirmed by Super Admin before going live.
                  </p>
                )}
              </div>

              {/* Specifications: Type, Finish, Thickness */}
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-gray-700 font-bold text-[11px] mb-1">Type</label>
                  <input
                    type="text"
                    value={formType}
                    onChange={(e) => setFormType(e.target.value)}
                    placeholder="Natural Stone"
                    className="w-full px-2.5 py-1.5 border border-gray-200 rounded-xl font-medium text-xs text-gray-800 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-bold text-[11px] mb-1">Finish</label>
                  <input
                    type="text"
                    value={formFinish}
                    onChange={(e) => setFormFinish(e.target.value)}
                    placeholder="Mirror Polish"
                    className="w-full px-2.5 py-1.5 border border-gray-200 rounded-xl font-medium text-xs text-gray-800 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-bold text-[11px] mb-1">Thickness</label>
                  <input
                    type="text"
                    value={formThickness}
                    onChange={(e) => setFormThickness(e.target.value)}
                    placeholder="18mm - 20mm"
                    className="w-full px-2.5 py-1.5 border border-gray-200 rounded-xl font-medium text-xs text-gray-800 outline-none"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-gray-700 font-bold mb-1">Description / Slab Notes</label>
                <textarea
                  rows={2}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Quarry batch details, color variations, minimum order notes..."
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl font-medium text-xs text-gray-800 outline-none focus:border-brand-500"
                />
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
                className="px-5 py-2 bg-gradient-to-r from-brand-600 to-pink-600 hover:from-brand-700 hover:to-pink-700 text-white font-bold rounded-xl text-xs shadow-md shadow-brand-500/20 cursor-pointer active:scale-95"
              >
                {editingProduct?.approvalStatus === 'Changes Requested'
                  ? 'Resubmit for Approval'
                  : 'Submit for Admin Approval'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
