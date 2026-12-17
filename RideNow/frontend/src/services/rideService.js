import api from './api';

export const rideService = {
  getAvailableDrivers: (category) =>
    api.get('/rides/drivers', { params: category ? { category } : {} }).then((r) => r.data),
  estimateFares: (pickup, dropoff) =>
    api.post('/rides/estimate', { pickup, dropoff }).then((r) => r.data),
  requestRide: (payload) =>
    api.post('/rides', payload).then((r) => r.data),
  getMyRides: () =>
    api.get('/rides/my').then((r) => r.data),
  getAvailableRides: () =>
    api.get('/rides/available').then((r) => r.data),
  acceptRide: (rideId) =>
    api.put(`/rides/${rideId}/accept`).then((r) => r.data),
  updateRideStatus: (rideId, status, otp) =>
    api.put(`/rides/${rideId}/status`, { status, otp }).then((r) => r.data),
  refreshOtp: (rideId) =>
    api.put(`/rides/${rideId}/otp`).then((r) => r.data),
  updateDestination: (rideId, dropoff) =>
    api.put(`/rides/${rideId}/destination`, { dropoff }).then((r) => r.data),
  cancelRide: (rideId) =>
    api.put(`/rides/${rideId}/cancel`).then((r) => r.data),
  rateRide: (rideId, rating, feedback) =>
    api.put(`/rides/${rideId}/rate`, { rating, feedback }).then((r) => r.data),
};
