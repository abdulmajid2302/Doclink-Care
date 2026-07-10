import { useEffect, useState } from 'react';
import { Download, X, Share, PlusSquare, Smartphone } from 'lucide-react';

const DISMISS_KEY = 'doclink_pwa_install_dismissed_v2';
const DISMISS_DAYS = 7;

const isStandalone = () => {
  if (typeof window === 'undefined') return true;
  const mq = window.matchMedia('(display-mode: standalone)').matches;
  const iosStandalone = window.navigator.standalone === true;
  return mq || iosStandalone;
};

const detectPlatform = () => {
  if (typeof window === 'undefined') {
    return { isIOS: false, isAndroid: false, isMobile: false, isChromeIOS: false, isSafariIOS: false };
  }
  const ua = navigator.userAgent || '';
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isMobile = isIOS || isAndroid || /Mobile/i.test(ua);
  const isChromeIOS = isIOS && /CriOS|FxiOS|EdgiOS|OPiOS|OPT\//i.test(ua);
  const isSafariIOS = isIOS && /Safari/i.test(ua) && !isChromeIOS;
  return { isIOS, isAndroid, isMobile, isChromeIOS, isSafariIOS };
};

const wasDismissedRecently = () => {
  try {
    const raw = localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const at = Number(raw);
    if (!Number.isFinite(at)) return false;
    return Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
};

const markDismissed = () => {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
  } catch {
    /* ignore */
  }
};

/**
 * Install / Add to Home Screen prompt — mobile-first, always guides iPhone users
 * (iOS has no native install API; we show Share → Add to Home Screen steps).
 */
const PWAInstallPrompt = () => {
  const [deferred, setDeferred] = useState(null);
  const [visible, setVisible] = useState(false);
  const [mode, setMode] = useState('android'); // 'ios' | 'ios-chrome' | 'android' | 'desktop'
  const [showSteps, setShowSteps] = useState(false);

  useEffect(() => {
    if (isStandalone()) return undefined;
    if (wasDismissedRecently()) return undefined;

    const platform = detectPlatform();

    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferred(e);
      setMode(platform.isAndroid || platform.isMobile ? 'android' : 'desktop');
      setVisible(true);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    // iPhone / iPad — always show install guide (Apple blocks programmatic install)
    if (platform.isIOS) {
      setMode(platform.isChromeIOS ? 'ios-chrome' : 'ios');
      setShowSteps(true);
      setVisible(true);
    } else if (platform.isAndroid) {
      // Show tip even before beforeinstallprompt fires (Chrome may delay the event)
      setMode('android');
      setVisible(true);
    }

    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  const dismiss = () => {
    setVisible(false);
    setDeferred(null);
    markDismissed();
  };

  const install = async () => {
    if (!deferred) {
      setShowSteps(true);
      return;
    }
    deferred.prompt();
    try {
      await deferred.userChoice;
    } catch {
      /* ignore */
    }
    setDeferred(null);
    setVisible(false);
    markDismissed();
  };

  if (!visible || isStandalone()) return null;

  const isIOSMode = mode === 'ios' || mode === 'ios-chrome';

  return (
    <div
      className="fixed z-[100010] left-2 right-2 sm:left-auto sm:right-4 sm:max-w-[22rem] pointer-events-none"
      style={{
        // Sit above Voice Guide / Doctor AI FABs on small phones
        bottom: 'calc(5.75rem + env(safe-area-inset-bottom, 0px))'
      }}
    >
      <div className="pointer-events-auto rounded-2xl bg-[#0b1220] text-white shadow-[0_16px_48px_rgba(15,23,42,0.55)] border border-white/15 overflow-hidden max-h-[min(70vh,420px)] flex flex-col">
        <div className="flex items-start gap-2.5 p-3 sm:p-3.5">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-tr from-[#38b6ff] to-[#7ed957] flex items-center justify-center shrink-0">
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

        {/* iPhone step-by-step — always visible on iOS */}
        {isIOSMode && (
          <div className="px-3 pb-2 sm:px-3.5 space-y-2 overflow-y-auto">
            {mode === 'ios-chrome' && (
              <div className="rounded-xl bg-amber-500/15 border border-amber-400/30 px-3 py-2 text-[10px] sm:text-[11px] text-amber-100 font-semibold leading-snug">
                Tip: In Chrome, tap <span className="text-white">⋯</span> → <span className="text-white">Open in Safari</span>, then continue.
              </div>
            )}

            {(showSteps || isIOSMode) && (
              <ol className="space-y-2 text-[11px] sm:text-xs text-slate-200">
                <li className="flex items-center gap-2.5 rounded-xl bg-white/5 border border-white/10 px-3 py-2.5">
                  <span className="w-7 h-7 rounded-lg bg-[#38b6ff]/20 text-[#38b6ff] flex items-center justify-center shrink-0">
                    <Share className="w-3.5 h-3.5" />
                  </span>
                  <span>
                    <span className="font-black text-white">1.</span> Tap the{' '}
                    <span className="font-black text-white">Share</span> button
                    <span className="text-slate-400"> (box with ↑ at the bottom)</span>
                  </span>
                </li>
                <li className="flex items-center gap-2.5 rounded-xl bg-white/5 border border-white/10 px-3 py-2.5">
                  <span className="w-7 h-7 rounded-lg bg-[#7ed957]/20 text-[#7ed957] flex items-center justify-center shrink-0">
                    <PlusSquare className="w-3.5 h-3.5" />
                  </span>
                  <span>
                    <span className="font-black text-white">2.</span> Scroll and tap{' '}
                    <span className="font-black text-white">Add to Home Screen</span>
                  </span>
                </li>
                <li className="flex items-center gap-2.5 rounded-xl bg-white/5 border border-white/10 px-3 py-2.5">
                  <span className="w-7 h-7 rounded-lg bg-white/10 text-white flex items-center justify-center shrink-0 text-[11px] font-black">
                    3
                  </span>
                  <span>
                    Tap <span className="font-black text-white">Add</span> — DocLink appears on your Home Screen
                  </span>
                </li>
              </ol>
            )}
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
              onClick={() => setShowSteps(true)}
              className="flex-1 py-2.5 sm:py-3 rounded-xl text-[11px] font-black uppercase tracking-wider bg-[#38b6ff] text-white active:scale-[0.98] touch-manipulation"
            >
              Show steps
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
  );
};

export default PWAInstallPrompt;
