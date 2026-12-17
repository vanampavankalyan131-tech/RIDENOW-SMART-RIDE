import api from './api';

export const driverService = {
  getProfile: () =>
    api.get('/drivers/me').then((r) => r.data),
  getStats: () =>
    api.get('/drivers/stats').then((r) => r.data),
  updateAvailability: (isAvailable) =>
    api.put('/drivers/availability', { isAvailable }).then((r) => r.data),
  updateLocation: (payload) =>
    api.put('/drivers/location', payload).then((r) => r.data),
  updateVehicle: (payload) =>
    api.put('/drivers/vehicle', payload).then((r) => r.data),
};
