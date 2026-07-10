import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

const DISMISS_KEY = 'doclink_pwa_install_dismissed';
const DISMISS_DAYS = 14;

const isStandalone = () => {
  if (typeof window === 'undefined') return true;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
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

/**
 * Shows “Add DocLink to Home Screen” when the browser fires beforeinstallprompt.
 * iOS does not fire that event — we show a short Safari tip instead when relevant.
 */
const PWAInstallPrompt = () => {
  const [deferred, setDeferred] = useState(null);
  const [visible, setVisible] = useState(false);
  const [iosTip, setIosTip] = useState(false);

  useEffect(() => {
    if (isStandalone() || wasDismissedRecently()) return undefined;

    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferred(e);
      setVisible(true);
      setIosTip(false);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    // iOS Safari: no beforeinstallprompt — gentle tip only on mobile Safari
    const ua = navigator.userAgent || '';
    const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|Chrome/.test(ua);
    if (isIOS && isSafari) {
      setIosTip(true);
      setVisible(true);
    }

    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  const dismiss = () => {
    setVisible(false);
    setDeferred(null);
    setIosTip(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      /* ignore */
    }
  };

  const install = async () => {
    if (!deferred) return;
    deferred.prompt();
    try {
      await deferred.userChoice;
    } catch {
      /* ignore */
    }
    setDeferred(null);
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      /* ignore */
    }
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-3 right-3 sm:left-auto sm:right-5 sm:max-w-sm z-[99990] animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div className="rounded-2xl bg-[#0f172a] text-white shadow-[0_20px_50px_rgba(15,23,42,0.45)] border border-white/10 p-4 flex gap-3 items-start">
        <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-[#38b6ff] to-[#7ed957] flex items-center justify-center shrink-0">
          <Download className="w-5 h-5 text-white" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-black tracking-tight">Install DocLink</p>
          {iosTip && !deferred ? (
            <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
              Tap <span className="text-white font-bold">Share</span> then{' '}
              <span className="text-white font-bold">Add to Home Screen</span> for a full-screen app icon.
            </p>
          ) : (
            <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
              Add DocLink to your home screen for faster access — works like an app.
            </p>
          )}
          <div className="mt-3 flex gap-2">
            {deferred && (
              <button
                type="button"
                onClick={install}
                className="px-3.5 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider bg-[#7ed957] text-slate-900 hover:bg-[#6bc84a] transition-colors"
              >
                Install
              </button>
            )}
            <button
              type="button"
              onClick={dismiss}
              className="px-3.5 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider bg-white/10 text-slate-200 hover:bg-white/15 transition-colors"
            >
              Not now
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={dismiss}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 shrink-0"
          aria-label="Dismiss"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default PWAInstallPrompt;
