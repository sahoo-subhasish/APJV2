import ReactNativeHapticFeedback, {
  HapticFeedbackTypes,
} from 'react-native-haptic-feedback';

const HAPTIC_OPTIONS = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

function trigger(type: HapticFeedbackTypes): void {
  try {
    ReactNativeHapticFeedback.trigger(type, HAPTIC_OPTIONS);
  } catch {
    // Gracefully ignore devices/simulators without haptic hardware.
  }
}

export const haptics = {
  success: () => trigger(HapticFeedbackTypes.notificationSuccess),
  error: () => trigger(HapticFeedbackTypes.notificationError),
  warning: () => trigger(HapticFeedbackTypes.notificationWarning),
  light: () => trigger(HapticFeedbackTypes.impactLight),
  selection: () => trigger(HapticFeedbackTypes.selection),
};
