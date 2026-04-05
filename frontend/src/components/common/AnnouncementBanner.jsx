import React, { useState, useEffect } from 'react';
import { Megaphone, X, Info, AlertTriangle, CheckCircle, AlertOctagon } from 'lucide-react';
import api from '../../utils/api';
import { socket } from '../../utils/socket';

const AnnouncementBanner = ({ role, top = "0px" }) => {
    const [announcements, setAnnouncements] = useState([{
        _id: 'init_sync',
        title: 'DocLink Broadcast',
        message: 'Establishing secure connection to healthcare network...',
        type: 'info',
        createdAt: new Date()
    }]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isVisible, setIsVisible] = useState(true);
    const [dismissedIds, setDismissedIds] = useState(() => {
        try {
            // Using sessionStorage instead of localStorage so messages reappear after browser restart
            return JSON.parse(sessionStorage.getItem(`dismissed_announcements_${role}`)) || [];
        } catch (e) {
            return [];
        }
    });

    useEffect(() => {
        const fetchAnnouncements = async () => {
            try {
                const endpoint = role === 'patients'
                    ? '/api/patient/announcements?role=patients'
                    : '/api/doctor/announcements?role=doctors';
                const res = await api(endpoint);
                if (res.success && res.data) {
                    setAnnouncements(res.data);
                }
            } catch (err) {
                console.error('[BROADCAST] API Error:', err);
            }
        };

        fetchAnnouncements();

        // Listen for real-time announcements instead of polling
        socket.on('new-announcement', () => {
            fetchAnnouncements();
        });

        return () => {
            socket.off('new-announcement');
        };
    }, [role]);

    // 🔄 Auto-Cycle Logic: Rotates messages every 5 seconds
    useEffect(() => {
        if (announcements.length <= 1) return;

        const interval = setInterval(() => {
            setCurrentIndex((prev) => (prev + 1) % announcements.length);
        }, 5000);

        return () => clearInterval(interval);
    }, [announcements.length]);

    const handleDismiss = (id) => {
        const updated = [...dismissedIds, id.toString()];
        setDismissedIds(updated);
        sessionStorage.setItem(`dismissed_announcements_${role}`, JSON.stringify(updated));

        if (announcements.length <= 1) {
            setIsVisible(false);
        } else {
            // Move to next if available
            setCurrentIndex((prev) => (prev + 1) % announcements.length);
        }
    };

    if (!isVisible || announcements.length === 0) return null;

    const current = announcements[currentIndex];

    const getStyles = (type) => {
        switch (type) {
            case 'warning':
                return {
                    bg: 'bg-gradient-to-r from-[#ff914d] to-[#ffbd59]', // Vibrant "DocLink Orange"
                    border: 'border-orange-400/30',
                    text: 'text-white font-black',
                    icon: <AlertTriangle className="w-5 h-5 text-white drop-shadow-sm" />,
                    accent: 'bg-white/40'
                };
            case 'success':
                return {
                    bg: 'bg-gradient-to-r from-[#7ed957] to-[#5dbb3e]', // Premium DocLink Green
                    border: 'border-emerald-400/30',
                    text: 'text-white font-black',
                    icon: <CheckCircle className="w-5 h-5 text-white drop-shadow-sm" />,
                    accent: 'bg-white/40'
                };
            case 'urgent':
                return {
                    bg: 'bg-gradient-to-r from-rose-600 via-red-600 to-rose-600 bg-[length:200%_auto] animate-gradient-scroll',
                    border: 'border-rose-400/30',
                    text: 'text-white font-black',
                    icon: <AlertOctagon className="w-5 h-5 text-white animate-bounce drop-shadow-lg" />,
                    accent: 'bg-white/50'
                };
            default:
                return {
                    bg: 'bg-gradient-to-r from-[#38b6ff] to-[#004aad]', // Deep DocLink Blue
                    border: 'border-sky-400/30',
                    text: 'text-white font-black',
                    icon: <Info className="w-5 h-5 text-white drop-shadow-sm" />,
                    accent: 'bg-white/40'
                };
        }
    };

    const styles = getStyles(current.type);

    return (
        <div
            style={{ top }}
            className={`sticky z-30 w-full flex-shrink-0 overflow-hidden ${styles.bg} border-b ${styles.border} shadow-[0_8px_30px_-5px_rgba(0,0,0,0.25)] transition-all duration-700 animate-in slide-in-from-top-full backdrop-blur-md`}
        >
            {/* Glossy / Shine Effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -skew-x-12 translate-x-[-100%] animate-shine pointer-events-none"></div>

            <div className="max-w-7xl mx-auto px-6 md:px-10 py-3.5 flex items-center gap-6 relative z-10">
                <div className="flex-shrink-0 p-2 bg-white/10 rounded-xl backdrop-blur-md border border-white/20 shadow-inner">
                    {styles.icon}
                </div>

                <div className="flex-1 flex flex-col md:flex-row md:items-center gap-1 md:gap-4 leading-tight overflow-hidden">
                    <span className="font-black text-[10px] md:text-[11px] uppercase tracking-[0.2em] text-white/80 drop-shadow-sm flex items-center gap-2 whitespace-nowrap">
                        <Megaphone className="w-3 h-3" />
                        Announcement
                    </span>
                    <div className="h-4 w-[1px] bg-white/20 hidden md:block"></div>
                    <div key={currentIndex} className="animate-in slide-in-from-right-8 fade-in duration-700 flex items-center">
                        <p className="text-sm md:text-[15px] font-bold text-white drop-shadow-md line-clamp-1 tracking-tight flex items-center">
                            <span className="font-black mr-2 bg-white/20 px-2 py-0.5 rounded text-[10px] uppercase tracking-widest">{current.type}</span>
                            <span className="mr-2 opacity-90">{current.title}:</span>
                            <span className="font-medium opacity-95">{current.message}</span>
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    {announcements.length > 1 && (
                        <div className="bg-white/10 px-3 py-1 rounded-full border border-white/10 backdrop-blur-md">
                            <span className="text-[10px] font-black text-white/90">
                                {currentIndex + 1} / {announcements.length}
                            </span>
                        </div>
                    )}
                </div>
            </div>

            {/* Animated Progress/Cycle Indicator */}
            {announcements.length > 1 && (
                <div className="absolute bottom-0 left-0 w-full h-[3px] bg-white/10">
                    <div
                        key={currentIndex} // Reset animation on each message
                        className="h-full bg-white/40 animate-progress-shrink shadow-[0_0_10px_white]"
                    ></div>
                </div>
            )}
        </div>
    );
};

export default AnnouncementBanner;
