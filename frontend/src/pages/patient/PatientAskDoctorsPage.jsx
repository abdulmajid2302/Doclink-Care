import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Users } from 'lucide-react';
import PatientQuestionBoard from '../../components/patient/PatientQuestionBoard';
import { useT } from '../../i18n/useT';
import LanguageSelector from '../../components/common/LanguageSelector';

/**
 * Ask All Doctors — a page of its own. One question goes to every verified
 * doctor; answers arrive here as doctors reply. The patient's identity stays
 * hidden.
 */
const PatientAskDoctorsPage = () => {
    const { t } = useT();
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
            <header className="sticky top-14 sm:top-16 lg:top-0 z-20 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-b border-slate-100 dark:border-slate-800">
                <div className="max-w-4xl mx-auto px-4 h-16 flex items-center gap-3">
                    <button
                        onClick={() => navigate('/patient')}
                        className="p-2 -ml-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600"
                        aria-label={t('Back to home')}
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div className="min-w-0">
                        <h1 className="text-lg font-black text-slate-900 dark:text-white tracking-tight uppercase leading-tight">{t('Ask All Doctors')}</h1>
                        <p className="text-[10px] font-black uppercase tracking-widest text-[#7ed957] flex items-center gap-1">
                            <Users className="w-3 h-3" /> {t('One question · every verified doctor')}
                            <ShieldCheck className="w-3 h-3 ml-1" /> {t('Identity hidden')}
                        </p>
                    </div>
                    <div className="ml-auto shrink-0">
                        <LanguageSelector />
                    </div>
                </div>
            </header>
            <div className="max-w-4xl mx-auto px-4 py-5 h-[calc(100dvh-64px-8rem)] sm:h-[calc(100dvh-64px-8.5rem)] lg:h-[calc(100vh-64px)]">
                <PatientQuestionBoard embedded isOpen onClose={() => navigate('/patient')} />
            </div>
        </div>
    );
};

export default PatientAskDoctorsPage;
