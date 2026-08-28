import '../../../../core/constants/strings.dart';

/// Static FAQ content aligned with DocLink public marketing sections.
class FaqItem {
  const FaqItem({required this.question, required this.answer});

  final String question;
  final String answer;
}

/// FAQ catalog for the onboarding/support screens.
class FaqContent {
  FaqContent._();

  static const List<FaqItem> items = [
    FaqItem(
      question: 'How do I book an appointment?',
      answer:
          'Search for your doctor, choose an available slot, and confirm your booking securely through DocLink.',
    ),
    FaqItem(
      question: 'Can I access my health records?',
      answer:
          'Yes. After consultation, prescriptions and visit summaries appear in your health records area.',
    ),
    FaqItem(
      question: 'Is DocLink available across Pakistan?',
      answer:
          'DocLink connects patients with verified doctors for clinic and online consultations across major cities.',
    ),
    FaqItem(
      question: 'How do doctor subscriptions work?',
      answer:
          'Some doctors require an active subscription before secure messaging or video consultation can begin.',
    ),
    FaqItem(
      question: 'How do I reset my password?',
      answer:
          'Use the forgot password flow with your registered email to receive a one-time verification code.',
    ),
  ];
}

/// Testimonial cards for the reviews section.
class ReviewItem {
  const ReviewItem({
    required this.name,
    required this.specialty,
    required this.location,
    required this.quote,
  });

  final String name;
  final String specialty;
  final String location;
  final String quote;
}

/// Reviews content for onboarding carousel.
class ReviewsContent {
  ReviewsContent._();

  static const List<ReviewItem> items = [
    ReviewItem(
      name: 'Dr. Ayesha Khan',
      specialty: 'Cardiologist',
      location: 'Karachi',
      quote: 'DocLink helps my patients book follow-ups without clinic phone delays.',
    ),
    ReviewItem(
      name: 'Dr. Hassan Ali',
      specialty: 'Dermatologist',
      location: 'Lahore',
      quote: 'Secure records and appointment reminders improve continuity of care.',
    ),
    ReviewItem(
      name: 'Sara Ahmed',
      specialty: 'Patient',
      location: 'Islamabad',
      quote: 'I found my doctor, booked a slot, and accessed my prescription in one app.',
    ),
  ];
}

/// Legal page metadata for in-app legal shell screens.
class LegalPageContent {
  const LegalPageContent({required this.title, required this.body});

  final String title;
  final String body;
}

/// Legal/support content placeholders until CMS endpoints are available.
class LegalContent {
  LegalContent._();

  static const privacy = LegalPageContent(
    title: AppStrings.privacyPolicy,
    body:
        'DocLink protects your personal and medical information with encrypted transport and secure storage. '
        'We only share data with your chosen healthcare providers and as required by law.',
  );

  static const terms = LegalPageContent(
    title: AppStrings.termsOfService,
    body:
        'By using DocLink you agree to our service terms for bookings, subscriptions, payments, and secure messaging. '
        'Cancellations, refunds, and provider policies may vary by clinic.',
  );

  static const help = LegalPageContent(
    title: AppStrings.helpCenter,
    body:
        'Visit FAQs for quick answers, or contact support for account access, billing, and appointment issues. '
        'Email contact@doclink.life for assistance.',
  );
}
