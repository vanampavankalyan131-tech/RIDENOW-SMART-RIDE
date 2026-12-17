export const VEHICLE_RATES = {
  bike: {
    label: 'RideNow Moto',
    baseFare: 20,
    perKm: 8,
    perMin: 1,
    capacity: 1,
    etaMin: 3,
    description: 'Beat the traffic on a nimble two-wheeler',
  },
  auto: {
    label: 'Smart Auto',
    baseFare: 30,
    perKm: 12,
    perMin: 1.2,
    capacity: 3,
    etaMin: 4,
    description: 'Quick, ventilated neighborhood auto rides',
  },
  mini: {
    label: 'RideNow Mini',
    baseFare: 45,
    perKm: 14,
    perMin: 1.5,
    capacity: 4,
    etaMin: 5,
    description: 'Compact AC hatchbacks for everyday travel',
  },
  sedan: {
    label: 'Prime Sedan',
    baseFare: 65,
    perKm: 18,
    perMin: 2,
    capacity: 4,
    etaMin: 6,
    description: 'Extra legroom with top-rated executive drivers',
  },
  suv: {
    label: 'XL SUV',
    baseFare: 95,
    perKm: 24,
    perMin: 2.5,
    capacity: 6,
    etaMin: 8,
    description: 'Spacious 6-seater rides for groups and airport luggage',
  },
};

const toRad = (deg) => (deg * Math.PI) / 180;

export const calculateDistanceKm = (pickup, dropoff) => {
  if (
    pickup?.lat &&
    pickup?.lng &&
    dropoff?.lat &&
    dropoff?.lng &&
    (pickup.lat !== dropoff.lat || pickup.lng !== dropoff.lng)
  ) {
    const R = 6371;
    const dLat = toRad(dropoff.lat - pickup.lat);
    const dLng = toRad(dropoff.lng - pickup.lng);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(pickup.lat)) *
        Math.cos(toRad(dropoff.lat)) *
        Math.sin(dLng / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.max(1.5, Number((R * c * 1.25).toFixed(1)));
  }

  // Deterministic pseudo-distance from address strings if coordinates aren't distinct
  const p = (pickup?.address || '').trim();
  const d = (dropoff?.address || '').trim();
  const seed = [...(p + d)].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return Number((3.2 + (seed % 180) / 10).toFixed(1));
};

export const getSurgeMultiplier = () => {
  const hour = new Date().getHours();
  if ((hour >= 8 && hour <= 10) || (hour >= 17 && hour <= 20)) {
    return 1.2;
  }
  return 1.0;
};

export const calculateFareBreakdown = (
  pickup,
  dropoff,
  category = 'mini',
  surgeMultiplier = getSurgeMultiplier()
) => {
  const distanceKm = calculateDistanceKm(pickup, dropoff);
  const avgSpeedKmh = category === 'bike' ? 32 : 24;
  const durationMin = Math.max(5, Math.round((distanceKm / avgSpeedKmh) * 60));
  const rate = VEHICLE_RATES[category] || VEHICLE_RATES.mini;

  const rawFare =
    rate.baseFare + distanceKm * rate.perKm + durationMin * rate.perMin;
  const fare = Math.round(rawFare * surgeMultiplier);

  return {
    category,
    label: rate.label,
    description: rate.description,
    capacity: rate.capacity,
    etaMin: rate.etaMin,
    distanceKm,
    durationMin,
    surgeMultiplier,
    fare,
  };
};
