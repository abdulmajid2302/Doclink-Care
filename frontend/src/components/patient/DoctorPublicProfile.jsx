import React, { useState, useEffect } from 'react';
import {
    X, Star, MapPin, Award, Clock,
    Shield, CheckCircle, Globe, Phone,
    Mail, Briefcase, Activity, Landmark, MessageSquare,
    Calendar, GraduationCap, Stethoscope, Navigation
} from 'lucide-react';
import api from '../../utils/api';
import DoctorAvatar from '../doctor/DoctorAvatar';

const DoctorPublicProfile = ({ isOpen, onClose, doctor, onBook }) => {
    const [reviews, setReviews] = useState([]);
    const [activeTab, setActiveTab] = useState('overview'); // overview, location, reviews

    useEffect(() => {
        if (isOpen && doctor) {
            const fetchReviews = async () => {
                try {
                    const res = await api(`/api/patient/doctors/${doctor._id || doctor.id}/reviews`);
                    if (res.success) setReviews(res.data);
                } catch (e) {
                    console.error("Failed to fetch reviews", e);
                    setReviews([]);
                }
            };
            fetchReviews();
        } else {
            setReviews([]);
        }
    }, [isOpen, doctor]);

    if (!isOpen || !doctor) return null;

    return (
        <div className="fixed inset-0 bg-gray-900/70 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 animate-in fade-in duration-300">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-300">

                {/* Header Section */}
                <div className="relative h-40 bg-gradient-to-br from-blue-500 to-indigo-600 flex-shrink-0">
                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 bg-white/20 hover:bg-white/40 text-white rounded-full p-2 transition-colors z-10 backdrop-blur-sm"
                    >
                        <X className="w-5 h-5" />
                    </button>

                    {/* Decorative pattern */}
                    <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]"></div>
                </div>

                {/* Profile Summary - Overlapping Header */}
                <div className="px-8 flex-shrink-0 relative">
                    <div className="flex flex-col md:flex-row items-start md:items-center -mt-16 mb-6 gap-6">
                        <div className="relative rounded-2xl p-1.5 bg-white shadow-lg">
                            <DoctorAvatar
                                doctor={doctor}
                                size="xl"
                                className="w-32 h-32 rounded-xl object-cover"
                            />
                            {/* Verification Badge */}
                            <div className="absolute -bottom-2 -right-2 bg-[#38b6ff] text-white p-1.5 rounded-full border-4 border-white shadow-sm" title="Verified Professional">
                                <CheckCircle className="w-5 h-5" />
                            </div>
                        </div>

                        <div className="flex-1 pt-2 md:pt-0 pb-2">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                <div>
                                    <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight mb-1">{doctor.name}</h2>
                                    <p className="text-blue-500 font-bold text-lg flex items-center gap-2">
                                        <Stethoscope className="w-4 h-4" />
                                        {doctor.specialty || doctor.specialization}
                                    </p>
                                    <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                                        <span className="flex items-center gap-1">
                                            <MapPin className="w-4 h-4" />
                                            {doctor.location || doctor.city}
                                        </span>
                                        <span className="hidden w-1 h-1 bg-gray-300 rounded-full md:block"></span>
                                        <span className="flex items-center gap-1 text-yellow-600 font-medium">
                                            <Star className="w-4 h-4 fill-yellow-400 text-yellow-500" />
                                            {doctor.rating > 0 ? doctor.rating.toFixed(1) : 'New'} ({reviews.length} reviews)
                                        </span>
                                    </div>
                                </div>
                                <div className="flex gap-3">
                                    {/* Quick Action Buttons if needed, e.g. Share */}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Navigation Tabs */}
                    <div className="flex gap-6 border-b border-gray-100 mb-0">
                        <button
                            onClick={() => setActiveTab('overview')}
                            className={`pb-3 text-sm font-black uppercase tracking-wider transition-colors relative ${activeTab === 'overview' ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
                        >
                            Overview
                            {activeTab === 'overview' && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600 rounded-t-full"></span>}
                        </button>
                        <button
                            onClick={() => setActiveTab('location')}
                            className={`pb-3 text-sm font-black uppercase tracking-wider transition-colors relative ${activeTab === 'location' ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
                        >
                            Location & Schedule
                            {activeTab === 'location' && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600 rounded-t-full"></span>}
                        </button>
                        <button
                            onClick={() => setActiveTab('reviews')}
                            className={`pb-3 text-sm font-black uppercase tracking-wider transition-colors relative ${activeTab === 'reviews' ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
                        >
                            Reviews
                            {activeTab === 'reviews' && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600 rounded-t-full"></span>}
                        </button>
                    </div>
                </div>

                {/* Main Content Area - Scrollable */}
                <div className="flex-1 overflow-y-auto px-8 py-6 bg-gray-50/50">

                    {activeTab === 'overview' && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
                            {/* Key Stats Grid */}
                            <div className="grid grid-cols-3 gap-4">
                                <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col items-center justify-center text-center group hover:border-[#38b6ff]/50 hover:shadow-md transition-all">
                                    <div className="w-10 h-10 bg-[#38b6ff]/10 text-[#38b6ff] rounded-full flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                                        <Briefcase className="w-5 h-5" />
                                    </div>
                                    <p className="text-xs text-gray-500 font-black uppercase tracking-wide">Experience</p>
                                    <p className="text-lg font-bold text-gray-900">{doctor.experience || "N/A"}</p>
                                </div>
                                <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col items-center justify-center text-center group hover:border-[#7ed957]/50 hover:shadow-md transition-all">
                                    <div className="w-10 h-10 bg-[#7ed957]/10 text-[#7ed957] rounded-full flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                                        <CheckCircle className="w-5 h-5" />
                                    </div>
                                    <p className="text-xs text-gray-500 font-black uppercase tracking-wide">Success Rate</p>
                                    <p className="text-lg font-bold text-gray-900">1,200+</p>
                                </div>
                                <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col items-center justify-center text-center group hover:border-[#7ed957]/50 hover:shadow-md transition-all">
                                    <div className="w-10 h-10 bg-[#7ed957]/10 text-[#7ed957] rounded-full flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                                        <Award className="w-5 h-5" />
                                    </div>
                                    <p className="text-xs text-gray-500 font-black uppercase tracking-wide">Rating</p>
                                    <p className="text-lg font-bold text-gray-900">{doctor.rating > 0 ? doctor.rating : "Top Rated"}</p>
                                </div>
                            </div>

                            {/* About Section */}
                            <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                                <h3 className="text-lg font-black text-[#0f172a] mb-3 flex items-center gap-2">
                                    About {doctor.name.split(' ')[0]}
                                </h3>
                                <p className="text-gray-600 leading-relaxed">
                                    {doctor.bio || `${doctor.name} is a board-certified ${doctor.specialty} with over ${doctor.experience} of experience. Dr. ${doctor.name.split(' ').pop()} is dedicated to providing comprehensive, patient-centered care and specializes in treating a wide range of conditions with the latest medical advancements.`}
                                </p>
                            </div>

                            {/* Education & Credentials - Optional, but professional */}
                            <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                                <h3 className="text-lg font-black text-gray-900 mb-4 flex items-center gap-2">
                                    <GraduationCap className="w-5 h-5 text-[#38b6ff]" />
                                    Education & Credentials
                                </h3>
                                <ul className="space-y-3">
                                    <li className="flex items-start gap-3">
                                        <div className="w-1.5 h-1.5 rounded-full bg-[#38b6ff] mt-2"></div>
                                        <span className="text-gray-700">Medical Degree from King Edward Medical University</span>
                                    </li>
                                    <li className="flex items-start gap-3">
                                        <div className="w-1.5 h-1.5 rounded-full bg-[#38b6ff] mt-2"></div>
                                        <span className="text-gray-700">Specialization in {doctor.specialty}</span>
                                    </li>
                                    <li className="flex items-start gap-3">
                                        <div className="w-1.5 h-1.5 rounded-full bg-blue-600 mt-2"></div>
                                        <span className="text-gray-700">Certified by Pakistan Medical Commission (PMC)</span>
                                    </li>
                                </ul>
                            </div>
                        </div>
                    )}

                    {activeTab === 'location' && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                                <h3 className="text-lg font-black text-gray-900 mb-4 flex items-center gap-2">
                                    <Landmark className="w-5 h-5 text-[#7ed957]" />
                                    Clinic Location
                                </h3>
                                <div className="flex items-start gap-4 mb-6">
                                    <div className="p-3 bg-[#7ed957]/10 text-[#7ed957] rounded-lg">
                                        <MapPin className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-gray-900 text-lg">{doctor.clinicName || 'City Medical Center'}</h4>
                                        <p className="text-gray-600 mt-1">{doctor.address || doctor.location}</p>
                                        <p className="text-gray-500 text-sm mt-1">{doctor.city}</p>

                                        <button
                                            onClick={() => {
                                                const lat = doctor.coordinates?.coordinates?.[1] || doctor.coordinates?.[1];
                                                const lng = doctor.coordinates?.coordinates?.[0] || doctor.coordinates?.[0];
                                                if (lat && lng && lat !== 0 && lng !== 0) {
                                                    window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`, '_blank');
                                                } else {
                                                    const query = encodeURIComponent(`${doctor.clinicName}, ${doctor.address}, ${doctor.city}`);
                                                    window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
                                                }
                                            }}
                                            className="mt-4 px-6 py-3 bg-white dark:bg-slate-800 text-[#7ed957] border-2 border-[#7ed957] rounded-xl font-black uppercase tracking-widest text-[10px] hover:bg-[#7ed957] hover:text-white transition-all flex items-center gap-2 group shadow-sm shadow-green-200"
                                        >
                                            <Navigation className="w-4 h-4 group-hover:rotate-45 transition-transform" />
                                            Get Directions
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                                <h3 className="text-lg font-black text-gray-900 mb-4 flex items-center gap-2">
                                    <Clock className="w-5 h-5 text-[#38b6ff]" />
                                    Clinic Timings
                                </h3>
                                {/* Dynamic Timing Grid */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {(function () {
                                        const rawTimings = doctor?.timings || {};
                                        // Robust normalization for frontend consumption
                                        let timings = (rawTimings && typeof rawTimings === 'object' && !Array.isArray(rawTimings))
                                            ? rawTimings
                                            : {};

                                        return ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map(day => {
                                            const timing = timings[day] || timings[day.charAt(0).toUpperCase() + day.slice(1)];
                                            const isOpen = timing && (timing.isAvailable === true || timing.isAvailable === 'true');

                                            // Helper to convert 24h to 12h
                                            const formatTime = (time) => {
                                                if (!time || typeof time !== 'string') return '';
                                                const [h, m] = time.split(':');
                                                const hour = parseInt(h);
                                                const ampm = hour >= 12 ? 'PM' : 'AM';
                                                const hour12 = hour % 12 || 12;
                                                return `${hour12}:${m} ${ampm}`;
                                            };

                                            return (
                                                <div key={day} className={`flex justify-between items-center p-3 rounded-lg border ${isOpen ? 'bg-gray-50 border-gray-50' : 'bg-red-50 border-red-100'}`}>
                                                    <span className={`font-medium capitalize ${isOpen ? 'text-gray-700' : 'text-red-700'}`}>{day}</span>
                                                    <span className={`text-sm font-medium ${isOpen ? 'text-gray-600' : 'text-red-600'}`}>
                                                        {isOpen ? `${formatTime(timing.start)} - ${formatTime(timing.end)}` : 'Closed'}
                                                    </span>
                                                </div>
                                            );
                                        });
                                    })()}
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'reviews' && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-lg font-black text-[#0f172a] uppercase tracking-wider">Patient Feedback</h3>
                                <div className="flex items-center gap-1 bg-yellow-50 text-yellow-700 px-3 py-1 rounded-full border border-yellow-100">
                                    <Star className="w-4 h-4 fill-yellow-500 text-yellow-500" />
                                    <span className="font-bold">{doctor.rating > 0 ? doctor.rating.toFixed(1) : 'New'}</span>
                                    <span className="text-xs text-yellow-600/80">/ 5.0</span>
                                </div>
                            </div>

                            {reviews.length > 0 ? (
                                <div className="space-y-4">
                                    {reviews.map((review) => (
                                        <div key={review._id} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
                                            <div className="flex justify-between items-start mb-3">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center text-gray-600 font-bold">
                                                        {review.patientId?.name?.charAt(0) || 'P'}
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-gray-900">{review.patientId?.name || 'Anonymous Patient'}</p>
                                                        <p className="text-xs text-gray-500">{new Date(review.createdAt).toLocaleDateString()}</p>
                                                    </div>
                                                </div>
                                                <div className="flex text-yellow-400">
                                                    {[...Array(5)].map((_, i) => (
                                                        <Star
                                                            key={i}
                                                            className={`w-3 h-3 ${i < review.rating ? 'fill-current' : 'text-gray-300'}`}
                                                        />
                                                    ))}
                                                </div>
                                            </div>
                                            <p className="text-gray-600 text-sm leading-relaxed">{review.comment}</p>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-gray-200">
                                    <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                                    <p className="text-gray-500 font-medium">No reviews yet for this doctor.</p>
                                    <p className="text-sm text-gray-400">Be the first to leave a review after your appointment!</p>
                                </div>
                            )}
                        </div>
                    )}

                </div>

                {/* Footer / Booking Action */}
                <div className="p-5 border-t border-gray-100 bg-white flex flex-col sm:flex-row items-center justify-between gap-4 z-20">
                    <div className="text-center sm:text-left">
                        <p className="text-xs text-gray-500 uppercase tracking-widest font-semibold mb-1">Consultation Fee</p>
                        <div className="flex items-baseline gap-1 justify-center sm:justify-start">
                            <span className="text-2xl font-black text-[#38b6ff]">{doctor.fees.replace(/\D/g, '') || doctor.consultationFee || 0}</span>
                            <span className="text-sm font-black text-gray-900 tracking-tighter">PKR</span>
                        </div>
                    </div>

                    <button
                        onClick={() => {
                            if (onBook) onBook();
                            else onClose();
                        }}
                        className="w-full sm:w-auto px-10 py-4 bg-[#0f172a] text-white rounded-2xl font-black uppercase tracking-widest text-[11px] shadow-2xl shadow-slate-900/40 hover:bg-[#1e293b] transition-all active:scale-95 flex items-center justify-center gap-3"
                    >
                        <Calendar className="w-4 h-4 text-[#38b6ff]" />
                        Book Appointment
                    </button>
                </div>
            </div>
        </div>
    );
};

export default DoctorPublicProfile;
