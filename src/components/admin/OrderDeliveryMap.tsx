'use client';

import React, { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { MapPin, Navigation, Clock, Truck, ShieldCheck, AlertCircle } from 'lucide-react';
import { PickupLocationInfo, DriverLiveLocation } from '@/types';

interface OrderDeliveryMapProps {
  pickupLocation: PickupLocationInfo;
  deliveryAddress: string;
  deliveryCoordinates?: [number, number]; // [lng, lat]
  driverLocation?: DriverLiveLocation;
  isOutForDelivery?: boolean;
}

export const OrderDeliveryMap: React.FC<OrderDeliveryMapProps> = ({
  pickupLocation,
  deliveryAddress,
  deliveryCoordinates = [78.3845, 17.4483], // Default Hitec City / Madhapur construction zone
  driverLocation,
  isOutForDelivery = false,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const pickupMarkerRef = useRef<mapboxgl.Marker | null>(null);
  const deliveryMarkerRef = useRef<mapboxgl.Marker | null>(null);
  const driverMarkerRef = useRef<mapboxgl.Marker | null>(null);

  const [routeInfo, setRouteInfo] = useState<{ distanceKm: number; durationMin: number } | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const token =
    process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN ||
    process.env.NEXT_PUBLIC_MAPBOX_TOKEN ||
    '';

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!token) {
      setErrorMsg('Mapbox access token is missing');
      return;
    }

    try {
      mapboxgl.accessToken = token;

      const pickupLngLat: [number, number] = pickupLocation?.coordinates || [78.4357, 17.4156];
      const deliveryLngLat: [number, number] = deliveryCoordinates || [78.3845, 17.4483];

      const centerLng = (pickupLngLat[0] + deliveryLngLat[0]) / 2;
      const centerLat = (pickupLngLat[1] + deliveryLngLat[1]) / 2;

      const map = new mapboxgl.Map({
        container: mapContainerRef.current,
        style: 'mapbox://styles/mapbox/streets-v12',
        center: [centerLng, centerLat],
        zoom: 11.5,
        attributionControl: false,
      });

      map.addControl(new mapboxgl.NavigationControl({ showCompass: true }), 'top-right');

      map.on('load', async () => {
        setMapLoaded(true);

        // Fetch Mapbox Driving Route between Pickup and Delivery
        try {
          const directionsUrl = `https://api.mapbox.com/directions/v5/mapbox/driving/${pickupLngLat[0]},${pickupLngLat[1]};${deliveryLngLat[0]},${deliveryLngLat[1]}?geometries=geojson&overview=full&access_token=${token}`;
          const res = await fetch(directionsUrl);
          const data = await res.json();

          if (data.routes && data.routes.length > 0) {
            const route = data.routes[0];
            const routeGeometry = route.geometry;

            setRouteInfo({
              distanceKm: parseFloat((route.distance / 1000).toFixed(1)),
              durationMin: Math.round(route.duration / 60),
            });

            if (!map.getSource('delivery-route')) {
              map.addSource('delivery-route', {
                type: 'geojson',
                data: {
                  type: 'Feature',
                  properties: {},
                  geometry: routeGeometry,
                },
              });

              map.addLayer({
                id: 'delivery-route-line',
                type: 'line',
                source: 'delivery-route',
                layout: {
                  'line-join': 'round',
                  'line-cap': 'round',
                },
                paint: {
                  'line-color': '#E91E63',
                  'line-width': 4.5,
                  'line-opacity': 0.85,
                },
              });
            }

            // Fit map bounds to encompass both points with padding
            const bounds = new mapboxgl.LngLatBounds();
            bounds.extend(pickupLngLat);
            bounds.extend(deliveryLngLat);
            map.fitBounds(bounds, { padding: 60 });
          }
        } catch (err) {
          console.warn('Could not load directions route:', err);
        }
      });

      // 1. Pickup Marker (Shop / Quarry Hub)
      const pickupEl = document.createElement('div');
      pickupEl.className = 'pickup-marker';
      pickupEl.innerHTML = `
        <div style="background-color: #1E293B; color: white; padding: 6px; border-radius: 9999px; border: 2px solid white; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; width: 34px; height: 34px;">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
        </div>
      `;
      const pickupPopup = new mapboxgl.Popup({ offset: 25 }).setHTML(`
        <div style="font-family: sans-serif; font-size: 11px; padding: 4px;">
          <strong style="color: #0f172a; display: block; font-size: 12px; margin-bottom: 2px;">📦 PICKUP HUB</strong>
          <span style="font-weight: 600; color: #1e293b;">${pickupLocation.name}</span>
          <p style="color: #64748b; margin-top: 2px; font-size: 10px;">${pickupLocation.address}</p>
        </div>
      `);
      pickupMarkerRef.current = new mapboxgl.Marker(pickupEl)
        .setLngLat(pickupLngLat)
        .setPopup(pickupPopup)
        .addTo(map);

      // 2. Delivery Destination Marker (Customer Site)
      const deliveryEl = document.createElement('div');
      deliveryEl.className = 'delivery-marker';
      deliveryEl.innerHTML = `
        <div style="background: linear-gradient(135deg, #E91E63, #C2185B); color: white; padding: 6px; border-radius: 9999px; border: 2.5px solid white; box-shadow: 0 4px 10px rgba(233,30,99,0.5); display: flex; align-items: center; justify-content: center; width: 36px; height: 36px;">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
        </div>
      `;
      const deliveryPopup = new mapboxgl.Popup({ offset: 25 }).setHTML(`
        <div style="font-family: sans-serif; font-size: 11px; padding: 4px;">
          <strong style="color: #E91E63; display: block; font-size: 12px; margin-bottom: 2px;">📍 DELIVERY SITE</strong>
          <p style="color: #1e293b; font-weight: 600; font-size: 10.5px;">${deliveryAddress}</p>
        </div>
      `);
      deliveryMarkerRef.current = new mapboxgl.Marker(deliveryEl)
        .setLngLat(deliveryLngLat)
        .setPopup(deliveryPopup)
        .addTo(map);

      mapRef.current = map;

      return () => {
        if (pickupMarkerRef.current) pickupMarkerRef.current.remove();
        if (deliveryMarkerRef.current) deliveryMarkerRef.current.remove();
        if (driverMarkerRef.current) driverMarkerRef.current.remove();
        map.remove();
      };
    } catch (err: any) {
      console.error('Failed to init OrderDeliveryMap:', err);
      setErrorMsg(err?.message || 'Error loading map');
    }
  }, [token, pickupLocation, deliveryAddress, deliveryCoordinates]);

  // Handle Driver Live Location GPS Tracking updates
  useEffect(() => {
    if (!mapRef.current || !driverLocation?.active) {
      if (driverMarkerRef.current) {
        driverMarkerRef.current.remove();
        driverMarkerRef.current = null;
      }
      return;
    }

    const driverLngLat: [number, number] = [driverLocation.longitude, driverLocation.latitude];

    if (!driverMarkerRef.current) {
      const driverEl = document.createElement('div');
      driverEl.className = 'driver-gps-marker';
      driverEl.innerHTML = `
        <div style="position: relative; display: flex; align-items: center; justify-content: center;">
          <div style="position: absolute; width: 44px; height: 44px; border-radius: 9999px; background: rgba(16, 185, 129, 0.3); animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
          <div style="background: #10B981; color: white; width: 34px; height: 34px; border-radius: 9999px; border: 2.5px solid white; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(16,185,129,0.5); z-index: 10;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/><path d="M14 9h4l4 4v5h-2"/></svg>
          </div>
        </div>
      `;

      const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(`
        <div style="font-family: sans-serif; font-size: 11px; padding: 4px;">
          <strong style="color: #10B981; display: block; font-size: 11px;">🚚 LIVE DELIVERY DISPATCH</strong>
          <span style="color: #334155;">Delivery transit in progress.</span>
        </div>
      `);

      driverMarkerRef.current = new mapboxgl.Marker(driverEl)
        .setLngLat(driverLngLat)
        .setPopup(popup)
        .addTo(mapRef.current);
    } else {
      driverMarkerRef.current.setLngLat(driverLngLat);
    }
  }, [driverLocation]);

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-gray-200 shadow-sm bg-slate-100">
      {/* Route Info Badge */}
      {routeInfo && (
        <div className="absolute top-3 left-3 z-10 bg-white/95 backdrop-blur-md rounded-xl p-2.5 shadow-md border border-gray-100 flex items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 text-gray-800 font-bold">
            <Navigation className="w-4 h-4 text-brand-600" />
            <span>{routeInfo.distanceKm} km</span>
          </div>
          <span className="text-gray-300">•</span>
          <div className="flex items-center gap-1.5 text-gray-800 font-bold">
            <Clock className="w-4 h-4 text-emerald-600" />
            <span>~{routeInfo.durationMin} mins transit</span>
          </div>
        </div>
      )}

      {/* Driver GPS Status Pill */}
      {driverLocation?.active && (
        <div className="absolute bottom-3 left-3 z-10 bg-emerald-600 text-white font-bold text-[11px] px-3 py-1.5 rounded-full shadow-lg flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
          <span>Live GPS Tracking Active</span>
        </div>
      )}

      {/* Mapbox Canvas */}
      <div ref={mapContainerRef} className="w-full h-[280px] sm:h-[340px]" />

      {errorMsg && (
        <div className="absolute inset-0 bg-slate-900/10 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white p-4 rounded-xl border border-red-200 text-red-600 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>{errorMsg}</span>
          </div>
        </div>
      )}
    </div>
  );
};
