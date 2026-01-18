import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { connectSocket, disconnectSocket, getSocket } from '../services/socket';
import { Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  connect: () => void;
  disconnect: () => void;
  onNotification?: (callback: (data: any) => void) => void;
  onRideUpdate?: (callback: (data: any) => void) => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const SocketProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const { user } = useAuth();

  const connect = () => {
    const socketInstance = connectSocket();
    setSocket(socketInstance);

    socketInstance.on('connect', () => {
      console.log('Socket connected');
      setIsConnected(true);
      
      // Join user's room for notifications
      if (user?.id) {
        socketInstance.emit('join', { userId: user.id });
      }
    });

    socketInstance.on('disconnect', () => {
      console.log('Socket disconnected');
      setIsConnected(false);
    });

    socketInstance.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      setIsConnected(false);
    });

    // Listen for notifications
    socketInstance.on('notification', (data) => {
      console.log('Notification received:', data);
      // This will be handled by components that subscribe
    });

    // Listen for ride updates
    socketInstance.on('ride:update', (data) => {
      console.log('Ride update received:', data);
    });

    // Listen for driver location updates
    socketInstance.on('driver:location', (data) => {
      console.log('Driver location update:', data);
    });
  };

  const disconnect = () => {
    if (socket) {
      disconnectSocket();
      setSocket(null);
      setIsConnected(false);
    }
  };

  useEffect(() => {
    // Connect on mount
    connect();

    // Cleanup on unmount
    return () => {
      disconnect();
    };
  }, []);

  const onNotification = (callback: (data: any) => void) => {
    if (socket) {
      socket.on('notification', callback);
      return () => {
        socket.off('notification', callback);
      };
    }
  };

  const onRideUpdate = (callback: (data: any) => void) => {
    if (socket) {
      socket.on('ride:update', callback);
      return () => {
        socket.off('ride:update', callback);
      };
    }
  };

  // Reconnect when user changes
  useEffect(() => {
    if (user?.id && socket && isConnected) {
      socket.emit('join', { userId: user.id });
    }
  }, [user?.id, socket, isConnected]);

  const value: SocketContextType = {
    socket,
    isConnected,
    connect,
    disconnect,
    onNotification,
    onRideUpdate,
  };

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
};

export const useSocket = (): SocketContextType => {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

