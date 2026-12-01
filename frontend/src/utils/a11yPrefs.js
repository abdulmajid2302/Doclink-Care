/**
 * Reading and display choices from the Voice Guide panel. Saved in this
 * browser only and applied as soon as the page opens (main.jsx), so bigger
 * text does not wait for the Voice Guide to load.
 */
const KEY = 'doclink_a11y_v1';

export const A11Y_DEFAULTS = {
    tapToHear: false, // tap text or a button to hear it; tap a button twice to press it
    rate: 1, // 0.75 slow · 1 normal · 1.25 fast
    textSize: 0, // 0 normal · 1 large · 2 extra large
    contrast: false, // darker grey text, stronger focus outline
    underline: false, // show what can be tapped: underline links, outline buttons
    calm: false, // stop animations and moving effects
    hintSeen: false, // the one-time "tap here to listen" bubble
};

export const loadA11yPrefs = () => {
    try {
        const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
        return { ...A11Y_DEFAULTS, ...(saved && typeof saved === 'object' ? saved : {}) };
    } catch {
        return { ...A11Y_DEFAULTS };
    }
};

export const saveA11yPrefs = (prefs) => {
    try {
        localStorage.setItem(KEY, JSON.stringify(prefs));
    } catch {
        // Private window or storage blocked: the choices last for this visit.
    }
};

// ── Darker text ─────────────────────────────────────────────────────
// Every piece of text is checked against its real background. Text that is
// hard to read (contrast below 4.5 : 1, the usual accessibility rule) is made
// dark on light backgrounds and light on dark ones. New text is checked as
// the page changes.
let observer = null;
let timer = null;
let checked = new WeakSet();

const parseRgb = (value) => {
    const m = String(value).match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const [r, g, b, a = '1'] = m[1].split(/[ ,/]+/).filter(Boolean);
    return { r: +r, g: +g, b: +b, a: a.endsWith('%') ? parseFloat(a) / 100 : +a };
};
const channel = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const luminance = ({ r, g, b }) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
const contrast = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
};
const blend = (fg, bg) => ({
    r: fg.r * fg.a + bg.r * (1 - fg.a),
    g: fg.g * fg.a + bg.g * (1 - fg.a),
    b: fg.b * fg.a + bg.b * (1 - fg.a),
});

const backgroundOf = (el) => {
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
        const style = window.getComputedStyle(n);
        const color = parseRgb(style.backgroundColor);
        if (color && color.a > 0.5) return color;
        if (style.backgroundImage && style.backgroundImage !== 'none') {
            const first = parseRgb(style.backgroundImage);
            if (first) return first;
        }
    }
    return document.documentElement.classList.contains('dark') ? { r: 15, g: 23, b: 42 } : { r: 255, g: 255, b: 255 };
};

const textElements = () => {
    const out = new Set();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
        const node = walker.currentNode;
        const el = node.parentElement;
        if (el && !checked.has(el) && node.nodeValue.trim() && !el.closest('script, style, svg')) out.add(el);
    }
    return out;
};

const markText = () => {
    textElements().forEach((el) => {
        checked.add(el);
        const style = window.getComputedStyle(el);
        const fg = parseRgb(style.color);
        if (!fg) return;
        const bg = backgroundOf(el);
        if (contrast(blend(fg, bg), bg) >= 4.5) return;
        const darkBg = luminance(bg) < 0.18;
        el.classList.add(darkBg ? 'a11y-ink-light' : 'a11y-ink-dark');
    });
};

const watchContrast = (on) => {
    if (on && !observer && typeof MutationObserver !== 'undefined') {
        const run = () => { clearTimeout(timer); timer = setTimeout(markText, 300); };
        observer = new MutationObserver(run);
        const start = () => {
            observer?.observe(document.body, { childList: true, subtree: true, characterData: true });
            run();
        };
        if (document.body) start();
        else document.addEventListener('DOMContentLoaded', start, { once: true });
    } else if (!on && observer) {
        observer.disconnect();
        observer = null;
        clearTimeout(timer);
        checked = new WeakSet();
        document.querySelectorAll('.a11y-ink-light, .a11y-ink-dark').forEach((el) => el.classList.remove('a11y-ink-light', 'a11y-ink-dark'));
    }
};

export const applyA11yPrefs = (prefs) => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement.classList;
    root.toggle('a11y-text-1', prefs.textSize === 1);
    root.toggle('a11y-text-2', prefs.textSize === 2);
    root.toggle('a11y-contrast', Boolean(prefs.contrast));
    root.toggle('a11y-underline', Boolean(prefs.underline));
    root.toggle('a11y-calm', Boolean(prefs.calm));
    watchContrast(Boolean(prefs.contrast));
};
