import { useState } from 'react';
import { ChevronLeft, ChevronRight, Check, User, Lightbulb, HeartPulse, Sparkles, Lock } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { getErrorMessage } from '../../utils/toastMessages';
import api from '../../utils/api';
import { useTranslation } from '../../contexts/TranslationContext';
import HealthPassportCard from './HealthPassportCard';
import HealthGuardian from './HealthGuardian';

/**
 * Health Passport — the friendly sign-in questionnaire, as a full page.
 *
 * Reached with `#basics` (or the passport's "Edit details" / "Complete
 * now"), never as a floating modal: the sidebar and the bottom tab bar
 * stay in place, so the questionnaire reads as one more destination in the
 * dashboard rather than something laid on top of it.
 *
 * Proper order: gender → age → height → weight → optional blood group →
 * existing illnesses → allergies → daily medicines → review. Every answer
 * may be an estimate ("a guess is fine"), and every step is saved to the
 * patient record as soon as it is confirmed, so nothing is ever lost —
 * the answers already reach the doctor with every appointment. A live
 * passport card next to the questions stamps each answer in as it is
 * given, and finishing flips the document to VALID with a verified seal.
 */
const TOTAL_STEPS = 9;

const GENDERS = [
    { id: 'male', key: 'male' },
    { id: 'female', key: 'female' },
    { id: 'other', key: 'other' },
];

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const CONDITIONS = [
    { id: 'None', key: 'condNone' },
    { id: 'Diabetes', key: 'condDiabetes' },
    { id: 'Blood pressure', key: 'condBp' },
    { id: 'Asthma', key: 'condAsthma' },
    { id: 'Heart problem', key: 'condHeart' },
    { id: 'Thyroid', key: 'condThyroid' },
    { id: 'Kidney problem', key: 'condKidney' },
    { id: 'Other', key: 'condOther' },
];

const ALLERGIES = [
    { id: 'None', key: 'allergyNone' },
    { id: 'Food', key: 'allergyFood' },
    { id: 'Medicine', key: 'allergyMedicine' },
    { id: 'Dust', key: 'allergyDust' },
    { id: 'Other', key: 'allergyOther' },
];

const MEDICINES = [
    { id: 'None', key: 'medNone' },
    { id: 'Diabetes', key: 'medDiabetes' },
    { id: 'Blood pressure', key: 'medBp' },
    { id: 'Thyroid', key: 'medThyroid' },
    { id: 'Heart', key: 'medHeart' },
    { id: 'Asthma', key: 'medAsthma' },
    { id: 'Other', key: 'medOther' },
];

// Confetti pieces for the finish screen — brand colors, no dependencies.
const CONFETTI = Array.from({ length: 28 }, (_, i) => ({
    left: (i * 3.7 + (i % 5) * 4) % 100,
    delay: (i % 7) * 0.13,
    duration: 1.5 + (i % 5) * 0.35,
    color: ['#7ed957', '#38b6ff', '#ffffff', '#fbbf24'][i % 4],
    size: 6 + (i % 4) * 3,
}));

const readList = (v) => (Array.isArray(v) && v.length ? v : []);

const translations = {
    en: {
        title: "Let's build your Health Passport",
        subtitle: '{x} quick questions. Your doctor sees this before every visit. Not sure? A guess is fine.',
        trustNote: 'Private — only your doctor can see your answers',
        stepOf: 'Question {x} of {y}',
        q1: 'What is your gender?',
        help1: 'Doctors check some medicines by gender.',
        q2: 'How old are you?',
        help2: 'Age helps your doctor choose the right dose.',
        q3: 'How tall are you?',
        help3: 'Part of your basic health picture.',
        q4: 'How much do you weigh?',
        help4: 'Helps calculate safe medicine doses.',
        q5: 'What is your blood group?',
        help5: 'Optional — add it if you know it. It can save time in an emergency.',
        dontKnow: "I don't know",
        q6: 'Do you have any illness?',
        help6: 'Tell us any illness you already have. Choose None if you are healthy.',
        q7: 'Do you have any allergies?',
        help7: 'Anything that causes itching, swelling or trouble breathing — food, medicine or dust.',
        q8: 'Do you take any medicine every day?',
        help8: 'Like sugar or blood-pressure tablets. Choose None if you take nothing.',
        q9: 'Your Health Passport',
        help9: 'Check your answers — this becomes your medical record for every appointment.',
        male: 'Male', female: 'Female', other: 'Other',
        years: 'years',
        feet: 'Feet', inches: 'Inches',
        kg: 'kg',
        estimateHint: "Don't know exactly? Your best guess is fine.",
        condNone: 'None', condDiabetes: 'Diabetes', condBp: 'Blood pressure',
        condAsthma: 'Asthma', condHeart: 'Heart problem', condThyroid: 'Thyroid',
        condKidney: 'Kidney problem', condOther: 'Other',
        allergyNone: 'None', allergyFood: 'Food', allergyMedicine: 'Medicine',
        allergyDust: 'Dust', allergyOther: 'Other',
        medNone: 'None', medDiabetes: 'Diabetes', medBp: 'Blood pressure',
        medThyroid: 'Thyroid', medHeart: 'Heart', medAsthma: 'Asthma', medOther: 'Other',
        back: 'Back', next: 'Continue', save: 'Save to Health Passport', saving: 'Saving...',
        later: 'Maybe later', edit: 'Edit', notSet: 'Not set',
        optional: 'Optional',
        rGender: 'Gender', rAge: 'Age', rHeight: 'Height', rWeight: 'Weight',
        rBlood: 'Blood group', rIllness: 'Conditions',
        rAllergies: 'Allergies', rMedicines: 'Medicines',
        passportFor: 'For',
        passportNote: 'Seen by your doctor at every visit',
        celebrateTitle: 'Your Health Passport is ready!',
        celebrateSub: 'Your doctor will see these answers before every visit — that helps them treat you better.',
        done: 'Get started',
        savedToast: 'Saved! Your health record is ready.',
        errGender: 'Please choose one option',
        errAge: 'Please enter your age — a guess is fine',
        errHeight: 'Please enter your height',
        errWeight: 'Please enter your weight',
        errIllness: 'Please choose one option (or None)',
        errPickOne: 'Please choose one option (or None)',
        errSave: 'Could not save. Please try again.',
    },
    ur: {
        title: 'آپ کا ہیلتھ پاسپورٹ بنائیں',
        subtitle: '{x} آسان سوال۔ ہر ملاقات سے پہلے ڈاکٹر یہ دیکھتا ہے۔ نہ پتہ ہو تو اندازہ لگائیں۔',
        trustNote: 'خفیہ — آپ کے جواب صرف آپ کا ڈاکٹر دیکھتا ہے',
        stepOf: 'سوال {x} میں سے {y}',
        q1: 'آپ کی جنس کیا ہے؟',
        help1: 'کچھ ادویات جنس کے حساب سے ہوتی ہیں۔',
        q2: 'آپ کتنے سال کے ہیں؟',
        help2: 'عمر سے ڈاکٹر صحیح خوراک طے کرتا ہے۔',
        q3: 'آپ کتنے اونچے ہیں؟',
        help3: 'آپ کی بنیادی صحت کی تصویر کا حصہ۔',
        q4: 'آپ کی وزن کیا ہے؟',
        help4: 'امن دوز حساب کرنے میں مدد ہے۔',
        q5: 'آپ کا بلڈ گروپ کیا ہے؟',
        help5: 'اختیاری — اگر پتہ ہو تو لکھیں۔ ایمرجنسی میں وقت بچتا ہے۔',
        dontKnow: 'مجھے نہیں پتہ',
        q6: 'کیا آپ کو کوئی بیماری ہے؟',
        help6: 'جو بیماری پہلے سے ہے وہ بتائیں۔ صحت مند ہیں تو None منتخب کریں۔',
        q7: 'کیا آپ کو کوئی الرجی ہے؟',
        help7: 'کچھ ایسا جس سے خارش، سوژن یا سانس میں دقت ہو — کھانا، دوا یا گرد۔',
        q8: 'کیا آپ روزانہ کوئی دوا لیتے ہیں؟',
        help8: 'جیسے شوگر یا بلڈ پریشر کی گولیاں۔ کوئی نہیں لیتے تو None منتخب کریں۔',
        q9: 'آپ کا ہیلتھ پاسپورٹ',
        help9: 'اپنے جواب چیک کریں — ہر اپائنٹمنٹ کے ساتھ یہ طبی ریکارڈ بن جائے گا۔',
        male: 'مرد', female: 'عورت', other: 'دیگر',
        years: 'سال',
        feet: 'پاؤں', inches: 'انچ',
        kg: 'کلو',
        estimateHint: 'بالکل نہ پتہ؟ اپنا بہترین اندازہ لکھیں۔',
        condNone: 'کوئی نہیں', condDiabetes: 'شوگر', condBp: 'بلڈ پریشر',
        condAsthma: 'دمہ', condHeart: 'دل کی بیماری', condThyroid: 'تھائیرائڈ',
        condKidney: 'گردے کی بیماری', condOther: 'دوسری',
        allergyNone: 'کوئی نہیں', allergyFood: 'کھانا', allergyMedicine: 'دوا',
        allergyDust: 'گرد', allergyOther: 'دوسری',
        medNone: 'کوئی نہیں', medDiabetes: 'شوگر', medBp: 'بلڈ پریشر',
        medThyroid: 'تھائیرائڈ', medHeart: 'دل', medAsthma: 'دمہ', medOther: 'دوسری',
        back: 'پیچھے', next: 'آگے بڑھیں', save: 'ہیلتھ پاسپورٹ میں محفوظ کریں', saving: 'محفوظ ہو رہا ہے...',
        later: 'بعد میں', edit: 'تبدیل کریں', notSet: 'نہیں لکھا',
        optional: 'اختیاری',
        rGender: 'جنس', rAge: 'عمر', rHeight: 'قد', rWeight: 'وزن',
        rBlood: 'بلڈ گروپ', rIllness: 'بیماریاں',
        rAllergies: 'الرجی', rMedicines: 'ادویات',
        passportFor: 'برائے',
        passportNote: 'ہر ملاقات پر ڈاکٹر دیکھتا ہے',
        celebrateTitle: 'آپ کا ہیلتھ پاسپورٹ تیار ہے!',
        celebrateSub: 'ہر ملاقات سے پہلے ڈاکٹر یہ جواب دیکھے گا — اس سے بہتر علاج ہوتا ہے۔',
        done: 'شروع کریں',
        savedToast: 'محفوظ ہو گیا! آپ کا طبی ریکارڈ تیار ہے۔',
        errGender: 'براہ کرم ایک آپشن منتخب کریں',
        errAge: 'اپنی عمر لکھیں — اندازہ ٹھیک ہے',
        errHeight: 'اپنی قد لکھیں',
        errWeight: 'اپنا وزن لکھیں',
        errIllness: 'براہ کرم ایک آپشن منتخب کریں (یا کوئی نہیں)',
        errPickOne: 'براہ کرم ایک آپشن منتخب کریں (یا کوئی نہیں)',
        errSave: 'محفوظ نہیں ہو سکا۔ دوبارہ کوشش کریں۔',
    },
    sd: {
        title: 'تون اپنو هيلٿ پاسپورٽ بنائين',
        subtitle: '{x} آسان سوال. هر ملاقاتن کان اڳ طبيب اها ڏسو ٿو. نه ٿو ٻڌجن ته اندازو ڪريو.',
        trustNote: 'خفي — توهنجا جواب صرف تهو طبيب ڏسو ٿو',
        stepOf: 'سوال {x} ۾ سان {y}',
        q1: 'توهنجا جنس ڇا آهي؟',
        help1: 'ڪجهه ادويا جنس جي حساب سان ٿون ٿيون.',
        q2: 'توهڻا ڪي سال جا آهيو؟',
        help2: 'عمر مان طبيب صحيح خوراڪ ٺايو ٿو.',
        q3: 'توهڻا ڪيترا اونچا آهيو؟',
        help3: 'توهنجي بنيادي صحت جي تصوير جو حصو.',
        q4: 'توهنجو وزن ڇا آهي؟',
        help4: 'امن ڊوز حساب ڪرڻ ۾ مدد آهي.',
        q5: 'توهنجو بلڊ گروپ ڇا آهي؟',
        help5: 'اختياري — جيڪڏهن ٿو ٻڌجن ته لکهو. ايمرجنسي ۾ وقت بچي وڃي ٿو.',
        dontKnow: 'مان نه ٿو ٻڌا',
        q6: 'ڇا توهان کي ڪا بيماري آهي؟',
        help6: 'جي بيماري اڳي تان آهي اها ٻڌايو. صحتمند آهيو ته None چونڊيو.',
        q7: 'ڇا توهان کي ڪا الرجي آهي؟',
        help7: 'اهو ڪجهه جيڪڏهن کان خارش، سوڙن يا سهڻن ۾ اڏي آهي — خوراڪ، دوا يا ڌج.',
        q8: 'ڇا توهان روزانه ڪا دوا وٺو ٿا؟',
        help8: 'جيئن شوگر يا بلڊ پرشر جون گوليون. ڪا نه وٺو ٿا ته None چونڊيو.',
        q9: 'توهنجو هيلٿ پاسپورٽ',
        help9: 'پنهنجا جواب چيڪ ڪريو — هر اپائينٽمنٽ سان اهو طبي رڪارڊ بنجي وڃي ٿو.',
        male: 'مرد', female: 'عورت', other: 'ٻيو',
        years: 'سال',
        feet: 'پاڻ', inches: 'انچ',
        kg: 'ڪلو',
        estimateHint: 'بالڪل نه ٿو ٻڌجن؟ پنهنجو بهترين اندازو لکهو.',
        condNone: 'ڪا ناهي', condDiabetes: 'شوگر', condBp: 'بلڊ پرشر',
        condAsthma: 'دمه', condHeart: 'دل جي بيماري', condThyroid: 'تھائيرائڊ',
        condKidney: 'گدري جي بيماري', condOther: 'ٻيو',
        allergyNone: 'ڪا ناهي', allergyFood: 'خوراڪ', allergyMedicine: 'دوا',
        allergyDust: 'ڌج', allergyOther: 'ٻيو',
        medNone: 'ڪا ناهي', medDiabetes: 'شوگر', medBp: 'بلڊ پرشر',
        medThyroid: 'تھائيرائڊ', medHeart: 'دل', medAsthma: 'دمه', medOther: 'ٻيو',
        back: 'پاڻي', next: 'آڳي وڃو', save: 'هيلٿ پاسپورٽ ۾ محفوظ ڪريو', saving: 'محفوظ ٿي وڃي رهيو...',
        later: 'ٻٻهون', edit: 'بدلائو', notSet: 'نه لکيل',
        optional: 'اختياري',
        rGender: 'جنس', rAge: 'عمر', rHeight: 'قد', rWeight: 'وزن',
        rBlood: 'بلڊ گروپ', rIllness: 'بيماريون',
        rAllergies: 'الرجي', rMedicines: 'ادويون',
        passportFor: 'ڀاء',
        passportNote: 'هر ملاقات ۾ طبيب ڏسو ٿو',
        celebrateTitle: 'توهنجو هيلٿ پاسپورٽ تيار آهي!',
        celebrateSub: 'هر ملاقاتن کان اڳ طبيب اها جواب ڏسو ٿو — ان سان ڀيتر علاج ٿي ٿو.',
        done: 'شروع ڪريو',
        savedToast: 'محفوظ ٿيو! تهو طبي رڪارڊ تيار آهي.',
        errGender: 'مهرباني ڪري هڪ آپشن چونڊيو',
        errAge: 'پنهنجي عمر لکهو — اندازو ٺيڪ آهي',
        errHeight: 'پنهنجي قد لکهو',
        errWeight: 'پنهنجو وزن لکهو',
        errIllness: 'مهرباني ڪري هڪ آپشن چونڊيو (يا ڪا ناهي)',
        errPickOne: 'مهرباني ڪري هڪ آپشن چونڊيو (يا ڪا ناهي)',
        errSave: 'محفوظ نه ٿو سگهيو. ٻيهر ڪوشش ڪريو.',
    },
};

export default function PatientBasicsPage({ initial, onSaved, onClose }) {
    const { language: lang } = useTranslation();
    const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
    const t = translations[activeLang] || translations.en;
    const isRTL = activeLang === 'ur' || activeLang === 'sd';

    const [step, setStep] = useState(1);
    const [gender, setGender] = useState(GENDERS.some((g) => g.id === initial?.gender) ? initial.gender : '');
    const [age, setAge] = useState(initial?.age || '');
    const [feet, setFeet] = useState('');
    const [inches, setInches] = useState('');
    const [weight, setWeight] = useState(initial?.weightKg || '');
    const [blood, setBlood] = useState(BLOOD_GROUPS.includes(initial?.bloodGroup) ? initial.bloodGroup : '');
    const [conditions, setConditions] = useState(readList(initial?.medicalConditions));
    const [allergies, setAllergies] = useState(readList(initial?.allergies));
    const [medicines, setMedicines] = useState(readList(initial?.currentMedicines));
    const [saving, setSaving] = useState(false);
    const [celebrated, setCelebrated] = useState(false);

    const stepOf = t.stepOf.replace('{x}', step).replace('{y}', TOTAL_STEPS);
    const subtitle = t.subtitle.replace('{x}', TOTAL_STEPS - 1);

    const totalInches = (Number(feet) || 0) * 12 + (Number(inches) || 0);
    const heightCm = feet !== '' || inches !== '' ? Math.round(totalInches * 2.54) : null;

    const validate = () => {
        if (step === 1 && !gender) { toast.error(t.errGender); return false; }
        if (step === 2) {
            const a = Number(age);
            if (age === '' || !Number.isFinite(a) || a < 1 || a > 120) { toast.error(t.errAge); return false; }
        }
        if (step === 3) {
            const f = Number(feet);
            const i = Number(inches === '' ? 0 : inches);
            const ok = feet !== '' && Number.isFinite(f) && f >= 0 && f <= 8
                && Number.isFinite(i) && i >= 0 && i <= 11 && (f > 0 || i > 0);
            if (!ok) { toast.error(t.errHeight); return false; }
        }
        if (step === 4) {
            const w = Number(weight);
            if (weight === '' || !Number.isFinite(w) || w < 1 || w > 400) { toast.error(t.errWeight); return false; }
        }
        // Step 5 (blood group) is optional — never blocks.
        if (step === 6 && conditions.length === 0) { toast.error(t.errIllness); return false; }
        if (step === 7 && allergies.length === 0) { toast.error(t.errPickOne); return false; }
        if (step === 8 && medicines.length === 0) { toast.error(t.errPickOne); return false; }
        return true;
    };

    /** Everything answered so far, pushed to the record after every step. */
    const partialPayload = () => {
        const body = {};
        if (gender) body.gender = gender;
        if (age !== '' && Number(age) >= 1 && Number(age) <= 120) body.age = Number(age);
        if (heightCm) body.heightCm = heightCm;
        if (weight !== '' && Number(weight) >= 1) body.weightKg = Number(weight);
        if (blood) body.bloodGroup = blood;
        if (conditions.length) body.medicalConditions = conditions;
        if (allergies.length) body.allergies = allergies;
        if (medicines.length) body.currentMedicines = medicines;
        return body;
    };

    const putProfile = async (body) => {
        const res = await api('/api/patient/profile', { method: 'PUT', body });
        if (!res.success) throw new Error(res.message || t.errSave);
        return res;
    };

    const save = async () => {
        if (saving) return;
        setSaving(true);
        try {
            await putProfile({
                ...partialPayload(),
                // '' clears — the "I don't know" answer must not leave a
                // stale blood group behind.
                bloodGroup: blood || null,
                basicsCompleted: true,
            });
            toast.success(t.savedToast);
            setCelebrated(true);
        } catch (err) {
            toast.error(getErrorMessage(err) || t.errSave);
        } finally {
            setSaving(false);
        }
    };

    const next = async () => {
        if (saving) return;
        if (!validate()) return;
        if (step === TOTAL_STEPS) { save(); return; }
        setSaving(true);
        try {
            await putProfile(partialPayload());
            setStep(step + 1);
        } catch (err) {
            toast.error(getErrorMessage(err) || t.errSave);
        } finally {
            setSaving(false);
        }
    };

    /** "None" is exclusive in every chip list. */
    const toggleIn = (setter) => (id) => {
        setter((prev) => {
            if (id === 'None') return prev.includes('None') ? [] : ['None'];
            const withoutNone = prev.filter((c) => c !== 'None');
            return withoutNone.includes(id) ? withoutNone.filter((c) => c !== id) : [...withoutNone, id];
        });
    };

    const inputCls = 'w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 focus:border-[#38b6ff] focus:outline-none bg-slate-50 dark:bg-slate-900 px-5 py-4 text-2xl font-black text-center text-slate-800 dark:text-white placeholder:text-slate-300 dark:placeholder:text-slate-600';
    const chipCls = 'px-4 py-3 rounded-xl border-2 text-xs font-black tracking-wide transition-all flex items-center gap-1.5';

    const displayGender = gender ? t[gender === 'male' ? 'male' : gender === 'female' ? 'female' : 'other'] : null;
    const heightDisplay = heightCm ? `${feet || 0}' ${inches || 0}" (${heightCm} cm)` : null;
    const joinList = (list, dictKey) =>
        list.length ? list.map((c) => (c === 'None' ? t.condNone : (dictKey[c] ? t[dictKey[c]] : c))).join(', ') : null;

    const displayConditions = joinList(conditions, Object.fromEntries(CONDITIONS.map((c) => [c.id, c.key])));
    const displayAllergies = joinList(allergies, Object.fromEntries(ALLERGIES.map((c) => [c.id, c.key])));
    const displayMedicines = joinList(medicines, Object.fromEntries(MEDICINES.map((c) => [c.id, c.key])));

    const passportRows = [
        { label: t.rGender, value: displayGender },
        { label: t.rAge, value: age !== '' ? `${age} ${t.years}` : null },
        { label: t.rHeight, value: heightDisplay },
        { label: t.rWeight, value: weight !== '' ? `${weight} ${t.kg}` : null },
        { label: t.rBlood, value: blood || null },
        { label: t.rIllness, value: displayConditions },
        { label: t.rAllergies, value: displayAllergies },
        { label: t.rMedicines, value: displayMedicines },
    ];

    const passportCard = (
        <HealthPassportCard
            name={initial?.name}
            patientId={initial?.patientId}
            rows={passportRows}
            sealed={celebrated}
        />
    );

    const reviewRows = [
        ...passportRows.map((row, i) => ({ ...row, go: i + 1 })),
    ];

    // ---- Celebration screen ----
    if (celebrated) {
        return (
            <div className="w-full" data-testid="patient-basics-page">
                <div className="mx-auto w-full max-w-2xl bg-white dark:bg-slate-950 rounded-[1.75rem] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                    <div className="relative px-8 py-10 text-center overflow-hidden">
                        {CONFETTI.map((c, i) => (
                            <span
                                key={i}
                                className="absolute top-0 rounded-sm pointer-events-none"
                                style={{
                                    left: `${c.left}%`,
                                    width: c.size,
                                    height: c.size * 1.6,
                                    background: c.color,
                                    animation: `dl-confetti-fall ${c.duration}s ${c.delay}s ease-in forwards`,
                                }}
                            />
                        ))}
                        <div className="flex items-center justify-center gap-3.5 mb-5">
                            <div className="animate-[dl-check-pop_0.55s_ease-out]">
                                <HealthGuardian mood="cheer" size={78} />
                            </div>
                            <div className="w-20 h-20 rounded-full bg-[#7ed957] flex items-center justify-center animate-[dl-check-pop_0.55s_ease-out] shadow-lg shadow-[#7ed957]/40">
                                <Check className="w-10 h-10 text-[#123008]" strokeWidth={4} />
                            </div>
                        </div>
                        <h2 className="text-xl font-serif font-black tracking-wide text-slate-800 dark:text-white">{t.celebrateTitle}</h2>
                        <div className="mx-auto mt-3 h-px w-24 bg-[#b8945f]/60" />
                        <p className="mt-2.5 text-xs font-bold text-slate-500 dark:text-slate-400 leading-relaxed max-w-sm mx-auto">
                            {t.celebrateSub}
                        </p>
                        <div className="mt-6 flex justify-center">{passportCard}</div>
                        <button
                            onClick={() => onSaved?.()}
                            className="mt-7 w-full sm:w-auto px-10 py-3.5 rounded-xl bg-[#7ed957] text-[#123008] text-[11px] font-black uppercase tracking-widest hover:brightness-95 active:scale-95 transition-all"
                        >
                            {t.done}
                        </button>
                    </div>
                </div>
                <style>{`
                    @keyframes dl-confetti-fall {
                        0% { transform: translateY(-30px) rotate(0deg); opacity: 1; }
                        100% { transform: translateY(460px) rotate(560deg); opacity: 0; }
                    }
                    @keyframes dl-check-pop {
                        0% { transform: scale(0); }
                        70% { transform: scale(1.15); }
                        100% { transform: scale(1); }
                    }
                `}</style>
            </div>
        );
    }

    const chipList = (items, selected, onToggle) => (
        <div className="flex flex-wrap gap-2.5">
            {items.map((c) => {
                const on = selected.includes(c.id);
                return (
                    <button
                        key={c.id}
                        onClick={() => onToggle(c.id)}
                        className={`${chipCls} ${on
                            ? 'border-[#38b6ff] bg-[#38b6ff]/10 text-[#0b6ea8] dark:text-[#38b6ff]'
                            : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-[#38b6ff]'}`}
                    >
                        {on && <Check className="w-3.5 h-3.5" />}
                        {t[c.key]}
                    </button>
                );
            })}
        </div>
    );

    return (
        <div className="w-full" data-testid="patient-basics-page">
            <div className="w-full bg-white dark:bg-slate-950 rounded-[1.75rem] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col min-h-[70vh]">
                {/* Header */}
                <div className="px-6 pt-6 pb-4">
                    <div className={`flex items-start justify-between gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                        <div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                            <span className="w-11 h-11 rounded-2xl bg-[#7ed957] text-[#123008] flex items-center justify-center shrink-0">
                                <HeartPulse className="w-6 h-6" />
                            </span>
                            <div className={isRTL ? 'text-right' : 'text-left'}>
                                <p className="text-[11px] font-black uppercase tracking-widest text-[#38b6ff]">
                                    {stepOf}
                                    <span className="mx-1.5 text-[#b8945f]">·</span>
                                    <span className="text-[#a08b62] dark:text-[#b8945f]">DL-HP-01</span>
                                </p>
                                <h2 className="text-lg font-serif font-black tracking-wide text-slate-800 dark:text-white leading-tight">{t.title}</h2>
                            </div>
                        </div>
                        <div className={`flex items-center gap-2.5 shrink-0 ${isRTL ? 'flex-row-reverse' : ''}`}>
                            <HealthGuardian mood="think" size={40} animate={false} />
                            <button
                                onClick={onClose}
                                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-black uppercase tracking-widest text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors ${isRTL ? 'flex-row-reverse' : ''}`}
                            >
                                <ChevronLeft className="w-4 h-4" />
                                {t.back}
                            </button>
                        </div>
                    </div>
                    <div className="mt-4 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                            className="h-full rounded-full bg-gradient-to-r from-[#7ed957] to-[#38b6ff] transition-all duration-300"
                            style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
                        />
                    </div>
                    <div className={`mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 ${isRTL ? 'flex-row-reverse' : ''}`}>
                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400">{subtitle}</p>
                        <span className={`flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-[#3aa93f] dark:text-[#7ed957] ${isRTL ? 'flex-row-reverse' : ''}`}>
                            <Lock className="w-3 h-3" />
                            {t.trustNote}
                        </span>
                    </div>
                </div>

                {/* Classic gold double rule */}
                <div className="h-[3px] bg-[#b8945f]" />
                <div className="h-px bg-[#b8945f]/45" />

                {/* Body: questions + live passport */}
                <div className={`flex flex-col lg:flex-row flex-1 ${isRTL ? 'lg:flex-row-reverse' : ''}`}>
                    {/* Questions */}
                    <div className="lg:w-[55%] p-6 sm:p-8">
                        {step === 1 && (
                            <div>
                                <p className="text-base font-black text-slate-800 dark:text-white">{t.q1}</p>
                                <p className="text-xs font-bold text-slate-400 mt-1 mb-4">{t.help1}</p>
                                <div className="grid grid-cols-3 gap-3">
                                    {GENDERS.map((g) => (
                                        <button
                                            key={g.id}
                                            onClick={() => setGender(g.id)}
                                            className={`rounded-2xl border-2 py-5 flex flex-col items-center gap-2 transition-all ${gender === g.id
                                                ? 'border-[#7ed957] bg-[#7ed957]/10'
                                                : 'border-slate-200 dark:border-slate-700 hover:border-[#38b6ff]'}`}
                                        >
                                            <User className={`w-6 h-6 ${gender === g.id ? 'text-[#7ed957]' : 'text-slate-400'}`} />
                                            <span className={`text-xs font-black uppercase tracking-wide ${gender === g.id ? 'text-slate-800 dark:text-white' : 'text-slate-500'}`}>
                                                {t[g.key]}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {step === 2 && (
                            <div>
                                <p className="text-base font-black text-slate-800 dark:text-white">{t.q2}</p>
                                <p className="text-xs font-bold text-slate-400 mt-1 mb-4">{t.help2}</p>
                                <div className="relative max-w-[16rem]">
                                    <input
                                        type="number"
                                        inputMode="numeric"
                                        min={1}
                                        max={120}
                                        value={age}
                                        onChange={(e) => setAge(e.target.value)}
                                        placeholder="25"
                                        className={`${inputCls} pr-20`}
                                        autoFocus
                                    />
                                    <span className={`absolute top-1/2 -translate-y-1/2 text-sm font-black text-slate-400 ${isRTL ? 'left-5' : 'right-5'}`}>
                                        {t.years}
                                    </span>
                                </div>
                                <p className="mt-4 flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">
                                    <Lightbulb className="w-4 h-4 text-[#38b6ff] shrink-0" />
                                    {t.estimateHint}
                                </p>
                            </div>
                        )}

                        {step === 3 && (
                            <div>
                                <p className="text-base font-black text-slate-800 dark:text-white">{t.q3}</p>
                                <p className="text-xs font-bold text-slate-400 mt-1 mb-4">{t.help3}</p>
                                <div className="grid grid-cols-2 gap-3 max-w-[20rem]">
                                    <div>
                                        <input
                                            type="number"
                                            inputMode="numeric"
                                            min={0}
                                            max={8}
                                            value={feet}
                                            onChange={(e) => setFeet(e.target.value)}
                                            placeholder="5"
                                            className={inputCls}
                                            autoFocus
                                        />
                                        <p className="mt-2 text-center text-[11px] font-black uppercase tracking-widest text-slate-400">{t.feet}</p>
                                    </div>
                                    <div>
                                        <input
                                            type="number"
                                            inputMode="numeric"
                                            min={0}
                                            max={11}
                                            value={inches}
                                            onChange={(e) => setInches(e.target.value)}
                                            placeholder="6"
                                            className={inputCls}
                                        />
                                        <p className="mt-2 text-center text-[11px] font-black uppercase tracking-widest text-slate-400">{t.inches}</p>
                                    </div>
                                </div>
                                <p className="mt-4 flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">
                                    <Lightbulb className="w-4 h-4 text-[#38b6ff] shrink-0" />
                                    {t.estimateHint}
                                </p>
                            </div>
                        )}

                        {step === 4 && (
                            <div>
                                <p className="text-base font-black text-slate-800 dark:text-white">{t.q4}</p>
                                <p className="text-xs font-bold text-slate-400 mt-1 mb-4">{t.help4}</p>
                                <div className="relative max-w-[16rem]">
                                    <input
                                        type="number"
                                        inputMode="decimal"
                                        min={1}
                                        max={400}
                                        value={weight}
                                        onChange={(e) => setWeight(e.target.value)}
                                        placeholder="70"
                                        className={`${inputCls} pr-16`}
                                        autoFocus
                                    />
                                    <span className={`absolute top-1/2 -translate-y-1/2 text-sm font-black text-slate-400 ${isRTL ? 'left-5' : 'right-5'}`}>
                                        {t.kg}
                                    </span>
                                </div>
                                <p className="mt-4 flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">
                                    <Lightbulb className="w-4 h-4 text-[#38b6ff] shrink-0" />
                                    {t.estimateHint}
                                </p>
                            </div>
                        )}

                        {step === 5 && (
                            <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                    <p className="text-base font-black text-slate-800 dark:text-white">{t.q5}</p>
                                    <span className="px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/30 text-[#0b6ea8] dark:text-[#38b6ff] text-[9px] font-black uppercase tracking-widest border border-blue-100 dark:border-blue-900/40">
                                        {t.optional}
                                    </span>
                                </div>
                                <p className="text-xs font-bold text-slate-400 mt-1 mb-4">{t.help5}</p>
                                <div className="grid grid-cols-4 gap-2.5 max-w-[22rem]">
                                    {BLOOD_GROUPS.map((bg) => (
                                        <button
                                            key={bg}
                                            onClick={() => setBlood(bg)}
                                            className={`py-3.5 rounded-xl border-2 text-sm font-black transition-all flex items-center justify-center gap-1 ${blood === bg
                                                ? 'border-[#38b6ff] bg-[#38b6ff]/10 text-[#0b6ea8] dark:text-[#38b6ff]'
                                                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#38b6ff]'}`}
                                        >
                                            {blood === bg && <Check className="w-3.5 h-3.5" />}
                                            {bg}
                                        </button>
                                    ))}
                                </div>
                                <button
                                    onClick={() => setBlood('')}
                                    className={`mt-4 px-4 py-2.5 rounded-xl border-2 text-[11px] font-black uppercase tracking-widest transition-all ${!blood
                                        ? 'border-[#7ed957] bg-[#7ed957]/10 text-[#3aa93f] dark:text-[#7ed957]'
                                        : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:border-[#7ed957]'}`}
                                >
                                    <span className="flex items-center gap-1.5">
                                        {!blood && <Check className="w-3.5 h-3.5" />}
                                        {t.dontKnow}
                                    </span>
                                </button>
                            </div>
                        )}

                        {step === 6 && (
                            <div>
                                <p className="text-base font-black text-slate-800 dark:text-white">{t.q6}</p>
                                <p className="text-xs font-bold text-slate-400 mt-1 mb-4">{t.help6}</p>
                                {chipList(CONDITIONS, conditions, toggleIn(setConditions))}
                            </div>
                        )}

                        {step === 7 && (
                            <div>
                                <p className="text-base font-black text-slate-800 dark:text-white">{t.q7}</p>
                                <p className="text-xs font-bold text-slate-400 mt-1 mb-4">{t.help7}</p>
                                {chipList(ALLERGIES, allergies, toggleIn(setAllergies))}
                            </div>
                        )}

                        {step === 8 && (
                            <div>
                                <p className="text-base font-black text-slate-800 dark:text-white">{t.q8}</p>
                                <p className="text-xs font-bold text-slate-400 mt-1 mb-4">{t.help8}</p>
                                {chipList(MEDICINES, medicines, toggleIn(setMedicines))}
                            </div>
                        )}

                        {step === 9 && (
                            <div>
                                <p className="text-base font-black text-slate-800 dark:text-white">{t.q9}</p>
                                <p className="text-xs font-bold text-slate-400 mt-1 mb-4">{t.help9}</p>
                                <div className="rounded-2xl border-2 border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
                                    {reviewRows.map((row) => (
                                        <div key={row.label} className="flex items-center justify-between gap-3 px-4 py-3">
                                            <div className="min-w-0">
                                                <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block">{row.label}</span>
                                                <span className="text-sm font-black text-slate-800 dark:text-white">{row.value || <span className="text-slate-300 dark:text-slate-600">{t.notSet}</span>}</span>
                                            </div>
                                            <button
                                                onClick={() => setStep(row.go)}
                                                className="px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest text-[#0b6ea8] dark:text-[#38b6ff] hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors shrink-0"
                                            >
                                                {t.edit}
                                            </button>
                                        </div>
                                    ))}
                                </div>
                                <p className="mt-4 flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">
                                    <HeartPulse className="w-4 h-4 text-[#7ed957] shrink-0" />
                                    {t.help9}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Live passport */}
                    <div className={`lg:w-[45%] bg-[#f6f2e9] dark:bg-slate-900/40 border-slate-100 dark:border-slate-800 p-6 flex items-start justify-center ${isRTL ? 'lg:border-r' : 'lg:border-l'} border-t lg:border-t-0`}>
                        <div className="w-full max-w-sm lg:sticky lg:top-0">
                            {passportCard}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className={`px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-white dark:bg-slate-950 ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <button
                        onClick={() => (step > 1 ? setStep(step - 1) : onClose?.())}
                        disabled={saving}
                        className={`flex items-center gap-1.5 px-4 py-3 rounded-xl text-[11px] font-black uppercase tracking-widest text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all disabled:opacity-50 ${isRTL ? 'flex-row-reverse' : ''}`}
                    >
                        {step > 1 && <ChevronLeft className="w-4 h-4" />}
                        {step > 1 ? t.back : t.later}
                    </button>
                    <button
                        onClick={next}
                        disabled={saving}
                        className={`flex items-center gap-1.5 px-6 py-3 rounded-xl bg-[#7ed957] text-[#123008] text-[11px] font-black uppercase tracking-widest hover:brightness-95 active:scale-95 transition-all disabled:opacity-60 ${isRTL ? 'flex-row-reverse' : ''}`}
                    >
                        {step === TOTAL_STEPS ? (saving ? t.saving : t.save) : (saving ? t.saving : t.next)}
                        {step < TOTAL_STEPS && !saving && <ChevronRight className="w-4 h-4" />}
                    </button>
                </div>
            </div>
        </div>
    );
}
