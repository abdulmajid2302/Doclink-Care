import React from 'react';
import ReactDOM from 'react-dom';
import {
    X, Download, CheckCircle, Calendar, Clock,
    User, Banknote, Shield, Building2, MapPin
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import logoSrc from '../../assets/logo.png';
import { useTranslation } from '../../contexts/TranslationContext';

const translations = {
    en: {
        platform: "Healthcare Platform",
        officialReceipt: "Official Receipt",
        confirmed: "Confirmed",
        patient: "Patient",
        physician: "Physician",
        date: "Date",
        time: "Time",
        clinic: "Clinic",
        consultationFee: "Consultation Fee",
        serviceFee: "DocLink Service",
        free: "Free",
        total: "Total",
        downloadPDF: "Download PDF Receipt",
        digitallySecured: "DocLink Healthcare • Digitally Secured",
        dr: "Dr.",
        rs: "Rs.",
        pkr: "PKR",
        pending: "Pending"
    },
    ur: {
        platform: "صحت کی دیکھ بھال کا پلیٹ فارم",
        officialReceipt: "سرکاری رسید",
        confirmed: "تصدیق شدہ",
        patient: "مریض",
        physician: "معالج / ڈاکٹر",
        date: "تاریخ",
        time: "وقت",
        clinic: "کلینک",
        consultationFee: "مشارتی فیس",
        serviceFee: "ڈاک لنک سروس",
        free: "مفت",
        total: "کل رقم",
        downloadPDF: "پی ڈی ایف رسید ڈاؤن لوڈ کریں",
        digitallySecured: "ڈاک لنک ہیلتھ کیئر • ڈیجیٹل طور پر محفوظ",
        dr: "ڈاکٹر",
        rs: "روپے",
        pkr: "روپے",
        pending: "زیر التوا"
    },
    sd: {
        platform: "صحت جي سنڀال جو پليٽ فارم",
        officialReceipt: "سرڪاري رسيد",
        confirmed: "تصديق ٿيل",
        patient: "مريض",
        physician: "ڊاڪٽر / طبيب",
        date: "تاريخ",
        time: "وقت",
        clinic: "ڪلينيڪ",
        consultationFee: "چيڪ اپ فيس",
        serviceFee: "ڊاڪ لنڪ سروس",
        free: "مفت",
        total: "ڪل رقم",
        downloadPDF: "رسيڊ ڊائون لوڊ ڪريو",
        digitallySecured: "ڊاڪ لنڪ هيلٿ ڪيئر • ڊيجيٽل طور محفوظ",
        dr: "ڊاڪٽر",
        rs: "روپيا",
        pkr: "روپيا",
        pending: "انتظار ۾"
    }
};

const AppointmentReceipt = ({ isOpen, onClose, appointment }) => {
    const { language: lang } = useTranslation();
    const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
    const t = translations[activeLang];
    const isRTL = activeLang === 'ur' || activeLang === 'sd';
    const isUrdu = activeLang === 'ur';
    const isSindhi = activeLang === 'sd';
    const isLocal = isUrdu || isSindhi;

    if (!isOpen || !appointment) return null;

    const receiptId = (appointment._id || 'N/A').slice(-8).toUpperCase();
    const rawDate = appointment.appointmentDate || appointment.preferredDate;
    const dateStr = rawDate
        ? new Date(rawDate).toLocaleDateString(isLocal ? (isUrdu ? 'ur-PK' : 'sd-PK') : 'en-GB', { day: '2-digit', month: 'long', year: 'numeric' })
        : t.pending;
    const timeStr = appointment.appointmentTime || appointment.preferredTime || t.pending;
    const patientName = appointment.patientName || (isLocal ? (isUrdu ? 'مریض' : 'مريض') : 'Valued Patient');
    const patientEmail = appointment.patientEmail || '';
    const rawDocName = appointment.doctorName || (isLocal ? (isUrdu ? 'ڈاکٹر' : 'ڊاڪٽر') : 'Doctor');
    const doctorDisplayName = rawDocName.replace(/^(Dr\.?\s*)+/i, '').trim();
    const specialization = appointment.specialization || (isLocal ? (isUrdu ? 'جنرل میڈیسن' : 'جنرل ميڊيسن') : 'General Medicine');
    const clinicName = appointment.clinicName || (isLocal ? (isUrdu ? 'میڈیکل سینٹر' : 'ميڊيڪل سينٽر') : 'Medical Center');
    const city = appointment.city || '';
    const fee = Number(appointment.consultationFee) || 0;
    const issuedAt = new Date().toLocaleDateString(isLocal ? (isUrdu ? 'ur-PK' : 'sd-PK') : 'en-GB', { day: '2-digit', month: 'long', year: 'numeric' });

    // ─── PDF Generator ────────────────────────────────────────────────
    const handleDownloadPDF = () => {
        const img = new Image();
        img.src = logoSrc;
        img.onload = () => {
            generatePDF(img);
        };
        img.onerror = () => {
            generatePDF(null); // fallback: text only
        };
    };

    const generatePDF = (logoImg) => {
        const doc = new jsPDF({ unit: 'mm', format: 'a4' });
        const W = doc.internal.pageSize.getWidth();   // 210
        const H = doc.internal.pageSize.getHeight();  // 297
        const ML = 18; // left margin
        const MR = W - 18; // right margin

        // ─── helper ───
        const line = (x1, y, x2, w = 0.25, r = 180, g = 180, b = 180) => {
            doc.setDrawColor(r, g, b);
            doc.setLineWidth(w);
            doc.line(x1, y, x2, y);
        };
        const labelText = (text, x, y) => {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.5);
            doc.setTextColor(140, 140, 140);
            doc.text(text.toUpperCase(), x, y);
        };
        const valText = (text, x, y, size = 9, align = 'left') => {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(size);
            doc.setTextColor(20, 20, 20);
            doc.text(String(text), x, y, { align });
        };
        const normalText = (text, x, y, size = 8, color = 80) => {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(size);
            doc.setTextColor(color, color, color);
            doc.text(String(text), x, y);
        };

        // PDF content is kept in English for standard compatibility
        doc.setFillColor(255, 255, 255);
        doc.rect(0, 0, W, 52, 'F');
        doc.setFillColor(15, 15, 15);
        doc.rect(0, 0, W, 3, 'F');

        if (logoImg) {
            const aspectRatio = logoImg.width / logoImg.height;
            const logoH = 12;
            const logoW = logoH * aspectRatio;
            doc.addImage(logoImg, 'PNG', ML, 9, logoW, logoH);
        } else {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(18);
            doc.setTextColor(15, 15, 15);
            doc.text('DocLink', ML, 19);
        }

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(120, 120, 120);
        doc.text('Healthcare Platform', ML, 26);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(16);
        doc.setTextColor(15, 15, 15);
        doc.text('OFFICIAL RECEIPT', MR, 16, { align: 'right' });

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(100, 100, 100);
        doc.text(`Receipt No.  #${receiptId}`, MR, 24, { align: 'right' });
        doc.text(`Issued:  ${new Date().toLocaleDateString('en-GB')}`, MR, 30, { align: 'right' });

        doc.setFillColor(15, 15, 15);
        doc.roundedRect(MR - 30, 33, 30, 8, 2, 2, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(255, 255, 255);
        doc.text('✓  CONFIRMED', MR - 15, 38.5, { align: 'center' });

        doc.setFillColor(15, 15, 15);
        doc.rect(0, 52, W, 0.8, 'F');

        let y = 65;
        labelText('Patient', ML, y);
        labelText('Consulting Physician', W / 2 + 5, y);

        y += 6;
        valText(patientName.toUpperCase(), ML, y, 11);
        valText(`Dr. ${doctorDisplayName}`.toUpperCase(), W / 2 + 5, y, 11);

        y += 5;
        if (patientEmail) normalText(patientEmail, ML, y, 7.5);
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7.5);
        doc.setTextColor(110, 110, 110);
        doc.text(specialization, W / 2 + 5, y);

        y += 10;
        line(ML, y, MR, 0.25, 200, 200, 200);

        y += 12;
        doc.setFillColor(248, 248, 248);
        doc.roundedRect(ML, y - 4, W - ML * 2, 38, 2.5, 2.5, 'F');
        doc.setDrawColor(215, 215, 215);
        doc.setLineWidth(0.3);
        doc.roundedRect(ML, y - 4, W - ML * 2, 38, 2.5, 2.5, 'S');

        const col1 = ML + 7;
        const col2 = W / 2 - 2;
        const col3 = W / 2 + 18;

        labelText('Date of Session', col1, y + 3);
        labelText('Time', col2, y + 3);
        labelText('Duration', col3, y + 3);

        y += 10;
        const engDate = rawDate ? new Date(rawDate).toLocaleDateString('en-GB') : 'Pending';
        valText(engDate, col1, y, 10);
        valText(timeStr, col2, y, 10);
        valText('30 mins', col3, y, 10);

        y += 12;
        labelText('Clinic / Medical Center', col1, y);
        labelText('City', col2, y);

        y += 6;
        valText(clinicName, col1, y, 9);
        valText(city || '—', col2, y, 9);

        y += 14;
        labelText('Billing Summary', ML, y);
        y += 4;
        line(ML, y, MR, 0.25, 200, 200, 200);

        y += 8;
        normalText('Consultation Fee', ML, y, 9);
        valText(`PKR ${fee.toLocaleString()}`, MR, y, 9, 'right');

        y += 8;
        normalText('DocLink Booking Service', ML, y, 9);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(80, 80, 80);
        doc.text('FREE', MR, y, { align: 'right' });

        y += 10;
        line(ML, y - 2, MR, 0.6, 15, 15, 15);
        y += 4;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.setTextColor(15, 15, 15);
        doc.text('TOTAL AMOUNT', ML, y);
        doc.setFontSize(15);
        doc.text(`Rs. ${fee.toLocaleString()}`, MR, y, { align: 'right' });

        y += 10;
        line(ML, y, MR, 0.4, 15, 15, 15);
        y += 16;

        doc.setFillColor(248, 248, 248);
        doc.roundedRect(ML, y - 4, W - ML * 2, 20, 2, 2, 'F');
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7.5);
        doc.setTextColor(100, 100, 100);
        doc.text('This is an official, digitally generated receipt issued by DocLink.', W / 2, y + 5, { align: 'center' });
        doc.text('Confirmed booking request — No physical signature required.', W / 2, y + 11, { align: 'center' });

        doc.setFillColor(15, 15, 15);
        doc.rect(0, H - 14, W, 14, 'F');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(200, 200, 200);
        doc.text('DocLink Healthcare Platform  •  Secured Digital Record', W / 2, H - 7.5, { align: 'center' });
        doc.setTextColor(140, 140, 140);
        doc.text(`Receipt ID: #${receiptId}`, W / 2, H - 3.5, { align: 'center' });

        doc.save(`DocLink-Receipt-${receiptId}.pdf`);
    };

    return ReactDOM.createPortal(
        <div className={`fixed inset-0 z-[100000] flex items-center justify-center p-4 ${isLocal ? 'local-font' : ''}`} dir={isRTL ? 'rtl' : 'ltr'}>
            <style dangerouslySetInnerHTML={{ __html: `.local-font { font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', 'Noto Sans Sindhi', Tahoma, sans-serif; }` }} />
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300" onClick={onClose} />

            <div className="bg-white dark:bg-slate-950 w-full max-w-md rounded-[2.5rem] shadow-2xl relative overflow-hidden border border-slate-100 dark:border-slate-800 animate-in zoom-in-95 duration-500 flex flex-col max-h-[92vh]">

                {/* ── Header ── */}
                <div className={`bg-white dark:bg-slate-900 border-b-4 border-slate-900 dark:border-white px-7 pt-6 pb-5 shrink-0 flex justify-between items-start ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                        <img src={logoSrc} alt="DocLink" className="h-10 w-auto object-contain grayscale" />
                        <div className={isRTL ? 'text-right' : 'text-left'}>
                            <p className="text-slate-500 text-[9px] font-bold uppercase tracking-[0.15em]">{t.platform}</p>
                            <p className="text-slate-900 dark:text-white text-[8px] font-black uppercase tracking-widest mt-0.5">{t.officialReceipt}</p>
                        </div>
                    </div>
                    <div className={isRTL ? 'text-left' : 'text-right'}>
                        <p className="text-slate-900 dark:text-white font-black text-[10px]">#{receiptId}</p>
                        <div className={`mt-2 inline-flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 px-2.5 py-1 rounded-full ${isRTL ? 'flex-row-reverse' : ''}`}>
                            <CheckCircle className="w-3 h-3 text-slate-600 dark:text-slate-400" />
                            <span className="text-[8px] font-black uppercase tracking-widest">{t.confirmed}</span>
                        </div>
                    </div>
                    <button onClick={onClose} className={`absolute top-5 ${isRTL ? 'left-5' : 'right-5'} w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-400 flex items-center justify-center transition-all`}>
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* ── Scrollable content ── */}
                <div className="flex-1 overflow-y-auto no-scrollbar px-7 py-5 space-y-5">

                    {/* Patient / Doctor row */}
                    <div className={`grid grid-cols-2 gap-4 ${isRTL ? 'text-right' : 'text-left'}`}>
                        <div className={isRTL ? 'border-r-2 border-slate-50 pr-4' : ''}>
                            <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest mb-1.5">{t.patient}</p>
                            <div className={`flex items-start gap-1.5 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                <User className="w-3 h-3 text-slate-400 mt-0.5 shrink-0" />
                                <div>
                                    <p className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase leading-tight">{patientName}</p>
                                    {patientEmail && <p className="text-[9px] text-slate-500 mt-0.5 truncate" dir="ltr">{patientEmail}</p>}
                                </div>
                            </div>
                        </div>
                        <div className={isRTL ? 'text-left' : 'text-right'}>
                            <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest mb-1.5">{t.physician}</p>
                            <div className={`flex items-start gap-1.5 ${isRTL ? 'justify-start' : 'justify-end'}`}>
                                <div className={isRTL ? 'text-left' : 'text-right'}>
                                    <p className="text-xs font-black text-[#38b6ff] uppercase leading-tight">
                                        {isRTL ? `${doctorDisplayName} ${t.dr}` : `${t.dr} ${doctorDisplayName}`}
                                    </p>
                                    <p className="text-[9px] text-slate-500 mt-0.5 italic">{specialization}</p>
                                </div>
                                <Shield className="w-3 h-3 text-[#38b6ff] mt-0.5 shrink-0" />
                            </div>
                        </div>
                    </div>

                    {/* Session details */}
                    <div className="grid grid-cols-2 gap-2.5">
                        {[
                            { icon: <Calendar className="w-3 h-3 text-slate-500" />, label: t.date, value: dateStr },
                            { icon: <Clock className="w-3 h-3 text-slate-500" />, label: t.time, value: timeStr },
                        ].map(item => (
                            <div key={item.label} className={`p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800 ${isRTL ? 'text-right' : ''}`}>
                                <div className={`flex items-center gap-1.5 mb-1.5 ${isRTL ? 'flex-row-reverse' : ''}`}>{item.icon}<span className="text-[7px] font-black text-slate-400 uppercase tracking-widest">{item.label}</span></div>
                                <p className="text-xs font-black text-slate-800 dark:text-slate-100 leading-tight" dir={item.label === t.date ? undefined : 'ltr'}>{item.value}</p>
                            </div>
                        ))}
                        <div className={`col-span-2 p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800 ${isRTL ? 'text-right' : ''}`}>
                            <div className={`flex items-center gap-1.5 mb-1.5 ${isRTL ? 'flex-row-reverse' : ''}`}><Building2 className="w-3 h-3 text-slate-500" /><span className="text-[7px] font-black text-slate-400 uppercase tracking-widest">{t.clinic}</span></div>
                            <p className="text-xs font-black text-slate-800 dark:text-slate-100">{clinicName}</p>
                            {city && <div className={`flex items-center gap-1 mt-0.5 ${isRTL ? 'flex-row-reverse' : ''}`}><MapPin className="w-2.5 h-2.5 text-slate-400" /><p className="text-[9px] text-slate-500 uppercase tracking-widest">{city}</p></div>}
                        </div>
                    </div>

                    {/* Financial summary */}
                    <div className="border-t border-dashed border-slate-200 dark:border-slate-700 pt-4 space-y-2">
                        <div className={`flex justify-between items-center ${isRTL ? 'flex-row-reverse' : ''}`}>
                            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">{t.consultationFee}</span>
                            <span className="text-xs font-black text-slate-800 dark:text-slate-100" dir="ltr">{fee.toLocaleString()} {t.pkr}</span>
                        </div>
                        <div className={`flex justify-between items-center ${isRTL ? 'flex-row-reverse' : ''}`}>
                            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">{t.serviceFee}</span>
                            <span className="text-xs font-black text-emerald-500">{t.free}</span>
                        </div>
                        <div className={`flex justify-between items-center pt-3 border-t border-slate-200 dark:border-slate-700 ${isRTL ? 'flex-row-reverse' : ''}`}>
                            <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                <div className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                                    <Banknote className="w-3 h-3 text-slate-600 dark:text-slate-300" />
                                </div>
                                <span className="text-sm font-black text-slate-900 dark:text-white uppercase">{t.total}</span>
                            </div>
                            <span className="text-xl font-black text-slate-900 dark:text-white" dir="ltr">{t.rs} {fee.toLocaleString()}</span>
                        </div>
                    </div>
                </div>

                {/* ── Download button ── */}
                <div className="px-7 py-5 border-t border-slate-100 dark:border-slate-800 shrink-0">
                    <button
                        onClick={handleDownloadPDF}
                        className={`w-full py-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-[0.98] transition-all ${isRTL ? 'flex-row-reverse' : ''}`}
                    >
                        <Download className="w-4 h-4" />
                        {t.downloadPDF}
                    </button>
                    <p className={`text-[8px] font-bold text-slate-400 uppercase tracking-[0.3em] text-center mt-3`}>
                        {t.digitallySecured}
                    </p>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default AppointmentReceipt;
