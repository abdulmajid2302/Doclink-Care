import React, { useState, useEffect } from "react";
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
  FileText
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
import { downloadPrescription } from "../../utils/prescriptionPDF";
import toast from 'react-hot-toast';
import logo from "../../assets/logo.jpg";

const PatientDashboard = () => {
  const navigate = useNavigate();

  // Check if patient is logged in
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [patientData, setPatientData] = useState(null);

  // Check patient login status on mount
  useEffect(() => {
    const fetchPatientProfile = async () => {
      const storedPatientData = localStorage.getItem('patientData');
      if (storedPatientData) {
        try {
          const parsed = JSON.parse(storedPatientData);
          if (parsed.isAuthenticated) {
            setIsLoggedIn(true);
            setPatientData(parsed);

            // Fetch real data from backend
            const response = await api('/api/patient/profile');
            if (response.success && response.data) {
              const p = response.data;
              setPatient({
                name: p.name || parsed.name || "Guest",
                phone: p.phone || "",
                location: p.city || "",
                gender: p.gender || "male",
                bloodGroup: p.bloodGroup || "O+",
                age: p.dateOfBirth ? new Date().getFullYear() - new Date(p.dateOfBirth).getFullYear() : "",
                profilePic: p.profileImage
                  ? (p.profileImage.startsWith('http') ? p.profileImage : `http://localhost:5000${p.profileImage}`)
                  : "https://api.dicebear.com/7.x/avataaars/svg?seed=" + (p.name || "Patient"),
                upcomingAppointments: 0,
                lastVisit: null
              });

              // Sync localStorage with fresh data
              const refreshedData = {
                ...parsed,
                name: p.name,
                profilePic: p.profileImage
                  ? (p.profileImage.startsWith('http') ? p.profileImage : `http://localhost:5000${p.profileImage}`)
                  : parsed.profilePic
              };
              localStorage.setItem('patientData', JSON.stringify(refreshedData));
              setPatientData(refreshedData);
            }
          }
        } catch (error) {
          console.error('Error fetching patient profile:', error);
        }
      }
    };

    fetchPatientProfile();
  }, []);

  // Patient data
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

  // Doctors data - will be loaded from backend
  const [doctors, setDoctors] = useState([
    {
      id: 1,
      name: "Dr. Michael Chen",
      specialty: "Cardiologist",
      rating: 4.8,
      experience: "12 years",
      location: "Downtown Medical Center",
      distance: "0.5 miles",
      availableToday: true,
      nextSlot: "Today, 4:00 PM",
      fees: "$150",
      languages: ["English", "Spanish"],
      isNearby: true
    },
    {
      id: 2,
      name: "Dr. Priya Sharma",
      specialty: "Dermatologist",
      rating: 4.9,
      experience: "8 years",
      location: "Northside Clinic",
      distance: "1.2 miles",
      availableToday: true,
      nextSlot: "Today, 6:30 PM",
      fees: "$120",
      languages: ["English", "Hindi"],
      isNearby: true
    },
    {
      id: 3,
      name: "Dr. Robert Williams",
      specialty: "Orthopedic Surgeon",
      rating: 4.7,
      experience: "15 years",
      location: "City General Hospital",
      distance: "2.5 miles",
      availableToday: false,
      nextSlot: "Tomorrow, 10:00 AM",
      fees: "$180",
      languages: ["English"],
      isNearby: true
    },
    {
      id: 4,
      name: "Dr. Lisa Park",
      specialty: "Pediatrician",
      rating: 4.6,
      experience: "10 years",
      location: "Children's Health Center",
      distance: "3.0 miles",
      availableToday: true,
      nextSlot: "Today, 3:00 PM",
      fees: "$130",
      languages: ["English", "Korean"],
      isNearby: false
    },
    {
      id: 5,
      name: "Dr. James Wilson",
      specialty: "General Physician",
      rating: 4.5,
      experience: "7 years",
      location: "Westside Clinic",
      distance: "4.2 miles",
      availableToday: true,
      nextSlot: "Today, 5:30 PM",
      fees: "$100",
      languages: ["English", "French"],
      isNearby: false
    },
  ]);

  // Booking Modal State
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileDoctor, setProfileDoctor] = useState(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  // State variables
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSpecialty, setSelectedSpecialty] = useState("all");
  const [showNearbyOnly, setShowNearbyOnly] = useState(false); // Default to false to avoid forcing location immediately
  const [currentView, setCurrentView] = useState("doctors"); // doctors, appointments, profile
  const [userLocation, setUserLocation] = useState("");
  const [userCoords, setUserCoords] = useState(null); // { lat, lng }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Haversine formula to calculate distance in km
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Radius of the earth in km
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in km
  };

  const requestLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      setShowNearbyOnly(false);
      return;
    }

    const toastId = toast.loading("Accessing your location...");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setUserCoords({ lat: latitude, lng: longitude });
        setShowNearbyOnly(true);
        toast.success("Location accessed! Showing doctors within 800m.", { id: toastId });
      },
      (error) => {
        console.error("Error getting location:", error);
        let msg = "Failed to get your location.";
        if (error.code === 1) msg = "Location access denied. Please enable it in browser settings.";
        toast.error(msg, { id: toastId });
        setShowNearbyOnly(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  // Appointments state
  const [myAppointments, setMyAppointments] = useState([]);
  const [myAppointmentsLoading, setMyAppointmentsLoading] = useState(false);

  // Fetch appointments when view changes to 'appointments'
  // Fetch appointments always when logged in
  useEffect(() => {
    if (isLoggedIn) {
      const fetchAppointments = async () => {
        try {
          setMyAppointmentsLoading(true);
          const data = await api('/api/patient/appointments');
          if (data.success) {
            setMyAppointments(data.data);
          }
        } catch (error) {
          console.error('Error fetching appointments:', error);
        } finally {
          setMyAppointmentsLoading(false);
        }
      };

      fetchAppointments();
    }
  }, [isLoggedIn]);

  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackAppointment, setFeedbackAppointment] = useState(null);

  // Check for feedback opportunities
  useEffect(() => {
    const checkFeedback = async () => {
      if (!isLoggedIn) return;

      try {
        const result = await api('/api/patient/appointments');
        const appointments = result.data;

        const now = new Date();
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
    const interval = setInterval(checkFeedback, 60000); // Check every minute
    return () => clearInterval(interval);
  }, [isLoggedIn]);

  const handleFeedbackDismiss = () => {
    if (!feedbackAppointment) {
      setShowFeedbackModal(false);
      return;
    }

    // Check if user wants to permanently ignore feedabck for this appointment
    if (window.confirm("Do you want to skip giving feedback for this appointment? \n\nClick OK to Skip (We won't ask again for this visit).\nClick Cancel to just close for now.")) {
      const ignoredAppointments = JSON.parse(localStorage.getItem('ignoredAppointments') || '[]');
      ignoredAppointments.push(feedbackAppointment._id);
      localStorage.setItem('ignoredAppointments', JSON.stringify(ignoredAppointments));
      setShowFeedbackModal(false);
      setFeedbackAppointment(null);
    } else {
      // Just close modal, might pop up again later/refresh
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

      // Mark as reviewed locally
      const reviewedAppointments = JSON.parse(localStorage.getItem('reviewedAppointments') || '[]');
      reviewedAppointments.push(feedbackAppointment._id);
      localStorage.setItem('reviewedAppointments', JSON.stringify(reviewedAppointments));

      setShowFeedbackModal(false);
      setFeedbackAppointment(null);
      alert('Thank you for your feedback!');
    } catch (error) {
      console.error('Feedback submission error:', error);
      alert(error.message || 'Failed to submit feedback');
    }
  };

  // Fetch approved doctors from backend
  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        setLoading(true);
        const result = await api('/api/doctor/approved');

        if (result.success && result.data) {
          // Map backend doctor data to frontend format
          const mappedDoctors = result.data.map((doctor, index) => {
            // Get timings for availability (with robust normalization)
            const normalizeTimings = (t) => {
              if (!t) return {};
              if (Array.isArray(t)) {
                // Pick the LAST valid timing entry
                const latestValid = [...t].reverse().find(item =>
                  item && (typeof item === 'object' || (typeof item === 'string' && item.length > 10))
                );
                t = latestValid || {};
              }
              if (typeof t === 'string' && t.trim().startsWith('{')) {
                try { return JSON.parse(t); } catch (e) { return {}; }
              }
              return (t && typeof t === 'object') ? t : {};
            }

            let timings = normalizeTimings(doctor.timings);

            // Fallback to clinic timings if empty
            const hasAvailableDay = (obj) => obj && Object.values(obj).some(d => d && (d.isAvailable === true || d.isAvailable === 'true'));
            if (!timings || Object.keys(timings).length === 0 || !hasAvailableDay(timings)) {
              if (doctor.clinics && doctor.clinics.length > 0 && doctor.clinics[0].timings) {
                timings = normalizeTimings(doctor.clinics[0].timings);
              }
            }

            // Get current day name in lowercase (monday, tuesday, etc.)
            const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
            const todayIndex = new Date().getDay();
            const today = dayNames[todayIndex];
            const todayTiming = timings[today] || timings[today.charAt(0).toUpperCase() + today.slice(1)] || {};
            const isAvailableToday = todayTiming && (todayTiming.isAvailable === true || todayTiming.isAvailable === 'true');

            // Format experience
            const experienceText = doctor.experience
              ? `${doctor.experience} ${doctor.experience === 1 ? 'year' : 'years'}`
              : 'N/A';

            // Format consultation fee
            const feeText = doctor.consultationFee
              ? `PKR ${doctor.consultationFee}`
              : 'Contact for pricing';

            // Determine next available slot
            let nextSlot = "Contact for availability";
            if (isAvailableToday && todayTiming.start) {
              nextSlot = `Today, ${todayTiming.start}`;
            } else {
              // Find next available day
              const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
              const todayIndex = days.indexOf(today);
              for (let i = 1; i <= 7; i++) {
                const checkDay = days[(todayIndex + i) % 7];
                const dayTiming = timings[checkDay];
                if (dayTiming && dayTiming.isAvailable && dayTiming.start) {
                  const dayName = checkDay.charAt(0).toUpperCase() + checkDay.slice(1);
                  nextSlot = `${dayName}, ${dayTiming.start}`;
                  break;
                }
              }
            }

            return {
              id: doctor._id,
              name: doctor.name,
              specialty: doctor.specialization || 'General Physician',
              rating: doctor.rating || 0,
              experience: experienceText,
              location: doctor.clinicName || doctor.address || doctor.city || 'Location not specified',
              distance: "N/A",
              availableToday: isAvailableToday,
              nextSlot: nextSlot,
              fees: feeText,
              languages: ["English", "Urdu"],
              isNearby: false,
              _id: doctor._id,
              email: doctor.email,
              phone: doctor.phone,
              city: doctor.city,
              address: doctor.address,
              coordinates: doctor.coordinates,
              bio: doctor.bio,
              timings: doctor.timings,
              consultationFee: doctor.consultationFee || 0,
              profileImage: doctor.profileImage,
              visitDuration: doctor.visitDuration,
              rawClinics: doctor.clinics
            };
          });

          setDoctors(mappedDoctors);
        }
      } catch (err) {
        console.error('Error fetching doctors:', err);
        setError(err.message);
        setDoctors([]); // Set empty array on error
      } finally {
        setLoading(false);
      }
    };

    fetchDoctors();
  }, []);

  // Recalculate distances whenever userCoords changes
  useEffect(() => {
    if (!userCoords || doctors.length === 0) return;

    setDoctors(prevDoctors => prevDoctors.map(doctor => {
      let minDistance = Infinity;
      let hasValidCoords = false;

      // Check main coordinates
      if (doctor.coordinates && doctor.coordinates.coordinates) {
        const [lng, lat] = doctor.coordinates.coordinates;
        if (lng !== 0 || lat !== 0) {
          const d = calculateDistance(userCoords.lat, userCoords.lng, lat, lng);
          if (d < minDistance) minDistance = d;
          hasValidCoords = true;
        }
      }

      // Check clinics coordinates
      const clinics = doctor.rawClinics || [];
      clinics.forEach(clinic => {
        if (clinic.coordinates && clinic.coordinates.coordinates) {
          const [lng, lat] = clinic.coordinates.coordinates;
          if (lng !== 0 || lat !== 0) {
            const d = calculateDistance(userCoords.lat, userCoords.lng, lat, lng);
            if (d < minDistance) minDistance = d;
            hasValidCoords = true;
          }
        }
      });

      if (!hasValidCoords) return doctor;

      return {
        ...doctor,
        distance: minDistance < 1 ? `${Math.round(minDistance * 1000)} m` : `${minDistance.toFixed(1)} km`,
        isNearby: minDistance <= 0.8 // 800 meters
      };
    }));
  }, [userCoords]);

  // Get unique specialties from doctors for filter
  const specialties = [
    "All Specialties",
    ...new Set(doctors.map(d => d.specialty).filter(Boolean))
  ];

  // Filter doctors based on search, specialty, and nearby filter
  const filteredDoctors = doctors.filter(doctor => {
    const matchesSearch = doctor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doctor.specialty.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doctor.location.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesSpecialty = selectedSpecialty === "all" ||
      doctor.specialty.toLowerCase().includes(selectedSpecialty.toLowerCase());

    const matchesNearby = !showNearbyOnly || doctor.isNearby;

    return matchesSearch && matchesSpecialty && matchesNearby;
  });


  // Handle appointment booking - OPEN MODAL
  const handleBookAppointment = async (doctorId) => {
    // Check if patient is logged in
    if (!isLoggedIn) {
      const shouldSignup = window.confirm(
        'You need to sign up or sign in to book an appointment.\n\n' +
        'This helps us prevent multiple bookings and ensures better service.\n\n' +
        'Click OK to go to Sign Up page, or Cancel to Sign In.'
      );

      if (shouldSignup) {
        navigate('/patient/signup', { state: { returnTo: '/patient', doctorId } });
      } else {
        navigate('/patient/login', { state: { returnTo: '/patient', doctorId } });
      }
      return;
    }

    const doctor = doctors.find(d => d.id === doctorId);
    if (!doctor) {
      alert('Doctor not found');
      return;
    }

    // Check availability
    try {
      const checkData = await api('/api/patient/appointments/check');
      if (checkData.data && checkData.data.pendingCount >= 2) {
        alert('You already have 2 or more pending appointments. Please wait for confirmation.');
        return;
      }

      // If checks pass, show modal
      setSelectedDoctor(doctor);
      setShowBookingModal(true);

    } catch (error) {
      console.error('Check failed:', error);
      // Fallback: still show modal but maybe log warning
      setSelectedDoctor(doctor);
      setShowBookingModal(true);
    }
  };

  // Confirm booking from modal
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

      alert('Appointment request sent successfully!');

      // Refresh appointments count
      if (patient) {
        setPatient(prev => ({
          ...prev,
          upcomingAppointments: (prev.upcomingAppointments || 0) + 1
        }));
      }

      setShowBookingModal(false);
      setSelectedDoctor(null);
    } catch (error) {
      toast.error(`Error booking appointment: ${error.message}`);
    }
  };

  // Open detailed profile modal
  const handleViewProfile = (doctor) => {
    setProfileDoctor(doctor);
    setShowProfileModal(true);
  };

  // Handle Remove Image
  const handleRemoveImage = async () => {
    if (!window.confirm('Are you sure you want to remove your profile photo?')) return;

    try {
      const response = await api('/api/patient/profile/delete-image', {
        method: 'DELETE'
      });

      if (response.success) {
        toast.success('Profile picture removed!');

        setPatient(prev => ({
          ...prev,
          profilePic: null
        }));

        // Update local storage
        const updatedData = { ...patientData, profilePic: null };
        localStorage.setItem('patientData', JSON.stringify(updatedData));
      }
    } catch (error) {
      toast.error(error.message || 'Failed to remove image');
    }
  };

  // Handle Profile Update
  const handleUpdateProfile = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      const response = await api('/api/patient/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name: patient.name,
          phone: patient.phone,
          city: patient.location,
          age: patient.age,
          gender: patient.gender,
          bloodGroup: patient.bloodGroup
        })
      });

      if (response.success) {
        toast.success('Profile updated successfully!');

        const p = response.data;
        // Update the detailed patient object (for cards/form)
        setPatient(prev => ({
          ...prev,
          name: p.name,
          phone: p.phone || "",
          location: p.city || "",
          gender: p.gender || "male",
          bloodGroup: p.bloodGroup || "O+",
          age: p.dateOfBirth ? new Date().getFullYear() - new Date(p.dateOfBirth).getFullYear() : prev.age,
          profilePic: p.profileImage
            ? (p.profileImage.startsWith('http') ? p.profileImage : `http://localhost:5000${p.profileImage}`)
            : prev.profilePic // Keep existing if not changed, or fallback
        }));

        // Update local storage to keep navbar in sync
        const updatedData = {
          ...patientData,
          name: p.name,
          phone: p.phone,
          profilePic: p.profileImage
            ? (p.profileImage.startsWith('http') ? p.profileImage : `http://localhost:5000${p.profileImage}`)
            : patientData.profilePic
        };
        localStorage.setItem('patientData', JSON.stringify(updatedData));
        setPatientData(updatedData);
      }
    } catch (error) {
      toast.error(error.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }

  };

  // Image Upload Ref
  const fileInputRef = React.useRef(null);

  // Handle Image Upload
  // Handle Image Selection (for Preview)
  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Only image files are allowed');
      return;
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be less than 5MB');
      return;
    }

    // Create preview URL
    const reader = new FileReader();
    reader.onload = (event) => {
      setSelectedFile(file);
      setPreviewUrl(event.target.result);
      setShowPreviewModal(true);
    };
    reader.onerror = () => toast.error('Failed to read file');
    reader.readAsDataURL(file);

    // Reset input so same file can be selected again if needed
    e.target.value = '';
  };

  const handleCancelPreview = () => {
    setShowPreviewModal(false);
    setSelectedFile(null);
    setPreviewUrl(null);
  };

  const handleConfirmUpload = async () => {
    if (!selectedFile) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('profileImage', selectedFile);

    const toastId = toast.loading('Uploading profile picture...');

    try {
      const response = await api('/api/patient/profile/upload-image', {
        method: 'POST',
        body: formData
      });

      if (response.success) {
        toast.success('Profile picture updated!', { id: toastId });

        // Update local state
        const imageUrl = response.data.profileImage.startsWith('http')
          ? response.data.profileImage
          : `http://localhost:5000${response.data.profileImage}`;

        setPatient(prev => ({
          ...prev,
          profilePic: imageUrl
        }));

        // Update local storage
        const updatedData = { ...patientData, profilePic: imageUrl };
        localStorage.setItem('patientData', JSON.stringify(updatedData));
        setPatientData(updatedData);

        // Close modal
        setShowPreviewModal(false);
        setSelectedFile(null);
        setPreviewUrl(null);
      }
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error.message || 'Failed to upload image', { id: toastId });
    } finally {
      setUploading(false);
    }
  };

  // Calculate Profile Completion
  const calculateProfileCompletion = () => {
    let completed = 0;
    const totalFields = 7; // Name, Phone, City, Age, Gender, BloodGroup, ProfilePic

    if (patient.name && patient.name !== 'Guest') completed++;
    if (patient.phone) completed++;
    if (patient.location) completed++;
    if (patient.age) completed++;
    if (patient.gender) completed++;
    if (patient.bloodGroup) completed++;
    // Check if profile pic is NOT the default dicebear one
    if (patient.profilePic && !patient.profilePic.includes('dicebear')) completed++;

    return Math.round((completed / totalFields) * 100);
  };

  const profileCompletion = calculateProfileCompletion();

  // Handle logout
  const handleLogout = () => {
    toast((t) => (
      <div className="flex flex-col gap-3 p-1">
        <p className="font-semibold text-gray-800">
          Do you really want to logout, <span className="text-blue-600">{patient?.name || 'User'}</span>?
        </p>
        <div className="flex gap-2 justify-end">
          <button
            onClick={() => toast.dismiss(t.id)}
            className="px-3 py-1.5 text-xs font-bold text-gray-500 hover:bg-gray-100 rounded-lg transition-colors capitalize"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              toast.dismiss(t.id);
              performLogout();
            }}
            className="px-3 py-1.5 text-xs font-bold bg-red-500 text-white hover:bg-red-600 rounded-lg transition-colors shadow-sm shadow-red-200 capitalize"
          >
            Logout
          </button>
        </div>
      </div>
    ), {
      duration: 5000,
      position: 'top-center',
      style: {
        borderRadius: '1.2rem',
        background: '#fff',
        color: '#333',
        boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
        border: '1px solid #f1f5f9',
        padding: '12px'
      }
    });
  };

  const performLogout = () => {
    localStorage.removeItem('patientData');
    setIsLoggedIn(false);
    setPatientData(null);
    setPatient({
      name: "Guest",
      age: null,
      location: "",
      profilePic: "https://api.dicebear.com/7.x/avataaars/svg?seed=Patient",
      upcomingAppointments: 0,
      lastVisit: null
    });

    // Call backend logout
    api('/api/patient/logout', {
      method: 'POST',
    }).catch(err => console.error('Logout error:', err));

    toast.success('Logged out successfully');
    navigate('/role-selection');
  };


  // Toggle nearby filter
  const toggleNearbyFilter = () => {
    if (!showNearbyOnly) {
      if (!userCoords) {
        requestLocation();
      } else {
        setShowNearbyOnly(true);
      }
    } else {
      setShowNearbyOnly(false);
    }
  };

  // Get nearby doctors count
  const nearbyDoctorsCount = doctors.filter(d => d.isNearby).length;

  // Calculate average rating
  const averageRating = doctors.reduce((acc, doctor) => acc + doctor.rating, 0) / doctors.length;

  // Calculate average consultation fee
  const avgFee = doctors.reduce((acc, doctor) => {
    const fee = parseInt(doctor.fees.replace('$', ''));
    return acc + fee;
  }, 0) / doctors.length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-gray-100">
      {/* Navbar */}
      <PatientNavbar
        isLoggedIn={isLoggedIn}
        patientName={patientData?.name}
        profileImage={patient.profilePic}
        onLogout={handleLogout}
        onViewChange={(view) => setCurrentView(view)}
      />

      {/* Booking Modal */}
      <BookingModal
        isOpen={showBookingModal}
        onClose={() => setShowBookingModal(false)}
        onConfirm={handleConfirmBooking}
        doctor={selectedDoctor}
      />

      {/* Doctor Detailed Profile Modal */}
      {/* Doctor Detailed Profile Modal */}
      <DoctorPublicProfile
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        doctor={profileDoctor}
        onBook={() => {
          setShowProfileModal(false);
          if (profileDoctor) handleBookAppointment(profileDoctor.id);
        }}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* 1. PROFESSIONAL ANALYTIC HEADER */}
        <div className="mb-14 animate-in fade-in slide-in-from-top-6 duration-1000">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-10">
            <div className="space-y-4">
              <div className="flex items-center gap-3 px-1">
                <div className="px-3 py-1 bg-[#38b6ff]/10 text-[#38b6ff] text-[10px] font-black uppercase tracking-[0.2em] rounded-full border border-[#38b6ff]/20">
                  Personal Health OS
                </div>
                <div className="flex items-center gap-2 text-[10px] font-black text-gray-400 uppercase tracking-widest bg-gray-50 px-3 py-1 rounded-full border border-gray-100">
                  <div className="w-2 h-2 rounded-full bg-[#7ed957] animate-pulse"></div>
                  Secure Session • {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
              <h1 className="text-5xl md:text-7xl font-black text-gray-900 tracking-tighter leading-none">
                Hello, <span className="text-[#38b6ff]">{patientData?.name.split(' ')[0] || 'Patient'}!</span>
              </h1>
            </div>

            {/* Patient Vital Ticker */}
            <div className="flex flex-wrap items-center gap-2 bg-white/40 backdrop-blur-md p-2 rounded-[3rem] border border-gray-100/50 shadow-2xl shadow-slate-200/40">
              <div className="flex items-center gap-8 bg-white px-8 py-5 rounded-[2.5rem] shadow-sm border border-gray-50 group hover:shadow-xl transition-all duration-500">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-[#7ed957] group-hover:scale-110 transition-transform">
                  <Shield className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1 leading-none">Account Status</p>
                  <p className="text-2xl font-black text-gray-900 tracking-tighter leading-none">Verified</p>
                </div>
              </div>
              <div className="flex items-center gap-8 bg-white px-8 py-5 rounded-[2.5rem] shadow-sm border border-gray-50 group hover:shadow-xl transition-all duration-500">
                <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-500 group-hover:scale-110 transition-transform">
                  <Heart className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1 leading-none">Health Sync</p>
                  <p className="text-2xl font-black text-gray-900 tracking-tighter leading-none">Active</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 2. PREMIUM HERO SLIDER */}
        <div className="mb-14 scale-[1.01]">
          <PatientBannerSlider />
        </div>

        {/* 3. PROFESSIONAL VERTICAL CONTROL SYSTEM */}
        {currentView === "doctors" && (
          <div className="space-y-16 animate-in fade-in slide-in-from-bottom-6 duration-1000">

            {/* Row A: CARE QUICK-ACTIONS (High-Level Widgets) */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-8">
              {/* Digital Member Card */}
              <div className="bg-slate-900 rounded-[3rem] p-8 relative overflow-hidden shadow-2xl shadow-slate-900/20 group cursor-pointer hover:scale-[1.02] transition-all">
                <div className="absolute top-[-20%] right-[-20%] w-48 h-48 bg-blue-600/20 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-1000"></div>
                <div className="relative z-10">
                  <div className="flex justify-between items-start mb-12">
                    <div className="w-12 h-12 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/20">
                      <Shield className="w-6 h-6 text-white" />
                    </div>
                    <span className="text-white/40 font-black text-[10px] uppercase tracking-[0.3em]">Verified Member</span>
                  </div>
                  <div className="space-y-1 mb-8">
                    <p className="text-white/40 text-[9px] font-black uppercase tracking-widest">Account Holder</p>
                    <p className="text-xl font-black text-white tracking-wide truncate">{patientData?.name || 'User'}</p>
                  </div>
                  <div className="flex justify-between items-end">
                    <p className="text-white font-mono text-xs tracking-[0.3em] opacity-80">•••• {patientData?._id.slice(-4).toUpperCase() || '4521'}</p>
                    <img src={logo} alt="" className="h-6 opacity-20 grayscale brightness-200" />
                  </div>
                </div>
              </div>

              {/* Medical Vault Access */}
              <div className="bg-white p-8 rounded-[3rem] border-2 border-gray-50 shadow-xl shadow-slate-200/40 group cursor-pointer hover:border-[#38b6ff]/20 transition-all overflow-hidden relative">
                <div className="absolute right-0 bottom-0 w-32 h-32 bg-blue-50/50 rounded-full -mr-10 -mb-10 blur-2xl group-hover:scale-150 transition-transform duration-1000"></div>
                <div className="relative z-10">
                  <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center text-[#38b6ff] mb-8 group-hover:scale-110 transition-transform">
                    <FileText className="w-7 h-7" />
                  </div>
                  <h3 className="text-2xl font-black text-gray-900 mb-2 italic">Medical Vault</h3>
                  <p className="text-xs font-bold text-gray-400">Access and manage all verified clinical reports and prescriptions.</p>
                </div>
              </div>

              {/* Care Shield */}
              <div className="bg-white p-8 rounded-[3rem] border-2 border-gray-50 shadow-xl shadow-slate-200/40 group cursor-pointer hover:border-[#7ed957]/20 transition-all overflow-hidden relative">
                <div className="absolute right-0 bottom-0 w-32 h-32 bg-[#7ed957]/5 rounded-full -mr-10 -mb-10 blur-2xl group-hover:scale-150 transition-transform duration-1000"></div>
                <div className="relative z-10">
                  <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center text-[#7ed957] mb-8 group-hover:scale-110 transition-transform">
                    <CheckCircle className="w-7 h-7" />
                  </div>
                  <h3 className="text-2xl font-black text-gray-900 mb-2 italic">Care Shield</h3>
                  <p className="text-xs font-bold text-gray-400">Manage insurance coverage and unlock premium care benefits.</p>
                </div>
              </div>

              {/* Network Pulse */}
              <div className="bg-white rounded-[3rem] p-8 border-2 border-gray-50 shadow-xl shadow-slate-200/40 relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50/50 rounded-full blur-3xl -mr-16 -mt-16"></div>
                <h3 className="font-black text-gray-900 mb-8 flex items-center uppercase tracking-[0.2em] text-[10px] relative z-10 italic">
                  Network Status
                </h3>
                <div className="space-y-6 relative z-10">
                  <div className="flex justify-between items-center group-hover:translate-x-1 transition-transform">
                    <div className="p-3 bg-blue-50 rounded-xl">
                      <Users className="h-5 w-5 text-[#38b6ff]" />
                    </div>
                    <div className="text-right">
                      <p className="text-[9px] text-gray-400 uppercase font-black tracking-widest">Global Experts</p>
                      <p className="text-xl font-black text-gray-900">{doctors.length}</p>
                    </div>
                  </div>
                  <div className="flex justify-between items-center group-hover:translate-x-1 transition-transform">
                    <div className="p-3 bg-emerald-50 rounded-xl">
                      <Navigation className="h-5 w-5 text-[#7ed957]" />
                    </div>
                    <div className="text-right">
                      <p className="text-[9px] text-gray-400 uppercase font-black tracking-widest">Active Nearby</p>
                      <p className="text-xl font-black text-[#7ed957]">{doctors.filter(d => d.availableToday).length}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Row B: INTELLIGENCE HUB (Wide Analytics Core) */}
            <div className="space-y-10">
              <div className="flex items-center gap-6 px-4">
                <h2 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.4em] italic whitespace-nowrap">Personal Health Intelligence</h2>
                <div className="flex-1 h-[1px] bg-gray-100"></div>
              </div>

              <div className="bg-white rounded-[5rem] p-6 md:p-14 shadow-2xl shadow-blue-500/10 border-[8px] border-white relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-full h-full bg-gradient-to-br from-blue-50/30 to-transparent pointer-events-none"></div>
                <div className="relative z-10 transition-transform duration-700 space-y-12">
                  <div className="text-center space-y-4">
                    <div className="inline-flex items-center gap-3 px-5 py-2.5 bg-blue-50 rounded-full border border-blue-100">
                      <Activity className="w-4 h-4 text-blue-500 animate-pulse" />
                      <span className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em] leading-none">Real-time Biosync Core</span>
                    </div>
                    <h2 className="text-4xl md:text-5xl font-black text-gray-900 tracking-tighter uppercase italic">Health Intelligence Hub</h2>
                    <div className="w-24 h-2 bg-gradient-to-r from-[#38b6ff] via-indigo-500 to-[#7ed957] mx-auto rounded-full"></div>
                  </div>
                  <div className="min-h-[600px]">
                    <PatientAnalytics />
                  </div>
                </div>
              </div>
            </div>

            {/* Row C: SPECIALIST DISCOVERY (Wide Finder & Grid) */}
            <div className="space-y-12 pb-24">
              <div className="flex items-center gap-6 px-4">
                <h2 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.4em] italic whitespace-nowrap">Care Network Discovery</h2>
                <div className="flex-1 h-[1px] bg-gray-100"></div>
              </div>

              <div className="bg-white rounded-[4rem] shadow-2xl shadow-slate-200/30 p-8 md:p-12 border border-gray-100">
                <div className="flex flex-col lg:flex-row items-center gap-8 mb-12">
                  <div className="flex-1 w-full relative group">
                    <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-gray-300 group-focus-within:text-[#38b6ff] transition-colors" />
                    <input
                      type="text"
                      placeholder="Search specialties, symptoms, or doctor names..."
                      className="w-full pl-16 pr-8 py-6 bg-gray-50/50 border-none rounded-[2rem] focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:bg-white text-lg font-bold transition-all shadow-inner"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                  <div className="w-full lg:w-1/4">
                    <select
                      className="w-full px-8 py-6 bg-gray-50/50 border-none rounded-[2rem] font-black text-[12px] uppercase tracking-widest text-gray-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10 cursor-pointer shadow-inner"
                      value={selectedSpecialty}
                      onChange={(e) => setSelectedSpecialty(e.target.value)}
                    >
                      {specialties.map((s, i) => <option key={i} value={s === "All Specialties" ? "all" : s.toLowerCase()}>{s}</option>)}
                    </select>
                  </div>
                </div>

                {/* Specialist Grid Stream */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-8">
                  {loading ? (
                    <div className="col-span-full py-24 text-center">
                      <Loader2 className="w-12 h-12 text-[#38b6ff] animate-spin mx-auto mb-4" />
                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Syncing with medical provider network...</p>
                    </div>
                  ) : (
                    filteredDoctors.map((doc, idx) => (
                      <div
                        key={doc.id}
                        onClick={() => handleViewProfile(doc)}
                        className="bg-white p-6 rounded-[2.5rem] border border-gray-50 shadow-sm hover:shadow-2xl hover:translate-y-[-8px] transition-all duration-500 group cursor-pointer relative overflow-hidden"
                      >
                        <div className="relative z-10 space-y-6">
                          <div className="flex items-center gap-5">
                            <div className="relative">
                              <div className="w-20 h-20 rounded-2xl overflow-hidden bg-gray-50 border border-gray-100 shadow-sm">
                                <DoctorAvatar doctor={doc} size="md" className="w-full h-full object-cover" />
                              </div>
                              {doc.availableToday && (
                                <div className="absolute -top-1 -right-1 w-5 h-5 bg-[#7ed957] border-4 border-white rounded-full shadow-lg"></div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-[9px] font-black text-[#38b6ff] uppercase tracking-[0.2em] mb-1">{doc.specialty}</p>
                              <h4 className="font-black text-gray-900 text-lg leading-tight group-hover:text-[#38b6ff] transition-colors">{doc.name}</h4>
                              <div className="flex items-center gap-2 mt-2">
                                <div className="flex items-center gap-1 text-[11px] font-black text-yellow-500 bg-yellow-50 px-2 py-0.5 rounded-lg">
                                  <Star className="w-3 h-3 fill-current" />
                                  <span>{doc.rating || '4.9'}</span>
                                </div>
                                <span className="text-[10px] font-black text-gray-300 uppercase leading-none">{doc.fees}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex gap-2">
                            <button
                              onClick={(e) => { e.stopPropagation(); handleBookAppointment(doc.id); }}
                              className="flex-1 py-3.5 bg-[#38b6ff] text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-blue-200 hover:scale-105 active:scale-95 transition-all"
                            >
                              Book Consultation
                            </button>
                          </div>
                        </div>
                        <div className="absolute right-[-20px] bottom-[-20px] opacity-[0.03] group-hover:opacity-[0.07] transition-all duration-1000 group-hover:scale-150 rotate-[-15deg]">
                          <Shield className="w-48 h-48 text-[#38b6ff]" />
                        </div>
                      </div>
                    ))
                  )}

                  {!loading && filteredDoctors.length === 0 && (
                    <div className="col-span-full py-24 text-center space-y-6">
                      <Search className="w-16 h-16 text-gray-100 mx-auto" />
                      <h3 className="text-xl font-black text-gray-900 italic">No matching specialists found in your region.</h3>
                      <button onClick={() => { setSearchTerm(''); setSelectedSpecialty('all'); }} className="px-8 py-3 bg-gray-100 text-gray-500 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-gray-200 transition-all">Clear Filters</button>
                    </div>
                  )}
                </div>
              </div>
            </div>

          </div>
        )}

        {/* Appointments View (Full Page Layer) */}

        {/* Appointments View (Full Page Layer) */}
        {currentView === "appointments" && (
          <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-100">
            <Breadcrumbs
              items={[{ label: 'My Appointments' }]}
              onNavigate={setCurrentView}
            />
            <h2 className="text-2xl font-bold text-gray-800 mb-6">My Appointments</h2>

            {myAppointmentsLoading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-600">Loading your appointments...</p>
              </div>
            ) : myAppointments.length > 0 ? (
              <div className="space-y-4">
                {myAppointments.map(app => (
                  <div key={app._id} className="border rounded-xl p-4 hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-bold text-lg text-gray-800">{app.doctorName}</h3>
                        <p className="text-blue-600 font-medium">{app.specialization}</p>
                        <div className="flex items-center text-sm text-gray-500 mt-2">
                          <Calendar className="h-4 w-4 mr-1" />
                          <span>{app.preferredTime || 'Time TBD'}</span>
                          <span className="mx-2">•</span>
                          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${app.status === 'confirmed' ? 'bg-green-100 text-green-800' :
                            app.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                              app.status === 'completed' ? 'bg-blue-100 text-blue-800' :
                                'bg-yellow-100 text-yellow-800'
                            }`}>
                            {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-gray-800">PKR {app.consultationFee}</p>
                      </div>
                    </div>

                    {/* Show Progress Bar for Confirmed Appointments */}
                    {app.status === 'confirmed' && app.appointmentDate && (
                      <AppointmentProgressBar appointment={app} />
                    )}

                    {/* Digital Prescription Download */}
                    {app.status === 'completed' && app.prescription && (
                      <div className="mt-4 pt-4 border-t border-gray-50 flex justify-between items-center">
                        <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" />
                          Digital Report Available
                        </p>
                        <button
                          onClick={() => {
                            const doctorInfo = {
                              name: app.doctorName,
                              specialization: app.specialization,
                              email: 'Verified DocLink Provider',
                              phone: 'N/A'
                            };
                            downloadPrescription(doctorInfo, { name: patient.name }, app.prescription);
                          }}
                          className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-100 transition-all border border-emerald-100"
                        >
                          <FileText className="w-4 h-4" />
                          Download PR
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Calendar className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-gray-800 mb-2">No scheduled appointments</h3>
                <p className="text-gray-600 mb-6">Book your first consultation with a specialist</p>
                <button
                  onClick={() => setCurrentView("doctors")}
                  className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium py-3 px-8 rounded-lg transition-all duration-300 shadow-md hover:shadow-lg"
                >
                  Browse Specialists
                </button>
              </div>
            )}
          </div>
        )}

        {/* Premium Profile View */}
        {currentView === "profile" && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <Breadcrumbs
              items={[{ label: 'My Profile' }]}
              onNavigate={setCurrentView}
            />

            {/* Header Card */}
            <div className="relative bg-white rounded-3xl shadow-xl shadow-blue-100/50 overflow-hidden border border-white">
              <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-700"></div>
              <div className="relative pt-12 pb-8 px-8">
                <div className="flex flex-col md:flex-row md:items-end gap-6">
                  {/* Profile Image Section */}
                  <div className="flex flex-col items-center gap-4">
                    <div className="relative h-32 w-32 rounded-3xl bg-white p-1 shadow-2xl rotate-3 hover:rotate-0 transition-transform duration-500 overflow-hidden">
                      {(patient.profilePic && !patient.profilePic.includes('dicebear')) ? (
                        <img
                          src={patient.profilePic}
                          alt="Profile"
                          className="h-full w-full rounded-[1.4rem] object-cover bg-slate-100"
                        />
                      ) : (
                        <div className="h-full w-full rounded-[1.4rem] bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center">
                          <span className="text-4xl font-black text-slate-400 uppercase">
                            {patient.name ? patient.name.charAt(0) : 'U'}
                          </span>
                        </div>
                      )}

                      <div className="absolute -bottom-2 -right-2 bg-emerald-500 text-white p-2 rounded-xl shadow-lg border-2 border-white z-10">
                        <CheckCircle className="w-5 h-5" />
                      </div>
                    </div>

                    {/* Action Buttons - Professional Look */}
                    <div className="flex gap-3">
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition-colors font-bold text-xs uppercase tracking-wide"
                        title="Upload Photo"
                      >
                        <Camera className="w-4 h-4" />
                        Upload
                      </button>
                      {(patient.profilePic && !patient.profilePic.includes('dicebear')) && (
                        <button
                          onClick={handleRemoveImage}
                          className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-colors font-bold text-xs uppercase tracking-wide"
                          title="Remove Photo"
                        >
                          <Trash2 className="w-4 h-4" />
                          Remove
                        </button>
                      )}
                    </div>
                    <input
                      type="file"
                      ref={fileInputRef}
                      className="hidden"
                      accept="image/*"
                      onChange={handleImageSelect}
                    />
                  </div>

                  <div className="flex-1 mb-2">
                    <div className="flex flex-wrap items-center gap-3 mb-2">
                      <h2 className="text-3xl font-black text-slate-800 tracking-tight">{patient.name}</h2>
                      <span className="px-3 py-1 bg-blue-50 text-blue-600 text-[10px] font-black uppercase tracking-widest rounded-full border border-blue-100">Verified Patient</span>
                    </div>
                    <p className="text-slate-500 font-medium flex items-center gap-2">
                      <Mail className="w-4 h-4" /> {patientData?.email || 'patient@example.com'}
                      <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                      <Phone className="w-4 h-4" /> {patient.phone || '+92 300 0000000'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-8 max-w-xl">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Profile Completion</span>
                <span className="text-sm font-bold text-slate-700">{profileCompletion}%</span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-1000 ease-out ${profileCompletion === 100 ? 'bg-emerald-500' : 'bg-blue-500'}`}
                  style={{ width: `${profileCompletion}%` }}
                ></div>
              </div>
              <p className="mt-2 text-[10px] text-slate-400 font-medium">
                {profileCompletion === 100
                  ? "Great job! Your profile is fully complete."
                  : "Complete your profile to get better recommendations."}
              </p>
            </div>

            {/* Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Left Column: Stats & Information */}
              <div className="lg:col-span-2 space-y-8">
                {/* Health Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {[
                    { label: 'Blood Group', value: patient.bloodGroup || 'O+', icon: Heart, color: 'text-rose-500', bg: 'bg-rose-50' },
                    { label: 'Gender', value: patient.gender || 'Male', icon: User, color: 'text-blue-500', bg: 'bg-blue-50' },
                    { label: 'Age', value: patient.age || '28', icon: Activity, color: 'text-emerald-500', bg: 'bg-emerald-50' },
                    { label: 'Weight', value: '72kg', icon: Shield, color: 'text-violet-500', bg: 'bg-violet-50' }
                  ].map((stat, i) => (
                    <div key={i} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all">
                      <div className={`${stat.bg} ${stat.color} w-10 h-10 rounded-xl flex items-center justify-center mb-3`}>
                        <stat.icon className="w-5 h-5" />
                      </div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{stat.label}</p>
                      <p className="text-lg font-black text-slate-800">{stat.value}</p>
                    </div>
                  ))}
                </div>

                {/* Account Details Form */}
                <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8">
                  <h3 className="text-xl font-black text-slate-800 mb-8 flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
                      <User className="w-5 h-5" />
                    </div>
                    Personal Profile
                  </h3>

                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">Full Name</label>
                        <input
                          type="text"
                          value={patient.name}
                          onChange={(e) => setPatient({ ...patient, name: e.target.value })}
                          className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500/20 font-bold text-slate-700 transition-all"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">Email Address</label>
                        <input
                          type="email"
                          value={patientData?.email || ""}
                          disabled
                          className="w-full px-5 py-3.5 bg-slate-100 border-none rounded-2xl text-slate-400 font-bold cursor-not-allowed"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="space-y-2">
                        <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">Phone</label>
                        <input
                          type="text"
                          value={patient.phone}
                          onChange={(e) => setPatient({ ...patient, phone: e.target.value })}
                          placeholder="+92 300 1234567"
                          className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500/20 font-bold text-slate-700 transition-all"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">City</label>
                        <input
                          type="text"
                          value={patient.location}
                          onChange={(e) => setPatient({ ...patient, location: e.target.value })}
                          className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500/20 font-bold text-slate-700 transition-all"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">Age</label>
                        <input
                          type="number"
                          value={patient.age || ""}
                          onChange={(e) => setPatient({ ...patient, age: e.target.value })}
                          className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500/20 font-bold text-slate-700 transition-all"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">Gender</label>
                        <select
                          value={patient.gender}
                          onChange={(e) => setPatient({ ...patient, gender: e.target.value })}
                          className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500/20 font-bold text-slate-700 transition-all"
                        >
                          <option value="male">Male</option>
                          <option value="female">Female</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">Blood Group</label>
                        <select
                          value={patient.bloodGroup}
                          onChange={(e) => setPatient({ ...patient, bloodGroup: e.target.value })}
                          className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500/20 font-bold text-slate-700 transition-all"
                        >
                          {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => (
                            <option key={bg} value={bg}>{bg}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex justify-end pt-4">
                      <button
                        onClick={handleUpdateProfile}
                        disabled={saving}
                        className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black py-4 px-10 rounded-2xl shadow-xl shadow-blue-200 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center gap-2"
                      >
                        {saving && <Loader2 className="w-5 h-5 animate-spin" />}
                        {saving ? 'Saving...' : 'Save Preferences'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Cards & Details */}
              <div className="space-y-8">
                {/* Insurance Card */}
                <div className="bg-slate-900 rounded-3xl p-8 relative overflow-hidden shadow-2xl">
                  <div className="absolute top-[-20%] right-[-20%] w-64 h-64 bg-blue-600/20 rounded-full blur-3xl"></div>
                  <div className="relative z-10">
                    <div className="flex justify-between items-start mb-12">
                      <div className="w-12 h-12 bg-white/10 backdrop-blur-md rounded-xl flex items-center justify-center border border-white/20">
                        <Shield className="w-6 h-6 text-white" />
                      </div>
                      <span className="text-white/40 font-black text-[10px] uppercase tracking-widest">Medical Card</span>
                    </div>
                    <div className="space-y-1 mb-8">
                      <p className="text-white/60 text-[10px] font-black uppercase tracking-widest">Member Name</p>
                      <p className="text-xl font-bold text-white tracking-wide">{patient.name}</p>
                    </div>
                    <div className="flex justify-between items-end">
                      <p className="text-white font-mono text-lg tracking-[0.2em]">•••• •••• •••• 4521</p>
                      <div className="text-right">
                        <p className="text-white/40 text-[8px] font-black uppercase tracking-widest">Expires</p>
                        <p className="text-white font-bold text-xs">12/28</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Health Overview */}
                <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6">
                  <h3 className="font-black text-slate-800 text-sm mb-4 uppercase tracking-widest">System Status</h3>
                  <div className="space-y-4">
                    <div className="flex items-center gap-4 p-3 bg-slate-50 rounded-2xl">
                      <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
                        <CheckCircle className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-black text-slate-800">Account Active</p>
                        <p className="text-[10px] text-slate-500 font-medium italic">Verified specialist access granted</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 p-3 bg-slate-50 rounded-2xl">
                      <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                        <Activity className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-black text-slate-800">Health Sync</p>
                        <p className="text-[10px] text-slate-500 font-medium italic">All metrics are up to date</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Card */}
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-3xl p-6">
                  <h4 className="font-black text-blue-900 text-sm mb-2">Patient Advocate</h4>
                  <p className="text-blue-700/70 text-xs leading-relaxed font-medium mb-4">
                    Need help managing your medical documents or finding a specialized doctor? Our advocates are here.
                  </p>
                  <button className="w-full py-3 bg-white text-blue-600 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-sm hover:shadow-md transition-all">
                    Contact Advocate
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Modals */}
      <FeedbackModal
        isOpen={showFeedbackModal}
        onClose={handleFeedbackDismiss}
        onSubmit={handleFeedbackSubmit}
        doctorName={feedbackAppointment?.doctorName || 'Doctor'}
      />

      {showPreviewModal && (
        <div className="fixed inset-0 bg-slate-900/30 backdrop-blur-sm flex items-center justify-center z-[9999] p-4 transition-all duration-300">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in duration-200">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-blue-500 to-blue-600 px-6 py-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Preview Profile Photo</h3>
              <button
                onClick={handleCancelPreview}
                disabled={uploading}
                className="text-white/80 hover:text-white transition-colors disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6">
              <div className="flex flex-col items-center gap-4">
                <div className="relative">
                  <img src={previewUrl} alt="Preview" className="w-48 h-48 rounded-full object-cover shadow-xl border-4 border-blue-100" />
                  <div className="absolute -bottom-2 -right-2 bg-green-500 text-white rounded-full p-2 shadow-lg">
                    <Check className="w-5 h-5" />
                  </div>
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={handleCancelPreview} disabled={uploading} className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200">Cancel</button>
                <button onClick={handleConfirmUpload} disabled={uploading} className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700">
                  {uploading ? 'Uploading...' : 'Confirm'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientDashboard;