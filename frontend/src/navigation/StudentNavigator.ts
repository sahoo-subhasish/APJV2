import { Navigation } from 'react-native-navigation';
import type { StudentTabKey } from '../types/models';
import type {
  ChangePasswordProps,
  ConcernDetailProps,
  CreateConcernProps,
  CreateMealReviewProps,
  MealThreadProps,
  NoticeDetailProps,
  StudentShellProps,
} from '../types/navigation';
import { SCREENS, STACKS } from './screenNames';

export function setStudentRoot(initialTab: StudentTabKey = 'home'): Promise<string> {
  return Navigation.setRoot({
    root: {
      stack: {
        id: STACKS.STUDENT,
        children: [
          {
            component: {
              name: SCREENS.STUDENT_SHELL,
              passProps: { initialTab } satisfies StudentShellProps,
            },
          },
        ],
      },
    },
  });
}

export const StudentNavigator = {
  openNotices(componentId: string) {
    return Navigation.push(componentId, {
      component: { name: SCREENS.STUDENT_NOTICES },
    });
  },
  openNoticeDetail(componentId: string, passProps: NoticeDetailProps) {
    return Navigation.push(componentId, {
      component: { name: SCREENS.STUDENT_NOTICE_DETAIL, passProps },
    });
  },
  openCreateConcern(componentId: string, passProps?: CreateConcernProps) {
    return Navigation.push(componentId, {
      component: { name: SCREENS.STUDENT_CREATE_CONCERN, passProps },
    });
  },
  openConcernDetail(componentId: string, passProps: ConcernDetailProps) {
    return Navigation.push(componentId, {
      component: { name: SCREENS.STUDENT_CONCERN_DETAIL, passProps },
    });
  },
  openThemeSettings(componentId: string) {
    return Navigation.push(componentId, {
      component: { name: SCREENS.PROFILE_THEME },
    });
  },
  openHostelRules(componentId: string) {
    return Navigation.push(componentId, {
      component: { name: SCREENS.PROFILE_RULES },
    });
  },
  openNotificationSettings(componentId: string) {
    return Navigation.push(componentId, {
      component: { name: SCREENS.PROFILE_NOTIFICATIONS },
    });
  },
  openChangePassword(componentId: string, passProps: ChangePasswordProps = { role: 'student' }) {
    return Navigation.push(componentId, {
      component: { name: SCREENS.PROFILE_CHANGE_PASSWORD, passProps },
    });
  },
  openAdminContacts(componentId: string) {
    return Navigation.push(componentId, {
      component: { name: SCREENS.PROFILE_ADMIN_CONTACTS },
    });
  },
  openMealThread(componentId: string, passProps: MealThreadProps) {
    return Navigation.push(componentId, {
      component: { name: SCREENS.MESS_THREAD, passProps },
    });
  },
  openCreateMealReview(componentId: string, passProps: CreateMealReviewProps) {
    return Navigation.push(componentId, {
      component: { name: SCREENS.STUDENT_CREATE_MEAL_REVIEW, passProps },
    });
  },
  pop(componentId: string) {
    return Navigation.pop(componentId);
  },
};
