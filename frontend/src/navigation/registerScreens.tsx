import { Navigation } from 'react-native-navigation';
import { withAppProviders } from '../components/navigation/ScreenWrapper';
import { AdminConcernDetailScreen } from '../screens/admin/AdminConcernDetailScreen';
import { AdminDashboardScreen } from '../screens/admin/AdminDashboardScreen';
import { AdminProfileScreen } from '../screens/admin/AdminProfileScreen';
import { AdminStudentDetailScreen } from '../screens/admin/AdminStudentDetailScreen';
import { CreateNoticeScreen } from '../screens/admin/CreateNoticeScreen';
import { MessQRScreen } from '../screens/admin/MessQRScreen';
import { CreateMealReviewScreen } from '../screens/mess/CreateMealReviewScreen';
import { MealThreadScreen } from '../screens/mess/MealThreadScreen';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { ConcernDetailScreen } from '../screens/concerns/ConcernDetailScreen';
import { CreateConcernScreen } from '../screens/concerns/CreateConcernScreen';
import { AdminContactsScreen } from '../screens/profile/AdminContactsScreen';
import { ChangePasswordScreen } from '../screens/profile/ChangePasswordScreen';
import { HostelRulesScreen } from '../screens/profile/HostelRulesScreen';
import { NotificationSettingsScreen } from '../screens/profile/NotificationSettingsScreen';
import { ThemeSettingsScreen } from '../screens/profile/ThemeSettingsScreen';
import { NoticeDetailScreen } from '../screens/student/NoticeDetailScreen';
import { NoticesScreen } from '../screens/student/NoticesScreen';
import { StudentShellScreen } from '../screens/student/StudentShellScreen';
import { SCREENS } from './screenNames';

export function registerScreens(): void {
  Navigation.registerComponent(SCREENS.AUTH_LOGIN, () => withAppProviders(LoginScreen));
  Navigation.registerComponent(SCREENS.STUDENT_SHELL, () => withAppProviders(StudentShellScreen));
  Navigation.registerComponent(SCREENS.STUDENT_NOTICES, () => withAppProviders(NoticesScreen));
  Navigation.registerComponent(SCREENS.STUDENT_NOTICE_DETAIL, () =>
    withAppProviders(NoticeDetailScreen)
  );
  Navigation.registerComponent(SCREENS.STUDENT_CREATE_CONCERN, () =>
    withAppProviders(CreateConcernScreen)
  );
  Navigation.registerComponent(SCREENS.STUDENT_CONCERN_DETAIL, () =>
    withAppProviders(ConcernDetailScreen)
  );
  Navigation.registerComponent(SCREENS.PROFILE_THEME, () => withAppProviders(ThemeSettingsScreen));
  Navigation.registerComponent(SCREENS.PROFILE_RULES, () => withAppProviders(HostelRulesScreen));
  Navigation.registerComponent(SCREENS.PROFILE_NOTIFICATIONS, () =>
    withAppProviders(NotificationSettingsScreen)
  );
  Navigation.registerComponent(SCREENS.PROFILE_CHANGE_PASSWORD, () =>
    withAppProviders(ChangePasswordScreen)
  );
  Navigation.registerComponent(SCREENS.PROFILE_ADMIN_CONTACTS, () =>
    withAppProviders(AdminContactsScreen)
  );
  Navigation.registerComponent(SCREENS.ADMIN_DASHBOARD, () =>
    withAppProviders(AdminDashboardScreen)
  );
  Navigation.registerComponent(SCREENS.ADMIN_CONCERN_DETAIL, () =>
    withAppProviders(AdminConcernDetailScreen)
  );
  Navigation.registerComponent(SCREENS.ADMIN_CREATE_NOTICE, () =>
    withAppProviders(CreateNoticeScreen)
  );
  Navigation.registerComponent(SCREENS.ADMIN_PROFILE, () => withAppProviders(AdminProfileScreen));
  Navigation.registerComponent(SCREENS.ADMIN_STUDENT_DETAIL, () =>
    withAppProviders(AdminStudentDetailScreen)
  );
  Navigation.registerComponent(SCREENS.ADMIN_MESS_QR, () => withAppProviders(MessQRScreen));
  Navigation.registerComponent(SCREENS.MESS_THREAD, () => withAppProviders(MealThreadScreen));
  Navigation.registerComponent(SCREENS.STUDENT_CREATE_MEAL_REVIEW, () =>
    withAppProviders(CreateMealReviewScreen)
  );
}
