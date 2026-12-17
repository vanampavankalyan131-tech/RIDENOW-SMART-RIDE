import React, { useEffect, useMemo, useState } from 'react';
import {
  MapPin,
  Navigation,
  Wallet,
  Star,
  Clock,
  CheckCircle2,
  XCircle,
  Plus,
  Car,
  Shield,
  CreditCard,
  RefreshCw,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Input from '../components/Input';
import Modal from '../components/Modal';
import LiveRoutePreview from '../components/LiveRoutePreview';
import { VehicleIcon } from '../components/VehicleIcon';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../hooks/useSocket';
import { rideService } from '../services/rideService';
import api from '../services/api';
import { CITY_LOCATIONS, VEHICLE_META, resolveBangaloreLocation } from '../assets/presets';

const STATUS_BADGE = {
  requested: { label: 'Finding Driver...', variant: 'warning' },
  accepted: { label: 'Driver Assigned', variant: 'info' },
  arriving: { label: 'Driver Arriving', variant: 'primary' },
  in_progress: { label: 'Trip In Progress', variant: 'success' },
  completed: { label: 'Completed', variant: 'success' },
  cancelled: { label: 'Cancelled', variant: 'danger' },
};

const RiderDashboard = () => {
  const { user, refreshUser, topupWallet } = useAuth();
  const [pickup, setPickup] = useState(CITY_LOCATIONS[0]);
  const [dropoff, setDropoff] = useState(CITY_LOCATIONS[3]);
  const [fareOptions, setFareOptions] = useState([]);
  const [surge, setSurge] = useState(1);
  const [selectedCategory, setSelectedCategory] = useState('mini');
  const [paymentMethod, setPaymentMethod] = useState('wallet');

  const [rides, setRides] = useState([]);
  const [payments, setPayments] = useState([]);
  const [availableDrivers, setAvailableDrivers] = useState([]);
  const [activeTab, setActiveTab] = useState('book');
  const [loadingEstimate, setLoadingEstimate] = useState(false);
  const [bookingBusy, setBookingBusy] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState({ type: '', text: '' });

  // Wallet modal
  const [walletOpen, setWalletOpen] = useState(false);
  const [topupAmount, setTopupAmount] = useState('500');

  // Rating modal
  const [ratingRide, setRatingRide] = useState(null);
  const [stars, setStars] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [otpSecondsLeft, setOtpSecondsLeft] = useState(0);
  const [refreshingOtp, setRefreshingOtp] = useState(false);
  const [liveDriverLocation, setLiveDriverLocation] = useState(null);
  const [bookingConfirmedAnim, setBookingConfirmedAnim] = useState(false);
  const [changingDest, setChangingDest] = useState(false);
  const [newDropoffAddr, setNewDropoffAddr] = useState('');
  const [mapSelectMode, setMapSelectMode] = useState('dropoff');

  const activeRide = useMemo(
    () =>
      rides.find((r) =>
        ['requested', 'accepted', 'arriving', 'in_progress'].includes(r.status)
      ),
    [rides]
  );

  useEffect(() => {
    if (!activeRide?.otpExpiresAt) {
      setOtpSecondsLeft(0);
      return;
    }
    const updateTimer = () => {
      const diff = Math.max(
        0,
        Math.ceil((new Date(activeRide.otpExpiresAt).getTime() - Date.now()) / 1000)
      );
      setOtpSecondsLeft(diff);
    };
    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [activeRide?.otpExpiresAt, activeRide?.otp]);

  const loadData = async () => {
    try {
      const [ridesRes, payRes, drvRes] = await Promise.all([
        rideService.getMyRides(),
        api.get('/payments/my').then((r) => r.data),
        rideService.getAvailableDrivers(),
      ]);
      setRides(ridesRes.data || []);
      setPayments(payRes.data || []);
      setAvailableDrivers(drvRes.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchEstimate = async (p = pickup, d = dropoff) => {
    if (!p?.address || !d?.address) return;
    setLoadingEstimate(true);
    try {
      const res = await rideService.estimateFares(p, d);
      setFareOptions(res.data.options || []);
      setSurge(res.data.surgeMultiplier || 1);
    } catch {
      setFareOptions([]);
    } finally {
      setLoadingEstimate(false);
    }
  };

  useEffect(() => {
    loadData();
    fetchEstimate();

    // Refresh customer ride history every 5 seconds
    const interval = setInterval(() => {
      loadData();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const socketRef = useSocket(user, {
    'ride:accepted': (updatedRide) => {
      setRides((prev) => {
        const exists = prev.some((r) => r._id === updatedRide._id);
        return exists
          ? prev.map((r) => (r._id === updatedRide._id ? updatedRide : r))
          : [updatedRide, ...prev];
      });
      if (updatedRide.driver?.currentLocation) {
        setLiveDriverLocation(updatedRide.driver.currentLocation);
      }
      setFeedbackMsg({
        type: 'success',
        text: `Driver ${updatedRide.driver?.user?.name || ''} accepted your ride!`,
      });
    },
    'ride:status': (updatedRide) => {
      setRides((prev) => {
        const exists = prev.some((r) => r._id === updatedRide._id);
        if (exists) {
          return prev.map((r) => (r._id === updatedRide._id ? updatedRide : r));
        }
        return [updatedRide, ...prev];
      });
      if (updatedRide.status === 'completed') {
        setLiveDriverLocation(null);
        refreshUser();
        loadData();
        setRatingRide(updatedRide);
      }
    },
    'driver:location': (payload) => {
      if (payload?.location && (!activeRide || payload.rideId === activeRide._id)) {
        setLiveDriverLocation(payload.location);
      }
    },
  });

  useEffect(() => {
    if (activeRide?._id && socketRef.current) {
      socketRef.current.emit('join:ride', activeRide._id);
    }
  }, [activeRide?._id]);

  const handleRequestRide = async () => {
    setFeedbackMsg({ type: '', text: '' });
    setBookingBusy(true);
    try {
      const res = await rideService.requestRide({
        pickup,
        dropoff,
        vehicleCategory: selectedCategory,
        paymentMethod,
      });
      setRides((prev) => [res.data, ...prev]);
      setLiveDriverLocation(null);
      setBookingConfirmedAnim(true);
      setTimeout(() => setBookingConfirmedAnim(false), 3200);
      setFeedbackMsg({
        type: 'success',
        text: 'Ride booked! Finding your driver nearby...',
      });
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text: err.response?.data?.message || 'Could not request ride',
      });
    } finally {
      setBookingBusy(false);
    }
  };

  const handleCancelRide = async (rideId) => {
    try {
      const res = await rideService.cancelRide(rideId);
      setRides((prev) => prev.map((r) => (r._id === rideId ? res.data : r)));
      setFeedbackMsg({ type: 'success', text: 'Ride cancelled.' });
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text: err.response?.data?.message || 'Could not cancel ride',
      });
    }
  };

  const handleRefreshOtp = async (rideId) => {
    setRefreshingOtp(true);
    try {
      const res = await rideService.refreshOtp(rideId);
      setRides((prev) => prev.map((r) => (r._id === rideId ? res.data : r)));
      setFeedbackMsg({
        type: 'success',
        text: res.message || 'New 4-digit OTP generated (valid for 30 seconds).',
      });
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text: err.response?.data?.message || 'Could not refresh OTP',
      });
    } finally {
      setRefreshingOtp(false);
    }
  };

  const handleUpdateDestination = async (loc) => {
    if (!activeRide || !loc?.address) return;
    try {
      const res = await rideService.updateDestination(activeRide._id, loc);
      setRides((prev) => prev.map((r) => (r._id === activeRide._id ? res.data : r)));
      setChangingDest(false);
      setNewDropoffAddr('');
      setFeedbackMsg({ type: 'success', text: res.message || 'Destination updated!' });
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text: err.response?.data?.message || 'Could not update destination',
      });
    }
  };

  const handleTopup = async (e) => {
    e.preventDefault();
    try {
      const res = await topupWallet(Number(topupAmount), 'upi');
      setWalletOpen(false);
      loadData();
      setFeedbackMsg({ type: 'success', text: res.message });
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text: err.response?.data?.message || 'Top-up failed',
      });
    }
  };

  const handleRateSubmit = async (e) => {
    e.preventDefault();
    if (!ratingRide) return;
    try {
      await rideService.rateRide(ratingRide._id, stars, reviewText);
      setRatingRide(null);
      setReviewText('');
      loadData();
      setFeedbackMsg({ type: 'success', text: 'Thanks for rating your ride!' });
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text: err.response?.data?.message || 'Rating failed',
      });
    }
  };

  const selectedOption = fareOptions.find((o) => o.category === selectedCategory);

  return (
    <div className="min-h-screen bg-theme-customer text-stone-100">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Customer Command Center
            </h1>
            <p className="text-sm text-slate-400">
              Welcome back, {user?.name}. Book city rides or manage your RideNow Wallet.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5 px-4 py-2 rounded-xl glass-card">
              <Wallet size={18} className="text-orange-400" />
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-400">
                  Wallet Balance
                </p>
                <p className="text-sm font-extrabold text-orange-300">
                  ₹{Number(user?.walletBalance || 0).toLocaleString()}
                </p>
              </div>
              <Button size="sm" variant="secondary" onClick={() => setWalletOpen(true)}>
                <Plus size={14} /> Add Money
              </Button>
            </div>
          </div>
        </div>

        {/* Feedback Alert */}
        {feedbackMsg.text && (
          <div
            className={`px-4 py-3 rounded-xl text-sm border flex items-center justify-between ${
              feedbackMsg.type === 'error'
                ? 'bg-red-500/10 border-red-500/30 text-red-300'
                : 'bg-orange-500/10 border-orange-500/30 text-orange-300'
            }`}
          >
            <span>{feedbackMsg.text}</span>
            <button
              onClick={() => setFeedbackMsg({ type: '', text: '' })}
              className="text-xs underline ml-4"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Active Ride Live Tracker */}
        {activeRide && (
          <Card
            title="Live Active Ride"
            subtitle={`Ride ID: ${activeRide._id.slice(-6).toUpperCase()} · ${activeRide.vehicleCategory?.toUpperCase()}`}
            action={
              <div className="flex items-center gap-2">
                {bookingConfirmedAnim && (
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-orange-500/20 text-orange-300 border border-orange-400/40 animate-success-pop">
                    Booking Confirmed!
                  </span>
                )}
                <Badge variant={STATUS_BADGE[activeRide.status]?.variant || 'info'}>
                  {STATUS_BADGE[activeRide.status]?.label || activeRide.status}
                </Badge>
              </div>
            }
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7">
                <LiveRoutePreview
                  pickup={activeRide.pickup}
                  dropoff={activeRide.dropoff}
                  driverLocation={liveDriverLocation || activeRide.driver?.currentLocation}
                  vehicleCategory={activeRide.vehicleCategory}
                  status={activeRide.status}
                  distanceKm={activeRide.distanceKm}
                  durationMin={activeRide.durationMin}
                />
              </div>

              <div className="lg:col-span-5 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] uppercase text-slate-400 font-semibold">
                        Pickup OTP PIN
                      </p>
                      {['requested', 'accepted', 'arriving'].includes(activeRide.status) && (
                        <button
                          type="button"
                          disabled={refreshingOtp}
                          onClick={() => handleRefreshOtp(activeRide._id)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-300 hover:text-orange-200 disabled:opacity-50"
                        >
                          <RefreshCw size={11} className={refreshingOtp ? 'animate-spin' : ''} />
                          New PIN
                        </button>
                      )}
                    </div>
                    <p className="text-2xl font-extrabold tracking-widest text-orange-400">
                      {activeRide.otp}
                    </p>
                    {['requested', 'accepted', 'arriving'].includes(activeRide.status) && (
                      <p
                        className={`text-[11px] font-medium ${
                          otpSecondsLeft > 0 ? 'text-orange-300' : 'text-red-400'
                        }`}
                      >
                        {otpSecondsLeft > 0
                          ? `Valid for ${otpSecondsLeft}s`
                          : 'OTP expired (30s limit) — click New PIN'}
                      </p>
                    )}
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
                    <p className="text-[11px] uppercase text-slate-400 font-semibold">
                      Total Fare
                    </p>
                    <p className="text-2xl font-extrabold text-slate-100 mt-1">
                      ₹{activeRide.fare}
                    </p>
                  </div>
                </div>

                {activeRide.driver ? (
                  <div className="p-4 rounded-xl bg-slate-900/80 border border-orange-500/20 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-slate-100">
                        {activeRide.driver.user?.name}
                      </span>
                      <span className="text-xs text-amber-400 flex items-center gap-1">
                        <Star size={13} fill="currentColor" />
                        {activeRide.driver.rating}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      {activeRide.vehicle?.color} {activeRide.vehicle?.make}{' '}
                      {activeRide.vehicle?.model} ·{' '}
                      <span className="font-mono text-orange-300">
                        {activeRide.vehicle?.plateNumber}
                      </span>
                    </p>
                    <p className="text-xs text-slate-400">
                      Phone: {activeRide.driver.user?.phone}
                    </p>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 flex items-center gap-2.5">
                    <Shield size={16} className="shrink-0" />
                    <span>
                      Waiting for a verified nearby driver to accept your request...
                    </span>
                  </div>
                )}

                {['requested', 'accepted', 'arriving', 'in_progress'].includes(activeRide.status) && (
                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setChangingDest((v) => !v)}
                      className="text-xs font-semibold text-orange-300 hover:text-orange-200 underline"
                    >
                      {changingDest ? 'Close Destination Editor' : 'Change Destination'}
                    </button>
                    {changingDest && (
                      <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-700 space-y-2">
                        <div className="flex flex-wrap gap-1.5">
                          {CITY_LOCATIONS.map((loc) => (
                            <button
                              key={loc.label}
                              type="button"
                              onClick={() => handleUpdateDestination(loc)}
                              className="text-[11px] px-2 py-1 rounded-lg bg-slate-800 hover:bg-orange-500/20 text-slate-200 border border-slate-700"
                            >
                              {loc.label}
                            </button>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={newDropoffAddr}
                            onChange={(e) => setNewDropoffAddr(e.target.value)}
                            placeholder="Or type custom destination..."
                            className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100"
                          />
                          <Button
                            size="sm"
                            variant="cyan"
                            onClick={() =>
                              handleUpdateDestination(
                                resolveBangaloreLocation(newDropoffAddr)
                              )
                            }
                          >
                            Update
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {['requested', 'accepted', 'arriving'].includes(activeRide.status) && (
                  <Button
                    variant="danger"
                    size="sm"
                    className="w-full"
                    onClick={() => handleCancelRide(activeRide._id)}
                  >
                    <XCircle size={15} />
                    Cancel Ride
                  </Button>
                )}
              </div>
            </div>
          </Card>
        )}

        {/* Section Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          {[
            { id: 'book', label: 'Book a Ride' },
            { id: 'history', label: `Ride History (${rides.length})` },
            { id: 'payments', label: `Wallet & Payments (${payments.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                activeTab === tab.id
                  ? 'bg-orange-500/15 text-orange-300 border border-orange-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: BOOK RIDE */}
        {activeTab === 'book' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Route Picker */}
            <div className="lg:col-span-5 space-y-5">
              <Card title="Where in Bangalore?" subtitle="Pick Bangalore hubs below, type an area, or click pins on the map">
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                      Pickup Point
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={pickup.address}
                        onChange={(e) =>
                          setPickup(resolveBangaloreLocation(e.target.value))
                        }
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 focus:ring-2 focus:ring-orange-500 focus:outline-none"
                        placeholder="e.g. Indiranagar, MG Road, Koramangala..."
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {CITY_LOCATIONS.slice(0, 6).map((loc) => (
                        <button
                          key={loc.label}
                          type="button"
                          onClick={() => {
                            setPickup(loc);
                            fetchEstimate(loc, dropoff);
                          }}
                          className={`text-[11px] px-2.5 py-1 rounded-lg border transition-all ${
                            pickup.address === loc.address
                              ? 'bg-orange-500/20 border-orange-500/40 text-orange-300'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {loc.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                      Drop-off Destination
                    </label>
                    <input
                      type="text"
                      value={dropoff.address}
                      onChange={(e) =>
                        setDropoff(resolveBangaloreLocation(e.target.value))
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      placeholder="e.g. Whitefield, Electronic City, Airport..."
                    />
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {CITY_LOCATIONS.slice(4, 11).map((loc) => (
                        <button
                          key={loc.label}
                          type="button"
                          onClick={() => {
                            setDropoff(loc);
                            fetchEstimate(pickup, loc);
                          }}
                          className={`text-[11px] px-2.5 py-1 rounded-lg border transition-all ${
                            dropoff.address === loc.address
                              ? 'bg-orange-500/20 border-orange-500/40 text-orange-300'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {loc.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <Button
                    variant="secondary"
                    className="w-full"
                    onClick={() => fetchEstimate(pickup, dropoff)}
                    disabled={loadingEstimate}
                  >
                    {loadingEstimate ? 'Updating Fares...' : 'Recalculate Route & Fares'}
                  </Button>
                </div>
              </Card>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs px-1">
                  <span className="text-slate-400">Click any Bangalore map pin to set:</span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setMapSelectMode('pickup')}
                      className={`px-2.5 py-1 rounded-lg font-semibold border ${
                        mapSelectMode === 'pickup'
                          ? 'bg-orange-500/20 border-orange-400 text-orange-300'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      Pickup
                    </button>
                    <button
                      type="button"
                      onClick={() => setMapSelectMode('dropoff')}
                      className={`px-2.5 py-1 rounded-lg font-semibold border ${
                        mapSelectMode === 'dropoff'
                          ? 'bg-orange-500/20 border-orange-400 text-orange-300'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      Drop-off
                    </button>
                  </div>
                </div>
                <LiveRoutePreview
                  pickup={pickup}
                  dropoff={dropoff}
                  vehicleCategory={selectedCategory}
                  status="preview"
                  distanceKm={selectedOption?.distanceKm}
                  durationMin={selectedOption?.durationMin}
                  onSelectMapLocation={(hub) => {
                    if (mapSelectMode === 'pickup') {
                      setPickup(hub);
                      fetchEstimate(hub, dropoff);
                    } else {
                      setDropoff(hub);
                      fetchEstimate(pickup, hub);
                    }
                  }}
                />
              </div>
            </div>

            {/* Right: Vehicle Selection & Checkout */}
            <div className="lg:col-span-7">
              <Card
                title="Select Your Ride"
                subtitle="Transparent fares with zero hidden surcharges"
                action={
                  surge > 1 ? (
                    <Badge variant="warning">Peak Hour {surge}x</Badge>
                  ) : (
                    <Badge variant="success">Standard Rates</Badge>
                  )
                }
              >
                <div className="space-y-3">
                  {fareOptions.map((opt) => {
                    const meta = VEHICLE_META[opt.category] || {};
                    const isSelected = selectedCategory === opt.category;
                    return (
                      <button
                        key={opt.category}
                        type="button"
                        onClick={() => setSelectedCategory(opt.category)}
                        className={`w-full flex items-center justify-between p-4 rounded-2xl border text-left transition-all ${
                          isSelected
                            ? 'bg-orange-500/10 border-orange-500 shadow-lg shadow-orange-500/10'
                            : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-3.5">
                          <div
                            className={`h-12 w-12 rounded-xl bg-gradient-to-br ${
                              meta.accent || 'from-orange-500 to-amber-500'
                            } flex items-center justify-center text-slate-950 font-bold`}
                          >
                            <VehicleIcon
                              category={opt.category}
                              size={32}
                              animated={isSelected}
                            />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-100">
                                {opt.label}
                              </span>
                              <Badge variant="neutral">{meta.tag || opt.capacity + ' Seats'}</Badge>
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5">
                              {opt.description} · {opt.etaMin} min away
                            </p>
                          </div>
                        </div>

                        <div className="text-right">
                          <p className="text-lg font-extrabold text-orange-400">
                            ₹{opt.fare}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {opt.distanceKm} km
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-6 pt-5 border-t border-slate-800 space-y-4">
                  {/* Available Online Drivers for Selected Category */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Online {selectedCategory.toUpperCase()} Drivers (
                        {
                          availableDrivers.filter(
                            (d) => d.vehicle?.category === selectedCategory
                          ).length
                        }
                        )
                      </span>
                      <span className="text-[11px] text-orange-400">
                        Verified & Ready
                      </span>
                    </div>
                    {availableDrivers.filter(
                      (d) => d.vehicle?.category === selectedCategory
                    ).length === 0 ? (
                      <p className="text-xs text-slate-500 bg-slate-900/60 border border-slate-800 rounded-xl px-3 py-2">
                        Dispatching to nearest available verified partner in network.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {availableDrivers
                          .filter((d) => d.vehicle?.category === selectedCategory)
                          .map((drv) => (
                            <div
                              key={drv._id}
                              className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0">
                                <p className="font-bold text-slate-100 truncate">
                                  {drv.user?.name}
                                </p>
                                <p className="text-[11px] text-slate-400 truncate">
                                  {drv.vehicle?.make} {drv.vehicle?.model} ·{' '}
                                  <span className="font-mono text-orange-300">
                                    {drv.vehicle?.plateNumber}
                                  </span>
                                </p>
                              </div>
                              <div className="text-right shrink-0">
                                <p className="text-amber-400 font-semibold flex items-center justify-end gap-0.5">
                                  <Star size={11} fill="currentColor" /> {drv.rating}
                                </p>
                                <p className="text-[10px] text-slate-500">
                                  {drv.totalRides} rides
                                </p>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <CreditCard size={14} /> Payment Method
                    </span>
                    <div className="flex gap-2">
                      {['wallet', 'upi', 'card', 'cash'].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setPaymentMethod(m)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase border transition-all ${
                            paymentMethod === m
                              ? 'bg-orange-500/15 border-orange-400 text-orange-300'
                              : 'bg-slate-900 border-slate-800 text-slate-400'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>

                  <Button
                    size="lg"
                    className="w-full"
                    disabled={bookingBusy || Boolean(activeRide) || !selectedOption}
                    onClick={handleRequestRide}
                  >
                    {activeRide
                      ? 'Active Ride In Progress'
                      : bookingBusy
                      ? 'Dispatching Ride...'
                      : `Confirm ${selectedOption?.label || 'Ride'} · ₹${selectedOption?.fare || 0}`}
                  </Button>
                </div>
              </Card>
            </div>
          </div>
        )}

        {/* TAB 2: RIDE HISTORY */}
        {activeTab === 'history' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {rides.length === 0 ? (
              <Card className="md:col-span-2 text-center text-slate-400">
                No rides yet. Request your first RideNow trip above!
              </Card>
            ) : (
              rides.map((ride) => (
                <Card key={ride._id}>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <p className="text-xs text-slate-400">
                        {new Date(ride.createdAt).toLocaleString()}
                      </p>
                      <p className="text-sm font-bold text-slate-100 uppercase mt-0.5">
                        {ride.vehicleCategory} · ₹{ride.fare}
                      </p>
                    </div>
                    <Badge variant={STATUS_BADGE[ride.status]?.variant || 'neutral'}>
                      {ride.status.replace('_', ' ')}
                    </Badge>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-300 mb-4">
                    <p className="flex items-center gap-2">
                      <MapPin size={13} className="text-orange-400 shrink-0" />
                      {ride.pickup.address}
                    </p>
                    <p className="flex items-center gap-2">
                      <Navigation size={13} className="text-orange-400 shrink-0" />
                      {ride.dropoff.address}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-800 text-xs">
                    <span className="text-slate-400">
                      {ride.distanceKm} km · {ride.paymentMethod.toUpperCase()}
                    </span>
                    {ride.status === 'completed' && !ride.rating ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setRatingRide(ride)}
                      >
                        <Star size={13} /> Rate Driver
                      </Button>
                    ) : ride.rating ? (
                      <span className="text-amber-400 font-semibold flex items-center gap-1">
                        <Star size={13} fill="currentColor" /> {ride.rating}/5 Rated
                      </span>
                    ) : null}
                  </div>
                </Card>
              ))
            )}
          </div>
        )}

        {/* TAB 3: PAYMENTS */}
        {activeTab === 'payments' && (
          <Card title="Payment & Wallet Ledger">
            {payments.length === 0 ? (
              <p className="text-sm text-slate-400">No transactions recorded yet.</p>
            ) : (
              <div className="divide-y divide-slate-800">
                {payments.map((p) => (
                  <div
                    key={p._id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-100">
                        {p.description || p.bookingType}
                      </p>
                      <p className="text-xs text-slate-400 font-mono">
                        {p.transactionId} · {new Date(p.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge
                        variant={
                          p.status === 'paid'
                            ? 'success'
                            : p.status === 'refunded'
                            ? 'warning'
                            : 'danger'
                        }
                      >
                        {p.status}
                      </Badge>
                      <span className="text-sm font-extrabold text-slate-100">
                        {p.bookingType === 'wallet_topup' ? '+' : ''}₹{p.amount}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}
      </main>

      {/* Wallet Top-up Modal */}
      <Modal
        isOpen={walletOpen}
        onClose={() => setWalletOpen(false)}
        title="Add Money to RideNow Wallet"
      >
        <form onSubmit={handleTopup} className="space-y-4">
          <div className="flex gap-2">
            {['250', '500', '1000', '2000'].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setTopupAmount(amt)}
                className={`flex-1 py-2 rounded-xl text-xs font-bold border ${
                  topupAmount === amt
                    ? 'bg-orange-500/20 border-orange-400 text-orange-300'
                    : 'bg-slate-900 border-slate-700 text-slate-300'
                }`}
              >
                +₹{amt}
              </button>
            ))}
          </div>
          <Input
            label="Custom Amount (₹)"
            type="number"
            value={topupAmount}
            onChange={(e) => setTopupAmount(e.target.value)}
            min="10"
            max="50000"
            required
          />
          <Button type="submit" className="w-full">
            <CheckCircle2 size={16} /> Top Up via Instant UPI
          </Button>
        </form>
      </Modal>

      {/* Post-Ride Rating Modal */}
      <Modal
        isOpen={Boolean(ratingRide)}
        onClose={() => setRatingRide(null)}
        title="Rate Your Ride"
      >
        <form onSubmit={handleRateSubmit} className="space-y-4">
          <p className="text-sm text-slate-300">
            How was your trip with{' '}
            <strong className="text-white">
              {ratingRide?.driver?.user?.name || 'your driver'}
            </strong>
            ?
          </p>
          <div className="flex items-center justify-center gap-2 py-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setStars(n)}
                className={`p-2 rounded-xl transition-transform hover:scale-110 ${
                  n <= stars ? 'text-amber-400' : 'text-slate-600'
                }`}
              >
                <Star size={28} fill={n <= stars ? 'currentColor' : 'none'} />
              </button>
            ))}
          </div>
          <Input
            label="Feedback (Optional)"
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
            placeholder="Smooth drive, clean cabin..."
          />
          <Button type="submit" className="w-full">
            Submit Rating
          </Button>
        </form>
      </Modal>
    </div>
  );
};

export default RiderDashboard;
