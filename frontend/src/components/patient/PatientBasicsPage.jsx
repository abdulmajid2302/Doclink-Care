import { useState } from 'react';
import {
    ChevronLeft,
    ChevronRight,
    Check,
    Sparkles,
    Lock,
    HeartPulse,
    User,
    Ruler,
    Droplets,
    ShieldAlert,
    ShieldCheck,
    Pill,
    Edit3,
    Plus,
    Smile,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { getErrorMessage } from '../../utils/toastMessages';
import api from '../../utils/api';
import { useTranslation } from '../../contexts/TranslationContext';

/**
 * PatientBasicsPage — Classy, engaging, smart 5-step Health Check-in.
 *
 * Designed to feel effortless, warm, and genuinely fun to complete:
 *   - Interactive visual stepper showing progress at a glance
 *   - Live compact "Snapshot Pills" that gently stamp in as you answer
 *   - Adaptive Yes/No branching (never asks follow-ups you don't need)
 *   - Friendly feedback badges + smooth step transitions
 *   - Classic editorial summary card with monogram & verified shield
 */

const STEPS = [
    { id: 1, label: 'Basics', Icon: User },
    { id: 2, label: 'Body', Icon: Ruler },
    { id: 3, label: 'Blood', Icon: Droplets },
    { id: 4, label: 'Health', Icon: HeartPulse },
    { id: 5, label: 'Review', Icon: ShieldCheck },
];

const GENDERS = [
    { id: 'male', en: 'Male', ur: 'مرد', sd: 'مرد', note: 'Tailored care' },
    { id: 'female', en: 'Female', ur: 'خاتون', sd: 'عورت', note: 'Tailored care' },
    { id: 'other', en: 'Other', ur: 'دیگر', sd: 'ٻيو', note: 'Inclusive care' },
];

const AGE_QUICK = [18, 25, 32, 40, 50, 60];
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const CONDITION_OPTIONS = [
    'Diabetes',
    'Blood pressure',
    'Asthma',
    'Heart problem',
    'Thyroid',
    'Kidney problem',
    'Migraine',
    'Joint pain',
    'Stomach / Ulcer',
];

const ALLERGY_OPTIONS = [
    'Peanuts / Nuts',
    'Dairy / Milk',
    'Seafood',
    'Penicillin',
    'Painkillers',
    'Dust / Pollen',
];

const MEDICINE_OPTIONS = [
    'Diabetes tablet',
    'BP medicine',
    'Thyroid tablet',
    'Inhaler / Asthma',
    'Heart medicine',
    'Vitamins / Daily',
];

const readList = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);
const hasRealItems = (v) => readList(v).some((x) => x !== 'None');

const getPersonaPortrait = (gender, age) => {
    const isMature = Number(age) >= 40;
    if (gender === 'female') {
        return {
            src: isMature ? '/images/health-profile/female-mature.png' : '/images/health-profile/female-young.png',
            standing: isMature ? '/images/health-profile/female-mature.png' : '/images/health-profile/female-young-standing.png',
            label: isMature ? 'Mature Adult · Female' : 'Young Adult · Female',
        };
    }
    if (gender === 'male') {
        return {
            src: isMature ? '/images/health-profile/male-mature.png' : '/images/health-profile/male-young.png',
            standing: isMature ? '/images/health-profile/male-mature-standing.png' : '/images/health-profile/male-young-standing.png',
            label: isMature ? 'Mature Adult · Male' : 'Young Adult · Male',
        };
    }
    return {
        src: isMature ? '/images/health-profile/male-mature.png' : '/images/health-profile/male-young.png',
        standing: isMature ? '/images/health-profile/male-mature-standing.png' : '/images/health-profile/male-young-standing.png',
        label: isMature ? 'Mature Adult' : 'Select your profile',
    };
};

export default function PatientBasicsPage({ initial, onSaved, onClose }) {
    const { language: lang } = useTranslation();
    const activeLang = lang === 'ur' || lang === 'sd' ? lang : 'en';
    const isRTL = activeLang === 'ur' || activeLang === 'sd';

    const [step, setStep] = useState(1);

    const [gender, setGender] = useState(
        GENDERS.some((g) => g.id === initial?.gender) ? initial.gender : ''
    );
    const [age, setAge] = useState(initial?.age ? String(initial.age) : '');

    const [feet, setFeet] = useState(() => {
        const cm = Number(initial?.heightCm);
        if (!cm) return '';
        return String(Math.floor(Math.round(cm / 2.54) / 12));
    });
    const [inches, setInches] = useState(() => {
        const cm = Number(initial?.heightCm);
        if (!cm) return '';
        return String(Math.round(cm / 2.54) % 12);
    });
    const [weight, setWeight] = useState(initial?.weightKg ? String(initial.weightKg) : '');
    const [blood, setBlood] = useState(
        BLOOD_GROUPS.includes(initial?.bloodGroup) ? initial.bloodGroup : ''
    );

    const [hasConditions, setHasConditions] = useState(() =>
        hasRealItems(initial?.medicalConditions)
            ? 'yes'
            : readList(initial?.medicalConditions).includes('None')
            ? 'no'
            : ''
    );
    const [conditions, setConditions] = useState(() =>
        readList(initial?.medicalConditions).filter((x) => x !== 'None')
    );
    const [customCondition, setCustomCondition] = useState('');

    const [hasAllergies, setHasAllergies] = useState(() =>
        hasRealItems(initial?.allergies)
            ? 'yes'
            : readList(initial?.allergies).includes('None')
            ? 'no'
            : ''
    );
    const [allergies, setAllergies] = useState(() =>
        readList(initial?.allergies).filter((x) => x !== 'None')
    );
    const [customAllergy, setCustomAllergy] = useState('');

    const [hasMedicines, setHasMedicines] = useState(() =>
        hasRealItems(initial?.currentMedicines)
            ? 'yes'
            : readList(initial?.currentMedicines).includes('None')
            ? 'no'
            : ''
    );
    const [medicines, setMedicines] = useState(() =>
        readList(initial?.currentMedicines).filter((x) => x !== 'None')
    );
    const [customMedicine, setCustomMedicine] = useState('');

    const [saving, setSaving] = useState(false);
    const [done, setDone] = useState(false);

    const totalInches = (Number(feet) || 0) * 12 + (Number(inches) || 0);
    const heightCm =
        (feet !== '' || inches !== '') && totalInches > 0
            ? Math.round(totalInches * 2.54)
            : null;

    const addCustom = (value, setterList, setterInput) => {
        const clean = value.trim();
        if (!clean) return;
        setterList((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
        setterInput('');
    };

    const toggleItem = (item, setterList) => {
        setterList((prev) =>
            prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
        );
    };

    const buildPayload = (markComplete = false) => {
        const body = {};
        if (gender) body.gender = gender;
        const parsedAge = Number(age);
        if (age !== '' && Number.isFinite(parsedAge) && parsedAge >= 1 && parsedAge <= 120) {
            body.age = parsedAge;
        }
        if (heightCm) body.heightCm = heightCm;
        const parsedWeight = Number(weight);
        if (weight !== '' && Number.isFinite(parsedWeight) && parsedWeight >= 1 && parsedWeight <= 400) {
            body.weightKg = parsedWeight;
        }
        if (markComplete) {
            body.bloodGroup = blood || null;
            body.basicsCompleted = true;
        } else if (blood) {
            body.bloodGroup = blood;
        }

        if (hasConditions === 'no') body.medicalConditions = ['None'];
        else if (hasConditions === 'yes') body.medicalConditions = conditions.length ? conditions : ['None'];

        if (hasAllergies === 'no') body.allergies = ['None'];
        else if (hasAllergies === 'yes') body.allergies = allergies.length ? allergies : ['None'];

        if (hasMedicines === 'no') body.currentMedicines = ['None'];
        else if (hasMedicines === 'yes') body.currentMedicines = medicines.length ? medicines : ['None'];

        return body;
    };

    const saveProgress = async (nextStep) => {
        if (step === 1) {
            if (!gender) {
                toast.error('Please pick a gender to continue.');
                return;
            }
            const a = Number(age);
            if (!age || !Number.isFinite(a) || a < 1 || a > 120) {
                toast.error('Please enter your age (a quick guess is fine).');
                return;
            }
        }

        setSaving(true);
        try {
            const isFinishing = nextStep === 'finish';
            const res = await api('/api/patient/profile', {
                method: 'PUT',
                body: buildPayload(isFinishing),
            });
            if (!res.success) throw new Error(res.message || 'Could not save');
            if (isFinishing) {
                toast.success('Health Profile saved!');
                setDone(true);
            } else {
                setStep(nextStep);
            }
        } catch (err) {
            toast.error(getErrorMessage(err) || 'Could not save. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const fullName = (initial?.name || 'Patient').trim();
    const firstName = fullName.split(' ')[0] || 'there';
    const persona = getPersonaPortrait(gender, age);

    // Compact live pills that appear as the user answers
    const livePills = [
        gender && `${gender.charAt(0).toUpperCase() + gender.slice(1)}`,
        age && `${age} yrs`,
        heightCm && `${feet || 0}'${inches || 0}"`,
        weight && `${weight} kg`,
        blood && blood,
        hasConditions === 'no' ? 'No conditions' : conditions.length ? `${conditions.length} condition${conditions.length > 1 ? 's' : ''}` : null,
        hasAllergies === 'no' ? 'No allergies' : allergies.length ? `${allergies.length} allerg${allergies.length > 1 ? 'ies' : 'y'}` : null,
    ].filter(Boolean);

    // Quick BMI insight if both height & weight are provided (friendly, non-alarming)
    const bmi =
        heightCm && Number(weight) > 0
            ? Number((Number(weight) / Math.pow(heightCm / 100, 2)).toFixed(1))
            : null;

    const summaryRows = [
        {
            label: 'Identity',
            value: [gender ? gender.charAt(0).toUpperCase() + gender.slice(1) : '', age ? `${age} years` : ''].filter(Boolean).join(' · ') || 'Not set',
            go: 1,
        },
        {
            label: 'Body Metrics',
            value: [heightCm ? `${feet || 0}'${inches || 0}" (${heightCm} cm)` : '', weight ? `${weight} kg` : ''].filter(Boolean).join(' · ') || 'Skipped',
            go: 2,
        },
        {
            label: 'Blood Group',
            value: blood || 'Not sure yet',
            go: 3,
        },
        {
            label: 'Conditions',
            value: hasConditions === 'yes' && conditions.length ? conditions.join(', ') : 'None reported',
            go: 4,
        },
        {
            label: 'Allergies',
            value: hasAllergies === 'yes' && allergies.length ? allergies.join(', ') : 'None reported',
            go: 4,
        },
        {
            label: 'Daily Medicines',
            value: hasMedicines === 'yes' && medicines.length ? medicines.join(', ') : 'None reported',
            go: 4,
        },
    ];

    // Refined Celebration Screen
    if (done) {
        return (
            <div className="w-full py-6 sm:py-10" data-testid="patient-basics-page">
                <div className="mx-auto max-w-lg rounded-3xl bg-white border border-emerald-200/70 shadow-lg shadow-emerald-900/5 overflow-hidden dl-fade-in">
                    <div className="bg-gradient-to-br from-[#e7f6ec] via-[#f2fbf5] to-[#ebf6fd] px-8 pt-9 pb-7 text-center border-b border-emerald-100">
                        <div className="relative mx-auto w-24 h-24 mb-4 dl-pop">
                            <img
                                src={persona.src}
                                alt={persona.label}
                                className="w-24 h-24 rounded-full object-cover object-top border-4 border-white shadow-md"
                            />
                            <span className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#16a34a] text-white border-2 border-white flex items-center justify-center shadow-sm">
                                <Check className="w-4 h-4" strokeWidth={3} />
                            </span>
                        </div>
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#15803d]">
                            Profile Complete
                        </p>
                        <h2 className="mt-1.5 text-2xl font-black text-slate-800 tracking-tight">
                            You&apos;re all set, {firstName}!
                        </h2>
                        <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-sm mx-auto">
                            Every doctor you book will receive this clean summary beforehand — faster care, zero repeating yourself.
                        </p>
                    </div>
                    <div className="px-8 py-6 space-y-5">
                        {livePills.length > 0 && (
                            <div className="flex flex-wrap justify-center gap-2">
                                {livePills.map((pill) => (
                                    <span
                                        key={pill}
                                        className="px-3 py-1 rounded-full bg-[#f1faf4] border border-[#c6ebd1] text-[11px] font-bold text-[#14532d]"
                                    >
                                        {pill}
                                    </span>
                                ))}
                            </div>
                        )}
                        <button
                            type="button"
                            onClick={() => onSaved?.()}
                            className="w-full py-3.5 rounded-xl bg-[#e5f6ea] hover:bg-[#d5f0de] border border-[#b2e2c2] text-[#0f3d23] text-xs font-black uppercase tracking-widest transition-all active:scale-[0.98]"
                        >
                            View My Health Summary
                        </button>
                    </div>
                </div>
                <style>{`
                    .dl-fade-in { animation: dlFadeIn .35s ease-out both; }
                    .dl-pop { animation: dlPop .5s cubic-bezier(.16,1,.3,1) both; }
                    @keyframes dlFadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
                    @keyframes dlPop { 0% { transform: scale(.7); opacity: 0; } 70% { transform: scale(1.08); } 100% { transform: scale(1); opacity: 1; } }
                `}</style>
            </div>
        );
    }

    const renderSmartToggle = ({
        Icon,
        iconBg,
        question,
        hint,
        answer,
        onAnswer,
        options,
        selected,
        onToggle,
        customValue,
        onCustomChange,
        onAddCustom,
        customPlaceholder,
        yesLabel = 'Yes',
        noLabel = 'No',
        cheerNote = "Awesome — glad to hear that!",
    }) => (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 space-y-3 shadow-xs transition-all hover:border-emerald-200">
            <div className="flex items-start gap-3">
                <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
                    <Icon className="w-4.5 h-4.5" />
                </span>
                <div className="flex-1 min-w-0">
                    <p className="text-sm font-extrabold text-slate-800">{question}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{hint}</p>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
                <button
                    type="button"
                    onClick={() => onAnswer('no')}
                    className={`py-2.5 rounded-xl text-xs font-bold border transition-all active:scale-[0.98] ${
                        answer === 'no'
                            ? 'bg-[#e7f6ec] border-[#b2e2c2] text-[#14532d] shadow-xs'
                            : 'bg-slate-50/70 border-slate-200 text-slate-600 hover:bg-slate-100/70'
                    }`}
                >
                    {answer === 'no' && <Check className="w-3.5 h-3.5 inline mr-1 -mt-0.5 text-[#16a34a]" />}
                    {noLabel}
                </button>
                <button
                    type="button"
                    onClick={() => onAnswer('yes')}
                    className={`py-2.5 rounded-xl text-xs font-bold border transition-all active:scale-[0.98] ${
                        answer === 'yes'
                            ? 'bg-[#eaf5fc] border-[#b9e1fa] text-[#0c4a6e] shadow-xs'
                            : 'bg-slate-50/70 border-slate-200 text-slate-600 hover:bg-slate-100/70'
                    }`}
                >
                    {answer === 'yes' && <Check className="w-3.5 h-3.5 inline mr-1 -mt-0.5 text-[#0284c7]" />}
                    {yesLabel}
                </button>
            </div>

            {answer === 'no' && (
                <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#15803d] bg-[#f2fbf5] border border-[#d6f2df] rounded-lg px-3 py-1.5 dl-fade-in">
                    <Smile className="w-3.5 h-3.5 shrink-0" />
                    {cheerNote}
                </p>
            )}

            {answer === 'yes' && (
                <div className="pt-1.5 space-y-2.5 dl-fade-in">
                    <p className="text-[11px] font-bold text-slate-500">
                        Select all that apply — or type your own:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                        {options.map((opt) => {
                            const active = selected.includes(opt);
                            return (
                                <button
                                    key={opt}
                                    type="button"
                                    onClick={() => onToggle(opt)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                                        active
                                            ? 'bg-[#e7f6ec] border-[#a8dcb9] text-[#14532d]'
                                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-emerald-200 hover:bg-[#f6fcf8]'
                                    }`}
                                >
                                    {active && <Check className="w-3 h-3 inline mr-1 -mt-0.5 text-[#16a34a]" />}
                                    {opt}
                                </button>
                            );
                        })}
                        {selected
                            .filter((s) => !options.includes(s))
                            .map((extra) => (
                                <button
                                    key={extra}
                                    type="button"
                                    onClick={() => onToggle(extra)}
                                    className="px-3 py-1.5 rounded-lg text-xs font-semibold border bg-[#e7f6ec] border-[#a8dcb9] text-[#14532d]"
                                >
                                    <Check className="w-3 h-3 inline mr-1 -mt-0.5 text-[#16a34a]" />
                                    {extra}
                                </button>
                            ))}
                    </div>
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={customValue}
                            onChange={(e) => onCustomChange(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    onAddCustom();
                                }
                            }}
                            placeholder={customPlaceholder}
                            className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-emerald-300"
                        />
                        <button
                            type="button"
                            onClick={onAddCustom}
                            className="px-3.5 py-2 rounded-xl bg-[#f2fbf5] border border-[#b8e4c7] text-[#15803d] hover:bg-[#e5f6ea] text-xs font-bold flex items-center gap-1 transition-colors"
                        >
                            <Plus className="w-3.5 h-3.5" /> Add
                        </button>
                    </div>
                </div>
            )}
        </div>
    );

    return (
        <div className="w-full py-2 sm:py-5" data-testid="patient-basics-page" dir={isRTL ? 'rtl' : 'ltr'}>
            <div className="mx-auto max-w-4xl flex flex-col lg:flex-row items-start gap-5">
              <div className="w-full flex-1 min-w-0 flex flex-col bg-white rounded-3xl border border-slate-200/80 shadow-lg shadow-slate-900/[0.04] overflow-hidden">
                {/* Classic Soft Header with Visual Stepper */}
                <div className="px-5 sm:px-7 pt-5 pb-4 bg-gradient-to-br from-[#effaf3] via-white to-[#f0f8ff] border-b border-slate-100">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <img
                                src={persona.src}
                                alt={persona.label}
                                className="w-12 h-12 rounded-2xl object-cover object-top border-2 border-[#b8e4c7] bg-[#f4fbf6] shadow-xs shrink-0 transition-all duration-300"
                            />
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#15803d]">
                                    Health Profile · {persona.label}
                                </p>
                                <h2 className="text-base sm:text-lg font-black text-slate-800 leading-tight">
                                    Personalize your care
                                </h2>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-3 py-1.5 rounded-lg text-[11px] font-bold text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors shrink-0"
                        >
                            Skip
                        </button>
                    </div>

                    {/* Interactive Stepper */}
                    <div className="mt-5 flex items-center justify-between gap-1">
                        {STEPS.map((s, idx) => {
                            const completed = s.id < step;
                            const active = s.id === step;
                            const Icon = s.Icon;
                            return (
                                <div key={s.id} className="flex items-center flex-1 last:flex-none">
                                    <button
                                        type="button"
                                        onClick={() => { if (completed) setStep(s.id); }}
                                        className={`flex flex-col items-center gap-1 transition-all ${completed ? 'cursor-pointer' : 'cursor-default'}`}
                                    >
                                        <span
                                            className={`w-8 h-8 rounded-full flex items-center justify-center border text-xs font-black transition-all ${
                                                completed
                                                    ? 'bg-[#e5f6ea] border-[#a8dcb9] text-[#15803d]'
                                                    : active
                                                    ? 'bg-[#dff5e6] border-[#66c285] text-[#0f3d23] ring-4 ring-emerald-100/70'
                                                    : 'bg-white border-slate-200 text-slate-400'
                                            }`}
                                        >
                                            {completed ? <Check className="w-3.5 h-3.5" /> : <Icon className="w-3.5 h-3.5" />}
                                        </span>
                                        <span
                                            className={`text-[9px] font-bold uppercase tracking-wider ${
                                                active ? 'text-[#15803d]' : completed ? 'text-slate-600' : 'text-slate-400'
                                            }`}
                                        >
                                            {s.label}
                                        </span>
                                    </button>
                                    {idx < STEPS.length - 1 && (
                                        <div
                                            className={`h-[2px] flex-1 mx-1.5 -mt-4 rounded-full transition-all ${
                                                completed ? 'bg-[#8ed9a6]' : 'bg-slate-200'
                                            }`}
                                        />
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {/* Live Progress Pills */}
                    {livePills.length > 0 && (
                        <div className="mt-4 pt-3 border-t border-slate-100/90 flex flex-wrap gap-1.5">
                            {livePills.map((pill) => (
                                <span
                                    key={pill}
                                    className="px-2.5 py-0.5 rounded-full bg-white border border-[#ccebd6] text-[10px] font-bold text-[#14532d] dl-fade-in"
                                >
                                    {pill}
                                </span>
                            ))}
                        </div>
                    )}
                </div>

                {/* Step Content */}
                <div key={step} className="px-5 sm:px-7 py-6 space-y-5 dl-fade-in">
                    {step === 1 && (
                        <div className="space-y-5">
                            <div>
                                <h3 className="text-xl font-black text-slate-800 tracking-tight">
                                    Hi {firstName}, let&apos;s start simple
                                </h3>
                                <p className="text-xs text-slate-500 mt-1">
                                    This helps doctors match safe medicines &amp; accurate doses for you.
                                </p>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                    How do you identify?
                                </label>
                                <div className="grid grid-cols-3 gap-2.5">
                                    {GENDERS.map((g) => {
                                        const active = gender === g.id;
                                        const preview = getPersonaPortrait(g.id, age);
                                        return (
                                            <button
                                                key={g.id}
                                                type="button"
                                                onClick={() => setGender(g.id)}
                                                className={`group rounded-2xl border py-3 px-2 flex flex-col items-center gap-2 transition-all active:scale-[0.97] ${
                                                    active
                                                        ? 'bg-[#e7f6ec] border-[#8fd4a5] text-[#0f3d23] shadow-sm shadow-emerald-900/5 ring-2 ring-[#b2e2c2]/70'
                                                        : 'bg-slate-50/70 border-slate-200 text-slate-600 hover:border-emerald-200 hover:bg-[#f6fcf8]'
                                                }`}
                                            >
                                                {g.id === 'other' ? (
                                                    <span
                                                        className={`w-14 h-14 rounded-full flex items-center justify-center border-2 transition-colors ${
                                                            active ? 'bg-white border-[#8fd4a5] text-[#15803d]' : 'bg-white border-slate-200 text-slate-400 group-hover:text-emerald-600'
                                                        }`}
                                                    >
                                                        <User className="w-6 h-6" />
                                                    </span>
                                                ) : (
                                                    <img
                                                        src={preview.src}
                                                        alt={g.en}
                                                        className={`w-14 h-14 rounded-full object-cover object-top border-2 bg-[#f4fbf6] transition-all ${
                                                            active ? 'border-[#16a34a] scale-105' : 'border-white group-hover:border-emerald-200'
                                                        }`}
                                                    />
                                                )}
                                                <span className="text-xs font-extrabold">{g[activeLang] || g.en}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                    Your age
                                </label>
                                <div className="flex items-center gap-3">
                                    <input
                                        type="number"
                                        inputMode="numeric"
                                        min={1}
                                        max={120}
                                        value={age}
                                        onChange={(e) => setAge(e.target.value)}
                                        placeholder="28"
                                        className="w-28 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-xl font-black text-slate-800 text-center focus:outline-none focus:bg-white focus:border-emerald-300"
                                    />
                                    <span className="text-xs font-bold text-slate-500">years old</span>
                                </div>
                                <div className="flex flex-wrap gap-1.5 pt-1">
                                    {AGE_QUICK.map((preset) => (
                                        <button
                                            key={preset}
                                            type="button"
                                            onClick={() => setAge(String(preset))}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                                                age === String(preset)
                                                    ? 'bg-[#e7f6ec] border-[#a8dcb9] text-[#14532d]'
                                                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                                            }`}
                                        >
                                            {preset}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-5">
                            <div>
                                <div className="flex items-center gap-2">
                                    <h3 className="text-xl font-black text-slate-800 tracking-tight">
                                        Height &amp; weight
                                    </h3>
                                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold">
                                        Optional
                                    </span>
                                </div>
                                <p className="text-xs text-slate-500 mt-1">
                                    A rough estimate is perfect — doctors use it for safe prescriptions.
                                </p>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="rounded-2xl bg-[#f7fbf8] border border-emerald-100 p-4 space-y-2.5">
                                    <label className="text-[11px] font-extrabold text-[#15803d] uppercase tracking-wider">
                                        Height
                                    </label>
                                    <div className="flex gap-2">
                                        <div className="flex-1">
                                            <input
                                                type="number"
                                                inputMode="numeric"
                                                min={0}
                                                max={8}
                                                value={feet}
                                                onChange={(e) => setFeet(e.target.value)}
                                                placeholder="5"
                                                className="w-full rounded-xl border border-slate-200 bg-white px-2 py-2.5 text-center text-lg font-black text-slate-800 focus:outline-none focus:border-emerald-300"
                                            />
                                            <span className="block text-center text-[10px] font-bold text-slate-400 mt-1">ft</span>
                                        </div>
                                        <div className="flex-1">
                                            <input
                                                type="number"
                                                inputMode="numeric"
                                                min={0}
                                                max={11}
                                                value={inches}
                                                onChange={(e) => setInches(e.target.value)}
                                                placeholder="7"
                                                className="w-full rounded-xl border border-slate-200 bg-white px-2 py-2.5 text-center text-lg font-black text-slate-800 focus:outline-none focus:border-emerald-300"
                                            />
                                            <span className="block text-center text-[10px] font-bold text-slate-400 mt-1">in</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="rounded-2xl bg-[#f5faff] border border-sky-100 p-4 space-y-2.5">
                                    <label className="text-[11px] font-extrabold text-[#0369a1] uppercase tracking-wider">
                                        Weight
                                    </label>
                                    <div>
                                        <input
                                            type="number"
                                            inputMode="decimal"
                                            min={1}
                                            max={400}
                                            value={weight}
                                            onChange={(e) => setWeight(e.target.value)}
                                            placeholder="68"
                                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-center text-lg font-black text-slate-800 focus:outline-none focus:border-sky-300"
                                        />
                                        <span className="block text-center text-[10px] font-bold text-slate-400 mt-1">kg</span>
                                    </div>
                                </div>
                            </div>

                            {bmi && bmi >= 10 && bmi <= 65 && (
                                <div className="flex items-center justify-between rounded-xl bg-[#f2fbf5] border border-[#ccebd6] px-4 py-2.5 dl-fade-in">
                                    <span className="text-xs font-semibold text-[#14532d]">
                                        Estimated BMI (for your doctor&apos;s reference)
                                    </span>
                                    <span className="text-sm font-black text-[#15803d] tabular-nums">{bmi}</span>
                                </div>
                            )}
                        </div>
                    )}

                    {step === 3 && (
                        <div className="space-y-4">
                            <div>
                                <div className="flex items-center gap-2">
                                    <h3 className="text-xl font-black text-slate-800 tracking-tight">
                                        Your blood group
                                    </h3>
                                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold">
                                        Optional
                                    </span>
                                </div>
                                <p className="text-xs text-slate-500 mt-1">
                                    Saves precious time in emergencies. Don&apos;t know? Skip effortlessly!
                                </p>
                            </div>

                            <div className="grid grid-cols-4 gap-2.5">
                                {BLOOD_GROUPS.map((bg) => {
                                    const active = blood === bg;
                                    return (
                                        <button
                                            key={bg}
                                            type="button"
                                            onClick={() => setBlood(active ? '' : bg)}
                                            className={`py-3.5 rounded-xl border text-sm font-black transition-all active:scale-[0.96] flex flex-col items-center gap-0.5 ${
                                                active
                                                    ? 'bg-rose-50 border-rose-200 text-rose-700 shadow-xs'
                                                    : 'bg-slate-50/70 border-slate-200 text-slate-700 hover:border-rose-200 hover:bg-rose-50/30'
                                            }`}
                                        >
                                            <Droplets className={`w-3.5 h-3.5 ${active ? 'text-rose-500' : 'text-slate-300'}`} />
                                            <span>{bg}</span>
                                        </button>
                                    );
                                })}
                            </div>

                            <button
                                type="button"
                                onClick={() => setBlood('')}
                                className={`w-full py-2.5 rounded-xl border text-xs font-bold transition-all ${
                                    !blood
                                        ? 'bg-[#e7f6ec] border-[#b2e2c2] text-[#14532d]'
                                        : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                                }`}
                            >
                                {!blood && <Check className="w-3.5 h-3.5 inline mr-1 -mt-0.5 text-[#16a34a]" />}
                                I&apos;m not sure — skip for now
                            </button>
                        </div>
                    )}

                    {step === 4 && (
                        <div className="space-y-3.5">
                            <div>
                                <h3 className="text-xl font-black text-slate-800 tracking-tight flex items-center gap-2">
                                    <Sparkles className="w-5 h-5 text-[#16a34a]" />
                                    Quick health check
                                </h3>
                                <p className="text-xs text-slate-500 mt-1">
                                    Smart questions — we only ask more if you tap <strong>Yes</strong>.
                                </p>
                            </div>

                            {renderSmartToggle({
                                Icon: HeartPulse,
                                iconBg: 'bg-[#e7f6ec] text-[#15803d]',
                                question: 'Any ongoing health condition?',
                                hint: 'Sugar, blood pressure, asthma, thyroid, etc.',
                                answer: hasConditions,
                                onAnswer: setHasConditions,
                                options: CONDITION_OPTIONS,
                                selected: conditions,
                                onToggle: (item) => toggleItem(item, setConditions),
                                customValue: customCondition,
                                onCustomChange: setCustomCondition,
                                onAddCustom: () => addCustom(customCondition, setConditions, setCustomCondition),
                                customPlaceholder: 'Type another condition...',
                                noLabel: "No, I'm healthy",
                                yesLabel: 'Yes, add details',
                                cheerNote: "Great! We'll keep this noted as healthy.",
                            })}

                            {renderSmartToggle({
                                Icon: ShieldAlert,
                                iconBg: 'bg-amber-50 text-amber-600',
                                question: 'Any allergies?',
                                hint: 'Foods, medicines, or dust that trigger a reaction.',
                                answer: hasAllergies,
                                onAnswer: setHasAllergies,
                                options: ALLERGY_OPTIONS,
                                selected: allergies,
                                onToggle: (item) => toggleItem(item, setAllergies),
                                customValue: customAllergy,
                                onCustomChange: setCustomAllergy,
                                onAddCustom: () => addCustom(customAllergy, setAllergies, setCustomAllergy),
                                customPlaceholder: 'Type another allergy...',
                                noLabel: 'No allergies',
                                yesLabel: 'Yes, I have',
                                cheerNote: 'Noted — no known allergies.',
                            })}

                            {renderSmartToggle({
                                Icon: Pill,
                                iconBg: 'bg-[#eaf5fc] text-[#0369a1]',
                                question: 'Do you take daily medicine?',
                                hint: 'Helps your doctor avoid medicine clashes.',
                                answer: hasMedicines,
                                onAnswer: setHasMedicines,
                                options: MEDICINE_OPTIONS,
                                selected: medicines,
                                onToggle: (item) => toggleItem(item, setMedicines),
                                customValue: customMedicine,
                                onCustomChange: setCustomMedicine,
                                onAddCustom: () => addCustom(customMedicine, setMedicines, setCustomMedicine),
                                customPlaceholder: 'Type medicine name...',
                                noLabel: 'No daily meds',
                                yesLabel: 'Yes, add meds',
                                cheerNote: 'Got it — no daily medications.',
                            })}
                        </div>
                    )}

                    {step === 5 && (
                        <div className="space-y-4">
                            <div>
                                <h3 className="text-xl font-black text-slate-800 tracking-tight">
                                    Your classic health card
                                </h3>
                                <p className="text-xs text-slate-500 mt-1">
                                    Clean, private, and ready for every doctor visit. Tap any edit icon to tweak.
                                </p>
                            </div>

                            {/* Classic Editorial Summary Card */}
                            <div className="rounded-2xl border border-[#cde5d5] bg-gradient-to-br from-[#f8fcf9] to-white overflow-hidden shadow-xs">
                                <div className="px-4 py-3.5 bg-[#e7f6ec]/75 border-b border-[#d4ecdc] flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <img
                                            src={persona.src}
                                            alt={persona.label}
                                            className="w-12 h-12 rounded-full object-cover object-top border-2 border-white shadow-xs bg-[#f4fbf6] shrink-0"
                                        />
                                        <div className="min-w-0">
                                            <p className="text-sm font-black text-[#0f3d23] truncate">{fullName}</p>
                                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#15803d]">
                                                {persona.label} · DocLink
                                            </p>
                                        </div>
                                    </div>
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#b2e2c2] text-[10px] font-bold text-[#15803d] shrink-0">
                                        <ShieldCheck className="w-3.5 h-3.5" /> Ready
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:gap-px bg-slate-100">
                                    {summaryRows.map((row) => (
                                        <div
                                            key={row.label}
                                            className="bg-white px-4 py-3 flex items-center justify-between gap-2"
                                        >
                                            <div className="min-w-0">
                                                <span className="block text-[9.5px] font-extrabold uppercase tracking-wider text-slate-400">
                                                    {row.label}
                                                </span>
                                                <span className="block text-xs font-bold text-slate-700 truncate mt-0.5">
                                                    {row.value}
                                                </span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setStep(row.go)}
                                                className="p-1.5 rounded-lg text-slate-400 hover:text-[#15803d] hover:bg-[#e7f6ec] transition-colors shrink-0"
                                                aria-label={`Edit ${row.label}`}
                                            >
                                                <Edit3 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="flex items-center gap-2 rounded-xl bg-[#f2fbf5] border border-[#d6f2df] px-3.5 py-2.5 text-xs text-[#14532d] font-medium">
                                <Lock className="w-3.5 h-3.5 shrink-0 text-[#15803d]" />
                                Private &amp; encrypted — only shared with doctors you choose.
                            </div>
                        </div>
                    )}
                </div>

                {/* Classic Balanced Footer */}
                <div className="px-5 sm:px-7 py-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between gap-3">
                    <button
                        type="button"
                        disabled={saving}
                        onClick={() => (step > 1 ? setStep(step - 1) : onClose?.())}
                        className="inline-flex items-center gap-1 px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors disabled:opacity-50"
                    >
                        {step > 1 && <ChevronLeft className="w-4 h-4" />}
                        {step > 1 ? 'Back' : 'Cancel'}
                    </button>

                    <button
                        type="button"
                        disabled={saving}
                        onClick={() => saveProgress(step === STEPS.length ? 'finish' : step + 1)}
                        className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-[#dff5e6] hover:bg-[#cdeed7] border border-[#9fd9b2] text-[#0f3d23] text-xs font-black uppercase tracking-wider transition-all active:scale-95 disabled:opacity-50 shadow-xs"
                    >
                        {saving
                            ? 'Saving...'
                            : step === STEPS.length
                            ? 'Save Health Profile'
                            : 'Continue'}
                        {!saving && step < STEPS.length && <ChevronRight className="w-4 h-4" />}
                    </button>
                </div>
              </div>

              {/* Live sticky full-body standing companion panel — stays locked when questions expand */}
              {(() => {
                const hCm = heightCm ? Math.min(200, Math.max(135, heightCm)) : 170;
                const wKg = weight ? Math.min(130, Math.max(40, Number(weight) || 70)) : 70;
                const scaleY = heightCm ? 0.86 + ((hCm - 135) / 65) * 0.16 : 1;
                const scaleX = weight ? 0.90 + ((wKg - 40) / 90) * 0.20 : 1;
                const rulerPct = heightCm ? Math.round(((hCm - 135) / 65) * 100) : 54;
                const ageBadge = age ? `${age} yrs · ${Number(age) >= 40 ? 'Mature' : 'Young'}` : 'Set age';
                const bmiLabel = bmi && bmi >= 10 && bmi <= 65
                  ? bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Healthy range' : bmi < 30 ? 'Slightly above' : 'High range'
                  : null;
                return (
                  <aside className="hidden lg:flex lg:sticky lg:top-24 lg:self-start lg:w-[320px] xl:w-[340px] h-[540px] shrink-0 bg-[#f4fbf6] rounded-3xl border border-emerald-100/90 shadow-lg shadow-slate-900/[0.04] flex-col justify-between p-4 overflow-hidden">
                    {/* Top live status chips */}
                    <div className="flex items-center justify-between gap-2 z-10">
                      <span className="px-2.5 py-1 rounded-full bg-white border border-[#cde5d5] text-[10px] font-black uppercase tracking-wider text-[#15803d] shadow-xs">
                        {persona.label}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[10px] font-bold text-slate-600 transition-all">
                        {ageBadge}
                      </span>
                    </div>

                    {/* Standing character stage with vertical height ruler */}
                    <div className="relative flex-1 min-h-0 flex items-end justify-center my-2 px-5">
                      {/* Vertical height ruler */}
                      <div className="absolute left-1 top-6 bottom-3 flex flex-col items-center justify-between pointer-events-none">
                        <span className="text-[9px] font-bold text-slate-400">6&apos;6&quot;</span>
                        <div className="relative flex-1 w-[2px] bg-emerald-200/80 my-1 rounded-full">
                          <span
                            className="absolute left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#16a34a] border-2 border-white shadow-xs transition-all duration-500"
                            style={{ bottom: `${rulerPct}%` }}
                          />
                        </div>
                        <span className="text-[9px] font-bold text-slate-400">4&apos;5&quot;</span>
                      </div>

                      <div className="w-full h-full flex items-end justify-center overflow-hidden rounded-2xl">
                        <img
                          key={persona.standing}
                          src={persona.standing}
                          alt={persona.label}
                          style={{
                            transform: `scaleX(${scaleX.toFixed(3)}) scaleY(${scaleY.toFixed(3)})`,
                            transformOrigin: 'bottom center',
                          }}
                          className="max-h-[410px] w-auto object-contain object-bottom rounded-2xl dl-fade-in select-none transition-transform duration-500 ease-out"
                        />
                      </div>
                    </div>

                    {/* Bottom live metrics bar (updates smoothly with height/weight/age) */}
                    <div className="rounded-2xl bg-white border border-[#d6ecdd] px-3 py-2.5 shadow-xs space-y-1.5 z-10">
                      <div className="grid grid-cols-3 divide-x divide-slate-100 text-center">
                        <div className="px-1">
                          <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-400">Age</span>
                          <span className="block text-xs font-black text-slate-700 tabular-nums">{age ? `${age}` : '—'}</span>
                        </div>
                        <div className="px-1">
                          <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-400">Height</span>
                          <span className="block text-xs font-black text-slate-700 tabular-nums">{heightCm ? `${feet || 0}'${inches || 0}"` : '—'}</span>
                        </div>
                        <div className="px-1">
                          <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-400">Weight</span>
                          <span className="block text-xs font-black text-slate-700 tabular-nums">{weight ? `${weight} kg` : '—'}</span>
                        </div>
                      </div>
                      {bmiLabel && (
                        <div className="flex items-center justify-between pt-1.5 border-t border-slate-100 text-[10px]">
                          <span className="font-semibold text-slate-500">BMI {bmi}</span>
                          <span className="font-bold text-[#15803d] bg-[#e7f6ec] px-2 py-0.5 rounded-full">{bmiLabel}</span>
                        </div>
                      )}
                    </div>
                  </aside>
                );
              })()}
            </div>

            <style>{`
                .dl-fade-in { animation: dlFadeIn .28s ease-out both; }
                @keyframes dlFadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
            `}</style>
        </div>
    );
}
