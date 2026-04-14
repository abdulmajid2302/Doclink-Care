import React, { useState, useEffect } from 'react';
import { Volume2, VolumeX, ShieldCheck, Headphones, Loader2 } from 'lucide-react';
import useTextToSpeech from '../../hooks/useTextToSpeech';
import toast from 'react-hot-toast';

const NarratorController = () => {
    const { speak, stop, isPremiumLoading } = useTextToSpeech();
    const [isActive, setIsActive] = useState(false);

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
        <div className="fixed bottom-6 left-6 z-[1000] flex flex-col items-start gap-3 pointer-events-none narrator-controller">
            <button
                onClick={toggleNarrator}
                className={`pointer-events-auto p-2 sm:p-3 rounded-2xl shadow-2xl transition-all active:scale-95 group flex items-center gap-2 sm:gap-3 border-4 ${isActive
                    ? 'bg-emerald-500 text-white border-emerald-100 animate-pulse'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-transparent hover:border-slate-50 dark:hover:border-slate-800'
                    }`}
                title={isActive ? "Turn off Voice Guide" : "Turn on Voice Guide (Listen Mode)"}
            >
                <div className={`p-1.5 sm:p-2 rounded-xl flex items-center justify-center ${isActive ? 'bg-white/20' : 'bg-slate-50 dark:bg-slate-800 text-[#38b6ff]'}`}>
                    {isPremiumLoading ? <Loader2 size={20} className="animate-spin" /> : (isActive ? <Volume2 size={20} /> : <Headphones size={20} />)}
                </div>
                <div className="flex flex-col items-start leading-none pr-1 sm:pr-2">
                    <span className="text-[8px] sm:text-[10px] font-black uppercase tracking-widest opacity-70">
                        {isPremiumLoading ? 'Loading...' : 'Accessibility'}
                    </span>
                    <span className="text-xs sm:text-sm font-black uppercase tracking-tight">Voice Guide</span>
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
