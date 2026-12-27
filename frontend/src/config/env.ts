import { Platform } from 'react-native';

/**
 * Single source of truth for API configuration.
 * Update LAN_HOST or PRODUCTION_API_URL when testing on a physical device
 * or deploying the backend.
 */
const DEV_PORT = 8000;
const ANDROID_EMULATOR_HOST = '10.0.2.2';
const IOS_SIMULATOR_HOST = 'localhost';

// Replace with your PC's Wi-Fi IP (e.g. '192.168.1.42') for physical devices.
const CUSTOM_DEV_HOST: string | null = '10.160.167.185';

// Replace when deploying backend over HTTPS.
const PRODUCTION_API_URL = 'https://api.example.com/api/v1';

const getDevBaseUrl = (): string => {
  const host =
    CUSTOM_DEV_HOST ??
    Platform.select({
      android: ANDROID_EMULATOR_HOST,
      ios: IOS_SIMULATOR_HOST,
      default: IOS_SIMULATOR_HOST,
    });
  return `http://${host}:${DEV_PORT}/api/v1`;
};

export const ENV = {
  API_BASE_URL: __DEV__ ? getDevBaseUrl() : PRODUCTION_API_URL,
  API_TIMEOUT_MS: 20000,
  UPLOAD_TIMEOUT_MS: 45000,
  NOTIFICATION_CHANNEL_ID: 'apj_hostel_alerts',
  NOTIFICATION_CHANNEL_NAME: 'APJ Hostel Alerts',
} as const;
