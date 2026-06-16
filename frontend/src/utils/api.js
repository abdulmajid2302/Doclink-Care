import { clearAuthStorage } from './authStorage';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const PUBLIC_AUTH_PATHS = [
    '/api/patient/login',
    '/api/patient/signup',
    '/api/patient/google-login',
    '/api/doctor/login',
    '/api/clinic/assistant/login',
];

const api = async (endpoint, options = {}) => {
    const baseUrl = API_URL.endsWith('/') ? API_URL.slice(0, -1) : API_URL;
    const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = `${baseUrl}${path}`;

    const token = options.skipAuth ? null : localStorage.getItem('token');
    const defaultHeaders = {
        ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    };

    let body = options.body;
    if (body && !(body instanceof FormData) && typeof body === 'object') {
        body = JSON.stringify(body);
    }

    const config = {
        ...options,
        body,
        headers: {
            ...defaultHeaders,
            ...options.headers,
        },
        credentials: 'include',
    };

    try {
        const response = await fetch(url, config);

        const contentType = response.headers.get('content-type');
        let data;
        if (contentType && contentType.includes('application/json')) {
            const text = await response.text();
            try {
                data = JSON.parse(text);
            } catch (e) {
                console.error('Failed to parse JSON response. Content:', text);
                throw new Error(text === '[object Object]'
                    ? 'Server returned an invalid object string. Check backend logs.'
                    : `Invalid JSON response: ${text.substring(0, 100)}`);
            }
        } else {
            const text = await response.text();
            console.error('Non-JSON response received:', text.substring(0, 200));
            throw new Error('Server returned an unexpected response format');
        }

        const isPublicAuth = PUBLIC_AUTH_PATHS.some((p) => path.startsWith(p));

        if ((response.status === 401 || response.status === 403) && !isPublicAuth) {
            console.warn('Session expired or unauthorized. Logging out...');

            if (data.deleted) {
                clearAuthStorage();
                sessionStorage.setItem('authError', data.message || 'Your account has been permanently removed by an administrator.');
                window.location.href = '/patient/login';
                const error = new Error(data.message || 'Account deleted');
                error.field = data.field;
                error.data = data;
                throw error;
            }

            clearAuthStorage();

            const error = new Error(data.message || 'Unauthorized');
            error.field = data.field;
            error.data = data;
            error.status = response.status;
            throw error;
        }

        if ((response.status === 401 || response.status === 403) && isPublicAuth) {
            const error = new Error(data.message || 'Invalid credentials');
            error.field = data.field;
            error.data = data;
            error.status = response.status;
            throw error;
        }

        if (!response.ok) {
            const error = new Error(data.message || 'Something went wrong');
            error.data = data;
            error.field = data.field;
            error.status = response.status;
            throw error;
        }

        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
};

export { API_URL };
export default api;
