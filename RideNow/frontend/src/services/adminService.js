import api from './api';

export const adminService = {
  getStats: () =>
    api.get('/admin/stats').then((r) => r.data),
  getUsers: () =>
    api.get('/admin/users').then((r) => r.data),
  toggleUserStatus: (id) =>
    api.put(`/admin/users/${id}/toggle`).then((r) => r.data),
  getDrivers: () =>
    api.get('/admin/drivers').then((r) => r.data),
  verifyDriver: (id, isVerified) =>
    api.put(`/admin/drivers/${id}/verify`, { isVerified }).then((r) => r.data),
  getRides: () =>
    api.get('/admin/rides').then((r) => r.data),
  getBookings: () =>
    api.get('/admin/bookings').then((r) => r.data),
  getPayments: () =>
    api.get('/admin/payments').then((r) => r.data),
};
