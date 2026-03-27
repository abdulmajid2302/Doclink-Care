import React, { useState, useRef, useEffect } from 'react';
import { Camera, Moon, Sun, User } from 'lucide-react';
import { useTheme } from '../../../contexts/ThemeContext';
import api, { API_URL } from '../../../utils/api';
import { compressImage } from '../../../utils/imageCompression';
import toast from 'react-hot-toast';

const PatientProfileTab = ({ patient, setPatient, patientData }) => {
    const PAKISTANI_CITIES = [
        'Karachi', 'Lahore', 'Faisalabad', 'Rawalpindi', 'Gujranwala',
        'Peshawar', 'Multan', 'Hyderabad', 'Islamabad', 'Quetta',
        'Bahawalpur', 'Sargodha', 'Sialkot', 'Sukkur', 'Larkana',
        'Sheikhupura', 'Rahim Yar Khan', 'Jhang', 'Dera Ghazi Khan',
        'Gujrat', 'Sahiwal', 'Wah Cantt', 'Mardan', 'Kasur'
    ];
    const { isDark, toggleTheme } = useTheme();
    const fileInputRef = useRef(null);

    const [patientEdit, setPatientEdit] = useState({ ...patient });
    const [saving, setSaving] = useState(false);
    const [showPreviewModal, setShowPreviewModal] = useState(false);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [selectedFile, setSelectedFile] = useState(null);
    const [uploading, setUploading] = useState(false);

    const getProfileImageUrl = (url) => {
        if (!url) return null;
        if (url.startsWith('http')) return url;
        const baseUrl = (API_URL || 'http://localhost:5000').replace(/\/$/, "");
        return `${baseUrl}/${url.replace(/\\/g, '/').replace(/^\//, '')}`;
    };

    // Update local edit state when patient prop updates (e.g. from initial fetch)
    useEffect(() => {
        setPatientEdit({ ...patient });
    }, [patient]);

    const handleUpdateProfile = async (e) => {
        if (e) e.preventDefault();
        setSaving(true);
        try {
            const res = await api('/api/patient/profile', {
                method: 'PUT',
                body: JSON.stringify({
                    name: patientEdit.name,
                    phone: patientEdit.phone.startsWith('+92') ? patientEdit.phone : '+92' + patientEdit.phone,
                    city: patientEdit.location,
                    gender: patientEdit.gender,
                    bloodGroup: patientEdit.bloodGroup
                })
            });
            if (res.success) {
                setPatient({ ...patientEdit });
                toast.success("Profile saved successfully!");
                setSaving(false);
            }
        } catch (err) {
            toast.error(err.message);
            setSaving(false);
        }
    };
    const handleImageSelect = async (e) => {
        const file = e.target.files?.[0];
        if (file) {
            // Compress image (WhatsApp style: max 1024px, 0.7 quality)
            try {
                const compressedFile = await compressImage(file, {
                    maxWidth: 1024,
                    maxHeight: 1024,
                    quality: 0.7
                });

                setPreviewUrl(URL.createObjectURL(compressedFile));
                setSelectedFile(compressedFile);
                setShowPreviewModal(true);
            } catch (error) {
                console.error('Compression error:', error);
                toast.error("Failed to process image");
            }
        }
    };

    return (
        <>
            <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
                <div className="bg-white dark:bg-slate-900 rounded-3xl md:rounded-[3rem] p-6 md:p-12 shadow-xl border border-slate-50 dark:border-slate-800 max-w-4xl mx-auto">
                    <div className="text-center mb-10">
                        <div className="relative inline-block mb-6">
                            {patient.profilePic && !patient.profilePic.includes('dicebear') ? (
                                <img
                                    src={getProfileImageUrl(patient.profilePic)}
                                    alt="Profile"
                                    className="w-24 h-24 md:w-32 md:h-32 rounded-full object-cover border-4 border-slate-50 shadow-lg bg-white"
                                />
                            ) : (
                                <div className="w-24 h-24 md:w-32 md:h-32 rounded-full border-4 border-slate-50 shadow-lg flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-50">
                                    <User className="w-12 h-12 md:w-16 md:h-16 text-blue-200" />
                                </div>
                            )}
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="absolute bottom-0 right-0 p-3 bg-blue-500 text-white rounded-full hover:bg-blue-600 transition-all shadow-md"
                            >
                                <Camera className="w-5 h-5" />
                            </button>
                            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageSelect} />
                        </div>
                        <h2 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight">{patient.name}</h2>
                        <p className="text-xs md:text-sm text-slate-400 font-bold">{patientData?.email}</p>
                    </div>

                    <div className="space-y-6">
                        <button
                            onClick={handleUpdateProfile}
                            disabled={saving}
                            className="w-full py-4 md:py-5 bg-gradient-to-r from-[#38b6ff] to-[#0f172a] text-white rounded-xl md:rounded-2xl font-black uppercase tracking-widest hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg text-xs md:text-base mb-4"
                        >
                            {saving ? 'Saving...' : 'Save Profile Changes'}
                        </button>

                        <div>
                            <label className="block text-sm font-black text-slate-700 dark:text-slate-300 uppercase tracking-wide mb-2 ml-2">Full Name</label>
                            <input
                                type="text"
                                value={patientEdit.name}
                                onChange={(e) => setPatientEdit({ ...patientEdit, name: e.target.value })}
                                className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900 mb-2"
                            />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <div className="flex">
                                    <div className="inline-flex items-center px-4 py-4 bg-slate-50 dark:bg-slate-800 border border-r-0 border-slate-100 dark:border-slate-700 rounded-l-2xl text-slate-400 font-black text-xs">
                                        +92
                                    </div>
                                    <input
                                        type="tel"
                                        value={patientEdit.phone?.replace(/^\+92/, '') || ''}
                                        onChange={(e) => setPatientEdit({ ...patientEdit, phone: e.target.value })}
                                        maxLength="11"
                                        className="flex-1 px-6 py-4 bg-slate-50 dark:bg-slate-800 rounded-r-2xl font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900"
                                        placeholder="03XXXXXXXXX"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-black text-slate-700 dark:text-slate-300 uppercase tracking-wide mb-2 ml-2">City / Location</label>
                                <input
                                    type="text"
                                    list="pakistani-cities"
                                    value={patientEdit.location}
                                    onChange={(e) => setPatientEdit({ ...patientEdit, location: e.target.value })}
                                    className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900"
                                    placeholder="Enter your city"
                                />
                                <datalist id="pakistani-cities">
                                    {PAKISTANI_CITIES.map(city => (
                                        <option key={city} value={city} />
                                    ))}
                                </datalist>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-black text-slate-700 dark:text-slate-300 uppercase tracking-wide mb-2 ml-2">Gender</label>
                                <select
                                    value={patientEdit.gender}
                                    onChange={(e) => setPatientEdit({ ...patientEdit, gender: e.target.value })}
                                    className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900"
                                >
                                    <option value="male">Male</option>
                                    <option value="female">Female</option>
                                    <option value="other">Other</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-black text-slate-700 dark:text-slate-300 uppercase tracking-wide mb-2 ml-2">Blood Type</label>
                                <select
                                    value={patientEdit.bloodGroup}
                                    onChange={(e) => setPatientEdit({ ...patientEdit, bloodGroup: e.target.value })}
                                    className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900"
                                >
                                    <option value="" disabled>Select Blood Type</option>
                                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => <option key={bg} value={bg}>{bg}</option>)}
                                </select>
                            </div>
                        </div>

                        {/* Appearance Settings Section */}
                        <div className="mt-12 pt-8 border-t border-slate-100 dark:border-slate-800">
                            <h3 className="text-xl font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight mb-6">Appearance</h3>
                            <div className="flex items-center justify-between p-4 md:p-6 bg-slate-50 dark:bg-slate-800 rounded-2xl md:rounded-3xl border border-slate-100 dark:border-slate-700">
                                <div className="flex items-center gap-3 md:gap-4">
                                    <div className={`w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl flex items-center justify-center ${isDark ? 'bg-blue-500/20 text-blue-400' : 'bg-yellow-100 text-yellow-600'}`}>
                                        {isDark ? <Moon className="w-5 h-5 md:w-6 md:h-6" /> : <Sun className="w-5 h-5 md:w-6 md:h-6" />}
                                    </div>
                                    <div>
                                        <p className="text-sm md:text-base font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight">Theme Mode</p>
                                        <p className="text-[9px] md:text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest">
                                            {isDark ? 'Dark' : 'Light'} Mode
                                        </p>
                                    </div>
                                </div>
                                <button
                                    onClick={toggleTheme}
                                    className={`relative inline-flex h-9 w-16 items-center rounded-full transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900 ${isDark ? 'bg-blue-600' : 'bg-slate-200'
                                        }`}
                                >
                                    <span
                                        className={`inline-block h-7 w-7 transform rounded-full bg-white shadow-lg transition-transform duration-300 ${isDark ? 'translate-x-8' : 'translate-x-1'
                                            }`}
                                    />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* MODALS */}
            {
                showPreviewModal && (
                    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center z-[9999] p-6">
                        <div className="bg-white rounded-[4rem] shadow-2xl max-w-lg w-full overflow-hidden p-12 space-y-12">
                            <div className="text-center space-y-4">
                                <h2 className="text-4xl font-black text-slate-900 tracking-tighter italic uppercase">Photo Preview</h2>
                                <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Looks good? Confirm to update your profile photo.</p>
                            </div>
                            <div className="flex justify-center">
                                <img src={previewUrl} className="h-64 w-64 rounded-[3.5rem] object-cover ring-[12px] ring-slate-50 shadow-2xl" alt="" />
                            </div>
                            <div className="flex gap-4">
                                <button
                                    onClick={() => setShowPreviewModal(false)}
                                    className="flex-1 py-6 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-[2rem] font-black text-[11px] uppercase tracking-widest hover:bg-slate-200 dark:hover:bg-slate-700 transition-all border border-slate-200 dark:border-slate-700"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={async () => {
                                        setUploading(true);
                                        const fd = new FormData();
                                        fd.append('profileImage', selectedFile);
                                        try {
                                            const res = await api('/api/patient/profile/upload-image', { method: 'POST', body: fd });
                                            if (res.success) {
                                                const newImg = res.data.profileImage.startsWith('http') ? res.data.profileImage : `${API_URL.replace(/\/$/, "")}/${res.data.profileImage.replace(/\\/g, '/').replace(/^\//, '')}`;

                                                setPatient(prev => ({ ...prev, profilePic: newImg }));

                                                // Update LocalStorage to reflect changes globally
                                                const stored = JSON.parse(localStorage.getItem('patientData') || '{}');
                                                localStorage.setItem('patientData', JSON.stringify({ ...stored, profilePic: newImg }));

                                                setShowPreviewModal(false);
                                                toast.success("Profile photo updated!");
                                            }
                                        } catch (err) { toast.error(err.message); }
                                        setUploading(false);
                                    }}
                                    className="flex-[2] py-6 bg-gradient-to-r from-[#38b6ff] to-[#0f172a] text-white rounded-[2rem] font-black text-[11px] uppercase tracking-widest hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-blue-500/20"
                                >
                                    {uploading ? 'Updating...' : 'Update Photo'}
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }
        </>
    );
};

export default PatientProfileTab;
