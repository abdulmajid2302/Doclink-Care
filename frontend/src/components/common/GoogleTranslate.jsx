import React, { useEffect, useRef } from 'react';

const GoogleTranslate = ({ className = "" }) => {
    const initializedRef = useRef(false);
    const elementId = "google_translate_element_global";

    useEffect(() => {
        let interval;
        const initWidget = () => {
            const container = document.getElementById(elementId);
            if (container && container.innerHTML === "" && window.google && window.google.translate) {
                try {
                    new window.google.translate.TranslateElement({
                        pageLanguage: 'en',
                        includedLanguages: 'en,ur,sd,ar,fr,es,hi,bn',
                        layout: window.google.translate.TranslateElement.InlineLayout.SIMPLE,
                        autoDisplay: false,
                    }, elementId);
                    initializedRef.current = true;
                } catch (e) {
                    console.error("Translation init error:", e);
                }
            }
        };
        // Ensure global init function exists
        if (!window.googleTranslateElementInit) {
            window.googleTranslateElementInit = () => { };
        }
        // Add script if not exists
        if (!document.getElementById('google-translate-script')) {
            const addScript = document.createElement('script');
            addScript.id = 'google-translate-script';
            addScript.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
            addScript.async = true;
            document.body.appendChild(addScript);
        }
        // Periodically check and initialize
        interval = setInterval(() => {
            if (window.google && window.google.translate) {
                initWidget();
                if (initializedRef.current && document.getElementById(elementId)?.innerHTML !== "") {
                    // We keep the interval for a short while to ensure it stays
                    // but we can slow it down or clear it once we are sure
                }
            }
        }, 1000);

        const hideGoogleBanner = () => {
            const banner = document.querySelector('.goog-te-banner-frame') ||
                document.querySelector('iframe[id*="google_translate"]');
            if (banner) {
                banner.style.setProperty('display', 'none', 'important');
                banner.style.setProperty('visibility', 'hidden', 'important');
                banner.style.setProperty('opacity', '0', 'important');
            }
            if (document.body.style.top !== '0px') document.body.style.top = '0';
        };

        const bannerInterval = setInterval(hideGoogleBanner, 500);

        return () => {
            clearInterval(interval);
            clearInterval(bannerInterval);
            // We do NOT clear initializedRef because we want the new component on next page to pick it up
        };
    }, []);

    return (
        <div className={`google-translate-compact flex items-center ${className}`}>
            <style>
                {`
                    #${elementId} .goog-te-gadget-simple {
                        background-color: transparent !important;
                        border: 1px solid #e2e8f0 !important;
                        padding: 2px 8px !important;
                        border-radius: 12px !important;
                        display: flex !important;
                        align-items: center !important;
                        color: #1e293b !important;
                        transition: all 0.2s ease !important;
                    }
                    
                    /* Aggressive targeting of all internal elements */
                    #${elementId} .goog-te-gadget-simple *, 
                    #${elementId} .goog-te-menu-value, 
                    #${elementId} .goog-te-menu-value span {
                        color: #1e293b !important;
                        font-family: inherit !important;
                    }

                    /* Dark Mode Overrides */
                    .dark #${elementId} .goog-te-gadget-simple {
                        border-color: #334155 !important;
                        background-color: rgba(30, 41, 59, 0.5) !important;
                    }
                    
                    .dark #${elementId} .goog-te-gadget-simple *,
                    .dark #${elementId} .goog-te-menu-value,
                    .dark #${elementId} .goog-te-menu-value span {
                        color: #f1f5f9 !important;
                    }

                    #${elementId} .goog-te-menu-value {
                        margin: 0 !important;
                        padding: 0 !important;
                        display: flex !important;
                        align-items: center !important;
                        font-size: 12px !important;
                        font-weight: 700 !important;
                    }
                    
                    #${elementId} .goog-te-menu-value span { border-left: none !important; }
                    #${elementId} .goog-te-menu-value img, #${elementId} .goog-te-gadget-icon { display: none !important; }
                    .goog-te-banner-frame, .goog-te-balloon-frame, #goog-gt-tt { display: none !important; }
                `}
            </style>
            <div id={elementId} className="google-translate-container min-w-[100px]"></div>
        </div>
    );
};

export default GoogleTranslate;
