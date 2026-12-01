'use client';

import React, { useState, useEffect } from 'react';
import {
  Layers,
  Search,
  Filter,
  AlertTriangle,
  ChevronRight,
  RefreshCw,
  Plus,
  Minus,
  CheckCircle2,
  X,
  PackageCheck,
  Package,
} from 'lucide-react';
import { Product } from '@/types';

interface InventoryItem {
  id: string;
  name: string;
  stock: number;
  minStock: number;
  image: string;
  unit: string;
}

export default function VendorInventoryPage() {
  const [vendorSession, setVendorSession] = useState<{ id: string; businessName?: string }>({
    id: 'vend-1',
    businessName: 'Rudresh Stores',
  });
  const [activeTab, setActiveTab] = useState<'All' | 'Low Stock' | 'Out of Stock'>('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [editStockVal, setEditStockVal] = useState('');
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const [items, setItems] = useState<InventoryItem[]>([]);

  const loadInventory = async (vendorId: string) => {
    try {
      setLoading(true);
      const res = await fetch(`/api/cms/products?vendorId=${vendorId}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success && Array.isArray(data.products) && data.products.length > 0) {
        const mapped: InventoryItem[] = data.products.map((p: Product) => ({
          id: p.id,
          name: p.name,
          stock: p.availableStockSqFt || 0,
          minStock: 50,
          image: p.image || '/assets/prod_cement.svg',
          unit: p.thickness ? 'Sq.ft' : 'Units',
        }));
        setItems(mapped);
      } else {
        setItems([
          { id: 'inv-1', name: 'Cement (50 Kg)', stock: 320, minStock: 50, image: '/assets/prod_cement.svg', unit: 'Bags' },
          { id: 'inv-2', name: 'TMT Steel Bar (12 mm)', stock: 28, minStock: 100, image: '/assets/prod_steel.svg', unit: 'Tons' },
          { id: 'inv-3', name: 'Red Bricks', stock: 450, minStock: 200, image: '/assets/prod_bricks.svg', unit: '1,000 pcs' },
          { id: 'inv-4', name: 'Construction Sand', stock: 18, minStock: 100, image: '/assets/prod_sand.svg', unit: 'Tons' },
          { id: 'inv-5', name: 'Italian White Statuario Marble', stock: 2400, minStock: 200, image: '/assets/prod_italian_white_grand.png', unit: 'Sq.ft' },
        ]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let current = { id: 'vend-1', businessName: 'Rudresh Stores' };
    try {
      const stored = localStorage.getItem('rr_vendor_session');
      if (stored) current = JSON.parse(stored);
    } catch {}
    setVendorSession(current);
    loadInventory(current.id);
  }, []);

  const lowStockCount = items.filter((i) => i.stock > 0 && i.stock <= i.minStock).length;
  const outOfStockCount = items.filter((i) => i.stock <= 0).length;

  const tabs = [
    { label: `All (${items.length})`, value: 'All' as const },
    { label: `Low Stock (${lowStockCount})`, value: 'Low Stock' as const },
    { label: `Out of Stock (${outOfStockCount})`, value: 'Out of Stock' as const },
  ];

  const filtered = items.filter((item) => {
    const isOut = item.stock <= 0;
    const isLow = item.stock > 0 && item.stock <= item.minStock;

    if (activeTab === 'Low Stock' && !isLow) return false;
    if (activeTab === 'Out of Stock' && !isOut) return false;

    return item.name.toLowerCase().includes(search.toLowerCase());
  });

  const openUpdate = (item: InventoryItem) => {
    setSelectedItem(item);
    setEditStockVal(item.stock.toString());
  };

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    const newQty = parseInt(editStockVal, 10) || 0;

    try {
      const res = await fetch('/api/cms/products', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedItem.id,
          availableStockSqFt: newQty,
          stockStatus: newQty <= 0 ? 'Out of Stock' : 'In Stock',
          vendorId: vendorSession.id,
          stockOnly: true,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setItems((prev) =>
          prev.map((i) => (i.id === selectedItem.id ? { ...i, stock: newQty } : i))
        );
        setSuccessToast(`Stock updated for ${selectedItem.name} to ${newQty} ${selectedItem.unit}.`);
        setSelectedItem(null);
        setTimeout(() => setSuccessToast(null), 3500);
      } else {
        alert(data.message || 'Failed to update stock');
      }
    } catch (err: any) {
      alert(err.message || 'Error updating stock');
    }
  };

  return (
    <div className="w-full max-w-full overflow-x-hidden p-3 sm:p-6 lg:p-8 space-y-4 max-w-5xl mx-auto font-sans">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
        <div>
          <h1 className="text-lg font-black text-gray-900 tracking-tight">Warehouse &amp; Inventory</h1>
          <p className="text-xs text-gray-500">Live quantity tracking with automated low-stock warnings</p>
        </div>
      </div>

      {successToast && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{successToast}</span>
        </div>
      )}

      {/* Low-Stock Alert Banner */}
      {lowStockCount > 0 && (
        <div className="p-4 bg-amber-50/80 border border-amber-200/90 rounded-2xl flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-amber-950">Low-Stock Alert</div>
              <div className="text-[11px] text-amber-800 font-medium mt-0.5">
                {lowStockCount} product{lowStockCount > 1 ? 's are' : ' is'} below the recommended threshold.
              </div>
            </div>
          </div>

          <button
            onClick={() => setActiveTab('Low Stock')}
            className="text-amber-800 hover:text-amber-950 p-1 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="w-full max-w-full overflow-x-auto pb-1.5 scrollbar-none flex items-center gap-2">
        {tabs.map((t) => {
          const isActive = activeTab === t.value;
          return (
            <button
              key={t.value}
              onClick={() => setActiveTab(t.value)}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                isActive
                  ? 'bg-brand-500 text-white shadow-xs'
                  : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Inventory Items List */}
      <div className="space-y-3">
        {loading ? (
          <div className="py-12 text-center text-xs text-gray-400">Loading inventory from database...</div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center bg-white rounded-2xl border border-gray-100 p-8">
            <Package className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-gray-700">No items match the selected filter</h3>
          </div>
        ) : (
          filtered.map((item) => {
            const isOut = item.stock <= 0;
            const isLow = item.stock > 0 && item.stock <= item.minStock;

            return (
              <div
                key={item.id}
                className="w-full max-w-full p-3 sm:p-4 bg-white rounded-2xl border border-gray-100 shadow-2xs hover:shadow-md transition flex items-center justify-between gap-3 overflow-hidden"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-12 h-12 rounded-xl bg-slate-50 border border-gray-200 overflow-hidden shrink-0 flex items-center justify-center p-1 shadow-2xs">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-contain rounded-lg"
                      onError={(e) => {
                        e.currentTarget.src = '/assets/cat_marbles_grand.png';
                      }}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-xs sm:text-sm text-gray-900 truncate">
                      {item.name}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs font-black text-gray-900">
                        {item.stock} <span className="text-[10px] text-gray-500 font-semibold">{item.unit}</span>
                      </span>
                      {isOut ? (
                        <span className="px-2 py-0.5 bg-red-50 text-red-600 rounded-md font-bold text-[9.5px] border border-red-200">
                          Out of Stock
                        </span>
                      ) : isLow ? (
                        <span className="px-2 py-0.5 bg-amber-50 text-amber-700 rounded-md font-bold text-[9.5px] border border-amber-200">
                          Low Stock (Min: {item.minStock})
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-md font-bold text-[9.5px]">
                          Healthy Stock
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => openUpdate(item)}
                  className="px-3 py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-600 rounded-xl text-xs font-bold transition cursor-pointer active:scale-95 shrink-0"
                >
                  Update Qty
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Update Stock Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleUpdateSubmit}
            className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-gray-100 space-y-4 animate-in fade-in"
          >
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h3 className="text-sm font-black text-gray-900">Adjust Warehouse Stock</h3>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-gray-800">{selectedItem.name}</div>
              <label className="block text-[11px] font-bold text-gray-500">
                New Quantity ({selectedItem.unit})
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditStockVal((prev) => Math.max(0, (parseInt(prev) || 0) - 10).toString())}
                  className="p-2.5 bg-gray-100 hover:bg-gray-200 rounded-xl font-bold text-gray-700 active:scale-95"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  required
                  value={editStockVal}
                  onChange={(e) => setEditStockVal(e.target.value)}
                  className="w-full text-center py-2 border border-gray-200 rounded-xl font-black text-sm text-gray-900 outline-none focus:border-brand-500"
                />
                <button
                  type="button"
                  onClick={() => setEditStockVal((prev) => ((parseInt(prev) || 0) + 10).toString())}
                  className="p-2.5 bg-gray-100 hover:bg-gray-200 rounded-xl font-bold text-gray-700 active:scale-95"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="px-4 py-2 bg-gray-100 font-bold rounded-xl text-xs text-gray-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-xl text-xs shadow-md shadow-brand-500/20 cursor-pointer"
              >
                Save Stock
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
