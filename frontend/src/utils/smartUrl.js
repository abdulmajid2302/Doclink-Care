import { ADMIN_PATH } from './config';
import { getStoredAuth } from './authStorage';

/** Canonical app routes that should resolve without showing a 404. */
export const KNOWN_ROUTES = [
  '/patient',
  '/patient/signup',
  '/patient/login',
  '/patient/forgot-password',
  '/forgot-password',
  '/doctor/signup',
  '/doctor/login',
  '/doctor/home',
  '/doctor/appointments',
  '/doctor/patients',
  '/doctor/pending',
  '/doctor/rejected',
  '/doctor/profile',
  '/doctor/settings',
  '/doctor/profile-settings',
  '/doctor/clinics',
  '/doctor/clinic-desk',
  '/doctor/reviews',
  '/doctor/forgot-password',
  '/assistant/login',
  '/assistant/forgot-password',
  '/assistant/home',
  '/assistant/walk-in',
  '/assistant/slots',
  '/assistant/appointments',
  '/assistant/patients',
  '/assistant/settings',
  '/privacy-policy',
  '/terms-of-service',
  '/help-center',
  `${ADMIN_PATH}/signup`,
  `${ADMIN_PATH}/login`,
  `${ADMIN_PATH}/dashboard`,
  `${ADMIN_PATH}/doctors`,
  `${ADMIN_PATH}/patients`,
  `${ADMIN_PATH}/analytics`,
  `${ADMIN_PATH}/broadcast`,
  `${ADMIN_PATH}/reviews`,
  '/master-panel/signup',
  '/master-panel/login',
  '/master-panel/dashboard',
  '/master-panel/doctors',
  '/master-panel/patients',
  '/master-panel/analytics',
  '/master-panel/broadcast',
  '/master-panel/reviews',
];

/** Friendly / typo aliases → canonical path */
const ALIASES = {
  '/': '/patient',
  '/home': '/patient',
  '/dashboard': '/patient',
  '/app': '/patient',
  '/doctors': '/patient',
  '/find-doctor': '/patient',
  '/find-doctors': '/patient',
  '/book': '/patient',
  '/booking': '/patient',
  '/login': '/patient/login',
  '/signin': '/patient/login',
  '/sign-in': '/patient/login',
  '/signup': '/patient/signup',
  '/sign-up': '/patient/signup',
  '/register': '/patient/signup',
  '/forgot': '/patient/forgot-password',
  '/reset-password': '/patient/forgot-password',
  '/role-selection': '/patient',
  '/roles': '/patient',
  '/doctor': '/doctor/home',
  '/doctor/dashboard': '/doctor/home',
  '/docter': '/doctor/home',
  '/docter/home': '/doctor/home',
  '/docter/login': '/doctor/login',
  '/doctors/login': '/doctor/login',
  '/doctor/sign-in': '/doctor/login',
  '/doctor/sign-up': '/doctor/signup',
  '/doctor/register': '/doctor/signup',
  '/clinic': '/assistant/login',
  '/clinic-desk': '/assistant/login',
  '/assistant': '/assistant/home',
  '/assistant/dashboard': '/assistant/home',
  '/assistant/register': '/assistant/walk-in',
  '/help': '/help-center',
  '/support': '/help-center',
  '/faq': '/help-center',
  '/privacy': '/privacy-policy',
  '/privacy-policy/': '/privacy-policy',
  '/terms': '/terms-of-service',
  '/tos': '/terms-of-service',
  '/terms-of-service/': '/terms-of-service',
  '/admin': '/patient',
  '/administrator': '/patient',
  '/master-pane': '/master-panel/login',
  '/master-pannel': '/master-panel/login',
  '/masterpanel': '/master-panel/login',
};

const normalizePathname = (pathname = '/') => {
  let path = String(pathname || '/').split('?')[0].split('#')[0];
  try {
    path = decodeURIComponent(path);
  } catch {
    // keep raw path if decode fails
  }
  path = path.replace(/\\/g, '/').replace(/\/{2,}/g, '/');
  if (!path.startsWith('/')) path = `/${path}`;
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
  return path;
};

const levenshtein = (a, b) => {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;
  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
};

const homeForRole = (role) => {
  if (role === 'doctor') return '/doctor/home';
  if (role === 'assistant') return '/assistant/home';
  if (role === 'admin') return `${ADMIN_PATH}/dashboard`;
  return '/patient';
};

const isAdminishPath = (path) =>
  path.startsWith('/master-panel') ||
  path.startsWith(ADMIN_PATH) ||
  path.startsWith('/admin');

/**
 * Soft-correct a mistaken URL to the closest valid DocLink route.
 * Returns null when the path is already a known valid route.
 */
export const resolveSmartUrl = (rawPathname, search = '') => {
  const original = normalizePathname(rawPathname);
  const lower = original.toLowerCase();

  // Exact known route (case / slash already normalized)
  if (KNOWN_ROUTES.includes(lower) || KNOWN_ROUTES.includes(original)) {
    if (original !== lower || (String(rawPathname || '').length > 1 && String(rawPathname).endsWith('/'))) {
      return `${lower}${search || ''}`;
    }
    return null;
  }

  // Alias table
  if (ALIASES[lower]) {
    return `${ALIASES[lower]}${search || ''}`;
  }

  // Prefix aliases: /doctor/xyz → try fuzzy within doctor area later
  const candidates = KNOWN_ROUTES.filter((route) => {
    // Don't funnel random typos into the obscure admin panel
    if (isAdminishPath(route) && !isAdminishPath(lower)) return false;
    return true;
  });

  let best = null;
  let bestDistance = Infinity;
  for (const route of candidates) {
    const distance = levenshtein(lower, route);
    const maxLen = Math.max(lower.length, route.length) || 1;
    const similarEnough =
      distance <= 2 ||
      (distance <= 3 && distance / maxLen <= 0.28) ||
      (lower.startsWith(route.split('/').slice(0, 2).join('/')) && distance <= 4);

    if (similarEnough && distance < bestDistance) {
      bestDistance = distance;
      best = route;
    }
  }

  if (best) {
    return `${best}${search || ''}`;
  }

  // Segment-level recovery: /docter/appointments → /doctor/appointments
  const segments = lower.split('/').filter(Boolean);
  if (segments.length >= 1) {
    const roots = {
      patient: 'patient',
      patients: 'patient',
      doctor: 'doctor',
      doctors: 'doctor',
      docter: 'doctor',
      assistant: 'assistant',
      assistants: 'assistant',
      clinic: 'assistant',
      help: 'help-center',
      privacy: 'privacy-policy',
      terms: 'terms-of-service',
    };
    const root = roots[segments[0]];
    if (root === 'help-center' || root === 'privacy-policy' || root === 'terms-of-service') {
      return `/${root}${search || ''}`;
    }
    if (root) {
      const rest = segments.slice(1).join('/');
      const guessed = rest ? `/${root}/${rest}` : `/${root === 'doctor' ? 'doctor/home' : root === 'assistant' ? 'assistant/home' : root}`;
      const guessedLower = guessed.toLowerCase();
      if (KNOWN_ROUTES.includes(guessedLower)) {
        return `${guessedLower}${search || ''}`;
      }
      // Fuzzy within same root
      const scoped = candidates.filter((r) => r.startsWith(`/${root}`));
      let scopedBest = null;
      let scopedDist = Infinity;
      for (const route of scoped) {
        const d = levenshtein(guessedLower, route);
        if (d < scopedDist && d <= 3) {
          scopedDist = d;
          scopedBest = route;
        }
      }
      if (scopedBest) return `${scopedBest}${search || ''}`;
      return `${homeForRole(root === 'doctor' ? 'doctor' : root === 'assistant' ? 'assistant' : null)}${search || ''}`;
    }
  }

  const { role } = getStoredAuth();
  return `${homeForRole(role)}${search || ''}`;
};

/** True when pathname needs case/slash cleanup only. */
export const getNormalizedLocation = (pathname, search = '') => {
  const normalized = normalizePathname(pathname);
  const lower = normalized.toLowerCase();
  const raw = String(pathname || '');
  const needsSlashFix = raw.length > 1 && raw.endsWith('/');
  const needsCaseFix = normalized !== lower && KNOWN_ROUTES.includes(lower);

  if (needsSlashFix || needsCaseFix) {
    return `${lower}${search || ''}`;
  }
  return null;
};
