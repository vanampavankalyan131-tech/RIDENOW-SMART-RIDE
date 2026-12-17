import api from './api';

export const busService = {
  searchBuses: (params = {}) =>
    api.get('/buses', { params }).then((r) => r.data),
  getBusById: (id) =>
    api.get(`/buses/${id}`).then((r) => r.data),
  getBookedSeats: (busId, date) =>
    api.get(`/buses/${busId}/seats`, { params: { date } }).then((r) => r.data),
  bookSeats: (payload) =>
    api.post('/buses/book', payload).then((r) => r.data),
  getMyBookings: () =>
    api.get('/buses/bookings/my').then((r) => r.data),
  cancelBooking: (bookingId) =>
    api.put(`/buses/bookings/${bookingId}/cancel`).then((r) => r.data),
  createBus: (payload) =>
    api.post('/buses', payload).then((r) => r.data),
};
