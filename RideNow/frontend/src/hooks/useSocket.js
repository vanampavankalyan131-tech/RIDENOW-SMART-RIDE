import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || window.location.origin;

export const useSocket = (user, handlers = {}) => {
  const socketRef = useRef(null);
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    if (!user?._id) return;

    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('join:user', user._id);
      if (user.role === 'driver' && user.driverProfile?._id) {
        socket.emit('join:driver', user.driverProfile._id);
      }
    });

    const events = [
      'ride:new',
      'ride:accepted',
      'ride:status',
      'ride:taken',
      'driver:location',
      'bus:seat_updated',
    ];

    events.forEach((evt) => {
      socket.on(evt, (data) => {
        if (handlersRef.current[evt]) {
          handlersRef.current[evt](data);
        }
      });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user?._id, user?.role, user?.driverProfile?._id]);

  return socketRef;
};
