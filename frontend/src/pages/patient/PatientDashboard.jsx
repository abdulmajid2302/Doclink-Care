import React, { useState, useEffect, useRef } from "react"; // Refreshed imports for DocLink dashboard
import { useNavigate, useLocation } from "react-router-dom";
import api, { API_URL } from "../../utils/api";
import { getStoredAuth } from "../../utils/authStorage";
import {
  User,
  Search,
  Calendar,
  Activity,
  ChevronDown,
  Navigation,
  ArrowUp,
  LayoutGrid,
  ArrowRight,
  Home,
  Bot,
  Stethoscope,
  Star,
  Sparkles,
  FileText,
  ChevronRight,
  Globe,
  FileUp,
  Zap,
  Image as ImageIcon
} from "lucide-react";
import { useTheme } from "../../contexts/ThemeContext";
import PatientNavbar from "../../components/patient/PatientNavbar";
import BookingModal from "../../components/patient/BookingModal";
import FeedbackModal from "../../components/patient/FeedbackModal";
import DoctorPublicProfile from "../../components/patient/DoctorPublicProfile";
import AIRecordModal from "../../components/patient/AIRecordModal";
import { useTranslation } from "../../contexts/TranslationContext";
import Footer from "../../components/common/Footer";
import AnnouncementBanner from "../../components/common/AnnouncementBanner";
import DoctorDiscovery from "../../components/patient/dashboard/DoctorDiscovery";
import MyAppointments from "../../components/patient/dashboard/MyAppointments";
import PatientProfileTab from "../../components/patient/dashboard/PatientProfileTab";
import AppointmentReceipt from "../../components/patient/AppointmentReceipt";
import LabAnalyzerModal from "../../components/patient/LabAnalyzerModal";
import logo from '../../assets/logo.png';
import toast from 'react-hot-toast';

const translations = {
  en: {
    home: "Home",
    doctors: "Doctors",
    elite: "Professional Elite",
    eliteMobile: "Elite",
    appointments: "Appointments",
    appointmentsMobile: "Appts",
    profile: "Profile",
    searchPlaceholderMobile: "Search doctors...",
    healthVault: "Health Vault",
    hi: "Hi",
    friend: "Friend",
    secureAccess: "Secure Access",
    searchPlaceholder: "Search for doctors, clinic or specialty...",
    allCategories: "All Categories",
    selectSpecialty: "Select Specialty",
    nearbyOnly: "Nearby Only",
    locationDenied: "Location denied",
    locating: "Locating...",
    nearbyFound: "Nearby Experts Found",
    nearbyMode: "Nearby Mode",
    nearMe: "Near Me",
    dismiss: "Dismiss",
    noExperts: "No matching experts located",
    category: "Category",
    eliteSpecialists: "Elite {search} Specialists",
    showingTopResults: "Showing top results for your search",
    topChoiceHeader: "Our Top Choice <br />Medical Experts",
    trustworthyExperts: "Trustworthy Experts Only",
    guaranteedQuality: "Only doctors reaching the highest levels of patient satisfaction and medical excellence are featured here. Guaranteed quality care for your family.",
    backToDashboard: "Back to Dashboard",
    specializedCareHub: "Specialized Care Hub",
    bestDoctorsFor: "Best Doctors for <br /> {disease}",
    diseaseDescription: "We've curated a list of top-tier medical professionals who specialize specifically in treating {disease}. Explore their profiles, check availability, and book your consultation instantly.",
    verifiedSpecialists: "Verified Specialists",
    currentDatabase: "Current Database",
    sessionTerminated: "Session Terminated",
    clinicalMatches: "Clinical Matches Found",
    dr: "Dr.",
    pkr: "PKR",
    // AI Modal Keys
    aiAssistant: "AI Health Assistant",
    aiInitial: "Assalam-o-Alaikum! How can I help you today?",
    detecting: "Detecting...",
    setLocation: "Set Location",
    detectIn: "Detected in",
    risk: "Risk",
    healthGuidance: "Health Tip",
    consultPrompt: "Consult",
    note: "Note",
    recommendedDoctors: "Recommended Doctors",
    adjustProblem: "Adjust Search",
    askMore: "Ask more questions...",
    howFeeling: "How are you feeling?",
    findNearby: "Find Nearby Doctors",
    specialistsIn: "Specialists in",
    wholePakistan: "Whole Pakistan",
    confirmReset: "This will clear all messages."
  },
  ur: {
    home: "ہوم",
    doctors: "ڈاکٹرز",
    elite: "بہترین ڈاکٹرز",
    eliteMobile: "بہترین",
    appointments: "اپوائنٹمنٹس",
    appointmentsMobile: "بکنگ",
    profile: "پروفائل",
    searchPlaceholderMobile: "ڈاکٹر تلاش کریں...",
    healthVault: "صحت والٹ",
    hi: "خوش آمدید",
    friend: "دوست",
    secureAccess: "محفوظ رسائی",
    searchPlaceholder: "ڈاکٹرز یا بیماری کا نام لکھیں...",
    allCategories: "تمام شعبہ جات",
    selectSpecialty: "شعبہ منتخب کریں",
    nearbyOnly: "صرف قریبی ماہرین",
    locationDenied: "مقام نہیں مل سکا",
    locating: "لوڈ ہو رہا ہے...",
    nearbyFound: "قریبی ڈاکٹرز مل گئے",
    nearbyMode: "قریبی موڈ",
    nearMe: "میرے قریب",
    dismiss: "خارج کریں",
    noExperts: "کوئی ڈاکٹر نہیں ملا",
    category: "زمرہ",
    eliteSpecialists: "بہترین {search} ڈاکٹرز",
    showingTopResults: "بہترین نتائج دکھائے جا رہے ہیں",
    topChoiceHeader: "ہمارے منتخب کردہ <br /> بہترین ڈاکٹرز",
    trustworthyExperts: "قابل بھروسہ ماہرین",
    guaranteedQuality: "ہم صرف ان ڈاکٹروں کو تجویز کرتے ہیں جن کے مریضوں کے نتائج بہترین ہیں۔ یہاں آپ کی صحت کا مکمل خیال رکھا جاتا ہے۔",
    backToDashboard: "ڈیش بورڈ پر واپسی",
    specializedCareHub: "صحت کا مرکز",
    bestDoctorsFor: "بہترین ڈاکٹرز براۓ <br /> {disease}",
    diseaseDescription: "ہم نے ان بہترین ڈاکٹروں کی فہرست تیار کی ہے جو {disease} کے علاج میں ماہر ہیں۔ ان کے پروفائلز دیکھیں اور مشورہ بک کریں۔",
    verifiedSpecialists: "تصدیق شدہ ڈاکٹرز",
    currentDatabase: "موجودہ فہرست",
    sessionTerminated: "سیشن ختم ہو گیا",
    clinicalMatches: "تلاش کیے گئے نتائج",
    dr: "ڈاکٹر",
    pkr: "روپے",
    // AI Modal Keys (Urdu)
    aiAssistant: "اے آئی ہیلتھ اسسٹنٹ",
    aiInitial: "اسلام علیکم! میں آپ کی کیا مدد کر سکتا ہوں؟",
    detecting: "تلاش جاری ہے...",
    setLocation: "مقام منتخب کریں",
    detectIn: "آپ کا مقام",
    risk: "خطرہ",
    healthGuidance: "صحت کے لیے مشورہ",
    consultPrompt: "مشورہ کریں",
    note: "نوٹ",
    recommendedDoctors: "تجویز کردہ ڈاکٹرز",
    adjustProblem: "تلاش درست کریں",
    askMore: "مزید سوالات پوچھیں...",
    howFeeling: "آپ کیسا محسوس کر رہے ہیں؟",
    findNearby: "قریبی ڈاکٹرز تلاش کریں",
    specialistsIn: "میں ماہرین",
    wholePakistan: "پورے پاکستان میں",
    confirmReset: "یہ تمام چیٹ ختم کر دے گا۔"
  },
  sd: {
    home: "گھر",
    doctors: "ڊاڪٽر",
    elite: "بهترين ڊاڪٽر",
    eliteMobile: "بهترين",
    appointments: "اپائنٽمينٽس",
    appointmentsMobile: "بڪنگ",
    profile: "پروفائل",
    searchPlaceholderMobile: "ڊاڪٽر ڳوليو...",
    healthVault: "صحت والٽ",
    hi: "ڀلي ڪري آيا",
    friend: "دوست",
    secureAccess: "محفوظ رسائي",
    searchPlaceholder: "ڊاڪٽر يا بيماري جو نالو لکو...",
    allCategories: "تمام شعبا",
    selectSpecialty: "شعبو چونڊيو",
    nearbyOnly: "صرف ويجها ماهر",
    locationDenied: "مقام نه ملي سگهيو",
    locating: "ڳولا جاري آهي...",
    nearbyFound: "ويجها ڊاڪٽر ملي ويا",
    nearbyMode: "ويجهو موڊ",
    nearMe: "منهنجي ويجهو",
    dismiss: "رد ڪريو",
    noExperts: "ڪو به ڊاڪٽر نه مليو",
    category: "زمرو",
    eliteSpecialists: "بهترين {search} ڊاڪٽر",
    showingTopResults: "بهترين نتيجا ڏيکاريا پيا وڃن",
    topChoiceHeader: "اسان جا چونڊيل <br /> بهترين ڊاڪٽر",
    trustworthyExperts: "قابل اعتماد ماهر",
    guaranteedQuality: "اسان صرف انهن ڊاڪٽرن کي تجويز ڪيون ٿا جن جا نتيجا بهترين آهن. هتي توهان جي صحت جو مڪمل خيال رکيو ويندو آهي.",
    backToDashboard: "ڊيش بورڈ تي واپسي",
    specializedCareHub: "صحت جو مرڪز",
    bestDoctorsFor: "بهترين ڊاڪٽر لاءِ <br /> {disease}",
    diseaseDescription: "اسان انهن بهترين ڊاڪٽرن جي لسٽ تيار ڪئي آهي جيڪي {disease} جي علاج ۾ ماهر آهن. انهن جا پروفائل ڏسو ۽ مشورو وٺو.",
    verifiedSpecialists: "تصديق ٿيل ڊاڪٽر",
    currentDatabase: "موجوده لسٽ",
    sessionTerminated: "سيشن ختم ٿي ويو",
    clinicalMatches: "تلاش کیے گئے نتائج",
    dr: "ڊاڪٽر",
    pkr: "روپيا",
    // AI Modal Keys
    aiAssistant: "AI Health Assistant",
    aiInitial: "Assalam-o-Alaikum! How can I help you today?",
    detecting: "Detecting...",
    setLocation: "Set Location",
    detectIn: "Detected in",
    risk: "Risk",
    healthGuidance: "Health Tip",
    consultPrompt: "Consult",
    note: "Note",
    recommendedDoctors: "Recommended Doctors",
    adjustProblem: "Adjust Search",
    askMore: "Ask more questions...",
    howFeeling: "How are you feeling?",
    findNearby: "Find Nearby Doctors",
    specialistsIn: "Specialists in",
    wholePakistan: "Whole Pakistan",
    confirmReset: "This will clear all messages."
  }
};

const PatientDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const { language: lang } = useTranslation();
  const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
  const t = translations[activeLang];
  const isRTL = activeLang === 'ur' || activeLang === 'sd';

  // States
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    try {
      const stored = localStorage.getItem('patientData');
      if (stored) {
        const parsed = JSON.parse(stored);
        return parsed.isAuthenticated === true;
      }
    } catch { }
    return false;
  });

  const [patientData, setPatientData] = useState(() => {
    try {
      const stored = localStorage.getItem('patientData');
      if (stored) return JSON.parse(stored);
    } catch { }
    return null;
  });

  const [patient, setPatient] = useState(() => {
    const defaultPatient = {
      name: "Guest",
      email: "",
      phone: "",
      age: "",
      location: "",
      gender: "",
      bloodGroup: "",
      profileImage: null,
      upcomingAppointments: 0,
      lastVisit: null
    };

    try {
      const stored = localStorage.getItem('patientData');
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          ...defaultPatient,
          name: parsed.name || defaultPatient.name,
          email: parsed.email || "",
          phone: parsed.phone || "",
          gender: parsed.gender || "",
          bloodGroup: parsed.bloodGroup || "",
          age: parsed.dateOfBirth
            ? new Date().getFullYear() - new Date(parsed.dateOfBirth).getFullYear()
            : (parsed.age || ""),
          dateOfBirth: parsed.dateOfBirth || "",
          location: parsed.city || parsed.location || "",
          profileImage: parsed.profileImage || null,
        };
      }
    } catch { }
    return defaultPatient;
  });

  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [myAppointments, setMyAppointments] = useState([]);
  const [myAppointmentsLoading, setMyAppointmentsLoading] = useState(false);
  const [eliteDoctors, setEliteDoctors] = useState([]);
  const [eliteLoading, setEliteLoading] = useState(false);

  // View states
  const [currentView, setCurrentView] = useState("home"); // home, doctors, appointments, profile

  // Modal states
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileDoctor, setProfileDoctor] = useState(null);
  const [showLabModal, setShowLabModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [showAIModal, setShowAIModal] = useState(false);
  const [feedbackAppointment, setFeedbackAppointment] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileInitialTab, setProfileInitialTab] = useState('overview');

  // Auto receipt popup — fires when doctor accepts
  const [autoReceiptAppointment, setAutoReceiptAppointment] = useState(null);

  // Search States (Lifted from DoctorDiscovery)
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSpecialty, setSelectedSpecialty] = useState("all");
  const [showNearbyOnly, setShowNearbyOnly] = useState(false);
  const [userCoords, setUserCoords] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [isSpecialtyOpen, setIsSpecialtyOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isHeaderScrolled, setIsHeaderScrolled] = useState(false);
  const [isMobileView, setIsMobileView] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches
  );
  const [activeDisease, setActiveDisease] = useState(null);
  const specialtyRef = useRef(null);
  const specialtyRefMobile = useRef(null);
  const specialtyDropdownRef = useRef(null);
  const profileDropdownRef = useRef(null);
  // isUpdating acts as a re-entry lock so layout-triggered scroll events are ignored
  const isUpdating = useRef(false);
  const [doctorsLimit, setDoctorsLimit] = useState(15);
  const [userCity, setUserCity] = useState("");
  const [locationStatus, setLocationStatus] = useState("idle"); // idle, detecting, found, error
  const [hasConfirmedLocation, setHasConfirmedLocation] = useState(false);

  // --- REVERSE GEOCODING (CITY DETECTION) ---
  const detectCity = async (lat, lng) => {
    try {
      setLocationStatus('detecting');
      // Using BigDataCloud or OpenStreetMap (Free, no key required for low volume)
      const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`);
      const data = await res.json();
      const city = data.city || data.locality || data.principalSubdivision || "Unknown City";
      setUserCity(city);
      setLocationStatus('found');

      // Auto-open location confirmation if not confirmed yet
      if (!hasConfirmedLocation) {
        // We'll let the AIRecordModal handle the confirmation UI if it's open
      }
    } catch (error) {
      console.error('City Detection Error:', error);
      setLocationStatus('error');
    }
  };

  useEffect(() => {
    if (userCoords) {
      detectCity(userCoords.lat, userCoords.lng);
    } else {
      // Try to get coords automatically on first load
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setUserCoords(coords);
          detectCity(coords.lat, coords.lng);
        },
        () => setLocationStatus('error'),
        { enableHighAccuracy: true }
      );
    }
  }, []);

  const confirmLocation = (city) => {
    setUserCity(city);
    setHasConfirmedLocation(true);
    toast.success(`Location set to ${city}`);
  };

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 1023px)');
    const handleResize = (event) => setIsMobileView(event.matches);
    mediaQuery.addEventListener('change', handleResize);
    return () => mediaQuery.removeEventListener('change', handleResize);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      if (isUpdating.current) return;

      isUpdating.current = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;

        // Collapse nav when user scrolls down; expand near top (hysteresis prevents flicker)
        if (y > 70) {
          setIsHeaderScrolled(true);
        } else if (y < 15) {
          setIsHeaderScrolled(false);
        }

        setShowScrollTop(y > 400);
        isUpdating.current = false;
      });
    };

    const handleClickOutside = (event) => {
      const isSpecialtyClick =
        (specialtyRef.current && specialtyRef.current.contains(event.target)) ||
        (specialtyRefMobile.current && specialtyRefMobile.current.contains(event.target)) ||
        (specialtyDropdownRef.current && specialtyDropdownRef.current.contains(event.target));

      if (isSpecialtyClick) return;
      setIsSpecialtyOpen(false);

      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);


  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // --- RECOVERY & SYNC LOGIC ---
  const syncProfileData = async () => {
    const { token, role, user: storedUser } = getStoredAuth();
    if (!token || role !== 'patient' || !storedUser?.isAuthenticated) return;

    try {
      setIsLoggedIn(true);
      setPatientData(storedUser);

        const res = await api('/api/patient/profile');
        if (res.success && res.data) {
          const p = res.data;
          const formattedPic = p.profileImage
            ? (p.profileImage.startsWith('http') ? p.profileImage : `${API_URL.replace(/\/$/, "")}/${p.profileImage.replace(/\\/g, '/').replace(/^\//, '')}`)
            : null;

          const profileUpdate = {
            name: p.name || '',
            email: p.email || '',
            phone: p.phone || '',
            location: p.city || storedUser.location || '',
            gender: p.gender || '',
            bloodGroup: p.bloodGroup || '',
            age: p.dateOfBirth ? new Date().getFullYear() - new Date(p.dateOfBirth).getFullYear() : '',
            dateOfBirth: p.dateOfBirth || '',
            profileImage: formattedPic,
          };

          setPatient(profileUpdate);
          setPatientData({ ...p, profileImage: formattedPic, role: 'patient', isAuthenticated: true });

          localStorage.setItem('patientData', JSON.stringify({
            ...p,
            profileImage: formattedPic,
            role: 'patient',
            isAuthenticated: true
          }));
        }
    } catch (err) {
      console.error('Profile Load Fail:', err);
    }
  };

  useEffect(() => {
    syncProfileData();
    fetchDoctors();
    fetchEliteDoctors();
    fetchAppointments();

    const handleStorageChange = (e) => {
      if (e.key === 'patientData' || e.key === 'doctorData') {
        syncProfileData();
      }
    };
    const handleProfileUpdated = () => syncProfileData();

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('patientProfileUpdated', handleProfileUpdated);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('patientProfileUpdated', handleProfileUpdated);
    };
  }, []);

  // Handle URL hash navigation (e.g., /patient#profile, /patient#appointments)
  useEffect(() => {
    const hash = window.location.hash.replace('#', '');
    if (hash === 'profile' || hash === 'appointments' || hash === 'doctors' || hash === 'top-rated') {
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

  // --- Auto-receipt: poll every 5s, fire popup when doctor confirms ---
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
      } catch {
        // Silently fail — polling must never break the UI
      }
    };

    const pollInterval = setInterval(() => {
      // Don't interrupt the user if they are booking or viewing their profile
      if (showBookingModal || showProfileModal || showFeedbackModal) return;
      checkNewlyConfirmed();
    }, 5000);
    checkNewlyConfirmed(); // Call immediately on mount!
    return () => clearInterval(pollInterval);
  }, [isLoggedIn]);

  useEffect(() => {
    const handleOpenVault = () => setShowLabModal(true);
    window.addEventListener('openLabVault', handleOpenVault);
    return () => window.removeEventListener('openLabVault', handleOpenVault);
  }, []);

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
          rating: d.rating || 0,
          numReviews: d.numReviews || 0,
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

  const fetchEliteDoctors = async () => {
    try {
      setEliteLoading(true);
      const res = await api('/api/doctor/top-rated');
      if (res.success) {
        setEliteDoctors(res.data);
      }
    } catch (error) {
      console.error('Fetch elite doctors error:', error);
    } finally {
      setEliteLoading(false);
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
    setIsLoggedIn(false);
  };

  const handleViewProfile = async (doc, initialTab = 'overview') => {
    setProfileInitialTab(initialTab);
    const doctorId = typeof doc === 'object' ? (doc.id || doc._id) : doc;
    try {
      setProfileLoading(true);
      const res = await api(`/api/doctor/${doctorId}`);
      if (res.success && res.data) {
        setProfileDoctor({ ...doc, ...res.data });
      } else {
        setProfileDoctor(doc);
      }
      setShowProfileModal(true);
    } catch {
      setProfileDoctor(doc);
      setShowProfileModal(true);
    } finally {
      setProfileLoading(false);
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

    // ? INSTANT OPEN: Use whatever data we already have — no waiting
    const cachedDoctor = typeof doctorOrId === 'object'
      ? doctorOrId
      : doctors.find(d => (d.id || d._id) === doctorId);

    setSelectedDoctor(cachedDoctor || null);
    setShowBookingModal(true); // Modal opens IMMEDIATELY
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

    // Success: We let BookingModal.jsx handle the success UI (Request Sent Modal)
    // instead of closing it immediately and showing a generic toast.

    fetchAppointments(); // Refresh the appointments list in background
    setCurrentView('appointments'); // Switch the underlying view
    window.location.hash = 'appointments';
  };

  const handleSwitchToDoctors = () => {
    setCurrentView('doctors');
    setDoctorsLimit(15); // Reset limit when switching to doctors view
  };

  const handleLoadMoreDoctors = () => {
    setDoctorsLimit(prev => prev + 10);
  };

  const handleLocationClick = () => {
    if (showNearbyOnly) {
      setShowNearbyOnly(false);
    } else {
      if (!navigator.geolocation) {
        toast.error("Geolocation is not supported");
        return;
      }
      const loadingId = toast.loading(t.locating);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserCoords({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
          setShowNearbyOnly(true);
          toast.dismiss(loadingId);
          toast.success(t.nearbyFound);
        },
        () => {
          toast.dismiss(loadingId);
          toast.error(t.locationDenied);
        },
        { enableHighAccuracy: true }
      );
    }
  };

  const specialtyDict = {
    ur: {
      'cardiologist': 'دل کا ڈاکٹر',
      'dermatologist': 'جلد کا ڈاکٹر',
      'neurologist': 'دماغ اور اعصاب کا ماہر',
      'pediatrician': 'بچوں کا ڈاکٹر',
      'physician': 'فزیشن',
      'surgeon': 'سرجن',
      'dentist': 'ڈینٹسٹ',
      'orthopedic': 'ہڈیوں کا ڈاکٹر',
      'psychiatrist': 'ماہر نفسیات',
      'gynecologist': 'خواتین کا ڈاکٹر',
      'ent specialist': 'ناک، کان، گلا کا ڈاکٹر',
      'eye specialist': 'آنکھوں کا ڈاکٹر',
    },
    sd: {
      'cardiologist': 'دل جو ڊاڪٽر',
      'dermatologist': 'کل جو ڊاڪٽر',
      'neurologist': 'دماغ ۽ مشڪن جو ماهر',
      'pediatrician': 'ٻارن جو ڊاڪٽر',
      'physician': 'فزيشن',
      'surgeon': 'سرجن',
      'dentist': 'ڏندن جو ڊاڪٽر',
      'orthopedic': 'هڏن جو ڊاڪٽر',
      'psychiatrist': 'نفسياتي ماهر',
      'gynecologist': 'عورتن جو ڊاڪٽر',
      'ent specialist': 'نڪ، ڪن، ڳلي جو ڊاڪٽر',
      'eye specialist': 'اکين جو ڊاڪٽر',
    }
  };

  const nameDict = {
    ur: {
      // Common first names
      'abdul': 'عبدل', 'abdullah': 'عبداللہ', 'abid': 'عابد', 'adil': 'عادل', 'adnan': 'عدنان',
      'afzal': 'افضل', 'ahsan': 'احسان', 'ahmed': 'احمد', 'ahmad': 'احمد', 'akbar': 'اکبر',
      'akram': 'اکرم', 'ali': 'علی', 'ameen': 'امین', 'amin': 'امین', 'amjad': 'امجد',
      'amir': 'امیر', 'anas': 'انس', 'anwar': 'انور', 'arif': 'عارف', 'arslan': 'ارسلان',
      'asad': 'اسد', 'asif': 'آصف', 'asim': 'عاصم', 'atif': 'عاطف', 'awais': 'اویس',
      'ayaz': 'ایاز', 'ayyub': 'ایوب', 'azhar': 'اظہر', 'aziz': 'عزیز', 'babar': 'بابر',
      'bilal': 'بلال', 'danish': 'دانش', 'daud': 'داؤد', 'faisal': 'فیصل', 'farhan': 'فرحان',
      'farooq': 'فاروق', 'farrukh': 'فرخ', 'fawad': 'فواد', 'fazal': 'فضل', 'ghulam': 'غلام',
      'hamid': 'حامد', 'hamza': 'حمزہ', 'haris': 'حارث', 'haroon': 'ہارون', 'hassan': 'حسن',
      'humayun': 'ہمایوں', 'husain': 'حسین', 'hussain': 'حسین', 'ibrahim': 'ابراہیم',
      'idrees': 'ادریس', 'imran': 'عمران', 'irfan': 'عرفان', 'ishaq': 'اسحاق', 'islam': 'اسلام',
      'ismail': 'اسماعیل', 'jabir': 'جابر', 'jahangir': 'جہانگیر', 'jameel': 'جمیل',
      'javaid': 'جاوید', 'javed': 'جاوید', 'junaid': 'جنید', 'kamran': 'کامران',
      'kareem': 'کریم', 'kashif': 'کاشف', 'khalid': 'خالد', 'khurram': 'خرم', 'luqman': 'لقمان',
      'majid': 'ماجد', 'mansoor': 'منصور', 'maqsood': 'مقصود', 'masood': 'مسعود',
      'mohsin': 'محسن', 'moiz': 'معز', 'mubashar': 'مبشر', 'mubeen': 'مبین', 'mufti': 'مفتی',
      'muhammad': 'محمد', 'mujtaba': 'مجتبیٰ', 'muneer': 'منیر', 'munir': 'منیر',
      'musaddiq': 'مصدق', 'musab': 'مصعب', 'mustafa': 'مصطفیٰ', 'muzammil': 'مزمل',
      'naeem': 'نعیم', 'naveed': 'نوید', 'noman': 'نعمان', 'nouman': 'نعمان', 'omer': 'عمر',
      'omar': 'عمر', 'osama': 'اسامہ', 'qasim': 'قاسم', 'raheel': 'راحیل', 'rahim': 'رحیم',
      'rashid': 'رشید', 'raza': 'رضا', 'rizwan': 'رضوان', 'saad': 'سعد', 'sabir': 'صابر',
      'sadiq': 'صادق', 'saleem': 'سلیم', 'salman': 'سلمان', 'samiullah': 'سمیع اللہ',
      'shahid': 'شاہد', 'shahzad': 'شہزاد', 'shakeel': 'شکیل', 'shaukat': 'شوکت',
      'shoaib': 'شعیب', 'sohail': 'سہیل', 'suleman': 'سلیمان', 'talha': 'طلحہ',
      'tanveer': 'تنویر', 'tariq': 'طارق', 'umar': 'عمر', 'usman': 'عثمان', 'uzair': 'عزیر',
      'waqar': 'وقار', 'waseem': 'وسیم', 'wasim': 'وسیم', 'yahya': 'یحییٰ', 'yasir': 'یاسر',
      'yousaf': 'یوسف', 'yousuf': 'یوسف', 'zafar': 'ظفر', 'zaid': 'زید', 'zaidi': 'زیدی',
      'zain': 'زین', 'zeeshan': 'ذیشان', 'zia': 'ضیاء', 'zubair': 'زبیر', 'zulqarnain': 'ذوالقرنین',
      // Female names
      'aisha': 'عائشہ', 'ayesha': 'عائشہ', 'aleena': 'علینہ', 'aliya': 'عالیہ',
      'amna': 'آمنہ', 'anum': 'انم', 'aqsa': 'اقصیٰ', 'asma': 'اسماء', 'bushra': 'بشریٰ',
      'fatima': 'فاطمہ', 'farah': 'فرح', 'hina': 'حنا', 'hira': 'حرا', 'ifrah': 'افراح',
      'iqra': 'اقرا', 'khadija': 'خدیجہ', 'laiba': 'لیبا', 'maham': 'مہام', 'maria': 'ماریہ',
      'maryam': 'مریم', 'mehwish': 'مہوش', 'nadia': 'نادیہ', 'naila': 'نائلہ', 'noor': 'نور',
      'rabia': 'رابعہ', 'rimsha': 'ریمشا', 'rida': 'رضا', 'saba': 'صبا', 'sadaf': 'صدف',
      'saima': 'صائمہ', 'sana': 'ثناء', 'sara': 'سارہ', 'sarah': 'سارہ', 'sidra': 'صدرہ',
      'sobia': 'صوبیہ', 'sumera': 'ثمیرہ', 'tayyba': 'طیبہ', 'tooba': 'طوبیٰ', 'urooj': 'عروج',
      'urwa': 'عروہ', 'uzma': 'عظمیٰ', 'warda': 'وردہ', 'zainab': 'زینب', 'zara': 'زارا',
      // Common surnames
      'khan': 'خان', 'malik': 'ملک', 'chaudhry': 'چودھری', 'sheikh': 'شیخ', 'siddiqui': 'صدیقی',
      'ansari': 'انصاری', 'qureshi': 'قریشی', 'hashmi': 'ہاشمی', 'abbasi': 'عباسی',
      'mirza': 'مرزا', 'butt': 'بٹ', 'cheema': 'چیمہ', 'rana': 'رانا', 'rajput': 'راجپوت',
      'iqbal': 'اقبال', 'niazi': 'نیازی', 'baig': 'بیگ',
    },
    sd: {
      // Common first names (Sindhi)
      'abdul': 'عبدل', 'abdullah': 'عبدالله', 'abid': 'عابد', 'adil': 'عادل', 'adnan': 'عدنان',
      'afzal': 'افضل', 'ahsan': 'احسان', 'ahmed': 'احمد', 'ahmad': 'احمد', 'akbar': 'اڪبر',
      'akram': 'اڪرم', 'ali': 'علي', 'ameen': 'امين', 'amin': 'امين', 'amjad': 'امجد',
      'amir': 'امير', 'anas': 'انس', 'anwar': 'انور', 'arif': 'عارف', 'arslan': 'ارسلان',
      'asad': 'اسد', 'asif': 'آصف', 'asim': 'عاصم', 'atif': 'عاطف', 'awais': 'اويس',
      'ayaz': 'اياز', 'ayyub': 'ايوب', 'azhar': 'اظهر', 'aziz': 'عزيز', 'babar': 'بابر',
      'bilal': 'بلال', 'danish': 'دانش', 'daud': 'داؤد', 'faisal': 'فيصل', 'farhan': 'فرحان',
      'farooq': 'فاروق', 'farrukh': 'فرخ', 'fawad': 'فواد', 'fazal': 'فضل', 'ghulam': 'غلام',
      'hamid': 'حامد', 'hamza': 'حمزه', 'haris': 'حارث', 'haroon': 'هارون', 'hassan': 'حسن',
      'humayun': 'همايون', 'husain': 'حسين', 'hussain': 'حسين', 'ibrahim': 'ابراهيم',
      'idrees': 'ادريس', 'imran': 'عمران', 'irfan': 'عرفان', 'ishaq': 'اسحاق', 'islam': 'اسلام',
      'ismail': 'اسماعيل', 'jabir': 'جابر', 'jahangir': 'جهانگير', 'jameel': 'جميل',
      'javaid': 'جاويد', 'javed': 'جاويد', 'junaid': 'جنيد', 'kamran': 'ڪامران',
      'kareem': 'ڪريم', 'kashif': 'ڪاشف', 'khalid': 'خالد', 'khurram': 'خرم', 'luqman': 'لقمان',
      'majid': 'ماجد', 'mansoor': 'منصور', 'maqsood': 'مقصود', 'masood': 'مسعود',
      'mohsin': 'محسن', 'moiz': 'معز', 'mubashar': 'مبشر', 'mubeen': 'مبين', 'mufti': 'مفتي',
      'muhammad': 'محمد', 'mujtaba': 'مجتبيٰ', 'muneer': 'منير', 'munir': 'منير',
      'mustafa': 'مصطفيٰ', 'muzammil': 'مزمل', 'naeem': 'نعيم', 'naveed': 'نويد',
      'noman': 'نعمان', 'nouman': 'نعمان', 'omer': 'عمر', 'omar': 'عمر', 'osama': 'اسامه',
      'qasim': 'قاسم', 'raheel': 'راحيل', 'rahim': 'رحيم', 'rashid': 'رشيد', 'raza': 'رضا',
      'rizwan': 'رضوان', 'saad': 'سعد', 'sabir': 'صابر', 'sadiq': 'صادق', 'saleem': 'سليم',
      'salman': 'سلمان', 'shahid': 'شاهد', 'shahzad': 'شهزاد', 'shakeel': 'شڪيل',
      'shaukat': 'شوڪت', 'shoaib': 'شعيب', 'sohail': 'سهيل', 'suleman': 'سليمان',
      'talha': 'طلحه', 'tanveer': 'تنوير', 'tariq': 'طارق', 'umar': 'عمر', 'usman': 'عثمان',
      'uzair': 'عزير', 'waqar': 'وقار', 'waseem': 'وسيم', 'wasim': 'وسيم', 'yahya': 'يحييٰ',
      'yasir': 'ياسر', 'yousaf': 'يوسف', 'yousuf': 'يوسف', 'zafar': 'ظفر', 'zaid': 'زيد',
      'zain': 'زين', 'zeeshan': 'ذيشان', 'zia': 'ضياء', 'zubair': 'زبير',
      // Female names (Sindhi)
      'aisha': 'عائشه', 'ayesha': 'عائشه', 'aleena': 'علينه', 'aliya': 'عاليه',
      'amna': 'آمنه', 'anum': 'انم', 'aqsa': 'اقصيٰ', 'asma': 'اسماء', 'bushra': 'بشريٰ',
      'fatima': 'فاطمه', 'farah': 'فرح', 'hina': 'حنا', 'hira': 'حرا', 'iqra': 'اقرا',
      'khadija': 'خديجه', 'laiba': 'ليبا', 'maham': 'مهام', 'maria': 'ماريه',
      'maryam': 'مريم', 'mehwish': 'مهوش', 'nadia': 'ناديه', 'naila': 'نائله', 'noor': 'نور',
      'rabia': 'رابعه', 'rimsha': 'ريمشا', 'saba': 'صبا', 'sadaf': 'صدف', 'saima': 'صائمه',
      'sana': 'ثناء', 'sara': 'ساره', 'sarah': 'ساره', 'sidra': 'صدره', 'sobia': 'صوبيه',
      'sumera': 'ثميره', 'tayyba': 'طيبه', 'tooba': 'طوبيٰ', 'urwa': 'عروه',
      'uzma': 'عظميٰ', 'warda': 'ورده', 'zainab': 'زينب', 'zara': 'زارا',
      // Common surnames (Sindhi)
      'khan': 'خان', 'malik': 'ملڪ', 'sheikh': 'شيخ', 'siddiqui': 'صديقي',
      'ansari': 'انصاري', 'qureshi': 'قريشي', 'hashmi': 'هاشمي', 'abbasi': 'عباسي',
      'mirza': 'مرزا', 'rana': 'رانا', 'iqbal': 'اقبال', 'niazi': 'نيازي', 'baig': 'بيگ',
    }
  };

  const translateName = (name, lang) => {
    if (lang === 'en' || !name) return name;
    const dict = nameDict[lang] || {};
    const parts = name.toLowerCase().split(/\s+/);
    // If found in dict use script version, otherwise keep original (can't transliterate unknown names)
    const translatedParts = parts.map(p => dict[p] || p.charAt(0).toUpperCase() + p.slice(1));
    return translatedParts.join(' ');
  };

  const getSimplifiedName = (medicalName) => {
    if (!medicalName) return "";
    const name = medicalName.toLowerCase().trim();

    if (activeLang !== 'en') {
      return specialtyDict[activeLang]?.[name] || medicalName;
    }

    const mapping = {
      'all specialties': 'Show All Doctors',
      'dermatology': 'Skin & Hair Doctor',
      'dermatologist': 'Skin & Hair Doctor',
      'cardiology': 'Heart & Blood Specialist',
      'cardiologist': 'Heart & Blood Specialist',
      'gynecology': 'Lady Doctor (Women\'s Health)',
      'gynecologist': 'Lady Doctor (Women\'s Health)',
      'ent specialist': 'Ear, Nose & Throat Expert',
      'otolaryngology': 'Ear, Nose & Throat Expert',
      'psychiatry': 'Mental Health & Mind Doctor',
      'psychiatrist': 'Mental Health & Mind Doctor',
      'neurology': 'Brain, Nerves & Spine',
      'neurologist': 'Brain, Nerves & Spine',
      'gastroenterology': 'Stomach, Liver & Digestion',
      'gastroenterologist': 'Stomach, Liver & Digestion',
      'pediatrics': 'Children & Baby Doctor',
      'pediatrician': 'Children & Baby Doctor',
      'general physician': 'Family Doctor / General Checkup',
      'surgeon': 'Surgery & Operation Expert',
      'orthopedic': 'Bones, Joints & Muscles',
      'orthopedist': 'Bones, Joints & Muscles',
      'dentist': 'Teeth & Mouth Doctor',
      'dentistry': 'Teeth & Mouth Doctor',
      'ophthalmology': 'Eye & Vision Specialist',
      'ophthalmologist': 'Eye & Vision Specialist',
      'urology': 'Kidney & Urine Specialist',
      'urologist': 'Kidney & Urine Specialist',
      'nephrology': 'Kidney Doctor',
      'pulmonology': 'Lungs & Breathing Specialist',
      'oncology': 'Cancer Care Specialist',
      'endocrinology': 'Hormone & Sugar Doctor (Diabetes)'
    };

    // Return mapped name or title-cased original if no map exists
    return mapping[name] || medicalName.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ');
  };

  const specialties = ["All Specialties", ...new Set(doctors.map(d => d.specialty).filter(Boolean))];


  useEffect(() => {
    // AUTO-SCROLL TO TOP ON VIEW CHANGE
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentView]);

  return (
    <div className={`min-h-screen bg-slate-50 dark:bg-slate-950 font-sans selection:bg-blue-100 dark:selection:bg-blue-900 transition-colors duration-300 flex flex-col page-shell ${isRTL ? 'local-font text-right' : 'text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="flex-1 flex flex-col">
        {/* STICKY GLOBAL HEADER CONTAINER */}
        <div className={`header-sticky-shell sticky top-0 z-50 border-b ${isHeaderScrolled
          ? 'bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-lg border-slate-200/50 dark:border-slate-800'
          : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 shadow-sm'}`}>

          {/* 1. Global Navbar - Always visible */}
          <div className="transition-all duration-800 ease-out">
            <PatientNavbar
              isLoggedIn={isLoggedIn}
              patientName={patientData?.name}
              profileImage={patient.profileImage}
              onLogout={handleLogout}
            />
          </div>

          {/* 2. Interactive Discovery Console */}
          <div className={`header-console-padding max-w-[1920px] mx-auto px-3 sm:px-4 md:px-8 border-t border-slate-100/80 dark:border-slate-800/80 ${isHeaderScrolled ? 'py-1.5 pt-2' : 'py-2 sm:py-3 lg:py-4'}`}>

            {/* TOP BAR: GREETING & NAV — large screens only; collapses on scroll */}
            <div
              className={`header-nav-collapse header-nav-collapse--lg hidden lg:block ${isHeaderScrolled ? 'is-hidden' : ''}`}
            >
              <div className="header-nav-inner">
            <div
              className="flex flex-col lg:flex-row items-center justify-between gap-3 w-full"
              dir="ltr"
            >
              {/* Left: Greeting */}
              <div className="flex items-center gap-3 md:gap-5 w-full sm:w-auto">
                <div className="h-8 w-8 md:h-9 md:w-9 rounded-xl bg-[#38b6ff] text-white flex items-center justify-center shadow-lg shadow-[#38b6ff]/20 transform active:scale-95 transition-transform shrink-0">
                  <Activity className="w-4 h-4 md:w-5 md:h-5" />
                </div>
                <div className={`${isRTL ? 'text-right' : 'text-left'}`}>
                  <h1 className="text-lg md:text-xl lg:text-2xl font-black text-slate-900 dark:text-slate-50 tracking-tight leading-none">
                    {isRTL ? (
                      <>
                        {t.hi}،{' '}
                        <span className="text-[#38b6ff]">
                          {patient.name ? translateName(patient.name.split(' ')[0], activeLang) : t.friend}
                        </span>
                      </>
                    ) : (
                      <>
                        {t.hi},{' '}
                        <span className="text-[#38b6ff]">
                          {patient.name ? patient.name.split(' ')[0] : t.friend}
                        </span>
                      </>
                    )}
                  </h1>
                  <div className={`flex items-center gap-1.5 mt-0.5 ${isRTL ? 'justify-end flex-row-reverse' : ''}`}>
                    <div className="relative flex h-1 w-1">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-1 w-1 bg-emerald-500"></span>
                    </div>
                    <p className="text-[8px] md:text-[9px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">{t.secureAccess}</p>
                  </div>
                </div>
              </div>

              {/* Right: Premium Nav Menu - STRICTLY CORNERED ON DESKTOP */}
              <div className={`hidden lg:flex p-1 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 items-stretch gap-1 h-9 shrink-0 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <button
                  onClick={() => { setCurrentView('home'); window.location.hash = 'home'; }}
                  className={`flex-none flex items-center gap-2 px-3 md:px-5 rounded-lg transition-all duration-300 ${isRTL ? 'flex-row-reverse' : ''} ${currentView === 'home'
                    ? 'bg-white dark:bg-slate-700 text-[#38b6ff] shadow-sm border border-slate-100 dark:border-slate-600'
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                    }`}
                >
                  <Home className="w-3.5 h-3.5 md:w-4 md:h-4" />
                  <span className="text-[9px] md:text-[10px] font-black uppercase tracking-widest leading-none">{t.home}</span>
                </button>

                <button
                  onClick={() => { setCurrentView('doctors'); window.location.hash = 'doctors'; }}
                  className={`flex-none flex items-center gap-2 px-3 md:px-5 rounded-lg transition-all duration-300 ${isRTL ? 'flex-row-reverse' : ''} ${currentView === 'doctors'
                    ? 'bg-white dark:bg-slate-700 text-[#38b6ff] shadow-sm border border-slate-100 dark:border-slate-600'
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                    }`}
                >
                  <Search className="w-3.5 h-3.5 md:w-4 md:h-4" />
                  <span className="text-[9px] md:text-[10px] font-black uppercase tracking-widest leading-none">{t.doctors}</span>
                </button>

                {!isLoggedIn && (
                  <button
                    onClick={() => { setCurrentView('top-rated'); window.location.hash = 'top-rated'; }}
                    className={`flex-none flex items-center gap-2 px-3 md:px-5 rounded-lg transition-all duration-300 ${isRTL ? 'flex-row-reverse' : ''} ${currentView === 'top-rated'
                      ? 'bg-white dark:bg-slate-700 text-amber-500 shadow-sm border border-slate-100 dark:border-slate-600'
                      : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                      }`}
                  >
                    <Star className="w-3.5 h-3.5 md:w-4 md:h-4" />
                    <span className="text-[9px] md:text-[10px] font-black uppercase tracking-widest leading-none">{t.elite}</span>
                  </button>
                )}

                {isLoggedIn && (
                  <>
                    <button
                      onClick={() => { setCurrentView('appointments'); window.location.hash = 'appointments'; }}
                      className={`flex-none flex items-center gap-2 px-3 md:px-5 rounded-lg transition-all duration-300 ${isRTL ? 'flex-row-reverse' : ''} ${currentView === 'appointments'
                        ? 'bg-white dark:bg-slate-700 text-[#38b6ff] shadow-sm border border-slate-100 dark:border-slate-600'
                        : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                        }`}
                    >
                      <Calendar className="w-3.5 h-3.5 md:w-4 md:h-4" />
                      <span className="text-[9px] md:text-[10px] font-black uppercase tracking-widest whitespace-nowrap leading-none">{t.appointments}</span>
                    </button>

                    <button
                      onClick={() => { setCurrentView('profile'); window.location.hash = 'profile'; }}
                      className={`flex-none flex items-center gap-2 px-3 md:px-5 rounded-lg transition-all duration-300 ${isRTL ? 'flex-row-reverse' : ''} ${currentView === 'profile'
                        ? 'bg-white dark:bg-slate-700 text-[#38b6ff] shadow-sm border border-slate-100 dark:border-slate-600'
                        : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                        }`}
                    >
                      <User className="w-3.5 h-3.5 md:w-4 md:h-4" />
                      <span className="text-[9px] md:text-[10px] font-black uppercase tracking-widest leading-none">{t.profile}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
              </div>
            </div>

            {/* Mobile / tablet tab navigation — collapses on scroll */}
            <div
              className={`header-nav-collapse lg:hidden ${isHeaderScrolled ? 'is-hidden' : ''}`}
            >
              <div className="header-nav-inner">
            <div className={`flex p-0.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 w-full min-h-[3rem] items-stretch gap-0.5 ${isRTL ? 'flex-row-reverse' : ''}`}>
              <button
                onClick={() => { setCurrentView('home'); window.location.hash = 'home'; }}
                className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 px-0.5 py-1 rounded-lg transition-all ${currentView === 'home'
                  ? 'bg-white dark:bg-slate-700 text-[#38b6ff] shadow-sm'
                  : 'text-slate-400'
                  }`}
              >
                <Home className="w-3.5 h-3.5 shrink-0" />
                <span className="text-[7px] font-black uppercase tracking-wide truncate max-w-full">{t.home}</span>
              </button>
              <button
                onClick={() => { setCurrentView('doctors'); window.location.hash = 'doctors'; }}
                className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 px-0.5 py-1 rounded-lg transition-all ${currentView === 'doctors'
                  ? 'bg-white dark:bg-slate-700 text-[#38b6ff] shadow-sm'
                  : 'text-slate-400'
                  }`}
              >
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span className="text-[7px] font-black uppercase tracking-wide truncate max-w-full">{t.doctors}</span>
              </button>
              {!isLoggedIn && (
                <button
                  onClick={() => { setCurrentView('top-rated'); window.location.hash = 'top-rated'; }}
                  className={`flex-1 flex flex-col items-center justify-center gap-0.5 px-2 rounded-lg transition-all ${currentView === 'top-rated'
                    ? 'bg-white dark:bg-slate-700 text-amber-500 shadow-sm'
                    : 'text-slate-400'
                    }`}
                >
                  <Star className="w-3.5 h-3.5" />
                  <span className="text-[7px] min-[380px]:text-[8px] font-black uppercase tracking-wider">{t.eliteMobile}</span>
                </button>
              )}

              {isLoggedIn && (
                <>
                  <button
                    onClick={() => { setCurrentView('appointments'); window.location.hash = 'appointments'; }}
                    className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 px-0.5 py-1 rounded-lg transition-all ${currentView === 'appointments'
                      ? 'bg-white dark:bg-slate-700 text-[#38b6ff] shadow-sm'
                      : 'text-slate-400'
                      }`}
                  >
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    <span className="text-[7px] font-black uppercase tracking-wide truncate max-w-full">{t.appointmentsMobile}</span>
                  </button>
                  <button
                    onClick={() => { setCurrentView('profile'); window.location.hash = 'profile'; }}
                    className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 px-0.5 py-1 rounded-lg transition-all ${currentView === 'profile'
                      ? 'bg-white dark:bg-slate-700 text-[#38b6ff] shadow-sm'
                      : 'text-slate-400'
                      }`}
                  >
                    <User className="w-3.5 h-3.5 shrink-0" />
                    <span className="text-[7px] font-black uppercase tracking-wide truncate max-w-full">{t.profile}</span>
                  </button>
                </>
              )}
            </div>
              </div>
            </div>

            {/* Premium Discovery Hub - search + filters; slow glide on scroll */}
            {(currentView === 'doctors' || currentView === 'home' || currentView === 'top-rated') && (
              <div className={`header-search-glide z-10 ${isHeaderScrolled ? 'is-compact pt-0 pb-0 mt-0' : 'pt-1 pb-1 sm:pt-2 sm:pb-2 lg:pt-3 lg:pb-3 mt-1 lg:mt-2'}`}>
                <div className={`max-w-4xl mx-auto px-0 sm:px-1 md:px-0 flex flex-col ${isHeaderScrolled ? 'gap-1.5' : 'gap-2.5 sm:gap-3 lg:gap-4'}`}>

                  {/* SEARCH BAR */}
                  <div className={`header-search-bar relative group flex items-center bg-white dark:bg-slate-900 rounded-xl sm:rounded-2xl md:rounded-full shadow-[0_10px_30px_rgba(0,0,0,0.05)] dark:shadow-none border border-slate-200 dark:border-slate-800 p-1 md:p-1 focus-within:ring-4 focus-within:ring-[#38b6ff]/10 ${isHeaderScrolled ? 'shadow-md dark:shadow-none' : ''}`} dir="ltr">
                    <div className="flex-1 flex items-center px-3 sm:px-4 md:px-7 min-w-0">
                      <Search className="w-4 h-4 sm:w-5 sm:h-5 text-[#38b6ff] shrink-0" />
                      <input
                        type="text"
                        placeholder={isMobileView ? t.searchPlaceholderMobile : t.searchPlaceholder}
                        dir={isRTL ? "rtl" : "ltr"}
                        className={`w-full py-1.5 md:py-2.5 bg-transparent outline-none text-sm lg:text-base font-medium text-slate-700 dark:text-slate-200 placeholder:text-slate-300 ${isRTL ? 'pr-3 md:pr-5 pl-1' : 'pl-3 md:pl-5 pr-1'}`}
                        value={searchTerm}
                        onFocus={() => setShowSuggestions(true)}
                        onChange={(e) => {
                          setSearchTerm(e.target.value);
                          setShowSuggestions(true);
                        }}
                      />
                    </div>

                    {/* Desktop Only: Integrated Actions */}
                    <div className={`hidden lg:flex items-center gap-1.5 ${isRTL ? 'pl-1.5 flex-row-reverse' : 'pr-1.5'}`}>
                      {/* Desktop Specialty Toggle */}
                      <div className="relative h-9 md:h-10" ref={specialtyRef}>
                        <button
                          onClick={() => setIsSpecialtyOpen(!isSpecialtyOpen)}
                          className={`h-full flex items-center gap-2 sm:gap-3 px-3 sm:px-4 lg:px-6 rounded-full transition-all duration-300 border ${isSpecialtyOpen ? 'bg-[#38b6ff]/5 border-[#38b6ff]/30 text-[#38b6ff]' : 'bg-slate-50 dark:bg-slate-800/50 border-transparent text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900'} ${isRTL ? 'flex-row-reverse' : ''}`}
                        >
                          <LayoutGrid className="w-3.5 h-3.5" />
                          <span className={`${isRTL ? 'text-[12px]' : 'text-[10px]'} font-black uppercase tracking-widest whitespace-nowrap`}>
                            {selectedSpecialty === 'all' ? t.allCategories : getSimplifiedName(selectedSpecialty)}
                          </span>
                          <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${isRTL ? 'order-first' : ''} ${isSpecialtyOpen ? 'rotate-180' : ''}`} />
                        </button>

                        {isSpecialtyOpen && (
                          <div className={`absolute top-full mt-3 w-72 bg-white dark:bg-slate-900 rounded-[1.75rem] shadow-2xl border border-slate-100 dark:border-slate-800 py-3 overflow-hidden z-[100] animate-in fade-in slide-in-from-top-4 duration-500 ${isRTL ? 'left-0 text-right' : 'right-0'}`}>
                            <div className="px-5 py-2 border-b border-slate-50 dark:border-slate-800 mb-2">
                              <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">{t.selectSpecialty}</p>
                            </div>
                            <div className="max-h-[350px] overflow-y-auto custom-scrollbar">
                              {specialties.map((s) => (
                                <button
                                  key={s}
                                  onClick={() => {
                                    setSelectedSpecialty(s === 'All Specialties' ? 'all' : s.toLowerCase());
                                    setIsSpecialtyOpen(false);
                                  }}
                                  className={`w-full text-left px-6 py-3.5 text-xs font-bold transition-all ${(selectedSpecialty === 'all' && s === 'All Specialties') || selectedSpecialty === s.toLowerCase()
                                    ? 'text-[#38b6ff] bg-[#38b6ff]/5'
                                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-[#38b6ff]'
                                    }`}
                                >
                                  {getSimplifiedName(s)}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Desktop Near Me */}
                      <button
                        onClick={handleLocationClick}
                        className={`h-9 md:h-10 flex items-center gap-2 sm:gap-3 px-3 sm:px-4 lg:px-6 rounded-full transition-all duration-500 border ${showNearbyOnly
                          ? 'bg-[#38b6ff] text-white border-[#38b6ff] shadow-lg shadow-blue-500/20'
                          : 'bg-slate-50 dark:bg-slate-800/50 border-transparent text-slate-500 hover:text-[#38b6ff]'}`}
                      >
                        <Navigation className={`w-4 h-4 ${showNearbyOnly ? 'animate-pulse' : ''}`} />
                        <span className="text-[10px] font-black uppercase tracking-widest">
                          {showNearbyOnly ? t.nearbyMode : t.nearMe}
                        </span>
                      </button>
                    </div>

                    {/* SUGGESTIONS PANEL */}
                    {showSuggestions && searchTerm.length >= 2 && (
                      <div className="absolute top-full left-0 right-0 mt-4 bg-white dark:bg-slate-950 rounded-[2rem] shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden z-[90] animate-in fade-in slide-in-from-top-4 duration-500">
                        <div className="p-4 px-8 border-b border-slate-50 dark:border-slate-800 bg-slate-50/30 flex justify-between items-center">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{t.clinicalMatches}</p>
                          <button onClick={() => setShowSuggestions(false)} className="text-[10px] font-black text-[#38b6ff] hover:underline uppercase tracking-widest">{t.dismiss}</button>
                        </div>
                        <div className="p-3 max-h-[400px] overflow-y-auto">
                          {(() => {
                            const query = searchTerm.toLowerCase().trim();
                            const isGenericCheck = ['dr', 'doctor', 'spec'].some(s => query.includes(s));
                            const results = doctors.filter(d =>
                              isGenericCheck || d.name.toLowerCase().includes(query) || d.specialty?.toLowerCase().includes(query)
                            ).slice(0, 6);

                            if (results.length === 0) return <div className="p-10 text-center text-slate-400 font-bold uppercase text-[10px] tracking-widest">{t.noExperts}</div>;

                            return results.map((doc, idx) => (
                              <button
                                key={doc._id || idx}
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => { setShowSuggestions(false); setSearchTerm(doc.name); handleViewProfile(doc); }}
                                className="w-full flex items-center gap-4 px-6 py-4 hover:bg-slate-50 dark:hover:bg-slate-900 rounded-2xl transition-all text-left group"
                              >
                                <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-900/10 flex items-center justify-center text-[#38b6ff] font-bold">
                                  {doc.name.charAt(0)}
                                </div>
                                <div className="flex-1">
                                  <p className="text-sm font-black text-slate-900 dark:text-slate-100 leading-tight">{t.dr} {translateName(doc.name.replace(/^(Dr\.|Dr)\s*/i, ''), activeLang)}</p>
                                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{getSimplifiedName(doc.specialty)}</p>
                                </div>
                                <ArrowRight className="w-4 h-4 text-[#38b6ff] opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0" />
                              </button>
                            ));
                          })()}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Filter chips — move with search block */}
                  <div className="header-filter-row grid grid-cols-2 gap-2 lg:hidden px-0.5">
                    <button
                      onClick={handleLocationClick}
                      className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-full border transition-all duration-300 min-w-0 ${showNearbyOnly
                        ? 'bg-[#38b6ff] text-white border-[#38b6ff] shadow-lg shadow-blue-400/30'
                        : 'bg-white dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-800'}`}
                    >
                      <Navigation className={`w-3.5 h-3.5 shrink-0 ${showNearbyOnly ? 'animate-pulse' : ''}`} />
                      <span className="text-[9px] font-black uppercase tracking-wide truncate">{showNearbyOnly ? t.nearbyMode : t.nearMe}</span>
                    </button>

                    <div className="relative min-w-0" ref={specialtyRefMobile}>
                      <button
                        onClick={() => setIsSpecialtyOpen(!isSpecialtyOpen)}
                        className={`w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-full border transition-all duration-300 min-w-0 ${isSpecialtyOpen || selectedSpecialty !== 'all'
                          ? 'bg-slate-900 dark:bg-slate-800 text-white border-slate-900 shadow-lg font-black'
                          : 'bg-white dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-800 font-bold'}`}
                      >
                        <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-[9px] uppercase tracking-wide truncate">
                          {selectedSpecialty === 'all' ? t.category : getSimplifiedName(selectedSpecialty)}
                        </span>
                        <ChevronDown className={`w-3 h-3 shrink-0 opacity-40 transition-transform ${isSpecialtyOpen ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                  </div>

                  {/* MOBILE SPECIALTY DROPDOWN - RENDERED OUTSIDE SCROLLABLE AREA TO PREVENT CLIPPING */}
                  {isSpecialtyOpen && (
                    <div
                      ref={specialtyDropdownRef}
                      className="lg:hidden absolute top-full left-1 right-1 mt-1 bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl border border-slate-100 dark:border-slate-800 py-4 overflow-hidden z-[110] animate-in fade-in slide-in-from-top-2 duration-300"
                    >
                      <div className="px-7 py-2 border-b border-slate-50 dark:border-slate-800 mb-2">
                        <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Select Specialty</p>
                      </div>
                      <div className="max-h-[300px] overflow-y-auto custom-scrollbar px-2">
                        {specialties.map((s) => (
                          <button
                            key={s}
                            onClick={() => { setSelectedSpecialty(s === 'All Specialties' ? 'all' : s.toLowerCase()); setIsSpecialtyOpen(false); }}
                            className={`w-full text-left px-5 py-3.5 rounded-2xl text-xs font-bold transition-all ${(selectedSpecialty === 'all' && s === 'All Specialties') || selectedSpecialty === s.toLowerCase()
                              ? 'text-[#38b6ff] bg-[#38b6ff]/5'
                              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                              }`}
                          >
                            {getSimplifiedName(s)}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              </div>
            )}
          </div>
        </div >

        <main className="w-full max-w-[1920px] mx-auto px-4 md:px-8 py-4 md:py-8">


          {/* VIEW-SPECIFIC CONTENT starts here */}
          {currentView === 'home' && (
            <div className="space-y-6">
              {/* COMPREHENSIVE HUB (AI -> INSTANT DOCTOR -> CARE JOURNEY -> SEARCH/GRID) */}
              <DoctorDiscovery
                doctors={doctors}
                loading={loading}
                onBookAppointment={handleBookAppointment}
                onShowAIModal={() => setShowAIModal(true)}
                onViewProfile={handleViewProfile}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                selectedSpecialty={selectedSpecialty}
                setSelectedSpecialty={setSelectedSpecialty}
                showNearbyOnly={showNearbyOnly}
                setShowNearbyOnly={setShowNearbyOnly}
                userCoords={userCoords}
                setUserCoords={setUserCoords}
                hideHero={false} // RESTORED HERO BANNER
                showInstantDoctorCard={true}
                onInstantDoctorClick={() => { setCurrentView('doctors'); window.location.hash = 'doctors'; }}
                onDiseaseClick={(disease) => {
                  setSearchTerm(disease.searchTerm);
                  setActiveDisease(disease);
                  setCurrentView('disease');
                  window.location.hash = `disease/${disease.searchTerm.toLowerCase()}`;
                }}
                showCareJourneyCard={true}
                showLabAnalyzerCard={false}
                onShowLabModal={() => setShowLabModal(true)}
                limitCount={3}
                onShowMoreDoctors={() => { setCurrentView('doctors'); window.location.hash = 'doctors'; }}
                eliteDoctors={eliteDoctors}
                eliteLoading={eliteLoading}
              />
            </div>
          )}

          {/* VIEW 1: DISCOVERY (FIND DOCTOR) */}
          {currentView === 'doctors' && (
            <div className="space-y-6">
              {/* Optional: Add a specialized header if it was redirected from a disease */}
              {searchTerm && (
                <div className="bg-[#38b6ff] rounded-[2rem] p-8 text-white mb-8 relative overflow-hidden">
                  <div className="relative z-10">
                    <h2 className="text-3xl font-black uppercase tracking-tighter">{t.eliteSpecialists.replace('{search}', searchTerm)}</h2>
                    <p className="text-sm font-bold opacity-80 uppercase tracking-widest mt-1">{t.showingTopResults}</p>
                  </div>
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 blur-3xl rounded-full translate-x-1/2 -translate-y-1/2" />
                </div>
              )}
              <DoctorDiscovery
                doctors={doctors}
                loading={loading}
                onBookAppointment={handleBookAppointment}
                onShowAIModal={() => setShowAIModal(true)}
                onViewProfile={handleViewProfile}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                selectedSpecialty={selectedSpecialty}
                setSelectedSpecialty={setSelectedSpecialty}
                showNearbyOnly={showNearbyOnly}
                setShowNearbyOnly={setShowNearbyOnly}
                userCoords={userCoords}
                setUserCoords={setUserCoords}
                limitCount={doctorsLimit}
                onShowMoreDoctors={handleLoadMoreDoctors}
                eliteDoctors={eliteDoctors}
                eliteLoading={eliteLoading}
              />
            </div>
          )}

          {/* VIEW 2: TOP RATED (ELITE PROFESSIONALS) */}
          {currentView === 'top-rated' && (
            <div className="space-y-6">
              <div className="bg-gradient-to-r from-amber-500 to-amber-700 rounded-[2.5rem] p-8 md:p-12 text-white mb-8 relative overflow-hidden shadow-2xl">
                <div className="relative z-10">
                  <div className="inline-flex items-center gap-2 bg-white/20 px-3 py-1.5 rounded-full mb-4 outline outline-1 outline-white/30 backdrop-blur-md">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
                    </span>
                    <span className="text-[10px] font-black uppercase tracking-widest text-white">{t.trustworthyExperts}</span>
                  </div>
                  <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tighter leading-none mb-4" dangerouslySetInnerHTML={{ __html: t.topChoiceHeader }} />
                  <p className="text-sm md:text-base font-bold opacity-90 uppercase tracking-widest max-w-xl">
                    {t.guaranteedQuality}
                  </p>
                </div>
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 blur-[80px] rounded-full translate-x-1/2 -translate-y-1/2" />
                <div className="absolute bottom-0 left-0 w-32 h-32 bg-amber-300/10 blur-[50px] rounded-full -translate-x-1/2 translate-y-1/2" />
                <Star className="absolute top-1/2 right-12 w-32 h-32 text-white/5 -translate-y-1/2 rotate-12" />
              </div>

              <DoctorDiscovery
                doctors={eliteDoctors}
                loading={eliteLoading}
                onBookAppointment={handleBookAppointment}
                onShowAIModal={() => setShowAIModal(true)}
                onViewProfile={handleViewProfile}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                selectedSpecialty={selectedSpecialty}
                setSelectedSpecialty={setSelectedSpecialty}
                showNearbyOnly={showNearbyOnly}
                setShowNearbyOnly={setShowNearbyOnly}
                userCoords={userCoords}
                setUserCoords={setUserCoords}
                hideHero={true} // Clean view
                limitCount={null} // Show all elite
              />
            </div>
          )}

          {/* VIEW 99: DEDICATED DISEASE PAGE VIEW */}
          {currentView === 'disease' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              {/* Back Control */}
              <button
                onClick={() => { setCurrentView('home'); window.location.hash = 'home'; }}
                className="flex items-center gap-3 text-slate-400 hover:text-[#38b6ff] mb-8 font-black uppercase tracking-widest text-[10px] transition-colors"
              >
                <ArrowRight className={`w-5 h-5 ${isRTL ? '' : 'rotate-180'}`} />
                {t.backToDashboard}
              </button>

              {/* Exclusive Disease Header */}
              <div className="bg-white dark:bg-slate-900 rounded-[3rem] p-10 md:p-16 mb-12 border border-slate-100 dark:border-slate-800 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none">
                  <Stethoscope className="w-64 h-64 text-[#38b6ff]" />
                </div>
                <div className="relative z-10 max-w-2xl">
                  <div className="inline-flex items-center gap-3 bg-[#38b6ff]/10 text-[#38b6ff] px-4 py-2 rounded-full mb-6 border border-[#38b6ff]/20">
                    <div className="w-2 h-2 rounded-full bg-[#38b6ff] animate-pulse" />
                    <span className="text-[10px] font-black uppercase tracking-widest">{t.specializedCareHub}</span>
                  </div>
                  <h1 className="text-4xl md:text-6xl font-black text-slate-900 dark:text-white tracking-tighter leading-none mb-6" dangerouslySetInnerHTML={{ __html: t.bestDoctorsFor.replace('{disease}', activeDisease?.name || 'Your Condition') }} />
                  <p className="text-slate-500 text-lg font-medium leading-relaxed">
                    {t.diseaseDescription.replace('{disease}', activeDisease?.name?.toLowerCase() || 'this condition')}
                  </p>
                </div>
              </div>

              {/* Results Section */}
              <div className="space-y-8">
                <div className="flex items-center justify-between px-4">
                  <h3 className="text-xl font-black text-slate-800 dark:text-white uppercase tracking-tight">{t.verifiedSpecialists}</h3>
                  <div className="h-0.5 flex-1 bg-slate-100 dark:bg-slate-800 mx-8" />
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t.currentDatabase}</span>
                </div>

                <DoctorDiscovery
                  doctors={doctors}
                  loading={loading}
                  onBookAppointment={handleBookAppointment}
                  onShowAIModal={() => setShowAIModal(true)}
                  onViewProfile={handleViewProfile}
                  searchTerm={searchTerm}
                  setSearchTerm={setSearchTerm}
                  selectedSpecialty={selectedSpecialty}
                  setSelectedSpecialty={setSelectedSpecialty}
                  showNearbyOnly={showNearbyOnly}
                  setShowNearbyOnly={setShowNearbyOnly}
                  userCoords={userCoords}
                  setUserCoords={setUserCoords}
                  hideHero={true} // Hide hero as it's a dedicated page
                  showInstantDoctorCard={false}
                  showCareJourneyCard={false}
                />
              </div>
            </div>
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



        {/* FLOATING ACTION GROUP (AI + SCROLL TO TOP) */}
        <div className={`fixed bottom-[max(1.5rem,env(safe-area-inset-bottom))] right-4 sm:right-6 md:right-8 z-[100] transition-all duration-700 space-y-3 md:space-y-4 ${showScrollTop ? 'translate-x-0 opacity-100' : 'translate-x-32 opacity-0'}`}>
          {/* SCROLL TO TOP BUTTON */}
          <button
            onClick={scrollToTop}
            className="group flex items-center justify-center p-3.5 md:p-4 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl hover:scale-110 active:scale-95 transition-all duration-300"
            title="Scroll to Top"
          >
            <ArrowUp className="w-5 h-5 md:w-6 md:h-6 text-slate-400 group-hover:text-[#38b6ff] group-hover:-translate-y-1 transition-all" />
          </button>

          {/* AI ASSISTANT BUTTON */}
          <button
            onClick={() => setShowAIModal(true)}
            className="flex items-center justify-center p-3.5 md:p-5 bg-[#38b6ff] rounded-2xl md:rounded-3xl shadow-[0_20px_50px_rgba(56,182,255,0.4)] hover:scale-110 active:scale-95 transition-all duration-300 border-2 border-white/20 group relative"
            title="Open AI Assistant"
          >
            <div className="relative">
              <Bot className="w-5 h-5 md:w-7 md:h-7 text-white animate-pulse" />
              <div className="absolute inset-0 bg-white/20 rounded-full animate-ping opacity-50" />
            </div>

            {/* Desktop Label */}
            <span className="absolute right-full mr-4 px-3 py-1.5 bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap hidden md:block border border-white/10">
              AI Health Analysis
            </span>
          </button>
        </div>

        {/* GLOBAL MODALS */}
        <FeedbackModal
          isOpen={showFeedbackModal}
          onClose={handleFeedbackDismiss}
          onSubmit={handleFeedbackSubmit}
          doctorName={feedbackAppointment?.doctorName || 'Doctor'}
        />

        <AIRecordModal
          isOpen={showAIModal}
          onClose={() => setShowAIModal(false)}
          t={t}
          isRTL={isRTL}
          userCity={userCity}
          locationStatus={locationStatus}
          confirmLocation={confirmLocation}
          onBookDoctor={(doc) => {
            setShowAIModal(false);
            handleBookAppointment(doc);
          }}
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
          initialTab={profileInitialTab}
          loading={profileLoading}
          onBook={() => {
            if (profileDoctor) {
              setShowProfileModal(false);
              handleBookAppointment(profileDoctor.id || profileDoctor._id);
            }
          }}
        />

        {/* HEALTH VAULT: Lab Report Analyzer
        <LabAnalyzerModal
          isOpen={showLabModal}
          onClose={() => setShowLabModal(false)}
        />
        */}

        <AppointmentReceipt
          isOpen={!!autoReceiptAppointment}
          onClose={() => { setAutoReceiptAppointment(null); fetchAppointments(); }}
          appointment={autoReceiptAppointment}
        />
      </div >
      <Footer role="patient" />
    </div >
  );
};

export default PatientDashboard;