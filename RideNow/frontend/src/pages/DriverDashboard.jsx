import React, { useEffect, useMemo, useState } from 'react';
import {
  Car,
  Power,
  MapPin,
  Navigation,
  Star,
  IndianRupee,
  CheckCircle2,
  ShieldCheck,
  Clock,
  Settings,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import StatCard from '../components/StatCard';
import Input from '../components/Input';
import Modal from '../components/Modal';
import LiveRoutePreview from '../components/LiveRoutePreview';
import { VehicleIcon } from '../components/VehicleIcon';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../hooks/useSocket';
import { rideService } from '../services/rideService';
import { driverService } from '../services/driverService';

const DriverDashboard = () => {
  const { user, refreshUser } = useAuth();
  const [driver, setDriver] = useState(null);
  const [stats, setStats] = useState({
    totalRides: 0,
    totalEarnings: 0,
    todayEarnings: 0,
    rating: 4.8,
    isAvailable: true,
    isVerified: true,
  });
  const [availableRides, setAvailableRides] = useState([]);
  const [myRides, setMyRides] = useState([]);
  const [otpInput, setOtpInput] = useState('');
  const [otpSecondsLeft, setOtpSecondsLeft] = useState(0);
  const [liveGps, setLiveGps] = useState(null);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [vehicleModal, setVehicleModal] = useState(false);
  const [vehicleForm, setVehicleForm] = useState({
    category: 'sedan',
    make: '',
    model: '',
    color: '',
    plateNumber: '',
  });

  const activeRide = useMemo(
    () =>
      myRides.find((r) =>
        ['accepted', 'arriving', 'in_progress'].includes(r.status)
      ),
    [myRides]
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

  const loadAll = async () => {
    try {
      const [profileRes, statsRes, availRes, myRes] = await Promise.all([
        driverService.getProfile(),
        driverService.getStats(),
        rideService.getAvailableRides(),
        rideService.getMyRides(),
      ]);
      setDriver(profileRes.data);
      setStats(statsRes.data);
      setAvailableRides(availRes.data || []);
      setMyRides(myRes.data || []);
      if (profileRes.data?.vehicle) {
        setVehicleForm({
          category: profileRes.data.vehicle.category || 'sedan',
          make: profileRes.data.vehicle.make || '',
          model: profileRes.data.vehicle.model || '',
          color: profileRes.data.vehicle.color || '',
          plateNumber: profileRes.data.vehicle.plateNumber || '',
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadAll();
    const interval = setInterval(() => {
      loadAll();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const socketRef = useSocket(user, {
    'ride:new': (newRide) => {
      setAvailableRides((prev) => {
        if (prev.some((r) => r._id === newRide._id)) return prev;
        return [newRide, ...prev];
      });
      setMsg({ type: 'info', text: `New ride request from ${newRide.pickup.address}` });
    },
    'ride:taken': ({ rideId }) => {
      setAvailableRides((prev) => prev.filter((r) => r._id !== rideId));
    },
    'ride:status': (updated) => {
      setMyRides((prev) => prev.map((r) => (r._id === updated._id ? updated : r)));
    },
  });

  // Stream real browser GPS coordinates via Socket.IO when driver has an active trip
  useEffect(() => {
    if (!activeRide?._id || !navigator?.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const location = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          address: driver?.currentLocation?.address || 'Live GPS',
        };
        setLiveGps(location);
        if (socketRef.current) {
          socketRef.current.emit('driver:location_update', {
            rideId: activeRide._id,
            customerId: activeRide.customer?._id || activeRide.customer,
            driverId: driver?._id,
            location,
          });
        }
      },
      () => {
        // Geolocation denied/unavailable — keep last verified driver coordinates
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 8000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [activeRide?._id]);

  const handleToggleAvailability = async () => {
    try {
      const res = await driverService.updateAvailability(!stats.isAvailable);
      setStats((s) => ({ ...s, isAvailable: res.data.isAvailable }));
      setMsg({
        type: 'success',
        text: res.data.isAvailable
          ? 'You are now ONLINE and receiving ride requests.'
          : 'You are now OFFLINE.',
      });
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Error toggling status' });
    }
  };

  const handleAcceptRide = async (rideId) => {
    try {
      const res = await rideService.acceptRide(rideId);
      setAvailableRides((prev) => prev.filter((r) => r._id !== rideId));
      setMyRides((prev) => [res.data, ...prev]);
      setOtpInput('');
      setMsg({ type: 'success', text: 'Ride accepted! Head to the pickup point.' });
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Unable to accept ride' });
    }
  };

  const handleStatusUpdate = async (rideId, nextStatus) => {
    try {
      const res = await rideService.updateRideStatus(
        rideId,
        nextStatus,
        nextStatus === 'in_progress' ? otpInput : undefined
      );
      setMyRides((prev) => prev.map((r) => (r._id === rideId ? res.data : r)));
      if (nextStatus === 'completed') {
        await loadAll();
        await refreshUser();
        setMsg({ type: 'success', text: 'Trip completed! Earnings credited.' });
      } else {
        setMsg({ type: 'success', text: `Trip status updated to ${nextStatus.replace('_', ' ')}.` });
      }
    } catch (err) {
      setMsg({
        type: 'error',
        text: err.response?.data?.message || 'Status update failed',
      });
    }
  };

  const handleVehicleSave = async (e) => {
    e.preventDefault();
    try {
      await driverService.updateVehicle(vehicleForm);
      setVehicleModal(false);
      await loadAll();
      setMsg({ type: 'success', text: 'Vehicle profile updated.' });
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Update failed' });
    }
  };

  return (
    <div className="min-h-screen bg-theme-driver text-stone-100">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="h-12 w-12 rounded-2xl bg-slate-900 border border-slate-700/80 flex items-center justify-center shrink-0">
              <VehicleIcon category={driver?.vehicle?.category || 'sedan'} size={32} />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Driver Partner Console
                </h1>
                <Badge variant={stats.isVerified ? 'success' : 'warning'}>
                  <ShieldCheck size={12} className="mr-1" />
                  {stats.isVerified ? 'Verified Partner' : 'Verification Pending'}
                </Badge>
              </div>
              <p className="text-sm text-slate-400 mt-1">
                {driver?.vehicle
                  ? `${driver.vehicle.color} ${driver.vehicle.make} ${driver.vehicle.model} · ${driver.vehicle.plateNumber}`
                  : 'Configure your vehicle to start driving'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Button variant="outline" size="sm" onClick={() => setVehicleModal(true)}>
              <Settings size={15} /> Vehicle
            </Button>
            <Button
              variant={stats.isAvailable ? 'primary' : 'secondary'}
              onClick={handleToggleAvailability}
            >
              <Power size={16} />
              {stats.isAvailable ? 'Online · Accepting Rides' : 'Offline · Go Online'}
            </Button>
          </div>
        </div>

        {msg.text && (
          <div
            className={`px-4 py-3 rounded-xl text-sm border flex items-center justify-between ${
              msg.type === 'error'
                ? 'bg-red-500/10 border-red-500/30 text-red-300'
                : 'bg-orange-500/10 border-orange-500/30 text-orange-300'
            }`}
          >
            <span>{msg.text}</span>
            <button onClick={() => setMsg({ type: '', text: '' })} className="text-xs underline">
              Dismiss
            </button>
          </div>
        )}

        {/* Driver Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Today's Earnings"
            value={`₹${stats.todayEarnings}`}
            sublabel="85% driver payout share"
            icon={IndianRupee}
            accent="emerald"
          />
          <StatCard
            label="Total Earnings"
            value={`₹${stats.totalEarnings.toLocaleString()}`}
            sublabel="Lifetime net payout"
            icon={CheckCircle2}
            accent="cyan"
          />
          <StatCard
            label="Completed Rides"
            value={stats.totalRides}
            sublabel="Across city corridors"
            icon={Car}
            accent="indigo"
          />
          <StatCard
            label="Partner Rating"
            value={`${stats.rating} ★`}
            sublabel="Customer satisfaction score"
            icon={Star}
            accent="amber"
          />
        </div>

        {/* Active Ride Panel */}
        {activeRide && (
          <Card
            title="Current Active Trip"
            subtitle={`Passenger: ${activeRide.customer?.name} (${activeRide.customer?.phone})`}
            action={<Badge variant="success">{activeRide.status.replace('_', ' ')}</Badge>}
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7">
                <LiveRoutePreview
                  pickup={activeRide.pickup}
                  dropoff={activeRide.dropoff}
                  driverLocation={liveGps || driver?.currentLocation}
                  vehicleCategory={activeRide.vehicleCategory}
                  status={activeRide.status}
                  distanceKm={activeRide.distanceKm}
                  durationMin={activeRide.durationMin}
                />
              </div>

              <div className="lg:col-span-5 space-y-4">
                <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-400">Trip Fare ({activeRide.paymentMethod})</p>
                    <p className="text-2xl font-extrabold text-orange-400">
                      ₹{activeRide.fare}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Your Payout</p>
                    <p className="text-lg font-bold text-slate-100">
                      ₹{Math.round(activeRide.fare * 0.85)}
                    </p>
                  </div>
                </div>

                {activeRide.status === 'accepted' && (
                  <Button
                    className="w-full"
                    onClick={() => handleStatusUpdate(activeRide._id, 'arriving')}
                  >
                    Mark Arriving at Pickup
                  </Button>
                )}

                {['accepted', 'arriving'].includes(activeRide.status) && (
                  <div className="space-y-2 pt-2 border-t border-slate-800">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">30s OTP Status:</span>
                      <span
                        className={`font-semibold ${
                          otpSecondsLeft > 0 ? 'text-orange-400' : 'text-red-400'
                        }`}
                      >
                        {otpSecondsLeft > 0
                          ? `Valid (${otpSecondsLeft}s left)`
                          : 'Expired — ask customer to refresh PIN'}
                      </span>
                    </div>
                    <Input
                      label="Enter Customer's 4-Digit Pickup PIN"
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value)}
                      placeholder={`Ask customer (demo PIN: ${activeRide.otp})`}
                      maxLength={4}
                    />
                    <Button
                      variant="cyan"
                      className="w-full"
                      disabled={!otpInput.trim()}
                      onClick={() => handleStatusUpdate(activeRide._id, 'in_progress')}
                    >
                      Verify PIN & Start Trip
                    </Button>
                  </div>
                )}

                {activeRide.status === 'in_progress' && (
                  <Button
                    size="lg"
                    className="w-full"
                    onClick={() => handleStatusUpdate(activeRide._id, 'completed')}
                  >
                    <CheckCircle2 size={18} />
                    Complete Trip & Collect ₹{activeRide.fare}
                  </Button>
                )}
              </div>
            </div>
          </Card>
        )}

        {/* Incoming Requests + Trip History */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7">
            <Card
              title="Live Ride Dispatch Queue"
              subtitle="Accept incoming customer requests in real time"
              action={
                <Button size="sm" variant="outline" onClick={loadAll}>
                  Refresh
                </Button>
              }
            >
              {availableRides.length === 0 ? (
                <div className="py-10 text-center text-slate-400 text-sm">
                  No pending ride requests right now. Stay online to receive live dispatches!
                </div>
              ) : (
                <div className="space-y-3">
                  {availableRides.map((r) => (
                    <div
                      key={r._id}
                      className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <Badge variant="info" className="uppercase">
                            {r.vehicleCategory}
                          </Badge>
                          {driver?.vehicle?.category === r.vehicleCategory && (
                            <Badge variant="success">Matches Your Vehicle</Badge>
                          )}
                          <span className="text-sm font-bold text-slate-100">
                            {r.customer?.name}
                          </span>
                          <span className="text-xs text-slate-400">
                            · {r.distanceKm} km (~{r.durationMin} min)
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 flex items-center gap-1.5">
                          <MapPin size={13} className="text-orange-400 shrink-0" />
                          {r.pickup.address}
                        </p>
                        <p className="text-xs text-slate-400 flex items-center gap-1.5">
                          <Navigation size={13} className="text-orange-400 shrink-0" />
                          {r.dropoff.address}
                        </p>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                        <p className="text-xl font-extrabold text-orange-400">
                          ₹{r.fare}
                        </p>
                        <Button
                          size="sm"
                          disabled={Boolean(activeRide) || !stats.isAvailable}
                          onClick={() => handleAcceptRide(r._id)}
                        >
                          Accept Ride
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          <div className="lg:col-span-5">
            <Card title="Recent Trips" subtitle="Your latest completed and active trips">
              {myRides.length === 0 ? (
                <p className="text-sm text-slate-400">No trips assigned yet.</p>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                  {myRides.slice(0, 8).map((r) => (
                    <div
                      key={r._id}
                      className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-200">
                          {r.customer?.name} · ₹{r.fare}
                        </span>
                        <Badge
                          variant={r.status === 'completed' ? 'success' : 'info'}
                        >
                          {r.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-400 truncate">
                        {r.pickup.address} → {r.dropoff.address}
                      </p>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1">
                        <Clock size={11} /> {new Date(r.createdAt).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      </main>

      <Modal
        isOpen={vehicleModal}
        onClose={() => setVehicleModal(false)}
        title="Update Vehicle Details"
      >
        <form onSubmit={handleVehicleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Category
            </label>
            <select
              value={vehicleForm.category}
              onChange={(e) => setVehicleForm({ ...vehicleForm, category: e.target.value })}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-100"
            >
              <option value="bike">Bike</option>
              <option value="auto">Auto</option>
              <option value="mini">Mini</option>
              <option value="sedan">Sedan</option>
              <option value="suv">SUV</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Make"
              value={vehicleForm.make}
              onChange={(e) => setVehicleForm({ ...vehicleForm, make: e.target.value })}
              required
            />
            <Input
              label="Model"
              value={vehicleForm.model}
              onChange={(e) => setVehicleForm({ ...vehicleForm, model: e.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Color"
              value={vehicleForm.color}
              onChange={(e) => setVehicleForm({ ...vehicleForm, color: e.target.value })}
            />
            <Input
              label="Plate Number"
              value={vehicleForm.plateNumber}
              onChange={(e) =>
                setVehicleForm({ ...vehicleForm, plateNumber: e.target.value })
              }
              required
            />
          </div>
          <Button type="submit" className="w-full">
            Save Vehicle
          </Button>
        </form>
      </Modal>
    </div>
  );
};

export default DriverDashboard;
