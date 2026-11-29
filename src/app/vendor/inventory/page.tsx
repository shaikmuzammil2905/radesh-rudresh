'use client';

import React, { useState } from 'react';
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
} from 'lucide-react';

interface InventoryItem {
  id: string;
  name: string;
  stock: number;
  minStock: number;
  image: string;
  unit: string;
}

export default function VendorInventoryPage() {
  const [activeTab, setActiveTab] = useState<'All' | 'Low Stock' | 'Out of Stock'>('All');
  const [search, setSearch] = useState('');
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [editStockVal, setEditStockVal] = useState('');
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const [items, setItems] = useState<InventoryItem[]>([
    {
      id: 'inv-1',
      name: 'Cement (50 Kg)',
      stock: 320,
      minStock: 50,
      image: '/assets/prod_cement.svg',
      unit: 'Bags',
    },
    {
      id: 'inv-2',
      name: 'TMT Steel Bar (12 mm)',
      stock: 28,
      minStock: 100,
      image: '/assets/prod_steel.svg',
      unit: 'Tons',
    },
    {
      id: 'inv-3',
      name: 'Red Bricks',
      stock: 450,
      minStock: 200,
      image: '/assets/prod_bricks.svg',
      unit: '1,000 pcs',
    },
    {
      id: 'inv-4',
      name: 'Construction Sand',
      stock: 18,
      minStock: 100,
      image: '/assets/prod_sand.svg',
      unit: 'Tons',
    },
    {
      id: 'inv-5',
      name: 'PVC Pipes 4-Inch',
      stock: 0,
      minStock: 40,
      image: '/assets/cat_kitchen_grand.png',
      unit: 'Bundles',
    },
    {
      id: 'inv-6',
      name: 'Weatherproof White Primer (20L)',
      stock: 4,
      minStock: 25,
      image: '/assets/cat_marbles_grand.png',
      unit: 'Buckets',
    },
  ]);

  const tabs = [
    { label: 'All (248)', value: 'All' as const },
    { label: 'Low Stock (7)', value: 'Low Stock' as const },
    { label: 'Out of Stock (2)', value: 'Out of Stock' as const },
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

  const handleUpdateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    const newQty = parseInt(editStockVal) || 0;

    setItems((prev) =>
      prev.map((i) => (i.id === selectedItem.id ? { ...i, stock: newQty } : i))
    );

    setSuccessToast(`Stock updated for ${selectedItem.name} to ${newQty} ${selectedItem.unit}.`);
    setSelectedItem(null);
    setTimeout(() => setSuccessToast(null), 3000);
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

      {/* Low-Stock Alert Banner matching image copy 25.png Screen 7 */}
      <div className="p-4 bg-amber-50/80 border border-amber-200/90 rounded-2xl flex items-center justify-between shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-amber-950">Low-Stock Alert</div>
            <div className="text-[11px] text-amber-800 font-medium mt-0.5">
              7 products are below the minimum stock level.
            </div>
          </div>
        </div>

        <button
          onClick={() => setActiveTab('Low Stock')}
          className="text-amber-800 hover:text-amber-950 p-1"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Filter Tabs matching image copy 25.png Screen 7 */}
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

      {/* Inventory Items List matching image copy 25.png Screen 7 */}
      <div className="space-y-3">
        {filtered.map((item) => {
          const isLow = item.stock > 0 && item.stock <= item.minStock;
          const isOut = item.stock <= 0;

          return (
            <div
              key={item.id}
              className="p-3.5 sm:p-4 bg-white rounded-2xl border border-gray-100 shadow-2xs hover:shadow-md transition flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-14 h-14 rounded-xl bg-slate-100 border border-gray-200 overflow-hidden shrink-0 flex items-center justify-center p-1">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover rounded-lg"
                    onError={(e) => {
                      (e.currentTarget as HTMLElement).style.display = 'none';
                    }}
                  />
                </div>

                <div className="min-w-0">
                  <h3 className="font-bold text-xs sm:text-sm text-gray-900 truncate">
                    {item.name}
                  </h3>
                  <div className="flex items-center gap-2 text-xs mt-1">
                    <span
                      className={`font-black ${
                        isOut ? 'text-rose-600' : isLow ? 'text-amber-600' : 'text-emerald-600'
                      }`}
                    >
                      Stock: {item.stock} {item.unit}
                    </span>
                    <span className="text-gray-400 text-[10px]">Min: {item.minStock}</span>
                  </div>
                </div>
              </div>

              {/* Right: Update Button matching image copy 25.png Screen 7 */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => openUpdate(item)}
                  className="px-3.5 py-1.5 bg-pink-50 hover:bg-pink-100 text-brand-600 rounded-xl text-xs font-bold border border-pink-200 flex items-center gap-1.5 transition cursor-pointer active:scale-95"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Update</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Update Stock Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleUpdateSubmit}
            className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-gray-100 space-y-4 animate-in fade-in duration-200"
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-sm font-black text-gray-900">Update Stock Quantity</h3>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="font-bold text-gray-800">{selectedItem.name}</span>
                <span className="text-gray-400 block text-[11px] mt-0.5">
                  Threshold: Minimum {selectedItem.minStock} {selectedItem.unit}
                </span>
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1">
                  New Available Stock ({selectedItem.unit})
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditStockVal((prev) => Math.max(0, (parseInt(prev) || 0) - 10).toString())}
                    className="p-2.5 bg-gray-100 hover:bg-gray-200 rounded-xl font-bold"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="number"
                    required
                    min="0"
                    value={editStockVal}
                    onChange={(e) => setEditStockVal(e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-200 rounded-xl font-bold text-center text-sm outline-none focus:border-brand-500"
                  />
                  <button
                    type="button"
                    onClick={() => setEditStockVal((prev) => ((parseInt(prev) || 0) + 10).toString())}
                    className="p-2.5 bg-gray-100 hover:bg-gray-200 rounded-xl font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="px-4 py-2 bg-gray-100 font-bold rounded-xl text-xs text-gray-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-xl text-xs shadow-md shadow-brand-500/20"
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
