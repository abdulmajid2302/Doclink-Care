import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Volume2, VolumeX, ShieldCheck, Headphones, Loader2 } from 'lucide-react';
import useTextToSpeech from '../../hooks/useTextToSpeech';
import toast from 'react-hot-toast';

const NarratorController = () => {
    const { speak, stop, isPremiumLoading } = useTextToSpeech();
    const [isActive, setIsActive] = useState(false);
    const location = useLocation();
    const hasLeftSidebar = /^\/(doctor|assistant)(\/|$)/.test(location.pathname);

    useEffect(() => {
        if (!isActive) {
            stop();
            return;
        }

        const handleGlobalClick = (e) => {
            // Find the closest text-heavy element
            const target = e.target.closest('p, h1, h2, h3, h4, h5, h6, li, span, blockquote, label, button, a');

            if (target && target.innerText) {
                // Prevent reading if it's an input or textarea (to avoid confusion)
                if (target.closest('input') || target.closest('textarea')) return;

                // Don't read the narrator controller itself
                if (target.closest('.narrator-controller')) return;

                speak(target.innerText);

                // Add a temporary "speaking" highlight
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

    return (
        <div className={`fixed bottom-4 z-[99999] flex flex-col gap-3 pointer-events-none narrator-controller ${hasLeftSidebar ? 'right-4 items-end' : 'left-4 items-start'}`}>
            <button
                onClick={toggleNarrator}
                className={`pointer-events-auto p-2.5 sm:p-3 rounded-[1.5rem] shadow-xl shadow-blue-500/5 transition-all active:scale-95 group flex flex-col items-center gap-1 border border-slate-100 dark:border-slate-800 ${isActive
                    ? 'bg-emerald-500 text-white animate-pulse'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:border-[#38b6ff]/30'
                    }`}
                title={isActive ? "Turn off Voice Guide" : "Turn on Voice Guide (Listen Mode)"}
            >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform group-hover:scale-110 ${isActive ? 'bg-white/20' : 'bg-slate-50 dark:bg-slate-800 text-[#38b6ff]'}`}>
                    {isPremiumLoading ? <Loader2 size={14} className="animate-spin" /> : (isActive ? <Volume2 size={14} /> : <Headphones size={14} />)}
                </div>
                <div className="flex flex-col items-center text-center leading-none px-1">
                    <span className="text-[6px] font-black uppercase tracking-[0.15em] opacity-40 mb-0.5">
                        {isPremiumLoading ? 'Loading...' : 'Accessibility'}
                    </span>
                    <span className="text-[8px] font-black uppercase tracking-tight whitespace-nowrap">Voice Guide</span>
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
