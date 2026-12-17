import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { MapPin, Navigation, Clock, Route, CheckCircle2, Radio } from 'lucide-react';
import { VehicleIcon, getTopDownVehicleSvg } from './VehicleIcon';
import {
  CITY_LOCATIONS,
  BANGALORE_CENTER,
  BANGALORE_ZONES,
  BANGALORE_LANDMARKS,
} from '../assets/presets';
import {
  fetchRoadRoute,
  computeCumulativeDistances,
  interpolateAlongRoute,
  projectGpsToRouteFraction,
  haversineKm,
} from '../utils/routeHelper';

const PHASE_CONFIG = {
  preview: { label: 'SmartRoute Preview', color: 'text-orange-300', dot: 'bg-orange-400' },
  requested: { label: 'Finding Your Driver...', color: 'text-amber-300', dot: 'bg-amber-400' },
  accepted: { label: 'Driver En Route to Pickup', color: 'text-orange-300', dot: 'bg-orange-400' },
  arriving: { label: 'Driver Arrived at Pickup', color: 'text-amber-300', dot: 'bg-amber-400' },
  in_progress: { label: 'On Trip to Destination', color: 'text-orange-300', dot: 'bg-orange-500' },
  completed: { label: 'Ride Completed', color: 'text-orange-300', dot: 'bg-orange-400' },
  cancelled: { label: 'Ride Cancelled', color: 'text-red-300', dot: 'bg-red-400' },
};

const LANDMARK_STYLE = {
  building: { bg: '#1e3a8a', border: '#60a5fa', glyph: '🏢', title: 'Tech Park / Tower' },
  heritage: { bg: '#4c1d95', border: '#c084fc', glyph: '🏛️', title: 'Landmark' },
  park: { bg: '#064e3b', border: '#34d399', glyph: '🌳', title: 'Park' },
  lake: { bg: '#0c4a6e', border: '#38bdf8', glyph: '💧', title: 'Lake' },
  mall: { bg: '#701a75', border: '#f472b6', glyph: '🛍️', title: 'Mall' },
  hospital: { bg: '#7f1d1d', border: '#f87171', glyph: '✚', title: 'Hospital' },
  metro: { bg: '#0f766e', border: '#2dd4bf', glyph: '🚇', title: 'Namma Metro' },
};

const createLandmarkIcon = (kind = 'building') => {
  const s = LANDMARK_STYLE[kind] || LANDMARK_STYLE.building;
  return L.divIcon({
    className: 'rn-landmark-icon',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    html: `<div style="width:22px;height:22px;border-radius:7px;background:${s.bg};border:1.5px solid ${s.border};display:flex;align-items:center;justify-content:center;font-size:11px;box-shadow:0 2px 8px rgba(0,0,0,0.55);">${s.glyph}</div>`,
  });
};

const createPinIcon = (type) => {
  const isPickup = type === 'pickup';
  const ring = isPickup ? 'rgba(249,115,22,0.38)' : 'rgba(251,191,36,0.38)';
  const core = isPickup ? '#f97316' : '#f59e0b';
  const label = isPickup ? 'P' : 'D';
  return L.divIcon({
    className: 'rn-pin-icon',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    html: `
      <div style="width:28px;height:28px;border-radius:9999px;background:${ring};display:flex;align-items:center;justify-content:center;box-shadow:0 0 14px ${ring};">
        <div style="width:18px;height:18px;border-radius:9999px;background:${core};border:2px solid #020617;color:#fff;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;">${label}</div>
      </div>`,
  });
};

const createVehicleMarkerIcon = (category, bearing = 0) =>
  L.divIcon({
    className: 'rn-vehicle-icon',
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    html: `<div class="rn-vehicle-marker-shell rn-vehicle-glow" style="width:40px;height:40px;border-radius:9999px;display:flex;align-items:center;justify-content:center;transform:rotate(${Math.round(
      bearing
    )}deg);">${getTopDownVehicleSvg(category)}</div>`,
  });

const LiveRoutePreview = ({
  pickup,
  dropoff,
  driverLocation,
  vehicleCategory = 'mini',
  status = 'preview',
  distanceKm,
  durationMin,
  onSelectMapLocation,
  heightClass = 'h-72 sm:h-80',
}) => {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const onSelectRef = useRef(onSelectMapLocation);
  onSelectRef.current = onSelectMapLocation;
  const layersRef = useRef({
    baseLine: null,
    completedLine: null,
    remainingLine: null,
    pickupMarker: null,
    dropoffMarker: null,
    vehicleMarker: null,
  });
  const animStateRef = useRef({
    coords: [],
    cumDists: [],
    currentFraction: 0,
    targetFraction: 0,
    lastCategory: vehicleCategory,
    rafId: null,
    lastFitKey: '',
  });

  const [mapStyle, setMapStyle] = useState('buildings');
  const [showLandmarks, setShowLandmarks] = useState(true);
  const tileLayersRef = useRef({ buildings: null, dark: null, landmarksGroup: null });
  const [routeMeta, setRouteMeta] = useState({
    distanceKm: distanceKm || 0,
    durationMin: durationMin || 0,
  });
  const [liveRemaining, setLiveRemaining] = useState({
    distanceKm: distanceKm || null,
    etaMin: durationMin || null,
  });

  const effectivePickup = useMemo(
    () => ({
      lat: Number(pickup?.lat) || BANGALORE_CENTER.lat,
      lng: Number(pickup?.lng) || BANGALORE_CENTER.lng,
      address: pickup?.address || 'MG Road, Bangalore',
    }),
    [pickup?.lat, pickup?.lng, pickup?.address]
  );

  const effectiveDropoff = useMemo(
    () => ({
      lat: Number(dropoff?.lat) || 12.9352,
      lng: Number(dropoff?.lng) || 77.6245,
      address: dropoff?.address || 'Koramangala, Bangalore',
    }),
    [dropoff?.lat, dropoff?.lng, dropoff?.address]
  );

  const effectiveDriver = useMemo(() => {
    if (driverLocation?.lat && driverLocation?.lng) {
      return { lat: Number(driverLocation.lat), lng: Number(driverLocation.lng) };
    }
    return {
      lat: effectivePickup.lat + 0.011,
      lng: effectivePickup.lng - 0.012,
    };
  }, [driverLocation?.lat, driverLocation?.lng, effectivePickup.lat, effectivePickup.lng]);

  // 1. Initialize Leaflet Map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [effectivePickup.lat, effectivePickup.lng],
      zoom: 13,
      zoomControl: true,
      attributionControl: true,
    });

    const buildingsTiles = L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        maxZoom: 19,
        className: 'ridenow-dark-tiles',
        attribution: '&copy; OpenStreetMap contributors',
      }
    );

    const cleanDarkTiles = L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      {
        maxZoom: 19,
        subdomains: 'abcd',
        attribution: '&copy; OpenStreetMap &copy; CARTO',
      }
    );

    tileLayersRef.current.buildings = buildingsTiles;
    tileLayersRef.current.dark = cleanDarkTiles;
    buildingsTiles.addTo(map);

    // Bangalore Buildings, Parks & Lakes LayerGroup
    const landmarksGroup = L.layerGroup().addTo(map);
    tileLayersRef.current.landmarksGroup = landmarksGroup;

    // 1) Draw 3D-style Bangalore Building Footprints, Parks & Lakes
    BANGALORE_ZONES.forEach((zone) => {
      const style =
        zone.kind === 'park'
          ? { color: '#34d399', fillColor: '#10b981', fillOpacity: 0.2, weight: 1.5 }
          : zone.kind === 'lake'
          ? { color: '#38bdf8', fillColor: '#0ea5e9', fillOpacity: 0.25, weight: 1.5 }
          : { color: '#818cf8', fillColor: '#3b82f6', fillOpacity: 0.28, weight: 2 };

      L.polygon(zone.coords, style)
        .bindTooltip(zone.name, {
          direction: 'center',
          className: 'rn-hub-tooltip',
        })
        .addTo(landmarksGroup);
    });

    // 2) Draw Categorized Bangalore Landmarks (Buildings, Metro, Malls, Hospitals, Parks)
    BANGALORE_LANDMARKS.forEach((lm) => {
      const meta = LANDMARK_STYLE[lm.kind] || LANDMARK_STYLE.building;
      const lmMarker = L.marker([lm.lat, lm.lng], {
        icon: createLandmarkIcon(lm.kind),
      })
        .bindTooltip(`${lm.label} (${meta.title})`, {
          direction: 'top',
          offset: [0, -10],
          className: 'rn-hub-tooltip',
        })
        .addTo(landmarksGroup);

      lmMarker.on('click', () => {
        if (onSelectRef.current) {
          onSelectRef.current({ label: lm.label, address: lm.address, lat: lm.lat, lng: lm.lng });
        }
      });
    });

    // 3) Draw Bangalore City Transit Hubs
    CITY_LOCATIONS.forEach((hub) => {
      const hubMarker = L.circleMarker([hub.lat, hub.lng], {
        radius: 5,
        color: '#fb923c',
        weight: 1.5,
        fillColor: '#0f172a',
        fillOpacity: 0.9,
      })
        .bindTooltip(hub.label, {
          permanent: true,
          direction: 'right',
          offset: [6, 0],
          className: 'rn-hub-tooltip',
        })
        .addTo(landmarksGroup);

      hubMarker.on('click', () => {
        if (onSelectRef.current) {
          onSelectRef.current(hub);
        }
      });
    });

    layersRef.current.baseLine = L.polyline([], {
      color: '#7c2d12',
      weight: 6,
      opacity: 0.5,
    }).addTo(map);

    layersRef.current.completedLine = L.polyline([], {
      color: '#f97316',
      weight: 5,
      opacity: 0.95,
    }).addTo(map);

    layersRef.current.remainingLine = L.polyline([], {
      color: '#fb923c',
      weight: 4,
      opacity: 0.9,
      dashArray: '8, 8',
      className: 'rn-route-animated',
    }).addTo(map);

    layersRef.current.pickupMarker = L.marker(
      [effectivePickup.lat, effectivePickup.lng],
      { icon: createPinIcon('pickup') }
    )
      .bindTooltip('Pickup', { direction: 'top', offset: [0, -10] })
      .addTo(map);

    layersRef.current.dropoffMarker = L.marker(
      [effectiveDropoff.lat, effectiveDropoff.lng],
      { icon: createPinIcon('dropoff') }
    )
      .bindTooltip('Destination', { direction: 'top', offset: [0, -10] })
      .addTo(map);

    layersRef.current.vehicleMarker = L.marker(
      [effectivePickup.lat, effectivePickup.lng],
      {
        icon: createVehicleMarkerIcon(vehicleCategory, 0),
        zIndexOffset: 500,
      }
    ).addTo(map);

    mapRef.current = map;

    return () => {
      if (animStateRef.current.rafId) {
        cancelAnimationFrame(animStateRef.current.rafId);
      }
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Toggle Map Tile Style (OSM Buildings vs Minimal Dark) & Landmarks
  useEffect(() => {
    const map = mapRef.current;
    const { buildings, dark, landmarksGroup } = tileLayersRef.current;
    if (!map || !buildings || !dark) return;

    if (mapStyle === 'buildings') {
      if (map.hasLayer(dark)) map.removeLayer(dark);
      if (!map.hasLayer(buildings)) buildings.addTo(map);
    } else {
      if (map.hasLayer(buildings)) map.removeLayer(buildings);
      if (!map.hasLayer(dark)) dark.addTo(map);
    }

    if (landmarksGroup) {
      if (showLandmarks && !map.hasLayer(landmarksGroup)) {
        landmarksGroup.addTo(map);
      } else if (!showLandmarks && map.hasLayer(landmarksGroup)) {
        map.removeLayer(landmarksGroup);
      }
    }
  }, [mapStyle, showLandmarks]);

  // 2. Fetch OSRM Road Route whenever pickup, dropoff, or phase changes
  useEffect(() => {
    let cancelled = false;
    const map = mapRef.current;
    if (!map) return;

    const isDriverApproach = status === 'accepted' || status === 'arriving';
    const routeFrom = isDriverApproach ? effectiveDriver : effectivePickup;
    const routeTo = isDriverApproach ? effectivePickup : effectiveDropoff;

    // Update static pins
    layersRef.current.pickupMarker?.setLatLng([effectivePickup.lat, effectivePickup.lng]);
    layersRef.current.dropoffMarker?.setLatLng([effectiveDropoff.lat, effectiveDropoff.lng]);

    const loadRoute = async () => {
      const result = await fetchRoadRoute(routeFrom, routeTo);
      if (cancelled || !mapRef.current) return;

      const coords = result.coordinates.length
        ? result.coordinates
        : [routeFrom, routeTo];
      const cumDists = computeCumulativeDistances(coords);

      animStateRef.current.coords = coords;
      animStateRef.current.cumDists = cumDists;

      // Determine starting and target progress along the active route
      if (status === 'preview' || status === 'requested' || status === 'cancelled') {
        animStateRef.current.currentFraction = 0;
        animStateRef.current.targetFraction = 0;
      } else if (status === 'accepted') {
        const gpsFrac = projectGpsToRouteFraction(coords, cumDists, effectiveDriver);
        animStateRef.current.currentFraction = gpsFrac !== null ? gpsFrac : 0.05;
        animStateRef.current.targetFraction = gpsFrac !== null ? Math.max(gpsFrac, 0.45) : 0.65;
      } else if (status === 'arriving') {
        animStateRef.current.targetFraction = 1;
      } else if (status === 'in_progress') {
        const gpsFrac = projectGpsToRouteFraction(coords, cumDists, effectiveDriver);
        if (gpsFrac !== null && gpsFrac > 0.02) {
          animStateRef.current.currentFraction = gpsFrac;
          animStateRef.current.targetFraction = Math.min(0.96, gpsFrac + 0.12);
        } else {
          animStateRef.current.currentFraction = 0.05;
          animStateRef.current.targetFraction = 0.78;
        }
      } else if (status === 'completed') {
        animStateRef.current.currentFraction = 1;
        animStateRef.current.targetFraction = 1;
      }

      const latLngs = coords.map((c) => [c.lat, c.lng]);
      layersRef.current.baseLine?.setLatLngs(latLngs);

      // Show/hide vehicle marker depending on whether a ride is active or previewing
      const showVehicle = status !== 'cancelled';
      layersRef.current.vehicleMarker?.setOpacity(showVehicle ? 1 : 0);

      const fitKey = `${routeFrom.lat.toFixed(3)},${routeFrom.lng.toFixed(
        3
      )}-${routeTo.lat.toFixed(3)},${routeTo.lng.toFixed(3)}-${status}`;
      if (animStateRef.current.lastFitKey !== fitKey) {
        animStateRef.current.lastFitKey = fitKey;
        const boundsPts = [
          [effectivePickup.lat, effectivePickup.lng],
          [effectiveDropoff.lat, effectiveDropoff.lng],
          ...(isDriverApproach ? [[effectiveDriver.lat, effectiveDriver.lng]] : []),
        ];
        mapRef.current.fitBounds(L.latLngBounds(boundsPts), {
          padding: [36, 36],
          maxZoom: 15,
        });
      }

      setRouteMeta({
        distanceKm: distanceKm || result.distanceKm,
        durationMin: durationMin || result.durationMin,
      });
    };

    loadRoute();
    return () => {
      cancelled = true;
    };
  }, [
    effectivePickup.lat,
    effectivePickup.lng,
    effectiveDropoff.lat,
    effectiveDropoff.lng,
    status,
    distanceKm,
    durationMin,
  ]);

  // 3. Respond smoothly to real Socket.IO driver GPS updates
  useEffect(() => {
    if (!driverLocation?.lat || !driverLocation?.lng) return;
    const { coords, cumDists } = animStateRef.current;
    if (!coords.length) return;

    if (status === 'accepted' || status === 'in_progress') {
      const projected = projectGpsToRouteFraction(coords, cumDists, driverLocation);
      if (projected !== null) {
        animStateRef.current.targetFraction = Math.max(
          animStateRef.current.targetFraction,
          projected
        );
      } else {
        const targetDest = status === 'accepted' ? effectivePickup : effectiveDropoff;
        const totalKm = cumDists[cumDists.length - 1] || 1;
        const remKm = haversineKm(driverLocation, targetDest);
        const estFrac = Math.max(0, Math.min(0.98, 1 - remKm / Math.max(totalKm, remKm)));
        animStateRef.current.targetFraction = estFrac;
      }
    }
  }, [driverLocation?.lat, driverLocation?.lng, status]);

  // 4. Smooth 60fps requestAnimationFrame interpolation along road coordinates
  useEffect(() => {
    let lastTime = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      const state = animStateRef.current;
      const { coords, cumDists } = state;
      const marker = layersRef.current.vehicleMarker;

      if (coords.length >= 2 && marker) {
        // Gentle cruise creep during active phases if waiting on next GPS ping
        if (status === 'in_progress' && state.targetFraction < 0.92) {
          state.targetFraction = Math.min(0.92, state.targetFraction + dt * 0.012);
        } else if (status === 'accepted' && state.targetFraction < 0.85) {
          state.targetFraction = Math.min(0.85, state.targetFraction + dt * 0.018);
        }

        const diff = state.targetFraction - state.currentFraction;
        if (Math.abs(diff) > 0.0005) {
          state.currentFraction += diff * Math.min(1, dt * 2.4);
        } else {
          state.currentFraction = state.targetFraction;
        }

        const pos = interpolateAlongRoute(coords, cumDists, state.currentFraction);
        marker.setLatLng([pos.lat, pos.lng]);

        // Rotate SVG smoothly without re-creating DOM unless category changes
        const el = marker.getElement();
        const shell = el?.querySelector('.rn-vehicle-marker-shell');
        if (shell && state.lastCategory === vehicleCategory) {
          shell.style.transform = `rotate(${Math.round(pos.bearing)}deg)`;
        } else {
          state.lastCategory = vehicleCategory;
          marker.setIcon(createVehicleMarkerIcon(vehicleCategory, pos.bearing));
        }

        // Update completed vs remaining route polylines
        const latLngs = coords.map((c) => [c.lat, c.lng]);
        if (status === 'preview' || status === 'requested') {
          layersRef.current.completedLine?.setLatLngs([]);
          layersRef.current.remainingLine?.setLatLngs(latLngs);
        } else if (status === 'completed') {
          layersRef.current.completedLine?.setLatLngs(latLngs);
          layersRef.current.remainingLine?.setLatLngs([]);
        } else {
          const split = Math.max(1, pos.splitIdx);
          const donePts = [...latLngs.slice(0, split), [pos.lat, pos.lng]];
          const remPts = [[pos.lat, pos.lng], ...latLngs.slice(split)];
          layersRef.current.completedLine?.setLatLngs(donePts);
          layersRef.current.remainingLine?.setLatLngs(remPts);
        }

        // Compute dynamic remaining distance & ETA
        const totalDist = cumDists[cumDists.length - 1] || routeMeta.distanceKm || 0;
        const remKm = Math.max(0, Number((totalDist * (1 - state.currentFraction)).toFixed(1)));
        const speedKmh = vehicleCategory === 'bike' ? 32 : 24;
        const remMin = remKm <= 0.1 ? 0 : Math.max(1, Math.round((remKm / speedKmh) * 60));
        setLiveRemaining((prev) =>
          prev.distanceKm === remKm && prev.etaMin === remMin
            ? prev
            : { distanceKm: remKm, etaMin: remMin }
        );
      }

      state.rafId = requestAnimationFrame(tick);
    };

    animStateRef.current.rafId = requestAnimationFrame(tick);
    return () => {
      if (animStateRef.current.rafId) {
        cancelAnimationFrame(animStateRef.current.rafId);
      }
    };
  }, [status, vehicleCategory, routeMeta.distanceKm]);

  const phase = PHASE_CONFIG[status] || PHASE_CONFIG.preview;
  const shownDist =
    status === 'accepted' || status === 'in_progress'
      ? liveRemaining.distanceKm ?? routeMeta.distanceKm
      : routeMeta.distanceKm;
  const shownEta =
    status === 'accepted' || status === 'in_progress'
      ? liveRemaining.etaMin ?? routeMeta.durationMin
      : routeMeta.durationMin;

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-800/90 bg-[#070d1a] shadow-2xl relative">
      {/* Interactive Leaflet Map Canvas */}
      <div className={`relative w-full ${heightClass}`}>
        <div ref={mapContainerRef} className="ridenow-leaflet-container w-full h-full z-0" />

        {/* Top Telemetry Overlay */}
        <div className="absolute top-3 left-3 right-3 z-[400] flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-950/90 border border-slate-700/80 backdrop-blur-md shadow-lg">
              <span className={`h-2 w-2 rounded-full ${phase.dot} animate-pulse`} />
              <span className={`text-xs font-bold ${phase.color}`}>{phase.label}</span>
            </div>
            <span className="hidden sm:inline-flex items-center px-2.5 py-1.5 rounded-full bg-slate-950/90 border border-orange-500/35 text-[11px] font-bold text-orange-300 backdrop-blur-md shadow-lg">
              Bangalore
            </span>
          </div>

          {shownDist > 0 && (
            <div className="flex items-center gap-3 text-xs font-semibold text-slate-200 bg-slate-950/90 px-3 py-1.5 rounded-full border border-slate-700/80 backdrop-blur-md shadow-lg">
              <span className="flex items-center gap-1">
                <Route size={13} className="text-orange-400" />
                {shownDist} km
              </span>
              <span className="flex items-center gap-1">
                <Clock size={13} className="text-amber-400" />
                {shownEta === 0 ? 'Arriving' : `~${shownEta} min`}
              </span>
            </div>
          )}
        </div>

        {/* Searching Radar Overlay when status === 'requested' */}
        {status === 'requested' && (
          <div className="absolute inset-0 z-[390] bg-slate-950/45 backdrop-blur-[1.5px] flex flex-col items-center justify-center pointer-events-none">
            <div className="relative flex items-center justify-center">
              <span className="absolute h-28 w-28 rounded-full border-2 border-orange-400/60 animate-radar-ring" />
              <span
                className="absolute h-28 w-28 rounded-full border-2 border-amber-400/50 animate-radar-ring"
                style={{ animationDelay: '0.7s' }}
              />
              <div className="relative z-10 h-16 w-16 rounded-2xl bg-slate-900/95 border border-orange-400/50 flex items-center justify-center shadow-2xl">
                <VehicleIcon category={vehicleCategory} size={38} />
              </div>
            </div>
            <div className="mt-4 px-4 py-1.5 rounded-full bg-slate-950/90 border border-orange-500/45 text-xs font-bold text-orange-300 flex items-center gap-2 shadow-xl">
              <Radio size={13} className="animate-pulse text-orange-400" />
              Finding Your Driver nearby...
            </div>
          </div>
        )}

        {/* Bottom-left Map Controls (Buildings / Dark / Landmarks) */}
        <div className="absolute bottom-3 left-3 z-[400] flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              setMapStyle((s) => (s === 'buildings' ? 'dark' : 'buildings'))
            }
            className="px-2.5 py-1 rounded-lg bg-slate-950/90 hover:bg-slate-900 border border-slate-700/80 text-[11px] font-semibold text-slate-200 backdrop-blur-md shadow-lg"
          >
            {mapStyle === 'buildings' ? '🏙️ Buildings View' : '🌑 Minimal Dark'}
          </button>
          <button
            type="button"
            onClick={() => setShowLandmarks((v) => !v)}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold backdrop-blur-md shadow-lg ${
              showLandmarks
                ? 'bg-orange-950/90 border-orange-500/50 text-orange-200'
                : 'bg-slate-950/90 border-slate-700/80 text-slate-400'
            }`}
          >
            {showLandmarks ? '📍 Landmarks On' : '📍 Landmarks Off'}
          </button>
        </div>

        {/* Driver Arrived Banner Overlay */}
        {status === 'arriving' && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-[400] px-4 py-1.5 rounded-full bg-orange-950/95 border border-orange-400/50 text-xs font-bold text-orange-200 shadow-xl animate-success-pop pointer-events-none whitespace-nowrap">
            Driver Arrived at Pickup · Share OTP PIN
          </div>
        )}

        {/* Completed Celebration Overlay */}
        {status === 'completed' && (
          <div className="absolute inset-0 z-[390] bg-slate-950/45 backdrop-blur-[1px] flex items-center justify-center pointer-events-none">
            <div className="px-5 py-3 rounded-2xl bg-slate-950/95 border border-orange-400/60 shadow-2xl flex items-center gap-3 animate-success-pop">
              <CheckCircle2 size={24} className="text-orange-400" />
              <div>
                <p className="text-sm font-extrabold text-orange-300">Ride Completed!</p>
                <p className="text-[11px] text-slate-400">You have arrived at your destination</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Pickup / Destination Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 bg-slate-950/95 border-t border-slate-800/80 text-xs">
        <div className="flex items-center gap-2 bg-slate-900/80 px-3 py-2 rounded-xl border border-slate-800">
          <MapPin size={14} className="text-orange-400 shrink-0" />
          <span className="truncate text-slate-200">{effectivePickup.address}</span>
        </div>
        <div className="flex items-center gap-2 bg-slate-900/80 px-3 py-2 rounded-xl border border-slate-800">
          <Navigation size={14} className="text-amber-400 shrink-0" />
          <span className="truncate text-slate-200">{effectiveDropoff.address}</span>
        </div>
      </div>
    </div>
  );
};

export default LiveRoutePreview;
