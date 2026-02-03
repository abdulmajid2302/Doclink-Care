
import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Activity, Calendar, Shield, Award } from 'lucide-react';

const BannerSlider = () => {
    const [currentSlide, setCurrentSlide] = useState(0);

    const slides = [
        {
            title: "Optimize Your Schedule",
            description: "Check your upcoming appointments and manage your peak hours for better efficiency.",
            cta: "View Schedule",
            icon: Calendar,
            color: "from-blue-600 to-[#38b6ff]",
            accent: "blue"
        },
        {
            title: "Analyze Practice Growth",
            description: "Monitor your patient visits and revenue trends with our advanced analytics engine.",
            cta: "View Reports",
            icon: Activity,
            color: "from-indigo-600 to-violet-600",
            accent: "indigo"
        },
        {
            title: "Verified Excellence",
            description: "Your professional profile is verified and active. Maintain high ratings for better visibility.",
            cta: "Profile Settings",
            icon: Award,
            color: "from-[#7ed957] to-[#5cb338]",
            accent: "green"
        }
    ];

    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentSlide((prev) => (prev + 1) % slides.length);
        }, 5000);
        return () => clearInterval(timer);
    }, []);

    const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % slides.length);
    const prevSlide = () => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);

    return (
        <div className="relative w-full h-[280px] md:h-[320px] rounded-[2.5rem] overflow-hidden shadow-2xl shadow-blue-500/10 mb-10 group">
            {slides.map((slide, index) => (
                <div
                    key={index}
                    className={`absolute inset-0 w-full h-full transition-all duration-1000 ease-in-out flex items-center ${index === currentSlide ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-full'
                        }`}
                >
                    <div className={`absolute inset-0 bg-gradient-to-r ${slide.color} opacity-90`} />

                    {/* Decorative Elements */}
                    <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-20 -mt-20 blur-3xl animate-pulse" />
                    <div className="absolute bottom-0 left-0 w-48 h-48 bg-black/10 rounded-full -ml-20 -mb-20 blur-2xl" />

                    <div className="relative z-10 px-8 md:px-16 w-full flex flex-col md:flex-row items-center justify-between gap-8">
                        <div className="max-w-xl text-center md:text-left">
                            <span className="inline-block px-4 py-1.5 bg-white/20 backdrop-blur-md rounded-full text-[10px] font-black uppercase tracking-[0.2em] text-white mb-4">
                                Professional Insights
                            </span>
                            <h2 className="text-3xl md:text-5xl font-black text-white mb-4 tracking-tight leading-none drop-shadow-sm">
                                {slide.title}
                            </h2>
                            <p className="text-white/80 font-bold text-sm md:text-base mb-8 max-w-lg leading-relaxed">
                                {slide.description}
                            </p>
                            <button className="px-8 py-4 bg-white text-gray-900 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-xl shadow-black/10">
                                {slide.cta}
                            </button>
                        </div>

                        <div className="hidden md:flex relative">
                            <div className="w-48 h-48 bg-white/10 backdrop-blur-xl rounded-[2.5rem] border border-white/20 flex items-center justify-center rotate-12 group-hover:rotate-0 transition-transform duration-700">
                                <slide.icon className="w-20 h-20 text-white" strokeWidth={1} />
                            </div>
                            <div className="absolute -top-4 -right-4 w-12 h-12 bg-[#7ed957] rounded-2xl shadow-lg flex items-center justify-center animate-bounce">
                                <Shield className="w-6 h-6 text-white" />
                            </div>
                        </div>
                    </div>
                </div>
            ))}

            {/* Controls */}
            <div className="absolute bottom-8 left-8 md:left-16 flex items-center gap-4 z-20">
                <button
                    onClick={prevSlide}
                    className="p-3 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl text-white hover:bg-white hover:text-gray-900 transition-all active:scale-95"
                >
                    <ChevronLeft className="w-5 h-5" />
                </button>
                <div className="flex gap-2">
                    {slides.map((_, i) => (
                        <div
                            key={i}
                            className={`h-1.5 rounded-full transition-all duration-500 ${i === currentSlide ? 'w-8 bg-white' : 'w-2 bg-white/40'}`}
                        />
                    ))}
                </div>
                <button
                    onClick={nextSlide}
                    className="p-3 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl text-white hover:bg-white hover:text-gray-900 transition-all active:scale-95"
                >
                    <ChevronRight className="w-5 h-5" />
                </button>
            </div>
        </div>
    );
};

export default BannerSlider;
