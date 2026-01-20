
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import { Search, User } from 'lucide-react';

const DoctorPatients = () => {
    const navigate = useNavigate();
    const [patients, setPatients] = useState([]); // In real app, secure unique list from API
    const [doctor, setDoctor] = useState(null);

    useEffect(() => {
        const doctorData = localStorage.getItem('doctorData');
        if (doctorData) {
            setDoctor(JSON.parse(doctorData));
        }
    }, []);

    return (
        <DoctorDashboardLayout
            activePage="patients"
            onNavigate={(page) => {
                if (page === 'dashboard') navigate('/doctor/home');
                else if (page === 'appointments') navigate('/doctor/appointments');
                else if (page === 'profile') navigate('/doctor/profile');
                else if (page === 'settings') navigate('/doctor/settings');
            }}
            doctor={doctor}
            onLogout={() => {
                localStorage.removeItem('doctorData');
                navigate('/role-selection');
            }}
        >
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-gray-900">My Patients</h1>
                <p className="text-gray-500">View your patient history</p>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center text-gray-500">
                <User className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>Patient list integration coming soon with backend API update.</p>
            </div>
        </DoctorDashboardLayout>
    );
};

export default DoctorPatients;
