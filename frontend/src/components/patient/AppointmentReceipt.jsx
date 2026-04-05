import React from 'react';
import ReactDOM from 'react-dom';
import {
    X, Download, CheckCircle, Calendar, Clock,
    User, Banknote, Shield, Building2, MapPin
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import logoSrc from '../../assets/logo.png';

const AppointmentReceipt = ({ isOpen, onClose, appointment }) => {
    if (!isOpen || !appointment) return null;

    const receiptId = (appointment._id || 'N/A').slice(-8).toUpperCase();
    const rawDate = appointment.appointmentDate || appointment.preferredDate;
    const dateStr = rawDate
        ? new Date(rawDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })
        : 'Pending';
    const timeStr = appointment.appointmentTime || appointment.preferredTime || 'Pending';
    const patientName = appointment.patientName || 'Valued Patient';
    const patientEmail = appointment.patientEmail || '';
    const rawDocName = appointment.doctorName || 'Doctor';
    const doctorDisplayName = rawDocName.replace(/^(Dr\.?\s*)+/i, '').trim();
    const specialization = appointment.specialization || 'General Medicine';
    const clinicName = appointment.clinicName || 'Medical Center';
    const city = appointment.city || '';
    const fee = Number(appointment.consultationFee) || 0;
    const issuedAt = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });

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
        const label = (text, x, y) => {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.5);
            doc.setTextColor(140, 140, 140);
            doc.text(text.toUpperCase(), x, y);
        };
        const value = (text, x, y, size = 9, align = 'left') => {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(size);
            doc.setTextColor(20, 20, 20);
            doc.text(String(text), x, y, { align });
        };
        const normal = (text, x, y, size = 8, color = 80) => {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(size);
            doc.setTextColor(color, color, color);
            doc.text(String(text), x, y);
        };

        // ═══════════════════════════════════════════════════
        // HEADER BAND — clean white with thick black top border
        // ═══════════════════════════════════════════════════
        doc.setFillColor(255, 255, 255);
        doc.rect(0, 0, W, 52, 'F');

        // top accent stripe (3mm thick black)
        doc.setFillColor(15, 15, 15);
        doc.rect(0, 0, W, 3, 'F');

        // ── Logo image (top-left) ──
        if (logoImg) {
            // Draw logo image — maintain aspect ratio in a 26×12 bounding box
            const aspectRatio = logoImg.width / logoImg.height;
            const logoH = 12;
            const logoW = logoH * aspectRatio;
            doc.addImage(logoImg, 'PNG', ML, 9, logoW, logoH);
        } else {
            // Text fallback
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(18);
            doc.setTextColor(15, 15, 15);
            doc.text('DocLink', ML, 19);
        }

        // ── Healthcare sub-label ──
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(120, 120, 120);
        doc.text('Healthcare Platform', ML, 26);

        // ── Right column: receipt identity ──
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(16);
        doc.setTextColor(15, 15, 15);
        doc.text('OFFICIAL RECEIPT', MR, 16, { align: 'right' });

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(100, 100, 100);
        doc.text(`Receipt No.  #${receiptId}`, MR, 24, { align: 'right' });
        doc.text(`Issued:  ${issuedAt}`, MR, 30, { align: 'right' });

        // Confirmed badge (right-aligned)
        doc.setFillColor(15, 15, 15);
        doc.roundedRect(MR - 30, 33, 30, 8, 2, 2, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(255, 255, 255);
        doc.text('✓  CONFIRMED', MR - 15, 38.5, { align: 'center' });

        // Full-width separator
        doc.setFillColor(15, 15, 15);
        doc.rect(0, 52, W, 0.8, 'F');

        let y = 65;

        // ═══════════════════════════════════════════════════
        // SECTION A — Parties
        // ═══════════════════════════════════════════════════
        label('Patient', ML, y);
        label('Consulting Physician', W / 2 + 5, y);

        y += 6;
        value(patientName.toUpperCase(), ML, y, 11);
        value(`Dr. ${doctorDisplayName}`.toUpperCase(), W / 2 + 5, y, 11);

        y += 5;
        if (patientEmail) {
            normal(patientEmail, ML, y, 7.5);
        }
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7.5);
        doc.setTextColor(110, 110, 110);
        doc.text(specialization, W / 2 + 5, y);

        y += 10;
        line(ML, y, MR, 0.25, 200, 200, 200);

        y += 12;

        // ═══════════════════════════════════════════════════
        // SECTION B — Session Details (shaded box)
        // ═══════════════════════════════════════════════════
        doc.setFillColor(248, 248, 248);
        doc.roundedRect(ML, y - 4, W - ML * 2, 38, 2.5, 2.5, 'F');
        doc.setDrawColor(215, 215, 215);
        doc.setLineWidth(0.3);
        doc.roundedRect(ML, y - 4, W - ML * 2, 38, 2.5, 2.5, 'S');

        const col1 = ML + 7;
        const col2 = W / 2 - 2;
        const col3 = W / 2 + 18;

        label('Date of Session', col1, y + 3);
        label('Time', col2, y + 3);
        label('Duration', col3, y + 3);

        y += 10;
        value(dateStr, col1, y, 10);
        value(timeStr, col2, y, 10);
        value('30 mins', col3, y, 10);

        y += 12;
        label('Clinic / Medical Center', col1, y);
        label('City', col2, y);

        y += 6;
        value(clinicName, col1, y, 9);
        value(city || '—', col2, y, 9);

        y += 14;

        // ═══════════════════════════════════════════════════
        // SECTION C — Financial Table
        // ═══════════════════════════════════════════════════
        label('Billing Summary', ML, y);
        y += 4;
        line(ML, y, MR, 0.25, 200, 200, 200);

        // Row 1
        y += 8;
        normal('Consultation Fee', ML, y, 9);
        value(`PKR ${fee.toLocaleString()}`, MR, y, 9, 'right');

        // Row 2
        y += 8;
        normal('DocLink Booking Service', ML, y, 9);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(80, 80, 80);
        doc.text('FREE', MR, y, { align: 'right' });

        y += 10;

        // Total row — bold double line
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

        // ═══════════════════════════════════════════════════
        // SECTION D — Declaration
        // ═══════════════════════════════════════════════════
        doc.setFillColor(248, 248, 248);
        doc.roundedRect(ML, y - 4, W - ML * 2, 20, 2, 2, 'F');

        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7.5);
        doc.setTextColor(100, 100, 100);
        const declaration = 'This is an official, digitally generated receipt issued by DocLink Healthcare Platform.';
        const declaration2 = 'It confirms a booking request accepted by the physician and does not require a physical signature.';
        doc.text(declaration, W / 2, y + 5, { align: 'center' });
        doc.text(declaration2, W / 2, y + 11, { align: 'center' });

        y += 30;

        // ═══════════════════════════════════════════════════
        // FOOTER
        // ═══════════════════════════════════════════════════
        // Bottom stripe
        doc.setFillColor(15, 15, 15);
        doc.rect(0, H - 14, W, 14, 'F');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(200, 200, 200);
        doc.text('DocLink Healthcare Platform  •  Secured Digital Record  •  Generated Automatically', W / 2, H - 7.5, { align: 'center' });
        doc.setTextColor(140, 140, 140);
        doc.text(`Receipt ID: #${receiptId}  •  ${issuedAt}`, W / 2, H - 3.5, { align: 'center' });

        doc.save(`DocLink-Receipt-${receiptId}.pdf`);
    };

    // ─── On-screen modal ────────────────────────────────────────────
    return ReactDOM.createPortal(
        <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300" onClick={onClose} />

            <div className="bg-white dark:bg-slate-950 w-full max-w-md rounded-[2.5rem] shadow-2xl relative overflow-hidden border border-slate-100 dark:border-slate-800 animate-in zoom-in-95 duration-500 flex flex-col max-h-[92vh]">

                {/* ── Header ── */}
                <div className="bg-white dark:bg-slate-900 border-b-4 border-slate-900 dark:border-white px-7 pt-6 pb-5 shrink-0 flex justify-between items-start">
                    <div className="flex items-center gap-3">
                        <img src={logoSrc} alt="DocLink" className="h-10 w-auto object-contain grayscale" />
                        <div>
                            <p className="text-slate-500 text-[9px] font-bold uppercase tracking-[0.15em]">Healthcare Platform</p>
                            <p className="text-slate-900 dark:text-white text-[8px] font-black uppercase tracking-widest mt-0.5">Official Receipt</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-slate-900 dark:text-white font-black text-[10px]">#{receiptId}</p>
                        <div className="mt-2 inline-flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 px-2.5 py-1 rounded-full">
                            <CheckCircle className="w-3 h-3 text-slate-600 dark:text-slate-400" />
                            <span className="text-[8px] font-black uppercase tracking-widest">Confirmed</span>
                        </div>
                    </div>
                    <button onClick={onClose} className="absolute top-5 right-5 w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-400 flex items-center justify-center transition-all">
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* ── Scrollable content ── */}
                <div className="flex-1 overflow-y-auto no-scrollbar px-7 py-5 space-y-5">

                    {/* Patient / Doctor row */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Patient</p>
                            <div className="flex items-start gap-1.5">
                                <User className="w-3 h-3 text-slate-400 mt-0.5 shrink-0" />
                                <div>
                                    <p className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase leading-tight">{patientName}</p>
                                    {patientEmail && <p className="text-[9px] text-slate-500 mt-0.5 truncate">{patientEmail}</p>}
                                </div>
                            </div>
                        </div>
                        <div className="text-right">
                            <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Physician</p>
                            <div className="flex items-start gap-1.5 justify-end">
                                <div>
                                    <p className="text-xs font-black text-[#38b6ff] uppercase leading-tight">Dr. {doctorDisplayName}</p>
                                    <p className="text-[9px] text-slate-500 mt-0.5 italic">{specialization}</p>
                                </div>
                                <Shield className="w-3 h-3 text-[#38b6ff] mt-0.5 shrink-0" />
                            </div>
                        </div>
                    </div>

                    {/* Session details */}
                    <div className="grid grid-cols-2 gap-2.5">
                        {[
                            { icon: <Calendar className="w-3 h-3 text-slate-500" />, label: 'Date', value: dateStr },
                            { icon: <Clock className="w-3 h-3 text-slate-500" />, label: 'Time', value: timeStr },
                        ].map(item => (
                            <div key={item.label} className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                                <div className="flex items-center gap-1.5 mb-1.5">{item.icon}<span className="text-[7px] font-black text-slate-400 uppercase tracking-widest">{item.label}</span></div>
                                <p className="text-xs font-black text-slate-800 dark:text-slate-100 leading-tight">{item.value}</p>
                            </div>
                        ))}
                        <div className="col-span-2 p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                            <div className="flex items-center gap-1.5 mb-1.5"><Building2 className="w-3 h-3 text-slate-500" /><span className="text-[7px] font-black text-slate-400 uppercase tracking-widest">Clinic</span></div>
                            <p className="text-xs font-black text-slate-800 dark:text-slate-100">{clinicName}</p>
                            {city && <div className="flex items-center gap-1 mt-0.5"><MapPin className="w-2.5 h-2.5 text-slate-400" /><p className="text-[9px] text-slate-500 uppercase tracking-widest">{city}</p></div>}
                        </div>
                    </div>

                    {/* Financial summary */}
                    <div className="border-t border-dashed border-slate-200 dark:border-slate-700 pt-4 space-y-2">
                        <div className="flex justify-between items-center">
                            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Consultation Fee</span>
                            <span className="text-xs font-black text-slate-800 dark:text-slate-100">PKR {fee.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">DocLink Service</span>
                            <span className="text-xs font-black text-emerald-500">Free</span>
                        </div>
                        <div className="flex justify-between items-center pt-3 border-t border-slate-200 dark:border-slate-700">
                            <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                                    <Banknote className="w-3 h-3 text-slate-600 dark:text-slate-300" />
                                </div>
                                <span className="text-sm font-black text-slate-900 dark:text-white uppercase">Total</span>
                            </div>
                            <span className="text-xl font-black text-slate-900 dark:text-white">Rs. {fee.toLocaleString()}</span>
                        </div>
                    </div>
                </div>

                {/* ── Download button ── */}
                <div className="px-7 py-5 border-t border-slate-100 dark:border-slate-800 shrink-0">
                    <button
                        onClick={handleDownloadPDF}
                        className="w-full py-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-[0.98] transition-all"
                    >
                        <Download className="w-4 h-4" />
                        Download PDF Receipt
                    </button>
                    <p className="text-[8px] font-bold text-slate-400 uppercase tracking-[0.3em] text-center mt-3">
                        DocLink Healthcare • Digitally Secured
                    </p>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default AppointmentReceipt;
