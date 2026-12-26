import { Navigation } from 'react-native-navigation';
import type { AdminConcernDetailProps, ChangePasswordProps } from '../types/navigation';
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
