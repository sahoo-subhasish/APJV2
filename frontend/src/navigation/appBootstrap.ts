import { Navigation } from 'react-native-navigation';
import { installApiInterceptors } from '../api/interceptors';
import { authStore } from '../store/authStore';
import { themeStore } from '../store/themeStore';
import { syncNavigationTheme } from '../theme/ThemeContext';
import {
  startNotificationListeners,
  stopNotificationListeners,
  syncStudentFCMToken,
} from '../utils/notifications';
import { setAdminRoot } from './AdminNavigator';
import { setAuthRoot } from './AuthNavigator';
import { registerScreens } from './registerScreens';
import { setStudentRoot } from './StudentNavigator';

let appLaunched = false;

export function initializeApp(): void {
  installApiInterceptors();
  registerScreens();

  authStore.setUnauthorizedHandler(() => {
    stopNotificationListeners();
    setAuthRoot().catch(() => undefined);
  });

  Navigation.events().registerAppLaunchedListener(async () => {
    if (appLaunched) return;
    appLaunched = true;

    await themeStore.hydrate();
    syncNavigationTheme(themeStore.getPalette());

    const session = await authStore.hydrate();

    if (!session) {
      await setAuthRoot();
      return;
    }

    if (session.role === 'student') {
      await setStudentRoot('home');
      startNotificationListeners();
      syncStudentFCMToken().catch(() => undefined);
      return;
    }

    await setAdminRoot();
    startNotificationListeners();
    syncStudentFCMToken().catch(() => undefined);
  });
}
