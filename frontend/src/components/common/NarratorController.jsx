import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
    Headphones, Loader2, X, Play, Pause, Square, SkipBack, SkipForward, Hand, Contrast, MousePointerClick, Wind, RotateCcw, Check,
} from 'lucide-react';
import toast from 'react-hot-toast';
import useTextToSpeech, { unlockAudio } from '../../hooks/useTextToSpeech';
import { useT } from '../../i18n/useT';
import { PWA_PROMPT_EVENT } from './PWAInstallPrompt';
import { A11Y_DEFAULTS, applyA11yPrefs, loadA11yPrefs, saveA11yPrefs } from '../../utils/a11yPrefs';

/*
 * Voice Guide: reading help for people who find reading hard, see poorly,
 * have unsteady hands or use a keyboard.
 *   • Read this page: reads the page in order, shows what it is reading.
 *   • Tap to hear: tap any text to hear it. A button or link is read first
 *     and only pressed on a second tap, so nothing happens by mistake.
 *   • Keyboard: with Tap to hear on, whatever Tab reaches is read. Esc stops.
 *   • Slow / normal / fast speech, bigger text, stronger contrast,
 *     underlined links, no animations. Remembered in this browser.
 * Everything speaks and shows in the site's language (English, Urdu, Sindhi).
 */

const TEXT_BLOCKS = 'h1, h2, h3, h4, h5, h6, p, li, blockquote, label, td, th, figcaption, [role="heading"], button, a[href], img[alt]';
const INTERACTIVE = 'button, a[href], [role="button"], [role="link"], [role="tab"], [role="switch"], [role="checkbox"], summary, input[type="checkbox"], input[type="radio"], input[type="submit"], input[type="button"]';
const FIELDS = 'input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]):not([type="hidden"]), textarea, select';
const ARM_MS = 10000; // time to listen, then tap again
// Several short lines are read as one part: smoother, and for Urdu/Sindhi
// (spoken by the server) far fewer requests.
const GROUP_CHARS = { en: 600, ur: 1100, sd: 1100 };
const ARABIC = /[؀-ۿ]/;

const isInsideGuide = (el) => Boolean(el?.closest?.('.narrator-controller'));
const isHidden = (el) => {
    if (!el.getClientRects().length) return true;
    if (el.closest('[aria-hidden="true"]')) return true;
    const style = window.getComputedStyle(el);
    return style.visibility === 'hidden' || style.display === 'none';
};
const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();

const fieldLabel = (el) => {
    const byFor = el.id ? document.querySelector(`label[for="${CSS.escape(el.id)}"]`) : null;
    return clean(el.getAttribute('aria-label') || byFor?.innerText || el.closest('label')?.innerText || el.placeholder || el.name);
};

/** "Button: Book appointment" — what the element is and what it says. */
const describe = (el, t) => {
    const name = clean(el.getAttribute('aria-label') || el.innerText || el.value || el.title || el.getAttribute('alt'));
    if (el.matches(FIELDS)) {
        return `${t('Text box')}: ${fieldLabel(el) || t('no label')}${el.value && el.type !== 'password' ? `. ${t('Written')}: ${clean(el.value)}` : ''}`;
    }
    if (el.matches('img')) return `${t('Picture')}: ${name}`;
    if (el.matches('a[href], [role="link"]')) return `${t('Link')}: ${name}`;
    if (el.matches('input[type="checkbox"], [role="checkbox"], [role="switch"]')) {
        const on = el.checked ?? el.getAttribute('aria-checked') === 'true';
        return `${fieldLabel(el) || name}. ${on ? t('On') : t('Off')}`;
    }
    if (el.matches(INTERACTIVE)) return `${t('Button')}: ${name}`;
    return name;
};

/** The page as reading groups, top to bottom. */
const collectGroups = (lang) => {
    const limit = GROUP_CHARS[lang] || GROUP_CHARS.en;
    const root = document.querySelector('main') || document.getElementById('root') || document.body;
    const picked = [];
    const seen = new Set();
    root.querySelectorAll(TEXT_BLOCKS).forEach((el) => {
        if (el.matches('img') || isInsideGuide(el) || isHidden(el)) return;
        // Skip a block that sits inside one already picked (its text is read with it).
        if (picked.some((p) => p.contains(el))) return;
        const text = clean(el.matches('img') ? el.getAttribute('alt') : el.innerText);
        if (text.length < 2 || seen.has(text)) return;
        seen.add(text);
        picked.push(el);
    });

    const groups = [];
    let current = null;
    picked.slice(0, 300).forEach((el) => {
        let text = clean(el.matches('img') ? el.getAttribute('alt') : el.innerText);
        if (!/[.!?۔؟:]$/.test(text)) text += ARABIC.test(text) ? '۔' : '.';
        const heading = el.matches('h1, h2, h3, [role="heading"]');
        if (!current || heading || current.text.length + text.length > limit) {
            current = { els: [], text: '' };
            groups.push(current);
        }
        current.els.push(el);
        current.text = `${current.text} ${text}`.trim();
    });
    return groups;
};

/** A large square-ish tile: the two main actions sit side by side. */
const ActionTile = ({ icon: Icon, label, onClick, active = false, primary = false, busy = false, ...rest }) => (
    <button
        type="button"
        onClick={onClick}
        className={`relative min-h-[76px] rounded-2xl px-2 py-2.5 flex flex-col items-center justify-center gap-1.5 text-center text-[13.5px] font-black leading-tight transition-colors active:scale-[0.98] ${primary
            ? 'bg-sky-600 text-white hover:bg-sky-700'
            : active
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-50 text-slate-800 border border-slate-200 hover:border-sky-400 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700'}`}
        {...rest}
    >
        {busy ? <Loader2 size={22} className="animate-spin" aria-hidden="true" /> : <Icon size={22} aria-hidden="true" />}
        <span>{label}</span>
        {active && <Check size={14} strokeWidth={3} className="absolute top-2 end-2" aria-hidden="true" />}
    </button>
);

/** One line: a label on one side, three choices on the other. */
const Segmented = ({ id, label, options, value, onChange }) => (
    <div className="flex items-center gap-3">
        <span id={id} className="w-[30%] shrink-0 text-[13.5px] font-bold leading-tight text-slate-800 dark:text-slate-100">{label}</span>
        <div role="radiogroup" aria-labelledby={id} className="flex-1 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            {options.map((o) => (
                <button
                    key={o.value}
                    type="button"
                    role="radio"
                    aria-checked={value === o.value}
                    aria-label={o.name}
                    onClick={() => onChange(o.value)}
                    className={`min-h-[36px] rounded-lg text-[13px] font-bold transition-colors ${value === o.value
                        ? 'bg-white text-sky-700 shadow-sm dark:bg-slate-900 dark:text-sky-300'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'}`}
                >
                    {o.label}
                </button>
            ))}
        </div>
    </div>
);

/** A small on/off tile; its longer explanation is read by screen readers. */
const ChipToggle = ({ icon: Icon, label, hint, on, onChange }) => (
    <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={`${label}. ${hint}`}
        title={hint}
        onClick={() => onChange(!on)}
        className={`relative min-h-[64px] rounded-xl px-1.5 py-2 flex flex-col items-center justify-center gap-1 text-center text-[12px] font-bold leading-tight transition-colors ${on
            ? 'bg-sky-50 text-sky-800 ring-2 ring-sky-600 dark:bg-sky-950 dark:text-sky-200'
            : 'bg-white text-slate-700 border border-slate-200 hover:border-sky-400 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700'}`}
    >
        <Icon size={18} aria-hidden="true" />
        <span>{label}</span>
        {on && <Check size={12} strokeWidth={3} className="absolute top-1.5 end-1.5 text-sky-700 dark:text-sky-300" aria-hidden="true" />}
    </button>
);

const ControlButton = ({ icon: Icon, label, onClick }) => (
    <button
        type="button"
        onClick={onClick}
        className="min-h-[52px] rounded-xl bg-white text-slate-800 flex flex-col items-center justify-center gap-0.5 text-[12px] font-bold border border-sky-100 hover:border-sky-400 dark:bg-slate-900 dark:text-slate-100 dark:border-slate-700"
    >
        <Icon size={19} aria-hidden="true" />
        {label}
    </button>
);

const NarratorController = () => {
    const { t, lang } = useT();
    const { speak, stop, prefetch, isPremiumLoading, voiceError } = useTextToSpeech();
    const location = useLocation();
    const [prefs, setPrefs] = useState(loadA11yPrefs);
    const [open, setOpen] = useState(false);
    const [pwaPromptOpen, setPwaPromptOpen] = useState(false);
    const [reading, setReading] = useState({ active: false, paused: false, index: 0, total: 0 });
    const [status, setStatus] = useState(''); // for screen readers (aria-live)

    const groupsRef = useRef([]);
    const readTokenRef = useRef(0);
    const armedRef = useRef({ el: null, at: 0 });
    const lastKeyRef = useRef(0);
    const panelRef = useRef(null);
    const buttonRef = useRef(null);

    // Doctor/assistant always keep a left sidebar. The patient shell only shows
    // its fixed sidebar from lg up, so guessing from the path alone pinned the
    // Listen button to left-4 on desktop patient pages — straight on top of the
    // sidebar's Sign In / Logout buttons. Ask the DOM instead, and re-measure
    // when the viewport crosses the lg breakpoint.
    const isPatientShell = /^\/patient(\/|$)/.test(location.pathname);
    const [hasLeftSidebar, setHasLeftSidebar] = useState(() =>
        /^\/(doctor|assistant)(\/|$)/.test(location.pathname)
    );
    // RTL flips the patient sidebar to the right edge; the offset has to follow it.
    const [sidebarOnRight, setSidebarOnRight] = useState(false);
    const hasPatientBottomNav = /^\/patient(\/|$)/.test(location.pathname);

    useEffect(() => {
        const pathSaysLeft = /^\/(doctor|assistant)(\/|$)/.test(location.pathname);
        const measure = () => {
            if (pathSaysLeft) {
                setHasLeftSidebar(true);
                return;
            }
            const el = document.querySelector('[data-left-sidebar]');
            if (!el) {
                setHasLeftSidebar(false);
                return;
            }
            const style = getComputedStyle(el);
            const rect = el.getBoundingClientRect();
            const visible =
                style.display !== 'none' &&
                style.visibility !== 'hidden' &&
                Number(style.opacity) !== 0 &&
                rect.width > 0;
            setHasLeftSidebar(visible && rect.left < window.innerWidth / 2);
            setSidebarOnRight(visible && rect.left > window.innerWidth / 2);
        };

        measure();
        window.addEventListener('resize', measure);
        // The shell mounts a render after this controller on a fresh navigation.
        const raf = requestAnimationFrame(measure);
        const t1 = setTimeout(measure, 150);
        const t2 = setTimeout(measure, 600);
        return () => {
            window.removeEventListener('resize', measure);
            cancelAnimationFrame(raf);
            clearTimeout(t1);
            clearTimeout(t2);
        };
    }, [location.pathname]);

    const say = useCallback((text) => speak(text, { rate: prefs.rate, lang }), [speak, prefs.rate, lang]);

    const update = (patch) => setPrefs((p) => {
        const next = { ...p, ...patch };
        saveA11yPrefs(next);
        applyA11yPrefs(next);
        return next;
    });

    useEffect(() => {
        const onPwa = (e) => setPwaPromptOpen(Boolean(e?.detail?.visible));
        window.addEventListener(PWA_PROMPT_EVENT, onPwa);
        return () => window.removeEventListener(PWA_PROMPT_EVENT, onPwa);
    }, []);

    useEffect(() => {
        if (!voiceError) return;
        const msg = voiceError.lang === 'sd'
            ? t('The Sindhi voice could not be reached. Check the internet and try again in a minute.')
            : t('The Urdu voice could not be reached. Check the internet and try again in a minute.');
        setStatus(msg);
        toast.error(msg, { id: 'voice-error', duration: 5000 });
    }, [voiceError, t]);

    // ── Read this page ─────────────────────────────────────────────
    const clearReadingMarks = () => document.querySelectorAll('.narrator-reading').forEach((el) => el.classList.remove('narrator-reading'));

    const readFrom = useCallback(async (start) => {
        const token = ++readTokenRef.current;
        const groups = groupsRef.current;
        for (let i = Math.max(0, start); i < groups.length; i += 1) {
            if (readTokenRef.current !== token) return;
            setReading((r) => ({ ...r, active: true, paused: false, index: i, total: groups.length }));
            clearReadingMarks();
            const g = groups[i];
            g.els.forEach((el) => el.isConnected && el.classList.add('narrator-reading'));
            g.els[0]?.isConnected && g.els[0].scrollIntoView({ block: 'center', behavior: prefs.calm ? 'auto' : 'smooth' });
            if (groups[i + 1]) prefetch(groups[i + 1].text, lang); // ready before this part ends
            await speak(g.text, { rate: prefs.rate, lang });
        }
        if (readTokenRef.current === token) {
            clearReadingMarks();
            setReading({ active: false, paused: false, index: 0, total: 0 });
            setStatus(t('Finished reading the page.'));
        }
    }, [speak, prefetch, prefs.rate, prefs.calm, lang, t]);

    const startReading = () => {
        unlockAudio();
        groupsRef.current = collectGroups(lang);
        if (!groupsRef.current.length) {
            say(t('There is nothing to read on this page yet.'));
            return;
        }
        setStatus(t('Reading the page.'));
        readFrom(0);
    };
    const pauseReading = () => {
        readTokenRef.current += 1;
        stop();
        setReading((r) => ({ ...r, paused: true }));
    };
    const resumeReading = () => { unlockAudio(); readFrom(reading.index); };
    const jump = (delta) => unlockAudio() || readFrom(Math.min(Math.max(reading.index + delta, 0), reading.total - 1));
    const stopAll = useCallback(() => {
        readTokenRef.current += 1;
        stop();
        clearReadingMarks();
        document.querySelectorAll('.narrator-armed').forEach((el) => el.classList.remove('narrator-armed'));
        armedRef.current = { el: null, at: 0 };
        setReading({ active: false, paused: false, index: 0, total: 0 });
    }, [stop]);

    // A new page: stop reading the old one.
    useEffect(() => { stopAll(); }, [location.pathname, stopAll]);

    // Esc stops the voice anywhere; it also closes the panel.
    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Tab') {
                lastKeyRef.current = Date.now();
                unlockAudio();
            }
            if (e.key !== 'Escape') return;
            stopAll();
            if (open) {
                setOpen(false);
                buttonRef.current?.focus();
            }
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [open, stopAll]);

    // ── Tap to hear ───────────────────────────────────────────────
    useEffect(() => {
        if (!prefs.tapToHear) return undefined;

        const onClick = (e) => {
            if (!e.isTrusted || e.detail === 0) return; // keyboard presses work normally
            unlockAudio();
            const el = e.target;
            if (!(el instanceof Element) || isInsideGuide(el)) return;

            const field = el.closest(FIELDS);
            if (field) { say(describe(field, t)); return; } // typing must not be blocked

            const action = el.closest(INTERACTIVE);
            if (action) {
                const armed = armedRef.current;
                if (armed.el === action && Date.now() - armed.at < ARM_MS) {
                    action.classList.remove('narrator-armed');
                    armedRef.current = { el: null, at: 0 };
                    stop();
                    return; // second tap: let it through
                }
                e.preventDefault();
                e.stopPropagation();
                armed.el?.classList.remove('narrator-armed');
                action.classList.add('narrator-armed');
                armedRef.current = { el: action, at: Date.now() };
                setTimeout(() => {
                    if (armedRef.current.el === action && Date.now() - armedRef.current.at >= ARM_MS) {
                        action.classList.remove('narrator-armed');
                        armedRef.current = { el: null, at: 0 };
                    }
                }, ARM_MS + 50);
                say(`${describe(action, t)}. ${t('Tap again to open it.')}`);
                return;
            }

            const block = el.closest(TEXT_BLOCKS) || el.closest('span, div');
            const text = block ? clean(block.innerText) : '';
            if (text && text.length < 1200) {
                say(text);
                block.classList.add('narrator-reading');
                setTimeout(() => block.classList.remove('narrator-reading'), 1500);
            }
        };

        // Keyboard users: read what Tab lands on.
        const onFocus = (e) => {
            if (Date.now() - lastKeyRef.current > 800) return;
            const el = e.target;
            if (!(el instanceof Element) || isInsideGuide(el)) return;
            say(describe(el, t));
        };

        document.addEventListener('click', onClick, true);
        document.addEventListener('focusin', onFocus);
        return () => {
            document.removeEventListener('click', onClick, true);
            document.removeEventListener('focusin', onFocus);
            document.querySelectorAll('.narrator-armed').forEach((n) => n.classList.remove('narrator-armed'));
        };
    }, [prefs.tapToHear, say, stop, t]);

    // ── Panel ─────────────────────────────────────────────────────
    useEffect(() => {
        if (open) panelRef.current?.querySelector('button')?.focus();
    }, [open]);

    const toggleTap = (on) => {
        unlockAudio();
        update({ tapToHear: on });
        const msg = on
            ? t('Tap to hear is on. Tap any text to hear it. Tap a button once to hear it, and again to press it.')
            : t('Tap to hear is off.');
        setStatus(msg);
        say(msg);
    };

    const openPanel = () => {
        unlockAudio();
        setOpen((o) => !o);
        if (!prefs.hintSeen) update({ hintSeen: true });
    };

    if (pwaPromptOpen) return null;

    // Patient desktop: step past the 15rem sidebar instead of sitting on its
    // Sign In / Logout buttons — and stay clear of the Emergency/Scroll/AI
    // stack that already owns the bottom-right corner. Doctor/assistant keep
    // their original right-hand placement.
    const sideClass = isPatientShell
        ? hasLeftSidebar
            ? (sidebarOnRight ? 'right-[16rem] items-end' : 'left-[16rem] items-start')
            : 'left-4 items-start'
        : hasLeftSidebar
            ? 'right-4 items-end'
            : 'left-4 items-start';
    const bottomClass = hasPatientBottomNav ? 'bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] lg:bottom-4' : 'bottom-4';
    const anyOn = prefs.tapToHear || reading.active;

    return (
        <div className={`narrator-controller fixed z-[99999] flex flex-col gap-2 pointer-events-none ${bottomClass} ${sideClass}`}>
            <div className="sr-only" aria-live="polite">{status}</div>

            {open && (
                <div
                    ref={panelRef}
                    role="dialog"
                    aria-label={t('Voice and reading help')}
                    className="pointer-events-auto w-[min(calc(100vw-2rem),340px)] max-h-[calc(100dvh-9rem)] overflow-y-auto overscroll-contain rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/15 dark:border-slate-700 dark:bg-slate-900"
                >
                    {/* Title */}
                    <div className="flex items-center gap-2.5 px-4 pt-3.5 pb-2">
                        <span className="w-8 h-8 shrink-0 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center dark:bg-slate-800 dark:text-sky-300">
                            <Headphones size={17} aria-hidden="true" />
                        </span>
                        <h2 className="flex-1 min-w-0 text-[15.5px] font-black leading-tight text-slate-900 dark:text-white">{t('Voice and reading help')}</h2>
                        <button
                            type="button"
                            onClick={() => { setOpen(false); buttonRef.current?.focus(); }}
                            aria-label={t('Close')}
                            className="w-10 h-10 -me-1.5 shrink-0 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                            <X size={19} aria-hidden="true" />
                        </button>
                    </div>

                    <div className="px-3.5 pb-3.5 space-y-3">
                        {voiceError && (
                            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[13px] font-semibold leading-snug text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
                                {voiceError.lang === 'sd'
                                    ? t('The Sindhi voice could not be reached. Check the internet and try again in a minute.')
                                    : t('The Urdu voice could not be reached. Check the internet and try again in a minute.')}
                            </p>
                        )}

                        {/* 1. Listen: the two main actions, or the reading controls */}
                        {!reading.active ? (
                            <div className="grid grid-cols-2 gap-2">
                                <ActionTile primary icon={Play} busy={isPremiumLoading} label={t('Read this page aloud')} onClick={startReading} />
                                <ActionTile
                                    icon={Hand}
                                    label={t('Tap to hear')}
                                    active={prefs.tapToHear}
                                    onClick={() => toggleTap(!prefs.tapToHear)}
                                    role="switch"
                                    aria-checked={prefs.tapToHear}
                                    aria-label={`${t('Tap to hear')}. ${t('Tap any text to hear it. Buttons are read first and pressed on the second tap.')}`}
                                />
                            </div>
                        ) : (
                            <div className="rounded-2xl bg-sky-50 p-2 dark:bg-slate-800">
                                <div className="flex items-center justify-between px-1.5 pb-2 text-[12.5px] font-bold text-sky-800 dark:text-sky-200" aria-live="polite">
                                    <span>{reading.paused ? t('Paused') : t('Reading')} · {t('Part {n} of {total}', { n: reading.index + 1, total: reading.total })}</span>
                                    {isPremiumLoading && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
                                </div>
                                <div className="grid grid-cols-4 gap-1.5">
                                    <ControlButton icon={SkipBack} label={t('Back')} onClick={() => jump(-1)} />
                                    {reading.paused
                                        ? <ControlButton icon={Play} label={t('Continue')} onClick={resumeReading} />
                                        : <ControlButton icon={Pause} label={t('Pause')} onClick={pauseReading} />}
                                    <ControlButton icon={SkipForward} label={t('Next')} onClick={() => jump(1)} />
                                    <ControlButton icon={Square} label={t('Stop')} onClick={stopAll} />
                                </div>
                            </div>
                        )}

                        {!reading.active && (<>
                            {prefs.tapToHear && (
                                <p className="-mt-1 px-1 text-[12px] leading-snug text-slate-600 dark:text-slate-300">
                                    {t('Tap any text to hear it. Buttons are read first and pressed on the second tap.')}
                                </p>
                            )}

                            {/* 2. How it sounds and how big the text is */}
                            <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                                <Segmented
                                    id="a11y-speed"
                                    label={t('Speaking speed')}
                                    value={prefs.rate}
                                    onChange={(rate) => { update({ rate }); speak(t('This is the new speed.'), { rate, lang }); }}
                                    options={[
                                        { value: 0.75, label: t('Slow'), name: t('Slow') },
                                        { value: 1, label: t('Normal'), name: t('Normal') },
                                        { value: 1.25, label: t('Fast'), name: t('Fast') },
                                    ]}
                                />
                                <Segmented
                                    id="a11y-size"
                                    label={t('Text size')}
                                    value={prefs.textSize}
                                    onChange={(textSize) => update({ textSize })}
                                    options={[
                                        { value: 0, label: <span className="text-[13px]">A</span>, name: t('Normal') },
                                        { value: 1, label: <span className="text-[15px]">A+</span>, name: 'A+' },
                                        { value: 2, label: <span className="text-[17px]">A++</span>, name: 'A++' },
                                    ]}
                                />
                            </div>

                            {/* 3. Easier to see */}
                            <div className="grid grid-cols-3 gap-2">
                                <ChipToggle icon={Contrast} label={t('Darker text')} hint={t('Makes light grey text darker and easier to see.')}
                                    on={prefs.contrast} onChange={(contrast) => update({ contrast })} />
                                <ChipToggle icon={MousePointerClick} label={t('Show buttons')} hint={t('Underlines links and draws a line around every button.')}
                                    on={prefs.underline} onChange={(underline) => update({ underline })} />
                                <ChipToggle icon={Wind} label={t('No motion')} hint={t('Nothing moves or blinks on the screen.')}
                                    on={prefs.calm} onChange={(calm) => update({ calm })} />
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-0.5">
                                <span className="text-[11.5px] text-slate-500 dark:text-slate-400">{t('Esc key stops the voice.')}</span>
                                <button
                                    type="button"
                                    onClick={() => { stopAll(); update({ ...A11Y_DEFAULTS, hintSeen: true }); }}
                                    className="min-h-[34px] px-2.5 -me-1 rounded-lg text-[12.5px] font-bold text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 flex items-center gap-1.5"
                                >
                                    <RotateCcw size={13} aria-hidden="true" />
                                    {t('Reset')}
                                </button>
                            </div>
                        </>)}
                    </div>
                </div>
            )}

            {!open && !prefs.hintSeen && (
                <div className="pointer-events-auto max-w-[240px] rounded-xl bg-slate-900 px-3 py-2 text-[13px] font-semibold text-white shadow-lg flex items-start gap-2">
                    <span>{t('Hard to read? Tap here to listen.')}</span>
                    <button type="button" onClick={() => update({ hintSeen: true })} aria-label={t('Close')} className="shrink-0 -m-1 p-1 opacity-80 hover:opacity-100">
                        <X size={14} aria-hidden="true" />
                    </button>
                </div>
            )}

            <button
                ref={buttonRef}
                type="button"
                onClick={openPanel}
                aria-expanded={open}
                aria-label={t('Voice Guide: listen and reading help')}
                className={`pointer-events-auto min-h-[44px] ps-1.5 pe-3 rounded-full shadow-lg flex items-center gap-2 border transition-colors active:scale-95 ${anyOn
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-white border-slate-200 text-slate-800 hover:border-sky-400 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-100'}`}
            >
                <span className={`w-8 h-8 rounded-full flex items-center justify-center ${anyOn ? 'bg-white/20' : 'bg-sky-50 text-sky-700 dark:bg-slate-800 dark:text-sky-300'}`}>
                    {isPremiumLoading ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <Headphones size={18} aria-hidden="true" />}
                </span>
                <span className="text-[14px] font-black whitespace-nowrap">{t('Listen')}</span>
            </button>
        </div>
    );
};

export default NarratorController;
