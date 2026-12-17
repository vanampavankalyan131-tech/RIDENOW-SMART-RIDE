export const initSockets = (io) => {
  io.on('connection', (socket) => {
    socket.on('join:user', (userId) => {
      if (userId) {
        socket.join(`user:${userId}`);
      }
    });

    socket.on('join:driver', (driverId) => {
      if (driverId) {
        socket.join(`driver:${driverId}`);
        socket.join('drivers_pool');
      }
    });

    socket.on('leave:driver', () => {
      socket.leave('drivers_pool');
    });

    socket.on('join:ride', (rideId) => {
      if (rideId) {
        socket.join(`ride:${rideId}`);
      }
    });

    socket.on('driver:location_update', (payload) => {
      if (payload?.rideId) {
        io.to(`ride:${payload.rideId}`).emit('driver:location', payload);
      }
      if (payload?.customerId) {
        io.to(`user:${payload.customerId}`).emit('driver:location', payload);
      }
    });

    socket.on('disconnect', () => {
      // Socket cleanup handled automatically by Socket.IO
    });
  });
};
