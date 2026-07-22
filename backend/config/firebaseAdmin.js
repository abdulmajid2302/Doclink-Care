/**
 * Firebase Admin — used only to VERIFY phone-auth ID tokens issued to the
 * frontend after a successful SMS OTP. Verification needs nothing more than
 * the project ID (signatures are checked against Google's public keys), so
 * no service-account JSON is required.
 *
 * Notes:
 * - firebase-admin v14+ removed the legacy namespaced API (admin.apps /
 *   admin.app()), so we use the modular API.
 * - The modules are imported lazily (dynamic import) because
 *   'firebase-admin/auth' eagerly pulls in the ESM-only 'jose' package,
 *   which breaks Jest when it is loaded at module import time.
 */
let cachedAuth = null;

const getFirebaseAuth = async () => {
  if (!cachedAuth) {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    if (!projectId) {
      throw new Error('FIREBASE_PROJECT_ID is not set in .env');
    }
    const [{ initializeApp, getApps, getApp }, { getAuth }] = await Promise.all([
      import('firebase-admin/app'),
      import('firebase-admin/auth')
    ]);
    const app = getApps().length ? getApp() : initializeApp({ projectId });
    cachedAuth = getAuth(app);
  }
  return cachedAuth;
};

/**
 * Verifies a Firebase ID token and returns the decoded payload.
 * Throws if the token is invalid, expired, or from another project.
 */
export const verifyFirebaseIdToken = async (idToken) => {
  const auth = await getFirebaseAuth();
  return auth.verifyIdToken(idToken);
};
