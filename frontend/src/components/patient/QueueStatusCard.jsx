import { useCallback, useEffect, useState } from 'react';
import { BellRing, Hourglass, Stethoscope, Ticket } from 'lucide-react';
import api from '../../utils/api';
import { socket } from '../../utils/socket';
import { useT } from '../../i18n/useT';

/**
 * The patient's live place in the clinic queue for one appointment:
 * token, people ahead and estimated wait, updated in real time.
 * Renders nothing until the clinic has checked the patient in.
 */
const QueueStatusCard = ({ appointmentId }) => {
    const { t } = useT();
    const [view, setView] = useState(null);

    const load = useCallback(async () => {
        try {
            const res = await api(`/api/patient/queue/${appointmentId}`);
            setView(res.data || null);
        } catch {
            // Not in a queue (or offline): show nothing rather than stale data.
            setView(null);
        }
    }, [appointmentId]);

    useEffect(() => {
        load();
        const onUpdate = () => load();
        const onCalled = (payload) => {
            if (payload?.appointmentId === appointmentId) load();
        };
        socket.on('queue:updated', onUpdate);
        socket.on('queue:called', onCalled);
        const poll = setInterval(load, 45000);
        return () => {
            socket.off('queue:updated', onUpdate);
            socket.off('queue:called', onCalled);
            clearInterval(poll);
        };
    }, [appointmentId, load]);

    if (!view || !['waiting', 'called', 'in_consultation'].includes(view.status)) return null;

    if (view.status === 'called' || view.status === 'in_consultation') {
        return (
            <div className="p-3 rounded-xl bg-emerald-500 text-white flex items-center gap-3 shadow-lg shadow-emerald-500/20">
                {view.status === 'called'
                    ? <BellRing className="w-5 h-5 shrink-0 animate-pulse" />
                    : <Stethoscope className="w-5 h-5 shrink-0" />}
                <div className="min-w-0">
                    <p className="text-[9px] font-black uppercase tracking-widest opacity-80">Token {view.token}</p>
                    <p className="text-sm font-black leading-tight">
                        {view.status === 'called' ? "It's your turn — please go in now" : 'You are with the doctor'}
                    </p>
                </div>
            </div>
        );
    }

    const wait = view.estimatedWaitMinutes;
    const waitText = wait == null ? '—' : wait <= 0 ? 'Any moment' : `~${wait} min`;

    return (
        <div className="p-3 rounded-xl bg-[#0f172a] text-white">
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-white/10 flex flex-col items-center justify-center shrink-0">
                        <Ticket className="w-3 h-3 text-[#7ed957]" />
                        <span className="text-base font-black tabular-nums leading-none">{view.token}</span>
                    </div>
                    <div>
                        <p className="text-[9px] font-black uppercase tracking-widest text-[#7ed957]">{t('Live queue')}</p>
                        <p className="text-xs font-bold text-slate-300">
                            {view.peopleAhead > 0 ? `${view.peopleAhead} ahead of you` : 'You are next'}
                            {view.nowServingToken ? ` · now serving ${view.nowServingToken}` : ''}
                        </p>
                    </div>
                </div>
                <div className="text-right shrink-0">
                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1 justify-end">
                        <Hourglass className="w-3 h-3" /> {t('Wait')}
                    </p>
                    <p className="text-sm font-black">{waitText}</p>
                </div>
            </div>
        </div>
    );
};

export default QueueStatusCard;
