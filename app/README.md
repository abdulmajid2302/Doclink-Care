# DocLink Flutter App

Mobile client for **Patient** (login + doctor booking), **Doctor**, and **Assistant** roles.

## Prerequisites

1. [Install Flutter SDK](https://docs.flutter.dev/get-started/install)
2. Backend running locally (`backend` on port 5000) **or** use production API

## Setup

```bash
cd app
flutter pub get
```

## Run

**Production API (default):**

```bash
flutter run
```

**Local backend (Android emulator):**

```bash
flutter run --dart-define=API_URL=http://10.0.2.2:5000
```

**Local backend (physical device on same Wi‑Fi):**

```bash
flutter run --dart-define=API_URL=http://YOUR_PC_LAN_IP:5000
```

## Features

| Role | Screens |
|------|---------|
| **Patient** | Role select → Login → Browse doctors → Pick slot → Book → My appointments |
| **Doctor** | Login → Dashboard stats → Appointments (confirm/reject) |
| **Assistant** | Login → Clinic dashboard → Appointments (confirm/reject) |

Auth uses JWT `Bearer` tokens (same API as the web app). No CSRF cookie required on mobile.

## Project structure

```
lib/
  core/          API client, auth, theme
  models/        Doctor, appointment, slot types
  services/      Patient / doctor / assistant API wrappers
  screens/       UI per role
  router/        go_router + auth guards
```
