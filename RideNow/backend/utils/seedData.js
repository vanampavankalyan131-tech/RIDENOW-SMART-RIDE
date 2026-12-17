import dotenv from 'dotenv';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Driver from '../models/Driver.js';
import Vehicle from '../models/Vehicle.js';
import Bus from '../models/Bus.js';
import Ride from '../models/Ride.js';
import Booking from '../models/Booking.js';
import Payment from '../models/Payment.js';

dotenv.config();

export const seedDatabaseIfEmpty = async (force = false) => {
  const userCount = await User.countDocuments();
  const busCount = await Bus.countDocuments();

  if (!force && userCount > 0 && busCount > 0) {
    return;
  }

  if (force) {
    await Promise.all([
      Payment.deleteMany({}),
      Booking.deleteMany({}),
      Ride.deleteMany({}),
      Vehicle.deleteMany({}),
      Driver.deleteMany({}),
      Bus.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  console.log('Seeding RideNow demo database...');

  // 1. Create Demo Users (4 Customers, 6 Drivers including 2 Bike Drivers, 1 Admin)
  const customer1 = await User.create({
    name: 'Sneha Reddy',
    email: 'sneha.customer@ridenow.com',
    phone: '+91 98451 22334',
    password: 'password123',
    role: 'customer',
    walletBalance: 1850,
    savedLocations: [
      { label: 'Home', address: 'Indiranagar 100ft Rd, Bengaluru', lat: 12.9784, lng: 77.6408 },
      { label: 'Work', address: 'Manyata Tech Park, Nagavara', lat: 13.0458, lng: 77.6203 },
      { label: 'Airport', address: 'Kempegowda International Airport (BLR)', lat: 13.1986, lng: 77.7066 },
    ],
  });

  const extraCustomers = await Promise.all([
    User.create({
      name: 'Kabir Verma',
      email: 'kabir.customer@ridenow.com',
      phone: '+91 98452 33445',
      password: 'password123',
      role: 'customer',
      walletBalance: 920,
    }),
    User.create({
      name: 'Ananya Iyer',
      email: 'ananya.customer@ridenow.com',
      phone: '+91 98453 44556',
      password: 'password123',
      role: 'customer',
      walletBalance: 3400,
    }),
    User.create({
      name: 'Devansh Patel',
      email: 'devansh.customer@ridenow.com',
      phone: '+91 98454 55667',
      password: 'password123',
      role: 'customer',
      walletBalance: 1200,
    }),
  ]);
  const customer = customer1;

  const driverUser1 = await User.create({
    name: 'Vikram Nair',
    email: 'driver@ridenow.com',
    phone: '+91 98801 44556',
    password: 'password123',
    role: 'driver',
    walletBalance: 4200,
  });

  const driverUser2 = await User.create({
    name: 'Priya Menon',
    email: 'priya.driver@ridenow.com',
    phone: '+91 97400 77889',
    password: 'password123',
    role: 'driver',
    walletBalance: 3150,
  });

  const driverUser3 = await User.create({
    name: 'Arjun Gowda',
    email: 'arjun.driver@ridenow.com',
    phone: '+91 99012 66778',
    password: 'password123',
    role: 'driver',
    walletBalance: 2800,
  });

  const driverUser4 = await User.create({
    name: 'Karthik Hegde',
    email: 'karthik.driver@ridenow.com',
    phone: '+91 96111 88990',
    password: 'password123',
    role: 'driver',
    walletBalance: 1950,
  });

  const driverUser5 = await User.create({
    name: 'Siddharth Rao',
    email: 'siddharth.bike@ridenow.com',
    phone: '+91 98440 31122',
    password: 'password123',
    role: 'driver',
    walletBalance: 1650,
  });

  const driverUser6 = await User.create({
    name: 'Neha Kapoor',
    email: 'neha.bike@ridenow.com',
    phone: '+91 99160 55432',
    password: 'password123',
    role: 'driver',
    walletBalance: 1420,
  });

  const admin = await User.create({
    name: 'Rohan Kulkarni',
    email: 'admin@ridenow.com',
    phone: '+91 99000 00001',
    password: 'password123',
    role: 'admin',
    walletBalance: 10000,
  });

  // 2. Create 4 Drivers & Vehicles
  const driver1 = await Driver.create({
    user: driverUser1._id,
    licenseNumber: 'KA01-2021-0094821',
    isVerified: true,
    isAvailable: true,
    currentLocation: { address: 'MG Road Metro Station, Bengaluru', lat: 12.9756, lng: 77.6066 },
    rating: 4.9,
    totalRides: 142,
    totalEarnings: 48650,
  });

  const vehicle1 = await Vehicle.create({
    driver: driver1._id,
    category: 'sedan',
    make: 'Honda',
    model: 'City e:HEV',
    year: 2024,
    color: 'Obsidian Blue',
    plateNumber: 'KA01MN4829',
    capacity: 4,
  });

  driver1.vehicle = vehicle1._id;
  await driver1.save();

  const driver2 = await Driver.create({
    user: driverUser2._id,
    licenseNumber: 'KA05-2022-0038192',
    isVerified: true,
    isAvailable: true,
    currentLocation: { address: 'Koramangala 4th Block, Bengaluru', lat: 12.9352, lng: 77.6245 },
    rating: 4.8,
    totalRides: 89,
    totalEarnings: 27400,
  });

  const vehicle2 = await Vehicle.create({
    driver: driver2._id,
    category: 'mini',
    make: 'Tata',
    model: 'Tiago EV',
    year: 2025,
    color: 'Teal Mist',
    plateNumber: 'KA05EV1092',
    capacity: 4,
  });

  driver2.vehicle = vehicle2._id;
  await driver2.save();

  const driver3 = await Driver.create({
    user: driverUser3._id,
    licenseNumber: 'KA03-2023-0071245',
    isVerified: true,
    isAvailable: true,
    currentLocation: { address: 'Indiranagar 100ft Rd, Bengaluru', lat: 12.9784, lng: 77.6408 },
    rating: 4.7,
    totalRides: 64,
    totalEarnings: 31200,
  });

  const vehicle3 = await Vehicle.create({
    driver: driver3._id,
    category: 'suv',
    make: 'Toyota',
    model: 'Innova Hycross',
    year: 2025,
    color: 'Pearl White',
    plateNumber: 'KA03XY9014',
    capacity: 6,
  });

  driver3.vehicle = vehicle3._id;
  await driver3.save();

  const driver4 = await Driver.create({
    user: driverUser4._id,
    licenseNumber: 'KA04-2024-0055910',
    isVerified: true,
    isAvailable: true,
    currentLocation: { address: 'Whitefield ITPL, Bengaluru', lat: 12.9855, lng: 77.7364 },
    rating: 4.6,
    totalRides: 12,
    totalEarnings: 4200,
  });

  const vehicle4 = await Vehicle.create({
    driver: driver4._id,
    category: 'auto',
    make: 'Bajaj',
    model: 'RE Electric',
    year: 2025,
    color: 'Emerald Green',
    plateNumber: 'KA04AE3318',
    capacity: 3,
  });

  driver4.vehicle = vehicle4._id;
  await driver4.save();

  const driver5 = await Driver.create({
    user: driverUser5._id,
    licenseNumber: 'KA02-2023-0064120',
    isVerified: true,
    isAvailable: true,
    currentLocation: { address: 'Indiranagar 100ft Rd, Bengaluru', lat: 12.9784, lng: 77.6408 },
    rating: 4.9,
    totalRides: 118,
    totalEarnings: 19800,
  });

  const vehicle5 = await Vehicle.create({
    driver: driver5._id,
    category: 'bike',
    make: 'Ather',
    model: '450X Pro',
    year: 2025,
    color: 'Space Grey',
    plateNumber: 'KA02EV4501',
    capacity: 1,
  });

  driver5.vehicle = vehicle5._id;
  await driver5.save();

  const driver6 = await Driver.create({
    user: driverUser6._id,
    licenseNumber: 'KA01-2024-0082914',
    isVerified: true,
    isAvailable: true,
    currentLocation: { address: 'HSR Layout Sector 2, Bengaluru', lat: 12.9121, lng: 77.6446 },
    rating: 4.8,
    totalRides: 76,
    totalEarnings: 13450,
  });

  const vehicle6 = await Vehicle.create({
    driver: driver6._id,
    category: 'bike',
    make: 'TVS',
    model: 'Raider 125',
    year: 2024,
    color: 'Striking Red',
    plateNumber: 'KA01BK7721',
    capacity: 1,
  });

  driver6.vehicle = vehicle6._id;
  await driver6.save();

  void extraCustomers;

  // 3. Create Buses
  const buses = await Bus.insertMany([
    {
      operatorName: 'RideNow Express Electric',
      busNumber: 'RN-EXP-101',
      busType: 'Electric Express',
      route: {
        origin: 'Bengaluru',
        destination: 'Mysuru',
        stops: ['Majestic Terminal', 'Kengeri Hub', 'Mandya Bypass', 'Mysuru Central'],
      },
      departureTime: '06:30 AM',
      arrivalTime: '09:30 AM',
      duration: '3h 00m',
      pricePerSeat: 380,
      totalSeats: 32,
      amenities: ['Wi-Fi', 'USB-C Charging', 'Live GPS', 'AC', 'Water Bottle'],
      rating: 4.9,
    },
    {
      operatorName: 'RideNow Starline Volvo',
      busNumber: 'RN-VLV-204',
      busType: 'Volvo Multi-Axle',
      route: {
        origin: 'Bengaluru',
        destination: 'Chennai',
        stops: ['Silk Board', 'Electronic City', 'Vellore', 'Koyambedu Terminal'],
      },
      departureTime: '10:15 PM',
      arrivalTime: '05:00 AM',
      duration: '6h 45m',
      pricePerSeat: 890,
      totalSeats: 36,
      amenities: ['Recliner Seats', 'Blanket', 'Wi-Fi', 'Reading Light', 'AC'],
      rating: 4.8,
    },
    {
      operatorName: 'RideNow NightCruiser',
      busNumber: 'RN-SLP-309',
      busType: 'AC Sleeper',
      route: {
        origin: 'Bengaluru',
        destination: 'Hyderabad',
        stops: ['Hebbal Flyover', 'Yelahanka', 'Kurnool', 'Gachibowli', 'MGBS'],
      },
      departureTime: '09:30 PM',
      arrivalTime: '06:15 AM',
      duration: '8h 45m',
      pricePerSeat: 1250,
      totalSeats: 32,
      amenities: ['Sleeper Berths', 'Privacy Curtain', 'Wi-Fi', 'Charging Port', 'AC'],
      rating: 4.7,
    },
    {
      operatorName: 'Deccan Rapid Transit',
      busNumber: 'RN-DRT-412',
      busType: 'Electric Express',
      route: {
        origin: 'Mumbai',
        destination: 'Pune',
        stops: ['Dadar East', 'Vashi Plaza', 'Lonavala', 'Wakad', 'Shivajinagar'],
      },
      departureTime: '07:00 AM',
      arrivalTime: '10:30 AM',
      duration: '3h 30m',
      pricePerSeat: 450,
      totalSeats: 32,
      amenities: ['Wi-Fi', 'Live Tracking', 'AC', 'Expressway Tolls Included'],
      rating: 4.8,
    },
    {
      operatorName: 'Royal Rajasthan Coaches',
      busNumber: 'RN-RRC-515',
      busType: 'Volvo Multi-Axle',
      route: {
        origin: 'Delhi',
        destination: 'Jaipur',
        stops: ['Kashmere Gate', 'IFFCO Chowk Gurugram', 'Neemrana', 'Sindhi Camp'],
      },
      departureTime: '08:00 AM',
      arrivalTime: '01:15 PM',
      duration: '5h 15m',
      pricePerSeat: 680,
      totalSeats: 36,
      amenities: ['Wi-Fi', 'Snacks', 'USB Charging', 'AC'],
      rating: 4.6,
    },
    {
      operatorName: 'RideNow Metro Shuttle',
      busNumber: 'RN-AIR-608',
      busType: 'AC Seater',
      route: {
        origin: 'Bengaluru',
        destination: 'Mysuru',
        stops: ['Indiranagar', 'Koramangala', 'Banashankari', 'Mysuru Palace Gate'],
      },
      departureTime: '02:00 PM',
      arrivalTime: '05:15 PM',
      duration: '3h 15m',
      pricePerSeat: 340,
      totalSeats: 32,
      amenities: ['AC', 'Luggage Bay', 'Live GPS'],
      rating: 4.5,
    },
  ]);

  // 4. Create Sample Completed Rides (Sedan + Bike rides) & Payments
  const completedRide = await Ride.create({
    customer: customer._id,
    driver: driver1._id,
    vehicle: vehicle1._id,
    vehicleCategory: 'sedan',
    pickup: { address: 'Indiranagar 100ft Rd, Bengaluru', lat: 12.9784, lng: 77.6408 },
    dropoff: { address: 'Manyata Tech Park, Nagavara', lat: 13.0458, lng: 77.6203 },
    distanceKm: 11.4,
    durationMin: 28,
    fare: 326,
    surgeMultiplier: 1.0,
    status: 'completed',
    otp: '4821',
    paymentMethod: 'wallet',
    paymentStatus: 'paid',
    rating: 5,
    feedback: 'Smooth hybrid sedan ride and super punctual pickup!',
  });

  const bikeRide1 = await Ride.create({
    customer: customer._id,
    driver: driver5._id,
    vehicle: vehicle5._id,
    vehicleCategory: 'bike',
    pickup: { address: 'Indiranagar 100ft Rd, Bengaluru', lat: 12.9784, lng: 77.6408 },
    dropoff: { address: 'MG Road Metro Station, Bengaluru', lat: 12.9756, lng: 77.6066 },
    distanceKm: 4.6,
    durationMin: 9,
    fare: 66,
    surgeMultiplier: 1.0,
    status: 'completed',
    otp: '7319',
    paymentMethod: 'upi',
    paymentStatus: 'paid',
    rating: 5,
    feedback: 'Super fast electric bike ride through traffic!',
  });

  const bikeRide2 = await Ride.create({
    customer: extraCustomers[0]._id,
    driver: driver6._id,
    vehicle: vehicle6._id,
    vehicleCategory: 'bike',
    pickup: { address: 'Koramangala 4th Block, Bengaluru', lat: 12.9352, lng: 77.6245 },
    dropoff: { address: 'MG Road Metro Station, Bengaluru', lat: 12.9756, lng: 77.6066 },
    distanceKm: 6.1,
    durationMin: 12,
    fare: 81,
    surgeMultiplier: 1.0,
    status: 'completed',
    otp: '9042',
    paymentMethod: 'wallet',
    paymentStatus: 'paid',
    rating: 5,
    feedback: 'Helmet provided and very punctual bike rider!',
  });

  await Payment.insertMany([
    {
      user: customer._id,
      bookingType: 'ride',
      ride: completedRide._id,
      amount: 326,
      method: 'wallet',
      status: 'paid',
      description: 'Prime Sedan Ride: Indiranagar to Manyata Tech Park',
    },
    {
      user: customer._id,
      bookingType: 'ride',
      ride: bikeRide1._id,
      amount: 66,
      method: 'upi',
      status: 'paid',
      description: 'RideNow Moto (Bike): Indiranagar to MG Road Metro',
    },
    {
      user: extraCustomers[0]._id,
      bookingType: 'ride',
      ride: bikeRide2._id,
      amount: 81,
      method: 'wallet',
      status: 'paid',
      description: 'RideNow Moto (Bike): Koramangala to MG Road Metro',
    },
  ]);

  // 5. Create Sample Bus Booking & Payment
  const today = new Date().toISOString().split('T')[0];
  const sampleBooking = await Booking.create({
    user: customer._id,
    bus: buses[0]._id,
    journeyDate: today,
    seats: [
      { seatNumber: 'A1', passengerName: 'Sneha Reddy', passengerAge: 26, passengerGender: 'Female' },
      { seatNumber: 'A2', passengerName: 'Meera Reddy', passengerAge: 24, passengerGender: 'Female' },
    ],
    boardingPoint: 'Majestic Terminal',
    droppingPoint: 'Mysuru Central',
    totalAmount: buses[0].pricePerSeat * 2,
    status: 'confirmed',
    paymentMethod: 'upi',
    paymentStatus: 'paid',
  });

  await Payment.create({
    user: customer._id,
    bookingType: 'bus',
    busBooking: sampleBooking._id,
    amount: buses[0].pricePerSeat * 2,
    method: 'upi',
    status: 'paid',
    description: `Bus Ticket ${buses[0].busNumber} (${buses[0].route.origin} → ${buses[0].route.destination})`,
  });

  console.log('RideNow demo seed complete.');
};

// Allow running directly via `node utils/seedData.js`
if (process.argv[1] && process.argv[1].endsWith('seedData.js')) {
  connectDB()
    .then(() => seedDatabaseIfEmpty(true))
    .then(() => {
      console.log('Seed script finished.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}
