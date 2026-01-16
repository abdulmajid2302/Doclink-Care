import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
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
  Activity
} from "lucide-react";
import PatientNavbar from "../../components/patient/PatientNavbar";

const PatientDashboard = () => {
  const navigate = useNavigate();
  
  // Check if patient is logged in
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [patientData, setPatientData] = useState(null);
  
  // Check patient login status on mount
  useEffect(() => {
    const storedPatientData = localStorage.getItem('patientData');
    if (storedPatientData) {
      try {
        const parsed = JSON.parse(storedPatientData);
        if (parsed.isAuthenticated) {
          setIsLoggedIn(true);
          setPatientData(parsed);
          setPatient({
            name: parsed.name || "Guest",
            age: null,
            location: "",
            profilePic: "https://api.dicebear.com/7.x/avataaars/svg?seed=" + (parsed.name || "Patient"),
            upcomingAppointments: 0,
            lastVisit: null
          });
        }
      } catch (error) {
        console.error('Error parsing patient data:', error);
      }
    }
  }, []);

  // Patient data
  const [patient, setPatient] = useState({
    name: "Guest",
    age: null,
    location: "",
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
  
  // State variables
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSpecialty, setSelectedSpecialty] = useState("all");
  const [showNearbyOnly, setShowNearbyOnly] = useState(true);
  const [currentView, setCurrentView] = useState("doctors"); // doctors, appointments, profile
  const [userLocation, setUserLocation] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Fetch approved doctors from backend
  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        setLoading(true);
        const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
        const response = await fetch(`${API_URL}/api/doctor/approved`, {
          method: 'GET',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error('API Error:', response.status, errorText);
          throw new Error(`Failed to fetch doctors: ${response.status} ${response.statusText}`);
        }

        const result = await response.json();
        
        if (result.success && result.data) {
          // Map backend doctor data to frontend format
          const mappedDoctors = result.data.map((doctor, index) => {
            // Get timings for availability
            const timings = doctor.timings || {};
            // Get current day name in lowercase (monday, tuesday, etc.)
            const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
            const todayIndex = new Date().getDay();
            const today = dayNames[todayIndex];
            const todayTiming = timings[today] || {};
            const isAvailableToday = todayTiming.isAvailable || false;
            
            // Format experience
            const experienceText = doctor.experience 
              ? `${doctor.experience} ${doctor.experience === 1 ? 'year' : 'years'}`
              : 'N/A';
            
            // Format consultation fee
            const feeText = doctor.consultationFee 
              ? `PKR ${doctor.consultationFee}` 
              : 'Contact for pricing';
            
            // Calculate distance (mock for now - can be enhanced with real geolocation)
            const distance = index < 3 ? `${(index + 1) * 0.5} km` : `${(index + 1) * 1.2} km`;
            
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
              rating: 4.5 + (Math.random() * 0.5), // Mock rating (can be added to backend)
              experience: experienceText,
              location: doctor.clinicName || doctor.address || doctor.city || 'Location not specified',
              distance: distance,
              availableToday: isAvailableToday,
              nextSlot: nextSlot,
              fees: feeText,
              languages: ["English", "Urdu"], // Default languages
              isNearby: index < 3, // First 3 are considered nearby
              // Backend data
              _id: doctor._id,
              email: doctor.email,
              phone: doctor.phone,
              city: doctor.city,
              address: doctor.address,
              coordinates: doctor.coordinates,
              bio: doctor.bio,
              timings: doctor.timings,
              consultationFee: doctor.consultationFee || 0 // Store original fee for booking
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
  
  // Handle appointment booking - requires login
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

    // Check for existing appointments (prevent multiple bookings)
    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      
      // Check if patient already has pending appointments
      const checkResponse = await fetch(`${API_URL}/api/patient/appointments/check`, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (checkResponse.ok) {
        const checkData = await checkResponse.json();
        if (checkData.data && checkData.data.pendingCount >= 2) {
          alert(
            'You already have 2 or more pending appointments.\n\n' +
            'Please wait for your existing appointments to be confirmed before booking new ones.'
          );
          return;
        }
      }

      // Proceed with booking
      const bookingResponse = await fetch(`${API_URL}/api/patient/appointments/book`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          doctorId: doctor._id || doctor.id,
          doctorName: doctor.name,
          specialization: doctor.specialty,
          consultationFee: doctor.consultationFee || 0,
          preferredDate: null, // Can be enhanced with date picker
          preferredTime: doctor.nextSlot
        }),
      });

      const bookingData = await bookingResponse.json();

      if (bookingResponse.ok) {
        alert(
          `Appointment request sent successfully!\n\n` +
          `Doctor: ${doctor.name}\n` +
          `Specialty: ${doctor.specialty}\n` +
          `Fee: ${doctor.fees}\n\n` +
          `Your appointment request is pending confirmation. You will be notified once it's confirmed.`
        );
        // Refresh appointments count
        if (patient) {
          setPatient(prev => ({
            ...prev,
            upcomingAppointments: (prev.upcomingAppointments || 0) + 1
          }));
        }
      } else {
        throw new Error(bookingData.message || 'Failed to book appointment');
      }
    } catch (error) {
      alert(`Error booking appointment: ${error.message}`);
    }
  };

  // Handle logout
  const handleLogout = () => {
    if (window.confirm("Are you sure you want to logout?")) {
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
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      fetch(`${API_URL}/api/patient/logout`, {
        method: 'POST',
        credentials: 'include',
      }).catch(err => console.error('Logout error:', err));
    }
  };
  
  
  // Toggle nearby filter
  const toggleNearbyFilter = () => {
    setShowNearbyOnly(!showNearbyOnly);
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
        onLogout={handleLogout}
      />
   
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section - CARDS REMOVED HERE */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between">
            <div>
              {/* WELCOME MESSAGE CHANGED HERE */}
              <h1 className="text-3xl font-bold text-gray-800">
                Welcome to <span className="text-blue-600">DocLink</span>!
              </h1>
              <p className="text-gray-600 mt-2">Connect with verified medical specialists in your area</p>
            </div>
            
            {/* CARDS REMOVED - Yeh wala section hata diya gaya hai */}
          </div>
        </div>
        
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
                      className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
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
                        className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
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
                        className={`flex items-center px-4 py-2 rounded-lg font-medium transition-all ${showNearbyOnly ? 'bg-blue-100 text-blue-700 border border-blue-300' : 'bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200'}`}
                      >
                        <Navigation className="h-5 w-5 mr-2" />
                        {showNearbyOnly ? "Nearby Only" : "Show All"}
                      </button>
                    </div>
                  </div>
                  
                  {/* My Appointments and My Profile Buttons - BLUE COLOR KAR DIYA */}
                  <div className="flex space-x-2 mt-6">
                    <button
                      onClick={() => setCurrentView("appointments")}
                      className="flex items-center px-6 py-3 rounded-xl font-medium transition-all bg-blue-600 text-white hover:bg-blue-700 shadow-md border border-blue-700"
                    >
                      <Calendar className="h-5 w-5 mr-2" />
                      My Appointments
                    </button>
                    
                    <button
                      onClick={() => setCurrentView("profile")}
                      className="flex items-center px-6 py-3 rounded-xl font-medium transition-all bg-blue-600 text-white hover:bg-blue-700 shadow-md border border-blue-700"
                    >
                      <User className="h-5 w-5 mr-2" />
                      My Profile
                    </button>
                  </div>
                </div>
                
                {/* Professional Quick Stats Panel */}
                <div className="lg:w-1/3 lg:pl-6">
                  <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-5 border border-blue-100">
                    <h3 className="font-bold text-gray-800 mb-4 flex items-center">
                      <Activity className="h-5 w-5 mr-2 text-blue-600" />
                      Practice Analytics
                    </h3>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center pb-3 border-b border-blue-100">
                        <div>
                          <p className="text-xs text-gray-600 uppercase font-semibold">Total Specialists</p>
                          <p className="text-lg font-bold text-gray-800">{doctors.length}</p>
                        </div>
                        <Users className="h-5 w-5 text-blue-500" />
                      </div>
                      
                      <div className="flex justify-between items-center pb-3 border-b border-blue-100">
                        <div>
                          <p className="text-xs text-gray-600 uppercase font-semibold">Nearby Available</p>
                          <p className="text-lg font-bold text-green-600">{nearbyDoctorsCount}</p>
                        </div>
                        <Navigation className="h-5 w-5 text-green-500" />
                      </div>
                      
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="text-xs text-gray-600 uppercase font-semibold">Available Today</p>
                          <p className="text-lg font-bold text-purple-600">{doctors.filter(d => d.availableToday).length}</p>
                        </div>
                        <Calendar className="h-5 w-5 text-purple-500" />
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
                    <div key={doctor.id} className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300 border border-gray-100">
                      {/* Doctor Header */}
                      <div className="p-6 border-b">
                        <div className="flex items-start">
                          <div className="relative">
                            <div className="h-16 w-16 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-xl">
                              {doctor.name.split(" ").map(n => n[0]).join("")}
                            </div>
                            {doctor.isNearby && (
                              <div className="absolute -top-1 -right-1 bg-green-500 text-white rounded-full p-1">
                                <Navigation className="h-3 w-3" />
                              </div>
                            )}
                          </div>
                          
                          <div className="ml-4 flex-1">
                            <div className="flex justify-between items-start">
                              <div>
                                <h3 className="text-xl font-bold text-gray-800">{doctor.name}</h3>
                                <p className="text-gray-600 text-sm">{doctor.specialty}</p>
                              </div>
                              <div className="bg-blue-50 px-3 py-1 rounded-full flex items-center">
                                <Star className="h-4 w-4 text-yellow-500 mr-1" />
                                <span className="font-bold">{doctor.rating}</span>
                              </div>
                            </div>
                            
                            <div className="flex items-center mt-2 text-sm">
                              <Award className="h-4 w-4 text-gray-400 mr-1" />
                              <span className="text-gray-600 mr-3">{doctor.experience}</span>
                              <MapPin className="h-4 w-4 text-gray-400 mr-1" />
                              <span className="text-gray-600">{doctor.distance}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      {/* Doctor Details */}
                      <div className="p-6">
                        <div className="space-y-4">
                          {/* Availability */}
                          <div className="flex items-center">
                            <Clock className="h-5 w-5 text-blue-500 mr-3" />
                            <div>
                              <p className="font-medium text-gray-800">Next Available</p>
                              <p className={doctor.availableToday ? "text-green-600 font-medium" : "text-gray-600"}>
                                {doctor.nextSlot}
                                {doctor.availableToday && (
                                  <span className="ml-2 bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full">
                                    Available Today
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>
                          
                          {/* Location */}
                          <div className="flex items-center">
                            <MapPin className="h-5 w-5 text-blue-500 mr-3" />
                            <div>
                              <p className="font-medium text-gray-800">Location</p>
                              <p className="text-gray-600 text-sm">{doctor.location}</p>
                            </div>
                          </div>
                          
                          {/* Languages */}
                          <div className="flex items-center">
                            <div className="h-5 w-5 text-blue-500 mr-3 flex items-center justify-center">
                              <span className="text-sm font-bold">🌐</span>
                            </div>
                            <div>
                              <p className="font-medium text-gray-800">Languages</p>
                              <div className="flex flex-wrap gap-2 mt-1">
                                {doctor.languages.map((lang, idx) => (
                                  <span key={idx} className="bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded">
                                    {lang}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                          
                          {/* Fees */}
                          <div className="flex items-center justify-between border-t pt-4">
                            <div>
                              <p className="text-sm text-gray-500">Consultation Fee</p>
                              <p className="text-xl font-bold text-gray-800">{doctor.fees}</p>
                            </div>
                            
                            {/* Action Buttons */}
                            <div className="flex space-x-3">
                              <button 
                                onClick={() => handleBookAppointment(doctor.id)}
                                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium py-2 px-4 rounded-lg transition-all duration-300 flex items-center shadow-md hover:shadow-lg"
                              >
                                <Calendar className="h-4 w-4 mr-2" />
                                Book Now
                              </button>
                            </div>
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
            <h2 className="text-2xl font-bold text-gray-800 mb-6">My Appointments</h2>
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
          </div>
        )}
        
        {/* Profile View */}
        {currentView === "profile" && (
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100">
            {/* Profile Header */}
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-8 text-white">
              <div className="flex flex-col md:flex-row md:items-center">
                <img 
                  src={patient.profilePic} 
                  alt="Profile" 
                  className="h-24 w-24 rounded-full border-4 border-white mb-4 md:mb-0 md:mr-6"
                />
                <div>
                  <h2 className="text-2xl font-bold">{patient.name}</h2>
                  <p className="text-blue-100">Patient ID: P-789456</p>
                  <div className="flex items-center mt-2">
                    <MapPin className="h-4 w-4 mr-1" />
                    <span>{userLocation}</span>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Profile Details */}
            <div className="p-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <h3 className="text-xl font-bold text-gray-800 mb-6">Personal Information</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                      <input 
                        type="text" 
                        className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                        value={patient.name}
                        onChange={(e) => setPatient({...patient, name: e.target.value})}
                      />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Age</label>
                        <input 
                          type="number" 
                          className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                          value={patient.age}
                          onChange={(e) => setPatient({...patient, age: e.target.value})}
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                        <input 
                          type="text" 
                          className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                          value={patient.location}
                          onChange={(e) => setPatient({...patient, location: e.target.value})}
                        />
                      </div>
                    </div>
                  </div>
                </div>
                
                <div>
                  <h3 className="text-xl font-bold text-gray-800 mb-6">Health Information</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-100">
                      <div className="flex items-center">
                        <Heart className="h-5 w-5 text-red-500 mr-3" />
                        <div>
                          <p className="font-medium text-gray-800">Blood Type</p>
                          <p className="text-gray-600">O Positive</p>
                        </div>
                      </div>
                      <button className="text-blue-600 hover:text-blue-800 font-medium">
                        Edit
                      </button>
                    </div>
                    
                    <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg border border-green-100">
                      <div className="flex items-center">
                        <Shield className="h-5 w-5 text-green-500 mr-3" />
                        <div>
                          <p className="font-medium text-gray-800">Insurance</p>
                          <p className="text-gray-600">HealthCare Plus</p>
                        </div>
                      </div>
                      <button className="text-blue-600 hover:text-blue-800 font-medium">
                        View
                      </button>
                    </div>
                    
                    <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg border border-purple-100">
                      <div className="flex items-center">
                        <Calendar className="h-5 w-5 text-purple-500 mr-3" />
                        <div>
                          <p className="font-medium text-gray-800">Last Visit</p>
                          <p className="text-gray-600">October 15, 2023</p>
                        </div>
                      </div>
                      <button className="text-blue-600 hover:text-blue-800 font-medium">
                        History
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Save Button */}
              <div className="mt-8 pt-8 border-t border-gray-200 flex justify-end">
                <button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium py-3 px-8 rounded-lg transition-all duration-300 shadow-md hover:shadow-lg">
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
      
      {/* Updated Footer - DOCLINK TEXT REMOVED */}

    </div>
  );
};

export default PatientDashboard;