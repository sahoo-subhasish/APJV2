import {
  AuthorizationStatus,
  getInitialNotification,
  getMessaging,
  getToken,
  onMessage,
  onNotificationOpenedApp,
  onTokenRefresh,
  requestPermission,
  type RemoteMessage,
} from '@react-native-firebase/messaging';
import { PermissionsAndroid, Platform } from 'react-native';
import { handleNotificationNavigation, type NotificationRouteData } from '../navigation/deepLink';
import { studentService } from '../services/students/studentService';
import { authStore } from '../store/authStore';
import { QUERY_KEYS, queryClient } from '../utils/queryClient';
import { triggerNotificationVibration } from './vibration';

let listenersStarted = false;
let cleanupFns: Array<() => void> = [];

function getNotificationKey(remoteMessage: RemoteMessage): string {
  if (remoteMessage.messageId) return remoteMessage.messageId;
  const title = remoteMessage.notification?.title ?? '';
  const body = remoteMessage.notification?.body ?? '';
  const sent = remoteMessage.sentTime ?? 0;
  return `${title}|${body}|${sent}`;
}

export async function requestNotificationPermission(): Promise<boolean> {
  try {
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
      );
      if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
        return false;
      }
    }

    const messagingInstance = getMessaging();
    const status = await requestPermission(messagingInstance);
    return (
      status === AuthorizationStatus.AUTHORIZED ||
      status === AuthorizationStatus.PROVISIONAL
    );
  } catch {
    return false;
  }
}

export async function syncStudentFCMToken(): Promise<string | null> {
  if (authStore.getRole() !== 'student') return null;

  try {
    const allowed = await requestNotificationPermission();
    if (!allowed) return null;

    const messagingInstance = getMessaging();
    const token = await getToken(messagingInstance);
    if (token) {
      await studentService.saveFCMToken(token);
      return token;
    }
  } catch {
    // Gracefully fail when Firebase native config or Play Services are unavailable.
  }
  return null;
}

export function startNotificationListeners(): void {
  if (listenersStarted) return;
  listenersStarted = true;

  try {
    const messagingInstance = getMessaging();

    const unsubForeground = onMessage(messagingInstance, async (remoteMessage) => {
      const key = getNotificationKey(remoteMessage);
      triggerNotificationVibration(key);

      const type = String(remoteMessage.data?.type ?? '').toLowerCase();
      if (type === 'notice') {
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.studentNotices });
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.unseenNoticeCount });
      } else if (type === 'concern') {
        queryClient.invalidateQueries({ queryKey: ['student', 'concerns'] });
      }
    });

    const unsubOpened = onNotificationOpenedApp(messagingInstance, (remoteMessage) => {
      if (remoteMessage?.data) {
        handleNotificationNavigation(remoteMessage.data as NotificationRouteData);
      }
    });

    const unsubRefresh = onTokenRefresh(messagingInstance, async (newToken) => {
      if (authStore.getRole() === 'student' && newToken) {
        try {
          await studentService.saveFCMToken(newToken);
        } catch {
          // Will retry on next app open.
        }
      }
    });

    getInitialNotification(messagingInstance)
      .then((initialMessage) => {
        if (initialMessage?.data) {
          handleNotificationNavigation(initialMessage.data as NotificationRouteData);
        }
      })
      .catch(() => undefined);

    cleanupFns = [unsubForeground, unsubOpened, unsubRefresh];
  } catch {
    listenersStarted = false;
  }
}

export function stopNotificationListeners(): void {
  cleanupFns.forEach((fn) => fn());
  cleanupFns = [];
  listenersStarted = false;
}

/**
 * Called from index.js via setBackgroundMessageHandler.
 * Android background/killed-state 3-pulse vibration is handled by the
 * native high-importance notification channel created in MainApplication.kt.
 */
export async function handleBackgroundRemoteMessage(
  remoteMessage: RemoteMessage
): Promise<void> {
  if (!remoteMessage.notification) {
    triggerNotificationVibration(getNotificationKey(remoteMessage));
  }
}
