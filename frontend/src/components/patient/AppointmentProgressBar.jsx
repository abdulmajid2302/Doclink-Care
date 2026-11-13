
import React, { useState, useEffect } from 'react';
import { Clock, Calendar, CheckCircle } from 'lucide-react';
import { useT } from '../../i18n/useT';

const AppointmentProgressBar = ({ appointment }) => {
    const { t } = useT();
    const [progress, setProgress] = useState(0);
    const [timeLeft, setTimeLeft] = useState('');

    useEffect(() => {
        if (!appointment || !appointment.appointmentDate) return;

        const calculateProgress = () => {
            const now = new Date().getTime();
            const created = new Date(appointment.createdAt).getTime();
            const appointmentTime = new Date(appointment.appointmentDate).getTime();

            // Total duration between booking and appointment
            const totalDuration = appointmentTime - created;
            // Time elapsed since booking
            const elapsed = now - created;

            // Calculate percentage (0 to 100)
            let percent = 0;
            if (totalDuration > 0) {
                percent = Math.min(100, Math.max(0, (elapsed / totalDuration) * 100));
            } else {
                // If created time is somehow after appointment time (shouldn't happen) or same
                percent = 100;
            }

            setProgress(percent);

            // Calculate time remaining
            const remaining = appointmentTime - now;
            if (remaining <= 0) {
                setTimeLeft('Appointment time reached');
            } else {
                const days = Math.floor(remaining / (1000 * 60 * 60 * 24));
                const hours = Math.floor((remaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

                if (days > 0) {
                    setTimeLeft(`${days} day${days > 1 ? 's' : ''} ${hours} hr${hours !== 1 ? 's' : ''} to go`);
                } else {
                    const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
                    setTimeLeft(`${hours} hr${hours !== 1 ? 's' : ''} ${minutes} min${minutes !== 1 ? 's' : ''} to go`);
                }
            }
        };

        calculateProgress();
        const interval = setInterval(calculateProgress, 60000); // Update every minute

        return () => clearInterval(interval);
    }, [appointment]);

    if (!appointment || !appointment.appointmentDate) return null;

    return (
        <div className="mt-4 pt-4 border-t border-gray-100">
            <div className="flex justify-between items-center mb-2 text-sm">
                <div className="flex items-center text-[#7ed957] font-black uppercase tracking-widest text-[10px]">
                    <CheckCircle className="w-3 h-3 mr-1" />
                    <span>{t('Booking Confirmed')}</span>
                </div>
                <div className="flex items-center text-[#38b6ff] font-black uppercase tracking-widest text-[10px]">
                    <Clock className="w-3 h-3 mr-1" />
                    <span>{timeLeft}</span>
                </div>
            </div>

            {/* Progress Bar Container */}
            <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden relative">
                {/* Progress Fill */}
                <div
                    className="h-full bg-gradient-to-r from-[#7ed957] to-[#38b6ff] transition-all duration-1000 ease-out rounded-full shadow-[0_0_10px_rgba(56,182,255,0.3)]"
                    style={{ width: `${progress}%` }}
                >
                    {/* Shimmer effect */}
                    <div className="absolute inset-0 bg-white/20 w-full animate-pulse"></div>
                </div>
            </div>

            <div className="flex justify-between mt-1 text-xs text-gray-400">
                <span>{new Date(appointment.createdAt).toLocaleDateString()}</span>
                <span>{new Date(appointment.appointmentDate).toLocaleDateString()}</span>
            </div>
        </div>
    );
};

export default AppointmentProgressBar;
