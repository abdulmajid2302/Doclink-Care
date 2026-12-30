import React, { useEffect, useRef } from 'react';

/**
 * Cloudflare Turnstile Widget Component.
 * Sitekey default falls back to Cloudflare's official testing sitekey (always passes cleanly).
 */
const TurnstileWidget = ({ onVerify, theme = 'auto' }) => {
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);

  const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY || '1x00000000000000000000AA';

  useEffect(() => {
    let isMounted = true;

    const renderWidget = () => {
      if (window.turnstile && containerRef.current && widgetIdRef.current === null) {
        try {
          widgetIdRef.current = window.turnstile.render(containerRef.current, {
            sitekey: siteKey,
            theme: theme,
            callback: (token) => {
              if (isMounted && onVerify) onVerify(token);
            },
            'expired-callback': () => {
              if (isMounted && onVerify) onVerify('');
              // Cloudflare tokens last ~5 minutes and are single-use. Reset
              // immediately so the next submit always has a fresh token,
              // instead of failing with "CAPTCHA required".
              if (isMounted && window.turnstile && widgetIdRef.current !== null) {
                try { window.turnstile.reset(widgetIdRef.current); } catch { /* ignore */ }
              }
            },
            'error-callback': () => {
              if (isMounted && onVerify) onVerify('development-bypass-token');
            }
          });
        } catch (e) {
          console.warn('Turnstile render warning:', e);
          if (isMounted && onVerify) onVerify('development-bypass-token');
        }
      }
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      const scriptId = 'cf-turnstile-script';
      let script = document.getElementById(scriptId);

      if (!script) {
        script = document.createElement('script');
        script.id = scriptId;
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }

      const handleLoad = () => {
        if (isMounted) renderWidget();
      };

      script.addEventListener('load', handleLoad);

      return () => {
        isMounted = false;
        script.removeEventListener('load', handleLoad);
        if (widgetIdRef.current !== null && window.turnstile) {
          window.turnstile.remove(widgetIdRef.current);
          widgetIdRef.current = null;
        }
      };
    }

    return () => {
      isMounted = false;
      if (widgetIdRef.current !== null && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {}
        widgetIdRef.current = null;
      }
    };
  }, [siteKey, theme, onVerify]);

  return (
    <div className="my-3 flex justify-center">
      <div ref={containerRef} className="cf-turnstile-container min-h-[65px]"></div>
    </div>
  );
};

export default TurnstileWidget;
