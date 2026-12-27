import { Navigation } from 'react-native-navigation';
import type {
  AdminConcernDetailProps,
  AdminStudentDetailProps,
  ChangePasswordProps,
  MealThreadProps,
} from '../types/navigation';
import { SCREENS, STACKS } from './screenNames';

export function setAdminRoot(): Promise<string> {
  return Navigation.setRoot({
    root: {
      stack: {
        id: STACKS.ADMIN,
        children: [
          {
            component: {
              name: SCREENS.ADMIN_DASHBOARD,
            },
          },
        ],
      },
    },
  });
}

export const AdminNavigator = {
  openConcernDetail(componentId: string, passProps: AdminConcernDetailProps) {
    return Navigation.push(componentId, {
      component: { name: SCREENS.ADMIN_CONCERN_DETAIL, passProps },
    });
  },
  openCreateNotice(componentId: string) {
    return Navigation.push(componentId, {
      component: { name: SCREENS.ADMIN_CREATE_NOTICE },
    });
  },
  openProfile(componentId: string) {
    return Navigation.push(componentId, {
      component: { name: SCREENS.ADMIN_PROFILE },
    });
  },
  openStudentDetail(componentId: string, passProps: AdminStudentDetailProps) {
    return Navigation.push(componentId, {
      component: { name: SCREENS.ADMIN_STUDENT_DETAIL, passProps },
    });
  },
  openMessQR(componentId: string) {
    return Navigation.push(componentId, {
      component: { name: SCREENS.ADMIN_MESS_QR },
    });
  },
  openMealThread(componentId: string, passProps: MealThreadProps) {
    return Navigation.push(componentId, {
      component: { name: SCREENS.MESS_THREAD, passProps },
    });
  },
  openThemeSettings(componentId: string) {
    return Navigation.push(componentId, {
      component: { name: SCREENS.PROFILE_THEME },
    });
  },
  openChangePassword(componentId: string, passProps: ChangePasswordProps = { role: 'admin' }) {
    return Navigation.push(componentId, {
      component: { name: SCREENS.PROFILE_CHANGE_PASSWORD, passProps },
    });
  },
  pop(componentId: string) {
    return Navigation.pop(componentId);
  },
};
