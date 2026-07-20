/**
 * Firebase Phone Auth helper — real SMS OTP without Twilio.
 *
 * Flow:
 *   1. sendPhoneOtp(phone)          -> Firebase sends the SMS, returns a confirmation
 *   2. confirmPhoneOtp(conf, code)  -> verifies the 6-digit code, returns an ID token
 *   3. POST the ID token to /api/patient/phone-login -> backend verifies + issues session
 *
 * The Firebase SDK is imported lazily so it is only downloaded
 * when a user actually chooses phone login.
 */

let firebaseAuthPromise = null;

const loadFirebaseAuth = () => {
  if (!firebaseAuthPromise) {
    firebaseAuthPromise = (async () => {
      const { initializeApp, getApps } = await import('firebase/app');
      const { getAuth, RecaptchaVerifier, signInWithPhoneNumber } = await import('firebase/auth');

      const config = {
        apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
        authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
        projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
        appId: import.meta.env.VITE_FIREBASE_APP_ID
      };

      if (!config.apiKey || !config.projectId) {
        throw new Error('Firebase is not configured. Check VITE_FIREBASE_* keys in frontend/.env');
      }

      const app = getApps().length ? getApps()[0] : initializeApp(config);
      const auth = getAuth(app);
      auth.useDeviceLanguage();

      return { auth, RecaptchaVerifier, signInWithPhoneNumber };
    })();
  }
  return firebaseAuthPromise;
};

/** Converts a Pakistani number in any common format to E.164 (+92300...). */
export const toE164Pakistan = (phone) => {
  let digits = (phone || '').replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('92')) digits = digits.substring(2);
  if (digits.startsWith('0')) digits = digits.substring(1);
  // Pakistani mobiles are 3XXXXXXXXX (10 digits) after the country code
  if (digits.length !== 10 || !digits.startsWith('3')) return null;
  return `+92${digits}`;
};

let recaptchaVerifier = null;

const resetRecaptcha = () => {
  if (recaptchaVerifier) {
    try { recaptchaVerifier.clear(); } catch { /* already cleared */ }
    recaptchaVerifier = null;
  }
};

/**
 * Sends an SMS OTP to the given Pakistani phone number.
 * Requires an empty <div id="recaptcha-container" /> in the DOM
 * (invisible reCAPTCHA anchors to it).
 * Returns a Firebase confirmation object — pass it to confirmPhoneOtp.
 */
export const sendPhoneOtp = async (phone, containerId = 'recaptcha-container') => {
  const { auth, RecaptchaVerifier, signInWithPhoneNumber } = await loadFirebaseAuth();

  const e164 = toE164Pakistan(phone);
  if (!e164) {
    const err = new Error('Enter a valid Pakistani mobile number, e.g. 03001234567');
    err.code = 'auth/invalid-phone-number';
    throw err;
  }

  if (!recaptchaVerifier) {
    recaptchaVerifier = new RecaptchaVerifier(auth, containerId, { size: 'invisible' });
  }

  try {
    return await signInWithPhoneNumber(auth, e164, recaptchaVerifier);
  } catch (err) {
    // A failed challenge cannot be reused — recreate it on the next attempt
    resetRecaptcha();
    throw err;
  }
};

/** Confirms the 6-digit SMS code and returns a Firebase ID token for the backend. */
export const confirmPhoneOtp = async (confirmation, code) => {
  const result = await confirmation.confirm(code.trim());
  const idToken = await result.user.getIdToken();
  resetRecaptcha();
  return idToken;
};

/** Maps Firebase auth error codes to messages users can act on. */
export const getPhoneAuthErrorMessage = (err) => {
  switch (err?.code) {
    case 'auth/invalid-phone-number':
      return err.message?.includes('03001234567')
        ? err.message
        : 'That phone number looks invalid. Use the format 03001234567.';
    case 'auth/invalid-verification-code':
      return 'Wrong code. Check the SMS and try again.';
    case 'auth/code-expired':
      return 'This code has expired. Request a new one.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/billing-not-enabled':
      return 'SMS is not enabled on the Firebase project yet (Blaze plan required).';
    case 'auth/network-request-failed':
      return 'Network error. Check your internet connection and try again.';
    default:
      return err?.message || 'Phone verification failed. Please try again.';
  }
};
