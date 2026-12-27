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
import { DeviceEventEmitter, NativeModules, PermissionsAndroid, Platform } from 'react-native';
import { handleNotificationNavigation, type NotificationRouteData } from '../navigation/deepLink';
import { adminService } from '../services/admin/adminService';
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
  const role = authStore.getRole();
  if (role !== 'student' && role !== 'admin') return null;

  try {
    const allowed = await requestNotificationPermission();
    if (!allowed) return null;

    const messagingInstance = getMessaging();
    const token = await getToken(messagingInstance);
    if (token) {
      if (role === 'admin') {
        await adminService.saveFCMToken(token);
      } else {
        await studentService.saveFCMToken(token);
      }
      return token;
    }
  } catch {
    // Gracefully fail when Firebase native config or Play Services are unavailable.
  }
  return null;
}

function displayLocalNotification(
  title: string,
  body: string,
  tag: string,
  data?: Record<string, unknown>
): boolean {
  if (Platform.OS !== 'android') return false;
  try {
    const mod = NativeModules.LocalNotificationModule as
      | {
          showNotification?: (
            t: string,
            b: string,
            id?: string,
            dataJson?: string
          ) => void;
        }
      | undefined;
    if (typeof mod?.showNotification === 'function') {
      const dataJson = data ? JSON.stringify(data) : undefined;
      mod.showNotification(title, body, tag, dataJson);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function startNotificationListeners(): void {
  if (listenersStarted) return;
  listenersStarted = true;

  try {
    const messagingInstance = getMessaging();

    const unsubForeground = onMessage(messagingInstance, async (remoteMessage) => {
      const key = getNotificationKey(remoteMessage);
      const title =
        remoteMessage.notification?.title ??
        (typeof remoteMessage.data?.title === 'string' ? remoteMessage.data.title : 'APJ Hall Alert');
      const body =
        remoteMessage.notification?.body ??
        (typeof remoteMessage.data?.body === 'string' ? remoteMessage.data.body : '');
      const shownNatively =
        title || body
          ? displayLocalNotification(
              title,
              body,
              key,
              remoteMessage.data as Record<string, unknown> | undefined
            )
          : false;
      if (!shownNatively) {
        triggerNotificationVibration(key);
      }

      const type = String(remoteMessage.data?.type ?? '').toLowerCase();
      if (type === 'notice') {
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.studentNotices });
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.unseenNoticeCount });
      } else if (type === 'concern') {
        queryClient.invalidateQueries({ queryKey: ['student', 'concerns'] });
      } else if (type === 'meal_reply') {
        queryClient.invalidateQueries({ queryKey: ['mess', 'thread'] });
        queryClient.invalidateQueries({ queryKey: ['mess', 'feed'] });
        queryClient.invalidateQueries({ queryKey: ['admin', 'mess', 'overview'] });
      }
    });

    const unsubOpened = onNotificationOpenedApp(messagingInstance, (remoteMessage) => {
      if (remoteMessage?.data) {
        handleNotificationNavigation(remoteMessage.data as NotificationRouteData);
      }
    });

    const unsubRefresh = onTokenRefresh(messagingInstance, async (newToken) => {
      const role = authStore.getRole();
      if (!newToken) return;
      try {
        if (role === 'student') {
          await studentService.saveFCMToken(newToken);
        } else if (role === 'admin') {
          await adminService.saveFCMToken(newToken);
        }
      } catch {
        // Will retry on next app open.
      }
    });

    const subLocalOpened = DeviceEventEmitter.addListener(
      'apjNotificationOpened',
      (dataJson: string) => {
        try {
          const parsed = JSON.parse(dataJson) as NotificationRouteData;
          handleNotificationNavigation(parsed);
        } catch {
          // Ignore malformed payload.
        }
      }
    );

    const localMod = NativeModules.LocalNotificationModule as
      | { consumePendingNotificationData?: () => Promise<string | null> }
      | undefined;
    localMod?.consumePendingNotificationData?.()
      .then((dataJson) => {
        if (!dataJson) return;
        const parsed = JSON.parse(dataJson) as NotificationRouteData;
        handleNotificationNavigation(parsed);
      })
      .catch(() => undefined);

    getInitialNotification(messagingInstance)
      .then((initialMessage) => {
        if (initialMessage?.data) {
          handleNotificationNavigation(initialMessage.data as NotificationRouteData);
        }
      })
      .catch(() => undefined);

    cleanupFns = [
      unsubForeground,
      unsubOpened,
      unsubRefresh,
      () => subLocalOpened.remove(),
    ];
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
