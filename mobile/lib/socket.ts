// lib/socket.ts
import { io, Socket } from 'socket.io-client';
import Constants from 'expo-constants';

const WS_URL =
  (Constants.expoConfig?.extra?.wsUrl as string) ||
  'http://10.0.2.2:3001';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(WS_URL, {
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000
    });
  }
  return socket;
}
