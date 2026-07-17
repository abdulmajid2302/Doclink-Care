import {
  listSessionsForUser,
  revokeAllSessionsForUser,
  revokeSessionByIdForUser,
  revokeSessionByJti
} from '../utils/sessionService.js';
import { clearAuthCookies } from '../utils/authCookies.js';

/**
 * GET sessions for the authenticated user
 */
export const getMySessions = async (req, res) => {
  try {
    const sessions = await listSessionsForUser(req.user._id, req.userRole, req.tokenJti);
    return res.json({ success: true, data: sessions });
  } catch (error) {
    console.error('getMySessions error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load sessions' });
  }
};

/**
 * DELETE one session by id (cannot be used to keep using a revoked device)
 */
export const revokeMySession = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await revokeSessionByIdForUser(id, req.user._id, req.userRole);
    if (!result.modifiedCount) {
      return res.status(404).json({ success: false, message: 'Session not found or already ended' });
    }
    return res.json({ success: true, message: 'Device signed out' });
  } catch (error) {
    console.error('revokeMySession error:', error);
    return res.status(500).json({ success: false, message: 'Failed to sign out device' });
  }
};

/**
 * DELETE all other sessions (keep current), or all if body.all === true
 * body: { all?: boolean } — if all true, also revoke current (caller should clear local token)
 */
export const revokeMyOtherSessions = async (req, res) => {
  try {
    const logoutEverywhere = Boolean(req.body?.all);
    const result = await revokeAllSessionsForUser(req.user._id, req.userRole, {
      exceptJti: logoutEverywhere ? undefined : req.tokenJti
    });

    if (logoutEverywhere && req.tokenJti) {
      await revokeSessionByJti(req.tokenJti);
    }

    return res.json({
      success: true,
      message: logoutEverywhere ? 'Signed out of all devices' : 'Signed out of other devices',
      revoked: result.modifiedCount || 0
    });
  } catch (error) {
    console.error('revokeMyOtherSessions error:', error);
    return res.status(500).json({ success: false, message: 'Failed to sign out devices' });
  }
};

/**
 * Shared logout: revoke current session jti
 */
export const logoutCurrentSession = async (req, res) => {
  try {
    if (req.tokenJti) {
      await revokeSessionByJti(req.tokenJti);
    }
    clearAuthCookies(res);
    return res.status(200).json({ success: true, message: 'Logout successful' });
  } catch (error) {
    console.error('logoutCurrentSession error:', error);
    clearAuthCookies(res);
    return res.status(200).json({ success: true, message: 'Logout successful' });
  }
};
