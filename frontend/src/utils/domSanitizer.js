/**
 * DOM and HTML Sanitizer Utility for DocLink Frontend.
 * Strips executable scripts, event handlers, and dangerous tags before rendering or storing HTML.
 */

/**
 * Escapes raw HTML special characters for safe plain-text rendering.
 */
export const escapeHTML = (str = '') => {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

/**
 * Sanitizes rich-text HTML string by stripping script tags, onload attributes,
 * and dangerous protocols (javascript:, data:text/html).
 */
export const sanitizeHTML = (html = '') => {
  if (!html || typeof html !== 'string') return '';

  // Use DOMParser if available in browser
  if (typeof window !== 'undefined' && window.DOMParser) {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');

      // Strip dangerous element tags
      const DANGEROUS_TAGS = ['script', 'style', 'iframe', 'object', 'embed', 'form', 'link', 'meta', 'base'];
      DANGEROUS_TAGS.forEach(tag => {
        const elements = doc.querySelectorAll(tag);
        elements.forEach(el => el.remove());
      });

      // Strip dangerous attributes (on*, javascript: links)
      const allElements = doc.querySelectorAll('*');
      allElements.forEach(el => {
        Array.from(el.attributes).forEach(attr => {
          const name = attr.name.toLowerCase();
          const value = attr.value.toLowerCase();

          // Strip inline event handlers (onload, onclick, onerror, etc.)
          if (name.startsWith('on')) {
            el.removeAttribute(attr.name);
          }
          // Strip javascript: pseudo-protocol URIs
          if ((name === 'href' || name === 'src') && (value.includes('javascript:') || value.includes('data:text/html'))) {
            el.removeAttribute(attr.name);
          }
        });
      });

      return doc.body.innerHTML;
    } catch (e) {
      console.warn('DOMParser sanitization fallback:', e);
      return escapeHTML(html);
    }
  }

  return escapeHTML(html);
};
