import { io, Socket } from 'socket.io-client';
import { getToken } from './api/client';

let socketInstance: Socket | null = null;

export const connectSocket = (): Socket => {
  if (socketInstance?.connected) {
    return socketInstance;
  }

  const token = getToken();
  // Connect through API Gateway which proxies to location service
  const socketUrl = import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

  socketInstance = io(socketUrl, {
    auth: {
      token,
    },
    path: '/socket.io',
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 5,
  });

  return socketInstance;
};

export const disconnectSocket = (): void => {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
};

export const getSocket = (): Socket | null => {
  return socketInstance;
};
