import { useEffect, useState } from 'react';
import { Download, X, Share } from 'lucide-react';

/** Lifetime — never show again after close / install / already installed */
const DISMISS_FOREVER_KEY = 'doclink_pwa_install_forever';
const INSTALLED_KEY = 'doclink_pwa_installed';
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
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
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
    return localStorage.getItem(INSTALLED_KEY) === '1' || localStorage.getItem(DISMISS_FOREVER_KEY) === '1';
  } catch {
    return false;
  }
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
  const isMobile =
    isIOS || isAndroid || /Mobile/i.test(ua) || window.matchMedia('(max-width: 768px)').matches;
  const isChromeIOS = isIOS && /CriOS|FxiOS|EdgiOS|OPiOS|OPT\//i.test(ua);
  return { isIOS, isAndroid, isMobile, isChromeIOS };
};

/**
 * Small one-step install chip (not a large modal).
 * Android: Install → browser prompt. iPhone: short Share tip.
 * Closed once = never again on this device/browser.
 */
const PWAInstallPrompt = () => {
  const [deferred, setDeferred] = useState(null);
  const [shouldShow, setShouldShow] = useState(false);
  const [animIn, setAnimIn] = useState(false);
  const [closing, setClosing] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [iosHint, setIosHint] = useState(false);

  const openChip = () => {
    setShouldShow(true);
    setClosing(false);
    notifyPromptVisibility(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setAnimIn(true));
    });
  };

  useEffect(() => {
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
    if (!platform.isMobile && !platform.isIOS && !platform.isAndroid) {
      notifyPromptVisibility(false);
      return undefined;
    }

    setIsIOS(platform.isIOS);
    let openTimer;

    const onBeforeInstall = (e) => {
      e.preventDefault();
      if (hasInstalledOrDismissedForever() || isStandalone()) return;
      setDeferred(e);
      clearTimeout(openTimer);
      openTimer = setTimeout(openChip, 400);
    };

    const onAppInstalled = () => {
      markInstalledForever();
      closeForever();
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);

    if (platform.isIOS || platform.isAndroid || platform.isMobile) {
      openTimer = setTimeout(openChip, platform.isIOS ? 700 : 900);
    }

    return () => {
      clearTimeout(openTimer);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
      notifyPromptVisibility(false);
    };
  }, []);

  const closeForever = () => {
    setClosing(true);
    setAnimIn(false);
    markDismissedForever();
    notifyPromptVisibility(false);
    setTimeout(() => {
      setShouldShow(false);
      setDeferred(null);
      setClosing(false);
      setIosHint(false);
    }, 280);
  };

  const onPrimary = async () => {
    if (deferred) {
      deferred.prompt();
      try {
        const choice = await deferred.userChoice;
        if (choice?.outcome === 'accepted') markInstalledForever();
        else markDismissedForever();
      } catch {
        markDismissedForever();
      }
      closeForever();
      return;
    }

    // iPhone: no native install API — show one short line, then close forever on next tap / X
    if (isIOS) {
      if (!iosHint) {
        setIosHint(true);
        return;
      }
      closeForever();
      return;
    }

    // Android without deferred event yet
    closeForever();
  };

  if (!shouldShow || isStandalone()) return null;

  const open = animIn && !closing;

  return (
    <>
      <style>{`
        .doclink-pwa-chip {
          opacity: 0;
          transform: translateY(16px) scale(0.96);
          transition: opacity 0.28s ease, transform 0.32s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .doclink-pwa-chip.is-open {
          opacity: 1;
          transform: translateY(0) scale(1);
        }
        .doclink-pwa-chip.is-closing {
          opacity: 0;
          transform: translateY(12px) scale(0.96);
        }
      `}</style>

      <div
        className="fixed z-[100010] left-2 right-2 sm:left-auto sm:right-4 sm:max-w-md pointer-events-none"
        style={{ bottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))' }}
      >
        <div
          className={`doclink-pwa-chip pointer-events-auto rounded-2xl bg-[#0b1220] text-white shadow-[0_12px_40px_rgba(15,23,42,0.4)] border border-white/12 ${
            open ? 'is-open' : ''
          } ${closing ? 'is-closing' : ''}`}
        >
          <div className="flex items-center gap-2.5 px-3 py-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#38b6ff] to-[#7ed957] flex items-center justify-center shrink-0">
              {isIOS ? <Share className="w-4 h-4 text-white" /> : <Download className="w-4 h-4 text-white" />}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[12px] sm:text-[13px] font-black tracking-tight leading-tight truncate">
                Install DocLink
              </p>
              <p className="text-[10px] text-slate-400 leading-snug mt-0.5 line-clamp-2">
                {iosHint
                  ? 'Safari: Share → Add to Home Screen'
                  : isIOS
                    ? 'Add to Home Screen — one tap tip'
                    : deferred
                      ? 'Add to home screen — works like an app'
                      : 'Menu ⋮ → Install app / Add to Home screen'}
              </p>
            </div>

            <button
              type="button"
              onClick={onPrimary}
              className="shrink-0 px-3 py-2 rounded-xl text-[10px] sm:text-[11px] font-black uppercase tracking-wider bg-[#7ed957] text-slate-900 active:scale-[0.97] touch-manipulation"
            >
              {deferred ? 'Install' : isIOS ? (iosHint ? 'Done' : 'How') : 'OK'}
            </button>

            <button
              type="button"
              onClick={closeForever}
              className="shrink-0 p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 touch-manipulation"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default PWAInstallPrompt;
