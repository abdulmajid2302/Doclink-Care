
import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Activity, Calendar, Shield, Heart } from 'lucide-react';

const PatientBannerSlider = () => {
    const [currentSlide, setCurrentSlide] = useState(0);

    const slides = [
        {
            title: "Your Health, Our Priority",
            description: "Easily book appointments with verified specialists and manage your medical records in one place.",
            cta: "Find a Doctor",
            icon: Heart,
            color: "from-blue-600 to-[#38b6ff]",
            accent: "blue"
        },
        {
            title: "Real-time Health Tracking",
            description: "Monitor your vitals and health progress with our integrated graphical analysis tools.",
            cta: "View Analysis",
            icon: Activity,
            color: "from-[#7ed957] to-[#5cb338]",
            accent: "green"
        },
        {
            title: "Expert Consultations",
            description: "Connect with over 500+ top-rated doctors across all specialties from the comfort of your home.",
            cta: "Book Now",
            icon: Calendar,
            color: "from-indigo-600 to-violet-600",
            accent: "indigo"
        }
    ];

    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentSlide((prev) => (prev + 1) % slides.length);
        }, 6000);
        return () => clearInterval(timer);
    }, [slides.length]);

    const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % slides.length);
    const prevSlide = () => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);

    return (
        <div className="relative w-full h-[300px] md:h-[350px] rounded-[3rem] overflow-hidden shadow-2xl shadow-blue-500/10 mb-12 group">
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
                                Patient Exclusive
                            </span>
                            <h2 className="text-3xl md:text-5xl font-black text-white mb-4 tracking-tight leading-none">
                                {slide.title}
                            </h2>
                            <p className="text-white/80 font-bold text-sm md:text-base mb-8 max-w-lg leading-relaxed">
                                {slide.description}
                            </p>
                            <button className="px-8 py-4 bg-white text-gray-900 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-xl shadow-black/10">
                                {slide.cta}
                            </button>
                        </div>

                        <div className="hidden lg:flex relative">
                            <div className="w-56 h-56 bg-white/10 backdrop-blur-xl rounded-[3rem] border border-white/20 flex items-center justify-center rotate-12 group-hover:rotate-0 transition-transform duration-700">
                                <slide.icon className="w-24 h-24 text-white" strokeWidth={1} />
                            </div>
                            <div className="absolute -top-6 -right-6 w-14 h-14 bg-white rounded-2xl shadow-2xl flex items-center justify-center animate-bounce">
                                <Shield className="w-8 h-8 text-[#38b6ff]" />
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
                            className={`h-2 rounded-full transition-all duration-500 ${i === currentSlide ? 'w-10 bg-white' : 'w-2 bg-white/40'}`}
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

export default PatientBannerSlider;
