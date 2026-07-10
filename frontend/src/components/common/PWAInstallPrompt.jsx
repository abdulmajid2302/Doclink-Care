import { useEffect, useState } from 'react';
import { Download, X, Share, PlusSquare, Smartphone } from 'lucide-react';

/** Permanent — never show install again after Later / Install / already installed (lifetime) */
const DISMISS_FOREVER_KEY = 'doclink_pwa_install_forever';
const INSTALLED_KEY = 'doclink_pwa_installed';
/** Old temporary keys — migrate once, then ignore */
const LEGACY_DISMISS_KEYS = ['doclink_pwa_install_dismissed', 'doclink_pwa_install_dismissed_v2'];

export const PWA_PROMPT_EVENT = 'doclink-pwa-prompt';

const notifyPromptVisibility = (visible) => {
  try {
    window.dispatchEvent(new CustomEvent(PWA_PROMPT_EVENT, { detail: { visible: Boolean(visible) } }));
  } catch {
    /* ignore */
  }
};

const isStandalone = () => {
  if (typeof window === 'undefined') return true;
  const mq = window.matchMedia('(display-mode: standalone)').matches;
  const iosStandalone = window.navigator.standalone === true;
  return mq || iosStandalone;
};

const migrateLegacyDismiss = () => {
  try {
    for (const key of LEGACY_DISMISS_KEYS) {
      if (localStorage.getItem(key)) {
        localStorage.setItem(DISMISS_FOREVER_KEY, '1');
        localStorage.removeItem(key);
      }
    }
  } catch {
    /* ignore */
  }
};

const hasInstalledOrDismissedForever = () => {
  migrateLegacyDismiss();
  try {
    if (localStorage.getItem(INSTALLED_KEY) === '1') return true;
    if (localStorage.getItem(DISMISS_FOREVER_KEY) === '1') return true;
  } catch {
    /* ignore */
  }
  return false;
};

const markInstalledForever = () => {
  try {
    localStorage.setItem(INSTALLED_KEY, '1');
    localStorage.setItem(DISMISS_FOREVER_KEY, '1');
  } catch {
    /* ignore */
  }
};

const markDismissedForever = () => {
  try {
    localStorage.setItem(DISMISS_FOREVER_KEY, '1');
  } catch {
    /* ignore */
  }
};

const detectPlatform = () => {
  if (typeof window === 'undefined') {
    return { isIOS: false, isAndroid: false, isMobile: false, isChromeIOS: false };
  }
  const ua = navigator.userAgent || '';
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isMobile = isIOS || isAndroid || /Mobile/i.test(ua) || window.matchMedia('(max-width: 768px)').matches;
  const isChromeIOS = isIOS && /CriOS|FxiOS|EdgiOS|OPiOS|OPT\//i.test(ua);
  return { isIOS, isAndroid, isMobile, isChromeIOS };
};

/**
 * Install / Add to Home Screen — mobile only.
 * Hidden forever after Later, successful install, or when already installed.
 * Notifies Voice Guide to hide while this is open (avoids cheap stacked UI).
 */
const PWAInstallPrompt = () => {
  const [deferred, setDeferred] = useState(null);
  const [shouldShow, setShouldShow] = useState(false);
  const [animIn, setAnimIn] = useState(false);
  const [closing, setClosing] = useState(false);
  const [mode, setMode] = useState('android');
  const [showSteps, setShowSteps] = useState(false);

  const openWithAnimation = () => {
    setShouldShow(true);
    setClosing(false);
    notifyPromptVisibility(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setAnimIn(true));
    });
  };

  useEffect(() => {
    // Already running as installed app → never show, mark forever
    if (isStandalone()) {
      markInstalledForever();
      notifyPromptVisibility(false);
      return undefined;
    }

    if (hasInstalledOrDismissedForever()) {
      notifyPromptVisibility(false);
      return undefined;
    }

    const platform = detectPlatform();
    // Desktop browsers: no banner (keeps UI clean)
    if (!platform.isMobile && !platform.isIOS && !platform.isAndroid) {
      notifyPromptVisibility(false);
      return undefined;
    }

    let openTimer;

    const onBeforeInstall = (e) => {
      e.preventDefault();
      if (hasInstalledOrDismissedForever() || isStandalone()) return;
      setDeferred(e);
      setMode(platform.isAndroid || platform.isMobile ? 'android' : 'desktop');
      clearTimeout(openTimer);
      openTimer = setTimeout(openWithAnimation, 500);
    };

    const onAppInstalled = () => {
      markInstalledForever();
      setClosing(true);
      setAnimIn(false);
      notifyPromptVisibility(false);
      setTimeout(() => {
        setShouldShow(false);
        setDeferred(null);
      }, 280);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);

    if (platform.isIOS) {
      setMode(platform.isChromeIOS ? 'ios-chrome' : 'ios');
      setShowSteps(true);
      openTimer = setTimeout(openWithAnimation, 800);
    } else if (platform.isAndroid || platform.isMobile) {
      setMode('android');
      openTimer = setTimeout(openWithAnimation, 1000);
    }

    return () => {
      clearTimeout(openTimer);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
      notifyPromptVisibility(false);
    };
  }, []);

  const closeAndHide = (forever = true) => {
    setClosing(true);
    setAnimIn(false);
    if (forever) markDismissedForever();
    notifyPromptVisibility(false);
    setTimeout(() => {
      setShouldShow(false);
      setDeferred(null);
      setClosing(false);
    }, 320);
  };

  const dismiss = () => closeAndHide(true);

  const install = async () => {
    if (!deferred) {
      setShowSteps(true);
      return;
    }
    deferred.prompt();
    try {
      const choice = await deferred.userChoice;
      if (choice?.outcome === 'accepted') {
        markInstalledForever();
      } else {
        markDismissedForever();
      }
    } catch {
      markDismissedForever();
    }
    closeAndHide(true);
  };

  if (!shouldShow || isStandalone()) return null;

  const isIOSMode = mode === 'ios' || mode === 'ios-chrome';
  const open = animIn && !closing;

  return (
    <>
      <style>{`
        @keyframes doclinkPwaBounceIn {
          0% { opacity: 0; transform: translateY(28px) scale(0.94); }
          60% { opacity: 1; transform: translateY(-4px) scale(1.01); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes doclinkPwaStepIn {
          from { opacity: 0; transform: translateX(-10px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes doclinkPwaIconPulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.06); }
        }
        .doclink-pwa-card {
          opacity: 0;
          transform: translateY(24px) scale(0.96);
          transition: opacity 0.32s ease, transform 0.38s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .doclink-pwa-card.is-open {
          opacity: 1;
          transform: translateY(0) scale(1);
          animation: doclinkPwaBounceIn 0.55s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .doclink-pwa-card.is-closing {
          opacity: 0;
          transform: translateY(20px) scale(0.96);
          animation: none;
        }
        .doclink-pwa-step {
          opacity: 0;
          animation: doclinkPwaStepIn 0.4s ease forwards;
        }
        .doclink-pwa-icon-pulse {
          animation: doclinkPwaIconPulse 1.8s ease-in-out infinite;
        }
      `}</style>

      <div
        className="fixed z-[100010] left-2 right-2 sm:left-auto sm:right-4 sm:max-w-[22rem] pointer-events-none"
        style={{
          bottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))'
        }}
      >
        <div
          className={`doclink-pwa-card pointer-events-auto rounded-2xl bg-[#0b1220] text-white shadow-[0_16px_48px_rgba(15,23,42,0.55)] border border-white/15 overflow-hidden max-h-[min(70vh,420px)] flex flex-col ${
            open ? 'is-open' : ''
          } ${closing ? 'is-closing' : ''}`}
        >
          <div className="flex items-start gap-2.5 p-3 sm:p-3.5">
            <div className="doclink-pwa-icon-pulse w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-tr from-[#38b6ff] to-[#7ed957] flex items-center justify-center shrink-0">
              {isIOSMode ? <Smartphone className="w-5 h-5 text-white" /> : <Download className="w-5 h-5 text-white" />}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[13px] sm:text-sm font-black tracking-tight leading-tight">
                {isIOSMode ? 'Add DocLink to iPhone' : 'Install DocLink'}
              </p>
              <p className="text-[10px] sm:text-[11px] text-slate-300 mt-1 leading-snug">
                {mode === 'ios-chrome' &&
                  'For the best install on iPhone, open this site in Safari, then follow the steps below.'}
                {mode === 'ios' && 'Install like an app — free, no App Store needed.'}
                {mode === 'android' &&
                  (deferred
                    ? 'Add DocLink to your home screen for faster access.'
                    : 'Use your browser menu → Install app / Add to Home screen.')}
                {mode === 'desktop' && 'Install DocLink for quick access from your desktop.'}
              </p>
            </div>

            <button
              type="button"
              onClick={dismiss}
              className="p-2 -mr-1 -mt-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 shrink-0 touch-manipulation"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {isIOSMode && (
            <div className="px-3 pb-2 sm:px-3.5 space-y-2 overflow-y-auto">
              {mode === 'ios-chrome' && (
                <div className="rounded-xl bg-amber-500/15 border border-amber-400/30 px-3 py-2 text-[10px] sm:text-[11px] text-amber-100 font-semibold leading-snug">
                  Tip: In Chrome, tap <span className="text-white">⋯</span> → <span className="text-white">Open in Safari</span>, then continue.
                </div>
              )}

              <ol className="space-y-2 text-[11px] sm:text-xs text-slate-200">
                <li
                  className="doclink-pwa-step flex items-center gap-2.5 rounded-xl bg-white/5 border border-white/10 px-3 py-2.5"
                  style={{ animationDelay: open ? '0.18s' : '0s' }}
                >
                  <span className="w-7 h-7 rounded-lg bg-[#38b6ff]/20 text-[#38b6ff] flex items-center justify-center shrink-0">
                    <Share className="w-3.5 h-3.5" />
                  </span>
                  <span>
                    <span className="font-black text-white">1.</span> Tap the{' '}
                    <span className="font-black text-white">Share</span> button
                    <span className="text-slate-400"> (box with ↑ at the bottom)</span>
                  </span>
                </li>
                <li
                  className="doclink-pwa-step flex items-center gap-2.5 rounded-xl bg-white/5 border border-white/10 px-3 py-2.5"
                  style={{ animationDelay: open ? '0.3s' : '0s' }}
                >
                  <span className="w-7 h-7 rounded-lg bg-[#7ed957]/20 text-[#7ed957] flex items-center justify-center shrink-0">
                    <PlusSquare className="w-3.5 h-3.5" />
                  </span>
                  <span>
                    <span className="font-black text-white">2.</span> Scroll and tap{' '}
                    <span className="font-black text-white">Add to Home Screen</span>
                  </span>
                </li>
                <li
                  className="doclink-pwa-step flex items-center gap-2.5 rounded-xl bg-white/5 border border-white/10 px-3 py-2.5"
                  style={{ animationDelay: open ? '0.42s' : '0s' }}
                >
                  <span className="w-7 h-7 rounded-lg bg-white/10 text-white flex items-center justify-center shrink-0 text-[11px] font-black">
                    3
                  </span>
                  <span>
                    Tap <span className="font-black text-white">Add</span> — DocLink appears on your Home Screen
                  </span>
                </li>
              </ol>
            </div>
          )}

          <div className="p-3 pt-2 sm:p-3.5 sm:pt-2 flex gap-2 border-t border-white/5">
            {deferred ? (
              <button
                type="button"
                onClick={install}
                className="flex-1 py-2.5 sm:py-3 rounded-xl text-[11px] font-black uppercase tracking-wider bg-[#7ed957] text-slate-900 active:scale-[0.98] touch-manipulation"
              >
                Install now
              </button>
            ) : isIOSMode ? (
              <button
                type="button"
                onClick={dismiss}
                className="flex-1 py-2.5 sm:py-3 rounded-xl text-[11px] font-black uppercase tracking-wider bg-[#38b6ff] text-white active:scale-[0.98] touch-manipulation"
              >
                Got it
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowSteps((v) => !v)}
                className="flex-1 py-2.5 sm:py-3 rounded-xl text-[11px] font-black uppercase tracking-wider bg-[#38b6ff] text-white active:scale-[0.98] touch-manipulation"
              >
                {showSteps ? 'Hide tip' : 'How to install'}
              </button>
            )}
            <button
              type="button"
              onClick={dismiss}
              className="px-3.5 py-2.5 sm:py-3 rounded-xl text-[11px] font-black uppercase tracking-wider bg-white/10 text-slate-200 active:scale-[0.98] touch-manipulation"
            >
              Later
            </button>
          </div>

          {!isIOSMode && showSteps && !deferred && (
            <div className="px-3 pb-3 sm:px-3.5 text-[10px] sm:text-[11px] text-slate-300 leading-snug">
              Browser menu (⋮) → <span className="text-white font-bold">Install app</span> or{' '}
              <span className="text-white font-bold">Add to Home screen</span>.
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default PWAInstallPrompt;
