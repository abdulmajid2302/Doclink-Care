// Obscure admin UI path — must match backend ADMIN_PATH (default: /master-panel)
// Set VITE_ADMIN_PATH in frontend/.env. Public /admin/* always redirects home.
const normalizeAdminPath = (value) => {
  let cleaned = String(value || '/master-panel')
    .replace(/^\uFEFF/, '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .replace(/\/+$/, '');
  if (!cleaned) return '/master-panel';
  if (!cleaned.startsWith('/')) cleaned = `/${cleaned}`;
  // Common typo from env: /master-pane → /master-panel
  if (cleaned === '/master-pane') return '/master-panel';
  return cleaned;
};

export const ADMIN_PATH = normalizeAdminPath(import.meta.env.VITE_ADMIN_PATH);
