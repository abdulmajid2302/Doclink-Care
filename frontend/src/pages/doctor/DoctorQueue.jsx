import { useEffect, useState } from 'react';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import LiveQueueBoard from '../../components/clinic/LiveQueueBoard';
import api from '../../utils/api';
import { useT } from '../../i18n/useT';

/** Doctor: today's live queue — who is waiting, who is next, start and finish. */
const DoctorQueue = () => {
    const { t } = useT();
    const [doctor, setDoctor] = useState(null);

    useEffect(() => {
        api('/api/doctor/profile')
            .then((res) => setDoctor(res.data || null))
            .catch(() => setDoctor(null));
    }, []);

    const clinics = (doctor?.clinics || [])
        .filter((c) => !c.isDeleted && c.clinicName)
        .map((c) => c.clinicName);

    return (
        <DoctorDashboardLayout activePage="queue" doctor={doctor}>
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white tracking-tight">{t('Live Queue')}</h1>
                    <p className="text-sm text-slate-500 font-semibold mt-1">
                        {t('One line for walk-ins and online bookings. Start a consultation, finish it, and the next patient is told automatically.')}
                    </p>
                </div>
                <LiveQueueBoard role="doctor" clinics={clinics} />
            </div>
        </DoctorDashboardLayout>
    );
};

export default DoctorQueue;
