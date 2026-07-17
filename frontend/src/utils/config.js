// Obscure admin UI path — must match backend ADMIN_PATH (default: /master-panel)
// Set VITE_ADMIN_PATH in frontend/.env. Public /admin/* always redirects home.
export const ADMIN_PATH = (import.meta.env.VITE_ADMIN_PATH || '/master-panel').replace(/\/$/, '') || '/master-panel';
