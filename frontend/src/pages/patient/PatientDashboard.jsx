
import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";
import {
  User,
  Search,
  MapPin,
  Calendar,
  Clock,
  Star,
  Filter,
  Phone,
  Mail,
  Heart,
  Shield,
  LogOut,
  ChevronRight,
  Navigation,
  Award,
  CheckCircle,
  Users,
  DollarSign,
  Activity,
  Camera,
  Trash2,
  X,
  Check,
  Loader2,
  FileText,
  MousePointer2,
  ArrowRight,
  Droplet
} from "lucide-react";
import PatientNavbar from "../../components/patient/PatientNavbar";
import FeedbackModal from "../../components/patient/FeedbackModal";
import BookingModal from "../../components/patient/BookingModal";
import DoctorPublicProfile from "../../components/patient/DoctorPublicProfile";
import AppointmentProgressBar from "../../components/patient/AppointmentProgressBar";
import DoctorAvatar from "../../components/doctor/DoctorAvatar";
import Breadcrumbs from "../../components/Breadcrumbs";
import PatientAnalytics from "../../components/patient/PatientAnalytics";
import PatientBannerSlider from "../../components/patient/PatientBannerSlider";
import PrescriptionView from "../../components/doctor/PrescriptionView";
import { downloadPrescription } from "../../utils/prescriptionPDF";
import toast from 'react-hot-toast';
import logo from "../../assets/logo.jpg";

const PatientDashboard = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  // States
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [patientData, setPatientData] = useState(null);
  const [patient, setPatient] = useState({
    name: "Guest",
    phone: "",
    age: "",
    location: "",
    gender: "male",
    bloodGroup: "O+",
    profilePic: "https://api.dicebear.com/7.x/avataaars/svg?seed=Patient",
    upcomingAppointments: 0,
    lastVisit: null
  });

  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [myAppointments, setMyAppointments] = useState([]);
  const [myAppointmentsLoading, setMyAppointmentsLoading] = useState(false);

  // View states
  const [currentView, setCurrentView] = useState("doctors"); // doctors, appointments, profile
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSpecialty, setSelectedSpecialty] = useState("all");
  const [showNearbyOnly, setShowNearbyOnly] = useState(false);
  const [userCoords, setUserCoords] = useState(null);

  // Modal states
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileDoctor, setProfileDoctor] = useState(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackAppointment, setFeedbackAppointment] = useState(null);
  const [viewingPrescription, setViewingPrescription] = useState(null);

  // --- RECOVERY LOGIC ---
  useEffect(() => {
    const fetchPatientProfile = async () => {
      const stored = localStorage.getItem('patientData');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (parsed.isAuthenticated) {
            setIsLoggedIn(true);
            setPatientData(parsed);

            // Real-time Sync
            const res = await api('/api/patient/profile');
            if (res.success && res.data) {
              const p = res.data;
              const formattedPic = p.profileImage
                ? (p.profileImage.startsWith('http') ? p.profileImage : `http://localhost:5000${p.profileImage}`)
                : "https://api.dicebear.com/7.x/avataaars/svg?seed=" + (p.name || "Patient");

              setPatient({
                name: p.name || parsed.name,
                phone: p.phone || "",
                location: p.city || "",
                gender: p.gender || "male",
                bloodGroup: p.bloodGroup || "O+",
                age: p.dateOfBirth ? new Date().getFullYear() - new Date(p.dateOfBirth).getFullYear() : "",
                profilePic: formattedPic,
              });

              localStorage.setItem('patientData', JSON.stringify({
                ...parsed,
                name: p.name,
                profilePic: formattedPic
              }));
            }
          }
        } catch (err) {
          console.error('Profile Load Fail:', err);
        }
      }
    };
    fetchPatientProfile();
    fetchDoctors();
    fetchAppointments();
  }, []);

  // Check for feedback opportunities
  useEffect(() => {
    const checkFeedback = async () => {
      if (!isLoggedIn) return;

      try {
        const result = await api('/api/patient/appointments');
        const appointments = result.data;

        const reviewedAppointments = JSON.parse(localStorage.getItem('reviewedAppointments') || '[]');
        const ignoredAppointments = JSON.parse(localStorage.getItem('ignoredAppointments') || '[]');

        const eligibleAppointment = appointments.find(apt => {
          if (apt.status === 'completed' && !reviewedAppointments.includes(apt._id) && !ignoredAppointments.includes(apt._id)) {
            return true;
          }
          return false;
        });

        if (eligibleAppointment) {
          setFeedbackAppointment(eligibleAppointment);
          setShowFeedbackModal(true);
        }
      } catch (error) {
        console.error('Feedback check error:', error);
      }
    };

    checkFeedback();
    const interval = setInterval(checkFeedback, 60000);
    return () => clearInterval(interval);
  }, [isLoggedIn]);

  const fetchDoctors = async () => {
    try {
      setLoading(true);
      const res = await api('/api/doctor/approved');
      if (res.success && res.data) {
        setDoctors(res.data.map(d => ({
          ...d,
          id: d._id,
          fees: d.consultationFee ? `PKR ${d.consultationFee}` : 'TBD',
          specialty: d.specialization,
          rating: d.rating || 4.9,
          experience: `${d.experience || 0} Years`,
          location: d.city || 'Private Clinic',
          availableToday: true, // Simplified
          nextSlot: 'Today, 4:00 PM' // Simplified
        })));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAppointments = async () => {
    if (!localStorage.getItem('patientData')) return;
    try {
      setMyAppointmentsLoading(true);
      const res = await api('/api/patient/appointments');
      if (res.success) setMyAppointments(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setMyAppointmentsLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('patientData');
    setIsLoggedIn(false);
    api('/api/patient/logout', { method: 'POST' }).catch(() => { });
    toast.success('Session Terminated');
    navigate('/role-selection');
  };

  // --- ACTIONS ---
  const handleUpdateProfile = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      const res = await api('/api/patient/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name: patient.name,
          phone: patient.phone,
          city: patient.location,
          gender: patient.gender,
          bloodGroup: patient.bloodGroup
        })
      });
      if (res.success) {
        toast.success("Identity Verified & Profile Updated");
        setSaving(false);
      }
    } catch (err) {
      toast.error(err.message);
      setSaving(false);
    }
  };

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setPreviewUrl(URL.createObjectURL(file));
      setSelectedFile(file);
      setShowPreviewModal(true);
    }
  };

  const currentSpecialties = ["All Specialties", ...new Set(doctors.map(d => d.specialty).filter(Boolean))];

  const filtered = doctors.filter(d => {
    const s = searchTerm.toLowerCase();
    return (d.name.toLowerCase().includes(s) || d.specialty.toLowerCase().includes(s)) &&
      (selectedSpecialty === 'all' || d.specialty.toLowerCase() === selectedSpecialty.toLowerCase());
  });

  const profileCompletion = () => {
    let pts = 0;
    if (patient.name && patient.name !== 'Guest') pts++;
    if (patient.phone) pts++;
    if (patient.location) pts++;
    if (patient.gender) pts++;
    if (patient.bloodGroup) pts++;
    if (!patient.profilePic.includes('dicebear')) pts++;
    return Math.round((pts / 6) * 100);
  };

  const handleViewProfile = (doc) => {
    setProfileDoctor(doc);
    setShowProfileModal(true);
  };

  const handleFeedbackDismiss = () => {
    if (!feedbackAppointment) {
      setShowFeedbackModal(false);
      return;
    }

    if (window.confirm("Do you want to skip giving feedback for this appointment? \n\nClick OK to Skip (We won't ask again for this visit).\nClick Cancel to just close for now.")) {
      const ignoredAppointments = JSON.parse(localStorage.getItem('ignoredAppointments') || '[]');
      ignoredAppointments.push(feedbackAppointment._id);
      localStorage.setItem('ignoredAppointments', JSON.stringify(ignoredAppointments));
      setShowFeedbackModal(false);
      setFeedbackAppointment(null);
    } else {
      setShowFeedbackModal(false);
    }
  };

  const handleFeedbackSubmit = async (data) => {
    try {
      await api('/api/patient/appointments/review', {
        method: 'POST',
        body: JSON.stringify({
          appointmentId: feedbackAppointment._id,
          rating: data.rating,
          comment: data.comment
        }),
      });

      const reviewedAppointments = JSON.parse(localStorage.getItem('reviewedAppointments') || '[]');
      reviewedAppointments.push(feedbackAppointment._id);
      localStorage.setItem('reviewedAppointments', JSON.stringify(reviewedAppointments));

      setShowFeedbackModal(false);
      setFeedbackAppointment(null);
      toast.success('Thank you for your feedback!');
    } catch (error) {
      console.error('Feedback submission error:', error);
      toast.error(error.message || 'Failed to submit feedback');
    }
  };

  const handleBookAppointment = async (doctorId) => {
    if (!isLoggedIn) {
      toast.error('Please login to book an appointment');
      navigate('/patient/login');
      return;
    }

    const doctor = doctors.find(d => d.id === doctorId);
    if (!doctor) return;

    try {
      const checkData = await api('/api/patient/appointments/check');
      if (checkData.data && checkData.data.pendingCount >= 2) {
        toast.error('You have too many pending appointments.');
        return;
      }
      setSelectedDoctor(doctor);
      setShowBookingModal(true);
    } catch (error) {
      setSelectedDoctor(doctor);
      setShowBookingModal(true);
    }
  };

  const handleConfirmBooking = async (bookingDetails) => {
    if (!selectedDoctor) return;

    try {
      await api('/api/patient/appointments/book', {
        method: 'POST',
        body: JSON.stringify({
          doctorId: selectedDoctor._id || selectedDoctor.id,
          doctorName: selectedDoctor.name,
          specialization: selectedDoctor.specialty,
          consultationFee: selectedDoctor.consultationFee || 0,
          preferredDate: bookingDetails.preferredDate || null,
          preferredTime: bookingDetails.preferredTime || selectedDoctor.nextSlot
        }),
      });

      toast.success('Appointment requested!');
      setShowBookingModal(false);
    } catch (error) {
      toast.error(error.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans selection:bg-blue-100">
      <PatientNavbar
        isLoggedIn={isLoggedIn}
        patientName={patientData?.name}
        profileImage={patient.profilePic}
        onLogout={handleLogout}
        onViewChange={(v) => setCurrentView(v)}
      />

      {/* HEADER SECTION - GLOBAL */}
      <div className="bg-white border-b border-slate-100 drop-shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-12 md:py-20">
          <div className="flex flex-col md:flex-row items-center justify-between gap-12">
            <div className="space-y-6 animate-in fade-in slide-in-from-left-8 duration-1000">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 rounded-full text-[10px] font-black uppercase tracking-widest text-blue-600 border border-blue-100">
                <Activity className="w-3 h-3 animate-pulse" />
                Health Intelligence Active
              </div>
              <h1 className="text-5xl md:text-8xl font-black text-slate-900 tracking-tighter leading-none">
                Hello, <span className="text-[#38b6ff]">{patientData?.name?.split(' ')[0] || 'Member'}!</span>
              </h1>
              <p className="text-slate-500 font-bold max-w-xl text-lg leading-relaxed">
                Welcome back to your high-performance health dashboard. Manage your records and find top-rated medical experts in seconds.
              </p>

              {/* USER NAVIGATION CONTROL */}
              <div className="flex flex-wrap gap-4 pt-6">
                <button
                  onClick={() => setCurrentView('doctors')}
                  className={`flex items-center gap-3 px-8 py-5 rounded-2xl font-black text-[12px] uppercase tracking-widest transition-all duration-500 ${currentView === 'doctors' ? 'bg-[#38b6ff] text-white shadow-2xl shadow-blue-500/30 -translate-y-1' : 'bg-white text-slate-400 border border-slate-100 hover:bg-slate-50'}`}
                >
                  <Search className="w-5 h-5" />
                  Find Specialists
                </button>
                <button
                  onClick={() => setCurrentView('appointments')}
                  className={`flex items-center gap-3 px-8 py-5 rounded-2xl font-black text-[12px] uppercase tracking-widest transition-all duration-500 ${currentView === 'appointments' ? 'bg-[#38b6ff] text-white shadow-2xl shadow-blue-500/30 -translate-y-1' : 'bg-white text-slate-400 border border-slate-100 hover:bg-slate-50'}`}
                >
                  <Calendar className="w-5 h-5" />
                  My Sessions
                </button>
                <button
                  onClick={() => setCurrentView('profile')}
                  className={`flex items-center gap-3 px-8 py-5 rounded-2xl font-black text-[12px] uppercase tracking-widest transition-all duration-500 ${currentView === 'profile' ? 'bg-[#38b6ff] text-white shadow-2xl shadow-blue-500/30 -translate-y-1' : 'bg-white text-slate-400 border border-slate-100 hover:bg-slate-50'}`}
                >
                  <User className="w-5 h-5" />
                  My Profile
                </button>
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="hidden lg:grid grid-cols-1 md:grid-cols-2 gap-8 animate-in fade-in slide-in-from-right-8 duration-1000">
              <div className="bg-white p-10 rounded-[3rem] shadow-2xl shadow-slate-200/50 border border-slate-50 group hover:translate-y-[-10px] transition-all duration-700">
                <div className="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-500 mb-6 group-hover:scale-110 transition-all">
                  <Calendar className="w-8 h-8" />
                </div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Total Visits</p>
                <p className="text-4xl font-black text-slate-900 tracking-tighter">{myAppointments.length}</p>
              </div>
              <div className="bg-white p-10 rounded-[3rem] shadow-2xl shadow-slate-200/50 border border-slate-50 group hover:translate-y-[-10px] transition-all duration-700">
                <div className="w-16 h-16 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-500 mb-6 group-hover:scale-110 transition-all">
                  <Award className="w-8 h-8" />
                </div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Data Sync</p>
                <p className="text-4xl font-black text-slate-900 tracking-tighter">{profileCompletion()}%</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-6 py-12">
        {/* VIEW 1: DISCOVERY (FIND DOCTOR) */}
        {currentView === 'doctors' && (
          <div className="space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
            {/* Simple Search Header */}
            <div className="text-center space-y-4 mb-8">
              <h2 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tighter">Find Your <span className="text-[#38b6ff]">Doctor</span></h2>
              <p className="text-xl text-slate-500 font-medium">Search by name or specialist type below.</p>
            </div>

            <div className="bg-white rounded-[3rem] p-8 shadow-xl shadow-slate-200/50 border border-slate-100">
              <div className="flex flex-col md:flex-row gap-6">
                <div className="flex-1 relative">
                  <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search doctor..."
                    className="w-full pl-16 pr-6 py-5 bg-slate-50 rounded-[2rem] text-lg font-bold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-blue-100 transition-all"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <div className="md:w-1/3">
                  <select
                    className="w-full px-8 py-5 bg-slate-50 rounded-[2rem] text-lg font-bold text-slate-600 focus:outline-none focus:ring-4 focus:ring-blue-100 cursor-pointer appearance-none"
                    value={selectedSpecialty}
                    onChange={(e) => setSelectedSpecialty(e.target.value)}
                  >
                    {currentSpecialties.map(s => <option key={s} value={s === 'All Specialties' ? 'all' : s.toLowerCase()}>{s}</option>)}
                  </select>
                </div>
              </div>
            </div>

            {/* Doctors Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {loading ? (
                <div className="col-span-full py-20 text-center">
                  <div className="animate-spin w-12 h-12 border-4 border-blue-200 border-t-blue-500 rounded-full mx-auto mb-4"></div>
                  <p className="text-slate-400 font-bold uppercase tracking-widest">Loading Doctors...</p>
                </div>
              ) : filtered.length === 0 ? (
                <div className="col-span-full py-20 text-center bg-white rounded-[3rem] border-2 border-dashed border-slate-200">
                  <p className="text-2xl font-black text-slate-300 uppercase mb-4">No Doctors Found</p>
                  <button
                    onClick={() => { setSearchTerm(''); setSelectedSpecialty('all'); }}
                    className="px-8 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl font-bold transition-all"
                  >
                    Clear Search
                  </button>
                </div>
              ) : filtered.map(doc => (
                <div
                  key={doc.id}
                  className="bg-white p-8 rounded-[2.5rem] shadow-lg hover:shadow-2xl transition-all duration-300 border border-slate-50 group cursor-pointer"
                  onClick={() => handleViewProfile(doc)}
                >
                  <div className="flex items-center gap-5 mb-6">
                    <div className="w-20 h-20 rounded-2xl overflow-hidden bg-slate-100">
                      <DoctorAvatar doctor={doc} size="md" className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-slate-900 leading-tight group-hover:text-blue-500 transition-colors uppercase">{doc.name}</h3>
                      <p className="text-[#38b6ff] font-bold text-sm mt-1 uppercase tracking-wider">{doc.specialty}</p>
                    </div>
                  </div>

                  <div className="flex justify-between items-center bg-slate-50 rounded-2xl p-4 mb-6">
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Experience</p>
                      <p className="text-sm font-bold text-slate-700">{doc.experience}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Fee</p>
                      <p className="text-lg font-black text-slate-900">{doc.fees}</p>
                    </div>
                  </div>

                  <button className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-[#38b6ff] transition-all shadow-lg active:scale-95">
                    Book Appointment
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-12">
              <PatientBannerSlider />
            </div>
          </div>
        )}

        {/* VIEW 2: APPOINTMENTS */}
        {currentView === 'appointments' && (
          <div className="space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="text-center space-y-4 mb-8">
              <h2 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tighter">My <span className="text-[#38b6ff]">Appointments</span></h2>
              <p className="text-xl text-slate-500 font-medium">View your history and medical reports.</p>
            </div>

            {myAppointmentsLoading ? (
              <div className="text-center py-20">
                <div className="animate-spin w-12 h-12 border-4 border-blue-200 border-t-blue-500 rounded-full mx-auto mb-4"></div>
                <p className="text-slate-400 font-bold uppercase tracking-widest">Syncing Records...</p>
              </div>
            ) : myAppointments.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {myAppointments.map(app => (
                  <div key={app._id} className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-slate-50 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 bg-slate-50 rounded-bl-[2rem]">
                      <span className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest ${app.status === 'confirmed' ? 'bg-emerald-100 text-emerald-600' :
                          app.status === 'completed' ? 'bg-blue-100 text-blue-600' :
                            app.status === 'cancelled' ? 'bg-red-100 text-red-600' : 'bg-yellow-100 text-yellow-600'
                        }`}>
                        {app.status}
                      </span>
                    </div>

                    <h3 className="text-2xl font-black text-slate-900 mb-1">{app.doctorName}</h3>
                    <p className="text-slate-400 font-bold text-sm uppercase tracking-wide mb-6">{app.specialization}</p>

                    <div className="space-y-4 mb-8">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-500">
                          <Calendar className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Date</p>
                          <p className="text-lg font-bold text-slate-800">
                            {app.appointmentDate ? new Date(app.appointmentDate).getDate() + ' ' + new Date(app.appointmentDate).toLocaleString('default', { month: 'long' }) : 'Pending'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-500">
                          <Clock className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Time</p>
                          <p className="text-lg font-bold text-slate-800">{app.appointmentTime || app.preferredTime || 'Pending'}</p>
                        </div>
                      </div>
                    </div>

                    {app.status === 'completed' && app.prescription ? (
                      <button
                        onClick={() => setViewingPrescription(app)}
                        className="w-full py-4 bg-[#38b6ff] hover:bg-blue-500 text-white rounded-2xl font-black uppercase tracking-widest text-sm shadow-xl shadow-blue-200 transition-all flex items-center justify-center gap-3"
                      >
                        <FileText className="w-5 h-5" />
                        View Medical Report
                      </button>
                    ) : (
                      <div className="w-full py-4 bg-slate-50 text-slate-400 text-center rounded-2xl font-bold text-xs uppercase tracking-widest">
                        {app.status === 'cancelled' ? 'Cancelled' : 'Report Pending'}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-20 bg-white rounded-[3rem] border-2 border-dashed border-slate-200">
                <p className="text-xl font-bold text-slate-400 mb-6">You haven't booked any appointments yet.</p>
                <button
                  onClick={() => setCurrentView('doctors')}
                  className="px-8 py-4 bg-[#38b6ff] text-white rounded-2xl font-black uppercase tracking-widest shadow-lg hover:bg-blue-600 transition-all"
                >
                  Find a Doctor Now
                </button>
              </div>
            )}
          </div>
        )}

        {/* VIEW 3: PROFILE */}
        {currentView === 'profile' && (
          <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="bg-white rounded-[3rem] p-8 md:p-12 shadow-xl border border-slate-50 max-w-4xl mx-auto">
              <div className="text-center mb-10">
                <div className="relative inline-block mb-6">
                  <img
                    src={patient.profilePic}
                    alt="Profile"
                    className="w-32 h-32 rounded-full object-cover border-4 border-slate-50 shadow-lg"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute bottom-0 right-0 p-3 bg-blue-500 text-white rounded-full hover:bg-blue-600 transition-all shadow-md"
                  >
                    <Camera className="w-5 h-5" />
                  </button>
                  <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageSelect} />
                </div>
                <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tight">{patient.name}</h2>
                <p className="text-slate-400 font-bold">{patientData?.email}</p>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-black text-slate-700 uppercase tracking-wide mb-2 ml-2">Full Name</label>
                  <input
                    type="text"
                    value={patient.name}
                    onChange={(e) => setPatient({ ...patient, name: e.target.value })}
                    className="w-full px-6 py-4 bg-slate-50 rounded-2xl font-bold text-slate-800 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-black text-slate-700 uppercase tracking-wide mb-2 ml-2">Phone Number</label>
                    <input
                      type="text"
                      value={patient.phone}
                      onChange={(e) => setPatient({ ...patient, phone: e.target.value })}
                      className="w-full px-6 py-4 bg-slate-50 rounded-2xl font-bold text-slate-800 focus:outline-none focus:ring-4 focus:ring-blue-100"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-black text-slate-700 uppercase tracking-wide mb-2 ml-2">City / Location</label>
                    <input
                      type="text"
                      value={patient.location}
                      onChange={(e) => setPatient({ ...patient, location: e.target.value })}
                      className="w-full px-6 py-4 bg-slate-50 rounded-2xl font-bold text-slate-800 focus:outline-none focus:ring-4 focus:ring-blue-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-black text-slate-700 uppercase tracking-wide mb-2 ml-2">Gender</label>
                    <select
                      value={patient.gender}
                      onChange={(e) => setPatient({ ...patient, gender: e.target.value })}
                      className="w-full px-6 py-4 bg-slate-50 rounded-2xl font-bold text-slate-800 focus:outline-none focus:ring-4 focus:ring-blue-100"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-black text-slate-700 uppercase tracking-wide mb-2 ml-2">Blood Type</label>
                    <select
                      value={patient.bloodGroup}
                      onChange={(e) => setPatient({ ...patient, bloodGroup: e.target.value })}
                      className="w-full px-6 py-4 bg-slate-50 rounded-2xl font-bold text-slate-800 focus:outline-none focus:ring-4 focus:ring-blue-100"
                    >
                      {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => <option key={bg} value={bg}>{bg}</option>)}
                    </select>
                  </div>
                </div>

                <button
                  onClick={handleUpdateProfile}
                  disabled={saving}
                  className="w-full py-5 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-widest hover:bg-[#38b6ff] transition-all shadow-xl mt-8"
                >
                  {saving ? 'Saving...' : 'Save Profile Changes'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* VIEW 4: PRESCRIPTION VIEWER */}
      {viewingPrescription && (
        <PrescriptionView
          isOpen={!!viewingPrescription}
          onClose={() => setViewingPrescription(null)}
          doctor={{
            name: viewingPrescription.doctorName,
            specialization: viewingPrescription.specialization
          }}
          appointment={viewingPrescription}
        />
      )}

      {/* MODALS */}
      {showPreviewModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center z-[9999] p-6">
          <div className="bg-white rounded-[4rem] shadow-2xl max-w-lg w-full overflow-hidden p-12 space-y-12">
            <div className="text-center space-y-4">
              <h2 className="text-4xl font-black text-slate-900 tracking-tighter italic uppercase">Preview Update</h2>
              <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Sync profile with master identity server</p>
            </div>
            <div className="flex justify-center">
              <img src={previewUrl} className="h-64 w-64 rounded-[3.5rem] object-cover ring-[12px] ring-slate-50 shadow-2xl" alt="" />
            </div>
            <div className="flex gap-4">
              <button
                onClick={() => setShowPreviewModal(false)}
                className="flex-1 py-6 bg-slate-50 text-slate-400 rounded-[2rem] font-black text-[11px] uppercase tracking-widest hover:bg-slate-100 transition-all"
              >
                Abort
              </button>
              <button
                onClick={async () => {
                  setUploading(true);
                  const fd = new FormData();
                  fd.append('profileImage', selectedFile);
                  try {
                    const res = await api('/api/patient/profile/upload-image', { method: 'POST', body: fd });
                    if (res.success) {
                      const newImg = res.data.profileImage.startsWith('http') ? res.data.profileImage : `http://localhost:5000${res.data.profileImage}`;
                      setPatient({ ...patient, profilePic: newImg });
                      setShowPreviewModal(false);
                      toast.success("Identity Visual Updated");
                    }
                  } catch (err) { toast.error(err.message); }
                  setUploading(false);
                }}
                className="flex-[2] py-6 bg-slate-900 text-white rounded-[2rem] font-black text-[11px] uppercase tracking-widest hover:bg-emerald-500 transition-all shadow-xl shadow-slate-900/20"
              >
                {uploading ? 'Linking...' : 'Confirm Sync'}
              </button>
            </div>
          </div>
        </div>
      )}

      <FeedbackModal
        isOpen={showFeedbackModal}
        onClose={handleFeedbackDismiss}
        onSubmit={handleFeedbackSubmit}
        doctorName={feedbackAppointment?.doctorName || 'Doctor'}
      />

      <BookingModal
        isOpen={showBookingModal}
        onClose={() => setShowBookingModal(false)}
        onConfirm={handleConfirmBooking}
        doctor={selectedDoctor}
      />

      <DoctorPublicProfile
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        doctor={profileDoctor}
        onBook={() => {
          setShowProfileModal(false);
          if (profileDoctor) handleBookAppointment(profileDoctor.id);
        }}
      />
    </div>
  );
};

const Plus = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" />
  </svg>
);

export default PatientDashboard;