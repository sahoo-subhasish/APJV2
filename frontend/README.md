# APJ-OUTR — Mobile App

Official React Native (`0.89.1`, TypeScript) Android & iOS mobile app for **APJ Hall of Residency, Odisha University of Technology and Research (OUTR), Bhubaneswar**.

---

## Features

### Students
- **Authentication:** Login with registration number & password (Keychain-backed token storage with automatic single-flight refresh).
- **Home:** Welcome screen, stacked daily mess menu (Breakfast / Lunch / Dinner), unread notices, and pending concerns for committee members / general secretary.
- **Notices:** YouTube-notification style list with per-notice read tracking and editorial full-width detail view.
- **Concerns:** Raise hostel concerns with optional photo upload, anonymous toggle for anti-ragging reports, lifecycle timeline (`Submitted → Forwarded → Resolved / Rejected`), and bottom-nav unresolved badge.
- **Committee Queue:** Scoped by `committeeSubjects` (general secretary receives all concerns) with resolve, reject, and forward-to-warden actions.
- **Mess & Reviews:**
  - Live `₹113/day` mess bill summary and weekly menu (`Mon–Sun`).
  - **QR Scanner:** Live camera scanner (`react-native-vision-camera` + barcode scanner) to log Breakfast, Lunch, and Dinner attendance.
  - **Full-screen Meal Reviews:** Rate meals (1–5 stars, comment, single optional photo) via the bottom-right **`+`** button on the **Reviews** tab. Ratings cannot be edited once posted (delete only).
  - **Twitter/X-Style Feed & Threads:** Everyone can read all meal reviews, expand long comments with **`more` / `less`**, preview photos fullscreen, and post threaded replies with role badges (**`Mess Admin`**, **`Mess Committee`**, **`Gen. Sec.`**, **`Warden`**). Live updates run silently every 3–5s + instant FCM push invalidation.
  - **History:** Clean minimal meal log with existing ratings, replies shortcut, and delete option.
- **Profile:** Hostel Presence toggle, Light/Dark/System theme (dynamic OUTR crest colors), Hostel Rules, Notifications settings, Change Password, Admin Contacts, and Developer LinkedIn link.

### Warden (`role: "warden"`)
- **Dashboard:** Executive overview (`Action Needed`, `Resolved`, `Notices`, `Students`) with `CONCERNS | NOTICES | STUDENTS` tabs.
- **Concerns:** Review forwarded concerns (anonymous anti-ragging identities masked) and resolve or reject them.
- **Notices:** Publish hostel-wide notices (with push notifications) and delete own notices.
- **Students Directory:** Notice-style searchable & filterable list (`All | Present | Absent | Committee`) with full student detail screen and one-tap call buttons for student & parent mobiles.

### Mess Admin (`role: "mess"`)
- **Dashboard:** Today's Breakfast / Lunch / Dinner student counts, unique students count, date switcher, average ratings, and live X-style meal reviews feed.
- **Dedicated Meal QR Screen:** High-contrast live QR display with serving window info and **Refresh QR Code** button (5-minute cooldown countdown).
- **Replies:** Reply to student meal reviews with the **`Mess Admin`** badge (strictly owner-only delete — cannot delete others' comments or access warden endpoints).

### App Polish & Notifications
- **Branding:** Named **`APJ-OUTR`**, official OUTR crest launcher icon (Android & iOS), and pure `#FFFFFF` white splash screen with larger OUTR crest in both Light and Dark modes.
- **Custom In-App Dialogs:** Smooth animated overlay dialogs replacing all native `Alert.alert` popups.
- **Push Notifications (FCM):** High-priority `apj_hostel_alerts` channel with single 1-second vibration for notifications and crisp single vibration for actions. Custom native Android `LocalNotificationModule` displays `BigTextStyle` notifications even in the foreground, and tapping a `meal_reply` notification opens and highlights that exact comment inside `MealThreadScreen`.

---

## Tech Stack

- **Core:** React Native `0.89.1`, TypeScript, `react-native-navigation` `^8.9.0`
- **State & Data:** TanStack React Query, Axios (Bearer auth + refresh interceptor), `react-native-keychain`, `@react-native-async-storage/async-storage`
- **Forms & Validation:** Formik, Yup
- **Media & Camera:** `react-native-vision-camera`, `react-native-vision-camera-barcode-scanner`, `react-native-image-picker`, `react-native-svg`
- **Notifications:** `@react-native-firebase/app`, `@react-native-firebase/messaging`, custom Android `LocalNotificationModule.kt`

---

## Folder Structure

```text
frontend/src/
  api/          axiosInstance.ts, endpoints.ts, interceptors.ts
  assets/       outr-logo.png
  config/       env.ts, constants.ts
  theme/        tokens.ts (OUTR Student Blue & Admin Terracotta palettes), ThemeContext.tsx
  store/        authStore.ts, themeStore.ts, dialogStore.ts
  services/     auth, students, concerns, meals, notices, admin
  hooks/        queries/, mutations/, useAuthState.ts, useDebounce.ts
  validation/   schemas.ts
  utils/        dialog.ts, formatters.ts, haptics.ts, vibration.ts, notifications.ts, errorMessage.ts, queryClient.ts
  types/        api.ts, models.ts, navigation.ts
  components/   common/, forms/, cards/, skeletons/, navigation/
  navigation/   AuthNavigator.ts, StudentNavigator.ts, AdminNavigator.ts, deepLink.ts, appBootstrap.ts, registerScreens.tsx
  screens/      auth/, student/, concerns/, mess/, profile/, admin/
```

---

## Getting Started

### 1. Install dependencies
```sh
cd frontend
npm install
```
*(Runs `patch-package` automatically via `postinstall` to apply the `react-native-navigation@8.9.0` compatibility patch for RN `0.89.1`.)*

### 2. Configure Backend URL
Edit [src/config/env.ts](src/config/env.ts):
- **Android Emulator:** set `CUSTOM_DEV_HOST = null` (uses `10.0.2.2:8000`)
- **iOS Simulator:** set `CUSTOM_DEV_HOST = null` (uses `localhost:8000`)
- **Physical Device (same Wi-Fi):** set `CUSTOM_DEV_HOST = '<YOUR_PC_LAN_IP>'`
- **Production:** update `PRODUCTION_API_URL`

### 3. Run Metro & App
```sh
# Start Metro
npm start

# Android (in a second terminal)
npx react-native run-android

# iOS (macOS only)
cd ios && pod install && cd ..
npx react-native run-ios
```

For USB testing on a physical Android phone:
```sh
adb reverse tcp:8081 tcp:8081
```

---

## Scripts

```sh
npm run typecheck   # TypeScript check (tsc --noEmit)
npm run lint        # ESLint
npm test            # Jest tests
```

---

## Notes
- Android & iOS Firebase config files (`google-services.json`, `GoogleService-Info.plist`) are configured for application/bundle ID `com.apjv2`.
- Keep backend admin SDK keys outside `frontend/` and never commit `.env` secrets.
- Before a production release: replace `HOSTEL_RULES_PLACEHOLDER` in `src/config/constants.ts`, switch `PRODUCTION_API_URL` to HTTPS, and replace `android:usesCleartextTraffic="true"` with a release network security config.
