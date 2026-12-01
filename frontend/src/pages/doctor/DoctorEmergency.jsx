import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import {
    LifeBuoy, Plus, X, AlertTriangle, Loader2, UserRound, MapPin, Clock,
    CheckCircle2, PhoneOff, Phone, FileText, Send, BadgeCheck, Activity, Gavel
} from 'lucide-react';
import api from '../../utils/api';
import { socket } from '../../utils/socket';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../utils/toastMessages';
import { useTranslation } from '../../contexts/TranslationContext';
import { useT } from '../../i18n/useT';

const URGENCY_STYLES = {
    critical: 'bg-red-500/10 text-red-500 border-red-500/30',
    high: 'bg-orange-500/10 text-orange-500 border-orange-500/30',
    medium: 'bg-amber-500/10 text-amber-600 border-amber-500/30',
    low: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
};

const STATUS_LABELS = { active: 'Open', assigned: 'Assigned', resolved: 'Resolved', cancelled: 'Cancelled' };

const EMPTY_CASE_FORM = {
    patientMask: { age: '', gender: 'male' },
    region: '',
    urgency: 'medium',
    complaint: '',
    symptoms: '',
    priorHistory: '',
    vitals: { bloodPressure: '', heartRate: '', temperature: '', spo2: '' }
};

const DoctorEmergency = () => {
    const { t } = useT();
    const navigate = useNavigate();
    const { language: lang } = useTranslation();
    const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
    const isRTL = activeLang === 'ur' || activeLang === 'sd';

    const [doctor, setDoctor] = useState(null);
    const [tab, setTab] = useState('browse');
    const [loading, setLoading] = useState(true);

    const [openCases, setOpenCases] = useState([]);
    const [myCases, setMyCases] = useState([]);
    const [myBids, setMyBids] = useState([]);
    const [assigned, setAssigned] = useState([]);
    const [resolutions, setResolutions] = useState([]);

    const [showPostModal, setShowPostModal] = useState(false);
    const [postForm, setPostForm] = useState(EMPTY_CASE_FORM);
    const [posting, setPosting] = useState(false);

    const [bidPanel, setBidPanel] = useState(null);
    const [bidForm, setBidForm] = useState({ fee: '', message: '' });
    const [bidding, setBidding] = useState(false);

    const [bidsPanelCase, setBidsPanelCase] = useState(null);

    const [callState, setCallState] = useState({ caseId: null, running: false, startedAt: null, notes: '' });
    const [outcomePanel, setOutcomePanel] = useState(null);
    const [outcomeForm, setOutcomeForm] = useState({ summary: '', suggestedFollowUp: '' });
    const [submitting, setSubmitting] = useState(false);

    const loadProfile = useCallback(async () => {
        try {
            const res = await api('/api/doctor/profile');
            setDoctor(res?.data || res?.profile || res?.doctor || null);
        } catch { /* handled by layout */ }
    }, []);

    const loadOpen = useCallback(async () => {
        try {
            const res = await api('/api/doctor/emergency/cases');
            setOpenCases(res?.data || []);
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    }, []);

    const loadMy = useCallback(async () => {
        try {
            const [mc, mb, as, rs] = await Promise.all([
                api('/api/doctor/emergency/my-cases'),
                api('/api/doctor/emergency/my-bids'),
                api('/api/doctor/emergency/my-assigned'),
                api('/api/doctor/emergency/my-resolutions')
            ]);
            setMyCases(mc?.data || []);
            setMyBids(mb?.data || []);
            setAssigned(as?.data || []);
            setResolutions(rs?.data || []);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadProfile();
        loadOpen();
        loadMy();
    }, [loadProfile, loadOpen, loadMy]);

    useEffect(() => {
        const onCaseOpened = () => {
            toast.success(t('A new emergency case was just posted.'), { icon: <LifeBuoy className="w-5 h-5 text-[#38b6ff]" /> });
            loadOpen();
        };
        const onBidAdded = () => toast(t('A specialist placed a bid on your case.'), { icon: <Gavel className="w-5 h-5 text-amber-500" /> });
        const onBidAccepted = () => toast.success(t('Your bid was accepted!'));
        const onCaseResolved = () => toast.success(t('Your case outcome was documented.'));
        const onCaseCancelled = () => toast.error(t('A case you were assigned to was cancelled.'));

        socket.on('emergency:caseOpened', onCaseOpened);
        socket.on('emergency:bidAdded', onBidAdded);
        socket.on('emergency:bidAccepted', onBidAccepted);
        socket.on('emergency:caseResolved', onCaseResolved);
        socket.on('emergency:caseCancelled', onCaseCancelled);
        return () => {
            socket.off('emergency:caseOpened', onCaseOpened);
            socket.off('emergency:bidAdded', onBidAdded);
            socket.off('emergency:bidAccepted', onBidAccepted);
            socket.off('emergency:caseResolved', onCaseResolved);
            socket.off('emergency:caseCancelled', onCaseCancelled);
        };
    }, [loadOpen, loadMy]);

    const refreshAll = () => { loadOpen(); loadMy(); };

    const setTabAndLoad = (t) => { setTab(t); };

    const submitCase = async () => {
        const form = postForm;
        if (!form.complaint.trim()) return toast.error(t('Complaint is required.'));
        if (!form.region.trim()) return toast.error(t('Region is required.'));
        if (form.patientMask.age === '' || form.patientMask.age == null) return toast.error(t('Patient age is required (masked).'));
        setPosting(true);
        try {
            await api('/api/doctor/emergency/cases', {
                method: 'POST',
                body: {
                    patientMask: { age: Number(form.patientMask.age), gender: form.patientMask.gender },
                    region: form.region.trim(),
                    urgency: form.urgency,
                    complaint: form.complaint.trim(),
                    symptoms: form.symptoms.trim(),
                    priorHistory: form.priorHistory.trim(),
                    vitals: Object.fromEntries(Object.entries(form.vitals).map(([k, v]) => [k, String(v || '').trim()]))
                }
            });
            toast.success(t('Case posted anonymously.'));
            setShowPostModal(false);
            setPostForm(EMPTY_CASE_FORM);
            refreshAll();
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setPosting(false);
        }
    };

    const openBidPanel = (caseId, existingBid) => {
        setBidPanel(caseId);
        setBidForm({ fee: existingBid?.fee ?? '', message: existingBid?.message || '' });
    };

    const closeBidPanel = () => { setBidPanel(null); setBidForm({ fee: '', message: '' }); };

    const submitBid = async (caseId) => {
        const fee = Number(bidForm.fee);
        if (!Number.isFinite(fee) || fee < 0) return toast.error(t('Enter a valid fee.'));
        setBidding(true);
        try {
            const res = await api(`/api/doctor/emergency/cases/${caseId}/bids`, { method: 'POST', body: { fee, message: bidForm.message.trim() } });
            toast.success(res?.message || 'Bid placed.');
            closeBidPanel();
            refreshAll();
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setBidding(false);
        }
    };

    const loadCaseBids = async (caseId) => {
        try {
            const res = await api(`/api/doctor/emergency/cases/${caseId}`);
            setBidsPanelCase(res?.data);
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const closeBidsPanel = () => setBidsPanelCase(null);

    const acceptBid = async (caseId, bidId) => {
        try {
            const res = await api(`/api/doctor/emergency/cases/${caseId}/bids/${bidId}/accept`, { method: 'POST' });
            toast.success(res?.message || 'Bid accepted.');
            closeBidsPanel();
            refreshAll();
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const cancelCase = async (caseId) => {
        try {
            await api(`/api/doctor/emergency/cases/${caseId}/cancel`, { method: 'PUT' });
            toast.success(t('Case cancelled.'));
            refreshAll();
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const startCall = async (caseId) => {
        try {
            const res = await api(`/api/doctor/emergency/cases/${caseId}/call/start`, { method: 'POST' });
            setCallState({ caseId, running: true, startedAt: new Date(), notes: '' });
            toast.success(t('Call started. Document when you finish.'));
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const endCall = async (caseId) => {
        try {
            const res = await api(`/api/doctor/emergency/cases/${caseId}/call/end`, { method: 'POST', body: { notes: callState.notes.trim() } });
            toast.success(t('Call logged.'));
            setCallState({ caseId: null, running: false, startedAt: null, notes: '' });
            refreshAll();
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const submitOutcome = async (caseId) => {
        if (!outcomeForm.summary.trim()) return toast.error(t('Outcome summary is required.'));
        setSubmitting(true);
        try {
            await api(`/api/doctor/emergency/cases/${caseId}/outcome`, { method: 'POST', body: outcomeForm });
            toast.success(t('Outcome documented — added to your professional record.'));
            setOutcomePanel(null);
            setOutcomeForm({ summary: '', suggestedFollowUp: '' });
            refreshAll();
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setSubmitting(false);
        }
    };

    const VitalsChips = ({ vitals }) => {
        const items = Object.entries(vitals || {}).filter(([, v]) => v);
        if (!items.length) return null;
        return (
            <div className="flex flex-wrap gap-1.5">
                {items.map(([k, v]) => (
                    <span key={k} className="px-2 py-0.5 rounded-lg bg-gray-100 dark:bg-slate-800 text-[10px] font-bold text-gray-500 dark:text-slate-300 uppercase tracking-wide">
                        {k.replace(/([A-Z])/g, ' $1').trim()}: <span className="text-gray-800 dark:text-white">{v}</span>
                    </span>
                ))}
            </div>
        );
    };

    const CaseCard = ({ c, context }) => (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-all p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-black uppercase tracking-wider ${URGENCY_STYLES[c.urgency] || URGENCY_STYLES.medium}`}>
                        {c.urgency}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-gray-100 dark:bg-slate-800 text-[10px] font-black uppercase tracking-wider text-gray-500 dark:text-slate-300">
                        {STATUS_LABELS[c.status] || c.status}
                    </span>
                    <span className="flex items-center gap-1 text-[10px] font-bold text-gray-400"><MapPin className="w-3 h-3" /> {c.region}</span>
                </div>
                <span className="flex items-center gap-1 text-[10px] font-bold text-gray-400">
                    <Clock className="w-3 h-3" /> {new Date(c.createdAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </span>
            </div>

            <div className="flex items-center gap-2 text-xs font-black text-gray-700 dark:text-slate-200">
                <span className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#38b6ff]/10 text-[#38b6ff]"><UserRound className="w-3.5 h-3.5" /> {c.patientMask.age != null ? `${c.patientMask.age} yr` : '?'}</span>
                <span className="capitalize text-gray-500">{c.patientMask.gender}</span>
            </div>

            <div>
                <p className="text-sm font-black text-gray-800 dark:text-white leading-snug">{c.complaint}</p>
                {c.symptoms && <p className="text-xs text-gray-500 dark:text-slate-400 mt-1 leading-relaxed">{c.symptoms}</p>}
            </div>

            <VitalsChips vitals={c.vitals} />

            {c.priorHistory && (
                <p className="text-[11px] text-gray-400 italic">History: {c.priorHistory}</p>
            )}

            <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-gray-50 dark:border-slate-800">
                <span className="flex items-center gap-1.5 text-[11px] font-bold text-gray-400">
                    <BadgeCheck className="w-3.5 h-3.5 text-emerald-500" />
                    Posted by {c.postedBy ? `Dr. ${c.postedBy.name}` : 'GP'} {c.postedBy?.city ? `(${c.postedBy.city})` : ''}
                </span>
            </div>

            {context === 'browse' && c.status === 'active' && (
                <div>
                    {bidPanel === c.caseId ? (
                        <div className="rounded-xl border border-amber-200 dark:border-amber-800/50 bg-amber-50/60 dark:bg-amber-950/20 p-3 space-y-2">
                            <input
                                type="number"
                                min="0"
                                value={bidForm.fee}
                                onChange={(e) => setBidForm((p) => ({ ...p, fee: e.target.value }))}
                                placeholder={t('Consultation fee (PKR) *')}
                                className="w-full rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/40"
                            />
                            <textarea
                                rows={2}
                                value={bidForm.message}
                                onChange={(e) => setBidForm((p) => ({ ...p, message: e.target.value }))}
                                placeholder={t('Short message to the GP (why you can help)')}
                                className="w-full resize-none rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/40"
                            />
                            <div className="flex gap-2">
                                <button type="button" onClick={() => submitBid(c.caseId)} disabled={bidding} className="flex-1 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 active:scale-[0.98]">
                                    {bidding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />} Submit Bid
                                </button>
                                <button type="button" onClick={closeBidPanel} className="px-3 py-2 rounded-lg border border-gray-200 dark:border-slate-700 text-gray-500 text-xs font-black">{t('Cancel')}</button>
                            </div>
                        </div>
                    ) : (
                        <button
                            type="button"
                            onClick={() => openBidPanel(c.caseId, null)}
                            className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-black uppercase tracking-widest flex items-center justify-center gap-1.5 active:scale-[0.98]"
                        >
                            <Gavel className="w-4 h-4" /> {t('Place Bid')}
                        </button>
                    )}
                </div>
            )}

            {context === 'my' && (
                <div className="flex items-center gap-2 flex-wrap">
                    <button type="button" onClick={() => loadCaseBids(c.caseId)} className="flex-1 py-2.5 rounded-xl bg-[#38b6ff] hover:bg-blue-500 text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5">
                        <Gavel className="w-4 h-4" /> Bids ({c.bidsCount || 0})
                    </button>
                    {c.status === 'active' && (
                        <button type="button" onClick={() => cancelCase(c.caseId)} className="py-2.5 px-4 rounded-xl border border-red-200 dark:border-red-900/50 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-black uppercase tracking-wider">
                            {t('Cancel')}
                        </button>
                    )}
                </div>
            )}

            {context === 'assigned' && (
                <div className="space-y-2">
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => (callState.running && callState.caseId === c.caseId ? endCall(c.caseId) : startCall(c.caseId))}
                            className={`flex-1 py-2.5 rounded-xl text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 ${callState.running && callState.caseId === c.caseId
                                ? 'bg-red-500 hover:bg-red-600'
                                : 'bg-emerald-500 hover:bg-emerald-600'}`}
                        >
                            {callState.running && callState.caseId === c.caseId
                                ? <><PhoneOff className="w-4 h-4" /> {t('End Call')}</>
                                : <><Phone className="w-4 h-4" /> {t('Start Call')}</>}
                        </button>
                    </div>
                    {callState.running && callState.caseId === c.caseId && (
                        <textarea
                            value={callState.notes}
                            onChange={(e) => setCallState((p) => ({ ...p, notes: e.target.value }))}
                            rows={2}
                            placeholder={t('Call notes (advice given, referrals...)')}
                            className="w-full resize-none rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/40"
                        />
                    )}
                    {c.callLog?.durationSec > 0 && !(callState.running && callState.caseId === c.caseId) && (
                        <p className="text-[11px] font-bold text-gray-400 flex items-center gap-1">
                            <Activity className="w-3 h-3" /> Last call: {Math.round(c.callLog.durationSec / 60)} min
                            {c.callLog.notes ? ` — ${c.callLog.notes}` : ''}
                        </p>
                    )}
                    <button
                        type="button"
                        onClick={() => { setOutcomePanel(c.caseId); setOutcomeForm({ summary: '', suggestedFollowUp: '' }); }}
                        className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black uppercase tracking-widest flex items-center justify-center gap-1.5 active:scale-[0.98]"
                    >
                        <FileText className="w-4 h-4" /> {t('Document Outcome')}
                    </button>
                </div>
            )}
        </div>
    );

    return (
        <DoctorDashboardLayout
            activePage="emergency"
            doctor={doctor || { name: '...' }}
            onNavigate={(page) => {
                if (page === 'dashboard') navigate('/doctor/home');
                else if (page === 'appointments') navigate('/doctor/appointments');
                else if (page === 'patients') navigate('/doctor/patients');
                else if (page === 'clinics') navigate('/doctor/clinics');
                else if (page === 'clinicDesk') navigate('/doctor/clinic-desk');
                else if (page === 'reviews') navigate('/doctor/reviews');
                else if (page === 'chats') navigate('/doctor/chats');
                else if (page === 'emergency') navigate('/doctor/emergency');
                else if (page === 'questions') navigate('/doctor/questions');
                else if (page === 'profile') navigate('/doctor/profile');
                else if (page === 'settings') navigate('/doctor/settings');
            }}
        >
            <div className="mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="text-left">
                    <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
                        <span className="inline-flex w-11 h-11 rounded-2xl bg-[#38b6ff]/15 items-center justify-center"><LifeBuoy className="w-6 h-6 text-[#38b6ff]" /></span>
                        {t('Emergency Response Network')}
                    </h1>
                    <p className="text-sm font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest mt-2">
                        {t('Doctor-to-doctor consultations · patients fully anonymized')}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => setShowPostModal(true)}
                    className="px-5 py-3 rounded-2xl bg-[#38b6ff] hover:bg-blue-500 text-white text-sm font-black uppercase tracking-widest shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 active:scale-[0.98]"
                >
                    <Plus className="w-5 h-5" /> {t('Post Emergency Case')}
                </button>
            </div>

            <div className="flex bg-gray-100 dark:bg-slate-800/50 p-1 rounded-2xl overflow-x-auto no-scrollbar shadow-inner mb-6">
                {[
                    ['browse', 'Browse Cases'],
                    ['my', 'My Cases'],
                    ['mybids', 'My Bids'],
                    ['assigned', 'Assigned to Me'],
                    ['resolved', 'Resolutions']
                ].map(([key, label]) => (
                    <button
                        key={key}
                        type="button"
                        onClick={() => setTabAndLoad(key)}
                        className={`px-4 md:px-5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all whitespace-nowrap ${tab === key
                            ? 'bg-white dark:bg-slate-700 text-[#38b6ff] dark:text-[#5cc4ff] shadow-sm ring-1 ring-black/5 dark:ring-white/10'
                            : 'text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-white/50 dark:hover:bg-slate-800'}`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {loading ? (
                <div className="flex justify-center py-24"><Loader2 className="w-8 h-8 animate-spin text-[#38b6ff]" /></div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-5">
                    {tab === 'browse' && (openCases.length === 0 ? (
                        <EmptyState icon={<LifeBuoy className="w-10 h-10 text-slate-300" />} text="No open cases right now." sub="New urgent cases from GPs will appear here in real time." />
                    ) : openCases.map((c) => <CaseCard key={c.caseId} c={c} context="browse" />))}

                    {tab === 'my' && (myCases.length === 0 ? (
                        <EmptyState icon={<FileText className="w-10 h-10 text-slate-300" />} text="You haven't posted any cases." sub="Rural GPs can post anonymized urgent cases for specialist bids." />
                    ) : myCases.map((c) => <CaseCard key={c.caseId} c={c} context="my" />))}

                    {tab === 'mybids' && (myBids.length === 0 ? (
                        <EmptyState icon={<Gavel className="w-10 h-10 text-slate-300" />} text="No bids placed yet." sub="Browse open cases and place a bid to help a GP." />
                    ) : myBids.map(({ bid, case: c }) => (
                        <div key={bid.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm p-4 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                                <span className="px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 text-[10px] font-black uppercase tracking-wider">Fee: Rs {bid.fee}</span>
                                <span className={`px-2 py-0.5 rounded-full border text-[10px] font-black uppercase tracking-wider ${bid.status === 'selected' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30' : bid.status === 'declined' ? 'bg-red-500/10 text-red-500 border-red-500/30' : 'bg-gray-100 text-gray-500'}`}>
                                    {bid.status}
                                </span>
                            </div>
                            {c ? (
                                <>
                                    <p className="text-sm font-black text-gray-800 dark:text-white leading-snug">{c.complaint}</p>
                                    <p className="text-[11px] font-bold text-gray-400 flex items-center gap-1"><MapPin className="w-3 h-3" /> {c.region} · {c.patientMask.age != null ? `${c.patientMask.age} yr` : '?'} {c.patientMask.gender}</p>
                                </>
                            ) : (
                                <p className="text-xs text-gray-400">{t('Case no longer available.')}</p>
                            )}
                            {bid.message && <p className="text-xs text-gray-500">{bid.message}</p>}
                        </div>
                    )))}

                    {tab === 'assigned' && (assigned.length === 0 ? (
                        <EmptyState icon={<Activity className="w-10 h-10 text-slate-300" />} text="No active assignments." sub="When a GP accepts your bid, the case shows up here for the masked call + outcome." />
                    ) : assigned.map((c) => <CaseCard key={c.caseId} c={c} context="assigned" />))}

                    {tab === 'resolved' && (resolutions.length === 0 ? (
                        <EmptyState icon={<CheckCircle2 className="w-10 h-10 text-slate-300" />} text="No resolutions yet." sub="Documented outcomes build your professional record." />
                    ) : resolutions.map((c) => (
                        <div key={c.caseId} className="bg-white dark:bg-slate-900 rounded-2xl border border-emerald-200/60 dark:border-emerald-800/40 shadow-sm p-4 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                                <span className="flex items-center gap-1 text-[10px] font-black text-emerald-600 uppercase tracking-wider"><CheckCircle2 className="w-3.5 h-3.5" /> {t('Resolved')}</span>
                                <span className="text-[10px] font-bold text-gray-400">{new Date(c.outcome?.documentedAt || c.updatedAt).toLocaleDateString()}</span>
                            </div>
                            <p className="text-sm font-black text-gray-800 dark:text-white leading-snug">{c.complaint}</p>
                            <p className="text-[11px] font-bold text-gray-400 flex items-center gap-1"><MapPin className="w-3 h-3" /> {c.region} · {c.patientMask.age != null ? `${c.patientMask.age} yr` : '?'} {c.patientMask.gender}</p>
                            {c.outcome?.summary && <p className="text-xs text-gray-600 dark:text-slate-300 leading-relaxed line-clamp-4">{c.outcome.summary}</p>}
                            {c.outcome?.suggestedFollowUp && <p className="text-[11px] text-gray-400 italic">Follow-up: {c.outcome.suggestedFollowUp}</p>}
                        </div>
                    )))}
                </div>
            )}

            {/* Post Case Modal */}
            {showPostModal && (
                <div className="fixed inset-0 z-[200] flex items-start justify-center p-4 overflow-y-auto">
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowPostModal(false)} />
                    <div className="relative bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-2xl my-8 overflow-hidden">
                        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-slate-800">
                            <h3 className="text-lg font-black text-gray-900 dark:text-white flex items-center gap-2">
                                <LifeBuoy className="w-5 h-5 text-[#38b6ff]" /> {t('Post Emergency Case')}
                            </h3>
                            <button type="button" onClick={() => setShowPostModal(false)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800"><X className="w-5 h-5" /></button>
                        </div>
                        <div className="px-6 py-4 space-y-4">
                            <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 p-3 flex items-start gap-2 text-xs text-amber-700 dark:text-amber-400">
                                <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                                <p>{t('Patient identity is never stored. Only age and gender are shared. Do not include any name, phone, or address.')}</p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                <div>
                                    <label className="text-[10px] font-black text-gray-500 uppercase tracking-wider">{t('Patient Age (masked) *')}</label>
                                    <input type="number" min="0" max="120" value={postForm.patientMask.age} onChange={(e) => setPostForm((p) => ({ ...p, patientMask: { ...p.patientMask, age: e.target.value } }))} className="mt-1 w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#38b6ff]/40" />
                                </div>
                                <div>
                                    <label className="text-[10px] font-black text-gray-500 uppercase tracking-wider">{t('Gender (masked)')}</label>
                                    <select value={postForm.patientMask.gender} onChange={(e) => setPostForm((p) => ({ ...p, patientMask: { ...p.patientMask, gender: e.target.value } }))} className="mt-1 w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#38b6ff]/40">
                                        <option value="male">{t('Male')}</option>
                                        <option value="female">{t('Female')}</option>
                                        <option value="other">{t('Other')}</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-[10px] font-black text-gray-500 uppercase tracking-wider">{t('Region *')}</label>
                                    <input value={postForm.region} onChange={(e) => setPostForm((p) => ({ ...p, region: e.target.value }))} placeholder={t('e.g. Jhelum, Punjab')} className="mt-1 w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#38b6ff]/40" />
                                </div>
                            </div>

                            <div>
                                <label className="text-[10px] font-black text-gray-500 uppercase tracking-wider">{t('Urgency')}</label>
                                <div className="mt-1 grid grid-cols-4 gap-2">
                                    {['low', 'medium', 'high', 'critical'].map((u) => (
                                        <button key={u} type="button" onClick={() => setPostForm((p) => ({ ...p, urgency: u }))} className={`py-2 rounded-xl border text-[11px] font-black uppercase tracking-wider transition-all ${postForm.urgency === u ? URGENCY_STYLES[u] + ' border' : 'border-gray-200 dark:border-slate-700 text-gray-400'}`}>
                                            {u}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label className="text-[10px] font-black text-gray-500 uppercase tracking-wider">{t('Complaint *')}</label>
                                <textarea rows={2} value={postForm.complaint} onChange={(e) => setPostForm((p) => ({ ...p, complaint: e.target.value }))} className="mt-1 w-full resize-none rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#38b6ff]/40" placeholder={t('Main reason for the urgent consultation')} />
                            </div>

                            <div>
                                <label className="text-[10px] font-black text-gray-500 uppercase tracking-wider">{t('Symptoms & Findings')}</label>
                                <textarea rows={3} value={postForm.symptoms} onChange={(e) => setPostForm((p) => ({ ...p, symptoms: e.target.value }))} className="mt-1 w-full resize-none rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#38b6ff]/40" />
                            </div>

                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                {[
                                    ['bloodPressure', 'BP', 'e.g. 140/90'],
                                    ['heartRate', 'HR', 'e.g. 110 bpm'],
                                    ['temperature', 'Temp', 'e.g. 102 F'],
                                    ['spo2', 'SpO2', 'e.g. 94%']
                                ].map(([key, label, ph]) => (
                                    <div key={key}>
                                        <label className="text-[10px] font-black text-gray-500 uppercase tracking-wider">{label}</label>
                                        <input value={postForm.vitals[key]} onChange={(e) => setPostForm((p) => ({ ...p, vitals: { ...p.vitals, [key]: e.target.value } }))} placeholder={ph} className="mt-1 w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#38b6ff]/40" />
                                    </div>
                                ))}
                            </div>

                            <div>
                                <label className="text-[10px] font-black text-gray-500 uppercase tracking-wider">{t('Relevant History')}</label>
                                <textarea rows={2} value={postForm.priorHistory} onChange={(e) => setPostForm((p) => ({ ...p, priorHistory: e.target.value }))} className="mt-1 w-full resize-none rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#38b6ff]/40" placeholder={t('No names — only conditions, meds, allergies')} />
                            </div>
                        </div>
                        <div className="px-6 py-4 border-t border-gray-100 dark:border-slate-800 flex gap-3">
                            <button type="button" onClick={() => setShowPostModal(false)} className="px-5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 text-gray-500 text-sm font-black">{t('Cancel')}</button>
                            <button type="button" onClick={submitCase} disabled={posting} className="flex-1 py-2.5 rounded-xl bg-[#38b6ff] hover:bg-blue-500 text-white text-sm font-black uppercase tracking-widest flex items-center justify-center gap-2 active:scale-[0.98]">
                                {posting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Post Case
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Bids Modal */}
            {bidsPanelCase && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={closeBidsPanel} />
                    <div className="relative bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-lg max-h-[85vh] overflow-y-auto">
                        <div className="sticky top-0 bg-white dark:bg-slate-900 px-6 py-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
                            <h3 className="text-lg font-black text-gray-900 dark:text-white flex items-center gap-2"><Gavel className="w-5 h-5 text-amber-500" /> {t('Bids on your case')}</h3>
                            <button type="button" onClick={closeBidsPanel} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800"><X className="w-5 h-5" /></button>
                        </div>
                        <div className="px-6 py-4 space-y-3">
                            <p className="text-sm font-black text-gray-800 dark:text-white">{bidsPanelCase.complaint}</p>
                            <p className="text-[11px] font-bold text-gray-400">{bidsPanelCase.region} · {bidsPanelCase.patientMask.age != null ? `${bidsPanelCase.patientMask.age} yr` : '?'} {bidsPanelCase.patientMask.gender} · {STATUS_LABELS[bidsPanelCase.status]}</p>
                            {Array.isArray(bidsPanelCase.bids) && bidsPanelCase.bids.length === 0 ? (
                                <p className="text-center py-8 text-sm text-gray-400">{t('No bids yet. Specialists will be notified of your case.')}</p>
                            ) : Array.isArray(bidsPanelCase.bids) && bidsPanelCase.bids.map((b) => (
                                <div key={b.id} className="rounded-2xl border border-gray-200 dark:border-slate-700 p-3 space-y-1">
                                    <div className="flex items-center justify-between gap-2">
                                        <p className="text-sm font-black text-gray-800 dark:text-white">Dr. {b.doctor?.name}</p>
                                        <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 text-[11px] font-black">Rs {b.fee}</span>
                                    </div>
                                    <p className="text-[11px] font-bold text-gray-400">{b.doctor?.specialization} · {b.doctor?.city}</p>
                                    {b.message && <p className="text-xs text-gray-500">{b.message}</p>}
                                    {b.status === 'pending' && bidsPanelCase.status === 'active' && (
                                        <button type="button" onClick={() => acceptBid(bidsPanelCase.caseId, b.id)} className="mt-2 w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5">
                                            <CheckCircle2 className="w-3.5 h-3.5" /> {t('Accept This Bid')}
                                        </button>
                                    )}
                                    {b.status === 'selected' && <p className="text-[11px] font-black text-emerald-600 uppercase">{t('Accepted')}</p>}
                                    {b.status === 'declined' && <p className="text-[11px] font-black text-red-400 uppercase">{t('Declined')}</p>}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Outcome Modal */}
            {outcomePanel && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setOutcomePanel(null)} />
                    <div className="relative bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-lg">
                        <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
                            <h3 className="text-lg font-black text-gray-900 dark:text-white flex items-center gap-2"><FileText className="w-5 h-5 text-emerald-500" /> {t('Document Outcome')}</h3>
                            <button type="button" onClick={() => setOutcomePanel(null)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800"><X className="w-5 h-5" /></button>
                        </div>
                        <div className="px-6 py-4 space-y-4">
                            <p className="text-xs text-gray-500">{t('This outcome becomes part of your professional record and is shared with the posting GP.')}</p>
                            <div>
                                <label className="text-[10px] font-black text-gray-500 uppercase tracking-wider">{t('Outcome Summary *')}</label>
                                <textarea rows={4} value={outcomeForm.summary} onChange={(e) => setOutcomeForm((p) => ({ ...p, summary: e.target.value }))} className="mt-1 w-full resize-none rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/40" placeholder={t('Diagnosis reached, guidance given, treatment recommended...')} />
                            </div>
                            <div>
                                <label className="text-[10px] font-black text-gray-500 uppercase tracking-wider">{t('Suggested Follow-up')}</label>
                                <textarea rows={2} value={outcomeForm.suggestedFollowUp} onChange={(e) => setOutcomeForm((p) => ({ ...p, suggestedFollowUp: e.target.value }))} className="mt-1 w-full resize-none rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/40" />
                            </div>
                        </div>
                        <div className="px-6 py-4 border-t border-gray-100 dark:border-slate-800 flex gap-3">
                            <button type="button" onClick={() => setOutcomePanel(null)} className="px-5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 text-gray-500 text-sm font-black">{t('Cancel')}</button>
                            <button type="button" onClick={() => submitOutcome(outcomePanel)} disabled={submitting} className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-black uppercase tracking-widest flex items-center justify-center gap-2 active:scale-[0.98]">
                                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} Save Outcome
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </DoctorDashboardLayout>
    );
};

const EmptyState = ({ icon, text, sub }) => (
    <div className="col-span-full flex flex-col items-center justify-center py-20 px-4 bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm text-center">
        {icon}
        <p className="mt-4 font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest text-sm">{text}</p>
        <p className="mt-1 text-slate-400 text-xs font-medium max-w-sm">{sub}</p>
    </div>
);

export default DoctorEmergency;