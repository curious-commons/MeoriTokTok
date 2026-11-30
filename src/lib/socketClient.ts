'use client';

import { io, Socket } from 'socket.io-client';
import { ClientToServerEvents, ServerToClientEvents } from '../types/quiz';

let socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || undefined;

export const getSocket = (): Socket<ServerToClientEvents, ClientToServerEvents> => {
  if (!socket) {
    socket = io(SOCKET_URL as string, {
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      transports: ['websocket', 'polling'],
    });
  }
  return socket;
};
