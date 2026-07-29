const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

/** Resolve relative upload paths to absolute URLs. */
export function resolveImageUrl(path, baseUrl = API_BASE) {
  if (!path) return null;
  if (typeof path !== 'string') return path;
  if (path.startsWith('http') || path.startsWith('data:') || path.startsWith('blob:')) return path;
  if (path.startsWith('/')) return path;
  return `${baseUrl}/${path.replace(/\\/g, '/').replace(/^\//, '')}`;
}

const PROFILE_WIDTHS = { sm: 64, md: 128, lg: 256, xl: 512 };

/** Inject Cloudinary delivery transforms (WebP/AVIF auto, quality auto, resize). */
export function optimizeImageUrl(url, options = {}) {
  if (!url || typeof url !== 'string') return url;

  const {
    width,
    height,
    quality = 'auto',
    format = 'auto',
    crop = 'limit',
  } = options;

  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) {
    return url;
  }

  // Skip if transforms already present
  if (/\/upload\/(?:v\d+\/)?[^/]+,/.test(url) || /\/upload\/[^/]+,/.test(url)) {
    return url;
  }

  const transforms = [];
  if (width) transforms.push(`w_${width}`);
  if (height) transforms.push(`h_${height}`);
  if (crop) transforms.push(`c_${crop}`);
  transforms.push(`q_${quality}`, `f_${format}`);

  return url.replace('/upload/', `/upload/${transforms.join(',')}/`);
}

/** Profile thumbnail URL with sensible defaults per display size. */
export function getProfileImageUrl(profileImage, options = {}) {
  const resolved = resolveImageUrl(profileImage);
  if (!resolved) return null;
  const width = options.width || PROFILE_WIDTHS[options.size] || 128;
  return optimizeImageUrl(resolved, { width, ...options });
}
