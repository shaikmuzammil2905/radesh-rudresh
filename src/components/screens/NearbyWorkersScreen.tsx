'use client';

import React, { useState } from 'react';
import {
  ArrowLeft,
  MapPin,
  List,
  Map as MapIcon,
  Star,
  CheckCircle2,
  Clock,
  Zap,
  Phone,
  MessageCircle,
  Navigation,
  ChevronRight,
  ShieldCheck,
  Filter
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Header } from '../common/Header';
import { LocationModal } from '../common/LocationModal';
import { MapboxWorkerMap } from '../common/MapboxWorkerMap';
import { INITIAL_WORKERS } from '@/data/mockData';
import { getAllPlatformUsers, subscribePlatformUsers } from '@/lib/authStore';
import { Worker, WorkerCategory } from '@/types';

export const NearbyWorkersScreen: React.FC = () => {
  const {
    navigateTo,
    selectedLocation,
    selectedWorkerCategory,
    setSelectedWorkerCategory,
    setSelectedWorker,
    availableNowFilter,
    setAvailableNowFilter
  } = useApp();

  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [selectedMapWorker, setSelectedMapWorker] = useState<Worker>(INITIAL_WORKERS[0]);
  const [workers, setWorkers] = useState<Worker[]>(INITIAL_WORKERS);

  React.useEffect(() => {
    const getApprovedLocalWorkers = (): Worker[] =>
      getAllPlatformUsers()
        .filter((u) => u.role === 'worker' && u.status === 'approved')
        .map((u) => ({
          id: u.id,
          name: u.name,
          skill: u.specialty || 'Tile & Marble Artisan',
          category: 'Marble Fitter' as WorkerCategory,
          ratePerDay: u.dailyRate || (u.ratePerSqFt || 45) * 20,
          ratePerHour: 150,
          rating: 4.9,
          reviewCount: 1,
          experienceYears: u.experienceYears || 3,
          completedJobs: 0,
          distanceKm: 1.5,
          isOnline: true,
          isAvailableNow: true,
          photo: '/assets/artisan_1.png',
          serviceArea: u.city || 'Hyderabad',
          verified: true,
          phone: u.phone || u.rawIdentifier,
          about: `Verified ${u.specialty || 'Artisan'} with ${u.experienceYears || 3} years experience.`,
          portfolioImages: [],
        }));

    const syncWorkers = (serverWorkers: Worker[] = INITIAL_WORKERS) => {
      const localApproved = getApprovedLocalWorkers();
      const localIds = new Set(localApproved.map((w) => w.id));
      setWorkers([...localApproved, ...serverWorkers.filter((w) => !localIds.has(w.id))]);
    };

    syncWorkers(INITIAL_WORKERS);

    fetch('/api/cms/workers')
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.workers && data.workers.length > 0) {
          syncWorkers(data.workers);
        }
      })
      .catch(() => {});

    return subscribePlatformUsers(() => syncWorkers(INITIAL_WORKERS));
  }, []);

  const categories: (WorkerCategory | 'All')[] = [
    'All',
    'Tile Fitter',
    'Marble Fitter',
    'Marble Polisher',
    'Mason',
    'Granite Fitter',
    'Painter',
    'Plumber',
    'Electrician',
    'Carpenter',
    'Labor / Helper'
  ];

  const filteredWorkers = workers.filter((worker) => {
    const matchesCategory =
      selectedWorkerCategory === 'All' ||
      worker.category === selectedWorkerCategory;
    const matchesAvailableNow = !availableNowFilter || (worker.isOnline && worker.isAvailableNow);
    return matchesCategory && matchesAvailableNow;
  });

  const handleWorkerSelect = (worker: Worker) => {
    setSelectedWorker(worker);
    navigateTo('worker-profile');
  };

  const handleInstantBook = (e: React.MouseEvent, worker: Worker) => {
    e.stopPropagation();
    setSelectedWorker(worker);
    navigateTo('book-worker');
  };

  return (
    <div className="pb-24 bg-slate-50 min-h-screen">
      {/* Top Header */}
      <Header
        title="Available Workers Near You"
        showBack={true}
        showHelp={true}
        showCart={false}
      />

      {/* Location Selector Bar */}
      <div className="bg-white px-4 py-2 border-b border-gray-100 flex items-center justify-between">
        <button
          onClick={() => setIsLocationOpen(true)}
          className="flex items-center gap-1.5 text-xs text-gray-700 hover:text-brand-600 transition-colors"
        >
          <MapPin className="w-3.5 h-3.5 text-brand-500" />
          <span className="font-semibold text-gray-800 line-clamp-1">Site: {selectedLocation}</span>
        </button>

        {/* View Toggle: List vs Map */}
        <div className="flex bg-gray-100 p-0.5 rounded-lg border border-gray-200">
          <button
            onClick={() => setViewMode('list')}
            className={`px-2 py-1 rounded-md text-[10px] font-bold flex items-center gap-1 transition ${
              viewMode === 'list'
                ? 'bg-white text-brand-600 shadow-2xs'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <List className="w-3 h-3" />
            <span>List</span>
          </button>
          <button
            onClick={() => setViewMode('map')}
            className={`px-2 py-1 rounded-md text-[10px] font-bold flex items-center gap-1 transition ${
              viewMode === 'map'
                ? 'bg-white text-brand-600 shadow-2xs'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <MapIcon className="w-3 h-3" />
            <span>Map</span>
          </button>
        </div>
      </div>

      {/* Prominent "Available Now" Instant Booking Filter Switch */}
      <div className="bg-white px-4 py-2.5 border-b border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-pink-50 text-brand-500 flex items-center justify-center">
            <Zap className="w-4 h-4 fill-brand-500 stroke-brand-500" />
          </div>
          <div>
            <div className="text-xs font-black text-gray-900 flex items-center gap-1.5">
              <span>Available Now</span>
              <span className="bg-emerald-100 text-emerald-700 text-[8.5px] font-black px-1.5 rounded-full">
                Live
              </span>
            </div>
            <p className="text-[10px] text-gray-500">Show workers ready for immediate site visit</p>
          </div>
        </div>

        {/* Custom Toggle Switch */}
        <button
          onClick={() => setAvailableNowFilter(!availableNowFilter)}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-hidden ${
            availableNowFilter ? 'bg-brand-500' : 'bg-gray-300'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
              availableNowFilter ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      {/* Worker Categories Horizontal Filter Pills */}
      <div className="bg-white px-4 py-2 border-b border-gray-100 overflow-x-auto no-scrollbar">
        <div className="flex gap-1.5 py-0.5">
          {categories.map((cat) => {
            const isActive = selectedWorkerCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedWorkerCategory(cat)}
                className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap transition ${
                  isActive
                    ? 'bg-brand-500 text-white shadow-xs'
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content: List Mode or Map Mode */}
      {viewMode === 'list' ? (
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
            <span>Found <strong>{filteredWorkers.length}</strong> skilled workers</span>
            {availableNowFilter && (
              <span className="text-brand-500 font-bold">Filtered: Available Now</span>
            )}
          </div>

          {filteredWorkers.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-gray-200/80 my-4">
              <p className="text-gray-500 text-xs">No workers available matching your current filters.</p>
              <button
                onClick={() => {
                  setSelectedWorkerCategory('All');
                  setAvailableNowFilter(false);
                }}
                className="mt-3 px-4 py-1.5 bg-brand-500 text-white rounded-xl text-xs font-bold"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            filteredWorkers.map((worker) => (
              <div
                key={worker.id}
                onClick={() => handleWorkerSelect(worker)}
                className="bg-white rounded-2xl p-3.5 border border-gray-100 shadow-2xs hover:shadow-xs hover:border-brand-200 transition-all cursor-pointer space-y-3"
              >
                <div className="flex gap-3">
                  {/* Worker Photo with Live Indicator */}
                  <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-gray-100 border border-gray-200 shrink-0">
                    <img
                      src={worker.photo}
                      alt={worker.name}
                      className="w-full h-full object-cover"
                    />
                    {worker.isOnline && (
                      <span className="absolute bottom-1 right-1 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white shadow-2xs" />
                    )}
                  </div>

                  {/* Worker Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-bold text-xs text-gray-900 line-clamp-1">{worker.name}</h3>
                        {worker.verified && (
                          <span title="Verified KYC">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          </span>
                        )}
                      </div>
                      <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-full text-[10px] font-bold border border-emerald-200">
                        Available
                      </span>
                    </div>

                    <p className="text-[11px] font-semibold text-brand-600 mt-0.5">
                      {worker.skill}
                    </p>

                    <div className="flex items-center gap-2 mt-1 text-[10px] text-gray-500">
                      <span className="flex items-center gap-0.5 text-amber-500 font-bold">
                        <Star className="w-3 h-3 fill-amber-400" />
                        {worker.rating}
                      </span>
                      <span>({worker.reviewCount})</span>
                      <span>•</span>
                      <span>{worker.experienceYears}+ Yrs Exp</span>
                    </div>

                    <div className="flex items-center gap-2 mt-1 text-[10px] text-gray-500">
                      <span className="flex items-center gap-1 text-emerald-600 font-semibold">
                        <Navigation className="w-2.5 h-2.5" />
                        {worker.distanceKm} km away
                      </span>
                      {worker.isAvailableNow && (
                        <>
                          <span>•</span>
                          <span className="text-brand-500 font-bold flex items-center gap-0.5">
                            <Clock className="w-2.5 h-2.5" />
                            ETA: {worker.estimatedArrivalMin || 30} mins
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bottom Action Row */}
                <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                  <span className="text-[10px] text-gray-400 line-clamp-1 max-w-[150px]">
                    Area: {worker.serviceArea}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <a
                      href={`tel:${worker.phone || '+919848012345'}`}
                      onClick={(e) => e.stopPropagation()}
                      className="p-1.5 rounded-lg border border-gray-200 text-gray-700 hover:text-emerald-600 hover:border-emerald-500 transition"
                      aria-label="Call worker"
                      title="Direct Phone Call"
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href={`https://wa.me/${(worker.phone || '919848012345').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hi ${worker.name}, I found your artisan profile on Radhesh & Rudresh and would like to hire you.`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="p-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition"
                      aria-label="WhatsApp worker"
                      title="Direct WhatsApp"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                    </a>
                    <button
                      onClick={(e) => handleInstantBook(e, worker)}
                      className="px-3 py-1.5 bg-brand-500 hover:bg-brand-600 active:scale-95 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center gap-1"
                    >
                      <span>Connect</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        /* Map View Mode with Live Mapbox GL GPS Radar & Worker Markers */
        <div className="relative h-[650px] w-full bg-slate-100 overflow-hidden select-none">
          <MapboxWorkerMap
            workers={filteredWorkers}
            selectedWorker={selectedMapWorker}
            onSelectWorker={(worker) => setSelectedMapWorker(worker)}
          />

          {/* Selected Worker Bottom Float Card */}
          {selectedMapWorker && (
            <div className="absolute bottom-4 left-4 right-4 z-30">
              <div className="bg-white rounded-2xl p-3.5 border border-gray-200 shadow-2xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={selectedMapWorker.photo}
                    alt={selectedMapWorker.name}
                    className="w-12 h-12 rounded-xl object-cover border"
                  />
                  <div>
                    <h4 className="font-bold text-xs text-gray-900">{selectedMapWorker.name}</h4>
                    <p className="text-[10.5px] font-semibold text-brand-500">{selectedMapWorker.skill}</p>
                    <div className="flex items-center gap-1.5 text-[9.5px] text-gray-500">
                      <span className="text-amber-500 font-bold flex items-center">
                        ★ {selectedMapWorker.rating}
                      </span>
                      <span>•</span>
                      <span>{selectedMapWorker.distanceKm} km away</span>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-full text-[10px] font-bold border border-emerald-200 block mb-1">
                    Verified
                  </span>
                  <button
                    onClick={() => {
                      setSelectedWorker(selectedMapWorker);
                      navigateTo('book-worker');
                    }}
                    className="px-3 py-1 bg-brand-500 text-white rounded-lg text-[10.5px] font-bold shadow-xs active:scale-95"
                  >
                    View Details
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <LocationModal
        isOpen={isLocationOpen}
        onClose={() => setIsLocationOpen(false)}
      />
    </div>
  );
};
