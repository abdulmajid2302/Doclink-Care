class AppStrings {
  AppStrings._();

  // App
  static const String appName = 'DocLink';
  static const String appTitle = 'DocLink - Premium Medical Access';
  static const String welcome = 'Welcome to DocLink';
  static const String tagline = 'Your premium medical access platform';

  // Auth
  static const String login = 'Login';
  static const String signup = 'Sign Up';
  static const String logout = 'Logout';
  static const String email = 'Email';
  static const String password = 'Password';
  static const String confirmPassword = 'Confirm Password';
  static const String fullName = 'Full Name';
  static const String phoneNumber = 'Phone Number';
  static const String forgotPassword = 'Forgot Password?';
  static const String resetPassword = 'Reset Password';
  static const String createAccount = 'Create Account';
  static const String alreadyHaveAccount = 'Already have an account?';
  static const String dontHaveAccount = "Don't have an account?";
  static const String welcomeBack = 'Welcome Back';
  static const String signInSubtitle = 'Sign in to your DocLink account';
  static const String emailAddressLabel = 'Email Address';
  static const String enterYourEmail = 'Enter your email';
  static const String signIn = 'Sign In';
  static const String newToDocLinkCreateAccount = 'New to DocLink? Create Account';
  static const String alreadyHaveAccountSignIn = 'Already have account? Sign In';
  static const String phoneHintExtended = '03001234567 or +923001234567';
  static const String agreeToTerms = 'I agree to Terms & Conditions';
  static const String sendResetLink = 'Send Reset Link';
  static const String resetPasswordTitle = 'Reset Password';
  static const String resetPasswordSubtitle =
      'Enter your email and we will send reset instructions if an account exists.';
  static const String passwordStrengthWeak = 'Weak';
  static const String passwordStrengthMedium = 'Medium';
  static const String passwordStrengthStrong = 'Strong';
  static const String errorTitle = 'Something went wrong';
  static const String successTitle = 'Success';
  static const String retry = 'Retry';
  static const String ok = 'OK';
  static const String continueToLogin = 'Continue to Sign In';

  // Navigation
  static const String home = 'Home';
  static const String appointments = 'Appointments';
  static const String doctors = 'Doctors';
  static const String profile = 'Profile';
  static const String settings = 'Settings';
  static const String search = 'Search';

  // Placeholders
  static const String emailHint = 'Enter your email address';
  static const String passwordHint = 'Enter your password';
  static const String confirmPasswordHint = 'Re-enter your password';
  static const String nameHint = 'Enter your full name';
  static const String phoneHint = '03XX XXXXXXX';
  static const String searchDoctorsHint = 'Search doctors by name or specialty';

  // Labels
  static const String rememberMe = 'Remember me';
  static const String orContinueWith = 'Or continue with';
  static const String bookAppointment = 'Book Appointment';
  static const String viewProfile = 'View Profile';
  static const String editProfile = 'Edit Profile';

  // Success messages
  static const String loginSuccess = 'Welcome back! You have logged in successfully.';
  static const String signupSuccess = 'Account created successfully. Welcome to DocLink!';
  static const String logoutSuccess = 'You have been logged out successfully.';
  static const String profileUpdated = 'Your profile has been updated successfully.';
  static const String passwordResetSent = 'Password reset instructions have been sent to your email.';
  static const String appointmentBooked = 'Your appointment has been booked successfully.';

  // Error messages
  static const String genericError = 'Something went wrong. Please try again.';
  static const String networkError = 'Unable to connect. Please check your internet connection.';
  static const String timeoutError = 'Request timed out. Please try again.';
  static const String authError = 'Invalid email or password. Please try again.';
  static const String sessionExpired = 'Your session has expired. Please log in again.';
  static const String serverError = 'Server error. Please try again later.';
  static const String invalidEmail = 'Please enter a valid email address.';
  static const String invalidPassword = 'Password must be at least 8 characters with letters and numbers.';
  static const String invalidPhone = 'Please enter a valid Pakistani phone number (e.g. 03XX XXXXXXX).';
  static const String invalidName = 'Please enter a valid name (at least 2 characters).';
  static const String passwordMismatch = 'Passwords do not match.';
  static const String requiredField = 'This field is required.';

  // Sign up errors
  static const String emailAlreadyRegistered = 'This email is already registered';
  static const String signUpPasswordTooShort = 'Password must be at least 6 characters';
  static const String signUpInvalidEmail = 'Invalid email format';
  static const String signUpInvalidPhone = 'Invalid phone number';

  // Sign in errors
  static const String emailOrPasswordIncorrect = 'Email or password incorrect';
  static const String noAccountFound = 'No account found';
  static const String accountDisabled = 'Account disabled';
  static const String checkInternetConnection = 'Check your internet connection';

  static const String noDoctorsFound = 'No doctors found. Try a different search.';
  static const String noAppointments = 'You have no appointments yet.';

  // Home dashboard
  static const String goodMorning = 'Good Morning';
  static const String goodAfternoon = 'Good Afternoon';
  static const String goodEvening = 'Good Evening';
  static const String helloName = 'Hello, %s!';
  static const String upcomingAppointmentsStat = 'Upcoming';
  static const String healthRecordsStat = 'Records';
  static const String favoriteDoctorsStat = 'Doctors';
  static const String upcomingAppointmentsTitle = 'Upcoming Appointments';
  static const String recentActivityTitle = 'Recent Activity';
  static const String noRecentActivities = 'No recent activities';
  static const String bookNow = 'Book Now';
  static const String viewRecords = 'View Records';
  static const String confirmed = 'CONFIRMED';
  static const String pending = 'PENDING';
  static const String emptyAppointmentsMessage = 'No upcoming appointments scheduled';
  static const String notifications = 'Notifications';
  static const String failedToLoadHome = 'Failed to load dashboard data';
  static const String healthRecords = 'Health Records';
  static const String appointmentDetails = 'Appointment Details';
  static const String booking = 'Booking';
  static const String activityBooked = 'Appointment booked';
  static const String activityCompleted = 'Appointment completed';
  static const String activityCancelled = 'Appointment cancelled';
  static const String activityUpdated = 'Appointment updated';
  static const String comingSoon = 'Coming soon';
  static const String dateLabel = 'Date';
  static const String timeLabel = 'Time';
  static const String statusLabel = 'Status';
  static const String clinicLabel = 'Clinic';

  // Onboarding & public surfaces (report)
  static const String premiumMedicalAccess = 'Premium medical access in Pakistan';
  static const String heroHeadline = 'Connect with doctors. Book appointments. Manage health records.';
  static const String getStarted = 'Get Started';
  static const String ourReviews = 'Our Reviews';
  static const String downloadApp = 'Download App';
  static const String faqs = 'FAQs';
  static const String connect = 'Connect';
  static const String selectYourRole = 'Select your role';
  static const String patientRoleTitle = 'Patient App';
  static const String patientRoleSubtitle = 'Book appointments, view records, and message your doctor.';
  static const String doctorRoleTitle = 'Doctor App';
  static const String doctorRoleSubtitle = 'Manage clinic appointments and patient access.';
  static const String continueAsPatient = 'Continue as Patient';
  static const String continueAsDoctor = 'Continue as Doctor';
  static const String asAPatient = 'As a Patient';
  static const String asADoctor = 'As a Doctor';
  static const String messages = 'Messages';
  static const String messagesSubtitle = 'Secure doctor messaging will appear here after subscription activation.';
  static const String privacyPolicy = 'Privacy Policy';
  static const String termsOfService = 'Terms of Service';
  static const String helpCenter = 'Help Center';
  static const String contactSupport = 'Contact Support';
  static const String contactSubtitle = 'Reach our support team for booking, billing, or account help.';
  static const String legal = 'Legal';
  static const String skip = 'Skip';
  static const String viewAllDoctors = 'View All Doctors';
  static const String topRatedDoctors = 'Top Rated Doctors';
  static const String consultationFee = 'Consultation Fee';
  static const String experienceYears = 'Experience';
  static const String bookConsultation = 'Book Consultation';
  static const String selectTimeSlot = 'Select Time Slot';
  static const String noSlotsAvailable = 'No slots available for this doctor';
  static const String prescriptions = 'Prescriptions';
  static const String noPrescriptions = 'No prescriptions available yet';
  static const String otpVerification = 'OTP Verification';
  static const String enterOtp = 'Enter the 6-digit code sent to your email';
  static const String verifyOtp = 'Verify OTP';
  static const String resendOtp = 'Resend OTP';
  static const String yearsExperienceSuffix = ' yrs';

  // Date labels
  static const String today = 'Today';
  static const String tomorrow = 'Tomorrow';

  // Patient app features
  static const String findDoctor = 'Find a Doctor';
  static const String aiHealthCheck = 'AI Health Check';
  static const String myAppointments = 'My Appointments';
  static const String eliteSpecialists = 'Elite Specialists';
  static const String eliteSpecialistsSubtitle = 'Top-rated doctors in their fields';
  static const String eliteBadge = 'Elite Specialist';
  static const String medicalDirectory = 'Medical Directory';
  static const String medicalDirectorySubtitle = 'Browse doctors, clinics, and services';
  static const String doctorsNearMe = 'Doctors Near Me';
  static const String doctorsNearMeSubtitle = 'Available doctors in your area';
  static const String aiRecommendation = 'AI-Powered Doctor Recommendation';
  static const String aiHealthAssistant = 'AI Health Assistant';
  static const String aiHealthSubtitle = 'Get AI-powered health recommendations';
  static const String howAreYouFeeling = 'How are you feeling today?';
  static const String selectSymptoms = 'Select your symptoms';
  static const String symptomDays = 'For how many days?';
  static const String allergies = 'Any allergies?';
  static const String currentMedications = 'Current medications?';
  static const String submit = 'Submit';
  static const String aiAnalysis = 'AI Health Analysis';
  static const String recommendedSpecialists = 'Recommended Specialists';
  static const String topRecommendations = 'Top Recommendations';
  static const String nearbyDoctors = 'Nearby Doctors';
  static const String bookRecommended = 'Book with recommended doctor';
  static const String severityMild = 'Mild';
  static const String severityModerate = 'Moderate';
  static const String severitySevere = 'Severe';
  static const String filterSpecialty = 'Specialty';
  static const String filterRating = 'Rating';
  static const String filterExperience = 'Experience';
  static const String filterDistance = 'Distance';
  static const String filterFees = 'Fees';
  static const String nearMe = 'Near Me';
  static const String allRatings = 'All Ratings';
  static const String rating4Plus = '4+ Stars';
  static const String rating35Plus = '3.5+ Stars';
  static const String book = 'Book';
  static const String viewAll = 'View All';
  static const String loadMore = 'Load More';
  static const String upcoming = 'Upcoming';
  static const String past = 'Past';
  static const String reschedule = 'Reschedule';
  static const String cancelAppointment = 'Cancel Appointment';
  static const String joinVideoCall = 'Join Video Call';
  static const String viewPrescription = 'View Prescription';
  static const String bookAgain = 'Book Again';
  static const String addReview = 'Add Review';
  static const String bookNewAppointment = 'Book New Appointment';
  static const String appointmentConfirmed = 'Appointment Confirmed!';
  static const String confirmBooking = 'Confirm Booking';
  static const String selectDate = 'Select Date';
  static const String selectTime = 'Select Time';
  static const String confirmDetails = 'Confirm Details';
  static const String appointmentType = 'Appointment Type';
  static const String inPerson = 'In-person';
  static const String online = 'Online';
  static const String edit = 'Edit';
  static const String proceedToPayment = 'Proceed to Payment';
  static const String noPaymentRequired = 'No payment required at this time';
  static const String viewAppointment = 'View Appointment';
  static const String bookAnother = 'Book Another';
  static const String uploadNewRecord = 'Upload New Record';
  static const String recordType = 'Record Type';
  static const String labReport = 'Lab Report';
  static const String xRay = 'X-Ray';
  static const String download = 'Download';
  static const String share = 'Share';
  static const String delete = 'Delete';
  static const String personalInformation = 'Personal Information';
  static const String dateOfBirth = 'Date of Birth';
  static const String gender = 'Gender';
  static const String bloodType = 'Blood Type';
  static const String emergencyContact = 'Emergency Contact';
  static const String address = 'Address';
  static const String city = 'City';
  static const String medicalInformation = 'Medical Information';
  static const String chronicDiseases = 'Chronic Diseases';
  static const String preferences = 'Preferences';
  static const String appointmentReminders = 'Appointment reminders';
  static const String emailNotifications = 'Email notifications';
  static const String smsNotifications = 'SMS notifications';
  static const String marketingEmails = 'Marketing emails';
  static const String account = 'Account';
  static const String changePassword = 'Change Password';
  static const String deleteAccount = 'Delete Account';
  static const String changePhoto = 'Change Photo';
  static const String saveProfile = 'Save Profile';
  static const String reviewsCount = '%s reviews';
  static const String languagesSpoken = 'Languages Spoken';
  static const String availableToday = 'Available Today';
  static const String radiusFilter = 'Radius';
  static const String typeDoctor = 'Doctor';
  static const String typeHospital = 'Hospital';
  static const String typeService = 'Service';
  static const String typePharmacy = 'Pharmacy';
  static const String listView = 'List';
  static const String gridView = 'Grid';
  static const String locationPermissionDenied = 'Location permission is required for Near Me';
  static const String localRecordsNote = 'Records are stored on this device until cloud sync is available';
  static const String cancelReason = 'Cancellation reason (optional)';
  static const String appointmentCancelled = 'Appointment cancelled successfully';
  static const String writeReview = 'Write a review';
  static const String yourRating = 'Your rating';
  static const String reviewComment = 'Comment (optional)';
  static const String reviewSubmitted = 'Review submitted successfully';
  static const String searchTab = 'Search';
  static const String hiGuest = 'Hi, Guest';
  static const String secureAccess = 'SECURE ACCESS';
  static const String smartDiscovery = 'SMART DISCOVERY';
  static const String aiDiseaseDetector = 'AI Disease Detector';
  static const String aiDiseaseSubtitle =
      'Describe your symptoms and our system connects you with the right specialist.';
  static const String whatBringsYouIn = 'What brings you in today?';
  static const String askAi = 'ASK AI';
  static const String liveTeleconsults = 'LIVE TELECONSULTS';
  static const String instantExpertAccess = 'INSTANT EXPERT ACCESS';
  static const String healthRoadmap = 'HEALTH ROADMAP';
  static const String roadmapSymptoms = 'SYMPTOMS';
  static const String roadmapMatch = 'MATCH';
  static const String roadmapBook = 'BOOK';
  static const String roadmapCare = 'CARE';
  static const String joinAsDoctor = 'Join as Doctor';
  static const String joinUs = 'Join Us';
  static const String nearMeUpper = 'NEAR ME';
  static const String category = 'CATEGORY';
  static const String emergencyNow = 'EMERGENCY NOW';
  static const String docLinkTagline =
      'Connecting patients with the best healthcare professionals instantly. Your health, our priority.';
  static const String patientPortal = 'PATIENT PORTAL';
  static const String findDoctors = 'Find Doctors';
  static const String bookSessions = 'Book Sessions';
  static const String appointmentHistory = 'Appointment History';
  static const String patientProfile = 'Patient Profile';
  static const String doctorPortal = 'Doctor Portal';
  static const String legalSupport = 'LEGAL & SUPPORT';
  static const String contactUs = 'CONTACT US';
  static const String copyright = '© 2026 DocLink Marketplace. All rights reserved.';
  static const String doctorsTab = 'DOCTORS';
  static const String eliteTab = 'ELITE';
  static const String allCategories = 'All Categories';
  static const String professionalElite = 'Professional Elite';
  static const String eliteRecommended =
      'HIGHLY RECOMMENDED BY PATIENTS BASED ON CLINICAL OUTCOMES';
  static const String showingVerifiedExperts = 'SHOWING VERIFIED EXPERTS';
  static const String available = 'AVAILABLE';
  static const String consultFeeLabel = 'CONSULT FEE';
  static const String bookNowUpper = 'BOOK NOW';
  static const String viewEntireDirectory = 'VIEW ENTIRE DIRECTORY';
  static const String guestFriend = 'Guest';
  static const String chooseLanguage = 'ENGLISH';
  static const String signInToBook = 'Sign in to book appointments';
  static const String signInToViewAppointments = 'Sign in to view your appointments';
  static const String signInToViewProfile = 'Sign in to manage your profile';
}
