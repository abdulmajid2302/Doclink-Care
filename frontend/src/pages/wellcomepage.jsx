import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../contexts/ThemeContext";
import { useTranslation } from "../contexts/TranslationContext";

import logoVideo from "../assets/logovideoo.webm";

const translations = {
  en: {
    welcome: "Welcome to",
    tagline: "Book appointments easily and connect with doctors instantly.",
    getStarted: "Get Started"
  },
  ur: {
    welcome: "خوش آمدید",
    tagline: "آسانی سے اپوائنٹمنٹ بک کریں اور فوری طور پر ڈاکٹروں سے رابطہ کریں۔",
    getStarted: "شروع کریں"
  },
  sd: {
    welcome: "ڀلي ڪري آيا",
    tagline: "آساني سان اپائنٽمينٽ بڪ ڪريو ۽ فوري طور تي ڊاڪٽرن سان رابطو ڪريو.",
    getStarted: "شروع ڪريو"
  }
};

const WelcomePage = () => {
  const { language: lang } = useTranslation();
  const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
  const t = translations[activeLang];
  const isRTL = activeLang === 'ur' || activeLang === 'sd';
  const [showContent, setShowContent] = useState(false);
  const navigate = useNavigate();
  const videoRef = useRef(null);

  const handleVideoComplete = () => {
    setShowContent(true);
  };

  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.play().catch((err) => {
        console.warn("Autoplay playback:", err);
      });
    }

    // Fallback timer: only triggers if video fails or stalls on an unsupported browser
    const timer = setTimeout(() => {
      setShowContent(true);
    }, 7000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 flex flex-col items-center justify-center p-4 md:p-6 transition-colors duration-300 relative overflow-hidden">

      {/* Cinematic Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#38b6ff]/5 dark:bg-[#38b6ff]/10 rounded-full blur-[100px] pointer-events-none animate-pulse" />

      {/* Logo Container */}
      <div
        className={`flex-shrink-0 mb-8 md:mb-10 lg:mb-12 transition-all duration-1000 ease-[cubic-bezier(0.25,0.1,0.25,1)] transform ${showContent ? "-translate-y-6 md:-translate-y-8 lg:-translate-y-10" : "translate-y-0"
          }`}
        style={{ willChange: 'transform' }}
      >
        <div className="w-[280px] h-[280px] xs:w-[300px] xs:h-[300px] sm:w-[320px] sm:h-[320px] md:w-[340px] md:h-[340px] lg:w-[360px] lg:h-[360px] flex items-center justify-center select-none pointer-events-none">
          <video
            ref={videoRef}
            src={logoVideo}
            autoPlay
            muted
            playsInline
            onEnded={handleVideoComplete}
            onTimeUpdate={(e) => {
              if (e.target.currentTime >= 3.4 && !showContent) {
                handleVideoComplete();
              }
            }}
            className="w-full h-full object-contain filter drop-shadow-lg"
            style={{ backgroundColor: 'transparent' }}
          />
        </div>
      </div>

      {/* Content */}
      <div
        className={`w-full max-w-xl transition-all duration-1000 ease-[cubic-bezier(0.25,0.1,0.25,1)] ${showContent ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
          } ${isRTL ? 'local-font' : ''}`}
        dir={isRTL ? 'rtl' : 'ltr'}
      >
        <style dangerouslySetInnerHTML={{ __html: `.local-font { font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', 'Noto Sans Sindhi', Tahoma, sans-serif; }` }} />
        {showContent && (
          <div className="text-center space-y-6 md:space-y-8">
            <div className="animate-fadeInUp" style={{ animationDelay: '0.1s' }}>
              <h1 className="text-3xl md:text-5xl font-black text-[#0f172a] dark:text-slate-100 mb-3 tracking-tighter">
                {t.welcome} <span className="text-[#7ed957]">Doc</span><span className="text-[#38b6ff]">Link</span>
              </h1>
              <p className="text-lg md:text-xl text-gray-500 dark:text-slate-400 font-medium max-w-md mx-auto leading-relaxed px-4">
                {t.tagline}
              </p>
            </div>

            <div className="animate-fadeInUp" style={{ animationDelay: '0.3s' }}>
              <button
                className="w-full max-w-[320px] py-4.5 rounded-2xl bg-[#38b6ff] text-white text-lg font-black uppercase tracking-[0.2em] shadow-2xl shadow-blue-500/20 hover:bg-[#2a9de6] hover:scale-[1.02] transition-all duration-300 active:scale-[0.98] mx-auto border-2 border-transparent"
                onClick={() => navigate('/patient')}
              >
                {t.getStarted}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* CSS Animations */}
      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .animate-fadeInUp {
          opacity: 0;
          animation: fadeInUp 0.8s cubic-bezier(0.25, 0.1, 0.25, 1) forwards;
        }
        
        /* Responsive adjustments */
        @media (max-height: 700px) and (max-width: 768px) {
          .flex-shrink-0 {
            transition-duration: 800ms !important;
          }
          
          .mb-8 {
            margin-bottom: 1.5rem !important;
          }
          
          video {
            width: 240px !important;
            height: 240px !important;
          }
          
          h1 {
            font-size: 1.75rem !important;
            margin-bottom: 0.5rem !important;
          }
          
          p {
            font-size: 0.95rem !important;
            margin-bottom: 0.5rem !important;
          }
          
          button {
            padding-top: 0.75rem !important;
            padding-bottom: 0.75rem !important;
            margin-top: 1rem !important;
          }
        }
        @media (max-height: 600px) {
          .flex-shrink-0 {
            transform: ${showContent ? 'translateY(-4px)' : 'translateY(0)'} !important;
            transition-duration: 700ms !important;
          }
          
          .mb-8 {
            margin-bottom: 1rem !important;
          }
          
          video {
            width: 220px !important;
            height: 220px !important;
          }
          
          .space-y-5 {
            gap: 0.75rem !important;
          }
          
          button {
            margin-top: 0.75rem !important;
            padding-top: 0.625rem !important;
            padding-bottom: 0.625rem !important;
          }
        }
        
        @media (max-width: 360px) {
          video {
            width: 250px !important;
            height: 250px !important;
          }
          
          h1 {
            font-size: 1.75rem !important;
          }
          
          p {
            font-size: 0.95rem !important;
          }
          
          button {
            font-size: 0.95rem !important;
            padding: 0.75rem !important;
          }
        }
        
        /* For very small screens */
        @media (max-width: 320px) {
          .flex-shrink-0 {
            transform: ${showContent ? 'translateY(-4px)' : 'translateY(0)'} !important;
          }
          
          video {
            width: 230px !important;
            height: 230px !important;
          }
          
          h1 {
            font-size: 1.5rem !important;
          }
          
          p {
            font-size: 0.9rem !important;
          }
          
          button {
            max-width: 280px !important;
            font-size: 0.9rem !important;
            padding: 0.625rem !important;
          }
        }
        
        /* Landscape mode adjustments */
        @media (orientation: landscape) and (max-height: 500px) {
          .min-h-screen {
            min-height: 100vh;
            padding: 1rem !important;
          }
          
          .flex-shrink-0 {
            transform: ${showContent ? 'translateY(-3px)' : 'translateY(0)'} !important;
            transition-duration: 600ms !important;
          }
          
          video {
            width: 180px !important;
            height: 180px !important;
          }
          
          .mb-8 {
            margin-bottom: 0.5rem !important;
          }
          
          .space-y-5 {
            gap: 0.5rem !important;
          }
          
          h1 {
            font-size: 1.5rem !important;
            margin-bottom: 0.25rem !important;
          }
          
          p {
            font-size: 0.85rem !important;
            margin-bottom: 0.25rem !important;
          }
          
          button {
            padding: 0.5rem !important;
            margin-top: 0.5rem !important;
            font-size: 0.9rem !important;
            max-width: 280px !important;
          }
        }
      `}</style>
    </div>
  );
};

export default WelcomePage;