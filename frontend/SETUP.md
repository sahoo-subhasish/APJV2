# APJ Hall of Residency — Mobile App Setup & Deliverables

React Native CLI (`0.89.1`, TypeScript) application for **APJ Hall of Residency, Odisha University of Technology and Research (OUTR)**.

---

## 1. Install Dependencies (Requires Internet)

This codebase was generated while the shell environment had no outbound internet access. Run these commands once your machine is online:

```bash
cd frontend
npm install
```

### Android
```bash
npx react-native run-android
```

### iOS (macOS + Xcode only)
1. Open `ios/APJV2.xcodeproj` in Xcode and ensure `ios/APJV2/GoogleService-Info.plist` is added to the **APJV2** target (**Copy Bundle Resources**).
2. Run:
```bash
cd ios && pod install && cd ..
npx react-native run-ios
```
3. For physical iOS push notifications, upload your Apple **APNs Authentication Key** in Firebase Console → **Project Settings** → **Cloud Messaging** → **Apple app configuration**.

---

## 2. Backend URL Configuration

Edit [src/config/env.ts](src/config/env.ts):
- **Android Emulator:** `http://10.0.2.2:8000/api/v1` (default)
- **iOS Simulator:** `http://localhost:8000/api/v1` (default)
- **Physical Phone (same Wi-Fi):** set `CUSTOM_DEV_HOST = '<YOUR_PC_LAN_IP>'`
- **Production:** set `PRODUCTION_API_URL = 'https://your-domain.com/api/v1'`

---

## 3. Firebase Configuration (Already Placed)

- Project ID: `apj-hostel-86795`
- Bundle / Application ID: `com.apjv2`
- Android: `android/app/google-services.json` (placed) + `com.google.gms.google-services` Gradle plugin configured
- iOS: `ios/APJV2/GoogleService-Info.plist` (placed) + `FirebaseApp.configure()` added in `AppDelegate.swift`
- Android Notification Channel: `apj_hostel_alerts` (`IMPORTANCE_HIGH`, vibration pattern `[0, 200, 140, 200, 140, 200]`) created in `MainApplication.kt` so **background & killed-state** FCM alerts trigger 3 distinct vibration pulses.

> **Note:** On iOS, custom vibration patterns for remote notifications in background/killed states are restricted by iOS itself; the 3-pulse JS vibration runs for foreground alerts.

---

## 4. Architecture

```
src/
  api/          axiosInstance.ts, endpoints.ts, interceptors.ts (Bearer + single-flight refresh)
  config/       env.ts, constants.ts (subjects, days, ₹113 rate, placeholder hostel rules)
  theme/        tokens.ts (high-contrast Light #FFF/#000 & Dark #000/#FFF), ThemeContext.tsx
  store/        authStore.ts (Keychain), themeStore.ts (AsyncStorage)
  services/     auth, students, concerns, meals, notices, admin
  hooks/        queries/, mutations/, useDebounce.ts, useAuthState.ts
  validation/   schemas.ts (Formik + Yup)
  utils/        formatters.ts, haptics.ts, vibration.ts, notifications.ts, errorMessage.ts, queryClient.ts
  types/        api.ts, models.ts, navigation.ts
  components/   common/, forms/, cards/, skeletons/, navigation/
  navigation/   AuthNavigator.ts, StudentNavigator.ts, AdminNavigator.ts, deepLink.ts, appBootstrap.ts
  screens/      auth/, student/, concerns/, mess/, profile/, admin/
```

---

## 5. Implemented API Integrations

### Student (`/api/v1/students`)
- `POST /login`, `POST /logout`, `POST /refresh-token`, `PATCH /update-password`, `GET /me`, `POST /fcm-token`
- `PATCH /attendance` (Hostel Presence toggle)
- `GET /concerns`, `GET /concerns/committee`, `GET /concerns/:concernId`
- `POST /concerns` (multipart `concernImage`), `PATCH /concerns`, `PATCH /concerns/image`, `DELETE /concerns`
- `PATCH /concerns/forward/:wardenId`, `PATCH /concerns/status/:status` (committee members)
- `GET /meals`, `GET /meals/bill`, `GET /mess/menu`
- `POST /meals/scan`, `PATCH /meals/rating`, `DELETE /meals/:mealEntryId/:type/rating`
- `GET /admins` (Admin Contacts & Forward Warden picker)
- `GET /notices`, `GET /notices/unseen-count`, `PATCH /notices/seen`

### Admin (`/api/v1/admin`)
- `POST /login`, `POST /logout`, `POST /refresh-token`, `PATCH /update-password`, `GET /me`
- `GET /concerns` (populated student & forwarder), `PATCH /concerns/status/:status` (warden role)
- `GET /notices`, `POST /notice/create`, `DELETE /notice/delete/:noticeId`

### Intentionally Skipped (Per Project Owner)
- Self-registration screens (accounts created manually)
- Mess QR display kiosk screen (separate app planned)
- Hostel Rules content uses labeled placeholder text until official rules are supplied

---

## 6. Checks to Run After `npm install`

```bash
npm run typecheck
npm run lint
npm test
```

## 7. Known Limitations / Action Items
1. **Packages not yet installed locally:** Outbound internet was offline during code generation, so `npm install`, `pod install`, Android/iOS builds, lint, and TypeScript checks against installed types must be run once online.
2. **Backend live test pending:** Atlas DNS (`_mongodb._tcp.cluster0.ob7nl4d.mongodb.net`) was unreachable from the offline shell session, so live end-to-end API testing with your test accounts (`25110455` / `8917559836`) should be run once online.
3. **`react-native-navigation` v8.9.0 & RN 0.89.1:** Verify Gradle/Xcode build after `npm install`. If `react-native-navigation` has a native compile issue with RN 0.89.1's `UIScene` or `loadReactNative` API, share the build error so we can patch or align the native bootstrap.
4. **Placeholder Hostel Rules:** Replace `HOSTEL_RULES_PLACEHOLDER` in `src/config/constants.ts` with official rules.
5. **Production Security:** Replace `android:usesCleartextTraffic="true"` with a release network security config once HTTPS is enabled.
