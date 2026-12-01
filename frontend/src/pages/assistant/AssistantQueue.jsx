import LiveQueueBoard from '../../components/clinic/LiveQueueBoard';
import { useT } from '../../i18n/useT';

/** Clinic assistant: the live smart queue for today. */
const AssistantQueue = () => {
    const { t } = useT();
    return (
    <div className="space-y-6">
        <div>
            <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white tracking-tight">{t('Live Queue')}</h1>
            <p className="text-sm text-slate-500 font-semibold mt-1">
                {t('Check patients in as they arrive, call the next one with a tap. Patients see their token and wait time on their phone.')}
            </p>
        </div>
        <LiveQueueBoard role="assistant" />
    </div>
);
};

export default AssistantQueue;
