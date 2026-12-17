export const BANGALORE_CENTER = {
  city: 'Bangalore',
  lat: 12.9716,
  lng: 77.5946,
};

export const CITY_LOCATIONS = [
  { label: 'Indiranagar 100ft Rd', address: 'Indiranagar 100ft Rd, Bangalore', lat: 12.9784, lng: 77.6408 },
  { label: 'MG Road Metro', address: 'MG Road Metro Station, Bangalore', lat: 12.9756, lng: 77.6066 },
  { label: 'Koramangala 4th Block', address: 'Koramangala 4th Block, Bangalore', lat: 12.9352, lng: 77.6245 },
  { label: 'Manyata Tech Park', address: 'Manyata Tech Park, Nagavara, Bangalore', lat: 13.0458, lng: 77.6203 },
  { label: 'Kempegowda Airport (BLR)', address: 'Kempegowda International Airport (BLR), Bangalore', lat: 13.1986, lng: 77.7066 },
  { label: 'Whitefield ITPL', address: 'ITPL Main Rd, Whitefield, Bangalore', lat: 12.9855, lng: 77.7364 },
  { label: 'Majestic Terminal', address: 'Kempegowda Bus Station (Majestic), Bangalore', lat: 12.9767, lng: 77.5713 },
  { label: 'Electronic City', address: 'Electronic City Phase 1, Bangalore', lat: 12.8452, lng: 77.6602 },
  { label: 'HSR Layout', address: 'HSR Layout Sector 2, Bangalore', lat: 12.9121, lng: 77.6446 },
  { label: 'Jayanagar 4th Block', address: 'Jayanagar 4th Block, Bangalore', lat: 12.9250, lng: 77.5938 },
  { label: 'Marathahalli', address: 'Marathahalli Bridge, Bangalore', lat: 12.9592, lng: 77.6974 },
  { label: 'Hebbal Flyover', address: 'Hebbal Flyover, Bangalore', lat: 13.0358, lng: 77.5970 },
  { label: 'Silk Board', address: 'Silk Board Junction, Bangalore', lat: 12.9177, lng: 77.6238 },
  { label: 'Yelahanka', address: 'Yelahanka New Town, Bangalore', lat: 13.1007, lng: 77.5963 },
];

export const resolveBangaloreLocation = (inputAddress, fallback = BANGALORE_CENTER) => {
  const q = (inputAddress || '').trim().toLowerCase();
  if (!q) return { address: inputAddress, lat: fallback.lat, lng: fallback.lng };

  const match = CITY_LOCATIONS.find(
    (loc) =>
      loc.address.toLowerCase().includes(q) ||
      loc.label.toLowerCase().includes(q) ||
      q.includes(loc.label.toLowerCase().split(' ')[0])
  );
  if (match) {
    return { address: inputAddress, lat: match.lat, lng: match.lng };
  }
  return { address: inputAddress, lat: fallback.lat, lng: fallback.lng };
};

export const BANGALORE_ZONES = [
  {
    name: 'Cubbon Park',
    kind: 'park',
    coords: [
      [12.9798, 77.5902],
      [12.9792, 77.5988],
      [12.9722, 77.5985],
      [12.9726, 77.5892],
    ],
  },
  {
    name: 'Lalbagh Botanical Garden',
    kind: 'park',
    coords: [
      [12.9532, 77.5818],
      [12.9534, 77.5908],
      [12.9458, 77.5912],
      [12.9462, 77.5812],
    ],
  },
  {
    name: 'Ulsoor Lake',
    kind: 'lake',
    coords: [
      [12.9862, 77.6184],
      [12.9854, 77.6248],
      [12.9788, 77.6242],
      [12.9795, 77.6176],
    ],
  },
  {
    name: 'Sankey Tank',
    kind: 'lake',
    coords: [
      [13.0114, 77.5718],
      [13.0112, 77.5768],
      [13.0068, 77.5765],
      [13.0072, 77.5712],
    ],
  },
  {
    name: 'Vidhana Soudha Complex',
    kind: 'building',
    coords: [
      [12.9804, 77.5895],
      [12.9804, 77.5924],
      [12.9787, 77.5924],
      [12.9787, 77.5895],
    ],
  },
  {
    name: 'UB City & Vittal Mallya Towers',
    kind: 'building',
    coords: [
      [12.9724, 77.5948],
      [12.9724, 77.5974],
      [12.9706, 77.5974],
      [12.9706, 77.5948],
    ],
  },
  {
    name: 'Bagmane Tech Park',
    kind: 'building',
    coords: [
      [12.9822, 77.6596],
      [12.9822, 77.6652],
      [12.9776, 77.6652],
      [12.9776, 77.6596],
    ],
  },
  {
    name: 'Manyata Tech Park Campus',
    kind: 'building',
    coords: [
      [13.0488, 77.6178],
      [13.0488, 77.6246],
      [13.0428, 77.6246],
      [13.0428, 77.6178],
    ],
  },
  {
    name: 'Whitefield ITPL Campus',
    kind: 'building',
    coords: [
      [12.9882, 77.7336],
      [12.9882, 77.7398],
      [12.9832, 77.7398],
      [12.9832, 77.7336],
    ],
  },
];

export const BANGALORE_LANDMARKS = [
  { label: 'Vidhana Soudha', address: 'Vidhana Soudha, Ambedkar Veedhi, Bangalore', kind: 'heritage', lat: 12.9796, lng: 77.5912 },
  { label: 'UB City Tower', address: 'UB City, Vittal Mallya Rd, Bangalore', kind: 'building', lat: 12.9716, lng: 77.5961 },
  { label: 'Bagmane Tech Park', address: 'Bagmane Tech Park, CV Raman Nagar, Bangalore', kind: 'building', lat: 12.9799, lng: 77.6624 },
  { label: 'Embassy GolfLinks', address: 'Embassy GolfLinks Business Park, Domlur, Bangalore', kind: 'building', lat: 12.9498, lng: 77.6431 },
  { label: 'WTC Bangalore', address: 'World Trade Center, Rajajinagar, Bangalore', kind: 'building', lat: 13.0114, lng: 77.5549 },
  { label: 'Cubbon Park', address: 'Cubbon Park, Kasturba Rd, Bangalore', kind: 'park', lat: 12.9763, lng: 77.5929 },
  { label: 'Lalbagh Garden', address: 'Lalbagh Botanical Garden, Mavalli, Bangalore', kind: 'park', lat: 12.9507, lng: 77.5848 },
  { label: 'Ulsoor Lake', address: 'Ulsoor Lake, Halasuru, Bangalore', kind: 'lake', lat: 12.9825, lng: 77.6213 },
  { label: 'Orion Mall', address: 'Orion Mall, Brigade Gateway, Bangalore', kind: 'mall', lat: 13.0111, lng: 77.5545 },
  { label: 'Phoenix Marketcity', address: 'Phoenix Marketcity, Whitefield, Bangalore', kind: 'mall', lat: 12.9969, lng: 77.6970 },
  { label: 'Nexus Koramangala', address: 'Nexus Mall, Koramangala, Bangalore', kind: 'mall', lat: 12.9345, lng: 77.6113 },
  { label: 'Manipal Hospital', address: 'Manipal Hospital, Old Airport Rd, Bangalore', kind: 'hospital', lat: 12.9587, lng: 77.6489 },
  { label: 'St. Johns Hospital', address: 'St. Johns Medical College Hospital, Koramangala, Bangalore', kind: 'hospital', lat: 12.9296, lng: 77.6203 },
  { label: 'Indiranagar Metro', address: 'Indiranagar Metro Station, CMH Rd, Bangalore', kind: 'metro', lat: 12.9783, lng: 77.6386 },
  { label: 'Trinity Metro', address: 'Trinity Metro Station, MG Rd, Bangalore', kind: 'metro', lat: 12.9730, lng: 77.6171 },
  { label: 'M Chinnaswamy Stadium', address: 'M Chinnaswamy Stadium, MG Road, Bangalore', kind: 'heritage', lat: 12.9788, lng: 77.5996 },
];

export const VEHICLE_META = {
  bike: { name: 'RideNow Moto', tag: 'Fastest', seats: '1 Seat', accent: 'from-amber-400 to-orange-500' },
  auto: { name: 'Smart Auto', tag: 'Budget', seats: '3 Seats', accent: 'from-orange-400 to-amber-500' },
  mini: { name: 'RideNow Mini', tag: 'Popular', seats: '4 Seats', accent: 'from-orange-500 to-red-500' },
  sedan: { name: 'Prime Sedan', tag: 'Comfort', seats: '4 Seats', accent: 'from-amber-500 to-orange-600' },
  suv: { name: 'XL SUV', tag: 'Group', seats: '6 Seats', accent: 'from-orange-400 to-rose-500' },
};

export const POPULAR_BUS_ROUTES = [
  { origin: 'Bengaluru', destination: 'Mysuru' },
  { origin: 'Bengaluru', destination: 'Chennai' },
  { origin: 'Bengaluru', destination: 'Hyderabad' },
  { origin: 'Mumbai', destination: 'Pune' },
  { origin: 'Delhi', destination: 'Jaipur' },
];
