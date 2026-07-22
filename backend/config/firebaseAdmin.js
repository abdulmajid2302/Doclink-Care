import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

/**
 * Firebase Admin — used only to VERIFY phone-auth ID tokens issued to the
 * frontend after a successful SMS OTP. Verification needs nothing more than
 * the project ID (signatures are checked against Google's public keys), so
 * no service-account JSON is required.
 *
 * Note: firebase-admin v14+ removed the legacy namespaced API (admin.apps /
 * admin.app()), so we use the modular API here.
 */
let app = null;

const getFirebaseApp = () => {
  if (!app) {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    if (!projectId) {
      throw new Error('FIREBASE_PROJECT_ID is not set in .env');
    }
    app = getApps().length ? getApp() : initializeApp({ projectId });
  }
  return app;
};

/**
 * Verifies a Firebase ID token and returns the decoded payload.
 * Throws if the token is invalid, expired, or from another project.
 */
export const verifyFirebaseIdToken = async (idToken) => {
  return getAuth(getFirebaseApp()).verifyIdToken(idToken);
};
