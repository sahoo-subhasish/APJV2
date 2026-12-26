import { Navigation } from 'react-native-navigation';
import { authStore } from '../store/authStore';
import { SCREENS, STACKS } from './screenNames';
import { setStudentRoot } from './StudentNavigator';

export interface NotificationRouteData {
  type?: string;
  noticeId?: string;
  concernId?: string;
  dateKey?: string;
}

/**
 * Handles navigation when a user taps a push notification from
 * backend payloads:
 *  - Notices: { type: "notice", noticeId }
 *  - Concerns: { type: "concern", concernId, subject }
 *  - Meal Live: { type: "breakfast" | "lunch" | "dinner", dateKey }
 */
export async function handleNotificationNavigation(
  data?: NotificationRouteData
): Promise<void> {
  if (!data?.type) return;
  if (authStore.getRole() !== 'student') return;

  const type = data.type.toLowerCase();

  if (type === 'notice') {
    try {
      if (data.noticeId) {
        await Navigation.push(STACKS.STUDENT, {
          component: {
            name: SCREENS.STUDENT_NOTICE_DETAIL,
            passProps: { noticeId: data.noticeId },
          },
        });
      } else {
        await Navigation.push(STACKS.STUDENT, {
          component: { name: SCREENS.STUDENT_NOTICES },
        });
      }
    } catch {
      await setStudentRoot('home');
    }
    return;
  }

  if (type === 'concern') {
    try {
      if (data.concernId) {
        await Navigation.push(STACKS.STUDENT, {
          component: {
            name: SCREENS.STUDENT_CONCERN_DETAIL,
            passProps: { concernId: data.concernId, isCommitteeView: true },
          },
        });
      } else {
        await setStudentRoot('concerns');
      }
    } catch {
      await setStudentRoot('concerns');
    }
    return;
  }

  if (type === 'breakfast' || type === 'lunch' || type === 'dinner') {
    await setStudentRoot('scan');
  }
}
