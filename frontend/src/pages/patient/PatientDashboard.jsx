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
import { downloadPrescription } from "../../utils/prescriptionPDF";
import toast from 'react-hot-toast';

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

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section - CARDS REMOVED HERE */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between">
            <div>
              {/* WELCOME MESSAGE CHANGED HERE */}
              <h1 className="text-4xl font-black text-[#0f172a] tracking-tight">
                Welcome to <span className="text-[#38b6ff]">DocLink</span>!
              </h1>
              <p className="text-gray-400 font-bold uppercase tracking-widest text-[10px] mt-2">Connecting you with verified medical excellence</p>
            </div>

            {/* CARDS REMOVED - Yeh wala section hata diya gaya hai */}
          </div>
        </div>

        {/* Next Appointment Card */}
        {isLoggedIn && myAppointments.length > 0 && currentView === 'doctors' && (
          (() => {
            const nextApt = myAppointments
              .filter(a => a.status === 'confirmed' && new Date(a.appointmentDate || a.createdAt) > new Date())
              .sort((a, b) => new Date(a.appointmentDate || a.createdAt) - new Date(b.appointmentDate || b.createdAt))[0];

            if (!nextApt) return null;

            return (
              <div className="mb-8 bg-white rounded-2xl shadow-lg p-6 border border-[#38b6ff]/20 relative overflow-hidden animate-in fade-in slide-in-from-top-4 duration-500 cursor-pointer hover:shadow-xl transition-all" onClick={() => setCurrentView('appointments')}>
                <div className="absolute top-0 left-0 w-1.5 h-full bg-[#38b6ff]"></div>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-black text-gray-800 flex items-center gap-2 uppercase tracking-tight">
                    <Clock className="w-5 h-5 text-[#38b6ff]" />
                    Upcoming Appointment
                  </h3>
                  <span className="bg-[#38b6ff]/10 text-[#38b6ff] text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider border border-[#38b6ff]/20">
                    Confirmed
                  </span>
                </div>
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div>
                    <p className="font-black text-xl text-gray-900">{nextApt.doctorName}</p>
                    <p className="text-[#38b6ff] font-bold">{nextApt.specialization}</p>
                  </div>
                  <div className="text-left md:text-right bg-[#38b6ff]/5 px-4 py-2 rounded-xl border border-[#38b6ff]/10">
                    <p className="font-bold text-gray-800">
                      {new Date(nextApt.appointmentDate || nextApt.createdAt).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </p>
                    <p className="text-[#38b6ff] font-black text-lg">{nextApt.preferredTime || nextApt.appointmentTime}</p>
                  </div>
                </div>
                <AppointmentProgressBar appointment={nextApt} />
              </div>
            );
          })()
        )}

        {/* Main Content */}
        {currentView === "doctors" && (
          <div>
            {/* Search and Filter Section */}
            <div className="bg-white rounded-2xl shadow-lg p-6 mb-8 border border-gray-100">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="lg:w-2/3">
                  <h2 className="text-xl font-bold text-gray-800 mb-4">Find Your Doctor</h2>

                  {/* Search Bar */}
                  <div className="relative mb-4">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Search className="h-5 w-5 text-gray-400" />
                    </div>
                    <input
                      type="text"
                      className="w-full pl-12 pr-4 py-4 border-2 border-gray-100 rounded-2xl focus:ring-4 focus:ring-[#38b6ff]/10 focus:border-[#38b6ff] bg-gray-50/50 transition-all font-medium"
                      placeholder="Search by doctor name, specialty, or condition..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>

                  {/* Filters */}
                  <div className="flex flex-wrap gap-4">
                    {/* Specialty Filter */}
                    <div className="flex-1 min-w-[200px]">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Specialty
                      </label>
                      <select
                        className="w-full border-2 border-gray-100 rounded-xl px-4 py-3 focus:ring-4 focus:ring-[#38b6ff]/10 focus:border-[#38b6ff] bg-gray-50/50 transition-all font-bold text-gray-700"
                        value={selectedSpecialty}
                        onChange={(e) => setSelectedSpecialty(e.target.value)}
                      >
                        {specialties.map((specialty, index) => (
                          <option key={index} value={specialty === "All Specialties" ? "all" : specialty.toLowerCase()}>
                            {specialty}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Nearby Filter */}
                    <div className="flex items-center">
                      <button
                        onClick={toggleNearbyFilter}
                        className={`flex items-center px-6 py-3 rounded-xl font-black uppercase tracking-wider text-xs transition-all ${showNearbyOnly ? 'bg-[#38b6ff] text-white shadow-lg shadow-blue-100' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
                      >
                        <Navigation className="h-4 w-4 mr-2" />
                        {showNearbyOnly ? "Nearby Status: ON" : "Nearby Status: OFF"}
                      </button>
                    </div>
                  </div>

                  {/* My Appointments and My Profile Buttons - NAVY COLOR KAR DIYA */}
                  <div className="flex flex-wrap gap-3 mt-6">
                    <button
                      onClick={() => setCurrentView("appointments")}
                      className="flex-1 min-w-[160px] flex items-center justify-center px-6 py-4.5 rounded-2xl font-black uppercase tracking-widest text-[10px] transition-all bg-[#0f172a] text-white hover:bg-[#1e293b] shadow-xl shadow-slate-900/10 active:scale-95"
                    >
                      <Calendar className="h-4 w-4 mr-2" />
                      Appointments
                    </button>
                    <button
                      onClick={() => setCurrentView("profile")}
                      className="flex-1 min-w-[160px] flex items-center justify-center px-6 py-4.5 rounded-2xl font-black uppercase tracking-widest text-[10px] transition-all bg-[#0f172a] text-white hover:bg-[#1e293b] shadow-xl shadow-slate-900/10 active:scale-95"
                    >
                      <User className="h-4 w-4 mr-2" />
                      My Profile
                    </button>
                  </div>
                </div>

                {/* Professional Quick Stats Panel */}
                <div className="lg:w-1/3 lg:pl-6">
                  <div className="bg-white rounded-2xl p-6 border-2 border-gray-50 shadow-sm">
                    <h3 className="font-black text-gray-900 mb-6 flex items-center uppercase tracking-widest text-xs">
                      <Activity className="h-4 w-4 mr-2 text-[#38b6ff]" />
                      Practice Overview
                    </h3>
                    <div className="space-y-6">
                      <div className="flex justify-between items-center group">
                        <div className="p-3 bg-[#38b6ff]/10 rounded-xl group-hover:scale-110 transition-transform">
                          <Users className="h-5 w-5 text-[#38b6ff]" />
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest">Total Specialists</p>
                          <p className="text-xl font-black text-gray-900">{doctors.length}</p>
                        </div>
                      </div>

                      <div className="flex justify-between items-center group">
                        <div className="p-3 bg-[#7ed957]/10 rounded-xl group-hover:scale-110 transition-transform">
                          <Navigation className="h-5 w-5 text-[#7ed957]" />
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest">Nearby Available</p>
                          <p className="text-xl font-black text-[#7ed957]">{nearbyDoctorsCount}</p>
                        </div>
                      </div>

                      <div className="flex justify-between items-center group">
                        <div className="p-3 bg-[#38b6ff]/10 rounded-xl group-hover:scale-110 transition-transform">
                          <Calendar className="h-5 w-5 text-[#38b6ff]" />
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest">Available Today</p>
                          <p className="text-xl font-black text-gray-900">{doctors.filter(d => d.availableToday).length}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Doctors List */}
            <div>
              {loading ? (
                <div className="bg-white rounded-2xl shadow-lg p-12 text-center border border-gray-200">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                  <p className="text-gray-600">Loading verified doctors...</p>
                </div>
              ) : error ? (
                <div className="bg-white rounded-2xl shadow-lg p-12 text-center border border-gray-200">
                  <h3 className="text-xl font-bold text-gray-800 mb-2">Error loading doctors</h3>
                  <p className="text-gray-600 mb-6">{error}</p>
                  <button
                    onClick={() => window.location.reload()}
                    className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium py-2 px-6 rounded-lg transition-all duration-300 shadow-md hover:shadow-lg"
                  >
                    Retry
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <h2 className="text-2xl font-bold text-gray-800">
                        {showNearbyOnly ? "Verified Specialists Near You" : "All Verified Specialists"}
                      </h2>
                      <p className="text-gray-600 mt-1">
                        Showing {filteredDoctors.length} of {doctors.length} verified medical professionals
                      </p>
                    </div>
                    <div className="text-sm text-gray-600 bg-gray-100 px-3 py-1 rounded-full">
                      Sorted by: <span className="font-medium text-gray-800">Proximity</span>
                    </div>
                  </div>

                  {filteredDoctors.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {filteredDoctors.map(doctor => (
                        <div
                          key={doctor.id}
                          onDoubleClick={() => handleViewProfile(doctor)}
                          className="bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 group cursor-pointer"
                        >
                          {/* Doctor Header */}
                          <div className="p-6 border-b border-gray-50 relative overflow-hidden">
                            {/* Decorative Background for Card Header */}
                            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-indigo-600"></div>

                            <div className="flex items-start gap-4">
                              <div
                                className="relative flex-shrink-0 cursor-pointer"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleViewProfile(doctor);
                                }}
                              >
                                <div className="p-1 bg-white rounded-[1.2rem] border border-gray-100 shadow-sm">
                                  <DoctorAvatar doctor={doctor} size="lg" className="h-20 w-20 rounded-2xl object-cover" />
                                </div>
                                {doctor.isNearby && (
                                  <div className="absolute -top-2 -right-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-white p-1.5 rounded-xl shadow-lg border-2 border-white z-10" title="Nearby">
                                    <Navigation className="h-3 w-3" />
                                  </div>
                                )}
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-start mb-1">
                                  <div>
                                    <h3
                                      className="text-lg font-bold text-gray-900 truncate group-hover:text-blue-600 transition-colors"
                                      onClick={() => handleViewProfile(doctor)}
                                    >
                                      {doctor.name}
                                    </h3>
                                    <p className="text-blue-600 text-xs font-bold uppercase tracking-wider mb-2">{doctor.specialty}</p>
                                  </div>
                                  <div className="flex flex-col items-end gap-1">
                                    <div className="bg-yellow-50 text-yellow-700 px-2 py-1 rounded-lg flex items-center gap-1 border border-yellow-100">
                                      <Star className="h-3.5 w-3.5 fill-yellow-500 text-yellow-500" />
                                      <span className="font-bold text-xs">{doctor.rating > 0 ? doctor.rating.toFixed(1) : 'New'}</span>
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-4 text-xs font-medium text-gray-500">
                                  <div className="flex items-center gap-1 bg-gray-50 px-2 py-1 rounded-md">
                                    <Award className="h-3.5 w-3.5 text-blue-500" />
                                    <span>{doctor.experience}</span>
                                  </div>
                                  <div className="flex items-center gap-1 bg-gray-50 px-2 py-1 rounded-md">
                                    <MapPin className="h-3.5 w-3.5 text-red-500" />
                                    <span>{doctor.distance}</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Doctor Details */}
                          <div className="p-5 bg-gradient-to-b from-white to-gray-50/50">
                            <div className="space-y-4">
                              {/* Availability Badge */}
                              <div className="flex justify-between items-center text-sm p-3 bg-white rounded-xl border border-gray-100 shadow-sm">
                                <div className="flex items-center gap-2">
                                  <div className={`p-1.5 rounded-full ${doctor.availableToday ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'}`}>
                                    <Clock className="h-4 w-4" />
                                  </div>
                                  <div>
                                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Next Slot</p>
                                    <p className={`font-bold ${doctor.availableToday ? 'text-green-700' : 'text-gray-700'}`}>
                                      {doctor.availableToday ? 'Available Today' : doctor.nextSlot}
                                    </p>
                                  </div>
                                </div>
                              </div>

                              {/* Info Grid */}
                              <div className="grid grid-cols-2 gap-3 text-sm">
                                <div>
                                  <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">Fee</p>
                                  <p className="font-bold text-gray-800">{doctor.fees}</p>
                                </div>
                                <div className="text-right">
                                  <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">Languages</p>
                                  <p className="font-medium text-gray-600 truncate">{doctor.languages.slice(0, 2).join(", ")}{doctor.languages.length > 2 && "+"}</p>
                                </div>
                              </div>

                              {/* Action Buttons */}
                              <div className="grid grid-cols-5 gap-2 pt-2">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleViewProfile(doctor);
                                  }}
                                  className="col-span-1 flex items-center justify-center p-3 bg-white border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-all hover:text-blue-600 active:scale-95 shadow-sm"
                                  title="View Full Profile"
                                >
                                  <User className="h-5 w-5" />
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleBookAppointment(doctor.id);
                                  }}
                                  className="col-span-4 bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 px-4 rounded-xl transition-all duration-300 flex items-center justify-center shadow-lg shadow-gray-200 active:scale-95 group/btn"
                                >
                                  <Calendar className="h-4 w-4 mr-2 group-hover/btn:animate-pulse" />
                                  <span className="uppercase tracking-widest text-xs">Book Appointment</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="bg-white rounded-2xl shadow-lg p-12 text-center border border-gray-200">
                      <Search className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                      <h3 className="text-xl font-bold text-gray-800 mb-2">No specialists found</h3>
                      <p className="text-gray-600 mb-6">Try adjusting your search filters or location preferences</p>
                      <button
                        onClick={() => {
                          setSearchTerm("");
                          setSelectedSpecialty("all");
                          setShowNearbyOnly(true);
                        }}
                        className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium py-2 px-6 rounded-lg transition-all duration-300 shadow-md hover:shadow-lg"
                      >
                        Reset All Filters
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* Appointments View */}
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
        )
        }
      </main >

      {/* Updated Footer - DOCLINK TEXT REMOVED */}

      < FeedbackModal
        isOpen={showFeedbackModal}
        onClose={handleFeedbackDismiss}
        onSubmit={handleFeedbackSubmit}
        doctorName={feedbackAppointment?.doctorName || 'Doctor'}
      />

      {/* Image Preview Modal (Professional) */}
      {
        showPreviewModal && (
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
                {/* Image Preview */}
                <div className="flex flex-col items-center gap-4">
                  <div className="relative">
                    <img
                      src={previewUrl}
                      alt="Preview"
                      className="w-48 h-48 rounded-full object-cover shadow-xl border-4 border-blue-100"
                    />
                    <div className="absolute -bottom-2 -right-2 bg-green-500 text-white rounded-full p-2 shadow-lg">
                      <Check className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-bold text-gray-900">
                      {selectedFile?.name}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {(selectedFile?.size / 1024).toFixed(2)} KB
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3">
                  <button
                    onClick={handleCancelPreview}
                    disabled={uploading}
                    className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleConfirmUpload}
                    disabled={uploading}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-bold hover:from-blue-600 hover:to-blue-700 transition-all shadow-lg shadow-blue-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        Confirm & Upload
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )
      }
    </div >
  );
};

export default PatientDashboard;