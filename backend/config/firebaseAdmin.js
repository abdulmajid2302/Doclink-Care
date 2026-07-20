import admin from 'firebase-admin';

/**
 * Firebase Admin — used only to VERIFY phone-auth ID tokens issued to the
 * frontend after a successful SMS OTP. Verification needs nothing more than
 * the project ID (signatures are checked against Google's public keys), so
 * no service-account JSON is required.
 */
let app = null;

const getFirebaseApp = () => {
  if (!app) {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    if (!projectId) {
      throw new Error('FIREBASE_PROJECT_ID is not set in .env');
    }
    app = admin.apps.length
      ? admin.app()
      : admin.initializeApp({ projectId });
  }
  return app;
};

/**
 * Verifies a Firebase ID token and returns the decoded payload.
 * Throws if the token is invalid, expired, or from another project.
 */
export const verifyFirebaseIdToken = async (idToken) => {
  return getFirebaseApp().auth().verifyIdToken(idToken);
};
