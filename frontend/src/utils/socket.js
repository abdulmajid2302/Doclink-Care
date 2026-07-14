import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_API_BASE_URL
    ? import.meta.env.VITE_API_BASE_URL.replace('/api', '')
    : 'http://localhost:5000';

// Send the auth token on every (re)connection so the server can verify identity
// and place this socket in the correct private rooms. Using a function ensures
// the latest token is read on reconnect (e.g. after login/logout).
export const socket = io(SOCKET_URL, {
    autoConnect: true,
    auth: (cb) => cb({ token: localStorage.getItem('token') || null }),
});
