import React, { useState, useEffect, useRef } from "react";
import logoVideoLight from "../assets/logo.mp4";
import logoVideoDark from "../assets/LogoVidoe2.mp4";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../contexts/ThemeContext";



const WelcomePage = () => {
  const [showContent, setShowContent] = useState(false);
  const [videoEnded, setVideoEnded] = useState(false);
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const { isDark } = useTheme();
  const logoVideo = isDark ? logoVideoDark : logoVideoLight;
  useEffect(() => {
    const video = videoRef.current;

    if (video) {
      video.play().catch(e => {
        console.log("Autoplay prevented:", e);
      });

      const handleEnded = () => {
        setVideoEnded(true);
        setShowContent(true);
      };

      video.addEventListener("ended", handleEnded);

      const timer = setTimeout(() => {
        if (!videoEnded) {
          setVideoEnded(true);
          setShowContent(true);
        }
      }, 4000);

      return () => {
        video.removeEventListener("ended", handleEnded);
        clearTimeout(timer);
      };
    }
  }, []);

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 flex flex-col items-center justify-center p-4 md:p-6 transition-colors duration-300 relative">


      {/* Logo Video Container with smooth upward transition */}
      <div
        className={`flex-shrink-0 mb-8 md:mb-10 lg:mb-12 transition-all duration-1000 ease-[cubic-bezier(0.25,0.1,0.25,1)] transform ${showContent ? "-translate-y-6 md:-translate-y-8 lg:-translate-y-10" : "translate-y-0"
          }`}
        style={{
          willChange: 'transform',
          transitionTimingFunction: 'cubic-bezier(0.25, 0.1, 0.25, 1)'
        }}
      >
        <video
          key={logoVideo}
          ref={videoRef}
          src={logoVideo}
          autoPlay
          muted
          loop={false}
          playsInline
          className="w-[280px] h-[280px] xs:w-[300px] xs:h-[300px] sm:w-[320px] sm:h-[320px] md:w-[340px] md:h-[340px] lg:w-[360px] lg:h-[360px] pointer-events-none select-none"
          style={{
            WebkitUserSelect: 'none',
            userSelect: 'none',
            WebkitUserDrag: 'none',
            userDrag: 'none',
            objectFit: 'contain',
            display: 'block'
          }}
        />
      </div>

      {/* Content - Appears below logo with smooth transition */}
      <div
        className={`w-full max-w-xl transition-all duration-1000 ease-[cubic-bezier(0.25,0.1,0.25,1)] ${showContent ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
          }`}
        style={{
          willChange: 'opacity, transform',
          transitionTimingFunction: 'cubic-bezier(0.25, 0.1, 0.25, 1)'
        }}
      >
        {showContent && (
          <div className="text-center space-y-5 md:space-y-6 lg:space-y-7">
            {/* Title */}
            <div className="animate-fadeInUp" style={{ animationDelay: '0.1s' }}>
              <h1 className="text-2xl xs:text-3xl sm:text-3xl md:text-4xl lg:text-4xl font-black text-[#0f172a] dark:text-slate-100 mb-2 md:mb-3 tracking-tight">
                Welcome to{" "}
                <span className="text-[#7ed957]">Doc</span><span className="text-[#38b6ff]">Link</span>
              </h1>
            </div>

            {/* Subtitle */}
            <div className="animate-fadeInUp" style={{ animationDelay: '0.3s' }}>
              <p className="text-base xs:text-lg sm:text-lg md:text-xl lg:text-xl text-gray-500 dark:text-slate-400 leading-relaxed px-2 md:px-4 font-medium">
                Book appointments easily and connect with doctors instantly.
              </p>
            </div>

            {/* Button */}
            <div className="animate-fadeInUp" style={{ animationDelay: '0.5s' }}>
              <button
                className="mt-4 md:mt-6 lg:mt-8 w-full max-w-[300px] xs:max-w-[320px] md:max-w-[340px] py-4 md:py-4.5 rounded-2xl bg-[#38b6ff] text-white text-base xs:text-lg md:text-lg font-black uppercase tracking-widest text-[10px] shadow-2xl shadow-blue-500/20 hover:bg-[#2a9bdb] transition-all duration-300 active:scale-[0.98] mx-auto border-2 border-transparent"
                onClick={() => navigate('/role-selection')}
              >
                Get Started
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