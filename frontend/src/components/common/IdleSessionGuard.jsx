import { useEffect, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { showLogoutSuccessToast } from '../../utils/toastMessages';

/** Idle time before auto-logout (ms) */
export const IDLE_LOGOUT_MS = 30 * 60 * 1000;

const ACTIVITY_EVENTS = ['mousedown', 'keydown', 'touchstart', 'scroll', 'mousemove'];

/**
 * Signs the user out after IDLE_LOGOUT_MS with no interaction.
 * Mount once inside AuthProvider (e.g. in App).
 */
const IdleSessionGuard = () => {
  const { isAuthenticated, logout, role } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const timerRef = useRef(null);
  const lastActiveRef = useRef(Date.now());

  useEffect(() => {
    if (!isAuthenticated) {
      if (timerRef.current) clearTimeout(timerRef.current);
      return undefined;
    }

    // Skip idle logout on public auth pages
    const path = location.pathname || '';
    if (
      path.includes('/login') ||
      path.includes('/signup') ||
      path.includes('/forgot-password') ||
      path === '/role-selection'
    ) {
      return undefined;
    }

    const doLogout = async () => {
      showLogoutSuccessToast('Signed out due to inactivity');
      await logout(role);
      navigate('/role-selection');
    };

    const resetTimer = () => {
      lastActiveRef.current = Date.now();
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        doLogout();
      }, IDLE_LOGOUT_MS);
    };

    resetTimer();
    ACTIVITY_EVENTS.forEach((evt) => window.addEventListener(evt, resetTimer, { passive: true }));

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      ACTIVITY_EVENTS.forEach((evt) => window.removeEventListener(evt, resetTimer));
    };
  }, [isAuthenticated, logout, role, navigate, location.pathname]);

  return null;
};

export default IdleSessionGuard;
