import { io } from 'socket.io-client';
import { getAuthToken } from './authStorage';

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Send the auth token on every (re)connection so the server can verify identity
// and place this socket in the correct private rooms. Cookie auth is also read
// server-side when credentials are included.
export const socket = io(SOCKET_URL, {
    autoConnect: true,
    withCredentials: true,
    auth: (cb) => cb({ token: getAuthToken() || null }),
});

/** Reconnect the socket if the user signed in after the page first loaded. */
export const ensureSocketConnected = () => {
    if (getAuthToken() && !socket.connected) {
        socket.connect();
    }
};
