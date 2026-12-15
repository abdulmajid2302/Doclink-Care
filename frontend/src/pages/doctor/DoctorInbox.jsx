import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import {
    Inbox,
    MessageSquare,
    HelpCircle,
    Calendar,
    ShieldCheck,
    RefreshCw,
    AlertTriangle,
    ChevronRight,
    CheckCircle2,
    Clock,
    Search,
} from 'lucide-react';
import api from '../../utils/api';
import { socket } from '../../utils/socket';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../utils/toastMessages';
import { useT } from '../../i18n/useT';

/**
 * Intelligent Inbox — one prioritized feed of everything waiting on the doctor:
 * unread chats, unanswered questions, pending appointment requests and
 * record-access requests. Items deep-link to the page that handles them.
 */

const KINDS = [
    { key: 'all', label: 'All', Icon: Inbox },
    { key: 'chat', label: 'Chats', Icon: MessageSquare },
    { key: 'question', label: 'Questions', Icon: HelpCircle },
    { key: 'appointment', label: 'Appointments', Icon: Calendar },
    { key: 'access', label: 'Record Access', Icon: ShieldCheck },
];

const KIND_META = {
    chat: { Icon: MessageSquare, chip: 'bg-[#38b6ff]/10 text-[#1a8fd4] border-[#38b6ff]/20' },
    question: { Icon: HelpCircle, chip: 'bg-amber-50 text-amber-600 border-amber-200' },
    appointment: { Icon: Calendar, chip: 'bg-[#7ed957]/15 text-[#4e9e2f] border-[#7ed957]/30' },
    access: { Icon: ShieldCheck, chip: 'bg-slate-100 text-slate-500 border-slate-200' },
};

const STATUS_META = {
    pending: 'bg-amber-50 text-amber-600 border-amber-200',
    approved: 'bg-[#7ed957]/15 text-[#4e9e2f] border-[#7ed957]/30',
    denied: 'bg-red-50 text-red-500 border-red-200',
    revoked: 'bg-slate-100 text-slate-400 border-slate-200',
};

const timeAgo = (date, t) => {
    if (!date) return '';
    const diff = Date.now() - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return t('Just now');
    if (mins < 60) return t('{n}m ago').replace('{n}', mins);
    const hours = Math.floor(mins / 60);
    if (hours < 24) return t('{n}h ago').replace('{n}', hours);
    const days = Math.floor(hours / 24);
    if (days < 7) return t('{n}d ago').replace('{n}', days);
    try {
        return new Date(date).toLocaleDateString('en-PK', { day: 'numeric', month: 'short' });
    } catch {
        return String(date).slice(0, 10);
    }
};

const DoctorInbox = () => {
    const { t, isRTL } = useT();
    const navigate = useNavigate();

    const [doctor, setDoctor] = useState(null);
    const [items, setItems] = useState([]);
    const [counts, setCounts] = useState({ chats: 0, questions: 0, appointments: 0, access: 0, total: 0 });
    const [accessRequests, setAccessRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [filter, setFilter] = useState('all');

    const fetchInbox = useCallback(async (quiet = false) => {
        try {
            if (quiet) setRefreshing(true);
            else setLoading(true);
            const [inboxRes, accessRes] = await Promise.all([
                api('/api/doctor/inbox'),
                api('/api/doctor/access-requests'),
            ]);
            if (inboxRes.success) {
                setItems(inboxRes.data?.items || []);
                setCounts(inboxRes.data?.counts || {});
            }
            if (accessRes.success) setAccessRequests(Array.isArray(accessRes.data) ? accessRes.data : []);
        } catch (err) {
            toast.error(getErrorMessage(err, 'Could not load your inbox.'));
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchInbox();
        api('/api/doctor/profile')
            .then((res) => setDoctor(res?.data || res?.profile || res?.doctor || null))
            .catch(() => {});
    }, [fetchInbox]);

    // Refresh when new activity arrives.
    useEffect(() => {
        let timer = null;
        const softRefresh = () => {
            clearTimeout(timer);
            timer = setTimeout(() => fetchInbox(true), 800);
        };
        socket.on('chat:message', softRefresh);
        socket.on('chat:threadUpdated', softRefresh);
        socket.on('queue:updated', softRefresh);
        socket.on('board:answer', softRefresh);
        return () => {
            clearTimeout(timer);
            socket.off('chat:message', softRefresh);
            socket.off('chat:threadUpdated', softRefresh);
            socket.off('queue:updated', softRefresh);
            socket.off('board:answer', softRefresh);
        };
    }, [fetchInbox]);

    const visibleItems = filter === 'all' ? items : items.filter((i) => i.kind === filter);
    const showAccessPanel = filter === 'all' || filter === 'access';
    const pendingAccess = accessRequests.filter((r) => r.status === 'pending');
    const otherAccess = accessRequests.filter((r) => r.status !== 'pending');

    const chipCount = (key) => (key === 'all' ? counts.total || 0 : counts[key] || 0);

    const renderAccessRow = (req) => (
        <div key={req._id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="w-10 h-10 rounded-full bg-[#7ed957]/15 text-[#4e9e2f] flex items-center justify-center font-black shrink-0 border border-[#7ed957]/30">
                    {(req.patient?.name || 'P').charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                    <p className="text-sm font-black text-slate-800 truncate">{req.patient?.name || 'Patient'}</p>
                    <p className="text-[10px] font-bold text-slate-400 truncate mt-0.5">
                        {(req.scopes || []).includes('all')
                            ? t('All records')
                            : (req.scopes || []).map((s) => t(s.charAt(0).toUpperCase() + s.slice(1))).join(', ')}
                        {' · '}
                        {timeAgo(req.decidedAt || req.createdAt, t)}
                    </p>
                </div>
            </div>
            <span
                className={`text-[8px] font-black uppercase tracking-widest px-2 py-1 rounded-full border w-fit shrink-0 ${STATUS_META[req.status] || STATUS_META.revoked}`}
            >
                {t(req.status)}
            </span>
        </div>
    );

    return (
        <DoctorDashboardLayout
            activePage="inbox"
            doctor={doctor || { name: '...' }}
            onNavigate={(page) => {
                if (page === 'inbox') navigate('/doctor/inbox');
            }}
        >
            <div className="space-y-5" dir={isRTL ? 'rtl' : 'ltr'}>
                {/* Header */}
                <div className="relative overflow-hidden rounded-[1.75rem] bg-[#38b6ff] text-white p-6 sm:p-8">
                    <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0 backdrop-blur-sm">
                                <Inbox className="w-6 h-6" />
                            </div>
                            <div>
                                <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight leading-none">
                                    {t('Intelligent Inbox')}
                                </h1>
                                <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/70 mt-1.5">
                                    {t('Everything waiting on you — prioritized')}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                            <div className="bg-white/15 border border-white/25 rounded-xl px-3.5 py-2 backdrop-blur-sm">
                                <p className="text-lg font-black leading-none">{counts.total || 0}</p>
                                <p className="text-[8px] font-black uppercase tracking-widest text-white/70 mt-1">{t('Waiting')}</p>
                            </div>
                            <div className="bg-white/15 border border-white/25 rounded-xl px-3.5 py-2 backdrop-blur-sm">
                                <p className="text-lg font-black leading-none">{pendingAccess.length}</p>
                                <p className="text-[8px] font-black uppercase tracking-widest text-white/70 mt-1">{t('Access pending')}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => fetchInbox(true)}
                                disabled={refreshing}
                                className="flex items-center gap-1.5 bg-[#7ed957] hover:bg-[#6bc84a] text-white px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-green-600/25 active:scale-95 transition-all disabled:opacity-60"
                            >
                                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} /> {t('Refresh')}
                            </button>
                        </div>
                    </div>
                    <div className="absolute -top-16 -right-16 w-56 h-56 bg-white/10 blur-2xl rounded-full" />
                    <div className="absolute -bottom-20 -left-10 w-56 h-56 bg-[#7ed957]/25 blur-2xl rounded-full" />
                </div>

                {/* Kind filter chips */}
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
                    {KINDS.map((k) => {
                        const active = filter === k.key;
                        const n = chipCount(k.key);
                        return (
                            <button
                                key={k.key}
                                type="button"
                                onClick={() => setFilter(k.key)}
                                className={`shrink-0 flex items-center gap-1.5 px-4 py-2.5 rounded-full text-[9px] font-black uppercase tracking-widest border transition-all ${
                                    active
                                        ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                                        : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400'
                                }`}
                            >
                                <k.Icon className="w-3.5 h-3.5" />
                                {t(k.label)}
                                <span
                                    className={`min-w-4 h-4 px-1 rounded-full text-[9px] flex items-center justify-center ${
                                        active ? 'bg-white/20 text-white' : n > 0 ? 'bg-[#38b6ff]/10 text-[#1a8fd4]' : 'bg-slate-100 text-slate-400'
                                    }`}
                                >
                                    {n}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Feed */}
                {loading ? (
                    <div className="space-y-3">
                        {[1, 2, 3, 4].map((i) => (
                            <div key={i} className="h-20 rounded-2xl bg-white border border-slate-100 animate-pulse" />
                        ))}
                    </div>
                ) : visibleItems.length === 0 ? (
                    <div className="rounded-2xl bg-white border border-dashed border-[#7ed957]/50 p-10 text-center">
                        <div className="w-14 h-14 rounded-2xl bg-[#7ed957]/15 text-[#4e9e2f] flex items-center justify-center mx-auto mb-4">
                            <CheckCircle2 className="w-7 h-7" />
                        </div>
                        <h3 className="text-sm font-black uppercase tracking-widest text-slate-700">{t('Inbox zero')}</h3>
                        <p className="text-xs font-bold text-slate-400 mt-2 max-w-sm mx-auto">
                            {t('No unread chats, unanswered questions or pending requests right now.')}
                        </p>
                    </div>
                ) : (
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
                        {visibleItems.map((item) => {
                            const meta = KIND_META[item.kind] || KIND_META.access;
                            const Icon = meta.Icon;
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => navigate(item.route)}
                                    className="w-full text-left p-4 sm:p-5 flex items-start gap-3.5 hover:bg-slate-50 transition-all group"
                                >
                                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 relative ${meta.chip}`}>
                                        <Icon className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
                                        {item.unread > 0 && (
                                            <span className="absolute -top-1.5 -right-1.5 min-w-4 h-4 px-1 rounded-full bg-[#38b6ff] text-white text-[9px] font-black flex items-center justify-center border-2 border-white">
                                                {item.unread}
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="text-[8px] font-black uppercase tracking-widest text-slate-400">
                                                {t(item.kind.charAt(0).toUpperCase() + item.kind.slice(1))}
                                            </span>
                                            {item.urgent && (
                                                <span className="inline-flex items-center gap-1 text-[8px] font-black uppercase tracking-widest text-red-500 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded">
                                                    <AlertTriangle className="w-2.5 h-2.5" /> {t('Urgent')}
                                                </span>
                                            )}
                                            <span className="text-[9px] font-bold text-slate-400 ml-auto shrink-0">
                                                {timeAgo(item.at, t)}
                                            </span>
                                        </div>
                                        <p className="text-sm font-black text-slate-800 mt-1 leading-snug">{item.title}</p>
                                        <p className="text-xs font-bold text-slate-500 mt-1 line-clamp-2">{item.detail}</p>
                                        {item.mask && (
                                            <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mt-1.5">
                                                {t('Patient')} · {item.mask.age}{t('y')} · {t(item.mask.gender || 'other')}
                                            </p>
                                        )}
                                    </div>
                                    <span className="flex items-center gap-1 shrink-0 text-[9px] font-black uppercase tracking-widest text-[#1a8fd4] bg-[#38b6ff]/10 border border-[#38b6ff]/20 px-3 py-2 rounded-xl group-hover:bg-[#38b6ff] group-hover:text-white group-hover:border-[#38b6ff] transition-all">
                                        {t(item.action || 'Open')} <ChevronRight className="w-3.5 h-3.5" />
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                )}

                {/* Record access status (doctor sent, patient decides) */}
                {showAccessPanel && accessRequests.length > 0 && (
                    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
                            <ShieldCheck className="w-4 h-4 text-[#4e9e2f]" />
                            <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-600">
                                {t('My record access requests')}
                            </h3>
                            <span className="ml-auto text-[9px] font-bold text-slate-400">
                                {t('Patients control who sees their records')}
                            </span>
                        </div>
                        <div className="divide-y divide-slate-50">
                            {pendingAccess.map(renderAccessRow)}
                            {otherAccess.slice(0, 5).map(renderAccessRow)}
                        </div>
                        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/60">
                            <button
                                type="button"
                                onClick={() => navigate('/doctor/patients')}
                                className="inline-flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-[#1a8fd4] hover:underline"
                            >
                                <Search className="w-3.5 h-3.5" /> {t('Open patient records')}
                            </button>
                        </div>
                    </section>
                )}
            </div>
        </DoctorDashboardLayout>
    );
};

export default DoctorInbox;
