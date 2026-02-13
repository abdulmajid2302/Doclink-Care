
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Home, ArrowLeft, Search, AlertCircle } from 'lucide-react';

const NotFound = () => {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-950 flex items-center justify-center p-6 relative overflow-hidden transition-colors duration-500">
            {/* Decorative Elements */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-100/30 dark:bg-blue-900/10 rounded-full blur-[120px] pointer-events-none animate-pulse"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-green-100/30 dark:bg-green-900/10 rounded-full blur-[120px] pointer-events-none animate-pulse [animation-delay:1s]"></div>

            <div className="max-w-xl w-full text-center relative z-10">
                {/* Animated Icon Container */}
                <div className="relative mb-8 inline-block">
                    <div className="w-32 h-32 bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl flex items-center justify-center border border-slate-100 dark:border-slate-800 relative z-10 transform hover:rotate-6 transition-transform duration-500">
                        <span className="text-7xl font-black bg-gradient-to-br from-blue-500 to-blue-600 bg-clip-text text-transparent">404</span>
                    </div>
                    {/* Subtle ring animations */}
                    <div className="absolute top-0 left-0 w-full h-full border-2 border-blue-400/20 rounded-[2.5rem] animate-[ping_3s_infinite]"></div>
                    <div className="absolute top-0 left-0 w-full h-full border-2 border-green-400/20 rounded-[2.5rem] animate-[ping_3s_infinite_1.5s]"></div>
                </div>

                <div className="space-y-4 mb-10">
                    <h1 className="text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight">
                        Lost in <span className="text-[#38b6ff]">Space?</span>
                    </h1>
                    <p className="text-slate-600 dark:text-slate-400 text-lg font-medium leading-relaxed max-w-md mx-auto">
                        The page you're looking for seems to have vanished into thin air. Don't worry, we'll help you find your way back.
                    </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                    <button
                        onClick={() => navigate(-1)}
                        className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 rounded-2xl font-bold shadow-xl shadow-slate-200/50 dark:shadow-none border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all group active:scale-95"
                    >
                        <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                        Go Back
                    </button>

                    <Link
                        to="/"
                        className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 bg-[#38b6ff] text-white rounded-2xl font-bold shadow-xl shadow-blue-200/50 hover:bg-blue-600 transition-all hover:scale-105 active:scale-95 group"
                    >
                        <Home className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                        Return Home
                    </Link>
                </div>

                {/* Support section */}
                <div className="mt-16 pt-8 border-t border-slate-200 dark:border-slate-800">
                    <p className="text-slate-500 dark:text-slate-500 text-sm font-semibold flex items-center justify-center gap-2">
                        <Search className="w-4 h-4" />
                        Still can't find it?
                        <Link to="/help-center" className="text-[#38b6ff] hover:underline">Visit Help Center</Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default NotFound;
