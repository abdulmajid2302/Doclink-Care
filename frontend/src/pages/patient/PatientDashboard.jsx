
import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import api, { API_URL } from "../../utils/api";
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
import Footer from "../../components/common/Footer";
import { DoctorCardSkeleton, AppointmentCardSkeleton } from "../../components/patient/SkeletonLoaders";

const PatientDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme, isDark } = useTheme();
  const fileInputRef = useRef(null);

  // States
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    try {
      const stored = localStorage.getItem('patientData');
      if (stored) {
        const parsed = JSON.parse(stored);
        return parsed.isAuthenticated === true;
      }
    } catch (e) { }
    return false;
  });

  const [patientData, setPatientData] = useState(() => {
    try {
      const stored = localStorage.getItem('patientData');
      if (stored) return JSON.parse(stored);
    } catch (e) { }
    return null;
  });

  const [patient, setPatient] = useState(() => {
    const defaultPatient = {
      name: "Guest",
      phone: "",
      age: "",
      location: "",
      gender: "male",
      bloodGroup: "",
      profilePic: "https://api.dicebear.com/7.x/avataaars/svg?seed=Patient",
      upcomingAppointments: 0,
      lastVisit: null
    };

    try {
      const stored = localStorage.getItem('patientData');
      if (stored) {
        const parsed = JSON.parse(stored);
        return { ...defaultPatient, name: parsed.name || "Guest", profilePic: parsed.profilePic || defaultPatient.profilePic };
      }
    } catch (e) { }
    return defaultPatient;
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
                ? (p.profileImage.startsWith('http') ? p.profileImage : `${API_URL.replace(/\/$/, "")}/${p.profileImage.replace(/\\/g, '/').replace(/^\//, '')}`)
                : "https://api.dicebear.com/7.x/avataaars/svg?seed=" + (p.name || "Patient");

              const profileUpdate = {
                name: p.name || parsed.name,
                phone: p.phone || "",
                location: p.city || "",
                gender: p.gender || "male",
                bloodGroup: p.bloodGroup || "",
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
          if (err.message === 'Unauthorized' || err.status === 401) {
            setIsLoggedIn(false);
            setPatientData(null);
          }
        }
      }
    };
    fetchPatientProfile();
    fetchDoctors();
    fetchAppointments();
  }, []);

  // Handle URL hash navigation (e.g., /patient#profile, /patient#appointments)
  useEffect(() => {
    const hash = window.location.hash.replace('#', '');
    if (hash === 'profile' || hash === 'appointments' || hash === 'doctors') {
      setCurrentView(hash);
    }
  }, [location.hash]);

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
          fees: d.consultationFee || 0,
          specialty: d.specialization,
          rating: d.rating || 4.9,
          experience: d.experience || 0,
          city: d.city || 'Private Clinic',
          location: d.address || d.clinicName || 'Clinical Center',
          availableToday: true,
          nextSlot: 'Today, 4:00 PM'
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
      if (file.size > 2 * 1024 * 1024) {
        toast.error("Image size must be less than 2MB");
        return;
      }
      setPreviewUrl(URL.createObjectURL(file));
      setSelectedFile(file);
      setShowPreviewModal(true);
    }
  };

  const currentSpecialties = ["All Specialties", ...new Set(doctors.map(d => d.specialty).filter(Boolean))];

  const filtered = doctors.filter(d => {
    const s = searchTerm.toLowerCase();
    const textMatch = (d.name.toLowerCase().includes(s) || d.specialty.toLowerCase().includes(s));
    const specialtyMatch = (selectedSpecialty === 'all' || d.specialty.toLowerCase() === selectedSpecialty.toLowerCase());

    let locationMatch = true;
    if (showNearbyOnly && userCoords) {
      // Safe check for doctor coords logic (handling both GeoJSON and simple array/object formats)
      const docLat = d.coordinates?.coordinates?.[1] || d.coordinates?.[1] || d.lat;
      const docLng = d.coordinates?.coordinates?.[0] || d.coordinates?.[0] || d.lng;

      if (docLat && docLng) {
        const R = 6371; // Radius of the earth in km
        const dLat = (docLat - userCoords.lat) * Math.PI / 180;
        const dLon = (docLng - userCoords.lng) * Math.PI / 180;
        const a =
          Math.sin(dLat / 2) * Math.sin(dLat / 2) +
          Math.cos(userCoords.lat * Math.PI / 180) * Math.cos(docLat * Math.PI / 180) *
          Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        const dist = R * c;
        locationMatch = dist <= 10; // 10km radius
      } else {
        locationMatch = false; // Filter out if no coords
      }
    }

    return textMatch && specialtyMatch && locationMatch;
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
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans selection:bg-blue-100 dark:selection:bg-blue-900 transition-colors duration-300 flex flex-col">
      <div className="flex-1 flex flex-col">
        <PatientNavbar
          isLoggedIn={isLoggedIn}
          patientName={patientData?.name}
          profileImage={patient.profilePic}
          onLogout={handleLogout}
        />

        {/* HEADER SECTION - COMPACT & FUNCTIONAL */}
        <div className="bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 sticky top-16 z-30 transition-all duration-300">
          <div className="max-w-7xl mx-auto px-4 md:px-6 py-4 md:py-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">

              {/* Greeting Group */}
              <div className="flex items-center gap-4 animate-in fade-in slide-in-from-left-4 duration-700">
                <div className="hidden sm:flex h-12 w-12 md:h-14 md:w-14 rounded-2xl bg-blue-50 dark:bg-blue-950 items-center justify-center text-blue-500 dark:text-blue-400 shadow-sm border border-blue-100 dark:border-blue-900">
                  <Activity className="w-6 h-6 md:w-7 md:h-7" />
                </div>
                <div>
                  <h1 className="text-xl md:text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                    Hi, <span className="text-[#38b6ff] dark:text-[#5cc4ff]">{patient.name?.split(' ')[0] || 'Friend'}</span>
                  </h1>
                  <p className="text-slate-500 dark:text-slate-400 font-bold text-xs md:text-sm hidden xs:block">Your Health Control Center</p>
                </div>
              </div>

              {/* Navigation Tabs - Clean & Pill Shaped */}
              <div className="flex p-1 bg-slate-100/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl md:rounded-2xl overflow-x-auto no-scrollbar border border-slate-200 dark:border-slate-700">
                <button
                  onClick={() => { setCurrentView('doctors'); window.location.hash = 'doctors'; }}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 md:px-6 py-2.5 md:py-3 rounded-lg md:rounded-xl text-[10px] md:text-xs font-black uppercase tracking-widest transition-all duration-300 whitespace-nowrap ${currentView === 'doctors'
                    ? 'bg-white dark:bg-slate-700 text-[#38b6ff] dark:text-[#5cc4ff] shadow-sm ring-1 ring-black/5 dark:ring-white/10'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                    }`}
                >
                  <Search className="w-3.5 h-3.5 md:w-4 md:h-4" />
                  Doctors
                </button>
                <button
                  onClick={() => { setCurrentView('appointments'); window.location.hash = 'appointments'; }}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 md:px-6 py-2.5 md:py-3 rounded-lg md:rounded-xl text-[10px] md:text-xs font-black uppercase tracking-widest transition-all duration-300 whitespace-nowrap ${currentView === 'appointments'
                    ? 'bg-white dark:bg-slate-700 text-[#38b6ff] dark:text-[#5cc4ff] shadow-sm ring-1 ring-black/5 dark:ring-white/10'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                    }`}
                >
                  <Calendar className="w-3.5 h-3.5 md:w-4 md:h-4" />
                  Sessions
                </button>
                <button
                  onClick={() => { setCurrentView('profile'); window.location.hash = 'profile'; }}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 md:px-6 py-2.5 md:py-3 rounded-lg md:rounded-xl text-[10px] md:text-xs font-black uppercase tracking-widest transition-all duration-300 whitespace-nowrap ${currentView === 'profile'
                    ? 'bg-white dark:bg-slate-700 text-[#38b6ff] dark:text-[#5cc4ff] shadow-sm ring-1 ring-black/5 dark:ring-white/10'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                    }`}
                >
                  <User className="w-3.5 h-3.5 md:w-4 md:h-4" />
                  Profile
                </button>
              </div>

            </div>
          </div>
        </div>

        <main className="w-full max-w-[1920px] mx-auto px-4 md:px-8 py-8 md:py-12">
          {/* VIEW 1: DISCOVERY (FIND DOCTOR) */}
          {currentView === 'doctors' && (
            <div className="space-y-8 md:space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
              {/* Simple Search Header */}
              <div className="text-center space-y-3 mb-2">
                <h2 className="text-2xl md:text-5xl font-black text-slate-900 dark:text-slate-100 tracking-tighter">Find Your <span className="text-[#38b6ff] dark:text-[#5cc4ff]">Doctor</span></h2>
                <p className="text-base md:text-xl text-slate-500 dark:text-slate-400 font-medium">Search by name or specialist below.</p>

                <button
                  onClick={() => setShowAIModal(true)}
                  className="mt-4 md:mt-8 px-6 md:px-12 py-3 md:py-6 bg-gradient-to-br from-[#38b6ff] via-[#38b6ff] to-[#0f172a] text-white rounded-2xl md:rounded-[2.5rem] font-black uppercase tracking-widest text-[9px] md:text-[11px] shadow-lg md:shadow-[0_20px_50px_-15px_rgba(56,182,255,0.4)] hover:shadow-xl transform hover:-translate-y-1 active:translate-y-0 transition-all duration-500 flex items-center justify-center gap-3 md:gap-6 mx-auto group relative overflow-hidden"
                >
                  {/* Glossy Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                  <div className="relative z-10 flex items-center gap-3 md:gap-5">
                    <div className="w-8 h-8 md:w-12 md:h-12 rounded-xl md:rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center group-hover:scale-110 group-hover:rotate-[15deg] transition-all duration-500 border border-white/20 shadow-inner">
                      <Sparkles className="w-4 h-4 md:w-6 md:h-6 text-white animate-pulse" />
                    </div>
                    <div className="text-left">
                      <span className="block leading-none mb-0.5 md:mb-1">Describe Symptoms</span>
                      <span className="block text-[6px] md:text-[8px] text-white/60 tracking-[0.2em] md:tracking-[0.3em] font-bold">AI SMART DIAGNOSTIC</span>
                    </div>
                  </div>
                </button>
              </div>
              <div className="w-full bg-white dark:bg-slate-950 rounded-3xl md:rounded-[3rem] p-6 md:p-8 lg:p-10 shadow-xl border border-slate-100 dark:border-slate-800">
                <div className="flex flex-col xl:flex-row items-stretch xl:items-center gap-6">
                  {/* Search Input - Grows */}
                  <div className="flex-[2] relative">
                    <Search className="absolute left-6 md:left-8 top-1/2 -translate-y-1/2 w-6 h-6 md:w-7 md:h-7 text-slate-400 dark:text-slate-500" />
                    <input
                      type="text"
                      placeholder="Search doctor..."
                      className="w-full pl-16 md:pl-20 pr-6 md:pr-8 py-5 md:py-6 bg-slate-50 dark:bg-slate-800 rounded-3xl md:rounded-[2.5rem] text-lg md:text-xl font-bold text-slate-800 dark:text-slate-200 focus:outline-none transition-all"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>

                  {/* Filters Group */}
                  <div className="flex flex-col md:flex-row gap-4 flex-1">
                    <div className="flex-1">
                      <select
                        className="w-full h-full px-8 md:px-10 py-5 md:py-6 bg-slate-50 dark:bg-slate-800 rounded-3xl md:rounded-[2.5rem] text-lg md:text-xl font-bold text-slate-600 dark:text-slate-300 focus:outline-none cursor-pointer appearance-none"
                        value={selectedSpecialty}
                        onChange={(e) => setSelectedSpecialty(e.target.value)}
                      >
                        {currentSpecialties.map(s => <option key={s} value={s === 'All Specialties' ? 'all' : s.toLowerCase()}>{s}</option>)}
                      </select>
                    </div>

                    {/* Nearby Toggle */}
                    <button
                      onClick={() => {
                        if (showNearbyOnly) {
                          setShowNearbyOnly(false);
                          toast.success("Nearby filter cleared");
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
                              toast.dismiss(loadingToast);
                              toast.success("Found experts within 10km");
                            },
                            (error) => {
                              console.error(error);
                              toast.dismiss(loadingToast);
                              toast.error("Location access denied. Please enable permissions.");
                            },
                            { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
                          );
                        }
                      }}
                      className={`flex items-center justify-center gap-3 px-8 py-4 rounded-3xl md:rounded-[2.5rem] font-black uppercase tracking-widest text-[10px] md:text-sm transition-all shadow-md active:scale-95 whitespace-nowrap ${showNearbyOnly ? 'bg-emerald-500 text-white shadow-emerald-500/30' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                    >
                      <MapPin className="w-5 h-5" />
                      {showNearbyOnly ? "Nearby Active" : "Find Nearby"}
                    </button>
                  </div>
                </div>
              </div>

              {/* Doctors Grid */}
              <div className="max-w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                {loading ? (
                  <div className="col-span-full py-20 text-center">
                    <div className="animate-spin w-12 h-12 border-4 border-blue-200 border-t-blue-500 rounded-full mx-auto mb-4"></div>
                    <p className="text-slate-400 font-bold uppercase tracking-widest">Searching Experts...</p>
                  </div>
                ) : filtered.length === 0 ? (
                  <div className="col-span-full py-20 text-center bg-white dark:bg-slate-950 rounded-[3rem] border-2 border-dashed border-slate-200 dark:border-slate-800">
                    <p className="text-2xl font-black text-slate-300 uppercase mb-4">No Doctors Found</p>
                    <button
                      onClick={() => { setSearchTerm(''); setSelectedSpecialty('all'); }}
                      className="px-8 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-400 rounded-2xl font-bold transition-all"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : loading ? (
                  Array(6).fill(0).map((_, i) => <DoctorCardSkeleton key={i} />)
                ) : (
                  filtered.map((doc) => (
                    <div
                      key={doc.id}
                      className="group relative bg-white dark:bg-slate-950 rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-lg hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col h-full"
                    >
                      {/* Top Section - Image/Initial */}
                      <div className="h-[150px] md:h-[220px] bg-[#38b6ff] relative flex items-center justify-center overflow-hidden shrink-0 transition-all duration-300">
                        {/* Pattern Overlay */}
                        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_1px_1px,#fff_1px,transparent_0)] [background-size:20px_20px]" />

                        {doc.profileImage ? (
                          <img
                            src={doc.profileImage}
                            alt={doc.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                          />
                        ) : (
                          <span className="text-6xl md:text-8xl font-black text-white/90 uppercase tracking-tighter select-none">
                            {doc.name.charAt(0)}
                          </span>
                        )}

                        {/* Rating Badge */}
                        <div className="absolute top-3 left-3 md:top-5 md:left-5 bg-white/95 backdrop-blur-md px-2 md:px-3 py-1 md:py-1.5 rounded-full flex items-center gap-1 md:gap-1.5 shadow-sm">
                          <Star className="w-3 h-3 md:w-3.5 md:h-3.5 fill-yellow-400 text-yellow-400" />
                          <span className="font-bold text-slate-800 text-[10px] md:text-xs">{doc.rating > 0 ? doc.rating : '4.9'}</span>
                        </div>
                      </div>

                      {/* Content Section */}
                      <div className="flex-1 p-4 md:p-6 flex flex-col bg-white dark:bg-slate-950 relative z-10" onClick={() => handleViewProfile(doc)}>

                        {/* Header: Name & Spec */}
                        <div className="flex justify-between items-start mb-4 md:mb-6">
                          <div className="space-y-0.5 md:space-y-1">
                            <h3 className="text-lg md:text-2xl font-black text-slate-900 dark:text-slate-50 uppercase tracking-tight leading-none group-hover:text-[#38b6ff] transition-colors line-clamp-2">
                              Dr. {doc.name.replace(/^(Dr\.|Dr)\s*/i, '')}
                            </h3>
                            <p className="text-[10px] md:text-xs font-bold text-[#38b6ff] tracking-[0.15em] uppercase pt-1">
                              {doc.specialty}
                            </p>
                          </div>
                          {/* Verified Icon */}
                          <div className="text-blue-500">
                            <Shield className="w-5 h-5 md:w-6 md:h-6 fill-blue-50" />
                          </div>
                        </div>

                        {/* Stats Grid - Clean Professional Look */}
                        <div className="grid grid-cols-2 gap-2 md:gap-3 mb-4 md:mb-6">
                          {/* Experience */}
                          <div className="bg-white dark:bg-slate-900 p-2 md:p-3 rounded-2xl border border-slate-100 dark:border-slate-800 flex flex-col items-center text-center gap-0.5 md:gap-1 shadow-sm">
                            <p className="text-[8px] md:text-[10px] font-bold text-slate-400 uppercase tracking-wider">Experience</p>
                            <p className="text-sm md:text-base font-black text-slate-800 dark:text-slate-200">{doc.experience || 5}+ Years</p>
                          </div>

                          {/* Fee */}
                          <div className="bg-white dark:bg-slate-900 p-2 md:p-3 rounded-2xl border border-slate-100 dark:border-slate-800 flex flex-col items-center text-center gap-0.5 md:gap-1 shadow-sm">
                            <p className="text-[8px] md:text-[10px] font-bold text-slate-400 uppercase tracking-wider">Fee</p>
                            <p className="text-sm md:text-base font-black text-emerald-600 dark:text-emerald-400">{doc.fees} <span className="text-[8px] md:text-[10px] text-slate-400">PKR</span></p>
                          </div>
                        </div>

                        {/* Location */}
                        <div className="flex items-center gap-2 md:gap-3 p-2 md:p-3 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-800 mb-4 md:mb-6">
                          <MapPin className="w-3.5 h-3.5 md:w-4 md:h-4 text-slate-400 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs md:text-sm font-bold text-slate-800 dark:text-slate-200 truncate">{doc.city}</p>
                            <p className="text-[9px] md:text-[10px] font-medium text-slate-500 truncate uppercase">{doc.location}</p>
                          </div>
                        </div>

                        {/* Availability Status - Enhances Interaction */}
                        <div className="flex items-center justify-between mb-4 md:mb-6 px-1">
                          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                            <div className="relative flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                            </div>
                            <span className="text-[10px] md:text-xs font-bold uppercase tracking-wider">Available Today</span>
                          </div>
                          <span className="text-[10px] md:text-xs font-medium text-slate-400">Next: 4:00 PM</span>
                        </div>

                        {/* Footer Actions */}
                        <div className="mt-auto flex gap-2 md:gap-3">
                          <button
                            className="flex-1 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 py-3 md:py-3.5 rounded-xl font-bold uppercase tracking-widest text-[10px] md:text-[11px] shadow-lg hover:bg-[#38b6ff] dark:hover:bg-[#38b6ff] hover:text-white transition-all flex items-center justify-center gap-2"
                            onClick={(e) => { e.stopPropagation(); handleBookAppointment(doc); }}
                          >
                            <Calendar className="w-3.5 h-3.5 md:w-4 md:h-4" />
                            Book Session
                          </button>

                          <button
                            className="w-10 md:w-12 bg-slate-50 dark:bg-slate-800 text-slate-400 rounded-xl flex items-center justify-center hover:bg-white hover:text-[#38b6ff] hover:shadow-md border border-slate-100 dark:border-slate-700 transition-all"
                            onClick={(e) => {
                              e.stopPropagation();
                              const lat = doc.coordinates?.coordinates?.[1] || doc.coordinates?.[1];
                              const lng = doc.coordinates?.coordinates?.[0] || doc.coordinates?.[0];
                              if (lat && lng) {
                                window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`, '_blank');
                              } else {
                                const query = encodeURIComponent(`${doc.location || 'Clinic'}, ${doc.city}`);
                                window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
                              }
                            }}
                          >
                            <Navigation className="w-3.5 h-3.5 md:w-4 md:h-4" />
                          </button>
                        </div>

                      </div>
                    </div>
                  ))
                )}
              </div>
            </div >
          )}

          {/* VIEW 2: APPOINTMENTS */}
          {
            currentView === 'appointments' && (
              <div className="space-y-8 md:space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
                <div className="text-center space-y-4 mb-8">
                  <h2 className="text-4xl md:text-5xl font-black text-slate-900 dark:text-slate-100 tracking-tighter">My <span className="text-[#38b6ff] dark:text-[#5cc4ff]">Appointments</span></h2>
                  <p className="text-xl text-slate-500 dark:text-slate-400 font-medium">View your history and medical reports.</p>
                </div>

                {myAppointmentsLoading ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-10">
                    {Array(6).fill(0).map((_, i) => <AppointmentCardSkeleton key={i} />)}
                  </div>
                ) : myAppointments.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-10">
                    {myAppointments.map(app => (
                      <div key={app._id} className="group bg-white dark:bg-slate-950 rounded-[2.5rem] border border-slate-100 dark:border-slate-800/50 shadow-xl hover:shadow-2xl transition-all duration-500 overflow-hidden flex flex-col">
                        {/* Card Header with Status */}
                        <div className="p-8 pb-0 flex justify-between items-start">
                          <div className="space-y-1">
                            <h3 className="text-xl md:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight leading-tight group-hover:text-blue-600 transition-colors uppercase">
                              Dr. {app.doctorName}
                            </h3>
                            <div className="inline-flex items-center gap-2 bg-blue-50 dark:bg-blue-900/20 px-3 py-1 rounded-lg">
                              <span className="text-blue-500 font-black text-[10px] tracking-widest uppercase">
                                {app.specialization}
                              </span>
                            </div>
                          </div>
                          <div className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-sm ring-1 ring-inset ${app.status === 'confirmed' ? 'bg-emerald-50 text-emerald-600 ring-emerald-200' :
                            app.status === 'completed' ? 'bg-blue-50 text-blue-600 ring-blue-200' :
                              app.status === 'cancelled' ? 'bg-red-50 text-red-600 ring-red-200' : 'bg-yellow-50 text-yellow-600 ring-yellow-200'
                            }`}>
                            {app.status}
                          </div>
                        </div>

                        {/* Card Content */}
                        <div className="p-8 space-y-6 flex-1">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700">
                              <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-700 flex items-center justify-center text-blue-500 shadow-sm">
                                <Calendar className="w-5 h-5" />
                              </div>
                              <div>
                                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Date</p>
                                <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                                  {app.appointmentDate ? new Date(app.appointmentDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) :
                                    app.preferredDate ? new Date(app.preferredDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Pending'}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700">
                              <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-700 flex items-center justify-center text-indigo-500 shadow-sm">
                                <Clock className="w-5 h-5" />
                              </div>
                              <div>
                                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Time</p>
                                <p className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">{app.appointmentTime || app.preferredTime || 'Pending'}</p>
                              </div>
                            </div>
                          </div>

                          {app.status === 'completed' && app.prescription ? (
                            <div className="space-y-4">
                              <div className="flex items-center gap-2 text-emerald-500 bg-emerald-50 dark:bg-emerald-950/20 p-3 rounded-xl border border-emerald-100 dark:border-emerald-900/30">
                                <CheckCircle className="w-4 h-4" />
                                <span className="text-[10px] font-black uppercase tracking-widest">Medical Report Ready</span>
                              </div>
                              <button
                                onClick={() => setViewingPrescription(app)}
                                className="w-full py-4.5 bg-[#38b6ff] hover:bg-blue-500 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-xl md:shadow-2xl transform hover:-translate-y-1 active:translate-y-0 transition-all flex items-center justify-center gap-3"
                              >
                                <FileText className="w-4 h-4" />
                                View Full Report
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-center gap-3 p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 rounded-2xl">
                              <div className="w-2 h-2 rounded-full bg-slate-300 animate-pulse" />
                              <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                                {app.status === 'cancelled' ? 'Session Terminated' : 'Awaiting Physician Input'}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Card Decoration */}
                        <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-blue-500/5 rounded-full blur-3xl pointer-events-none group-hover:bg-blue-500/10 transition-colors" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-20 bg-white dark:bg-slate-900/50 rounded-[3rem] border-2 border-dashed border-slate-200 dark:border-slate-800">
                    <p className="text-xl font-bold text-slate-400 dark:text-slate-500 mb-6">You haven't booked any appointments yet.</p>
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
                <div className="bg-white dark:bg-slate-900 rounded-3xl md:rounded-[3rem] p-6 md:p-12 shadow-xl border border-slate-50 dark:border-slate-800 max-w-4xl mx-auto">
                  <div className="text-center mb-10">
                    <div className="relative inline-block mb-6">
                      <img
                        src={patient.profilePic}
                        alt="Profile"
                        className="w-24 h-24 md:w-32 md:h-32 rounded-full object-cover border-4 border-slate-50 shadow-lg"
                      />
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
                          const newImg = res.data.profileImage.startsWith('http') ? res.data.profileImage : `${API_URL.replace(/\/$/, "")}/${res.data.profileImage.replace(/\\/g, '/').replace(/^\//, '')}`;

                          setPatient(prev => ({ ...prev, profilePic: newImg }));

                          // Update LocalStorage to reflect changes globally
                          const stored = JSON.parse(localStorage.getItem('patientData') || '{}');
                          localStorage.setItem('patientData', JSON.stringify({ ...stored, profilePic: newImg }));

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
      </div >
      <Footer role="patient" />
    </div >
  );
};

const Plus = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" />
  </svg>
);

export default PatientDashboard;