import { useCallback, useEffect, useState } from 'react';
import {
    ClipboardCheck,
    RefreshCw,
    CheckCircle2,
    Play,
    RotateCcw,
    CalendarClock,
    AlertTriangle,
    Flag,
    Inbox,
} from 'lucide-react';
import { AssistantPageLoader } from '../../components/assistant/AssistantDashboardLayout';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../utils/toastMessages';
import { useT } from '../../i18n/useT';

/**
 * My Tasks — the tasks the doctor delegated to this assistant.
 * Assistants can start, finish and reopen their own tasks; they cannot
 * edit or delete them (that stays with the doctor).
 */

const STATUS_META = {
    open: { label: 'Open', chip: 'bg-slate-100 text-slate-500 border-slate-200', action: 'Start', ActionIcon: Play },
    in_progress: { label: 'In Progress', chip: 'bg-[#38b6ff]/10 text-[#1a8fd4] border-[#38b6ff]/20', action: 'Mark done', ActionIcon: CheckCircle2 },
    done: { label: 'Done', chip: 'bg-[#7ed957]/15 text-[#4e9e2f] border-[#7ed957]/30', action: 'Reopen', ActionIcon: RotateCcw },
};

const PRIORITY_META = {
    high: { label: 'High', chip: 'bg-red-50 text-red-500 border-red-200', bar: 'border-l-red-400' },
    normal: { label: 'Normal', chip: 'bg-[#38b6ff]/10 text-[#1a8fd4] border-[#38b6ff]/20', bar: 'border-l-[#38b6ff]' },
    low: { label: 'Low', chip: 'bg-slate-50 text-slate-400 border-slate-200', bar: 'border-l-slate-300' },
};

const NEXT_STATUS = { open: 'in_progress', in_progress: 'done', done: 'open' };

const formatDate = (d, lang = 'en') => {
    if (!d) return '';
    try {
        return new Date(d).toLocaleDateString(lang === 'en' ? 'en-PK' : lang, { day: 'numeric', month: 'short' });
    } catch {
        return String(d).slice(0, 10);
    }
};

const isOverdue = (d, status) => {
    if (!d || status === 'done') return false;
    const due = new Date(d);
    due.setHours(23, 59, 59, 999);
    return due.getTime() < Date.now();
};

const AssistantTasks = () => {
    const { t, lang } = useT();

    const [tasks, setTasks] = useState([]);
    const [counts, setCounts] = useState({ open: 0, in_progress: 0, done: 0, total: 0 });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [statusFilter, setStatusFilter] = useState('all');
    const [busyId, setBusyId] = useState(null);

    const fetchTasks = useCallback(async (quiet = false) => {
        try {
            if (quiet) setRefreshing(true);
            else setLoading(true);
            const res = await api('/api/clinic/assistant/tasks');
            if (res.success) {
                setTasks(res.data?.tasks || []);
                setCounts(res.data?.counts || {});
            }
        } catch (err) {
            toast.error(getErrorMessage(err, 'Could not load your tasks.'));
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchTasks();
    }, [fetchTasks]);

    const advance = async (task) => {
        const next = NEXT_STATUS[task.status] || 'open';
        setBusyId(task._id);
        try {
            const res = await api(`/api/clinic/assistant/tasks/${task._id}/status`, {
                method: 'PUT',
                body: JSON.stringify({ status: next }),
            });
            if (res.success) await fetchTasks(true);
        } catch (err) {
            toast.error(getErrorMessage(err, 'Could not update the task.'));
        } finally {
            setBusyId(null);
        }
    };

    if (loading) return <AssistantPageLoader label="Loading tasks" />;

    const visible = statusFilter === 'all' ? tasks : tasks.filter((x) => x.status === statusFilter);

    return (
        <div className="space-y-5">
            {/* Header */}
            <div className="relative overflow-hidden rounded-[1.75rem] bg-[#4e9e2f] text-white p-6 sm:p-7">
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0 backdrop-blur-sm">
                            <ClipboardCheck className="w-6 h-6" />
                        </div>
                        <div>
                            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight leading-none">{t('My Tasks')}</h1>
                            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/70 mt-1.5">
                                {t('Work the doctor delegated to you')}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 sm:gap-3">
                        <div className="bg-white/15 border border-white/25 rounded-xl px-3.5 py-2 backdrop-blur-sm">
                            <p className="text-lg font-black leading-none">{counts.open || 0}</p>
                            <p className="text-[8px] font-black uppercase tracking-widest text-white/70 mt-1">{t('Open')}</p>
                        </div>
                        <div className="bg-white/15 border border-white/25 rounded-xl px-3.5 py-2 backdrop-blur-sm">
                            <p className="text-lg font-black leading-none">{counts.in_progress || 0}</p>
                            <p className="text-[8px] font-black uppercase tracking-widest text-white/70 mt-1">{t('Doing')}</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => fetchTasks(true)}
                            disabled={refreshing}
                            className="flex items-center gap-1.5 bg-white/15 hover:bg-white/25 border border-white/25 text-white px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest active:scale-95 transition-all disabled:opacity-60"
                        >
                            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                        </button>
                    </div>
                </div>
                <div className="absolute -top-16 -right-16 w-56 h-56 bg-white/10 blur-2xl rounded-full" />
                <div className="absolute -bottom-20 -left-10 w-56 h-56 bg-[#38b6ff]/25 blur-2xl rounded-full" />
            </div>

            {/* Status filters */}
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
                {['all', 'open', 'in_progress', 'done'].map((key) => (
                    <button
                        key={key}
                        type="button"
                        onClick={() => setStatusFilter(key)}
                        className={`shrink-0 px-4 py-2.5 rounded-full text-[9px] font-black uppercase tracking-widest border transition-all ${
                            statusFilter === key
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400'
                        }`}
                    >
                        {t(key === 'all' ? 'All' : STATUS_META[key].label)}
                    </button>
                ))}
            </div>

            {/* List */}
            {visible.length === 0 ? (
                <div className="rounded-2xl bg-white border border-dashed border-slate-300 p-10 text-center">
                    <div className="w-14 h-14 rounded-2xl bg-[#7ed957]/15 text-[#4e9e2f] flex items-center justify-center mx-auto mb-4">
                        <Inbox className="w-7 h-7" />
                    </div>
                    <h3 className="text-sm font-black uppercase tracking-widest text-slate-700">{t('No tasks')}</h3>
                    <p className="text-xs font-bold text-slate-400 mt-2 max-w-sm mx-auto">
                        {t('When the doctor delegates work to you, it will appear here.')}
                    </p>
                </div>
            ) : (
                <div className="space-y-3">
                    {visible.map((task) => {
                        const pMeta = PRIORITY_META[task.priority] || PRIORITY_META.normal;
                        const sMeta = STATUS_META[task.status] || STATUS_META.open;
                        const ActionIcon = sMeta.ActionIcon;
                        const overdue = isOverdue(task.dueDate, task.status);
                        return (
                            <div
                                key={task._id}
                                className={`bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 border-l-4 ${pMeta.bar} p-4 sm:p-5 shadow-sm ${task.status === 'done' ? 'opacity-70' : ''}`}
                            >
                                <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-1 rounded-full border ${sMeta.chip}`}>
                                                {t(sMeta.label)}
                                            </span>
                                            <span className={`text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded border ${pMeta.chip}`}>
                                                <Flag className="w-2.5 h-2.5 inline -mt-0.5 mr-0.5" />
                                                {t(pMeta.label)}
                                            </span>
                                        </div>
                                        <p className={`text-sm font-black mt-1.5 leading-snug dark:text-white ${task.status === 'done' ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                                            {task.title}
                                        </p>
                                        {task.description && (
                                            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{task.description}</p>
                                        )}
                                        {task.dueDate && (
                                            <span className={`inline-flex items-center gap-1 mt-2 text-[10px] font-bold ${overdue ? 'text-red-500' : 'text-slate-400'}`}>
                                                {overdue ? <AlertTriangle className="w-3 h-3" /> : <CalendarClock className="w-3 h-3" />}
                                                {t('Due')} {formatDate(task.dueDate, lang)}
                                            </span>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        disabled={busyId === task._id}
                                        onClick={() => advance(task)}
                                        className="flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#38b6ff] hover:bg-[#2a9de6] disabled:opacity-50 text-white text-[9px] font-black uppercase tracking-widest shadow-md shadow-blue-500/25 active:scale-95 transition-all shrink-0"
                                    >
                                        <ActionIcon className="w-3.5 h-3.5" /> {t(sMeta.action)}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default AssistantTasks;
