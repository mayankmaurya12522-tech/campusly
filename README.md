# CampusConnect

> Your College. Your People. One Connection.

CampusConnect is a modern, responsive college social messaging web application built with React, TypeScript, Vite, Tailwind CSS, Firebase (Authentication, Firestore, Storage, Cloud Messaging), WebRTC, and an optional server-side Gemini Study Assistant.

## What Has Been Implemented

1. **Authentication & Onboarding**
   - Firebase Phone OTP flow (`signInWithPhoneNumber` + invisible `RecaptchaVerifier`) with country code selector (India `+91` default) and 60-second resend cooldown timer.
   - Firebase Google Sign-In (`signInWithPopup`).
   - Account recovery email flow and student profile onboarding modal (photo upload, full name, unique username, college, branch, course, year, semester, optional private college email & roll/ID).
   - Explicit **Local Preview Workspace** (`?autostart=1` or button on login screen) for testing all screens immediately without simulating OTP verification.
2. **Real-Time Personal & Group Messaging**
   - Desktop 3-pane workspace + optional right-side Info / Study Assistant drawers; responsive mobile layout with compact bottom tab navigation and full-screen chat view.
   - Text, emoji picker, sticker pack, image, video, PDF/document sharing (MIME & 10 MB safety checks), real `MediaRecorder` voice notes, replies, forwards, edit, delete (for me / everyone), reactions, pinned banner, starred messages, in-chat search, mute, archive, block, and report.
   - College groups (`IT First Year`, `CSE First Year`, `ECE First Year`, `College Announcements`, `Data Structures Study Group`) plus Create Group modal, invite link copy/revocation, admin-only messaging mode, and join request approval.
3. **WebRTC Audio & Video Calling**
   - Call history log, quick classmate dialer, missed call filter, and real `RTCPeerConnection` + `getUserMedia` overlay with mute, camera toggle, switch camera, speaker toggle, and honest media/signaling states.
4. **24-Hour Status, Campus Community & Directory**
   - Expiring status stories with background themes, image upload, privacy controls, fullscreen viewer, reactions, and seen-by list.
   - Campus Community board (Announcements, Discussions, Notes, Events, Lost & Found, Clubs) with likes, comments, post composer, and moderation reporting.
   - Discover directory with department filtering and username search (never exposes personal phone numbers).
5. **Optional Server-Side Gemini Study Assistant**
   - Rate-limited Express routes (`/api/ai/*`) using `@google/genai` (`gemini-helium`) for chat summaries, note summaries, practice quizzes, topic explanations, message translation, smart replies, natural-language campus search, and study task extraction.
6. **Settings, Privacy & Safety**
   - Light/Dark mode, font size, chat wallpapers, bubble color themes, privacy dashboard, notifications preferences, QR code profile card (`qrcode.react`), moderation queue, storage reset, feedback form, and account deletion.

## Setup & External Configuration

- **Firebase Phone OTP**: Provisioned project config lives in `firebase-applet-config.json`. To enable live SMS OTP, open Firebase Console -> **Authentication -> Sign-in method -> Phone** and enable it, then add test phone numbers for zero-cost testing.
- **Firestore Security Rules**: Deployed from `firestore.rules` (strictly separating public `/users/{uid}` from owner-only `/userPrivate/{uid}`).
- **Push Notifications (FCM)**: Set `VITE_FIREBASE_VAPID_KEY` in `.env` from Firebase Console -> Cloud Messaging -> Web Push certificates. `public/firebase-messaging-sw.js` is included.
- **TURN Server for Strict NAT Calling**: Set `VITE_TURN_SERVER_URL`, `VITE_TURN_USERNAME`, and `VITE_TURN_CREDENTIAL` in `.env`.
- **Gemini AI Study Assistant**: Set `GEMINI_API_KEY` on the server (managed via Secrets in AI Studio). Never place this key in client-side code.

## Running Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Run unit tests with:

```bash
npx tsx --test src/utils/validation.test.ts
```

## Convert to Android App (Capacitor)

```bash
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init CampusConnect com.campusconnect.app --web-dir=dist
npx cap add android
npx cap sync android
npx cap open android
```

Build and sign the APK or AAB from Android Studio.
