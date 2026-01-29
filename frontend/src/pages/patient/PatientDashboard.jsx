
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
  Droplet,
  Briefcase,
  Sun,
  Moon,
  Sparkles
} from "lucide-react";
import { useTheme } from "../../contexts/ThemeContext";
import PatientNavbar from "../../components/patient/PatientNavbar";
import FeedbackModal from "../../components/patient/FeedbackModal";
import BookingModal from "../../components/patient/BookingModal";
import DoctorPublicProfile from "../../components/patient/DoctorPublicProfile";
import AppointmentProgressBar from "../../components/patient/AppointmentProgressBar";
import AIRecordModal from "../../components/patient/AIRecordModal";
import DoctorAvatar from "../../components/doctor/DoctorAvatar";
import Breadcrumbs from "../../components/Breadcrumbs";
import PatientAnalytics from "../../components/patient/PatientAnalytics";
import PatientBannerSlider from "../../components/patient/PatientBannerSlider";
import PrescriptionView from "../../components/doctor/PrescriptionView";
import { downloadPrescription } from "../../utils/prescriptionPDF";
import toast from 'react-hot-toast';


const PatientDashboard = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme, isDark } = useTheme();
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

  const [patientEdit, setPatientEdit] = useState({ ...patient });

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
  const [showAIModal, setShowAIModal] = useState(false);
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

              const profileUpdate = {
                name: p.name || parsed.name,
                phone: p.phone || "",
                location: p.city || "",
                gender: p.gender || "male",
                bloodGroup: p.bloodGroup || "O+",
                age: p.dateOfBirth ? new Date().getFullYear() - new Date(p.dateOfBirth).getFullYear() : "",
                profilePic: formattedPic,
              };

              setPatient(profileUpdate);
              setPatientEdit(profileUpdate);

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
          name: patientEdit.name,
          phone: patientEdit.phone,
          city: patientEdit.location,
          gender: patientEdit.gender,
          bloodGroup: patientEdit.bloodGroup
        })
      });
      if (res.success) {
        setPatient({ ...patientEdit });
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

  const handleBookAppointment = async (doctorOrId) => {
    if (!isLoggedIn) {
      toast.error('Please login to book an appointment');
      navigate('/patient/login');
      return;
    }

    const doctor = typeof doctorOrId === 'object' ? doctorOrId : doctors.find(d => d.id === doctorOrId);
    if (!doctor) {
      console.error("Doctor not found for booking:", doctorOrId);
      return;
    }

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
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans selection:bg-blue-100 dark:selection:bg-blue-900 transition-colors duration-300">
      <PatientNavbar
        isLoggedIn={isLoggedIn}
        patientName={patientData?.name}
        profileImage={patient.profilePic}
        onLogout={handleLogout}
        onViewChange={(v) => setCurrentView(v)}
      />

      {/* HEADER SECTION - COMPACT & FUNCTIONAL */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 sticky top-16 z-30 transition-all duration-300">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">

            {/* Greeting Group */}
            <div className="flex items-center gap-4 animate-in fade-in slide-in-from-left-4 duration-700">
              <div className="hidden md:flex h-14 w-14 rounded-2xl bg-blue-50 dark:bg-blue-950 items-center justify-center text-blue-500 dark:text-blue-400 shadow-sm border border-blue-100 dark:border-blue-900">
                <Activity className="w-7 h-7" />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                  Welcome, <span className="text-[#38b6ff] dark:text-[#5cc4ff]">{patient.name?.split(' ')[0] || 'Friend'}</span>
                </h1>
                <p className="text-slate-500 dark:text-slate-400 font-bold text-sm">Your Personal Health Control Center</p>
              </div>
            </div>

            {/* Navigation Tabs - Clean & Pill Shaped */}
            <div className="flex p-1.5 bg-slate-100/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl overflow-x-auto no-scrollbar border border-slate-200 dark:border-slate-700">
              <button
                onClick={() => setCurrentView('doctors')}
                className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-300 whitespace-nowrap ${currentView === 'doctors'
                  ? 'bg-white dark:bg-slate-700 text-[#38b6ff] dark:text-[#5cc4ff] shadow-sm ring-1 ring-black/5 dark:ring-white/10'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-white/50 dark:hover:bg-slate-700/50'
                  }`}
              >
                <Search className="w-4 h-4" />
                Find Doctors
              </button>
              <button
                onClick={() => setCurrentView('appointments')}
                className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-300 whitespace-nowrap ${currentView === 'appointments'
                  ? 'bg-white dark:bg-slate-700 text-[#38b6ff] dark:text-[#5cc4ff] shadow-sm ring-1 ring-black/5 dark:ring-white/10'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-white/50 dark:hover:bg-slate-700/50'
                  }`}
              >
                <Calendar className="w-4 h-4" />
                My Sessions
              </button>
              <button
                onClick={() => setCurrentView('profile')}
                className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-300 whitespace-nowrap ${currentView === 'profile'
                  ? 'bg-white dark:bg-slate-700 text-[#38b6ff] dark:text-[#5cc4ff] shadow-sm ring-1 ring-black/5 dark:ring-white/10'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-white/50 dark:hover:bg-slate-700/50'
                  }`}
              >
                <User className="w-4 h-4" />
                Profile
              </button>
            </div>

          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-6 py-12">
        {/* VIEW 1: DISCOVERY (FIND DOCTOR) */}
        {currentView === 'doctors' && (
          <div className="space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
            {/* Simple Search Header */}
            <div className="text-center space-y-4 mb-4">
              <h2 className="text-4xl md:text-5xl font-black text-slate-900 dark:text-slate-100 tracking-tighter">Find Your <span className="text-[#38b6ff] dark:text-[#5cc4ff]">Doctor</span></h2>
              <p className="text-xl text-slate-500 dark:text-slate-400 font-medium">Search by name or specialist type below.</p>

              <button
                onClick={() => setShowAIModal(true)}
                className="mt-8 px-12 py-6 bg-gradient-to-br from-[#38b6ff] via-[#38b6ff] to-[#0f172a] text-white rounded-[2.5rem] font-black uppercase tracking-[0.2em] text-[11px] shadow-[0_20px_50px_-15px_rgba(56,182,255,0.4)] hover:shadow-[0_30px_60px_-12px_rgba(56,182,255,0.5)] transform hover:-translate-y-1.5 active:translate-y-0 transition-all duration-500 flex items-center justify-center gap-6 mx-auto group relative overflow-hidden"
              >
                {/* Glossy Overlay */}
                <div className="absolute inset-0 bg-gradient-to-tr from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                <div className="relative z-10 flex items-center gap-5">
                  <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center group-hover:scale-110 group-hover:rotate-[15deg] transition-all duration-500 border border-white/20 shadow-inner">
                    <Sparkles className="w-6 h-6 text-white animate-pulse" />
                  </div>
                  <div className="text-left">
                    <span className="block leading-none mb-1">Describe Symptoms</span>
                    <span className="block text-[8px] text-white/60 tracking-[0.3em] font-bold">AI SMART DIAGNOSTIC ASSIST</span>
                  </div>
                </div>
              </button>
            </div>




            <div className="bg-white dark:bg-slate-900 rounded-[3rem] p-8 shadow-xl shadow-slate-200/50 dark:shadow-slate-950/50 border border-slate-100 dark:border-slate-800">
              <div className="flex flex-col gap-6">
                <div className="flex flex-col md:flex-row gap-6">
                  <div className="flex-1 relative">
                    <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-slate-400 dark:text-slate-500" />
                    <input
                      type="text"
                      placeholder="Search doctor..."
                      className="w-full pl-16 pr-6 py-5 bg-slate-50 dark:bg-slate-800 rounded-[2rem] text-lg font-bold text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900 transition-all"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                  <div className="md:w-1/3">
                    <select
                      className="w-full px-8 py-5 bg-slate-50 dark:bg-slate-800 rounded-[2rem] text-lg font-bold text-slate-600 dark:text-slate-300 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900 cursor-pointer appearance-none"
                      value={selectedSpecialty}
                      onChange={(e) => setSelectedSpecialty(e.target.value)}
                    >
                      {currentSpecialties.map(s => <option key={s} value={s === 'All Specialties' ? 'all' : s.toLowerCase()}>{s}</option>)}
                    </select>
                  </div>
                </div>

                {/* Nearby Toggle */}
                <div className="flex justify-center">
                  <button
                    onClick={() => {
                      if (showNearbyOnly) {
                        setShowNearbyOnly(false);
                        toast.success("Showing all locations");
                      } else {
                        if (!navigator.geolocation) {
                          toast.error("Geolocation is not supported by your browser");
                          return;
                        }
                        const loadingToast = toast.loading("Locating nearby experts...");
                        navigator.geolocation.getCurrentPosition(
                          (position) => {
                            setUserCoords({
                              lat: position.coords.latitude,
                              lng: position.coords.longitude
                            });
                            setShowNearbyOnly(true);
                            toast.success("Found experts within 800m", { id: loadingToast });
                          },
                          (error) => {
                            console.error(error);
                            toast.error("Location access denied or unavailable", { id: loadingToast });
                          }
                        );
                      }
                    }}
                    className={`flex items-center gap-3 px-8 py-3 rounded-2xl font-black uppercase tracking-widest text-xs transition-all shadow-lg active:scale-95 ${showNearbyOnly ? 'bg-emerald-500 text-white shadow-emerald-500/30' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                  >
                    <MapPin className="w-4 h-4" />
                    {showNearbyOnly ? "Nearby Mode Active (800m)" : "Find Nearby Experts (800m)"}
                  </button>
                </div>
              </div>
            </div>

            {/* Doctors Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {loading ? (
                <div className="col-span-full py-20 text-center">
                  <div className="animate-spin w-12 h-12 border-4 border-blue-200 border-t-blue-500 rounded-full mx-auto mb-4"></div>
                  <p className="text-slate-400 font-bold uppercase tracking-widest">Searching Experts...</p>
                </div>
              ) : filtered.length === 0 ? (
                <div className="col-span-full py-20 text-center bg-white dark:bg-slate-900 rounded-[3rem] border-2 border-dashed border-slate-200 dark:border-slate-800">
                  <p className="text-2xl font-black text-slate-300 uppercase mb-4">No Doctors Found</p>
                  <button
                    onClick={() => { setSearchTerm(''); setSelectedSpecialty('all'); }}
                    className="px-8 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-400 rounded-2xl font-bold transition-all"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                filtered.map((doc) => (
                  <div
                    key={doc.id}
                    className="group relative bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-xl shadow-slate-200/40 dark:shadow-slate-950/20 hover:shadow-2xl hover:border-blue-200 dark:hover:border-blue-900/50 transition-all duration-500 overflow-hidden"
                  >
                    {/* Professional Header Section */}
                    <div className="p-6 pb-0">
                      <div className="flex justify-between items-start">
                        {/* Profile Image with subtle border */}
                        <div className="relative">
                          <div className="w-20 h-20 rounded-3xl overflow-hidden ring-4 ring-slate-50 dark:ring-slate-800 group-hover:scale-105 transition-transform duration-500 shadow-inner">
                            <DoctorAvatar doctor={doc} size="md" className="w-full h-full object-cover" />
                          </div>
                          {/* Verification Badge */}
                          <div className="absolute -bottom-1 -right-1 bg-blue-500 text-white p-1 rounded-lg shadow-lg border-2 border-white dark:border-slate-900">
                            <CheckCircle className="w-3.5 h-3.5" />
                          </div>
                        </div>

                        {/* Status Badges Stacked */}
                        <div className="flex flex-col gap-2 items-end">
                          <div className="flex items-center gap-1.5 bg-yellow-50 dark:bg-yellow-950/20 px-3 py-1.5 rounded-xl border border-yellow-100 dark:border-yellow-900/30">
                            <Star className="w-3.5 h-3.5 fill-yellow-500 text-yellow-500" />
                            <span className="text-[11px] font-black text-yellow-700 dark:text-yellow-500">{doc.rating > 0 ? doc.rating : 'New'}</span>
                          </div>
                          <div className="flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/20 px-3 py-1.5 rounded-xl border border-emerald-100 dark:border-emerald-900/30">
                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            <span className="text-[10px] font-black text-emerald-700 dark:text-emerald-500 uppercase tracking-tighter">Verified</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Content Section */}
                    <div className="p-7" onClick={() => handleViewProfile(doc)}>
                      <div className="mb-6">
                        <h3 className="text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight leading-tight mb-1 group-hover:text-blue-600 transition-colors uppercase truncate">
                          Dr. {doc.name}
                        </h3>
                        <div className="flex items-center gap-2">
                          <span className="text-blue-500 font-black text-[10px] tracking-widest uppercase py-1 px-2.5 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                            {doc.specialty}
                          </span>
                        </div>
                      </div>

                      {/* Location Row - More Professional Implementation */}
                      <div className="flex items-center justify-between gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700 mb-6 group/loc">
                        <div className="flex items-center gap-3 overflow-hidden">
                          <div className="p-2.5 bg-white dark:bg-slate-700 rounded-xl shadow-sm">
                            <MapPin className="w-4 h-4 text-slate-400" />
                          </div>
                          <div className="overflow-hidden">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Clinic Center</p>
                            <p className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate tracking-tight">{doc.location || 'Central Clinic'} • {doc.city}</p>
                          </div>
                        </div>

                        {/* Integrated Navigation Button */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const lat = doc.coordinates?.coordinates?.[1] || doc.coordinates?.[1];
                            const lng = doc.coordinates?.coordinates?.[0] || doc.coordinates?.[0];
                            if (lat && lng && lat !== 0 && lng !== 0) {
                              window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`, '_blank');
                            } else {
                              const query = encodeURIComponent(`${doc.location || 'Clinic'}, ${doc.city}`);
                              window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
                            }
                          }}
                          className="flex-shrink-0 w-10 h-10 bg-[#38b6ff] text-white rounded-xl shadow-lg shadow-blue-500/20 hover:scale-110 active:scale-95 transition-all flex items-center justify-center group-hover/loc:rotate-12"
                          title="Navigate to Clinic"
                        >
                          <Navigation className="w-5 h-5" />
                        </button>
                      </div>

                      {/* Professional Stats Grid */}
                      <div className="grid grid-cols-2 gap-4 mb-8">
                        <div className="flex flex-col">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-2">
                            <Activity className="w-3 h-3" /> Experience
                          </span>
                          <span className="text-sm font-black text-slate-900 dark:text-slate-100 tracking-tight">{doc.experience || '1+'} Years Practice</span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-2">
                            <DollarSign className="w-3 h-3" /> Consultation
                          </span>
                          <span className="text-sm font-black text-blue-600 dark:text-blue-400 tracking-tight">{doc.fees} PKR</span>
                        </div>
                      </div>

                      {/* Action CTA */}
                      <button
                        className="w-full py-4.5 bg-gradient-to-r from-[#38b6ff] to-[#0f172a] text-white rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] shadow-2xl shadow-blue-500/20 transform hover:-translate-y-1 active:translate-y-0 transition-all flex items-center justify-center gap-3"
                        onClick={(e) => { e.stopPropagation(); handleBookAppointment(doc); }}
                      >
                        <Calendar className="w-4 h-4" />
                        Book Initial Session
                      </button>
                    </div>

                    {/* Subtle Overlay Decoration */}
                    <div className="absolute -top-10 -right-10 w-32 h-32 bg-blue-500/5 rounded-full blur-3xl pointer-events-none group-hover:bg-blue-500/10 transition-colors" />
                  </div>
                ))
              )}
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
                  <div key={app._id} className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] shadow-xl border border-slate-50 dark:border-slate-800 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 bg-slate-50 dark:bg-slate-800 rounded-bl-[2rem]">
                      <span className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest ${app.status === 'confirmed' ? 'bg-emerald-100 text-emerald-600' :
                        app.status === 'completed' ? 'bg-blue-100 text-blue-600' :
                          app.status === 'cancelled' ? 'bg-red-100 text-red-600' : 'bg-yellow-100 text-yellow-600'
                        }`}>
                        {app.status}
                      </span>
                    </div>

                    <h3 className="text-2xl font-black text-slate-900 dark:text-slate-100 mb-1">{app.doctorName}</h3>
                    <p className="text-slate-400 font-bold text-sm uppercase tracking-wide mb-6">{app.specialization}</p>

                    <div className="space-y-4 mb-8">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center text-blue-500">
                          <Calendar className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Date</p>
                          <p className="text-lg font-bold text-slate-800 dark:text-slate-200">
                            {app.appointmentDate ? new Date(app.appointmentDate).getDate() + ' ' + new Date(app.appointmentDate).toLocaleString('default', { month: 'long' }) : 'Pending'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-500">
                          <Clock className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Time</p>
                          <p className="text-lg font-bold text-slate-800 dark:text-slate-200">{app.appointmentTime || app.preferredTime || 'Pending'}</p>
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
                      <div className="w-full py-4 bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-500 text-center rounded-2xl font-bold text-xs uppercase tracking-widest">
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
        )
        }

        {/* VIEW 3: PROFILE */}
        {
          currentView === 'profile' && (
            <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
              <div className="bg-white dark:bg-slate-900 rounded-[3rem] p-8 md:p-12 shadow-xl border border-slate-50 dark:border-slate-800 max-w-4xl mx-auto">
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
                  <h2 className="text-3xl font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight">{patient.name}</h2>
                  <p className="text-slate-400 font-bold">{patientData?.email}</p>
                </div>

                <div className="space-y-6">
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
                      <label className="block text-sm font-black text-slate-700 dark:text-slate-300 uppercase tracking-wide mb-2 ml-2">Phone Number</label>
                      <input
                        type="text"
                        value={patientEdit.phone}
                        onChange={(e) => setPatientEdit({ ...patientEdit, phone: e.target.value })}
                        className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-black text-slate-700 dark:text-slate-300 uppercase tracking-wide mb-2 ml-2">City / Location</label>
                      <input
                        type="text"
                        value={patientEdit.location}
                        onChange={(e) => setPatientEdit({ ...patientEdit, location: e.target.value })}
                        className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900"
                      />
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
                        {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => <option key={bg} value={bg}>{bg}</option>)}
                      </select>
                    </div>
                  </div>

                  <button
                    onClick={handleUpdateProfile}
                    disabled={saving}
                    className="w-full py-5 bg-gradient-to-r from-[#38b6ff] to-[#0f172a] text-white rounded-2xl font-black uppercase tracking-widest hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-blue-500/20 mt-8"
                  >
                    {saving ? 'Saving...' : 'Save Profile Changes'}
                  </button>

                  {/* Appearance Settings Section */}
                  <div className="mt-12 pt-8 border-t border-slate-100 dark:border-slate-800">
                    <h3 className="text-xl font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight mb-6">Appearance</h3>
                    <div className="flex items-center justify-between p-6 bg-slate-50 dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700">
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${isDark ? 'bg-blue-500/20 text-blue-400' : 'bg-yellow-100 text-yellow-600'}`}>
                          {isDark ? <Moon className="w-6 h-6" /> : <Sun className="w-6 h-6" />}
                        </div>
                        <div>
                          <p className="font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight">Theme Mode</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest">
                            Currently using {isDark ? 'Dark' : 'Light'} Mode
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
          )
        }
      </main >

      {/* VIEW 4: PRESCRIPTION VIEWER */}
      {
        viewingPrescription && (
          <PrescriptionView
            isOpen={!!viewingPrescription}
            onClose={() => setViewingPrescription(null)}
            appointment={viewingPrescription}
            doctor={viewingPrescription.doctorId}
          />
        )
      }

      {/* AI DOCTOR FINDER MODAL */}
      <AIRecordModal
        isOpen={showAIModal}
        onClose={() => setShowAIModal(false)}
        onBookDoctor={(doc) => {
          setShowAIModal(false);
          handleBookAppointment(doc);
        }}
      />

      {/* MODALS */}
      {
        showPreviewModal && (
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
                  className="flex-1 py-6 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-[2rem] font-black text-[11px] uppercase tracking-widest hover:bg-slate-200 dark:hover:bg-slate-700 transition-all border border-slate-200 dark:border-slate-700"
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
                  className="flex-[2] py-6 bg-gradient-to-r from-[#38b6ff] to-[#0f172a] text-white rounded-[2rem] font-black text-[11px] uppercase tracking-widest hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-blue-500/20"
                >
                  {uploading ? 'Linking...' : 'Confirm Sync'}
                </button>
              </div>
            </div>
          </div>
        )
      }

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
          if (profileDoctor) {
            setShowProfileModal(false);
            handleBookAppointment(profileDoctor.id || profileDoctor._id);
          }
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