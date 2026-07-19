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
}
