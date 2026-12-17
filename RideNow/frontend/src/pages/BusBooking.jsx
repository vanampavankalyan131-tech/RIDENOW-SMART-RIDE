import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bus,
  Calendar,
  Clock,
  MapPin,
  Search,
  Star,
  Ticket,
  Wifi,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Input from '../components/Input';
import Modal from '../components/Modal';
import SeatMap from '../components/SeatMap';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../hooks/useSocket';
import { busService } from '../services/busService';
import { POPULAR_BUS_ROUTES } from '../assets/presets';

const BusBooking = () => {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [origin, setOrigin] = useState(searchParams.get('origin') || '');
  const [destination, setDestination] = useState(searchParams.get('destination') || '');
  const [busType, setBusType] = useState('all');
  const [journeyDate, setJourneyDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  const [buses, setBuses] = useState([]);
  const [myBookings, setMyBookings] = useState([]);
  const [activeTab, setActiveTab] = useState('search');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState({ type: '', text: '' });

  // Seat selection modal state
  const [selectedBus, setSelectedBus] = useState(null);
  const [bookedSeats, setBookedSeats] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [boardingPoint, setBoardingPoint] = useState('');
  const [droppingPoint, setDroppingPoint] = useState('');
  const [passengerName, setPassengerName] = useState(user?.name || '');
  const [passengerAge, setPassengerAge] = useState('27');
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [bookingBusy, setBookingBusy] = useState(false);

  const fetchBuses = async (o = origin, d = destination, t = busType) => {
    setLoading(true);
    try {
      const res = await busService.searchBuses({
        origin: o,
        destination: d,
        busType: t,
      });
      setBuses(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMyBookings = async () => {
    if (!user) return;
    try {
      const res = await busService.getMyBookings();
      setMyBookings(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchBuses();
    fetchMyBookings();
  }, [user?._id]);

  useEffect(() => {
    if (user?.name && !passengerName) {
      setPassengerName(user.name);
    }
  }, [user?.name]);

  useSocket(user, {
    'bus:seat_updated': (payload) => {
      if (
        selectedBus &&
        payload.busId === selectedBus._id &&
        payload.journeyDate === journeyDate
      ) {
        setBookedSeats(payload.bookedSeats || []);
      }
    },
  });

  const openSeatSelector = async (bus) => {
    setSelectedBus(bus);
    setSelectedSeats([]);
    setBoardingPoint(bus.route.stops?.[0] || bus.route.origin);
    setDroppingPoint(
      bus.route.stops?.[bus.route.stops.length - 1] || bus.route.destination
    );
    try {
      const res = await busService.getBookedSeats(bus._id, journeyDate);
      setBookedSeats(res.data.bookedSeats || []);
    } catch {
      setBookedSeats([]);
    }
  };

  const handleToggleSeat = (seatCode) => {
    setSelectedSeats((prev) =>
      prev.includes(seatCode)
        ? prev.filter((s) => s !== seatCode)
        : prev.length >= 6
        ? prev
        : [...prev, seatCode]
    );
  };

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    if (selectedSeats.length === 0) {
      setNotice({ type: 'error', text: 'Select at least 1 seat to continue.' });
      return;
    }

    setBookingBusy(true);
    try {
      const seatsPayload = selectedSeats.map((code, idx) => ({
        seatNumber: code,
        passengerName:
          idx === 0
            ? passengerName || user.name
            : `${passengerName || user.name} Guest ${idx + 1}`,
        passengerAge: Number(passengerAge) || 26,
        passengerGender: 'Other',
      }));

      const res = await busService.bookSeats({
        busId: selectedBus._id,
        journeyDate,
        seats: seatsPayload,
        boardingPoint,
        droppingPoint,
        paymentMethod,
      });

      setSelectedBus(null);
      await fetchMyBookings();
      await refreshUser();
      setActiveTab('tickets');
      setNotice({
        type: 'success',
        text: `Confirmed! Ticket code ${res.data.bookingCode} issued for ${selectedSeats.join(', ')}.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.response?.data?.message || 'Could not complete bus booking',
      });
    } finally {
      setBookingBusy(false);
    }
  };

  const handleCancelBooking = async (bookingId) => {
    try {
      const res = await busService.cancelBooking(bookingId);
      await fetchMyBookings();
      await refreshUser();
      setNotice({ type: 'success', text: res.message || 'Ticket cancelled.' });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.response?.data?.message || 'Cancellation failed',
      });
    }
  };

  return (
    <div className="min-h-screen bg-theme-bus text-stone-100">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Intercity & Express Bus Booking
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Live deck seat selection on Electric Express, Volvo Multi-Axle & AC Sleepers
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('search')}
              className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${
                activeTab === 'search'
                  ? 'bg-orange-500/15 border-orange-500/40 text-orange-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              Search Buses
            </button>
            {user && (
              <button
                onClick={() => setActiveTab('tickets')}
                className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${
                  activeTab === 'tickets'
                    ? 'bg-orange-500/15 border-orange-500/40 text-orange-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                My Tickets ({myBookings.length})
              </button>
            )}
          </div>
        </div>

        {notice.text && (
          <div
            className={`px-4 py-3 rounded-xl text-sm border flex items-center justify-between ${
              notice.type === 'error'
                ? 'bg-red-500/10 border-red-500/30 text-red-300'
                : 'bg-orange-500/10 border-orange-500/30 text-orange-300'
            }`}
          >
            <span>{notice.text}</span>
            <button onClick={() => setNotice({ type: '', text: '' })} className="text-xs underline">
              Dismiss
            </button>
          </div>
        )}

        {activeTab === 'search' && (
          <>
            {/* Search Bar */}
            <Card>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  fetchBuses();
                }}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
              >
                <Input
                  label="From City"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder="e.g. Bengaluru"
                />
                <Input
                  label="To City"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="e.g. Mysuru"
                />
                <Input
                  label="Journey Date"
                  type="date"
                  value={journeyDate}
                  onChange={(e) => setJourneyDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                />
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Coach Type
                  </label>
                  <select
                    value={busType}
                    onChange={(e) => setBusType(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-100"
                  >
                    <option value="all">All Fleet Types</option>
                    <option value="Electric Express">Electric Express</option>
                    <option value="Volvo Multi-Axle">Volvo Multi-Axle</option>
                    <option value="AC Sleeper">AC Sleeper</option>
                    <option value="AC Seater">AC Seater</option>
                  </select>
                </div>
                <Button type="submit" className="w-full py-2.5">
                  <Search size={16} /> Search Coaches
                </Button>
              </form>

              <div className="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t border-slate-800/80">
                <span className="text-xs text-slate-400 font-semibold">Quick Routes:</span>
                <button
                  type="button"
                  onClick={() => {
                    setOrigin('');
                    setDestination('');
                    fetchBuses('', '', busType);
                  }}
                  className="text-xs px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:border-orange-500/40"
                >
                  Show All
                </button>
                {POPULAR_BUS_ROUTES.map((r) => (
                  <button
                    key={`${r.origin}-${r.destination}`}
                    type="button"
                    onClick={() => {
                      setOrigin(r.origin);
                      setDestination(r.destination);
                      fetchBuses(r.origin, r.destination, busType);
                    }}
                    className="text-xs px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-orange-300 hover:border-orange-500/40"
                  >
                    {r.origin} → {r.destination}
                  </button>
                ))}
              </div>
            </Card>

            {/* Bus Results */}
            <div className="space-y-4">
              {loading ? (
                <Card className="text-center text-slate-400">Searching coaches...</Card>
              ) : buses.length === 0 ? (
                <Card className="text-center text-slate-400">
                  No buses found for that route. Try clearing the city filters to view all coaches!
                </Card>
              ) : (
                buses.map((bus) => (
                  <Card key={bus._id}>
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <Badge variant="info">{bus.busType}</Badge>
                          <span className="text-xs font-mono text-slate-400">
                            {bus.busNumber}
                          </span>
                          <span className="text-xs text-amber-400 flex items-center gap-1 font-semibold">
                            <Star size={12} fill="currentColor" /> {bus.rating}
                          </span>
                        </div>

                        <h3 className="text-lg font-extrabold text-slate-100">
                          {bus.operatorName}
                        </h3>

                        <div className="flex flex-wrap items-center gap-4 text-sm text-slate-300">
                          <span className="font-bold text-white">
                            {bus.departureTime}{' '}
                            <span className="text-xs font-normal text-slate-400">
                              ({bus.route.origin})
                            </span>
                          </span>
                          <span className="text-xs text-orange-400 flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-500/10 border border-orange-500/20">
                            <Clock size={12} /> {bus.duration}
                          </span>
                          <span className="font-bold text-white">
                            {bus.arrivalTime}{' '}
                            <span className="text-xs font-normal text-slate-400">
                              ({bus.route.destination})
                            </span>
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {bus.amenities.map((a) => (
                            <span
                              key={a}
                              className="text-[11px] px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-400 flex items-center gap-1"
                            >
                              <Wifi size={10} className="text-orange-400" /> {a}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex lg:flex-col items-center lg:items-end justify-between gap-3 border-t lg:border-t-0 pt-4 lg:pt-0 border-slate-800 shrink-0">
                        <div className="text-left lg:text-right">
                          <p className="text-xs text-slate-400">Per Seat</p>
                          <p className="text-2xl font-extrabold text-orange-400">
                            ₹{bus.pricePerSeat}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {bus.totalSeats} total seats
                          </p>
                        </div>

                        <Button onClick={() => openSeatSelector(bus)}>
                          <Bus size={16} /> Select Seats
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          </>
        )}

        {/* MY BUS TICKETS TAB */}
        {activeTab === 'tickets' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myBookings.length === 0 ? (
              <Card className="md:col-span-2 text-center text-slate-400">
                You haven't booked any bus tickets yet.
              </Card>
            ) : (
              myBookings.map((bk) => (
                <Card
                  key={bk._id}
                  title={`${bk.bus?.route?.origin} → ${bk.bus?.route?.destination}`}
                  subtitle={`${bk.bus?.operatorName} · ${bk.bus?.busNumber}`}
                  action={
                    <Badge
                      variant={
                        bk.status === 'confirmed'
                          ? 'success'
                          : bk.status === 'cancelled'
                          ? 'danger'
                          : 'neutral'
                      }
                    >
                      {bk.status}
                    </Badge>
                  }
                >
                  <div className="space-y-3 text-xs text-slate-300">
                    <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                      <div>
                        <p className="text-[10px] uppercase text-slate-400">Ticket Code</p>
                        <p className="text-base font-extrabold font-mono text-orange-400">
                          {bk.bookingCode}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] uppercase text-slate-400">Journey Date</p>
                        <p className="font-bold text-slate-100 flex items-center gap-1">
                          <Calendar size={12} /> {bk.journeyDate}
                        </p>
                      </div>
                    </div>

                    <p className="flex items-center gap-1.5">
                      <MapPin size={13} className="text-orange-400" />
                      Boarding: <strong>{bk.boardingPoint}</strong> · Drop:{' '}
                      <strong>{bk.droppingPoint}</strong>
                    </p>

                    <p className="flex items-center gap-1.5">
                      <Ticket size={13} className="text-orange-400" />
                      Seats:{' '}
                      <strong className="text-white">
                        {bk.seats.map((s) => s.seatNumber).join(', ')}
                      </strong>{' '}
                      · Total Paid: <strong className="text-orange-400">₹{bk.totalAmount}</strong>
                    </p>

                    {bk.status === 'confirmed' && (
                      <div className="pt-2 flex justify-end">
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => handleCancelBooking(bk._id)}
                        >
                          <XCircle size={14} /> Cancel & Refund to Wallet
                        </Button>
                      </div>
                    )}
                  </div>
                </Card>
              ))
            )}
          </div>
        )}
      </main>

      {/* Seat Picker Modal */}
      <Modal
        isOpen={Boolean(selectedBus)}
        onClose={() => setSelectedBus(null)}
        title={
          selectedBus
            ? `${selectedBus.operatorName} (${selectedBus.route.origin} → ${selectedBus.route.destination})`
            : ''
        }
        size="xl"
      >
        {selectedBus && (
          <form onSubmit={handleConfirmBooking} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7">
              <SeatMap
                totalSeats={selectedBus.totalSeats}
                bookedSeats={bookedSeats}
                selectedSeats={selectedSeats}
                onToggleSeat={handleToggleSeat}
              />
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
                <p className="text-xs text-slate-400">
                  Date: <strong className="text-slate-200">{journeyDate}</strong> ·{' '}
                  {selectedBus.departureTime}
                </p>
                <p className="text-sm font-bold text-slate-100">
                  Selected Seats:{' '}
                  <span className="text-orange-400">
                    {selectedSeats.length > 0 ? selectedSeats.join(', ') : 'None'}
                  </span>
                </p>
                <p className="text-lg font-extrabold text-orange-400">
                  Total: ₹{selectedSeats.length * selectedBus.pricePerSeat}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Boarding Point
                </label>
                <select
                  value={boardingPoint}
                  onChange={(e) => setBoardingPoint(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100"
                >
                  {(selectedBus.route.stops || [selectedBus.route.origin]).map((stop) => (
                    <option key={stop} value={stop}>
                      {stop}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Dropping Point
                </label>
                <select
                  value={droppingPoint}
                  onChange={(e) => setDroppingPoint(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100"
                >
                  {(selectedBus.route.stops || [selectedBus.route.destination]).map(
                    (stop) => (
                      <option key={stop} value={stop}>
                        {stop}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <Input
                    label="Primary Passenger"
                    value={passengerName}
                    onChange={(e) => setPassengerName(e.target.value)}
                    placeholder="Full Name"
                    required
                  />
                </div>
                <Input
                  label="Age"
                  type="number"
                  value={passengerAge}
                  onChange={(e) => setPassengerAge(e.target.value)}
                  min="5"
                  max="99"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Payment Method
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {['upi', 'wallet', 'card'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`py-2 rounded-xl text-xs font-bold uppercase border ${
                        paymentMethod === m
                          ? 'bg-orange-500/20 border-orange-400 text-orange-300'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={bookingBusy || selectedSeats.length === 0}
              >
                <CheckCircle2 size={16} />
                {!user
                  ? 'Sign In to Confirm Ticket'
                  : bookingBusy
                  ? 'Issuing Ticket...'
                  : `Pay ₹${selectedSeats.length * selectedBus.pricePerSeat} & Book`}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default BusBooking;
