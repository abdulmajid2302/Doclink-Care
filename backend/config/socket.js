import { Server } from "socket.io";
import jwt from "jsonwebtoken";

let io;

/**
 * Initialize Socket.IO with authentication and server-side room assignment.
 *
 * Security:
 *  - CORS is restricted to the same allowed origins as the HTTP API.
 *  - A connection may present a JWT via `handshake.auth.token`. If a token is
 *    present it MUST be valid, otherwise the connection is rejected. The verified
 *    identity (never a client-supplied id) determines which private rooms the
 *    socket joins.
 *  - Clients can no longer self-join arbitrary rooms; room membership is derived
 *    exclusively from the verified token, so a user cannot subscribe to another
 *    account's private channel (#113/#114/#115).
 */
export const initSocket = (httpServer, allowedOrigins = []) => {
    io = new Server(httpServer, {
        cors: {
            origin: (origin, callback) => {
                // Allow non-browser clients (no Origin header) e.g. mobile apps.
                if (!origin) return callback(null, true);
                if (allowedOrigins.includes(origin)) return callback(null, true);
                return callback(new Error("Socket.IO: origin not allowed by CORS"));
            },
            methods: ["GET", "POST"],
            credentials: true
        }
    });

    // Authentication middleware — runs for every connection attempt.
    io.use((socket, next) => {
        const token =
            socket.handshake.auth?.token ||
            socket.handshake.query?.token ||
            null;

        // Anonymous connections are permitted (they only receive public
        // broadcasts such as global announcements) but are never placed in any
        // private room.
        if (!token) {
            socket.data.authenticated = false;
            return next();
        }

        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            socket.data.authenticated = true;
            socket.data.userId = decoded.userId;
            socket.data.role = decoded.role;
            return next();
        } catch {
            // A token was supplied but is invalid/expired — reject the handshake.
            return next(new Error("Socket.IO: authentication failed"));
        }
    });

    io.on("connection", (socket) => {
        // Server-side room assignment based on the verified identity only.
        if (socket.data.authenticated) {
            socket.join(userRoom(socket.data.userId));
            socket.join(roleRoom(socket.data.role));
        }

        socket.on("disconnect", () => {
            // no-op; rooms are cleaned up automatically by socket.io
        });
    });

    return io;
};

// Room naming helpers — the ONLY source of truth for private room names.
export const userRoom = (userId) => `user:${userId}`;
export const roleRoom = (role) => `role:${role}`;

export const getIO = () => {
    if (!io) {
        throw new Error("Socket.io not initialized!");
    }
    return io;
};

/** Emit a private event to a single verified user's room. */
export const emitToUser = (userId, event, payload) => {
    if (!io || !userId) return;
    io.to(userRoom(userId)).emit(event, payload);
};

/** Emit an event to every connected user with a given role. */
export const emitToRole = (role, event, payload) => {
    if (!io || !role) return;
    io.to(roleRoom(role)).emit(event, payload);
};
