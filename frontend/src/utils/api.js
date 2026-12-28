import { clearAuthStorage, getAuthToken, getTokenRole, replaceAuthToken } from './authStorage';
import { ADMIN_PATH } from './config';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getCookie = (name) => {
    if (typeof document === 'undefined') return null;
    const match = document.cookie.match(new RegExp(`(?:^|; )${name.replace(/[.$?*|{}()[\]\\/+^]/g, '\\$&')}=([^;]*)`));
    return match ? decodeURIComponent(match[1]) : null;
};

const PUBLIC_AUTH_PATHS = [
    '/api/patient/login',
    '/api/patient/signup',
    '/api/patient/google-login',
    '/api/patient/phone-login',
    '/api/doctor/login',
    '/api/doctor/signup',
    '/api/clinic/assistant/login',
    '/api/clinic/assistant/google-login',
    '/api/auth/device/verify',
    '/api/auth/device/resend',
    `/api${ADMIN_PATH}/login`,
    `/api${ADMIN_PATH}/clear-session`,
    `/api${ADMIN_PATH}/signup`,
    `/api${ADMIN_PATH}/mfa/verify-login`,
];

/** Login page based on where the user is in the app — never use API URL paths */
const getLoginRedirect = (userRole) => {
    const pathname = window.location.pathname;

    if (pathname.startsWith('/assistant')) return '/assistant/login';
    if (pathname.startsWith('/doctor')) return '/doctor/login';
    if (pathname.startsWith(ADMIN_PATH) || pathname.startsWith('/admin')) return `${ADMIN_PATH}/login`;

    if (userRole === 'assistant') return '/assistant/login';
    if (userRole === 'doctor') return '/doctor/login';
    if (userRole === 'admin') return `${ADMIN_PATH}/login`;

    return '/patient/login';
};

const isProtectedAppRoute = () => {
    const pathname = window.location.pathname;
    if (pathname === '/patient' || (pathname.startsWith('/patient/') && !['/patient/login', '/patient/signup', '/patient/forgot-password', '/patient/verify-otp'].includes(pathname))) {
        return true;
    }
    if (pathname.startsWith('/doctor/') && !['/doctor/login', '/doctor/signup', '/doctor/forgot-password'].includes(pathname)) {
        return true;
    }
    if (pathname.startsWith('/assistant/') && pathname !== '/assistant/login') {
        return true;
    }
    if ((pathname.startsWith(ADMIN_PATH) || pathname.startsWith('/admin/')) && !pathname.endsWith('/login') && !pathname.endsWith('/signup')) {
        return true;
    }
    return false;
};

const PUBLIC_PASSWORD_RECOVERY_PATHS = [
    '/api/patient/find-account',
    '/api/patient/send-otp',
    '/api/patient/verify-otp',
    '/api/patient/reset-password',
    '/api/patient/verify-phone-reset',
    '/api/patient/reset-password-phone',
    '/api/doctor/find-account',
    '/api/doctor/send-otp',
    '/api/doctor/verify-otp',
    '/api/doctor/reset-password',
    '/api/doctor/verify-phone-reset',
    '/api/doctor/reset-password-phone',
    '/api/clinic/assistant/find-account',
    '/api/clinic/assistant/send-otp',
    '/api/clinic/assistant/verify-otp',
    '/api/clinic/assistant/reset-password',
];

const isPublicApiPath = (path) => {
    if (PUBLIC_AUTH_PATHS.some((p) => path.startsWith(p))) return true;
    if (PUBLIC_PASSWORD_RECOVERY_PATHS.some((p) => path.startsWith(p))) return true;
    if (path.startsWith('/api/doctor/approved')) return true;
    if (path.startsWith('/api/doctor/top-rated')) return true;
    if (path.startsWith('/api/doctor/next-slots')) return true;
    if (path.startsWith('/api/doctor/check-status')) return true;
    if (path.startsWith('/api/doctor/validate')) return true;
    if (path.startsWith('/api/health')) return true;
    if (/^\/api\/doctor\/[a-f\d]{24}$/i.test(path)) return true;
    if (path.startsWith('/api/patient/doctors/') && path.endsWith('/reviews')) return true;
    if (path.startsWith('/api/patient/ai-recommend')) return true;
    if (path.startsWith('/api/patient/ai/')) return true;
    return false;
};

const clearServerAuthCookies = () => {
    const baseUrl = API_URL.endsWith('/') ? API_URL.slice(0, -1) : API_URL;
    fetch(`${baseUrl}/api${ADMIN_PATH}/clear-session`, {
        method: 'POST',
        credentials: 'include',
    }).catch(() => {});
};

const api = async (endpoint, options = {}) => {
    const baseUrl = API_URL.endsWith('/') ? API_URL.slice(0, -1) : API_URL;
    const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = `${baseUrl}${path}`;
    const isPublicRoute = isPublicApiPath(path);

    const token = options.skipAuth ? null : getAuthToken();
    const hasCookieAuth = Boolean(getCookie('doclink_token') || getCookie('doclink_csrf'));

    // Cookie (HttpOnly) can authenticate even when sessionStorage token is missing
    if (!options.skipAuth && !isPublicRoute && !token && !hasCookieAuth && !localStorage.getItem('authRole')) {
        const error = new Error('Please sign in to continue.');
        error.status = 401;
        error.code = 'NO_TOKEN';
        throw error;
    }

    const csrf = getCookie('doclink_csrf');
    const defaultHeaders = {
        ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(csrf ? { 'X-CSRF-Token': csrf } : {}),
        ...options.headers,
    };

    let body = options.body;
    if (body && !(body instanceof FormData) && typeof body === 'object') {
        body = JSON.stringify(body);
    }

    const config = {
        ...options,
        body,
        headers: defaultHeaders,
        credentials: 'include',
    };

    try {
        const response = await fetch(url, config);

        // Rolling session: the server swapped our token for a fresh one.
        const refreshed = response.headers.get('x-auth-token');
        if (refreshed && token && refreshed !== token) replaceAuthToken(refreshed);

        const contentType = response.headers.get('content-type');
        let data;
        if (contentType && contentType.includes('application/json')) {
            const text = await response.text();
            try {
                data = JSON.parse(text);
            } catch (e) {
                console.error('Failed to parse JSON response. Content:', text);
                throw new Error('Something went wrong. Please try again.');
            }
        } else {
            const text = await response.text();
            console.error('Non-JSON response received:', text.substring(0, 200));
            throw new Error('Something went wrong. Please try again.');
        }

        const isPublicAuth = PUBLIC_AUTH_PATHS.some((p) => path.startsWith(p));
        const isPasswordRecovery = PUBLIC_PASSWORD_RECOVERY_PATHS.some((p) => path.startsWith(p));

        if ((response.status === 401 || (response.status === 403 && (data.deleted || data.suspended || data.code === 'CSRF_FAILED'))) && !isPublicAuth && !isPasswordRecovery) {
            const userRole = getTokenRole(token) || localStorage.getItem('authRole');
            clearAuthStorage();
            clearServerAuthCookies();

            if ((token || hasCookieAuth) && isProtectedAppRoute()) {
                if (data.deleted) {
                    sessionStorage.setItem('authError', data.message || 'Your account has been permanently removed by an administrator.');
                } else if (data.suspended) {
                    sessionStorage.setItem('authError', data.message || 'Your account has been suspended. Please contact support.');
                } else if (data.code === 'MFA_REQUIRED') {
                    sessionStorage.setItem('authError', 'Please sign in again and enter your authenticator code.');
                } else if (data.code === 'CSRF_FAILED') {
                    sessionStorage.setItem('authError', 'Session conflict detected. Please sign in again.');
                } else {
                    sessionStorage.setItem('authError', data.message || 'Your session has expired. Please sign in again.');
                }
            }

            if ((token || hasCookieAuth) && isProtectedAppRoute()) {
                window.location.href = getLoginRedirect(userRole);
            }

            const error = new Error(data.message || 'Please sign in to continue.');
            error.field = data.field;
            error.data = data;
            error.status = response.status;
            throw error;
        }

        if ((response.status === 401 || response.status === 403) && isPublicAuth) {
            if (data.code === 'CSRF_FAILED') {
                clearServerAuthCookies();
            }
            const error = new Error(data.message || 'Invalid email or password.');
            error.field = data.field;
            error.data = data;
            error.status = response.status;
            throw error;
        }

        if (!response.ok) {
            const error = new Error(data.message || 'Something went wrong. Please try again.');
            error.data = data;
            error.field = data.field;
            error.status = response.status;
            throw error;
        }

        return data;
    } catch (error) {
        if (error.code !== 'NO_TOKEN') {
            console.error('API Error:', error);
        }
        throw error;
    }
};

export { API_URL };
export default api;
