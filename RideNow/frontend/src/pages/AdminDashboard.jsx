import React, { useEffect, useState } from 'react';
import {
  Users,
  Car,
  Bus,
  IndianRupee,
  ShieldCheck,
  Plus,
  CheckCircle2,
  Ban,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import StatCard from '../components/StatCard';
import Input from '../components/Input';
import Modal from '../components/Modal';
import { adminService } from '../services/adminService';
import { busService } from '../services/busService';

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalDrivers: 0,
    verifiedDrivers: 0,
    totalRides: 0,
    activeRides: 0,
    totalBuses: 0,
    totalBusBookings: 0,
    totalRevenue: 0,
  });
  const [users, setUsers] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [rides, setRides] = useState([]);
  const [buses, setBuses] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [tab, setTab] = useState('drivers');
  const [msg, setMsg] = useState('');

  const [busModal, setBusModal] = useState(false);
  const [busForm, setBusForm] = useState({
    operatorName: 'RideNow Express Electric',
    busNumber: '',
    busType: 'Electric Express',
    origin: 'Bengaluru',
    destination: 'Coimbatore',
    stops: 'Silk Board, Hosur, Salem, Coimbatore',
    departureTime: '07:30 AM',
    arrivalTime: '01:30 PM',
    duration: '6h 00m',
    pricePerSeat: '620',
    totalSeats: '32',
  });

  const loadAdminData = async () => {
    try {
      const [s, u, d, r, b, bk] = await Promise.all([
        adminService.getStats(),
        adminService.getUsers(),
        adminService.getDrivers(),
        adminService.getRides(),
        busService.searchBuses(),
        adminService.getBookings(),
      ]);
      setStats(s.data);
      setUsers(u.data || []);
      setDrivers(d.data || []);
      setRides(r.data || []);
      setBuses(b.data || []);
      setBookings(bk.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleVerifyDriver = async (driverId, nextState) => {
    try {
      const res = await adminService.verifyDriver(driverId, nextState);
      setDrivers((prev) => prev.map((d) => (d._id === driverId ? res.data : d)));
      setMsg(`Driver verification updated.`);
      loadAdminData();
    } catch (err) {
      setMsg(err.response?.data?.message || 'Action failed');
    }
  };

  const handleToggleUser = async (userId) => {
    try {
      const res = await adminService.toggleUserStatus(userId);
      setUsers((prev) => prev.map((u) => (u._id === userId ? res.data : u)));
      setMsg(`User status updated.`);
    } catch (err) {
      setMsg(err.response?.data?.message || 'Action failed');
    }
  };

  const handleCreateBus = async (e) => {
    e.preventDefault();
    try {
      await busService.createBus(busForm);
      setBusModal(false);
      setMsg('New bus route added to fleet!');
      loadAdminData();
    } catch (err) {
      setMsg(err.response?.data?.message || 'Could not create bus');
    }
  };

  return (
    <div className="min-h-screen bg-theme-admin text-stone-100">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              RideNow Operations & Fleet Control
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Monitor live dispatches, verify driver partners, and manage intercity bus fleets
            </p>
          </div>
          <Button onClick={() => setBusModal(true)}>
            <Plus size={16} /> Add Bus Route
          </Button>
        </div>

        {msg && (
          <div className="px-4 py-3 rounded-xl bg-orange-500/10 border border-orange-500/30 text-orange-300 text-sm flex justify-between">
            <span>{msg}</span>
            <button onClick={() => setMsg('')} className="text-xs underline">
              Dismiss
            </button>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Platform Revenue"
            value={`₹${stats.totalRevenue.toLocaleString()}`}
            sublabel="Combined Rides + Bus Tickets"
            icon={IndianRupee}
            accent="emerald"
          />
          <StatCard
            label="Verified Drivers"
            value={`${stats.verifiedDrivers} / ${stats.totalDrivers}`}
            sublabel="Active cab & moto partners"
            icon={ShieldCheck}
            accent="cyan"
          />
          <StatCard
            label="Total City Rides"
            value={stats.totalRides}
            sublabel={`${stats.activeRides} currently active`}
            icon={Car}
            accent="indigo"
          />
          <StatCard
            label="Bus Fleet & Tickets"
            value={`${stats.totalBusBookings} tickets`}
            sublabel={`${stats.totalBuses} active bus routes`}
            icon={Bus}
            accent="amber"
          />
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
          {[
            { id: 'drivers', label: `Drivers (${drivers.length})` },
            { id: 'users', label: `Users (${users.length})` },
            { id: 'buses', label: `Bus Fleet (${buses.length})` },
            { id: 'rides', label: `City Rides (${rides.length})` },
            { id: 'bookings', label: `Bus Bookings (${bookings.length})` },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                tab === t.id
                  ? 'bg-orange-500/15 text-orange-300 border border-orange-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* DRIVERS TAB */}
        {tab === 'drivers' && (
          <Card title="Driver Partner Verification">
            <div className="space-y-3">
              {drivers.map((d) => (
                <div
                  key={d._id}
                  className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-100">{d.user?.name}</span>
                      <Badge variant={d.isVerified ? 'success' : 'warning'}>
                        {d.isVerified ? 'Verified' : 'Pending'}
                      </Badge>
                      <Badge variant={d.isAvailable ? 'info' : 'neutral'}>
                        {d.isAvailable ? 'Online' : 'Offline'}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      License: <span className="font-mono text-slate-300">{d.licenseNumber}</span>{' '}
                      · Vehicle:{' '}
                      {d.vehicle
                        ? `${d.vehicle.make} ${d.vehicle.model} (${d.vehicle.plateNumber})`
                        : 'Not assigned'}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant={d.isVerified ? 'outline' : 'primary'}
                    onClick={() => handleVerifyDriver(d._id, !d.isVerified)}
                  >
                    {d.isVerified ? 'Revoke Verification' : 'Verify Partner'}
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* USERS TAB */}
        {tab === 'users' && (
          <Card title="Registered Accounts">
            <div className="divide-y divide-slate-800">
              {users.map((u) => (
                <div
                  key={u._id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-100">{u.name}</span>
                      <Badge variant="info" className="uppercase">
                        {u.role}
                      </Badge>
                      <Badge variant={u.isActive ? 'success' : 'danger'}>
                        {u.isActive ? 'Active' : 'Suspended'}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-400">
                      {u.email} · Wallet: ₹{u.walletBalance}
                    </p>
                  </div>
                  {u.role !== 'admin' && (
                    <Button
                      size="sm"
                      variant={u.isActive ? 'danger' : 'primary'}
                      onClick={() => handleToggleUser(u._id)}
                    >
                      {u.isActive ? (
                        <>
                          <Ban size={13} /> Suspend
                        </>
                      ) : (
                        <>
                          <CheckCircle2 size={13} /> Activate
                        </>
                      )}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* BUS FLEET TAB */}
        {tab === 'buses' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {buses.map((b) => (
              <Card
                key={b._id}
                title={`${b.route.origin} → ${b.route.destination}`}
                subtitle={`${b.operatorName} · ${b.busNumber}`}
                action={<Badge variant="info">{b.busType}</Badge>}
              >
                <div className="text-xs text-slate-300 space-y-1.5">
                  <p>
                    Schedule: <strong>{b.departureTime}</strong> →{' '}
                    <strong>{b.arrivalTime}</strong> ({b.duration})
                  </p>
                  <p>
                    Fare: <strong className="text-orange-400">₹{b.pricePerSeat}</strong> ·{' '}
                    {b.totalSeats} seats
                  </p>
                  <p className="text-slate-400">
                    Stops: {b.route.stops.join(' → ')}
                  </p>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* RIDES TAB */}
        {tab === 'rides' && (
          <Card title="Recent City Rides">
            <div className="divide-y divide-slate-800">
              {rides.map((r) => (
                <div
                  key={r._id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-100">
                      {r.customer?.name} · {r.vehicleCategory.toUpperCase()} · ₹{r.fare}
                    </p>
                    <p className="text-slate-400">
                      {r.pickup.address} → {r.dropoff.address}
                    </p>
                  </div>
                  <Badge variant={r.status === 'completed' ? 'success' : 'info'}>
                    {r.status}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* BOOKINGS TAB */}
        {tab === 'bookings' && (
          <Card title="Intercity Bus Ticket Bookings">
            <div className="divide-y divide-slate-800">
              {bookings.map((bk) => (
                <div
                  key={bk._id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-100">
                      {bk.bookingCode} · {bk.user?.name} · ₹{bk.totalAmount}
                    </p>
                    <p className="text-slate-400">
                      {bk.bus?.route?.origin} → {bk.bus?.route?.destination} ({bk.journeyDate}) ·
                      Seats: {bk.seats.map((s) => s.seatNumber).join(', ')}
                    </p>
                  </div>
                  <Badge variant={bk.status === 'confirmed' ? 'success' : 'danger'}>
                    {bk.status}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        )}
      </main>

      {/* Add Bus Modal */}
      <Modal
        isOpen={busModal}
        onClose={() => setBusModal(false)}
        title="Add Intercity Bus Route"
        size="lg"
      >
        <form onSubmit={handleCreateBus} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Operator Name"
              value={busForm.operatorName}
              onChange={(e) => setBusForm({ ...busForm, operatorName: e.target.value })}
              required
            />
            <Input
              label="Bus Number"
              value={busForm.busNumber}
              onChange={(e) => setBusForm({ ...busForm, busNumber: e.target.value })}
              placeholder="RN-EXP-777"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Origin City"
              value={busForm.origin}
              onChange={(e) => setBusForm({ ...busForm, origin: e.target.value })}
              required
            />
            <Input
              label="Destination City"
              value={busForm.destination}
              onChange={(e) => setBusForm({ ...busForm, destination: e.target.value })}
              required
            />
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Bus Type
              </label>
              <select
                value={busForm.busType}
                onChange={(e) => setBusForm({ ...busForm, busType: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-100"
              >
                <option value="Electric Express">Electric Express</option>
                <option value="Volvo Multi-Axle">Volvo Multi-Axle</option>
                <option value="AC Sleeper">AC Sleeper</option>
                <option value="AC Seater">AC Seater</option>
              </select>
            </div>
          </div>

          <Input
            label="Route Stops (comma-separated)"
            value={busForm.stops}
            onChange={(e) => setBusForm({ ...busForm, stops: e.target.value })}
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Input
              label="Departure"
              value={busForm.departureTime}
              onChange={(e) => setBusForm({ ...busForm, departureTime: e.target.value })}
            />
            <Input
              label="Arrival"
              value={busForm.arrivalTime}
              onChange={(e) => setBusForm({ ...busForm, arrivalTime: e.target.value })}
            />
            <Input
              label="Price/Seat (₹)"
              type="number"
              value={busForm.pricePerSeat}
              onChange={(e) => setBusForm({ ...busForm, pricePerSeat: e.target.value })}
              required
            />
            <Input
              label="Total Seats"
              type="number"
              value={busForm.totalSeats}
              onChange={(e) => setBusForm({ ...busForm, totalSeats: e.target.value })}
            />
          </div>

          <Button type="submit" className="w-full">
            Publish Bus Route
          </Button>
        </form>
      </Modal>
    </div>
  );
};

export default AdminDashboard;
