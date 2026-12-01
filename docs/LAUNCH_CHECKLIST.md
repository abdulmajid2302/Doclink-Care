# DocLink launch checklist: iPhone, app stores and health-app rules

Written 14 Nov 2026. This is guidance, not legal advice. Have a Pakistani lawyer
review the Privacy Policy and Terms before launch.

## 1. How the app works on iPhone

- The same Flutter code runs on iPhone, Android and web. Nothing has to be rewritten.
- Building for iPhone needs a **Mac with Xcode**. You cannot build an iPhone app on Windows.
  (You can rent a Mac in the cloud, for example Codemagic or MacinCloud.)
- To publish you need an **Apple Developer account**, $99 per year.
- Minimum iOS version is **iOS 13**. That covers iPhone 6s and newer.
- Already done in code:
  - The app name under the icon is **DocLink**.
  - The app works in portrait only, on both iPhone and iPad.
  - Each permission (camera, photos, microphone, location) shows a plain explanation
    before iOS asks.
  - It uses the same Inter font on every phone.
  - It declares no special encryption, so Apple skips the export-compliance question on
    every upload.
- **Google sign-in on iPhone** needs an extra "iOS" OAuth client from Google Cloud.
  Until you add it, the Google button is hidden on iPhone; it does not crash.
  To turn it on:
  1. Google Cloud Console → Credentials → Create OAuth client → type **iOS**, using your
     bundle ID.
  2. Build with `--dart-define=GOOGLE_IOS_CLIENT_ID=<that id>`.
  3. In `app/ios/Runner/Info.plist`, add `CFBundleURLTypes` with the **reversed** client
     ID (`com.googleusercontent.apps.xxxx`) as a URL scheme.
- **Sign in with Apple** is required (App Store guideline 4.8) because the app
  offers Google sign-in. **It is built**, and hidden until you switch it on.
  - The black Apple button appears above Google on login and signup, on iPhone
    and iPad only.
  - The backend route `POST /api/patient/apple-login` checks:
    - Apple's signature,
    - that the token was made for your app,
    - that it has not expired,
    - a one-time nonce, so a stolen token can't be reused.
  - It links to an existing account with the same email, or creates a new one.
    Emails hidden behind Apple's private relay work too.
  - Deleting an Apple account asks the person to confirm with Apple once more,
    then revokes DocLink's Apple access, as Apple requires.

  To switch it on:
  1. Apple Developer → Identifiers → your bundle ID → tick **Sign in with Apple**.
     The Xcode project already has the entitlement (`ios/Runner/Runner.entitlements`).
     A free personal team can't sign this; you need the paid account.
  2. Backend `.env`: `APPLE_CLIENT_IDS=<your bundle ID>`.
  3. For revoking on deletion: Apple Developer → Keys → create a key with Sign in
     with Apple. Then set `APPLE_TEAM_ID`, `APPLE_KEY_ID` and `APPLE_PRIVATE_KEY`
     (the .p8 contents, with `\n` for line breaks).
  4. Build the app with `--dart-define=APPLE_SIGN_IN=true`.

## 2. What you have to change yourself

| # | What | Where / how |
|---|------|-------------|
| 1 | **Bundle ID / application ID** is still `com.example.app`. Both stores reject this. Pick your own permanent ID, e.g. `life.doclink.app`. | Xcode → Runner → Signing & Capabilities; `android/app/build.gradle.kts` (`applicationId`, `namespace`). It can never change after the first upload. |
| 2 | **App icon** is the default Flutter icon. | Make a 1024×1024 PNG with no transparency, then run `flutter_launcher_icons`. |
| 3 | **Test data in the live database**: "Dr. Test Doctor" (twice), "Dr. Hyyyy Musawer", "Dr. Abdoc", gibberish bios. App reviewers reject apps that show fake doctors. | Delete or hide them in the admin panel. |
| 4 | **Privacy Policy** does not mention: AI answers via OpenAI, account deletion, children under 13, how long data is kept, who it is shared with. | Update `frontend/src/pages/legal/PrivacyPolicy.jsx`. Get it reviewed by a lawyer. |
| 5 | **Live backend over HTTPS**. Release builds refuse plain `http://`. Render was suspended. | Host the backend, then build with `--dart-define=API_BASE_URL=https://...`. |
| 6 | **New secret keys**. The old ones were in git (`backend/.env.example`). | Rotate the JWT secret, MongoDB password, OpenAI key, email password and Google secret, then remove them from git history. |
| 7 | **Demo account for reviewers**. Apple and Google both ask for one. | Create a test patient and give its login in the review notes. |
| 8 | **Account deletion on the website**. Google Play requires a web link where users can ask to delete their account. | Add a "Delete my account" page on doclink.life. The app already has the button, and the backend route is `DELETE /api/patient/account`. |
| 9 | **Test on real phones**: one older Android and one iPhone, with large text switched on in phone settings. | Check that nothing is cut off. |
| 10 | **Support email and contact page**. Both stores require one. | Add it to the store listing and the Help Center. |

## 3. Rules a health app must follow

### Medical-safety disclaimers (done in the app)
- "The AI is not a doctor and cannot diagnose" is shown:
  - on first use, where the patient must agree before anything is sent to the AI,
  - under the chat box,
  - in the Home footer.
- Emergency number **1122** appears on the consent screen, in the footer and in the
  AI's red-flag answers.
- The AI must never prescribe medicines or doses (DRAP rules). The backend safety
  review already removes prescription advice. Keep it that way.
- Doctors are labelled **"PMDC Verified"**. Only show this for doctors whose PMDC
  number you have actually checked.

### Privacy and consent
- Tell users what data is collected, why, and who receives it. This includes
  **OpenAI** for AI answers; the app's consent screen already says so.
- Ask only for permissions you use, and only when they are needed. This is done.
- **Account deletion inside the app** is required by Apple 5.1.1(v) and Google Play.
  It is done: Profile → Privacy and account → Delete my account.
- **Children**: users under 13 need a parent or guardian. This is stated on the
  consent screen; also state it in the Terms.
- Keep completed visit records as medical records; delete everything else on request.
  This is what the deletion does.
- Encrypt data in transit (HTTPS) and protect passwords (bcrypt). Both are done.
  Have a plan for telling users if there is a data breach.

### Apple App Store
- **1.4.1** (health apps):
  - be clear about what the app can and cannot do,
  - show the medical disclaimer,
  - no claims of diagnosis.
- **5.1.1** (data): a privacy policy link in the app and in App Store Connect, and
  account deletion.
- **5.1.3** (health data): never use health data for ads or sell it.
- **4.8**: Sign in with Apple, if you keep Google sign-in.
- **Privacy "nutrition label"** in App Store Connect. Declare:
  - name, email and phone,
  - health information,
  - photos,
  - audio,
  - approximate location,
  - user ID.
  All are linked to the user and none are used for tracking.

### Google Play
- **Health apps declaration** and the **Data safety form**, with the same data list
  as above.
- **Account deletion URL** (see change #8).
- Target the latest Android API level that Play requires.
- Medical claims must not be misleading. Do not say "AI doctor" or "diagnosis".

### Pakistan
- **PMDC**: only registered doctors may consult. Keep checking PMDC numbers before
  approving a doctor.
- **Telemedicine guidelines** (PMDC / Ministry of Health): get the patient's consent
  before an online consultation, keep a record of it, and tell patients when they
  should be seen in person.
- **DRAP**: no prescription-drug advertising or dosing advice from the AI.
- **PECA 2016**: protect user data, and do not share it without consent.
- **Personal Data Protection Bill** (expected law): collect only what is needed,
  get consent, allow deletion, and report breaches.
- **Doctor-patient confidentiality**: only the treating doctor (and their assistant)
  may see a patient's details. This is how the backend already works.

### For users of all ages (accessibility)
- Text grows with the phone's font-size setting; test it with large text (change #9).
- Buttons should be at least 44×44 points. Use plain words, as the app does.
- Urdu and Sindhi are available. The layout stays the same and only the text changes.
