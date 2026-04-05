import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import api, { API_URL } from "../../utils/api";
import {
  User,
  Search,
  Calendar,
  Activity
} from "lucide-react";
import { useTheme } from "../../contexts/ThemeContext";
import PatientNavbar from "../../components/patient/PatientNavbar";
import FeedbackModal from "../../components/patient/FeedbackModal";
import BookingModal from "../../components/patient/BookingModal";
import DoctorPublicProfile from "../../components/patient/DoctorPublicProfile";
import AIRecordModal from "../../components/patient/AIRecordModal";
import Footer from "../../components/common/Footer";
import AnnouncementBanner from "../../components/common/AnnouncementBanner";
import DoctorDiscovery from "../../components/patient/dashboard/DoctorDiscovery";
import MyAppointments from "../../components/patient/dashboard/MyAppointments";
import PatientProfileTab from "../../components/patient/dashboard/PatientProfileTab";
import AppointmentReceipt from "../../components/patient/AppointmentReceipt";

import toast from 'react-hot-toast';

const PatientDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme, isDark } = useTheme();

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
      email: "",
      phone: "",
      age: "",
      location: "",
      gender: "male",
      bloodGroup: "",
      profileImage: null,
      upcomingAppointments: 0,
      lastVisit: null
    };

    try {
      const stored = localStorage.getItem('patientData');
      if (stored) {
        const parsed = JSON.parse(stored);
        return { ...defaultPatient, name: parsed.name || "Guest", email: parsed.email || "", profileImage: parsed.profileImage || defaultPatient.profileImage };
      }
    } catch (e) { }
    return defaultPatient;
  });

  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [myAppointments, setMyAppointments] = useState([]);
  const [myAppointmentsLoading, setMyAppointmentsLoading] = useState(false);

  // View states
  const [currentView, setCurrentView] = useState("doctors"); // doctors, appointments, profile

  // Modal states
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileDoctor, setProfileDoctor] = useState(null);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [showAIModal, setShowAIModal] = useState(false);
  const [feedbackAppointment, setFeedbackAppointment] = useState(null);

  // Auto receipt popup — fires when doctor accepts
  const [autoReceiptAppointment, setAutoReceiptAppointment] = useState(null);

  // --- RECOVERY & SYNC LOGIC ---
  const syncProfileData = async () => {
    const storedData = localStorage.getItem('patientData');
    if (!storedData) return;

    try {
      const parsed = JSON.parse(storedData);
      if (parsed.isAuthenticated) {
        setIsLoggedIn(true);
        setPatientData(parsed);

        // Fetch fresh data from API to ensure we are in Sync with Backend (and potentially other roles)
        const res = await api('/api/patient/profile');
        if (res.success && res.data) {
          const p = res.data;
          const formattedPic = p.profileImage
            ? (p.profileImage.startsWith('http') ? p.profileImage : `${API_URL.replace(/\/$/, "")}/${p.profileImage.replace(/\\/g, '/').replace(/^\//, '')}`)
            : null;

          const profileUpdate = {
            name: p.name || parsed.name,
            email: p.email || parsed.email,
            phone: p.phone || "",
            location: p.city || "",
            gender: p.gender || "male",
            bloodGroup: p.bloodGroup || "",
            age: p.dateOfBirth ? new Date().getFullYear() - new Date(p.dateOfBirth).getFullYear() : "",
            profileImage: formattedPic,
          };

          setPatient(profileUpdate);

          // Only sync back to localStorage if data has changed to prevent infinite loops
          if (parsed.profileImage !== formattedPic || parsed.name !== p.name) {
            localStorage.setItem('patientData', JSON.stringify({
              ...parsed,
              name: p.name,
              profileImage: formattedPic
            }));
          }
        }
      }
    } catch (err) {
      console.error('Profile Load Fail:', err);
      // Skip error handling if it's just a 401 as we might be logged out or in another role
    }
  };

  useEffect(() => {
    syncProfileData();
    fetchDoctors();
    fetchAppointments();

    // Listen for storage changes from other tabs/roles (e.g., Doctor dashboard update -> Patient dashboard sync)
    const handleStorageChange = (e) => {
      if (e.key === 'patientData' || e.key === 'doctorData') {
        syncProfileData();
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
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
          if (apt.status === 'completed' && !apt.isReviewed && !reviewedAppointments.includes(apt._id) && !ignoredAppointments.includes(apt._id)) {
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

  // ─── Auto-receipt: poll every 5s, fire popup when doctor confirms ───
  useEffect(() => {
    if (!isLoggedIn) return;

    const checkNewlyConfirmed = async () => {
      try {
        const result = await api('/api/patient/appointments');
        if (!result.success) return;

        const shownReceipts = JSON.parse(localStorage.getItem('shownReceiptPopups') || '[]');
        const newlyConfirmed = result.data.find(
          apt => (apt.status === 'confirmed' || apt.status === 'completed') && !shownReceipts.includes(apt._id)
        );

        if (newlyConfirmed) {
          // Mark as shown so it only pops once
          shownReceipts.push(newlyConfirmed._id);
          localStorage.setItem('shownReceiptPopups', JSON.stringify(shownReceipts));

          // Update the appointments list and trigger the receipt modal
          setMyAppointments(result.data);
          setAutoReceiptAppointment(newlyConfirmed);
        }
      } catch (err) {
        // Silently fail — polling must never break the UI
      }
    };

    const pollInterval = setInterval(checkNewlyConfirmed, 5000);
    checkNewlyConfirmed(); // Call immediately on mount!
    return () => clearInterval(pollInterval);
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

  const handleViewProfile = async (doc) => {
    const doctorId = typeof doc === 'object' ? (doc.id || doc._id) : doc;
    try {
      setLoading(true);
      const res = await api(`/api/doctor/${doctorId}`);
      if (res.success && res.data) {
        setProfileDoctor(res.data);
        setShowProfileModal(true);
      } else {
        setProfileDoctor(doc);
        setShowProfileModal(true);
      }
    } catch (err) {
      setProfileDoctor(doc);
      setShowProfileModal(true);
    } finally {
      setLoading(false);
    }
  };

  const handleFeedbackDismiss = () => {
    if (!feedbackAppointment) {
      setShowFeedbackModal(false);
      return;
    }

    // Instead of a scray browser alert, we'll just close it and mark as ignored for this session
    // to respect the user's "close" action without being intrusive.
    const ignoredAppointments = JSON.parse(localStorage.getItem('ignoredAppointments') || '[]');
    if (!ignoredAppointments.includes(feedbackAppointment._id)) {
      ignoredAppointments.push(feedbackAppointment._id);
      localStorage.setItem('ignoredAppointments', JSON.stringify(ignoredAppointments));
    }

    setShowFeedbackModal(false);
    setFeedbackAppointment(null);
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
      fetchAppointments(); // Refresh state to update "isReviewed" status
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

    const doctorId = typeof doctorOrId === 'object' ? (doctorOrId.id || doctorOrId._id) : doctorOrId;

    // ⚡ INSTANT OPEN: Use whatever data we already have — no waiting
    const cachedDoctor = typeof doctorOrId === 'object'
      ? doctorOrId
      : doctors.find(d => (d.id || d._id) === doctorId);

    setSelectedDoctor(cachedDoctor || null);
    setShowBookingModal(true); // Modal opens IMMEDIATELY

    // 🔄 Background refresh: Silently update with fresh data after modal is visible
    try {
      const res = await api(`/api/doctor/${doctorId}`);
      if (res.success && res.data) {
        setSelectedDoctor(res.data); // Updates modal content silently
      }
    } catch {
      // Silently fail — the modal already has cached data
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
      fetchAppointments(); // Refresh the appointments list
      setCurrentView('appointments'); // Switch to appointments view to show the new booking
      window.location.hash = 'appointments';
    } catch (error) {
      toast.error(error.message);
      throw error; // Re-throw so BookingModal.jsx can catch it
    }
  };

  const handleSwitchToDoctors = () => {
    setCurrentView('doctors');
  };



  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans selection:bg-blue-100 dark:selection:bg-blue-900 transition-colors duration-300 flex flex-col">
      <div className="flex-1 flex flex-col">
        <PatientNavbar
          isLoggedIn={isLoggedIn}
          patientName={patientData?.name}
          profileImage={patient.profileImage}
          onLogout={handleLogout}
        />

        {/* ANNOUNCEMENT BANNER REMOVED */}

        {/* HEADER SECTION - COMPACT & FUNCTIONAL */}
        <div className="bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 sticky top-16 z-30 transition-all duration-300">
          <div className="max-w-7xl mx-auto px-4 md:px-6 py-2.5 md:py-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 md:gap-6">

              {/* Greeting Group */}
              <div className="flex items-center justify-between w-full lg:w-auto animate-in fade-in slide-in-from-left-4 duration-700">
                <div className="flex items-center gap-3 md:gap-4 flex-1">
                  <div className="hidden sm:flex h-9 w-9 md:h-13 md:w-13 rounded-lg md:rounded-2xl bg-blue-50 dark:bg-blue-950 items-center justify-center text-blue-500 dark:text-blue-400 shadow-sm border border-blue-100 dark:border-blue-900">
                    <Activity className="w-4.5 h-4.5 md:w-6.5 md:h-6.5" />
                  </div>
                  <div className="flex-1">
                    <h1 className="text-lg md:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                      Hi, <span className="text-[#38b6ff] dark:text-[#5cc4ff]">{patient.name?.split(' ')[0] || 'Friend'}</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 font-bold text-[10px] md:text-sm hidden xs:block">Your Health Control Center</p>
                  </div>
                </div>
              </div>
              {/* Navigation Tabs - Clean & Pill Shaped */}
              <div className="flex p-1 bg-slate-100/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl overflow-x-auto no-scrollbar border border-slate-200 dark:border-slate-700">
                <button
                  onClick={() => { setCurrentView('doctors'); window.location.hash = 'doctors'; }}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 md:px-6 py-2 md:py-2.5 rounded-lg text-[9px] md:text-[11px] font-black uppercase tracking-widest transition-all duration-300 whitespace-nowrap ${currentView === 'doctors'
                    ? 'bg-white dark:bg-slate-700 text-[#38b6ff] dark:text-[#5cc4ff] shadow-sm ring-1 ring-black/5 dark:ring-white/10'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                    }`}
                >
                  <Search className="w-3.5 h-3.5 md:w-4 md:h-4" />
                  Doctors
                </button>
                <button
                  onClick={() => { setCurrentView('appointments'); window.location.hash = 'appointments'; }}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 md:px-6 py-2 md:py-3 rounded-lg text-[9px] md:text-[12px] font-black uppercase tracking-widest transition-all duration-300 whitespace-nowrap ${currentView === 'appointments'
                    ? 'bg-white dark:bg-slate-700 text-[#38b6ff] dark:text-[#5cc4ff] shadow-sm ring-1 ring-black/5 dark:ring-white/10'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                    }`}
                >
                  <Calendar className="w-3.5 h-3.5 md:w-4 md:h-4" />
                  Sessions
                </button>
                <button
                  onClick={() => { setCurrentView('profile'); window.location.hash = 'profile'; }}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 md:px-6 py-2 md:py-3 rounded-lg text-[9px] md:text-[12px] font-black uppercase tracking-widest transition-all duration-300 whitespace-nowrap ${currentView === 'profile'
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
            <DoctorDiscovery
              doctors={doctors}
              loading={loading}
              onBookAppointment={handleBookAppointment}
              onShowAIModal={() => setShowAIModal(true)}
              onViewProfile={handleViewProfile}
            />
          )}

          {/* VIEW 2: APPOINTMENTS */}
          {currentView === 'appointments' && (
            <MyAppointments
              appointments={myAppointments}
              loading={myAppointmentsLoading}
              onSwitchToDoctors={handleSwitchToDoctors}
              onRefresh={fetchAppointments}
              onViewProfile={handleViewProfile}
            />
          )}

          {/* VIEW 3: PROFILE */}
          {currentView === 'profile' && (
            <PatientProfileTab
              patient={patient}
              setPatient={setPatient}
              patientData={patientData}
            />
          )}
        </main>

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

        {/* AUTO RECEIPT POPUP — fires when doctor accepts appointment */}
        <AppointmentReceipt
          isOpen={!!autoReceiptAppointment}
          onClose={() => { setAutoReceiptAppointment(null); fetchAppointments(); }}
          appointment={autoReceiptAppointment}
        />
      </div>
      <Footer role="patient" />

    </div>
  );
};

export default PatientDashboard;