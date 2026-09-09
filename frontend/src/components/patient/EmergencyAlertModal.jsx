import React, { useState } from 'react';
import {
  AlertTriangle,
  Phone,
  PhoneCall,
  ShieldAlert,
  Hospital,
  CheckCircle2,
  X,
  ExternalLink
} from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const EmergencyAlertModal = ({ isOpen, onClose, emergencyData, incidentId }) => {
  const [isAcknowledging, setIsAcknowledging] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);

  if (!isOpen || !emergencyData) return null;

  const {
    title = '⚠️ EMERGENCY DETECTED',
    subtitle = 'Immediate Medical Action Required',
    message = 'This sounds serious. Please do not wait for an online response.',
    instructions = [
      'Call 1122 (Ambulance) immediately',
      'Or visit nearest hospital ER',
      'Or call your family doctor'
    ],
    primaryAction = { label: 'Call 1122 (Ambulance)', tel: '1122' },
    secondaryAction = { label: 'Call 15 (Rescue / Police)', tel: '15' },
    category = 'life_threatening'
  } = emergencyData;

  const handleActionClick = async (actionType) => {
    try {
      setIsAcknowledging(true);
      await api('/api/patient/questions/emergency-ack', {
        method: 'POST',
        data: {
          incidentId,
          actionTaken: actionType
        }
      });
      setAcknowledged(true);
    } catch (err) {
      console.warn('Failed to log emergency action:', err);
    } finally {
      setIsAcknowledging(false);
    }
  };

  const handleConfirmAction = async (userNote) => {
    await handleActionClick(userNote);
    toast.success('Emergency response logged. Please prioritize your safety!');
    setTimeout(() => {
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-[100002] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-lg overflow-hidden bg-slate-900 border-2 border-red-500/60 rounded-3xl shadow-[0_0_60px_rgba(239,68,68,0.35)] text-white p-6 sm:p-8">
        {/* Glow background accent */}
        <div className="absolute -top-24 -left-24 w-56 h-56 bg-red-600/25 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-56 h-56 bg-amber-600/20 rounded-full blur-3xl pointer-events-none" />

        {/* Header with emergency siren icon */}
        <div className="relative z-10 text-center space-y-3">
          <div className="inline-flex p-3 sm:p-4 rounded-2xl bg-red-500/20 border border-red-500/40 text-red-400 shadow-lg shadow-red-500/20 animate-pulse">
            <AlertTriangle className="w-10 h-10 sm:w-12 sm:h-12" />
          </div>

          <div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-red-400 uppercase">
              {title}
            </h2>
            <p className="text-xs sm:text-sm font-bold text-amber-300 uppercase tracking-widest mt-1">
              {subtitle}
            </p>
          </div>
        </div>

        {/* Message box */}
        <div className="relative z-10 mt-5 p-4 rounded-2xl bg-red-950/40 border border-red-500/30 text-slate-200 text-xs sm:text-sm leading-relaxed text-center sm:text-left">
          <p className="font-semibold text-white mb-2">{message}</p>
          <ul className="space-y-1.5 text-xs text-slate-300 font-medium">
            {instructions.map((inst, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-red-400 font-bold">•</span>
                <span>{inst}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Critical Dial Buttons */}
        <div className="relative z-10 mt-6 space-y-2.5">
          {primaryAction?.tel && (
            <a
              href={`tel:${primaryAction.tel}`}
              onClick={() => handleActionClick(`called_${primaryAction.tel}`)}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-400 text-white font-black text-sm uppercase tracking-wider shadow-lg shadow-red-600/40 flex items-center justify-center gap-2.5 active:scale-[0.98] transition-all"
            >
              <PhoneCall className="w-5 h-5 animate-bounce" />
              <span>{primaryAction.label}</span>
            </a>
          )}

          {secondaryAction?.tel && (
            <a
              href={`tel:${secondaryAction.tel}`}
              onClick={() => handleActionClick(`called_${secondaryAction.tel}`)}
              className="w-full py-3 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
            >
              <Phone className="w-4 h-4 text-amber-400" />
              <span>{secondaryAction.label}</span>
            </a>
          )}

          {/* Acknowledgement Option */}
          <div className="pt-2">
            <button
              onClick={() => handleConfirmAction("I'm calling ambulance now")}
              disabled={isAcknowledging}
              className="w-full py-3 px-4 rounded-2xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>
                {isAcknowledging
                  ? 'Logging response...'
                  : "I'm calling emergency care now"}
              </span>
            </button>
          </div>
        </div>

        {/* Safety Disclaimer footer */}
        <div className="relative z-10 mt-4 text-center">
          <p className="text-[10px] text-slate-400 leading-tight">
            DocLink is not an emergency dispatch service. If you are experiencing a life-threatening crisis, call 1122 immediately.
          </p>
        </div>
      </div>
    </div>
  );
};

export default EmergencyAlertModal;
