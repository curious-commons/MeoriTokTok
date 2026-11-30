'use client';

import { io, Socket } from 'socket.io-client';
import { ClientToServerEvents, ServerToClientEvents } from '../types/quiz';
import { FirebaseGameSocket } from './firebaseSocket';
import { isFirebaseConfigured } from './firebaseConfig';

export type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents> | FirebaseGameSocket;

let socketInstance: GameSocket | null = null;

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || '';

export const resetSocket = (): void => {
  socketInstance = null;
};

export const getSocket = (): Socket<ServerToClientEvents, ClientToServerEvents> => {
  if (!socketInstance) {
    // 1. 외부 Socket.io 서버 URL이 명시된 경우 (예: 추후 Oracle Cloud 서버 연동)
    if (SOCKET_URL) {
      socketInstance = io(SOCKET_URL, {
        autoConnect: true,
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
        transports: ['websocket', 'polling'],
      });
    }
    // 2. Firebase Realtime Database가 설정된 경우 (GitHub Pages 서버리스 모드)
    else if (isFirebaseConfigured()) {
      socketInstance = new FirebaseGameSocket();
    }
    // 3. 로컬 개발 환경(server.ts)인 경우 Socket.io 사용
    else if (
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ) {
      socketInstance = io({
        autoConnect: true,
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
        transports: ['websocket', 'polling'],
      });
    }
    // 4. 그 외 정적 호스팅(GitHub Pages)에서 Firebase 미설정 상태 -> FirebaseSocket으로 안내 UI 유도
    else {
      socketInstance = new FirebaseGameSocket();
    }
  }

  return socketInstance as Socket<ServerToClientEvents, ClientToServerEvents>;
};
