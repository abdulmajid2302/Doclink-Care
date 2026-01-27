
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
        {/* VIEW 1: DISCOVERY */}
        {currentView === 'doctors' && (
          <div className="space-y-16 animate-in fade-in slide-in-from-bottom-8 duration-1000">
            <div className="bg-white rounded-[4rem] p-8 md:p-14 shadow-2xl shadow-slate-200/30 border border-slate-50">
              <div className="flex flex-col md:flex-row items-center justify-between gap-8 mb-16">
                <div className="space-y-2">
                  <h2 className="text-4xl font-black text-slate-900 tracking-tighter uppercase italic">Discover Experts</h2>
                  <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Verified Professionals Network</p>
                </div>
                <div className="flex-1 max-w-2xl w-full relative group">
                  <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-slate-300 group-focus-within:text-blue-500 transition-colors" />
                  <input
                    type="text"
                    placeholder="Search by name or medical specialty..."
                    className="w-full pl-16 pr-8 py-6 bg-slate-50 border-none rounded-[2rem] focus:outline-none focus:ring-4 focus:ring-blue-100 text-lg font-bold text-slate-700 transition-all shadow-inner"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <div className="w-full md:w-auto">
                  <select
                    className="w-full px-8 py-6 bg-slate-50 border-none rounded-[2rem] font-black text-[12px] uppercase tracking-widest text-slate-500 focus:outline-none focus:ring-4 focus:ring-blue-100 cursor-pointer shadow-inner"
                    value={selectedSpecialty}
                    onChange={(e) => setSelectedSpecialty(e.target.value)}
                  >
                    {currentSpecialties.map(s => <option key={s} value={s === 'All Specialties' ? 'all' : s.toLowerCase()}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-10">
                {loading ? (
                  <div className="col-span-full py-20 text-center">
                    <Loader2 className="w-12 h-12 text-[#38b6ff] animate-spin mx-auto mb-4" />
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Synchronizing Care Network...</p>
                  </div>
                ) : filtered.length === 0 ? (
                  <div className="col-span-full py-24 bg-white rounded-[4rem] text-center border-4 border-dashed border-slate-50">
                    <Search className="w-20 h-20 text-slate-100 mx-auto mb-6" />
                    <h3 className="text-2xl font-black text-slate-900 uppercase italic mb-2">No Specialists Found</h3>
                    <p className="text-slate-400 font-bold max-w-sm mx-auto mb-8">We couldn't find any medical experts matching "{searchTerm}". Try a different specialty or term.</p>
                    <button
                      onClick={() => { setSearchTerm(''); setSelectedSpecialty('all'); }}
                      className="px-10 py-5 bg-slate-900 text-white rounded-2xl font-black text-[11px] uppercase tracking-widest hover:bg-blue-600 transition-all shadow-xl shadow-slate-900/10"
                    >
                      Reset Search Filters
                    </button>
                  </div>
                ) : filtered.map(doc => (
                  <div
                    key={doc.id}
                    onClick={() => handleViewProfile(doc)}
                    className="group bg-white p-8 rounded-[3rem] border-2 border-slate-50 hover:border-[#38b6ff]/30 shadow-sm hover:shadow-2xl hover:translate-y-[-10px] transition-all duration-700 cursor-pointer relative overflow-hidden"
                  >
                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50/50 rounded-full blur-3xl -mr-16 -mt-16 group-hover:scale-150 transition-all duration-1000"></div>
                    <div className="relative z-10 space-y-8">
                      <div className="flex items-center gap-6">
                        <div className="relative">
                          <div className="w-24 h-24 rounded-[1.8rem] overflow-hidden border-2 border-slate-50 shadow-md">
                            <DoctorAvatar doctor={doc} size="md" className="w-full h-full object-cover" />
                          </div>
                          <div className="absolute -bottom-2 -right-2 w-7 h-7 bg-emerald-500 border-4 border-white rounded-full shadow-lg flex items-center justify-center">
                            <Check className="w-3 h-3 text-white stroke-[3]" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className="px-3 py-1 bg-blue-50 text-blue-500 rounded-full text-[9px] font-black uppercase tracking-widest border border-blue-100">{doc.specialty}</span>
                          <h3 className="text-xl font-black text-slate-900 mt-2 truncate group-hover:text-blue-600 transition-colors uppercase">{doc.name}</h3>
                          <div className="flex items-center gap-2 mt-1">
                            <Star className="w-4 h-4 text-yellow-500 fill-current" />
                            <span className="text-xs font-black text-slate-800">{doc.rating}</span>
                            <span className="text-slate-300">•</span>
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-tight">{doc.experience}</span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="flex items-center gap-4 text-slate-500 p-4 bg-slate-50 rounded-2xl group-hover:bg-blue-50 transition-all duration-700">
                          <MapPin className="w-5 h-5 text-slate-400 group-hover:text-blue-500" />
                          <span className="text-xs font-bold truncate">{doc.location}</span>
                        </div>
                        <div className="flex items-center gap-4 text-slate-500 p-4 bg-slate-50 rounded-2xl group-hover:bg-emerald-50 transition-all duration-700">
                          <Clock className="w-5 h-5 text-slate-400 group-hover:text-emerald-500" />
                          <span className="text-xs font-bold">Fastest Slot: {doc.nextSlot}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-6 border-t border-slate-50">
                        <div className="text-left">
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Entry Fee</p>
                          <p className="text-xl font-black text-slate-900">{doc.fees}</p>
                        </div>
                        <button className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-black text-[11px] uppercase tracking-widest hover:bg-blue-600 active:scale-95 transition-all shadow-xl shadow-slate-900/10">
                          Book Session
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <PatientBannerSlider />
          </div>
        )}

        {/* VIEW 2: APPOINTMENTS */}
        {currentView === 'appointments' && (
          <div className="space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-1000">
            <div className="bg-white rounded-[4rem] p-12 md:p-16 shadow-2xl shadow-slate-200/40 border border-slate-50">
              <div className="flex items-center justify-between mb-16">
                <div className="space-y-2">
                  <h2 className="text-4xl font-black text-slate-900 tracking-tighter uppercase italic">My Session History</h2>
                  <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Secure Medical Logs</p>
                </div>
                <button onClick={() => setCurrentView('doctors')} className="p-4 bg-blue-50 text-blue-600 rounded-2xl hover:bg-blue-100 transition-all">
                  <Plus className="w-6 h-6" />
                </button>
              </div>

              {myAppointmentsLoading ? (
                <div className="text-center py-20">
                  <Loader2 className="w-12 h-12 text-blue-500 animate-spin mx-auto mb-4" />
                  <p className="text-[10px] font-black text-slate-400 uppercase">Synchronizing Data Vault...</p>
                </div>
              ) : myAppointments.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  {myAppointments.map(app => (
                    <div key={app._id} className="bg-slate-50 border border-slate-100 rounded-[3rem] p-8 md:p-12 hover:bg-white hover:border-blue-200 hover:shadow-2xl hover:shadow-blue-500/10 transition-all duration-700 group relative">
                      <div className="flex justify-between items-start mb-10">
                        <div className="flex items-center gap-6">
                          <div className="w-16 h-16 rounded-2xl bg-white border border-slate-100 flex items-center justify-center text-blue-500 font-black text-2xl group-hover:bg-blue-600 group-hover:text-white transition-all shadow-sm">
                            {app.doctorName.charAt(0)}
                          </div>
                          <div>
                            <p className="text-[9px] font-black text-blue-500 uppercase tracking-widest mb-1">{app.specialization}</p>
                            <h3 className="text-2xl font-black text-slate-900 tracking-tight truncate max-w-[180px]">{app.doctorName}</h3>
                          </div>
                        </div>
                        <div className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-sm ${app.status === 'confirmed' ? 'bg-emerald-500 text-white' :
                          app.status === 'completed' ? 'bg-blue-500 text-white' :
                            app.status === 'cancelled' ? 'bg-rose-500 text-white' : 'bg-amber-400 text-white'
                          }`}>
                          {app.status}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-6 mb-10">
                        <div className="p-6 bg-white rounded-3xl border border-slate-100">
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3">Visit Scheduled</p>
                          <div className="flex items-center gap-3">
                            <Calendar className="w-5 h-5 text-slate-300" />
                            <p className="font-bold text-slate-800 text-sm">
                              {app.appointmentDate ? new Date(app.appointmentDate).getDate() + ' ' + new Date(app.appointmentDate).toLocaleString('default', { month: 'short' }) : 'TBD'}
                            </p>
                          </div>
                        </div>
                        <div className="p-6 bg-white rounded-3xl border border-slate-100">
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3">Session Start</p>
                          <div className="flex items-center gap-3">
                            <Clock className="w-5 h-5 text-slate-300" />
                            <p className="font-bold text-slate-800 text-sm">{app.appointmentTime || app.preferredTime}</p>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Fee Settlement</p>
                          <p className="text-2xl font-black text-slate-900 uppercase tracking-tight">PKR {app.consultationFee}</p>
                        </div>
                        {app.status === 'completed' && app.prescription && (
                          <div className="flex gap-2">
                            <button
                              onClick={() => setViewingPrescription(app)}
                              className="flex-1 flex items-center justify-center gap-3 px-6 py-4 bg-[#38b6ff] text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-blue-600 transition-all shadow-xl shadow-blue-500/20"
                            >
                              <FileText className="w-4 h-4" />
                              View Report
                            </button>
                            <button
                              onClick={() => downloadPrescription({ name: app.doctorName, specialization: app.specialization }, { name: patient.name }, app.prescription)}
                              className="px-5 py-4 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10"
                              title="Download PDF"
                            >
                              <Droplet className="w-4 h-4 rotate-180" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-24 space-y-10">
                  <Calendar className="w-24 h-24 text-slate-100 mx-auto" />
                  <div className="space-y-3">
                    <h3 className="text-3xl font-black text-slate-900 uppercase italic">Schedule Empty</h3>
                    <p className="text-slate-400 font-bold max-w-sm mx-auto text-lg">No medical sessions recorded yet. Start your journey by booking a verified specialist.</p>
                  </div>
                  <button onClick={() => setCurrentView('doctors')} className="px-12 py-6 bg-[#38b6ff] text-white rounded-[2.5rem] font-black text-[12px] uppercase tracking-[0.3em] shadow-2xl shadow-blue-500/30 hover:scale-105 active:scale-95 transition-all">
                    Browse Providers
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* VIEW 3: PROFILE */}
        {currentView === 'profile' && (
          <div className="space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="relative bg-white rounded-[4rem] shadow-2xl shadow-blue-100/50 overflow-hidden border-8 border-white">
              <div className="h-48 w-full bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-700"></div>
              <div className="px-12 pb-16">
                <div className="flex flex-col md:flex-row items-end gap-10 -mt-20 mb-12">
                  <div className="relative group">
                    <div className="h-44 w-44 rounded-[3.5rem] bg-white p-2 shadow-2xl rotate-3 group-hover:rotate-0 transition-all duration-700 overflow-hidden border border-slate-100">
                      <img src={patient.profilePic} alt="" className="h-full w-full rounded-[3rem] object-cover bg-slate-50" />
                    </div>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute bottom-2 -right-2 p-4 bg-white text-blue-600 rounded-2xl shadow-2xl hover:bg-blue-50 transition-all border border-blue-50"
                    >
                      <Camera className="w-6 h-6" />
                    </button>
                    <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageSelect} />
                  </div>
                  <div className="flex-1 pb-4">
                    <div className="flex flex-wrap items-center gap-4 mb-4">
                      <h2 className="text-5xl font-black text-slate-900 tracking-tighter uppercase">{patient.name}</h2>
                      <span className="px-5 py-2 bg-emerald-500 text-white text-[10px] font-black uppercase tracking-[0.3em] rounded-full shadow-lg shadow-emerald-500/20">Verified Identity</span>
                    </div>
                    <p className="text-slate-500 font-bold text-lg flex items-center gap-3">
                      <Mail className="w-5 h-5 text-blue-500" /> {patientData?.email}
                      <span className="text-slate-200">|</span>
                      <Phone className="w-5 h-5 text-blue-500" /> {patient.phone || 'Enter Phone'}
                    </p>
                  </div>
                </div>

                {/* Profile Progress */}
                <div className="mb-20 max-w-2xl bg-slate-50 p-8 rounded-[3rem] border border-slate-100">
                  <div className="flex justify-between items-center mb-4 px-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Medical Record Completeness</span>
                    <span className="text-lg font-black text-slate-900">{profileCompletion()}%</span>
                  </div>
                  <div className="h-4 w-full bg-white rounded-full overflow-hidden border border-slate-200">
                    <div className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 transition-all duration-1000" style={{ width: `${profileCompletion()}%` }}></div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
                  {/* Form Section */}
                  <div className="lg:col-span-2 space-y-10 bg-slate-50/50 p-12 rounded-[4rem] border border-slate-100">
                    <h3 className="text-2xl font-black text-slate-900 uppercase italic flex items-center gap-4">
                      <div className="w-1.5 h-7 bg-blue-500 rounded-full"></div>
                      Personal Health Profile
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                      {[
                        { label: 'Full Display Name', type: 'text', value: patient.name, key: 'name' },
                        { label: 'Verified Phone', type: 'text', value: patient.phone, key: 'phone' },
                        { label: 'Registration City', type: 'text', value: patient.location, key: 'location' },
                        { label: 'Current Age', type: 'number', value: patient.age, key: 'age' }
                      ].map(field => (
                        <div key={field.key} className="space-y-3">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{field.label}</label>
                          <input
                            type={field.type}
                            value={field.value}
                            onChange={(e) => setPatient({ ...patient, [field.key]: e.target.value })}
                            className="w-full px-8 py-5 bg-white border-2 border-transparent rounded-3xl focus:border-blue-500/20 focus:outline-none focus:ring-0 font-bold text-slate-700 shadow-sm transition-all"
                          />
                        </div>
                      ))}
                      <div className="space-y-3">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Gender Identification</label>
                        <select
                          value={patient.gender}
                          onChange={(e) => setPatient({ ...patient, gender: e.target.value })}
                          className="w-full px-8 py-5 bg-white border-none rounded-3xl font-bold text-slate-700 shadow-sm focus:ring-2 focus:ring-blue-100"
                        >
                          <option value="male">Male</option>
                          <option value="female">Female</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                      <div className="space-y-3">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Verified Blood Group</label>
                        <select
                          value={patient.bloodGroup}
                          onChange={(e) => setPatient({ ...patient, bloodGroup: e.target.value })}
                          className="w-full px-8 py-5 bg-white border-none rounded-3xl font-bold text-slate-700 shadow-sm focus:ring-2 focus:ring-blue-100"
                        >
                          {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => <option key={bg} value={bg}>{bg}</option>)}
                        </select>
                      </div>
                    </div>
                    <div className="flex justify-start">
                      <button
                        onClick={handleUpdateProfile}
                        disabled={saving}
                        className="px-12 py-6 bg-slate-900 text-white rounded-[2rem] font-black text-[11px] uppercase tracking-[0.3em] shadow-2xl shadow-slate-900/20 hover:bg-blue-600 transition-all active:scale-95 disabled:opacity-50"
                      >
                        {saving ? 'Syncing...' : 'Save Health Profile'}
                      </button>
                    </div>
                  </div>

                  {/* Sidebar Section */}
                  <div className="space-y-10">
                    {/* Insurance Proxy Card */}
                    <div className="bg-slate-900 rounded-[3rem] p-10 relative overflow-hidden shadow-2xl group">
                      <div className="absolute top-[-20%] right-[-20%] w-64 h-64 bg-blue-600/20 rounded-full blur-[80px] group-hover:scale-150 transition-all duration-1000"></div>
                      <div className="relative z-10 space-y-12">
                        <div className="flex justify-between items-start">
                          <Shield className="w-10 h-10 text-white/20" />
                          <span className="text-white/20 font-black text-[9px] uppercase tracking-[0.4em]">Doclink Card</span>
                        </div>
                        <div className="space-y-2">
                          <p className="text-white/40 text-[9px] font-black uppercase tracking-widest">Active Member</p>
                          <p className="text-2xl font-black text-white tracking-widest uppercase truncate">{patient.name}</p>
                        </div>
                        <div className="flex justify-between items-end">
                          <p className="font-mono text-white/60 tracking-[0.2em] text-sm">•••• •••• •••• {patientData?._id?.slice(-4).toUpperCase() || 'SYNC'}</p>
                          <div className="p-3 bg-white/5 rounded-xl border border-white/10">
                            <Droplet className="w-5 h-5 text-rose-500" />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Status Card */}
                    <div className="bg-white rounded-[3rem] p-10 border border-slate-100 shadow-xl shadow-slate-100">
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-8">Account Integrity</h4>
                      <div className="space-y-8">
                        <div className="flex items-center gap-5">
                          <div className="p-4 bg-emerald-50 rounded-2xl text-emerald-500">
                            <CheckCircle className="w-6 h-6" />
                          </div>
                          <div>
                            <p className="text-sm font-black text-slate-900 uppercase tracking-tight">System Access</p>
                            <p className="text-[10px] font-bold text-slate-400 italic">No restrictions detected</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-5">
                          <div className="p-4 bg-blue-50 rounded-2xl text-blue-500">
                            <Shield className="w-6 h-6" />
                          </div>
                          <div>
                            <p className="text-sm font-black text-slate-900 uppercase tracking-tight">Identity Vault</p>
                            <p className="text-[10px] font-bold text-slate-400 italic">Documents verified locally</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Analytic Trigger Card */}
                    <div className="bg-gradient-to-br from-[#38b6ff] to-blue-700 rounded-[3rem] p-10 text-white shadow-2xl shadow-blue-500/30">
                      <Heart className="w-10 h-10 mb-8 text-white/20 animate-pulse" />
                      <h4 className="text-2xl font-black uppercase tracking-tighter leading-none mb-4 italic">Health Analytics<br />Integrated</h4>
                      <p className="text-white/60 text-xs font-bold leading-relaxed mb-8">Your clinical charts and visit data are synced across all medical providers.</p>
                    </div>
                  </div>
                </div>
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