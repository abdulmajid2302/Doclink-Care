import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HeartPulse,
  Plus,
  Search,
  FlaskConical,
  Pill,
  ScanLine,
  Stethoscope,
  Forward,
  Syringe,
  FileText,
  X,
  Trash2,
  Upload,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  RefreshCw,
  ChevronRight,
  ExternalLink,
  Inbox,
  Pencil,
  Download,
} from 'lucide-react';
import api, { API_URL } from '../../../utils/api';
import { getProfileImageUrl } from '../../../utils/imageUrl';
import { downloadHealthSummaryPDF } from '../../../utils/healthSummaryPDF';
import HealthGuardian from '../HealthGuardian';
import { formatDoctorName } from '../../../utils/doctorName';
import { useT } from '../../../i18n/useT';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../../utils/toastMessages';

/**
 * Medical Data Passport — the patient's Personal Medical Data Passport:
 * upload & structure records, control who can access them, audit every access.
 */

const TYPES = [
  { key: 'lab', label: 'Lab Report', Icon: FlaskConical, tone: 'blue' },
  { key: 'prescription', label: 'Prescription', Icon: Pill, tone: 'green' },
  { key: 'radiology', label: 'Radiology', Icon: ScanLine, tone: 'blue' },
  { key: 'consultation', label: 'Consultation', Icon: Stethoscope, tone: 'green' },
  { key: 'referral', label: 'Referral', Icon: Forward, tone: 'blue' },
  { key: 'vaccination', label: 'Vaccination', Icon: Syringe, tone: 'green' },
  { key: 'document', label: 'Document', Icon: FileText, tone: 'slate' },
];

const TYPE_MAP = Object.fromEntries(TYPES.map((t) => [t.key, t]));

const TONES = {
  blue: { chip: 'bg-[#38b6ff]/10 text-[#1a8fd4] border-[#38b6ff]/20', icon: 'bg-[#38b6ff]/10 text-[#1a8fd4]' },
  green: { chip: 'bg-[#7ed957]/15 text-[#4e9e2f] border-[#7ed957]/30', icon: 'bg-[#7ed957]/15 text-[#4e9e2f]' },
  slate: { chip: 'bg-slate-100 text-slate-500 border-slate-200', icon: 'bg-slate-100 text-slate-500' },
};

const SCOPES = [
  { key: 'lab', label: 'Lab Reports' },
  { key: 'prescription', label: 'Prescriptions' },
  { key: 'radiology', label: 'Radiology' },
  { key: 'consultation', label: 'Consultations' },
  { key: 'referral', label: 'Referrals' },
  { key: 'vaccination', label: 'Vaccinations' },
  { key: 'document', label: 'Documents' },
  { key: 'all', label: 'Everything' },
];

const resolveFileUrl = (url) => {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  const base = API_URL.replace(/\/$/, '');
  return `${base}${url.startsWith('/') ? '' : '/'}${url}`;
};

const formatDate = (d, lang = 'en') => {
  if (!d) return '';
  try {
    return new Date(d).toLocaleDateString(lang === 'en' ? 'en-PK' : lang, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return String(d).slice(0, 10);
  }
};

const todayISO = () => new Date().toISOString().slice(0, 10);

const MedicalPassportTab = ({ patient, onEditBasics }) => {
  const { t, lang, isRTL } = useT();
  const navigate = useNavigate();

  const [tab, setTab] = useState('health'); // health | records | sharing | audit
  const userChoseTab = useRef(false);

  // Records
  const [records, setRecords] = useState([]);
  const [stats, setStats] = useState({ total: 0, byType: {} });
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    title: '',
    type: 'lab',
    recordDate: todayISO(),
    source: '',
    description: '',
    file: null,
  });
  const [selected, setSelected] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [pollId, setPollId] = useState(null);

  // Sharing
  const [requests, setRequests] = useState([]);
  const [counts, setCounts] = useState({ pending: 0, approved: 0 });
  const [sharingLoading, setSharingLoading] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareDoctors, setShareDoctors] = useState([]);
  const [shareRecentDoctors, setShareRecentDoctors] = useState([]);
  const [shareDoctorSearch, setShareDoctorSearch] = useState('');
  const [shareDoctorsLoading, setShareDoctorsLoading] = useState(false);
  const [shareAllLoading, setShareAllLoading] = useState(false);
  const [shareSubmitting, setShareSubmitting] = useState(false);
  const [shareForm, setShareForm] = useState({
    doctorId: '',
    scopes: ['all'],
    recordIds: [],
    mode: 'scope', // 'scope' | 'files'
    reason: '',
  });
  const [selectedShareDoctor, setSelectedShareDoctor] = useState(null);

  // Audit
  const [audit, setAudit] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);

  const fetchRecords = useCallback(async () => {
    try {
      setLoading(true);
      const qs = typeFilter && typeFilter !== 'all' ? `?type=${encodeURIComponent(typeFilter)}` : '';
      const res = await api(`/api/patient/records${qs}`);
      if (res.success) {
        setRecords(res.data.records || []);
        setStats(res.data.stats || { total: 0, byType: {} });
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not load your medical records.'));
    } finally {
      setLoading(false);
    }
  }, [typeFilter]);

  const fetchSharing = useCallback(async () => {
    try {
      setSharingLoading(true);
      const res = await api('/api/patient/access-requests');
      if (res.success) {
        setRequests(res.data.requests || []);
        setCounts(res.data.counts || { pending: 0, approved: 0 });
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not load sharing requests.'));
    } finally {
      setSharingLoading(false);
    }
  }, []);

  const fetchAudit = useCallback(async () => {
    try {
      setAuditLoading(true);
      const res = await api('/api/patient/access-audit');
      if (res.success) setAudit(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not load the access log.'));
    } finally {
      setAuditLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  // First sharing load decides the default sub-tab: pending requests get attention.
  const sharingLoadedOnce = useRef(false);
  useEffect(() => {
    if (tab !== 'sharing') return;
    fetchSharing();
  }, [tab, fetchSharing]);

  useEffect(() => {
    if (sharingLoadedOnce.current) return;
    if (requests.length > 0 || sharingLoading) {
      sharingLoadedOnce.current = true;
      if (counts.pending > 0 && !userChoseTab.current) setTab('sharing');
    }
  }, [requests, counts, sharingLoading]);

  // The journey page can jump straight into the sharing tab.
  useEffect(() => {
    const openSharing = () => {
      userChoseTab.current = true;
      setTab('sharing');
    };
    window.addEventListener('openPassportSharing', openSharing);
    return () => window.removeEventListener('openPassportSharing', openSharing);
  }, []);

  // The home dashboard can jump straight into the upload panel.
  useEffect(() => {
    const openUpload = () => setShowUpload(true);
    window.addEventListener('openPassportUpload', openUpload);
    return () => window.removeEventListener('openPassportUpload', openUpload);
  }, []);

  // Same jump, but for when the passport view was not mounted yet when the
  // journey (or home quick action) requested it — the event would have been missed.
  useEffect(() => {
    try {
      const open = sessionStorage.getItem('passport:openTab');
      if (open === 'sharing') {
        sessionStorage.removeItem('passport:openTab');
        userChoseTab.current = true;
        setTab('sharing');
      } else if (open === 'upload') {
        sessionStorage.removeItem('passport:openTab');
        setShowUpload(true);
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (tab === 'audit') fetchAudit();
  }, [tab, fetchAudit]);

  // Background extraction: poll the record until AI structuring finishes.
  useEffect(() => {
    if (!pollId) return undefined;
    let cancelled = false;
    let tries = 0;
    const iv = setInterval(async () => {
      tries += 1;
      try {
        const res = await api(`/api/patient/records/${pollId}`);
        if (!cancelled && res.success && res.data && res.data.extracted?.status !== 'pending') {
          setRecords((prev) => prev.map((r) => (r._id === pollId ? res.data : r)));
          setSelected((s) => (s && s._id === pollId ? res.data : s));
          setPollId(null);
        }
      } catch {
        // keep trying quietly
      }
      if (tries >= 15 && !cancelled) setPollId(null);
    }, 4000);
    return () => {
      cancelled = true;
      clearInterval(iv);
    };
  }, [pollId]);

  const chooseTab = (key) => {
    userChoseTab.current = true;
    setTab(key);
  };

  /* ── Upload ─────────────────────────────────────────── */

  const submitUpload = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error('Add a title for this record.');
      return;
    }
    if (form.file && form.file.size > 5 * 1024 * 1024) {
      toast.error('File must be 5 MB or smaller.');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title.trim());
      fd.append('type', form.type);
      fd.append('recordDate', form.recordDate);
      if (form.source.trim()) fd.append('source', form.source.trim());
      if (form.description.trim()) fd.append('description', form.description.trim());
      if (form.file) fd.append('file', form.file);

      const res = await api('/api/patient/records', { method: 'POST', body: fd });
      if (res.success) {
        toast.success(res.message || 'Record added to your passport.');
        setShowUpload(false);
        setForm({ title: '', type: 'lab', recordDate: todayISO(), source: '', description: '', file: null });
        await fetchRecords();
        if (res.data?._id && res.data.extracted?.status === 'pending') setPollId(res.data._id);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not save the record.'));
    } finally {
      setUploading(false);
    }
  };

  const deleteRecord = async (id) => {
    try {
      const res = await api(`/api/patient/records/${id}`, { method: 'DELETE' });
      if (res.success) {
        toast.success(res.message || 'Record removed.');
        setSelected(null);
        setConfirmDeleteId(null);
        await fetchRecords();
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete the record.'));
    }
  };

  /* ── Sharing ────────────────────────────────────────── */

  const decide = async (id, decision) => {
    setBusyId(id);
    try {
      const res = await api(`/api/patient/access-requests/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ decision }),
      });
      if (res.success) {
        toast.success(res.message || (decision === 'approve' ? 'Access granted.' : 'Request declined.'));
        await fetchSharing();
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update the request.'));
    } finally {
      setBusyId(null);
    }
  };

  const revoke = async (id) => {
    setBusyId(id);
    try {
      const res = await api(`/api/patient/access-requests/${id}`, { method: 'DELETE' });
      if (res.success) {
        toast.success(res.message || 'Access revoked.');
        await fetchSharing();
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not revoke access.'));
    } finally {
      setBusyId(null);
    }
  };

  /* ── Derived ────────────────────────────────────────── */

  const visibleRecords = records.filter((r) => {
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      String(r.title || '').toLowerCase().includes(q) ||
      String(r.source || '').toLowerCase().includes(q) ||
      String(r.extracted?.summary || '').toLowerCase().includes(q)
    );
  });

  const pendingRequests = requests.filter((r) => r.status === 'pending');
  const activeShares = requests.filter((r) => r.status === 'approved');
  const pastRequests = requests.filter((r) => r.status === 'denied' || r.status === 'revoked');

  // Nothing has been shared yet: Doc says so once, in one card, rather than
  // repeating it under three empty section headers.
  const sharingAllEmpty =
    !sharingLoading &&
    pendingRequests.length === 0 &&
    activeShares.length === 0 &&
    pastRequests.length === 0;

  const extractionBadge = (rec) => {
    const status = rec.extracted?.status;
    if (status === 'pending')
      return (
        <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
          <RefreshCw className="w-2.5 h-2.5 animate-spin" /> {t('Analyzing')}
        </span>
      );
    if (status === 'complete')
      return (
        <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest text-[#4e9e2f] bg-[#7ed957]/10 border border-[#7ed957]/30 px-2 py-0.5 rounded-full">
          <CheckCircle2 className="w-2.5 h-2.5" /> {t('Structured')}
        </span>
      );
    if (status === 'partial')
      return (
        <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest text-[#1a8fd4] bg-[#38b6ff]/10 border border-[#38b6ff]/20 px-2 py-0.5 rounded-full">
          <CheckCircle2 className="w-2.5 h-2.5" /> {t('Extracted')}
        </span>
      );
    if (status === 'failed')
      return (
        <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest text-slate-400 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-full">
          <XCircle className="w-2.5 h-2.5" /> {t('Manual')}
        </span>
      );
    return null;
  };

  const renderFilePreview = (rec) => {
    const url = resolveFileUrl(rec.file?.url);
    if (!url) {
      return (
        <div className="rounded-2xl bg-slate-50 border border-slate-100 p-6 text-center">
          <FileText className="w-8 h-8 mx-auto text-slate-300 mb-2" />
          <p className="text-xs font-bold text-slate-400">{t('No file attached — manual entry')}</p>
        </div>
      );
    }
    if ((rec.file?.mimeType || '').startsWith('image/')) {
      return (
        <div className="rounded-2xl bg-slate-50 border border-slate-100 p-2 flex items-center justify-center">
          <img src={url} alt={rec.title} className="max-h-80 w-auto object-contain rounded-xl" loading="lazy" />
        </div>
      );
    }
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-2 rounded-2xl bg-[#38b6ff]/5 border border-[#38b6ff]/20 text-[#1a8fd4] px-5 py-6 font-black text-xs uppercase tracking-widest hover:bg-[#38b6ff]/10 transition-all"
      >
        <ExternalLink className="w-4 h-4" /> {t('Open original document')}
      </a>
    );
  };

  /* ── Doc, the passport guide ─────────────────────────── */

  // The speech bubble explains whichever sub-tab the patient is on and
  // nudges them towards a finished passport. Mirrors `_guideFor()` in
  // the Flutter `HealthPassportView`.
  const guideFor = () => {
    const done = !!patient?.basicsCompleted;
    const filed = stats.total || 0;

    if (done && filed > 0) {
      return { mood: 'cheer', message: t('Your passport is complete — nice work!') };
    }
    switch (tab) {
      case 'records':
        return {
          mood: filed > 0 ? 'wave' : 'heart',
          message: t("Add a report and I'll keep it organized for you."),
        };
      case 'sharing':
        return {
          mood: 'wave',
          message: t('You decide who sees your records — approve or revoke any time.'),
        };
      case 'audit':
        return {
          mood: 'think',
          message: t('Every time a doctor opens your passport, I write it down here.'),
        };
      default:
        return done
          ? {
              mood: 'wave',
              message: t('Your health card — your doctor reads it at every visit.'),
            }
          : {
              mood: 'think',
              message: t("Let's fill in your basics — it takes about a minute."),
            };
    }
  };

  /* ── Render ─────────────────────────────────────────── */

  const tabBtn = (key, label, badge) => (
    <button
      type="button"
      onClick={() => chooseTab(key)}
      className={`relative px-3 sm:px-6 py-2 sm:py-2.5 rounded-xl text-[12px] sm:text-[11px] font-bold transition-all ${
        tab === key
          ? 'bg-[#38b6ff] text-white shadow-lg shadow-blue-500/25'
          : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'
      }`}
    >
      {label}
      {!!badge && badge > 0 && (
        <span className="absolute -top-1.5 -right-1.5 min-w-4 h-4 px-1 rounded-full bg-[#7ed957] text-white text-[9px] font-black flex items-center justify-center border-2 border-white">
          {badge}
        </span>
      )}
    </button>
  );

  const openShareModal = useCallback(async (defaultScope = 'all', specificRecordId = null) => {
    setShareForm({
      doctorId: '',
      scopes: [defaultScope],
      recordIds: specificRecordId ? [String(specificRecordId)] : [],
      mode: specificRecordId ? 'files' : 'scope',
      reason: '',
    });
    setShareDoctorSearch('');
    setSelectedShareDoctor(null);
    setShowShareModal(true);
    try {
      setShareDoctorsLoading(true);
      const [apptRes, chatRes] = await Promise.allSettled([
        api('/api/patient/appointments'),
        api('/api/patient/chats'),
      ]);

      const byId = new Map();
      const upsert = (doc, flag) => {
        const id = doc?._id || doc?.id;
        if (!id) return;
        const key = String(id);
        const existing = byId.get(key) || {
          _id: key,
          name: doc.name || '',
          specialization: doc.specialization || '',
          city: doc.city || '',
          clinicName: doc.clinicName || '',
          profileImage: doc.profileImage || '',
          hasAppt: false,
          hasChat: false,
        };
        if (flag === 'appt') existing.hasAppt = true;
        if (flag === 'chat') existing.hasChat = true;
        if (!existing.name && doc.name) existing.name = doc.name;
        if (!existing.specialization && doc.specialization) existing.specialization = doc.specialization;
        if (!existing.profileImage && doc.profileImage) existing.profileImage = doc.profileImage;
        byId.set(key, existing);
      };

      if (apptRes.status === 'fulfilled' && Array.isArray(apptRes.value?.data)) {
        apptRes.value.data.forEach((appt) => {
          const st = String(appt?.status || '').toLowerCase();
          if (st === 'cancelled' || st === 'rejected' || st === 'declined') return;
          if (appt?.doctorId && typeof appt.doctorId === 'object') {
            upsert(appt.doctorId, 'appt');
          }
        });
      }

      if (chatRes.status === 'fulfilled' && Array.isArray(chatRes.value?.data)) {
        chatRes.value.data.forEach((thread) => {
          if (thread?.doctor) {
            upsert(thread.doctor, 'chat');
          }
        });
      }

      setShareRecentDoctors(Array.from(byId.values()));
    } catch {
      toast.error(t('Could not load your doctors.'));
    } finally {
      setShareDoctorsLoading(false);
    }
  }, [t]);

  const ensureAllDoctorsLoaded = useCallback(async () => {
    if (shareDoctors.length > 0 || shareAllLoading) return;
    try {
      setShareAllLoading(true);
      const res = await api('/api/doctor/approved');
      setShareDoctors(res?.data || []);
    } catch {
      toast.error(t('Could not search doctors right now.'));
    } finally {
      setShareAllLoading(false);
    }
  }, [shareDoctors.length, shareAllLoading, t]);

  const searchQuery = shareDoctorSearch.trim().toLowerCase();
  const searchedDoctors = searchQuery
    ? shareDoctors
        .filter((d) => {
          const hay = `${d.name || ''} ${d.specialization || ''} ${d.city || ''} ${d.clinicName || ''}`.toLowerCase();
          return hay.includes(searchQuery);
        })
        .slice(0, 6)
    : [];

  const guide = guideFor();
  const realPhotoUrl = patient?.profileImage ? getProfileImageUrl(patient.profileImage) : '';
  const patientInitials =
    String(patient?.name || 'P')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((n) => n[0]?.toUpperCase() || '')
      .join('') || 'P';

  const summaryItems = [
    {
      label: t('Gender'),
      value: patient?.gender ? patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1) : null,
    },
    {
      label: t('Age'),
      value: patient?.age !== '' && patient?.age != null ? `${patient.age} ${t('years')}` : null,
    },
    { label: t('Height'), value: patient?.heightCm ? `${patient.heightCm} cm` : null },
    { label: t('Weight'), value: patient?.weightKg ? `${patient.weightKg} kg` : null },
    { label: t('Blood group'), value: patient?.bloodGroup || null },
    {
      label: t('Conditions'),
      value: (patient?.medicalConditions || []).length ? patient.medicalConditions.join(', ') : null,
    },
    {
      label: t('Allergies'),
      value: (patient?.allergies || []).length ? patient.allergies.join(', ') : null,
    },
    {
      label: t('Daily medicines'),
      value: (patient?.currentMedicines || []).length ? patient.currentMedicines.join(', ') : null,
    },
  ];

  const handleShareSubmit = async () => {
    if (shareForm.mode === 'files' && shareForm.recordIds.length === 0) {
      toast.error(t('Please select at least one report to share.'));
      return;
    }
    try {
      setShareSubmitting(true);
      const payload = {
        doctorId: shareForm.doctorId,
        reason: shareForm.reason,
        ...(shareForm.mode === 'files'
          ? { recordIds: shareForm.recordIds, scopes: [] }
          : { scopes: shareForm.scopes, recordIds: [] }),
      };
      const res = await api('/api/patient/access-requests/share', {
        method: 'POST',
        body: payload,
      });
      if (res.success) {
        toast.success(res.message || t('Records shared with doctor.'));
        setShowShareModal(false);
        setShareForm({ doctorId: '', scopes: ['all'], recordIds: [], mode: 'scope', reason: '' });
        setSelectedShareDoctor(null);
        setShareDoctorSearch('');
        chooseTab('sharing');
        fetchSharing();
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not share records.'));
    } finally {
      setShareSubmitting(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Clean, realistic clinical header */}
      <div className="rounded-3xl bg-gradient-to-r from-[#f4fced] via-white to-[#f2f9ff] border border-[#cce9b5] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#ebf8dc] border border-[#b8e392] text-[#4e9e2f] flex items-center justify-center shrink-0">
              <HeartPulse className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight leading-tight">
                {t('Medical Data Passport')}
              </h1>
              <p className="text-xs font-medium text-slate-500 mt-0.5">
                {guide.message}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="rounded-xl bg-white border border-slate-200/80 px-3.5 py-2 text-center min-w-[70px]">
              <p className="text-base font-black text-slate-800 leading-none">{stats.total || 0}</p>
              <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400 mt-1">{t('Records')}</p>
            </div>
            <div className="rounded-xl bg-white border border-slate-200/80 px-3.5 py-2 text-center min-w-[70px]">
              <p className="text-base font-black text-[#4e9e2f] leading-none">{counts.approved || 0}</p>
              <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400 mt-1">{t('Shared')}</p>
            </div>
            <button
              type="button"
              onClick={() => openShareModal('all')}
              className="inline-flex items-center gap-1.5 bg-white hover:bg-sky-50 border border-sky-200 text-[#0369a1] px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider active:scale-95 transition-all"
            >
              <ShieldCheck className="w-4 h-4" /> {t('Share with Doctor')}
            </button>
            <button
              type="button"
              onClick={() => {
                chooseTab('records');
                setShowUpload(true);
              }}
              className="inline-flex items-center gap-1.5 bg-[#dff4c5] hover:bg-[#d1eea9] border border-[#9bd86e] text-[#2c5e19] px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider active:scale-95 transition-all"
            >
              <Plus className="w-4 h-4" /> {t('Add Record')}
            </button>
          </div>
        </div>
      </div>

      {/* Sub tabs */}
      <div className="flex items-center gap-2 p-1.5 bg-white rounded-2xl border border-slate-200 w-fit max-w-full overflow-x-auto no-scrollbar shadow-sm">
        {tabBtn('health', t('My Health'))}
        {tabBtn('records', t('My Records'))}
        {tabBtn('sharing', t('Sharing'), counts.pending)}
        {tabBtn('audit', t('Access Log'))}
      </div>

      {/* ── MY HEALTH (clean, realistic clinical profile card) ── */}
      {tab === 'health' && (
        <section className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden" data-testid="passport-health-tab">
          {/* Patient identity banner */}
          <div className="px-5 sm:px-7 py-5 bg-gradient-to-r from-[#f4fced] to-white border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              {realPhotoUrl ? (
                <img
                  src={realPhotoUrl}
                  alt={patient?.name || 'Patient'}
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-white shadow-sm bg-[#f4fced] shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#dff4c5] to-[#e6f3fc] border-2 border-white shadow-sm flex items-center justify-center text-lg font-black text-[#2c5e19] shrink-0">
                  {patientInitials}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg font-black text-slate-800 truncate">
                    {patient?.name || t('Patient')}
                  </h2>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                      patient?.basicsCompleted
                        ? 'bg-[#ebf8dc] border-[#b8e392] text-[#4e9e2f]'
                        : 'bg-amber-50 border-amber-200 text-amber-700'
                    }`}
                  >
                    {patient?.basicsCompleted ? t('Complete') : t('Incomplete')}
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-500 mt-1">
                  {t('Basic health facts shared with doctors you book or approve')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  try {
                    downloadHealthSummaryPDF(patient);
                    toast.success(t('Health Summary PDF downloaded.'));
                  } catch {
                    toast.error(t('Could not create PDF.'));
                  }
                }}
                className="inline-flex items-center justify-center gap-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 px-3.5 py-2.5 rounded-xl text-xs font-bold active:scale-95 transition-all"
              >
                <Download className="w-3.5 h-3.5" /> {t('Download PDF')}
              </button>
              <button
                type="button"
                onClick={onEditBasics}
                className="inline-flex items-center justify-center gap-1.5 bg-[#dff4c5] hover:bg-[#d1eea9] border border-[#9bd86e] text-[#2c5e19] px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider active:scale-95 transition-all shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" /> {patient?.basicsCompleted ? t('Edit details') : t('Complete now')}
              </button>
            </div>
          </div>

          {/* Clean 2-column grid of saved medical info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-slate-100">
            {summaryItems.map((item) => (
              <div key={item.label} className="bg-white px-5 py-4">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {item.label}
                </span>
                <span className="block text-sm font-bold text-slate-800 mt-1 leading-snug">
                  {item.value || <span className="text-slate-300 font-medium">{t('Not added')}</span>}
                </span>
              </div>
            ))}
          </div>

          {/* Interactive 3-step guide so users immediately understand the page */}
          <div className="px-5 sm:px-7 py-5 bg-white border-t border-slate-100">
            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400 mb-3">
              {t('How your Medical Data Passport works')}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => chooseTab('records')}
                className="group text-left rounded-2xl border border-slate-200/80 bg-[#f8fcfa] hover:bg-[#f4fced] hover:border-[#b8e392] p-4 transition-all"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="w-8 h-8 rounded-lg bg-[#ebf8dc] text-[#4e9e2f] flex items-center justify-center">
                    <Upload className="w-4 h-4" />
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#4e9e2f] transition-colors" />
                </div>
                <p className="text-xs font-extrabold text-slate-800">{t('1. Keep all reports safe')}</p>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  {t('Upload lab tests, X-rays, or prescriptions so you never lose paper files.')}
                </p>
              </button>

              <button
                type="button"
                onClick={() => chooseTab('sharing')}
                className="group text-left rounded-2xl border border-slate-200/80 bg-[#f7fbff] hover:bg-[#edf6fe] hover:border-[#bae6fd] p-4 transition-all"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="w-8 h-8 rounded-lg bg-[#e0f2fe] text-[#0369a1] flex items-center justify-center">
                    <ShieldCheck className="w-4 h-4" />
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#0369a1] transition-colors" />
                </div>
                <p className="text-xs font-extrabold text-slate-800">{t('2. You control who sees it')}</p>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  {t('Share records with any verified doctor — or remove access anytime.')}
                </p>
              </button>

              <button
                type="button"
                onClick={() => chooseTab('audit')}
                className="group text-left rounded-2xl border border-slate-200/80 bg-slate-50/70 hover:bg-slate-100/70 hover:border-slate-300 p-4 transition-all"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="w-8 h-8 rounded-lg bg-slate-200/70 text-slate-700 flex items-center justify-center">
                    <Eye className="w-4 h-4" />
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-600 transition-colors" />
                </div>
                <p className="text-xs font-extrabold text-slate-800">{t('3. See every view')}</p>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  {t('Check the Access Log to see exactly which doctor opened your file and when.')}
                </p>
              </button>
            </div>
          </div>

          {/* Privacy note footer */}
          <div className="px-5 sm:px-7 py-3.5 bg-slate-50/70 border-t border-slate-100 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500 font-medium">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#7ed957]" />
              {t('Private & controlled by you')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#7ed957]" />
              {t('Only doctors you approve can view your records')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#7ed957]" />
              {t('Edit or revoke access anytime')}
            </span>
          </div>
        </section>
      )}

      {/* ── RECORDS ───────────────────────────────────── */}
      {tab === 'records' && (
        <div className="space-y-4">
          {/* Upload panel */}
          {showUpload && (
            <form
              onSubmit={submitUpload}
              className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm animate-in fade-in slide-in-from-top-2 duration-300"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">{t('New Record')}</h3>
                <button
                  type="button"
                  onClick={() => setShowUpload(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"
                  aria-label={t('Close')}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block sm:col-span-2">
                  <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">{t('Title')} *</span>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder={t('e.g. CBC Blood Test — City Lab')}
                    className="mt-1 w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold outline-none focus:border-[#38b6ff] focus:bg-white transition-all"
                    maxLength={200}
                  />
                </label>

                <label className="block">
                  <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">{t('Record type')}</span>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="mt-1 w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold outline-none focus:border-[#38b6ff] transition-all"
                  >
                    {TYPES.map((ty) => (
                      <option key={ty.key} value={ty.key}>
                        {ty.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">{t('Record date')}</span>
                  <input
                    type="date"
                    value={form.recordDate}
                    onChange={(e) => setForm({ ...form, recordDate: e.target.value })}
                    className="mt-1 w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold outline-none focus:border-[#38b6ff] transition-all"
                  />
                </label>

                <label className="block">
                  <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">{t('Source (lab / hospital)')}</span>
                  <input
                    type="text"
                    value={form.source}
                    onChange={(e) => setForm({ ...form, source: e.target.value })}
                    placeholder={t('e.g. Aga Khan University Hospital')}
                    className="mt-1 w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold outline-none focus:border-[#38b6ff] transition-all"
                    maxLength={200}
                  />
                </label>

                <label className="block">
                  <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">{t('Attachment (image or PDF, max 5 MB)')}</span>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,.pdf"
                    onChange={(e) => setForm({ ...form, file: e.target.files?.[0] || null })}
                    className="mt-1 w-full text-xs font-bold text-slate-500 file:mr-3 file:px-4 file:py-2.5 file:rounded-xl file:border-0 file:bg-[#38b6ff]/10 file:text-[#1a8fd4] file:text-[10px] file:font-black file:uppercase file:tracking-widest file:cursor-pointer hover:file:bg-[#38b6ff]/20"
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">{t('Notes (optional)')}</span>
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    rows={2}
                    className="mt-1 w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold outline-none focus:border-[#38b6ff] transition-all resize-none"
                    maxLength={2000}
                  />
                </label>
              </div>

              <div className="flex items-center justify-between gap-3 mt-4 pt-4 border-t border-slate-100">
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest hidden sm:block">
                  {t('Original file is always preserved')}
                </p>
                <div className="flex gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => setShowUpload(false)}
                    className="px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-500 hover:bg-slate-100 transition-all"
                  >
                    {t('Cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={uploading}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#38b6ff] hover:bg-[#2a9de6] disabled:opacity-60 text-white text-[10px] font-black uppercase tracking-widest shadow-lg shadow-blue-500/25 active:scale-95 transition-all"
                  >
                    {uploading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                    {uploading ? t('Saving...') : t('Save Record')}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Toolbar */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('Search records by title, source or summary...')}
                className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-slate-200 text-sm font-bold outline-none focus:border-[#38b6ff] transition-all"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
              <button
                type="button"
                onClick={() => setTypeFilter('all')}
                className={`shrink-0 px-4 py-2.5 rounded-full text-[9px] font-black uppercase tracking-widest border transition-all ${
                  typeFilter === 'all'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400'
                }`}
              >
                {t('All')}
              </button>
              {TYPES.map((ty) => (
                <button
                  key={ty.key}
                  type="button"
                  onClick={() => setTypeFilter(ty.key)}
                  className={`shrink-0 px-4 py-2.5 rounded-full text-[9px] font-black uppercase tracking-widest border transition-all ${
                    typeFilter === ty.key
                      ? 'bg-[#38b6ff] text-white border-[#38b6ff] shadow-md shadow-blue-500/20'
                      : 'bg-white text-slate-500 border-slate-200 hover:border-[#38b6ff]/40'
                  }`}
                >
                  {ty.label}
                </button>
              ))}
            </div>
          </div>

          {/* Record list */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-32 rounded-2xl bg-white border border-slate-100 animate-pulse" />
              ))}
            </div>
          ) : visibleRecords.length === 0 ? (
            <div className="rounded-2xl bg-white border border-dashed border-slate-300 p-10 sm:p-14 text-center">
              <div className="mx-auto mb-3.5 flex justify-center">
                <HealthGuardian
                  mood={query || typeFilter !== 'all' ? 'think' : 'wave'}
                  size={76}
                />
              </div>
              <h3 className="text-sm font-black uppercase tracking-widest text-slate-700">
                {query || typeFilter !== 'all' ? t('No matching records') : t('Your passport is empty')}
              </h3>
              <p className="text-xs font-bold text-slate-400 mt-2 max-w-sm mx-auto">
                {query || typeFilter !== 'all'
                  ? t('Try a different search or filter.')
                  : t('Upload lab reports, prescriptions and referrals to build one complete health history.')}
              </p>
              {!query && typeFilter === 'all' && (
                <button
                  type="button"
                  onClick={() => setShowUpload(true)}
                  className="mt-5 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#38b6ff] text-white text-[10px] font-black uppercase tracking-widest shadow-lg shadow-blue-500/25 active:scale-95 transition-all"
                >
                  <Plus className="w-4 h-4" /> {t('Add your first record')}
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {visibleRecords.map((rec) => {
                const meta = TYPE_MAP[rec.type] || TYPE_MAP.document;
                const tone = TONES[meta.tone];
                return (
                  <div
                    key={rec._id}
                    className={`bg-white rounded-2xl border ${tone.chip.split(' ')[2]} p-4 hover:shadow-lg hover:-translate-y-0.5 transition-all group flex flex-col justify-between gap-3`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(rec);
                        setConfirmDeleteId(null);
                      }}
                      className="text-left w-full"
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-10 h-10 rounded-xl ${tone.icon} flex items-center justify-center shrink-0`}>
                          <meta.Icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded border ${tone.chip}`}>
                              {meta.label}
                            </span>
                            {extractionBadge(rec)}
                          </div>
                          <h4 className="text-sm font-black text-slate-800 mt-1.5 leading-snug line-clamp-2">{rec.title}</h4>
                          <div className="flex items-center gap-2 mt-1.5 text-[10px] font-bold text-slate-400">
                            <span>{formatDate(rec.recordDate, lang)}</span>
                            {rec.source && (
                              <>
                                <span className="w-1 h-1 rounded-full bg-slate-300" />
                                <span className="truncate">{rec.source}</span>
                              </>
                            )}
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#38b6ff] group-hover:translate-x-0.5 transition-all shrink-0" />
                      </div>
                    </button>
                    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => openShareModal(rec.type || 'all', rec._id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#ebf8dc] hover:bg-[#d1eea9] border border-[#b8e392] text-[#4e9e2f] text-[10px] font-black uppercase tracking-wider transition-colors"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" /> {t('Share this file')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(rec);
                          setConfirmDeleteId(null);
                        }}
                        className="text-[10px] font-bold text-slate-400 hover:text-[#0369a1] transition-colors"
                      >
                        {t('View details')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── SHARING ───────────────────────────────────── */}
      {tab === 'sharing' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 px-5 py-4 shadow-sm">
            <div>
              <p className="text-xs font-black text-slate-800">{t('Share your records proactively')}</p>
              <p className="text-[11px] font-medium text-slate-400 mt-0.5">
                {t('Pick any verified doctor and choose which record types they can view.')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openShareModal('all')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#38b6ff] text-white text-[10px] font-black uppercase tracking-widest hover:bg-[#1fa4f0] active:scale-95 transition-all shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              {t('Share with Doctor')}
            </button>
          </div>
          {sharingAllEmpty ? (
            <div className="rounded-[1.25rem] bg-gradient-to-r from-[#f1f8ff] to-[#f1fff2] border border-[#38b6ff]/20 px-6 py-7 text-center">
              <div className="flex justify-center mb-4">
                <HealthGuardian mood="wave" size={96} />
              </div>
              <p className="text-[13.5px] font-black leading-snug text-slate-800">
                {t('You are not sharing records with anyone yet.')}
              </p>
              <p className="mt-1.5 text-[11.5px] font-bold leading-relaxed text-slate-400">
                {t('No pending requests. Doctors will ask here before seeing your records.')}
              </p>
            </div>
          ) : (
            <>
          {/* Pending requests */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2 bg-[#7ed957]/5">
              <Inbox className="w-4 h-4 text-[#4e9e2f]" />
              <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-600">
                {t('Requests awaiting your decision')}
              </h3>
              {counts.pending > 0 && (
                <span className="ml-auto min-w-5 h-5 px-1.5 rounded-full bg-[#7ed957] text-white text-[9px] font-black flex items-center justify-center">
                  {counts.pending}
                </span>
              )}
            </div>
            {sharingLoading && requests.length === 0 ? (
              <div className="p-5 space-y-3">
                {[1, 2].map((i) => (
                  <div key={i} className="h-20 rounded-xl bg-slate-50 animate-pulse" />
                ))}
              </div>
            ) : pendingRequests.length === 0 ? (
              <p className="p-6 text-xs font-bold text-slate-400 text-center">
                {t('No pending requests. Doctors will ask here before seeing your records.')}
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {pendingRequests.map((req) => (
                  <div key={req._id} className="p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-11 h-11 rounded-full bg-[#38b6ff]/10 text-[#1a8fd4] flex items-center justify-center font-black shrink-0 border border-[#38b6ff]/20">
                        {(req.doctor?.name || 'D').replace(/^(Dr\.|Dr)\s*/i, '').charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-black text-slate-800 truncate">
                          {formatDoctorName(req.doctor?.name) || t('Unknown doctor')}
                        </p>
                        <p className="text-[10px] font-black uppercase tracking-widest text-[#1a8fd4] truncate">
                          {req.doctor?.specialization || ''}
                        </p>
                        {req.reason && (
                          <p className="text-xs font-bold text-slate-500 mt-1 line-clamp-2">“{req.reason}”</p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(req.scopes || []).map((s) => (
                        <span
                          key={s}
                          className="text-[8px] font-black uppercase tracking-widest px-2 py-1 rounded-full bg-slate-100 text-slate-500 border border-slate-200"
                        >
                          {s === 'all' ? t('Everything') : SCOPES.find((x) => x.key === s)?.label || s}
                        </span>
                      ))}
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === req._id}
                        onClick={() => decide(req._id, 'deny')}
                        className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-500 hover:border-red-300 hover:text-red-500 text-[9px] font-black uppercase tracking-widest transition-all disabled:opacity-50"
                      >
                        {t('Decline')}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === req._id}
                        onClick={() => decide(req._id, 'approve')}
                        className="px-5 py-2.5 rounded-xl bg-[#7ed957] hover:bg-[#6bc84a] text-white text-[9px] font-black uppercase tracking-widest shadow-md shadow-[#7ed957]/25 active:scale-95 transition-all disabled:opacity-50"
                      >
                        {t('Approve')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Active shares */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#38b6ff]" />
              <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-600">{t('Active sharing')}</h3>
            </div>
            {activeShares.length === 0 ? (
              <p className="p-6 text-xs font-bold text-slate-400 text-center">{t('You are not sharing records with anyone yet.')}</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {activeShares.map((req) => (
                  <div key={req._id} className="p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-11 h-11 rounded-full bg-[#7ed957]/15 text-[#4e9e2f] flex items-center justify-center font-black shrink-0 border border-[#7ed957]/30">
                        {(req.doctor?.name || 'D').replace(/^(Dr\.|Dr)\s*/i, '').charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-black text-slate-800 truncate">
                          {formatDoctorName(req.doctor?.name) || t('Unknown doctor')}
                        </p>
                        <p className="text-[10px] font-black uppercase tracking-widest text-[#4e9e2f] truncate">
                          {req.doctor?.specialization || ''}
                        </p>
                        <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                          {t('Granted')} {formatDate(req.decidedAt || req.createdAt, lang)}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {Array.isArray(req.sharedRecords) && req.sharedRecords.length > 0
                        ? req.sharedRecords.map((sr) => (
                            <span
                              key={sr._id}
                              className="text-[8px] font-black uppercase tracking-widest px-2 py-1 rounded-full bg-[#ebf8dc] text-[#4e9e2f] border border-[#b8e392]"
                            >
                              {sr.title}
                            </span>
                          ))
                        : (req.scopes || []).map((s) => (
                            <span
                              key={s}
                              className="text-[8px] font-black uppercase tracking-widest px-2 py-1 rounded-full bg-[#38b6ff]/10 text-[#1a8fd4] border border-[#38b6ff]/20"
                            >
                              {s === 'all' ? t('Everything') : SCOPES.find((x) => x.key === s)?.label || s}
                            </span>
                          ))}
                    </div>
                    <button
                      type="button"
                      disabled={busyId === req._id}
                      onClick={() => revoke(req._id)}
                      className="px-4 py-2.5 rounded-xl border border-red-200 text-red-500 hover:bg-red-50 text-[9px] font-black uppercase tracking-widest transition-all disabled:opacity-50 shrink-0"
                    >
                      {t('Revoke')}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Past */}
          {pastRequests.length > 0 && (
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400">{t('Previous requests')}</h3>
              </div>
              <div className="divide-y divide-slate-50">
                {pastRequests.map((req) => (
                  <div key={req._id} className="px-5 py-3.5 flex items-center gap-3 opacity-70">
                    <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center text-xs font-black shrink-0">
                      {(req.doctor?.name || 'D').charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-black text-slate-600 truncate">{formatDoctorName(req.doctor?.name) || t('Unknown doctor')}</p>
                      <p className="text-[10px] font-bold text-slate-400">{formatDate(req.updatedAt, lang)}</p>
                    </div>
                    <span
                      className={`text-[8px] font-black uppercase tracking-widest px-2 py-1 rounded-full border ${
                        req.status === 'revoked'
                          ? 'bg-red-50 text-red-500 border-red-200'
                          : 'bg-slate-50 text-slate-400 border-slate-200'
                      }`}
                    >
                      {req.status === 'revoked' ? t('Revoked') : t('Declined')}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
            </>
          )}
        </div>
      )}

      {/* ── ACCESS AUDIT ──────────────────────────────── */}
      {tab === 'audit' && (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
            <Eye className="w-4 h-4 text-[#38b6ff]" />
            <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-600">{t('Medical access audit')}</h3>
            <button
              type="button"
              onClick={fetchAudit}
              className="ml-auto p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"
              aria-label={t('Refresh')}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${auditLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
          {auditLoading && audit.length === 0 ? (
            <div className="p-5 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 rounded-xl bg-slate-50 animate-pulse" />
              ))}
            </div>
          ) : audit.length === 0 ? (
            <div className="p-10 text-center">
              <div className="mx-auto mb-3 flex justify-center">
                <HealthGuardian mood="think" size={76} />
              </div>
              <p className="text-xs font-bold text-slate-400">
                {t('No doctor has accessed your records yet. Every future access will appear here.')}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {audit.map((log) => (
                <div key={log._id} className="px-5 py-4 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#38b6ff]/10 text-[#1a8fd4] flex items-center justify-center font-black text-xs shrink-0">
                    {(log.doctor?.name || 'D').charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-black text-slate-700 truncate">
                      {formatDoctorName(log.doctor?.name) || t('Unknown doctor')}{' '}
                      <span className="font-bold text-slate-400">
                        {log.action === 'list' ? t('opened your record list') : t('viewed a record')}
                      </span>
                    </p>
                    <p className="text-[10px] font-bold text-slate-400 truncate mt-0.5">
                      {log.record ? `${log.record.title} · ` : ''}
                      {new Date(log.createdAt).toLocaleString(lang === 'en' ? 'en-PK' : lang)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ── RECORD DETAIL MODAL ───────────────────────── */}
      {selected && (
        <div
          className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setSelected(null)} />
          <div className="relative w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto bg-white rounded-t-[1.75rem] sm:rounded-[1.75rem] shadow-2xl animate-in slide-in-from-bottom-4 duration-300">
            {/* Modal header */}
            <div className="sticky top-0 bg-white/95 backdrop-blur border-b border-slate-100 px-5 py-4 flex items-center gap-3 z-10">
              {(() => {
                const meta = TYPE_MAP[selected.type] || TYPE_MAP.document;
                const tone = TONES[meta.tone];
                return (
                  <div className={`w-10 h-10 rounded-xl ${tone.icon} flex items-center justify-center shrink-0`}>
                    <meta.Icon className="w-5 h-5" />
                  </div>
                );
              })()}
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-black text-slate-800 truncate">{selected.title}</h3>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-0.5">
                  {formatDate(selected.recordDate, lang)}
                  {selected.source ? ` · ${selected.source}` : ''}
                </p>
              </div>
              {extractionBadge(selected)}
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-400 shrink-0"
                aria-label={t('Close')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              {renderFilePreview(selected)}

              {selected.description && (
                <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
                  <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1">{t('Notes')}</p>
                  <p className="text-sm font-bold text-slate-600 whitespace-pre-wrap">{selected.description}</p>
                </div>
              )}

              {/* Extracted intelligence */}
              {selected.extracted?.status === 'pending' && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-center gap-3">
                  <RefreshCw className="w-4 h-4 text-amber-500 animate-spin shrink-0" />
                  <div>
                    <p className="text-xs font-black text-amber-700 uppercase tracking-widest">{t('Analyzing document...')}</p>
                    <p className="text-[11px] font-bold text-amber-600/80 mt-0.5">
                      {t('Structured data will appear here automatically.')}
                    </p>
                  </div>
                </div>
              )}

              {selected.extracted?.summary && (
                <div className="rounded-xl bg-[#38b6ff]/5 border border-[#38b6ff]/15 p-4">
                  <p className="text-[9px] font-black uppercase tracking-widest text-[#1a8fd4] mb-1.5">
                    {t('Extracted summary')}
                  </p>
                  <p className="text-sm font-bold text-slate-600 leading-relaxed">{selected.extracted.summary}</p>
                </div>
              )}

              {selected.extracted?.fields?.length > 0 && (
                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-100">
                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-500">
                      {t('Extracted values')}
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-slate-100">
                          <th className="text-left px-4 py-2 font-black uppercase tracking-widest text-[8px] text-slate-400">{t('Test')}</th>
                          <th className="text-left px-4 py-2 font-black uppercase tracking-widest text-[8px] text-slate-400">{t('Result')}</th>
                          <th className="text-left px-4 py-2 font-black uppercase tracking-widest text-[8px] text-slate-400">{t('Reference')}</th>
                          <th className="text-left px-4 py-2 font-black uppercase tracking-widest text-[8px] text-slate-400">{t('Flag')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selected.extracted.fields.map((f, i) => (
                          <tr key={i} className="border-b border-slate-50 last:border-0">
                            <td className="px-4 py-2.5 font-bold text-slate-700">{f.name}</td>
                            <td className="px-4 py-2.5 font-black text-slate-900">
                              {f.value}
                              {f.unit ? <span className="text-slate-400 font-bold ml-1">{f.unit}</span> : null}
                            </td>
                            <td className="px-4 py-2.5 font-bold text-slate-400">{f.referenceRange || '—'}</td>
                            <td className="px-4 py-2.5">
                              <span
                                className={`text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded border ${
                                  f.flag === 'high' || f.flag === 'critical'
                                    ? 'bg-red-50 text-red-500 border-red-200'
                                    : f.flag === 'low'
                                      ? 'bg-amber-50 text-amber-600 border-amber-200'
                                      : f.flag === 'normal'
                                        ? 'bg-[#7ed957]/10 text-[#4e9e2f] border-[#7ed957]/30'
                                        : 'bg-slate-50 text-slate-400 border-slate-200'
                                }`}
                              >
                                {f.flag}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-relaxed">
                {t('Extracted data is generated from your document for convenience — the original file above remains the source of truth.')}
              </p>
            </div>

            {/* Modal footer */}
            <div className="sticky bottom-0 bg-white/95 backdrop-blur border-t border-slate-100 px-5 py-4 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  if (confirmDeleteId === selected._id) {
                    deleteRecord(selected._id);
                  } else {
                    setConfirmDeleteId(selected._id);
                  }
                }}
                className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${
                  confirmDeleteId === selected._id
                    ? 'bg-red-500 text-white shadow-md shadow-red-500/25'
                    : 'border border-slate-200 text-slate-400 hover:text-red-500 hover:border-red-200'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                {confirmDeleteId === selected._id ? t('Tap again to confirm') : t('Delete')}
              </button>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="px-6 py-2.5 rounded-xl bg-slate-900 text-white text-[9px] font-black uppercase tracking-widest hover:bg-slate-700 active:scale-95 transition-all"
              >
                {t('Close')}
              </button>
            </div>
          </div>
        </div>
      )}

      {showShareModal && (() => {
        const shareCount = shareForm.mode === 'files'
          ? shareForm.recordIds.length
          : shareForm.scopes.includes('all')
            ? stats.total || 0
            : shareForm.scopes.reduce((sum, s) => sum + (Number(stats.byType?.[s]) || 0), 0);
        const stepDoctorDone = Boolean(shareForm.doctorId);
        const stepScopeDone = shareForm.mode === 'files'
          ? shareForm.recordIds.length > 0
          : shareForm.scopes.length > 0;
        const quickNotes = [
          t('For my upcoming visit'),
          t('Please review my lab results'),
          t('Follow-up check'),
          t('Second opinion'),
        ];
        const applyPreset = (scopes) => setShareForm((f) => ({ ...f, mode: 'scope', scopes, recordIds: [] }));
        const toggleRecordId = (id) => {
          const sid = String(id);
          setShareForm((f) => {
            const exists = f.recordIds.includes(sid);
            const next = exists ? f.recordIds.filter((x) => x !== sid) : [...f.recordIds, sid];
            return { ...f, mode: 'files', recordIds: next };
          });
        };

        return (
          <div className="fixed inset-0 z-[10002] bg-slate-900/45 backdrop-blur-md flex items-center justify-center p-3 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl max-w-[420px] w-full max-h-[82vh] flex flex-col overflow-hidden shadow-2xl border border-[#cce9b5] animate-in zoom-in-95 duration-200">
              {/* Futuristic calm clinical header */}
              <div className="shrink-0 bg-gradient-to-r from-[#f4fced] via-white to-[#f2f9ff] px-4 pt-3.5 pb-3 border-b border-slate-100">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-[#dff4c5] border border-[#9bd86e] text-[#4e9e2f] flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black text-slate-900 leading-tight">
                        {t('Instant Share')}
                      </h3>
                      <p className="text-[10px] font-medium text-slate-500 mt-0.5">
                        {t('Share securely in seconds. Revoke anytime.')}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowShareModal(false)}
                    className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                    aria-label={t('Close')}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Live 3-step progress bar */}
                <div className="mt-2.5 grid grid-cols-3 gap-2">
                  {[
                    { num: '1', label: t('Doctor'), done: stepDoctorDone },
                    { num: '2', label: t('Records'), done: stepDoctorDone && stepScopeDone },
                    { num: '3', label: t('Share'), done: stepDoctorDone && stepScopeDone },
                  ].map((st) => (
                    <div key={st.num} className="space-y-0.5">
                      <div
                        className={`h-1 rounded-full transition-all duration-300 ${
                          st.done ? 'bg-[#7ed957]' : 'bg-slate-200/80'
                        }`}
                      />
                      <p
                        className={`text-[9px] font-bold uppercase tracking-wider ${
                          st.done ? 'text-[#4e9e2f]' : 'text-slate-400'
                        }`}
                      >
                        {st.num}. {st.label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
                {/* STEP 1: Doctor picker (Recent first, then search) */}
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                        {t('1. Choose Doctor')}
                      </label>
                      {shareRecentDoctors.length > 0 && (
                        <span className="text-[10px] font-bold text-[#4e9e2f]">
                          {shareRecentDoctors.length} {t('connected')}
                        </span>
                      )}
                    </div>
                    {shareDoctorsLoading ? (
                      <div className="h-14 rounded-2xl bg-slate-50 border border-slate-100 animate-pulse" />
                    ) : shareRecentDoctors.length === 0 ? (
                      <p className="text-xs font-medium text-slate-500 bg-slate-50 border border-dashed border-slate-200 rounded-2xl px-4 py-3">
                        {t('No appointment or chat doctors yet. Search below to pick any verified doctor.')}
                      </p>
                    ) : (
                      <div className="space-y-1.5 max-h-32 overflow-y-auto pr-0.5">
                        {shareRecentDoctors.map((d) => {
                          const active = shareForm.doctorId === d._id;
                          const relationLabel =
                            d.hasAppt && d.hasChat
                              ? t('Appointment & Chat')
                              : d.hasAppt
                                ? t('Appointment')
                                : t('Chat');
                          return (
                            <button
                              key={d._id}
                              type="button"
                              onClick={() => {
                                setShareForm((f) => ({ ...f, doctorId: d._id }));
                                setSelectedShareDoctor(d);
                              }}
                              className={`w-full text-left flex items-center gap-3 px-3.5 py-2.5 rounded-2xl border transition-all ${
                                active
                                  ? 'bg-[#f4fced] border-[#7ed957] shadow-xs ring-1 ring-[#7ed957]/30'
                                  : 'bg-white border-slate-200/90 hover:bg-slate-50 hover:border-slate-300'
                              }`}
                            >
                              <div className="w-9 h-9 rounded-xl bg-[#ebf8dc] text-[#4e9e2f] flex items-center justify-center text-xs font-black shrink-0 overflow-hidden">
                                {d.profileImage ? (
                                  <img
                                    src={getProfileImageUrl(d.profileImage)}
                                    alt={d.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  String(d.name || 'D').replace(/^(Dr\.|Dr)\s*/i, '').charAt(0).toUpperCase()
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-extrabold text-slate-800 truncate">
                                  {formatDoctorName(d.name)}
                                </p>
                                <p className="text-[10px] font-medium text-slate-400 truncate">
                                  {d.specialization || t('Verified Doctor')}
                                </p>
                              </div>
                              <span className="shrink-0 text-[9px] font-bold px-2 py-0.5 rounded-full bg-[#e0f2fe] text-[#0369a1]">
                                {relationLabel}
                              </span>
                              {active && <CheckCircle2 className="w-4 h-4 text-[#4e9e2f] shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Search all verified doctors */}
                  <div>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={shareDoctorSearch}
                        onFocus={ensureAllDoctorsLoaded}
                        onChange={(e) => {
                          setShareDoctorSearch(e.target.value);
                          ensureAllDoctorsLoaded();
                        }}
                        placeholder={t('Or search any doctor by name, specialty, or city...')}
                        className="w-full pl-9 pr-3 py-2.5 rounded-2xl border border-slate-200 text-xs font-medium text-slate-800 bg-slate-50/80 outline-none focus:bg-white focus:border-[#7ed957] transition-colors"
                      />
                    </div>
                    {searchQuery && (
                      <div className="mt-2 space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
                        {shareAllLoading ? (
                          <p className="text-[11px] font-medium text-slate-400 px-1 py-1.5">
                            {t('Searching doctors...')}
                          </p>
                        ) : searchedDoctors.length === 0 ? (
                          <p className="text-[11px] font-medium text-slate-400 px-1 py-1.5">
                            {t('No doctor found matching your search.')}
                          </p>
                        ) : (
                          searchedDoctors.map((d) => {
                            const active = shareForm.doctorId === d._id;
                            return (
                              <button
                                key={d._id}
                                type="button"
                                onClick={() => {
                                  setShareForm((f) => ({ ...f, doctorId: d._id }));
                                  setSelectedShareDoctor(d);
                                }}
                                className={`w-full text-left flex items-center gap-3 px-3.5 py-2 rounded-2xl border transition-all ${
                                  active
                                    ? 'bg-[#f4fced] border-[#7ed957]'
                                    : 'bg-slate-50 border-slate-200 hover:bg-white'
                                }`}
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-extrabold text-slate-800 truncate">
                                    {formatDoctorName(d.name)}
                                  </p>
                                  <p className="text-[10px] font-medium text-slate-400 truncate">
                                    {[d.specialization, d.city].filter(Boolean).join(' · ') || t('Verified Doctor')}
                                  </p>
                                </div>
                                {active && <CheckCircle2 className="w-4 h-4 text-[#4e9e2f] shrink-0" />}
                              </button>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* STEP 2: Choose exact single file(s) OR category presets */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                      {t('2. What to Share')}
                    </label>
                    <span className="text-[10px] font-bold text-[#0369a1]">
                      {shareCount} {shareCount === 1 ? t('record') : t('records')}
                    </span>
                  </div>

                  {/* Mode toggle: Specific Files vs By Category */}
                  <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setShareForm((f) => ({ ...f, mode: 'files' }))}
                      className={`py-1.5 rounded-lg text-[10px] font-extrabold transition-all ${
                        shareForm.mode === 'files'
                          ? 'bg-white text-[#2c5e19] shadow-xs'
                          : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      {t('Specific File(s)')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShareForm((f) => ({ ...f, mode: 'scope' }))}
                      className={`py-1.5 rounded-lg text-[10px] font-extrabold transition-all ${
                        shareForm.mode === 'scope'
                          ? 'bg-white text-[#2c5e19] shadow-xs'
                          : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      {t('By Category / All')}
                    </button>
                  </div>

                  {shareForm.mode === 'files' ? (
                    <div className="space-y-1.5 max-h-32 overflow-y-auto pr-0.5">
                      {records.length === 0 ? (
                        <p className="text-xs font-medium text-slate-400 bg-slate-50 border border-dashed border-slate-200 rounded-2xl px-4 py-3">
                          {t('No uploaded records yet. Add a report first to share it.')}
                        </p>
                      ) : (
                        records.map((rec) => {
                          const sid = String(rec._id);
                          const checked = shareForm.recordIds.includes(sid);
                          const meta = TYPE_MAP[rec.type] || TYPE_MAP.document;
                          return (
                            <button
                              key={sid}
                              type="button"
                              onClick={() => toggleRecordId(sid)}
                              className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-all ${
                                checked
                                  ? 'bg-[#f4fced] border-[#7ed957] ring-1 ring-[#7ed957]/25'
                                  : 'bg-white border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                readOnly
                                className="h-4 w-4 accent-[#7ed957] rounded shrink-0 pointer-events-none"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-extrabold text-slate-800 truncate">{rec.title}</p>
                                <p className="text-[10px] font-medium text-slate-400 truncate">
                                  {meta.label} · {formatDate(rec.recordDate, lang)}
                                  {rec.source ? ` · ${rec.source}` : ''}
                                </p>
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  ) : (
                    <>
                      {/* Quick Smart Presets */}
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          {
                            label: t('Full Care Pack'),
                            sub: t('All records'),
                            scopes: ['all'],
                            active: shareForm.scopes.includes('all'),
                          },
                          {
                            label: t('Lab Only'),
                            sub: `${stats.byType?.lab || 0} ${t('files')}`,
                            scopes: ['lab'],
                            active: shareForm.scopes.length === 1 && shareForm.scopes[0] === 'lab',
                          },
                          {
                            label: t('Meds & Visits'),
                            sub: `${(stats.byType?.prescription || 0) + (stats.byType?.consultation || 0)} ${t('files')}`,
                            scopes: ['prescription', 'consultation'],
                            active:
                              shareForm.scopes.length === 2 &&
                              shareForm.scopes.includes('prescription') &&
                              shareForm.scopes.includes('consultation'),
                          },
                        ].map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => applyPreset(preset.scopes)}
                            className={`text-left rounded-2xl border p-2.5 transition-all ${
                              preset.active
                                ? 'bg-[#f4fced] border-[#7ed957] shadow-xs'
                                : 'bg-slate-50/70 border-slate-200/80 hover:bg-white'
                            }`}
                          >
                            <p className={`text-[11px] font-extrabold leading-tight ${preset.active ? 'text-[#2c5e19]' : 'text-slate-700'}`}>
                              {preset.label}
                            </p>
                            <p className="text-[10px] font-medium text-slate-400 mt-0.5">{preset.sub}</p>
                          </button>
                        ))}
                      </div>

                      {/* Fine-grained category toggles with counts */}
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {SCOPES.map((s) => {
                          const active = shareForm.scopes.includes(s.key);
                          const count = s.key === 'all' ? stats.total || 0 : stats.byType?.[s.key] || 0;
                          return (
                            <button
                              key={s.key}
                              type="button"
                              onClick={() => {
                                setShareForm((f) => {
                                  if (s.key === 'all') return { ...f, scopes: ['all'] };
                                  const withoutAll = f.scopes.filter((x) => x !== 'all');
                                  const next = withoutAll.includes(s.key)
                                    ? withoutAll.filter((x) => x !== s.key)
                                    : [...withoutAll, s.key];
                                  return { ...f, scopes: next.length ? next : ['all'] };
                                });
                              }}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold border transition-all ${
                                active
                                  ? 'bg-[#dff4c5] text-[#2c5e19] border-[#9bd86e]'
                                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              <span>{t(s.label)}</span>
                              <span
                                className={`text-[9px] px-1.5 py-0.2 rounded-full ${
                                  active ? 'bg-white/80 text-[#4e9e2f]' : 'bg-slate-100 text-slate-400'
                                }`}
                              >
                                {count}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>

                {/* STEP 3: Optional note with 1-tap chips */}
                <div className="space-y-2">
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500">
                    {t('3. Note for Doctor (Optional)')}
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {quickNotes.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => setShareForm((f) => ({ ...f, reason: chip }))}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-medium border transition-colors ${
                          shareForm.reason === chip
                            ? 'bg-[#e0f2fe] border-[#bae6fd] text-[#0369a1]'
                            : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-white'
                        }`}
                      >
                        + {chip}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={shareForm.reason}
                    onChange={(e) => setShareForm((f) => ({ ...f, reason: e.target.value }))}
                    placeholder={t('Add a short message for the doctor...')}
                    className="w-full rounded-2xl border border-slate-200 px-3.5 py-2.5 text-xs font-medium text-slate-800 bg-slate-50/80 outline-none focus:bg-white focus:border-[#7ed957]"
                  />
                </div>

                {/* Live summary preview card */}
                <div className="rounded-xl bg-gradient-to-r from-[#f4fced] to-[#f4faff] border border-[#cce9b5] px-3 py-2.5 flex items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <p className="text-[9px] font-black uppercase tracking-wider text-[#4e9e2f]">
                      {selectedShareDoctor ? t('Ready to share') : t('Privacy protected')}
                    </p>
                    <p className="text-[11px] font-bold text-slate-700 mt-0.5 truncate">
                      {selectedShareDoctor
                        ? `${formatDoctorName(selectedShareDoctor.name)} · ${shareCount} ${shareCount === 1 ? t('record') : t('records')}`
                        : t('Pick a doctor above to preview your share')}
                    </p>
                  </div>
                  <ShieldCheck className="w-4 h-4 text-[#4e9e2f] shrink-0" />
                </div>
              </div>

              {/* Sticky Actions Footer */}
              <div className="shrink-0 px-4 py-3 bg-white border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowShareModal(false)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 transition-colors"
                >
                  {t('Cancel')}
                </button>
                <button
                  type="button"
                  disabled={
                    shareSubmitting ||
                    !shareForm.doctorId ||
                    (shareForm.mode === 'files' && shareForm.recordIds.length === 0)
                  }
                  onClick={handleShareSubmit}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#dff4c5] hover:bg-[#d1eea9] border border-[#9bd86e] text-[#2c5e19] text-xs font-black uppercase tracking-wider disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 transition-all shadow-xs"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {shareSubmitting ? t('Sharing...') : t('Share Now')}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default MedicalPassportTab;
