import { Vibration } from 'react-native';
import { VIBRATION_PATTERN_THREE_PULSE } from '../config/constants';

const recentNotificationIds = new Map<string, number>();
const DEDUPE_WINDOW_MS = 10000;

function pruneExpired(now: number): void {
  recentNotificationIds.forEach((timestamp, key) => {
    if (now - timestamp > DEDUPE_WINDOW_MS) {
      recentNotificationIds.delete(key);
    }
  });
}

/**
 * Triggers three distinct vibration pulses for incoming notifications
 * with deduplication so multiple listeners do not vibrate twice.
 */
export function triggerNotificationVibration(notificationKey?: string): void {
  const now = Date.now();
  pruneExpired(now);

  if (notificationKey) {
    const previous = recentNotificationIds.get(notificationKey);
    if (previous && now - previous < DEDUPE_WINDOW_MS) {
      return;
    }
    recentNotificationIds.set(notificationKey, now);
  }

  try {
    Vibration.cancel();
    Vibration.vibrate([...VIBRATION_PATTERN_THREE_PULSE], false);
  } catch {
    // Ignore on devices without vibration motor.
  }
}
