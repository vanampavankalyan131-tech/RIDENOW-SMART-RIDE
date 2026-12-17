const routeCache = new Map();

const roundCoord = (n) => Number(n).toFixed(4);

const toRad = (deg) => (deg * Math.PI) / 180;
const toDeg = (rad) => (rad * 180) / Math.PI;

export const haversineKm = (a, b) => {
  if (!a || !b) return 0;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
};

/**
 * Bearing clockwise from North (0-360 deg).
 */
export const calculateBearing = (from, to) => {
  if (!from || !to) return 0;
  if (from.lat === to.lat && from.lng === to.lng) return 0;
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);
  const dLng = toRad(to.lng - from.lng);

  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
};

/**
 * Fallback multi-point curved road interpolation if OSRM is unreachable.
 */
const buildFallbackRoute = (from, to, steps = 24) => {
  const pts = [];
  const dLat = to.lat - from.lat;
  const dLng = to.lng - from.lng;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const curve = Math.sin(t * Math.PI) * 0.0022;
    pts.push({
      lat: from.lat + dLat * t + curve * (dLng >= 0 ? 1 : -1),
      lng: from.lng + dLng * t - curve * (dLat >= 0 ? 1 : -1),
    });
  }
  return pts;
};

/**
 * Fetches actual road coordinates via OpenStreetMap OSRM with in-memory caching.
 */
export const fetchRoadRoute = async (from, to) => {
  if (!from?.lat || !from?.lng || !to?.lat || !to?.lng) {
    return { coordinates: [], distanceKm: 0, durationMin: 0 };
  }

  const key = `${roundCoord(from.lat)},${roundCoord(from.lng)}->${roundCoord(
    to.lat
  )},${roundCoord(to.lng)}`;

  if (routeCache.has(key)) {
    return routeCache.get(key);
  }

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (res.ok) {
      const data = await res.json();
      const route = data?.routes?.[0];
      if (route?.geometry?.coordinates?.length >= 2) {
        const coordinates = route.geometry.coordinates.map(([lng, lat]) => ({
          lat,
          lng,
        }));
        const result = {
          coordinates,
          distanceKm: Number((route.distance / 1000).toFixed(1)),
          durationMin: Math.max(2, Math.round(route.duration / 60)),
        };
        routeCache.set(key, result);
        return result;
      }
    }
  } catch {
    // Silent fallback when offline or rate-limited
  }

  const fallbackCoords = buildFallbackRoute(from, to);
  const km = Math.max(0.5, Number((haversineKm(from, to) * 1.25).toFixed(1)));
  const fallback = {
    coordinates: fallbackCoords,
    distanceKm: km,
    durationMin: Math.max(3, Math.round((km / 24) * 60)),
  };
  routeCache.set(key, fallback);
  return fallback;
};

export const computeCumulativeDistances = (coords) => {
  const dists = [0];
  for (let i = 1; i < coords.length; i++) {
    dists.push(dists[i - 1] + haversineKm(coords[i - 1], coords[i]));
  }
  return dists;
};

export const interpolateAlongRoute = (coords, cumulativeDists, fraction) => {
  if (!coords || coords.length === 0) return { lat: 12.9716, lng: 77.5946, bearing: 0, splitIdx: 0 };
  if (coords.length === 1) return { ...coords[0], bearing: 0, splitIdx: 0 };

  const clamped = Math.max(0, Math.min(1, fraction));
  const total = cumulativeDists[cumulativeDists.length - 1] || 0;
  if (total === 0) return { ...coords[0], bearing: 0, splitIdx: 0 };

  const targetDist = total * clamped;
  let idx = 1;
  while (idx < cumulativeDists.length - 1 && cumulativeDists[idx] < targetDist) {
    idx++;
  }

  const prevDist = cumulativeDists[idx - 1];
  const segLen = cumulativeDists[idx] - prevDist || 1e-6;
  const segT = Math.max(0, Math.min(1, (targetDist - prevDist) / segLen));

  const a = coords[idx - 1];
  const b = coords[idx];
  return {
    lat: a.lat + (b.lat - a.lat) * segT,
    lng: a.lng + (b.lng - a.lng) * segT,
    bearing: calculateBearing(a, b),
    splitIdx: idx,
  };
};

/**
 * Maps a real driver GPS position to the nearest fraction along the road polyline.
 */
export const projectGpsToRouteFraction = (coords, cumulativeDists, gps) => {
  if (!coords?.length || !gps?.lat || !gps?.lng) return null;
  const total = cumulativeDists[cumulativeDists.length - 1] || 0;
  if (total === 0) return 0;

  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < coords.length; i++) {
    const d = haversineKm(coords[i], gps);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  // Only snap onto route if within 5km of the route corridor
  if (bestDist > 5) return null;
  return cumulativeDists[bestIdx] / total;
};
