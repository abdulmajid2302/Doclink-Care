import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import {
    ClipboardCheck,
    Plus,
    X,
    RefreshCw,
    Trash2,
    CheckCircle2,
    Play,
    RotateCcw,
    User,
    Users,
    CalendarClock,
    AlertTriangle,
    Flag,
} from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../utils/toastMessages';
import { useT } from '../../i18n/useT';

/**
 * Smart Task Delegation — the doctor creates follow-up work for themselves
 * or hands it to a clinic assistant, and tracks it to done.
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

const todayISO = () => new Date().toISOString().slice(0, 10);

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

const DoctorTasks = () => {
    const { t, lang, isRTL } = useT();
    const navigate = useNavigate();

    const [doctor, setDoctor] = useState(null);
    const [tasks, setTasks] = useState([]);
    const [counts, setCounts] = useState({ open: 0, in_progress: 0, done: 0, total: 0 });
    const [assistants, setAssistants] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [statusFilter, setStatusFilter] = useState('all');
    const [assigneeFilter, setAssigneeFilter] = useState('all');
    const [showForm, setShowForm] = useState(false);
    const [saving, setSaving] = useState(false);
    const [busyId, setBusyId] = useState(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);
    const [form, setForm] = useState({
        title: '',
        description: '',
        assignedTo: '',
        priority: 'normal',
        dueDate: todayISO(),
    });

    const fetchTasks = useCallback(async (quiet = false) => {
        try {
            if (quiet) setRefreshing(true);
            else setLoading(true);
            const res = await api('/api/doctor/tasks');
            if (res.success) {
                setTasks(res.data?.tasks || []);
                setCounts(res.data?.counts || {});
            }
        } catch (err) {
            toast.error(getErrorMessage(err, 'Could not load tasks.'));
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchTasks();
        api('/api/doctor/profile')
            .then((res) => setDoctor(res?.data || res?.profile || res?.doctor || null))
            .catch(() => {});
        api('/api/clinic/assistants')
            .then((res) => setAssistants(Array.isArray(res?.data) ? res.data : []))
            .catch(() => {});
    }, [fetchTasks]);

    const submitTask = async (e) => {
        e.preventDefault();
        if (!form.title.trim()) {
            toast.error('Give the task a title.');
            return;
        }
        setSaving(true);
        try {
            const res = await api('/api/doctor/tasks', {
                method: 'POST',
                body: JSON.stringify({
                    title: form.title.trim(),
                    description: form.description.trim(),
                    assignedTo: form.assignedTo || null,
                    priority: form.priority,
                    dueDate: form.dueDate || null,
                }),
            });
            if (res.success) {
                toast.success(res.message || 'Task created.');
                setForm({ title: '', description: '', assignedTo: '', priority: 'normal', dueDate: todayISO() });
                setShowForm(false);
                await fetchTasks(true);
            }
        } catch (err) {
            toast.error(getErrorMessage(err, 'Could not create the task.'));
        } finally {
            setSaving(false);
        }
    };

    const advance = async (task) => {
        const next = NEXT_STATUS[task.status] || 'open';
        setBusyId(task._id);
        try {
            const res = await api(`/api/doctor/tasks/${task._id}`, {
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

    const removeTask = async (task) => {
        if (confirmDeleteId !== task._id) {
            setConfirmDeleteId(task._id);
            return;
        }
        setBusyId(task._id);
        try {
            const res = await api(`/api/doctor/tasks/${task._id}`, { method: 'DELETE' });
            if (res.success) {
                toast.success(res.message || 'Task deleted.');
                setConfirmDeleteId(null);
                await fetchTasks(true);
            }
        } catch (err) {
            toast.error(getErrorMessage(err, 'Could not delete the task.'));
        } finally {
            setBusyId(null);
        }
    };

    const visible = tasks.filter((task) => {
        if (statusFilter !== 'all' && task.status !== statusFilter) return false;
        if (assigneeFilter === 'mine' && task.assignedTo) return false;
        if (assigneeFilter === 'delegated' && !task.assignedTo) return false;
        return true;
    });

    const delegatedCount = tasks.filter((x) => x.assignedTo && x.status !== 'done').length;

    const statusChip = (key) => {
        const meta = STATUS_META[key];
        return (
            <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-1 rounded-full border ${meta.chip}`}>
                {t(meta.label)}
            </span>
        );
    };

    return (
        <DoctorDashboardLayout
            activePage="tasks"
            doctor={doctor || { name: '...' }}
            onNavigate={(page) => {
                if (page === 'tasks') navigate('/doctor/tasks');
            }}
        >
            <div className="space-y-5" dir={isRTL ? 'rtl' : 'ltr'}>
                {/* Header */}
                <div className="relative overflow-hidden rounded-[1.75rem] bg-[#4e9e2f] text-white p-6 sm:p-8">
                    <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0 backdrop-blur-sm">
                                <ClipboardCheck className="w-6 h-6" />
                            </div>
                            <div>
                                <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight leading-none">
                                    {t('Tasks & Delegation')}
                                </h1>
                                <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/70 mt-1.5">
                                    {t('Hand off the follow-up work — track it to done')}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                            <div className="bg-white/15 border border-white/25 rounded-xl px-3.5 py-2 backdrop-blur-sm">
                                <p className="text-lg font-black leading-none">{counts.open || 0}</p>
                                <p className="text-[8px] font-black uppercase tracking-widest text-white/70 mt-1">{t('Open')}</p>
                            </div>
                            <div className="bg-white/15 border border-white/25 rounded-xl px-3.5 py-2 backdrop-blur-sm">
                                <p className="text-lg font-black leading-none">{delegatedCount}</p>
                                <p className="text-[8px] font-black uppercase tracking-widest text-white/70 mt-1">{t('Delegated')}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => fetchTasks(true)}
                                disabled={refreshing}
                                className="flex items-center gap-1.5 bg-white/15 hover:bg-white/25 border border-white/25 text-white px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest active:scale-95 transition-all disabled:opacity-60"
                            >
                                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                            </button>
                            <button
                                type="button"
                                onClick={() => setShowForm((v) => !v)}
                                className="flex items-center gap-1.5 bg-white text-[#4e9e2f] hover:bg-white/90 px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg active:scale-95 transition-all"
                            >
                                {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                                {showForm ? t('Close') : t('New task')}
                            </button>
                        </div>
                    </div>
                    <div className="absolute -top-16 -right-16 w-56 h-56 bg-white/10 blur-2xl rounded-full" />
                    <div className="absolute -bottom-20 -left-10 w-56 h-56 bg-[#38b6ff]/25 blur-2xl rounded-full" />
                </div>

                {/* Create form */}
                {showForm && (
                    <form
                        onSubmit={submitTask}
                        className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm animate-in fade-in slide-in-from-top-2 duration-300"
                    >
                        <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-4">{t('New task')}</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <label className="block sm:col-span-2">
                                <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">{t('Title')} *</span>
                                <input
                                    type="text"
                                    value={form.title}
                                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                                    placeholder={t('e.g. Call patient about lab results')}
                                    className="mt-1 w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold outline-none focus:border-[#7ed957] focus:bg-white transition-all"
                                    maxLength={200}
                                />
                            </label>
                            <label className="block sm:col-span-2">
                                <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">{t('Details (optional)')}</span>
                                <textarea
                                    value={form.description}
                                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                                    rows={2}
                                    placeholder={t('What exactly needs to be done?')}
                                    className="mt-1 w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold outline-none focus:border-[#7ed957] focus:bg-white transition-all resize-none"
                                    maxLength={1000}
                                />
                            </label>
                            <label className="block">
                                <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">{t('Assign to')}</span>
                                <select
                                    value={form.assignedTo}
                                    onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                                    className="mt-1 w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold outline-none focus:border-[#7ed957] transition-all"
                                >
                                    <option value="">{t('Me (doctor)')}</option>
                                    {assistants.map((a) => (
                                        <option key={a._id} value={a._id}>
                                            {a.name} {a.isActive === false ? `(${t('inactive')})` : ''}
                                        </option>
                                    ))}
                                </select>
                                {assistants.length === 0 && (
                                    <span className="text-[9px] font-bold text-slate-400 mt-1 block">
                                        {t('No clinic assistants yet — create one from Clinic Desk.')}
                                    </span>
                                )}
                            </label>
                            <label className="block">
                                <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">{t('Priority')}</span>
                                <select
                                    value={form.priority}
                                    onChange={(e) => setForm({ ...form, priority: e.target.value })}
                                    className="mt-1 w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold outline-none focus:border-[#7ed957] transition-all"
                                >
                                    <option value="high">{t('High')}</option>
                                    <option value="normal">{t('Normal')}</option>
                                    <option value="low">{t('Low')}</option>
                                </select>
                            </label>
                            <label className="block">
                                <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">{t('Due date')}</span>
                                <input
                                    type="date"
                                    value={form.dueDate}
                                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                                    className="mt-1 w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold outline-none focus:border-[#7ed957] transition-all"
                                />
                            </label>
                            <label className="block">
                                <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">{t('Status')}</span>
                                <div className="mt-1 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-400">
                                    {t('Open')}
                                </div>
                            </label>
                        </div>
                        <div className="flex justify-end gap-2 mt-4 pt-4 border-t border-slate-100">
                            <button
                                type="button"
                                onClick={() => setShowForm(false)}
                                className="px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-500 hover:bg-slate-100 transition-all"
                            >
                                {t('Cancel')}
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#7ed957] hover:bg-[#6bc84a] disabled:opacity-60 text-white text-[10px] font-black uppercase tracking-widest shadow-lg shadow-green-500/25 active:scale-95 transition-all"
                            >
                                {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                                {t('Create task')}
                            </button>
                        </div>
                    </form>
                )}

                {/* Filters */}
                <div className="flex flex-col sm:flex-row gap-3">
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
                    <div className="flex gap-2 overflow-x-auto no-scrollbar sm:ml-auto">
                        {[
                            { key: 'all', label: 'Everyone' },
                            { key: 'mine', label: 'Mine' },
                            { key: 'delegated', label: 'Delegated' },
                        ].map((f) => (
                            <button
                                key={f.key}
                                type="button"
                                onClick={() => setAssigneeFilter(f.key)}
                                className={`shrink-0 flex items-center gap-1.5 px-4 py-2.5 rounded-full text-[9px] font-black uppercase tracking-widest border transition-all ${
                                    assigneeFilter === f.key
                                        ? 'bg-[#38b6ff] text-white border-[#38b6ff] shadow-md shadow-blue-500/20'
                                        : 'bg-white text-slate-500 border-slate-200 hover:border-[#38b6ff]/40'
                                }`}
                            >
                                {f.key === 'mine' ? <User className="w-3.5 h-3.5" /> : f.key === 'delegated' ? <Users className="w-3.5 h-3.5" /> : null}
                                {t(f.label)}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Task list */}
                {loading ? (
                    <div className="space-y-3">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="h-24 rounded-2xl bg-white border border-slate-100 animate-pulse" />
                        ))}
                    </div>
                ) : visible.length === 0 ? (
                    <div className="rounded-2xl bg-white border border-dashed border-slate-300 p-10 text-center">
                        <div className="w-14 h-14 rounded-2xl bg-[#7ed957]/15 text-[#4e9e2f] flex items-center justify-center mx-auto mb-4">
                            <ClipboardCheck className="w-7 h-7" />
                        </div>
                        <h3 className="text-sm font-black uppercase tracking-widest text-slate-700">{t('No tasks here')}</h3>
                        <p className="text-xs font-bold text-slate-400 mt-2 max-w-sm mx-auto">
                            {t('Create a follow-up task and delegate it to your clinic assistant — it will show up on their board instantly.')}
                        </p>
                        <button
                            type="button"
                            onClick={() => setShowForm(true)}
                            className="mt-5 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#7ed957] text-white text-[10px] font-black uppercase tracking-widest shadow-lg shadow-green-500/25 active:scale-95 transition-all"
                        >
                            <Plus className="w-4 h-4" /> {t('New task')}
                        </button>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {visible.map((task) => {
                            const pMeta = PRIORITY_META[task.priority] || PRIORITY_META.normal;
                            const sMeta = STATUS_META[task.status] || STATUS_META.open;
                            const overdue = isOverdue(task.dueDate, task.status);
                            const ActionIcon = sMeta.ActionIcon;
                            return (
                                <div
                                    key={task._id}
                                    className={`bg-white rounded-2xl border border-slate-200 border-l-4 ${pMeta.bar} p-4 sm:p-5 shadow-sm ${task.status === 'done' ? 'opacity-70' : ''}`}
                                >
                                    <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                {statusChip(task.status)}
                                                <span className={`text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded border ${pMeta.chip}`}>
                                                    <Flag className="w-2.5 h-2.5 inline -mt-0.5 mr-0.5" />
                                                    {t(pMeta.label)}
                                                </span>
                                                {task.assignedTo ? (
                                                    <span className="text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded border bg-violet-50 text-violet-600 border-violet-200">
                                                        <Users className="w-2.5 h-2.5 inline -mt-0.5 mr-0.5" />
                                                        {t('To')}: {task.assignedToName || t('assistant')}
                                                    </span>
                                                ) : (
                                                    <span className="text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded border bg-slate-50 text-slate-400 border-slate-200">
                                                        <User className="w-2.5 h-2.5 inline -mt-0.5 mr-0.5" />
                                                        {t('Me')}
                                                    </span>
                                                )}
                                            </div>
                                            <p className={`text-sm font-black mt-1.5 leading-snug ${task.status === 'done' ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                                                {task.title}
                                            </p>
                                            {task.description && (
                                                <p className="text-xs font-bold text-slate-500 mt-1 line-clamp-2">{task.description}</p>
                                            )}
                                            <div className="flex items-center gap-3 mt-2 text-[10px] font-bold text-slate-400">
                                                {task.dueDate && (
                                                    <span className={`inline-flex items-center gap-1 ${overdue ? 'text-red-500' : ''}`}>
                                                        {overdue ? <AlertTriangle className="w-3 h-3" /> : <CalendarClock className="w-3 h-3" />}
                                                        {overdue ? t('Due') : t('Due')} {formatDate(task.dueDate, lang)}
                                                    </span>
                                                )}
                                                {task.completedAt && (
                                                    <span className="inline-flex items-center gap-1 text-[#4e9e2f]">
                                                        <CheckCircle2 className="w-3 h-3" /> {formatDate(task.completedAt, lang)}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            <button
                                                type="button"
                                                disabled={busyId === task._id}
                                                onClick={() => advance(task)}
                                                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#38b6ff] hover:bg-[#2a9de6] disabled:opacity-50 text-white text-[9px] font-black uppercase tracking-widest shadow-md shadow-blue-500/25 active:scale-95 transition-all"
                                            >
                                                <ActionIcon className="w-3.5 h-3.5" /> {t(sMeta.action)}
                                            </button>
                                            <button
                                                type="button"
                                                disabled={busyId === task._id}
                                                onClick={() => removeTask(task)}
                                                className={`p-2.5 rounded-xl transition-all disabled:opacity-50 ${
                                                    confirmDeleteId === task._id
                                                        ? 'bg-red-500 text-white shadow-md shadow-red-500/25'
                                                        : 'border border-slate-200 text-slate-400 hover:text-red-500 hover:border-red-200'
                                                }`}
                                                aria-label={t('Delete')}
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </DoctorDashboardLayout>
    );
};

export default DoctorTasks;
