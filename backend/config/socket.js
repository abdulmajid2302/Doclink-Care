import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import Doctor from "../Models/Doctor.js";
import Patient from "../Models/Patient.js";
import Admin from "../Models/Admin.js";
import ClinicAssistant from "../Models/ClinicAssistant.js";
import { findActiveSessionByJti, isSessionIdle } from "../utils/sessionService.js";
import { TOKEN_COOKIE } from "../utils/authCookies.js";
import ChatThread from "../Models/ChatThread.js";
import ChatMessage from "../Models/ChatMessage.js";
import mongoose from "mongoose";

let io;

// Track anonymous connections for rate limiting
const anonymousConnections = new Map();
const ANONYMOUS_RATE_LIMIT = 10; // Max anonymous connections per IP
const ANONYMOUS_CLEANUP_INTERVAL = 60 * 1000;

setInterval(() => {
  const now = Date.now();
  for (const [ip, data] of anonymousConnections) {
    if (now - data.windowStart > 120000) {
      anonymousConnections.delete(ip);
    }
  }
}, ANONYMOUS_CLEANUP_INTERVAL);

const parseCookieHeader = (cookieHeader = "") => {
    const out = {};
    String(cookieHeader)
        .split(";")
        .forEach((part) => {
            const idx = part.indexOf("=");
            if (idx === -1) return;
            const key = part.slice(0, idx).trim();
            const value = decodeURIComponent(part.slice(idx + 1).trim());
            if (key) out[key] = value;
        });
    return out;
};

const loadSocketUser = async (decoded) => {
    let user = null;
    if (decoded.role === "doctor") {
        user = await Doctor.findById(decoded.userId).select("-password");
    } else if (decoded.role === "admin") {
        user = await Admin.findById(decoded.userId).select("-password");
    } else if (decoded.role === "assistant") {
        user = await ClinicAssistant.findById(decoded.userId).select("-password");
        if (user && !user.isActive) return null;
    } else {
        user = await Patient.findById(decoded.userId).select("-password");
    }

    if (!user || user.isDeleted || user.isSuspended) return null;
    return user;
};

/**
 * Initialize Socket.IO with authentication and server-side room assignment.
 * Handshake uses the same JWT + session + account checks as HTTP requireAuth.
 */
export const initSocket = (httpServer, allowedOrigins = []) => {
    io = new Server(httpServer, {
        cors: {
            origin: (origin, callback) => {
                if (!origin) return callback(null, true);
                if (allowedOrigins.includes(origin)) return callback(null, true);
                // Same rule as the REST API: any localhost origin in development.
                if (process.env.NODE_ENV !== "production" && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
                    return callback(null, true);
                }
                return callback(new Error("Socket.IO: origin not allowed by CORS"));
            },
            methods: ["GET", "POST"],
            credentials: true
        }
    });

    io.use(async (socket, next) => {
        try {
            const cookies = parseCookieHeader(socket.handshake.headers?.cookie || "");
            const token =
                socket.handshake.auth?.token ||
                socket.handshake.query?.token ||
                cookies[TOKEN_COOKIE] ||
                null;

            // Block anonymous connections - all chat users must be authenticated
            if (!token) {
                return next(new Error("Socket.IO: authentication required"));
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });

            if (decoded.jti) {
                const session = await findActiveSessionByJti(decoded.jti);
                if (!session || isSessionIdle(session)) {
                    return next(new Error("Socket.IO: session revoked"));
                }
                socket.data.jti = decoded.jti;
            }

            const user = await loadSocketUser(decoded);
            if (!user) {
                return next(new Error("Socket.IO: account not authorized"));
            }

            socket.data.authenticated = true;
            socket.data.userId = String(decoded.userId);
            socket.data.role = decoded.role;
            return next();
        } catch {
            return next(new Error("Socket.IO: authentication failed"));
        }
    });

    io.on("connection", (socket) => {
        if (socket.data.authenticated) {
            socket.join(userRoom(socket.data.userId));
            // Note: We don't join role rooms to prevent broadcasting to all users
        }

        // WebSockets security guard: Rate Limiter & Message Capping
        const maxEventsPerMinute = 120;
        const maxMessageSize = 20 * 1024; // 20KB limit
        let eventTimestamps = [];

        socket.use(([event, ...args], next) => {
            // 1. Message size check
            try {
                const serialized = JSON.stringify({ event, args });
                if (serialized.length > maxMessageSize) {
                    console.warn(`🔒 [Socket.IO] DISCONNECT: Packet size exceeded 20KB limit from socketId=${socket.id}`);
                    socket.emit("error", { message: "Packet size exceeded 20KB limit." });
                    return socket.disconnect(true);
                }
            } catch (err) {
                return next(new Error("Invalid packet payload serialization."));
            }

            // 2. Rate limit check (rolling 1-minute window)
            const now = Date.now();
            eventTimestamps = eventTimestamps.filter(t => now - t < 60000);
            if (eventTimestamps.length >= maxEventsPerMinute) {
                console.warn(`🔒 [Socket.IO] DISCONNECT: Rate limit exceeded (>120/min) from socketId=${socket.id}`);
                socket.emit("error", { message: "Rate limit exceeded. Too many requests." });
                return socket.disconnect(true);
            }
            eventTimestamps.push(now);
            next();
        });

        // Prevent unauthorized room joins
        socket.on("join", (room) => {
            console.warn(`🔒 [Socket.IO] Unauthorized room join attempt: ${room} from socketId=${socket.id}`);
            // Don't allow clients to join arbitrary rooms
        });

        socket.on("disconnect", () => {});

        handleDeliveryAck(io, socket);

        // Relay "chat:typing" status between thread participants. The sender
        // is verified against the thread before forwarding, so an attacker can
        // only spoof their own typing state for a thread they belong to.
        socket.on("chat:typing", async (payload = {}) => {
            // Reject if not authenticated
            if (!socket.data.authenticated) return;

            const { threadId, isTyping } = payload;

            // Validate threadId is a valid ObjectId
            if (!threadId || typeof threadId !== 'string' || !mongoose.Types.ObjectId.isValid(threadId)) return;

            // Validate isTyping is a boolean
            if (typeof isTyping !== 'boolean') return;

            try {
                const thread = await ChatThread.findById(threadId)
                    .select("patientId doctorId status")
                    .lean();
                if (!thread) return;

                // Reject if thread is closed
                if (thread.status === "closed") return;

                const senderId = socket.data.userId;
                let peerId = null;
                if (String(thread.patientId) === senderId) peerId = thread.doctorId;
                else if (String(thread.doctorId) === senderId) peerId = thread.patientId;
                if (!peerId) return;

                io.to(userRoom(String(peerId))).emit("chat:typing", {
                    threadId: String(threadId),
                    peerRole: socket.data.role,
                    isTyping: Boolean(isTyping)
                });
            } catch (err) {
                console.error("[Socket.IO] chat:typing relay failed:", err.message);
            }
        });
    });

    return io;
};

/**
 * Delivery receipts: the recipient's device acknowledges messages it has
 * received; the sender then sees two ticks. Only the recipient participant
 * can mark a message delivered.
 */
const handleDeliveryAck = (io, socket) => {
    socket.on("chat:delivered", async (payload = {}) => {
        if (!socket.data.authenticated) return;
        const { threadId } = payload;
        const ids = Array.isArray(payload.messageIds) ? payload.messageIds.slice(0, 200) : [];
        if (!threadId || typeof threadId !== "string" || !mongoose.Types.ObjectId.isValid(threadId)) return;
        const validIds = ids.filter((id) => typeof id === "string" && mongoose.Types.ObjectId.isValid(id));
        if (validIds.length === 0) return;
        try {
            const thread = await ChatThread.findById(threadId).select("patientId doctorId").lean();
            if (!thread) return;
            const me = socket.data.userId;
            let peerId = null;
            if (String(thread.patientId) === me) peerId = thread.doctorId;
            else if (String(thread.doctorId) === me) peerId = thread.patientId;
            if (!peerId) return;

            const filter = { _id: { $in: validIds }, threadId, senderId: peerId, deliveredAt: null };
            const pending = await ChatMessage.find(filter).select("_id").lean();
            if (pending.length === 0) return;
            const deliveredAt = new Date();
            await ChatMessage.updateMany(filter, { $set: { deliveredAt } });
            io.to(userRoom(String(peerId))).emit("chat:delivered", {
                threadId,
                messageIds: pending.map((m) => String(m._id)),
                deliveredAt
            });
        } catch (err) {
            console.error("[Socket.IO] chat:delivered failed:", err.message);
        }
    });
};

export const userRoom = (userId) => `user:${userId}`;
export const roleRoom = (role) => `role:${role}`;

export const getIO = () => {
    if (!io) {
        throw new Error("Socket.io not initialized!");
    }
    return io;
};

export const emitToUser = (userId, event, payload) => {
    if (!io || !userId) return;
    io.to(userRoom(userId)).emit(event, payload);
};

export const emitToRole = (role, event, payload) => {
    if (!io || !role) return;
    io.to(roleRoom(role)).emit(event, payload);
};
