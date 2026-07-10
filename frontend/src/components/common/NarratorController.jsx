import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Volume2, Headphones, Loader2 } from 'lucide-react';
import useTextToSpeech from '../../hooks/useTextToSpeech';
import toast from 'react-hot-toast';
import { PWA_PROMPT_EVENT } from './PWAInstallPrompt';

const NarratorController = () => {
    const { speak, stop, isPremiumLoading } = useTextToSpeech();
    const [isActive, setIsActive] = useState(false);
    const [pwaPromptOpen, setPwaPromptOpen] = useState(false);
    const location = useLocation();
    const hasLeftSidebar = /^\/(doctor|assistant)(\/|$)/.test(location.pathname);
    const hasPatientBottomNav = /^\/patient(\/|$)/.test(location.pathname);

    // Hide Voice Guide while install banner is open — show again when install is closed
    useEffect(() => {
        const onPwa = (e) => {
            setPwaPromptOpen(Boolean(e?.detail?.visible));
        };
        window.addEventListener(PWA_PROMPT_EVENT, onPwa);
        return () => window.removeEventListener(PWA_PROMPT_EVENT, onPwa);
    }, []);

    useEffect(() => {
        if (!isActive) {
            stop();
            return;
        }

        const handleGlobalClick = (e) => {
            const target = e.target.closest('p, h1, h2, h3, h4, h5, h6, li, span, blockquote, label, button, a');

            if (target && target.innerText) {
                if (target.closest('input') || target.closest('textarea')) return;
                if (target.closest('.narrator-controller')) return;

                speak(target.innerText);

                target.classList.add('narrator-highlight');
                setTimeout(() => target.classList.remove('narrator-highlight'), 1000);
            }
        };

        const handleHover = (e) => {
            const target = e.target.closest('p, h1, h2, h3, h4, h5, h6, li, span, blockquote, label, button, a');
            if (target && !target.closest('.narrator-controller')) {
                target.style.cursor = 'help';
            }
        };

        document.addEventListener('click', handleGlobalClick);
        document.addEventListener('mouseover', handleHover);

        return () => {
            document.removeEventListener('click', handleGlobalClick);
            document.removeEventListener('mouseover', handleHover);
        };
    }, [isActive, speak, stop]);

    const toggleNarrator = () => {
        const newStatus = !isActive;
        setIsActive(newStatus);
        if (newStatus) {
            toast.success("Voice Guide ON: Click any text to hear it.", {
                icon: '🔊',
                duration: 4000
            });
            speak("Voice guide is now active. Click any sentence to hear it.");
        } else {
            toast.error("Voice Guide OFF", {
                icon: '🔇'
            });
            stop();
        }
    };

    // While install card is visible, keep Voice Guide off-screen (one clean UI at a time)
    if (pwaPromptOpen) return null;

    return (
        <div
            className={`fixed z-[99999] flex flex-col gap-2 pointer-events-none narrator-controller animate-in fade-in zoom-in-95 duration-300 ${
                hasPatientBottomNav
                    ? 'bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] lg:bottom-4'
                    : 'bottom-4'
            } ${hasLeftSidebar ? 'right-4 items-end' : 'left-4 items-start'}`}
        >
            <button
                onClick={toggleNarrator}
                className={`pointer-events-auto px-1.5 py-1.5 sm:px-2 sm:py-2 rounded-xl shadow-lg shadow-blue-500/5 transition-all active:scale-95 group flex flex-col items-center gap-0.5 border border-slate-100 dark:border-slate-800 min-w-[3.25rem] ${isActive
                    ? 'bg-emerald-500 text-white animate-pulse'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:border-[#38b6ff]/30'
                    }`}
                title={isActive ? "Turn off Voice Guide" : "Turn on Voice Guide (Listen Mode)"}
            >
                <div className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center transition-transform group-hover:scale-110 ${isActive ? 'bg-white/20' : 'bg-slate-50 dark:bg-slate-800 text-[#38b6ff]'}`}>
                    {isPremiumLoading ? <Loader2 size={11} className="animate-spin" /> : (isActive ? <Volume2 size={11} /> : <Headphones size={11} />)}
                </div>
                <div className="flex flex-col items-center text-center leading-none px-0.5">
                    <span className="text-[6px] font-black uppercase tracking-[0.12em] opacity-50 mb-0.5">
                        {isPremiumLoading ? 'Loading...' : 'Accessibility'}
                    </span>
                    <span className="text-[7px] sm:text-[8px] font-black uppercase tracking-tight whitespace-nowrap">Voice Guide</span>
                </div>
            </button>

            <style dangerouslySetInnerHTML={{
                __html: `
                .narrator-highlight {
                    background-color: rgba(56, 182, 255, 0.1);
                    transition: background-color 0.3s ease;
                    border-radius: 4px;
                }
            `}} />
        </div>
    );
};

export default NarratorController;
