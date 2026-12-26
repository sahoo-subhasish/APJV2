import { Vibration } from 'react-native';
import ReactNativeHapticFeedback, {
  HapticFeedbackTypes,
} from 'react-native-haptic-feedback';

const HAPTIC_OPTIONS = {
  enableVibrateFallback: false,
  ignoreAndroidSystemSettings: false,
};

function triggerTick(type: HapticFeedbackTypes): void {
  try {
    ReactNativeHapticFeedback.trigger(type, HAPTIC_OPTIONS);
  } catch {
    // Gracefully ignore devices/simulators without haptic hardware.
  }
}

/**
 * Triggers a normal crisp single vibration without Android double-buzz patterns.
 */
function triggerSingleVibration(durationMs = 50): void {
  try {
    Vibration.cancel();
    Vibration.vibrate(durationMs);
  } catch {
    // Gracefully ignore devices/simulators without a vibration motor.
  }
}

export const haptics = {
  success: () => triggerSingleVibration(50),
  error: () => triggerSingleVibration(50),
  warning: () => triggerSingleVibration(50),
  light: () => triggerTick(HapticFeedbackTypes.impactLight),
  selection: () => triggerTick(HapticFeedbackTypes.selection),
};
