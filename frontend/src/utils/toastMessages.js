/**
 * Maps API / technical errors to short, user-friendly toast copy.
 * Use getErrorMessage() for toast.error and getSuccessMessage() for toast.success
 * when the text may come from the server or caught exceptions.
 */
import toast from 'react-hot-toast';

const DEFAULT_ERROR = 'Something went wrong. Please try again.';
const DEFAULT_NETWORK = 'Unable to connect. Please check your internet and try again.';

/** Patterns that indicate developer-only text — never show these to users */
const TECHNICAL_PATTERNS = [
    { test: /invalid json|failed to parse json|unexpected response format/i, message: DEFAULT_ERROR },
    { test: /backend logs|\[object object\]/i, message: DEFAULT_ERROR },
    { test: /failed to fetch|networkerror|network error|unable to connect|econnrefused|etimedout/i, message: DEFAULT_NETWORK },
    { test: /^server error$/i, message: DEFAULT_ERROR },
    { test: /endpoint .+ not found/i, message: 'This action is not available right now. Please try again later.' },
    { test: /e11000|duplicate key/i, message: 'This information is already registered. Please use different details.' },
    { test: /no_token|please sign in to continue/i, message: 'Please sign in to continue.' },
    { test: /not authorized|unauthorized|forbidden|401|403/i, message: 'Your session has expired. Please sign in again.' },
    { test: /token failed|no token|invalid token|jwt/i, message: 'Your session has expired. Please sign in again.' },
    { test: /session token|could not save session/i, message: 'Sign-in failed. Please try again.' },
    { test: /mongodb|mongoose|cast to objectid|validation failed:/i, message: DEFAULT_ERROR },
    { test: /typeerror|referenceerror|syntaxerror/i, message: DEFAULT_ERROR },
    { test: /\/api\//i, message: DEFAULT_ERROR },
    { test: /stack trace|at \w+\./i, message: DEFAULT_ERROR },
    // OpenAI / GPT / API errors — never show to users
    { test: /openai|gpt-?\d|chat\.completions|max_tokens|completion_tokens|prompt_tokens|token type|model_not_found|insufficient_quota|invalid_api_key|OPENAI_MODEL|\.env/i, message: 'AI assistant is temporarily unavailable. Please try again later.' },
    { test: /context_length|maximum context|token limit|too many tokens/i, message: 'Your message is too long. Please shorten it and try again.' },
    // An exhausted prepaid balance is NOT a busy server: waiting and retrying
    // can never succeed, so never send users into a retry loop. Match before
    // the generic 429 rule, because OpenAI's credit error text contains "429".
    { test: /no credits remaining|credit_balance_exhausted|insufficient.?balance|add credits to continue/i, message: 'The AI assistant is unavailable right now. You can still find a doctor or book an appointment.' },
    // Only show "AI is busy" for actual AI endpoints — never for normal API 429s
    // (like loading doctor profile, appointments, inbox, or chats).
    { test: /too many ai requests|ai is busy/i, message: 'AI is busy right now. Please wait a moment and try again.' },
    { test: /rate.?limit|too many requests|429/i, message: 'Too many requests right now. Please wait a moment and try again.' },
    { test: /ai took too long|timed out/i, message: 'AI took too long to respond. Please try again.' },
];

/** Known backend messages that are already clear for users */
const FRIENDLY_EXACT = new Set([
    'incorrect password',
    'invalid or wrong email',
    'invalid credentials',
    'doctor not found',
    'patient not found',
    'review not found',
    'account not found',
    'invalid otp',
    'otp expired',
    'passwords do not match',
    'please enter a valid email address',
    'please sign in to continue.',
    'your account has been permanently removed by an administrator.',
    'this account has been permanently removed by an administrator.',
    'your account has been suspended. please contact admin.',
    'title and message are required',
    'announcement published!',
    'announcement deleted',
    'review deleted successfully',
    'profile updated successfully',
    'password updated successfully!',
    'password changed successfully',
    'identity verified!',
    'account verified! otp sent to your email.',
    'otp sent to your email!',
    'logged out successfully',
    'pdf downloaded successfully',
    'ai assistant is temporarily unavailable. please try again later.',
    'ai took too long to respond. please try again.',
    'ai is busy right now. please wait a moment and try again.',
    'your message is too long. please shorten it and try again.',
    'could not understand audio. please speak clearly.',
    'speech generation failed. please try again.',
    'please describe your symptoms.',
]);

const looksTechnical = (text) => {
    if (!text || typeof text !== 'string') return true;
    const trimmed = text.trim();
    if (!trimmed) return true;

    // Code-like snippets, API dumps, JSON error bodies
    if (/[{}[\]<>]|\.js:|\.jsx:|undefined|null exception|"type":|"param":|"code":/i.test(trimmed)) return true;

    // AI / developer jargon
    if (/openai|gpt-?\d|max_tokens|completion_tokens|prompt_tokens|chat\.completions/i.test(trimmed)) return true;

    // Developer-style prefixes
    if (/^(error:|failed:|format error:|invalid start:)/i.test(trimmed)) return true;

    // Toast messages should stay short — long text is almost always a raw API dump
    if (trimmed.length > 120) return true;

    return false;
};

const extractRawMessage = (source) => {
    if (!source) return '';
    if (typeof source === 'string') return source.trim();
    if (typeof source.message === 'string') return source.message.trim();
    if (typeof source?.data?.message === 'string') return source.data.message.trim();
    return '';
};

/**
 * @param {unknown} error - Error object, API response, or string
 * @param {string} [fallback] - User-friendly fallback when message is missing or technical
 */
export const getErrorMessage = (error, fallback = DEFAULT_ERROR) => {
    const raw = extractRawMessage(error);
    if (!raw) return fallback;

    const lower = raw.toLowerCase();
    if (FRIENDLY_EXACT.has(lower)) {
        return raw.charAt(0).toUpperCase() + raw.slice(1);
    }

    for (const { test, message } of TECHNICAL_PATTERNS) {
        if (test.test(raw)) return message;
    }

    if (looksTechnical(raw)) return fallback;

    return raw;
};

/**
 * @param {unknown} source - Success message string or API response
 * @param {string} [fallback] - Fallback when message is missing or technical
 */
export const getSuccessMessage = (source, fallback) => {
    const raw = extractRawMessage(source);
    if (!raw) return fallback || 'Done successfully!';

    if (looksTechnical(raw)) return fallback || 'Done successfully!';

    return raw;
};

/** Reusable validation copy */
export const TOAST = {
    phoneUseLocalFormat: 'Please enter your phone as 03XXXXXXXXX (11 digits, starting with 0).',
    phoneNoCountryCode: 'Do not use +92 or 92. Enter 11 digits starting with 0, e.g. 03001234567.',
    phoneMustStartWithZero: 'Phone number must start with 0.',
    enterFullName: 'Please enter the full name (at least 2 characters).',
    enterValidPhone: 'Please enter a valid 11-digit phone number (e.g. 03001234567).',
    selectSlot: 'Please select an available appointment slot.',
    signInFailed: 'Sign-in failed. Please check your details and try again.',
    sessionExpired: 'Your session has expired. Please sign in again.',
    locationNotFound: 'We could not find that address. Please try a different search or pick on the map.',
    locationUnsupported: 'Location is not supported on this device. Please enter your address manually.',
    locationDenied: 'Location access was denied. Please allow location or enter your address manually.',
    loadFailed: 'Could not load data. Please refresh and try again.',
    saveFailed: 'Could not save changes. Please try again.',
    deleteFailed: 'Could not delete. Please try again.',
    updateFailed: 'Could not update. Please try again.',
    bookingFailed: 'Booking failed. Please try again or choose another slot.',
    registrationFailed: 'Registration failed. Please try again.',
    loginFailed: 'Sign-in failed. Please check your email and password.',
    otpInvalid: 'The code is incorrect or has expired. Please try again.',
    otpSendFailed: 'Could not send verification code. Please try again.',
    passwordMismatch: 'Passwords do not match.',
    passwordTooShort: 'Password must be at least 6 characters.',
    requiredFields: 'Please fill in all required fields.',
    selectFileFirst: 'Please select a file first.',
    aiUnavailable: 'AI assistant is temporarily unavailable. Please try again later.',
    aiBusy: 'AI is busy right now. Please wait a moment and try again.',
    aiTimeout: 'AI took too long to respond. Please try again.',
    aiMessageTooLong: 'Your message is too long. Please shorten it and try again.',
    pdfFailed: 'Could not download PDF. Please use the Print option instead.',
};

/** Single logout toast — prevents stacked “Logged out” messages */
export const LOGOUT_CONFIRM_TOAST_ID = 'doclink-logout-confirm';
export const LOGOUT_SUCCESS_TOAST_ID = 'doclink-logout-success';

let logoutInProgress = false;

export const beginLogoutOnce = () => {
    if (logoutInProgress) return false;
    logoutInProgress = true;
    return true;
};

export const resetLogoutGuard = () => {
    logoutInProgress = false;
};

export const showLogoutConfirmToast = (renderContent, options = {}) => {
    if (logoutInProgress) return;
    // Same id replaces any previous confirm — never stacks
    return toast(renderContent, {
        id: LOGOUT_CONFIRM_TOAST_ID,
        duration: 6000,
        position: 'top-center',
        style: {
            borderRadius: '1.5rem',
            background: '#fff',
            color: '#333',
            boxShadow: '0 20px 50px rgba(0,0,0,0.1)',
            border: '1px solid #f1f5f9',
            padding: '16px'
        },
        ...options
    });
};

export const showLogoutSuccessToast = (message = 'Logged out successfully') => {
    toast.dismiss(LOGOUT_CONFIRM_TOAST_ID);
    toast.success(message, { id: LOGOUT_SUCCESS_TOAST_ID, duration: 2500 });
    // Unlock after toast so the next login session can log out again
    setTimeout(() => {
        logoutInProgress = false;
    }, 3000);
};

export default getErrorMessage;
