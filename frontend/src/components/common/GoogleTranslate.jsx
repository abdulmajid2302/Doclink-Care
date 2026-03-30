import React, { useEffect, useRef, useId } from 'react';

const GoogleTranslate = ({ className = "" }) => {
    const initializedRef = useRef(false);
    const id = useId();
    const elementId = `google_translate_element_${id.replace(/:/g, '')}`;

    useEffect(() => {
        let interval;
        const initWidget = () => {
            const container = document.getElementById(elementId);
            if (container && container.innerHTML === "" && window.google && window.google.translate) {
                try {
                    new window.google.translate.TranslateElement({
                        pageLanguage: 'en',
                        includedLanguages: 'en,ur,sd,ar,fr,es,hi,bn',
                        layout: window.google.translate.TranslateElement.InlineLayout?.SIMPLE || 1,
                        autoDisplay: false,
                    }, elementId);
                    initializedRef.current = true;
                } catch (e) {
                    console.error("Translation init error:", e);
                }
            }
        };

        if (!window.googleTranslateElementInit) {
            window.googleTranslateElementInit = () => { };
        }

        if (!document.getElementById('google-translate-script')) {
            const addScript = document.createElement('script');
            addScript.id = 'google-translate-script';
            addScript.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
            addScript.async = true;
            document.body.appendChild(addScript);
        }

        interval = setInterval(() => {
            if (window.google && window.google.translate) {
                initWidget();
            }
        }, 1000);

        const hideGoogleBanner = () => {
            const banner = document.querySelector('.goog-te-banner-frame') ||
                document.querySelector('iframe[id*="google_translate"]');
            if (banner) {
                banner.style.setProperty('display', 'none', 'important');
                banner.style.setProperty('visibility', 'hidden', 'important');
            }
            if (document.body.style.top !== '0px') document.body.style.top = '0';
        };

        const bannerInterval = setInterval(hideGoogleBanner, 1000);

        return () => {
            clearInterval(interval);
            clearInterval(bannerInterval);
        };
    }, [elementId]);

    return (
        <div className={`google-translate-wrapper ${className}`}>
            <style>
                {`
                    #${elementId} .goog-te-gadget-simple {
                        background-color: transparent !important;
                        border: 1px solid #e2e8f0 !important;
                        padding: 3px 10px !important;
                        border-radius: 12px !important;
                        display: flex !important;
                        align-items: center !important;
                        color: #1e293b !important;
                        cursor: pointer !important;
                    }
                    
                    #${elementId} .goog-te-gadget-simple * {
                        color: #1e293b !important;
                    }

                    .dark #${elementId} .goog-te-gadget-simple {
                        border-color: #334155 !important;
                        background-color: rgba(30, 41, 59, 0.4) !important;
                    }
                    
                    .dark #${elementId} .goog-te-gadget-simple * {
                        color: #f1f5f9 !important;
                    }

                    #${elementId} .goog-te-menu-value {
                        margin: 0 !important;
                        display: flex !important;
                        align-items: center !important;
                        font-size: 11px !important;
                        font-weight: 800 !important;
                        text-transform: uppercase !important;
                        letter-spacing: 0.05em !important;
                    }
                    
                    #${elementId} .goog-te-menu-value span { border-left: none !important; }
                    #${elementId} .goog-te-menu-value img, #${elementId} .goog-te-gadget-icon { display: none !important; }
                    #goog-gt-tt, .goog-te-balloon-frame { display: none !important; }
                    .goog-te-banner-frame { display: none !important; }
                `}
            </style>
            <div id={elementId} className="google-translate-container min-w-[100px]"></div>
        </div>
    );
};

export default GoogleTranslate;
