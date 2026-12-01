'use client';

import React, { useState, useEffect } from 'react';
import {
  PackageCheck,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  HelpCircle,
  Check,
  X,
  Send,
  Eye,
  RefreshCw,
  TrendingUp,
  Store,
  DollarSign,
  Calendar,
  Layers,
  History,
  ShieldCheck,
  ChevronDown,
} from 'lucide-react';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { Product, ProductApprovalStatus, ProductPriceHistory } from '@/types';

type FilterTab = 'All' | 'Pending' | 'Under Review' | 'Approved' | 'Published' | 'Rejected' | 'Changes Requested';

export default function VendorRequestsAdminPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<FilterTab>('All');
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [adminPriceInput, setAdminPriceInput] = useState<string>('');
  const [feedbackInput, setFeedbackInput] = useState<string>('');
  const [feedbackModalAction, setFeedbackModalAction] = useState<'reject' | 'request_changes' | null>(null);
  const [priceHistory, setPriceHistory] = useState<ProductPriceHistory[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const loadRequests = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/cms/products', { cache: 'no-store' });
      const data = await res.json();
      if (data.success && Array.isArray(data.products)) {
        // Only vendor submitted products or all products with vendor attribution
        const vendorItems = data.products.filter((p: Product) => Boolean(p.vendorId));
        setProducts(vendorItems.length > 0 ? vendorItems : data.products);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const openProductDetail = async (p: Product) => {
    setSelectedProduct(p);
    const finalPrice = p.adminFinalPrice || p.pricePerSqFt || p.vendorPrice || 350;
    setAdminPriceInput(finalPrice.toString());
    setFeedbackInput(p.adminFeedback || '');

    // Fetch price history
    try {
      setLoadingHistory(true);
      const res = await fetch(`/api/cms/products?history=true&id=${p.id}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.history)) {
        setPriceHistory(data.history);
      } else {
        setPriceHistory([]);
      }
    } catch {
      setPriceHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Perform action: Approve, Approve & Publish, Reject, Request Changes
  const handleAction = async (
    p: Product,
    action: 'approve' | 'publish' | 'reject' | 'request_changes' | 'update_price',
    feedback?: string
  ) => {
    const cleanVal = String(adminPriceInput).replace(/,/g, '').trim();
    const finalPrice = Math.round(Number(cleanVal) * 100) / 100;
    if (
      (action === 'approve' || action === 'publish' || action === 'update_price') &&
      (!Number.isFinite(finalPrice) || finalPrice <= 0)
    ) {
      alert('Final Customer Selling Price must be a valid number greater than zero');
      return;
    }

    if (submitting) return;
    setSubmitting(true);

    try {
      const res = await fetch('/api/cms/products', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: p.id,
          action,
          adminFinalPrice: finalPrice,
          adminFeedback: feedback !== undefined ? feedback : feedbackInput,
          changeReason: `Admin ${action.replace('_', ' ')} with Final Price ₹${finalPrice}`,
          productFallback: p,
        }),
      });

      if (res.status === 401) {
        alert('Admin session expired. Please sign in again.');
        window.location.href = '/admin/login';
        return;
      }

      const data = await res.json();
      if (data.success) {
        showToast(
          action === 'publish'
            ? `✓ Product "${p.name}" Published to live Customer App at ₹${finalPrice}/sq.ft`
            : action === 'update_price'
            ? `✓ Final Customer Price updated to ₹${finalPrice}/sq.ft`
            : action === 'approve'
            ? `✓ Product "${p.name}" Approved at ₹${finalPrice}/sq.ft (Held unlisted until published)`
            : action === 'request_changes'
            ? `✓ Changes requested sent to vendor: "${p.vendorName}"`
            : `✓ Product submission rejected.`
        );
        setSelectedProduct(null);
        setFeedbackModalAction(null);
        loadRequests();
      } else {
        alert(data.message || 'Operation failed');
      }
    } catch (err: any) {
      alert(err.message || 'Error communicating with database');
    } finally {
      setSubmitting(false);
    }
  };

  const counts = {
    All: products.length,
    Pending: products.filter((p) => p.approvalStatus === 'Pending').length,
    'Under Review': products.filter((p) => p.approvalStatus === 'Under Review').length,
    Approved: products.filter((p) => p.approvalStatus === 'Approved').length,
    Published: products.filter((p) => p.published === true || p.approvalStatus === 'Published').length,
    Rejected: products.filter((p) => p.approvalStatus === 'Rejected').length,
    'Changes Requested': products.filter((p) => p.approvalStatus === 'Changes Requested').length,
  };

  const filtered = products.filter((p) => {
    let matchesTab = true;
    if (activeTab === 'Pending') matchesTab = p.approvalStatus === 'Pending';
    else if (activeTab === 'Under Review') matchesTab = p.approvalStatus === 'Under Review';
    else if (activeTab === 'Approved') matchesTab = p.approvalStatus === 'Approved' && !p.published;
    else if (activeTab === 'Published') matchesTab = p.published === true || p.approvalStatus === 'Published';
    else if (activeTab === 'Rejected') matchesTab = p.approvalStatus === 'Rejected';
    else if (activeTab === 'Changes Requested') matchesTab = p.approvalStatus === 'Changes Requested';

    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase()) ||
      (p.vendorName && p.vendorName.toLowerCase().includes(search.toLowerCase())) ||
      p.id.toLowerCase().includes(search.toLowerCase());

    return matchesTab && matchesSearch;
  });

  const getStatusBadge = (status?: ProductApprovalStatus, published?: boolean) => {
    if (published || status === 'Published') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Published Live
        </span>
      );
    }
    switch (status) {
      case 'Approved':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-black bg-blue-50 text-blue-700 border border-blue-200">
            <Check className="w-3 h-3 text-blue-600" /> Approved (Hidden)
          </span>
        );
      case 'Under Review':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-black bg-purple-50 text-purple-700 border border-purple-200">
            <Clock className="w-3 h-3 text-purple-600" /> Under Review
          </span>
        );
      case 'Changes Requested':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-black bg-amber-50 text-amber-700 border border-amber-200">
            <AlertCircle className="w-3 h-3 text-amber-600" /> Changes Requested
          </span>
        );
      case 'Rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-black bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3 h-3 text-rose-600" /> Rejected
          </span>
        );
      case 'Pending':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-black bg-amber-50 text-amber-700 border border-amber-200 animate-pulse">
            <Clock className="w-3 h-3 text-amber-600" /> Pending Review
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 max-w-[1700px] mx-auto pb-12 font-sans">
      <AdminHeader
        title="Vendor Product Requests"
        subtitle="Review vendor wholesale quotes, set final customer selling prices, and publish live to Radhesh & Rudresh marketplace."
        breadcrumbs={[{ label: 'Approvals', href: '/admin/approvals' }, { label: 'Vendor Requests' }]}
      />

      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-600 text-white text-xs font-bold px-4 py-3 rounded-xl shadow-xl flex items-center gap-2 animate-in fade-in duration-200">
          <Check className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white p-3.5 rounded-2xl border border-gray-200/80 shadow-2xs">
          <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">All Submissions</span>
          <div className="text-xl font-black text-gray-900 mt-1">{counts.All}</div>
        </div>
        <div className="bg-amber-50/50 p-3.5 rounded-2xl border border-amber-200 shadow-2xs">
          <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">Pending Review</span>
          <div className="text-xl font-black text-amber-900 mt-1">{counts.Pending}</div>
        </div>
        <div className="bg-purple-50/50 p-3.5 rounded-2xl border border-purple-200 shadow-2xs">
          <span className="text-[11px] font-bold text-purple-800 uppercase tracking-wider">Under Review</span>
          <div className="text-xl font-black text-purple-900 mt-1">{counts['Under Review']}</div>
        </div>
        <div className="bg-blue-50/50 p-3.5 rounded-2xl border border-blue-200 shadow-2xs">
          <span className="text-[11px] font-bold text-blue-800 uppercase tracking-wider">Approved</span>
          <div className="text-xl font-black text-blue-900 mt-1">{counts.Approved}</div>
        </div>
        <div className="bg-emerald-50/50 p-3.5 rounded-2xl border border-emerald-200 shadow-2xs">
          <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">Live Published</span>
          <div className="text-xl font-black text-emerald-900 mt-1">{counts.Published}</div>
        </div>
        <div className="bg-rose-50/50 p-3.5 rounded-2xl border border-rose-200 shadow-2xs">
          <span className="text-[11px] font-bold text-rose-800 uppercase tracking-wider">Changes / Rejected</span>
          <div className="text-xl font-black text-rose-900 mt-1">{counts['Changes Requested'] + counts.Rejected}</div>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-gray-200/80 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {(['All', 'Pending', 'Under Review', 'Approved', 'Published', 'Rejected', 'Changes Requested'] as FilterTab[]).map(
              (tab) => {
                const isActive = activeTab === tab;
                const count = counts[tab];
                return (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-brand-500 text-white shadow-xs'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    <span>{tab}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                        isActive ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              }
            )}
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-72 shrink-0">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by ID, product, vendor..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-xl font-medium text-gray-800 focus:bg-white focus:outline-none focus:border-brand-500"
            />
          </div>
        </div>
      </div>

      {/* Product Requests Table / Cards */}
      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-xs text-gray-400">Loading vendor requests from database...</div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center p-6 space-y-2">
            <PackageCheck className="w-10 h-10 text-gray-300 mx-auto" />
            <div className="text-sm font-bold text-gray-800">No vendor requests found</div>
            <div className="text-xs text-gray-400">No submissions match the selected status filter.</div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-gray-200 text-[11px] font-bold uppercase tracking-wider text-gray-600">
                  <th className="p-3.5">Product &amp; ID</th>
                  <th className="p-3.5">Vendor</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Vendor Quoted Price</th>
                  <th className="p-3.5">Admin Final Price</th>
                  <th className="p-3.5">Margin / Difference</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((p) => {
                  const vPrice = p.vendorPrice || p.pricePerSqFt;
                  const aPrice = p.adminFinalPrice || p.pricePerSqFt;
                  const diff = aPrice - vPrice;
                  const diffPercent = vPrice > 0 ? ((diff / vPrice) * 100).toFixed(1) : '0';

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 transition">
                      {/* Product Thumbnail & Name */}
                      <td className="p-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.image}
                            alt={p.name}
                            className="w-12 h-12 rounded-xl object-cover border border-gray-200 bg-gray-100 shrink-0"
                            onError={(e) => {
                              e.currentTarget.src = '/assets/cat_marbles_grand.png';
                            }}
                          />
                          <div>
                            <div className="font-bold text-gray-900 text-xs">{p.name}</div>
                            <div className="font-mono text-[10px] text-gray-400">ID: {p.id}</div>
                            {p.submittedAt && (
                              <div className="text-[10px] text-gray-400 flex items-center gap-1 mt-0.5">
                                <Calendar className="w-2.5 h-2.5" />
                                <span>{new Date(p.submittedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Vendor Name */}
                      <td className="p-3.5">
                        <div className="font-bold text-gray-800">{p.vendorName || 'Quarry Partner'}</div>
                        <div className="text-[10.5px] text-gray-400">{p.vendorLocation || 'Hyderabad'}</div>
                      </td>

                      {/* Category */}
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded-md font-semibold bg-gray-100 text-gray-700 text-[10.5px]">
                          {p.category}
                        </span>
                      </td>

                      {/* Vendor Price */}
                      <td className="p-3.5">
                        <div className="font-black text-gray-900 text-sm">₹{vPrice}</div>
                        <div className="text-[9.5px] text-gray-400 uppercase font-bold">Quoted Wholesale</div>
                      </td>

                      {/* Admin Final Price */}
                      <td className="p-3.5">
                        <div className="font-black text-brand-600 text-sm">₹{aPrice}</div>
                        <div className="text-[9.5px] text-gray-400 uppercase font-bold">Public Selling</div>
                      </td>

                      {/* Price Difference / Margin */}
                      <td className="p-3.5">
                        {diff >= 0 ? (
                          <div className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                            <span>+₹{diff}</span>
                            <span className="text-[9px]">({diffPercent}%)</span>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
                            <span>-₹{Math.abs(diff)}</span>
                            <span className="text-[9px]">({diffPercent}%)</span>
                          </div>
                        )}
                      </td>

                      {/* Status */}
                      <td className="p-3.5">{getStatusBadge(p.approvalStatus, p.published)}</td>

                      {/* Actions */}
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openProductDetail(p)}
                            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-gray-800 rounded-xl font-bold transition flex items-center gap-1 cursor-pointer"
                            title="Review details, prices and approval options"
                          >
                            <Eye className="w-3.5 h-3.5 text-brand-500" />
                            <span>Review &amp; Price</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* DETAIL, PRICE MODIFICATION & APPROVAL MODAL */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-5 sm:p-7 shadow-2xl border border-gray-100 space-y-5 animate-in fade-in duration-200 my-auto">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <img
                  src={selectedProduct.image}
                  alt={selectedProduct.name}
                  className="w-14 h-14 rounded-2xl object-cover border border-gray-200 bg-gray-100 shrink-0"
                />
                <div>
                  <h3 className="text-base font-black text-gray-900">{selectedProduct.name}</h3>
                  <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                    <span>Vendor: <strong className="text-gray-800">{selectedProduct.vendorName}</strong></span>
                    <span>&bull;</span>
                    <span>Category: <strong className="text-gray-800">{selectedProduct.category}</strong></span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setSelectedProduct(null)}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-xl hover:bg-gray-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Current Status Badge */}
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-gray-200/80">
              <div className="flex items-center gap-2 text-xs font-bold text-gray-700">
                <span>Current Status:</span>
                {getStatusBadge(selectedProduct.approvalStatus, selectedProduct.published)}
              </div>
              <div className="text-[11px] text-gray-500">
                Stock: <strong>{selectedProduct.availableStockSqFt} Sq.ft</strong>
              </div>
            </div>

            {/* PHASE 3 & PHASE 4: PRICE MANAGEMENT CONTROLS */}
            <div className="bg-brand-50/40 p-4 rounded-2xl border border-brand-100 space-y-3">
              <div className="text-xs font-black text-gray-900 uppercase tracking-wider flex items-center gap-1.5">
                <DollarSign className="w-4 h-4 text-brand-600" />
                <span>Price Approval &amp; Customer Selling Rate Engine</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Vendor Original Price (NEVER OVERWRITTEN) */}
                <div className="p-3.5 bg-white rounded-xl border border-gray-200">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                    Vendor Quoted Price (Wholesale)
                  </span>
                  <div className="text-xl font-black text-gray-900 mt-1">
                    ₹{selectedProduct.vendorPrice || selectedProduct.pricePerSqFt}
                    <span className="text-xs font-normal text-gray-400"> / Sq.ft</span>
                  </div>
                  <span className="text-[10px] text-gray-500 mt-0.5 block">
                    Original quote submitted by vendor. Locked and preserved for audit.
                  </span>
                </div>

                {/* Admin Customer Final Selling Price (EDITABLE) */}
                <div className="p-3.5 bg-white rounded-xl border-2 border-brand-500 shadow-sm">
                  <label className="text-[10px] font-black text-brand-600 uppercase tracking-wider block">
                    Final Customer Selling Price *
                  </label>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="text-xl font-black text-brand-600">₹</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={adminPriceInput}
                      onChange={(e) => setAdminPriceInput(e.target.value)}
                      placeholder="e.g. 400"
                      className="w-full text-xl font-black text-gray-900 outline-none border-b border-brand-300 focus:border-brand-600 py-0.5"
                    />
                    <span className="text-xs font-medium text-gray-400 shrink-0">/ Sq.ft</span>
                  </div>
                  <span className="text-[10px] text-emerald-700 font-bold mt-1 block">
                    This exact price will be visible to public users when published.
                  </span>
                </div>
              </div>

              {/* Live Margin Calculation */}
              {(() => {
                const vP = selectedProduct.vendorPrice || selectedProduct.pricePerSqFt;
                const aP = parseFloat(adminPriceInput) || 0;
                const diff = aP - vP;
                const percent = vP > 0 ? ((diff / vP) * 100).toFixed(1) : '0';
                return (
                  <div className="flex items-center justify-between text-xs font-bold px-2 pt-1">
                    <span className="text-gray-600">Calculated Platform Margin / Markup:</span>
                    <span className={diff >= 0 ? 'text-emerald-700' : 'text-rose-600'}>
                      {diff >= 0 ? `+₹${diff} (${percent}%)` : `-₹${Math.abs(diff)} (${percent}%)`}
                    </span>
                  </div>
                );
              })()}
            </div>

            {/* Specifications & Description */}
            <div className="space-y-2 text-xs">
              <div className="font-bold text-gray-700 uppercase tracking-wider text-[10px]">Specifications</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-slate-700">
                <div className="p-2 bg-slate-50 rounded-lg">
                  <span className="text-[10px] text-gray-400 block">Finish</span>
                  <strong className="text-gray-800">{selectedProduct.finish || 'Polished'}</strong>
                </div>
                <div className="p-2 bg-slate-50 rounded-lg">
                  <span className="text-[10px] text-gray-400 block">Thickness</span>
                  <strong className="text-gray-800">{selectedProduct.thickness || '18-20mm'}</strong>
                </div>
                <div className="p-2 bg-slate-50 rounded-lg">
                  <span className="text-[10px] text-gray-400 block">Type</span>
                  <strong className="text-gray-800">{selectedProduct.type || 'Natural Stone'}</strong>
                </div>
                <div className="p-2 bg-slate-50 rounded-lg">
                  <span className="text-[10px] text-gray-400 block">Usage</span>
                  <strong className="text-gray-800 truncate block">{selectedProduct.usage || 'Flooring, Walls'}</strong>
                </div>
              </div>

              {selectedProduct.description && (
                <div className="pt-1">
                  <span className="text-[10px] text-gray-400 uppercase tracking-wider block font-bold">Description</span>
                  <p className="text-gray-600 mt-0.5 leading-relaxed bg-slate-50 p-2.5 rounded-xl">{selectedProduct.description}</p>
                </div>
              )}
            </div>

            {/* Audit Price History */}
            {priceHistory.length > 0 && (
              <div className="space-y-1.5 text-xs">
                <div className="font-bold text-gray-700 uppercase tracking-wider text-[10px] flex items-center gap-1">
                  <History className="w-3.5 h-3.5 text-slate-500" />
                  <span>Price Modification Audit Log</span>
                </div>
                <div className="max-h-28 overflow-y-auto divide-y divide-gray-100 bg-slate-50 rounded-xl p-2.5 border border-gray-100">
                  {priceHistory.map((h) => (
                    <div key={h.id} className="py-1 flex items-center justify-between text-[10.5px]">
                      <div>
                        <span className="font-bold text-gray-800">{h.changedBy} ({h.changedByName || 'Admin'}): </span>
                        <span className="text-gray-600">{h.changeReason}</span>
                      </div>
                      <div className="font-bold text-brand-600 shrink-0 ml-2">
                        {h.newAdminFinalPrice ? `Final: ₹${h.newAdminFinalPrice}` : `Vendor: ₹${h.newVendorPrice}`}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Admin Feedback Box (Visible if changes requested or rejected) */}
            {selectedProduct.adminFeedback && (
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs">
                <div className="font-bold text-amber-900 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  <span>Existing Feedback Sent to Vendor:</span>
                </div>
                <p className="text-amber-800 mt-1">{selectedProduct.adminFeedback}</p>
              </div>
            )}

            {/* Action Buttons: Save/Approve, Approve & Publish, Request Changes, Reject */}
            <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFeedbackModalAction('request_changes')}
                  className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 font-bold rounded-xl text-xs transition cursor-pointer"
                >
                  Request Changes
                </button>
                <button
                  type="button"
                  onClick={() => setFeedbackModalAction('reject')}
                  className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold rounded-xl text-xs transition cursor-pointer"
                >
                  Reject
                </button>
              </div>

              <div className="flex items-center gap-2">
                {/* 1. SAVE PRICE (Preserves published state if live, or approves unlisted) */}
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleAction(selectedProduct, selectedProduct.published ? 'update_price' : 'approve')}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white font-bold rounded-xl text-xs transition cursor-pointer shadow-xs"
                >
                  {submitting ? 'Saving...' : selectedProduct.published ? 'Save Price' : 'Save Price / Approve'}
                </button>

                {/* 2. APPROVE & PUBLISH (Immediately live on User Panel) */}
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleAction(selectedProduct, 'publish')}
                  className="px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 text-white font-black rounded-xl text-xs shadow-md shadow-emerald-500/20 transition cursor-pointer flex items-center gap-1.5 active:scale-95"
                >
                  <Check className="w-4 h-4" />
                  <span>{submitting ? 'Publishing...' : 'Approve & Publish'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FEEDBACK PROMPT MODAL (for Request Changes or Reject) */}
      {feedbackModalAction && selectedProduct && (
        <div className="fixed inset-0 z-60 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-gray-100 space-y-4 animate-in fade-in">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h4 className="text-sm font-black text-gray-900">
                {feedbackModalAction === 'request_changes' ? 'Request Changes from Vendor' : 'Reject Vendor Submission'}
              </h4>
              <button onClick={() => setFeedbackModalAction(null)} className="text-gray-400 hover:text-gray-600 p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">
                {feedbackModalAction === 'request_changes'
                  ? 'Specify required changes (e.g., lower wholesale price, better image, corrected thickness):'
                  : 'Reason for rejection:'}
              </label>
              <textarea
                rows={4}
                required
                value={feedbackInput}
                onChange={(e) => setFeedbackInput(e.target.value)}
                placeholder={
                  feedbackModalAction === 'request_changes'
                    ? 'e.g. Please adjust the quoted price to ₹30 or update the surface finish description.'
                    : 'e.g. We currently have excess inventory for this specific marble category.'
                }
                className="w-full p-2.5 border border-gray-200 rounded-xl text-xs font-medium text-gray-800 outline-none focus:border-brand-500"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setFeedbackModalAction(null)}
                className="px-4 py-2 bg-gray-100 font-bold rounded-xl text-xs text-gray-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleAction(selectedProduct, feedbackModalAction, feedbackInput)}
                className={`px-4 py-2 text-white font-bold rounded-xl text-xs transition cursor-pointer ${
                  feedbackModalAction === 'request_changes' ? 'bg-amber-600 hover:bg-amber-700' : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {feedbackModalAction === 'request_changes' ? 'Send Change Request' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
