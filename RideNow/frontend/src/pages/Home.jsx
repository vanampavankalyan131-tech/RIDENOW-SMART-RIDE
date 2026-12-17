import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Car,
  Bus,
  Zap,
  ShieldCheck,
  ArrowRight,
  MapPin,
  Clock,
  Sparkles,
  Wallet,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Button from '../components/Button';
import Card from '../components/Card';
import Badge from '../components/Badge';
import { useAuth } from '../context/AuthContext';
import { CITY_LOCATIONS, POPULAR_BUS_ROUTES } from '../assets/presets';
import { rideService } from '../services/rideService';

const Home = () => {
  const { user, getHomeRouteForRole } = useAuth();
  const navigate = useNavigate();
  const [pickup, setPickup] = useState(CITY_LOCATIONS[0].address);
  const [dropoff, setDropoff] = useState(CITY_LOCATIONS[4].address);
  const [quickQuote, setQuickQuote] = useState(null);
  const [quoting, setQuoting] = useState(false);

  const handleQuickEstimate = async (e) => {
    e.preventDefault();
    setQuoting(true);
    try {
      const pLoc = CITY_LOCATIONS.find((l) => l.address === pickup) || { address: pickup };
      const dLoc = CITY_LOCATIONS.find((l) => l.address === dropoff) || { address: dropoff };
      const res = await rideService.estimateFares(pLoc, dLoc);
      setQuickQuote(res.data);
    } catch {
      setQuickQuote(null);
    } finally {
      setQuoting(false);
    }
  };

  return (
    <div className="min-h-screen bg-theme-home text-stone-100 flex flex-col">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800/70">
        <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-orange-500/15 blur-3xl pointer-events-none" />
        <div className="absolute top-12 right-0 h-96 w-96 rounded-full bg-orange-500/10 blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
          <div className="lg:col-span-7 space-y-6">
            <Badge variant="success" className="px-3 py-1">
              <Sparkles size={13} className="mr-1.5" />
              Unified Urban Mobility & Intercity Bus Platform
            </Badge>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08]">
              Smart City Rides &{' '}
              <span className="bg-gradient-to-r from-orange-400 via-amber-300 to-orange-400 bg-clip-text text-transparent">
                Express Bus Tickets
              </span>{' '}
              in One App.
            </h1>

            <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
              Hail instant bikes, autos, sedans, or SUVs with real-time Socket.IO dispatch,
              or reserve verified seats on electric & Volvo intercity coaches—powered by one
              seamless RideNow Wallet.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {user ? (
                <Button size="lg" onClick={() => navigate(getHomeRouteForRole(user.role))}>
                  Go to {user.role.charAt(0).toUpperCase() + user.role.slice(1)} Dashboard
                  <ArrowRight size={18} />
                </Button>
              ) : (
                <>
                  <Link to="/register">
                    <Button size="lg">
                      Start Riding Now
                      <ArrowRight size={18} />
                    </Button>
                  </Link>
                  <Link to="/login">
                    <Button variant="outline" size="lg">
                      Sign In / Demo Accounts
                    </Button>
                  </Link>
                </>
              )}
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-800/80 max-w-lg">
              <div>
                <p className="text-2xl font-extrabold text-orange-400">3 min</p>
                <p className="text-xs text-slate-400">Avg. city pickup ETA</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-orange-400">5 Tiers</p>
                <p className="text-xs text-slate-400">Bike to XL SUV fleet</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-amber-300">Live Seats</p>
                <p className="text-xs text-slate-400">Real-time bus deck map</p>
              </div>
            </div>
          </div>

          {/* Interactive Quick Fare Estimator Widget */}
          <div className="lg:col-span-5">
            <Card
              title="Instant Fare Estimator"
              subtitle="Preview live RideNow distance & pricing before you book"
            >
              <form onSubmit={handleQuickEstimate} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Pickup Location
                  </label>
                  <select
                    value={pickup}
                    onChange={(e) => setPickup(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 focus:ring-2 focus:ring-orange-500 focus:outline-none"
                  >
                    {CITY_LOCATIONS.map((loc) => (
                      <option key={loc.address} value={loc.address}>
                        {loc.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Drop-off Destination
                  </label>
                  <select
                    value={dropoff}
                    onChange={(e) => setDropoff(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 focus:ring-2 focus:ring-orange-500 focus:outline-none"
                  >
                    {CITY_LOCATIONS.map((loc) => (
                      <option key={loc.address} value={loc.address}>
                        {loc.label}
                      </option>
                    ))}
                  </select>
                </div>

                <Button type="submit" className="w-full" disabled={quoting}>
                  {quoting ? 'Calculating Route...' : 'Check Instant Fares'}
                </Button>
              </form>

              {quickQuote && (
                <div className="mt-5 pt-4 border-t border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Distance: {quickQuote.options[0]?.distanceKm} km</span>
                    <span>Est. Time: ~{quickQuote.options[0]?.durationMin} min</span>
                  </div>
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    {quickQuote.options.map((opt) => (
                      <div
                        key={opt.category}
                        className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-sm"
                      >
                        <div>
                          <p className="font-semibold text-slate-100">{opt.label}</p>
                          <p className="text-[11px] text-slate-400">
                            ETA {opt.etaMin}m · {opt.capacity} seats
                          </p>
                        </div>
                        <span className="font-extrabold text-orange-400">₹{opt.fare}</span>
                      </div>
                    ))}
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full"
                    onClick={() => navigate(user ? '/customer' : '/login')}
                  >
                    Book This Ride
                  </Button>
                </div>
              )}
            </Card>
          </div>
        </div>
      </section>

      {/* Popular Bus Corridors */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 w-full space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-100">
              Popular Intercity Bus Corridors
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Zero-convenience-fee seat selection on Electric Express & Volvo Multi-Axle fleets
            </p>
          </div>
          <Link to="/buses" className="text-sm font-semibold text-orange-400 hover:underline flex items-center gap-1">
            View all routes <ArrowRight size={15} />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {POPULAR_BUS_ROUTES.map((route) => (
            <button
              key={`${route.origin}-${route.destination}`}
              onClick={() =>
                navigate(
                  `/buses?origin=${encodeURIComponent(route.origin)}&destination=${encodeURIComponent(
                    route.destination
                  )}`
                )
              }
              className="glass-card p-4 rounded-2xl text-left hover:border-orange-500/40 transition-all group"
            >
              <div className="flex items-center justify-between text-orange-400 mb-2">
                <Bus size={18} />
                <ArrowRight
                  size={15}
                  className="opacity-60 group-hover:translate-x-1 transition-transform"
                />
              </div>
              <p className="text-sm font-bold text-slate-100">
                {route.origin} → {route.destination}
              </p>
              <p className="text-xs text-slate-400 mt-1">Daily express coaches</p>
            </button>
          ))}
        </div>
      </section>

      {/* Capabilities */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-20 w-full grid grid-cols-1 md:grid-cols-4 gap-5">
        <Card className="h-full">
          <Car className="text-orange-400 mb-3" size={24} />
          <h3 className="font-bold text-slate-100">Live Ride Dispatch</h3>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
            Real-time Socket.IO driver matching, 4-digit OTP pickup security, and live trip progress.
          </p>
        </Card>
        <Card className="h-full">
          <Bus className="text-orange-400 mb-3" size={24} />
          <h3 className="font-bold text-slate-100">Interactive Bus Decks</h3>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
            Pick exact seats in real time, enter passenger details, and get instant e-ticket codes.
          </p>
        </Card>
        <Card className="h-full">
          <Wallet className="text-amber-400 mb-3" size={24} />
          <h3 className="font-bold text-slate-100">Unified Smart Wallet</h3>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
            Top up once, pay for cabs or bus tickets seamlessly, and receive instant cancellation refunds.
          </p>
        </Card>
        <Card className="h-full">
          <ShieldCheck className="text-indigo-400 mb-3" size={24} />
          <h3 className="font-bold text-slate-100">Role-Based Consoles</h3>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
            Dedicated Customer, Driver Partner, and Fleet Admin dashboards backed by MongoDB & JWT.
          </p>
        </Card>
      </section>
    </div>
  );
};

export default Home;
