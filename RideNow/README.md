# RideNow SmartRide

Unified full-stack **MERN + Socket.IO** mobility platform combining **real-time city ride-hailing** (Bike, Auto, Mini, Sedan, SUV) and **intercity express bus seat booking** with a shared RideNow Wallet.

## Project Structure

```text
RideNow/
├── frontend/                  # React 18 + Vite + Tailwind CSS + Socket.IO Client
│   ├── public/
│   ├── src/
│   │   ├── assets/            # Route & location presets, vehicle metadata
│   │   ├── components/        # Reusable UI, Navbar, LiveRoutePreview, SeatMap
│   │   ├── context/           # AuthContext (JWT, Wallet, Role routing)
│   │   ├── hooks/             # useSocket, useDebounce
│   │   ├── pages/             # Home, Login, Register, RiderDashboard, DriverDashboard, BusBooking, AdminDashboard
│   │   ├── services/          # Axios API clients
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   └── vite.config.js
├── backend/                   # Node.js + Express + MongoDB + Socket.IO
│   ├── config/db.js
│   ├── models/                # User, Driver, Vehicle, Ride, Bus, Booking, Payment
│   ├── controllers/           # Auth, Ride, Driver, Bus, Admin, Payment
│   ├── routes/
│   ├── middleware/            # JWT protect & role-based authorize
│   ├── utils/                 # fareCalculator, generateToken, seedData
│   ├── sockets/               # Real-time ride dispatch & bus seat sync
│   ├── server.js
│   ├── package.json
│   ├── .env
│   └── .env.example
├── .gitignore
└── README.md
```

## Quick Start

### 1. Backend Setup
```bash
cd RideNow/backend
npm install
npm run dev
```
> On first startup, `seedDatabaseIfEmpty()` automatically seeds demo users, drivers, vehicles, buses, rides, and bookings into `mongodb://localhost:27017/ridenow`. You can also reset/re-seed anytime with `npm run seed`.

### 2. Frontend Setup
```bash
cd RideNow/frontend
npm install
npm run dev
```

## Demo Accounts (Password: `password123`)
- **Customer:** `sneha.customer@ridenow.com`
- **Driver Partner (Sedan):** `driver@ridenow.com`
- **Bike Driver Partner:** `siddharth.bike@ridenow.com`
- **Admin:** `admin@ridenow.com`
