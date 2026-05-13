import { useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import api from '../../utils/api';
import { useTranslation } from '../../contexts/TranslationContext';

const translations = {
  en: {
    title: "Request Submitted",
    defaultMessage: "Your information has been sent to the admin team for review.",
    approvedRedirect: "Your account has been approved! Please login to continue.",
    rejectedMessage: "Your account has been rejected.",
    notifyText: (email) => `We will notify you once your account is approved. ${email ? `Status updates will be sent to ${email}.` : ''}`,
    checkingStatus: "Checking approval status...",
    checkStatusBtn: "Check Status / Login",
    backHomeBtn: "Back to Home"
  },
  ur: {
    title: "درخواست جمع کر دی گئی",
    defaultMessage: "آپ کی معلومات نظر ثانی کے لیے ایڈمن ٹیم کو بھیج دی گئی ہیں۔",
    approvedRedirect: "آپ کا اکاؤنٹ منظور ہو گیا ہے! براہ کرم جاری رکھنے کے لیے لاگ ان کریں۔",
    rejectedMessage: "آپ کا اکاؤنٹ مسترد کر دیا گیا ہے۔",
    notifyText: (email) => `آپ کا اکاؤنٹ منظور ہونے کے بعد ہم آپ کو مطلع کریں گے۔ ${email ? `اسٹیٹس کی اپ ڈیٹس ${email} پر بھیجی جائیں گی۔` : ''}`,
    checkingStatus: "منظوری کی حیثیت چیک کی جا رہی ہے...",
    checkStatusBtn: "اسٹیٹس چیک کریں / لاگ ان کریں",
    backHomeBtn: "ہوم پیج پر واپس جائیں"
  },
  sd: {
    title: "درخواست جمع ڪئي وئي",
    defaultMessage: "توهان جي معلومات نظر ثاني لاءِ ايڊمن ٽيم کي موڪلي وئي آهي.",
    approvedRedirect: "توهان جو اڪائونٽ منظور ٿي ويو آهي! مهرباني ڪري جاري رکڻ لاءِ لاگ ان ٿيو.",
    rejectedMessage: "توهان جو اڪائونٽ رد ڪيو ويو آهي.",
    notifyText: (email) => `توهان جو اڪائونٽ منظور ٿيڻ بعد اسان توهان کي اطلاع ڏينداسين. ${email ? `اسٽيٽس اپڊيٽس ${email} تي موڪليون وينديون.` : ''}`,
    checkingStatus: "منظوري جي حيثيت چيڪ ڪئي پئي وڃي...",
    checkStatusBtn: "اسٽيٽس چيڪ ڪريو / لاگ ان ٿيو",
    backHomeBtn: "هوم پيج ڏانهن واپس"
  }
};

const DoctorPending = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { language } = useTranslation();
  const activeLang = translations[language] ? language : 'en';
  const t = translations[activeLang];

  const email = location.state?.email;
  const message = location.state?.message || t.defaultMessage;
  const [checkingStatus, setCheckingStatus] = useState(false);

  useEffect(() => {
    const doctorData = localStorage.getItem('doctorData');
    if (doctorData) {
      try {
        const data = JSON.parse(doctorData);
        if (data.isApproved && data.verificationStatus === 'approved') {
          navigate('/doctor/home');
          return;
        }
      } catch (err) {
        // Ignore
      }
    }
  }, [navigate]);

  useEffect(() => {
    if (!email) return;

    const checkApprovalStatus = async () => {
      try {
        setCheckingStatus(true);
        const response = await api(`/api/doctor/check-status?email=${encodeURIComponent(email)}`);

        if (response.success && response.data) {
          const data = response.data;

          if (data.isApproved && data.verificationStatus === 'approved') {
            navigate('/doctor/login', {
              state: {
                message: t.approvedRedirect,
                approved: true
              }
            });
            return;
          } else if (data.verificationStatus === 'rejected') {
            navigate('/doctor/rejected', {
              state: {
                message: t.rejectedMessage,
                rejectionReason: data.rejectionReason
              }
            });
            return;
          }
        }
      } catch (error) {
        console.error('Error checking status:', error);
      } finally {
        setCheckingStatus(false);
      }
    };

    checkApprovalStatus();
    const interval = setInterval(checkApprovalStatus, 10000);
    return () => clearInterval(interval);
  }, [email, navigate, t.approvedRedirect, t.rejectedMessage]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-950 px-4 transition-colors duration-300">
      <div className="bg-white dark:bg-slate-900 shadow-lg rounded-xl p-8 max-w-lg w-full text-center border border-gray-200 dark:border-slate-800">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100 mb-2">
          {t.title}
        </h1>
        <p className="text-gray-600 dark:text-slate-400 mb-4">
          {message}
        </p>
        <div className="flex items-center justify-center mb-6">
          <div className="w-12 h-12 border-4 border-[#38b6ff] border-t-transparent rounded-full animate-spin" />
        </div>
        <p className="text-sm text-gray-700 dark:text-slate-300">
          {t.notifyText(email)}
        </p>
        {checkingStatus && (
          <p className="text-xs text-gray-500 dark:text-slate-500 mt-2">
            {t.checkingStatus}
          </p>
        )}
        <div className="mt-6 flex flex-col gap-2">
          <button
            onClick={() => navigate('/doctor/login')}
            className="px-6 py-3 bg-[#38b6ff] text-white rounded-lg font-medium hover:bg-[#2ea3e6] transition"
          >
            {t.checkStatusBtn}
          </button>
          <button
            onClick={() => navigate('/role-selection')}
            className="px-6 py-2 text-gray-600 dark:text-slate-500 hover:text-gray-800 dark:hover:text-slate-300 underline"
          >
            {t.backHomeBtn}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DoctorPending;

