import React, { useState, useEffect } from 'react';
import { Megaphone, X, Info, AlertTriangle, CheckCircle, AlertOctagon } from 'lucide-react';
import api from '../../utils/api';
import { socket } from '../../utils/socket';
import { useTranslation } from '../../contexts/TranslationContext';

const translations = {
    en: {
        announcement: "Announcement",
        warning: "Warning",
        update: "Update",
        urgent: "Urgent",
        broadcast: "Broadcast",
        dismiss: "Dismiss"
    },
    ur: {
        announcement: "اعلان",
        warning: "انتباہ",
        update: "اپ ڈیٹ",
        urgent: "فوری",
        broadcast: "نشر شدہ",
        dismiss: "خارج کریں"
    },
    sd: {
        announcement: "اعلان",
        warning: "خبردار",
        update: "اپڊيٽ",
        urgent: "فوري",
        broadcast: "نشر ٿيل",
        dismiss: "ختم ڪريو"
    }
};

const AnnouncementBanner = ({ role, top = "0px" }) => {
    const { language: lang } = useTranslation();
    const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
    const t = translations[activeLang];
    const isLocal = activeLang === 'ur' || activeLang === 'sd';

    // Standardize to LTR for doctors and admin roles
    const shouldForceLTR = role === 'doctors' || role === 'admin';
    const isRTL = !shouldForceLTR && (activeLang === 'ur' || activeLang === 'sd');

    const isUrdu = activeLang === 'ur';
    const isSindhi = activeLang === 'sd';

    const [announcements, setAnnouncements] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isVisible, setIsVisible] = useState(true);
    const [dismissedIds, setDismissedIds] = useState(() => {
        try {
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

        socket.on('new-announcement', () => {
            fetchAnnouncements();
        });

        return () => {
            socket.off('new-announcement');
        };
    }, [role]);

    useEffect(() => {
        if (announcements.length <= 1) return;

        const interval = setInterval(() => {
            setCurrentIndex((prev) => (prev + 1) % announcements.length);
        }, 6000); // Slightly longer for readability

        return () => clearInterval(interval);
    }, [announcements.length]);

    const handleDismiss = () => {
        const current = announcements[currentIndex];
        const updated = [...dismissedIds, current._id.toString()];
        setDismissedIds(updated);
        sessionStorage.setItem(`dismissed_announcements_${role}`, JSON.stringify(updated));

        if (announcements.length <= 1) {
            setIsVisible(false);
        } else {
            setCurrentIndex((prev) => (prev + 1) % announcements.length);
        }
    };

    if (!isVisible || announcements.length === 0) return null;

    const current = announcements[currentIndex];

    // Filter out dismissed ones if not initial
    if (dismissedIds.includes(current._id.toString())) {
        const nextIdx = (currentIndex + 1) % announcements.length;
        if (nextIdx === currentIndex) return null; // All dismissed
        setCurrentIndex(nextIdx);
        return null;
    }

    const getStyles = (type) => {
        switch (type) {
            case 'warning':
                return {
                    bg: 'bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600',
                    border: 'border-white/20',
                    icon: <AlertTriangle className="w-4 h-4 text-white" />,
                    label: t.warning
                };
            case 'success':
                return {
                    bg: 'bg-gradient-to-r from-emerald-500 via-[#7ed957] to-emerald-600',
                    border: 'border-white/20',
                    icon: <CheckCircle className="w-4 h-4 text-white" />,
                    label: t.update
                };
            case 'urgent':
                return {
                    bg: 'bg-gradient-to-r from-rose-600 via-red-500 to-rose-600 animate-gradient-scroll bg-[length:200%_auto]',
                    border: 'border-white/30',
                    icon: <AlertOctagon className="w-4 h-4 text-white animate-pulse" />,
                    label: t.urgent
                };
            default:
                return {
                    bg: 'bg-gradient-to-r from-[#38b6ff] via-[#1a73e8] to-[#004aad]',
                    border: 'border-white/20',
                    icon: <Info className="w-4 h-4 text-white" />,
                    label: t.broadcast
                };
        }
    };

    const styles = getStyles(current.type);

    return (
        <div
            style={{ top }}
            className={`sticky z-30 w-full flex-shrink-0 overflow-hidden ${styles.bg} border-b ${styles.border} shadow-xl transition-all duration-700 animate-in slide-in-from-top-full ${isLocal ? 'local-font' : ''}`}
            dir={isRTL ? 'rtl' : 'ltr'}
        >
            <style dangerouslySetInnerHTML={{ __html: `.local-font { font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', 'Noto Sans Sindhi', Tahoma, sans-serif; }` }} />
            <div className="absolute inset-0 bg-white/5 pointer-events-none"></div>

            <div className="max-w-[1600px] mx-auto px-4 sm:px-8 py-2.5 flex items-center justify-between gap-4 relative z-10">

                <div className={`flex items-center gap-4 flex-1 min-w-0 ${isRTL ? 'flex-row-reverse' : ''}`}>
                    {/* Left Icon & Label */}
                    <div className="hidden sm:flex items-center gap-2 bg-white/15 px-3 py-1 rounded-full border border-white/10 backdrop-blur-md">
                        <Megaphone className="w-3.5 h-3.5 text-white/90" />
                        <span className="text-[10px] font-black text-white uppercase tracking-[0.15em] whitespace-nowrap">
                            {t.announcement}
                        </span>
                    </div>

                    <div className="h-6 w-px bg-white/10 hidden sm:block"></div>

                    {/* Content Section */}
                    <div key={currentIndex} className={`flex flex-col md:flex-row md:items-center gap-1.5 md:gap-3 animate-in fade-in duration-500 flex-1 min-w-0 ${isRTL ? 'md:flex-row-reverse text-right' : 'text-left'}`}>
                        <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                            <div className="flex items-center justify-center p-1.5 bg-white/20 rounded-lg backdrop-blur-sm shadow-inner">
                                {styles.icon}
                            </div>
                            <h3 className="font-black text-xs md:text-sm text-white uppercase tracking-tight drop-shadow-sm whitespace-nowrap">
                                [ {current.title} ]
                            </h3>
                        </div>

                        <div className="hidden md:block h-3 w-px bg-white/20"></div>

                        <p className="text-[13px] md:text-sm text-white/90 font-medium leading-tight truncate tracking-wide opacity-95">
                            {current.message}
                        </p>
                    </div>
                </div>

                {/* Right Controls */}
                <div className={`flex items-center gap-2 sm:gap-4 flex-shrink-0 ${isRTL ? 'flex-row-reverse' : ''}`}>
                    {announcements.length > 1 && (
                        <div className="bg-black/10 px-2.5 py-1 rounded-lg border border-white/5 backdrop-blur-sm flex items-center gap-2">
                            <div className={`flex gap-1 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                {announcements.map((_, idx) => (
                                    <div
                                        key={idx}
                                        className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${idx === currentIndex ? 'bg-white w-3' : 'bg-white/30'}`}
                                    />
                                ))}
                            </div>
                        </div>
                    )}

                    <button
                        onClick={handleDismiss}
                        className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all border border-white/10 group active:scale-90"
                        title={t.dismiss}
                    >
                        <X className="w-4 h-4 group-hover:rotate-90 transition-transform duration-300" />
                    </button>
                </div>
            </div>

            {/* Progress Bar */}
            {announcements.length > 1 && (
                <div className="absolute bottom-0 left-0 w-full h-[2px] bg-white/5">
                    <div
                        key={currentIndex}
                        className="h-full bg-white/40 animate-progress-shrink origin-left"
                        style={{ animationDuration: '6000ms' }}
                    ></div>
                </div>
            )}
        </div>
    );
};

export default AnnouncementBanner;
