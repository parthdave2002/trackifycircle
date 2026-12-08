import { io } from 'socket.io-client';
import { API_URL } from '../config';

let socket = null;
export function getSocket(token) {
  if (!socket) socket = io(API_URL, { auth: { token }, transports: ['websocket'] });
  return socket;
}
export function disconnectSocket() {
  if (socket) { socket.disconnect(); socket = null; }
}
