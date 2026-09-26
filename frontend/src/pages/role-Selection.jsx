import React from "react";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Stethoscope, User, ChevronLeft } from "lucide-react";
import { useTranslation } from "../contexts/TranslationContext";

const translations = {
  en: {
    continueAs: "Continue as",
    selectRole: "Select your professional role to proceed",
    doctor: "Doctor",
    doctorDesc: "Access your medical dashboard & management portal",
    patient: "Patient",
    patientDesc: "Book appointments & connect with specialists"
  },
  ur: {
    continueAs: "آگے بڑھیں بحیثیت",
    selectRole: "آگے بڑھنے کے لیے اپنا پیشہ ورانہ کردار منتخب کریں",
    doctor: "ڈاکٹر",
    doctorDesc: "اپنے میڈیکل ڈیش بورڈ اور مینجمنٹ پورٹل تک رسائی حاصل کریں",
    patient: "مریض",
    patientDesc: "اپوائنٹمنٹس بک کریں اور ماہرین سے رابطہ کریں",
  },
  sd: {
    continueAs: "اڳتي وڌو بغير",
    selectRole: "اڳتي وڌڻ لاءِ پنهنجو پيشيور ڪردار چونڊيو",
    doctor: "ڊاڪٽر",
    doctorDesc: "پنهنجي ميڊيڪل ڊيش بورڊ ۽ مينيجمينٽ پورٽل تائين رسائي حاصل ڪريو",
    patient: "مريض",
    patientDesc: "اپائنٽمينٽ بڪ ڪريو ۽ ماهرن سان رابطو ڪريو",
  }
};

const RoleSelectionPage = () => {
  const navigate = useNavigate();
  const { language: lang } = useTranslation();
  const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
  const t = translations[activeLang];
  const isRTL = activeLang === 'ur' || activeLang === 'sd';

  // If doctor already logged in, skip role selection
  useEffect(() => {
    const doctorData = localStorage.getItem("doctorData");
    if (doctorData) {
      navigate("/doctor/home", { replace: true });
    }
  }, [navigate]);
  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 px-4 relative transition-colors duration-300">
      {/* Back Icon */}
      <div className="absolute top-5 left-5">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 transition text-[#0f172a] dark:text-slate-200"
        >
          <ChevronLeft size={26} />
        </button>
      </div>



      {/* Center Content */}
      <div className={`min-h-screen flex items-center justify-center ${isRTL ? 'local-font' : ''}`} dir={isRTL ? 'rtl' : 'ltr'}>
        <style dangerouslySetInnerHTML={{ __html: `.local-font { font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', 'Noto Sans Sindhi', Tahoma, sans-serif; }` }} />
        <div className="w-full max-w-3xl text-center">
          {/* Heading */}
          <h1 className="text-4xl md:text-5xl font-black text-[#0f172a] dark:text-slate-100 mb-3 tracking-tighter">
            {t.continueAs}
          </h1>
          <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-12">
            {t.selectRole}
          </p>

          {/* Cards */}
          <div className="flex flex-col gap-6">

            {/* Doctor Card — BRAND ACCENTED */}
            <div
              onClick={() => navigate("/doctor/login")}
              className={`group cursor-pointer bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-100 dark:border-slate-800 hover:border-[#7ed957] shadow-sm hover:shadow-2xl hover:shadow-green-100/10 transition-all duration-500 p-8 flex items-center gap-6 ${isRTL ? 'flex-row-reverse' : ''}`}
            >
              <div className="w-16 h-16 rounded-2xl bg-[#7ed957]/10 group-hover:bg-[#7ed957] flex items-center justify-center transition-all duration-500">
                <Stethoscope className="text-[#7ed957] group-hover:text-white transition-colors duration-500" size={32} />
              </div>

              <div className={isRTL ? 'text-right' : 'text-left'}>
                <h2 className="text-2xl font-black text-[#0f172a] dark:text-slate-200 tracking-tight">
                  {t.doctor}
                </h2>
                <p className="text-slate-500 dark:text-slate-500 font-medium text-sm mt-1">
                  {t.doctorDesc}
                </p>
              </div>
            </div>

            {/* Patient Card — BRAND ACCENTED */}
            <div
              onClick={() => navigate("/patient")}
              className={`group cursor-pointer bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-100 dark:border-slate-800 hover:border-[#38b6ff] shadow-sm hover:shadow-2xl hover:shadow-blue-100/10 transition-all duration-500 p-8 flex items-center gap-6 ${isRTL ? 'flex-row-reverse' : ''}`}
            >
              <div className="w-16 h-16 rounded-2xl bg-[#38b6ff]/10 group-hover:bg-[#38b6ff] flex items-center justify-center transition-all duration-500">
                <User className="text-[#38b6ff] group-hover:text-white transition-colors duration-500" size={32} />
              </div>

              <div className={isRTL ? 'text-right' : 'text-left'}>
                <h2 className="text-2xl font-black text-[#0f172a] dark:text-slate-200 tracking-tight">
                  {t.patient}
                </h2>
                <p className="text-slate-500 dark:text-slate-500 font-medium text-sm mt-1">
                  {t.patientDesc}
                </p>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default RoleSelectionPage;
