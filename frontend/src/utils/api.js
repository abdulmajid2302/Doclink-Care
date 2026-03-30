const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const api = async (endpoint, options = {}) => {
    const baseUrl = API_URL.endsWith('/') ? API_URL.slice(0, -1) : API_URL;
    const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = `${baseUrl}${path}`;


    // Default headers
    const token = localStorage.getItem('token');
    const defaultHeaders = {
        ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    };

    // Handle body serialization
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
        credentials: 'include', // Important for sessions
    };

    try {
        const response = await fetch(url, config);

        // Check if response is JSON
        const contentType = response.headers.get('content-type');
        let data;
        if (contentType && contentType.includes('application/json')) {
            const text = await response.text();
            try {
                data = JSON.parse(text);
            } catch (e) {
                console.error('Failed to parse JSON response. Content:', text);
                // If it's literally "[object Object]", it usually means a server-side res.send(obj) 
                // where Express stringified an object incorrectly or a middleware caught an error.
                throw new Error(text === '[object Object]'
                    ? 'Server returned an invalid object string. Check backend logs.'
                    : `Invalid JSON response: ${text.substring(0, 100)}`);
            }
        } else {
            const text = await response.text();
            console.error('Non-JSON response received:', text.substring(0, 200));
            throw new Error('Server returned an unexpected response format');
        }

        if (response.status === 401 || response.status === 403) {
            // Session expired, user removed, or blocked
            console.warn('Session expired or unauthorized. Logging out...');

            // If account was permanently deleted by admin, force-redirect immediately
            if (data.deleted) {
                localStorage.removeItem('patientData');
                localStorage.removeItem('doctorData');
                localStorage.removeItem('token');
                sessionStorage.setItem('authError', data.message || 'Your account has been permanently removed by an administrator.');
                window.location.href = '/patient/login';
                const error = new Error(data.message || 'Account deleted');
                error.field = data.field;
                error.data = data;
                throw error;
            }

            localStorage.removeItem('patientData');
            localStorage.removeItem('doctorData');
            localStorage.removeItem('adminData');
            localStorage.removeItem('token');

            const error = new Error(data.message || 'Unauthorized');
            error.field = data.field;
            error.data = data;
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
