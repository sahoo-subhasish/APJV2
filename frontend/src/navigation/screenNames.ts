export const SCREENS = {
  AUTH_LOGIN: 'apj.auth.Login',
  STUDENT_SHELL: 'apj.student.Shell',
  STUDENT_NOTICES: 'apj.student.Notices',
  STUDENT_NOTICE_DETAIL: 'apj.student.NoticeDetail',
  STUDENT_CREATE_CONCERN: 'apj.student.CreateConcern',
  STUDENT_CONCERN_DETAIL: 'apj.student.ConcernDetail',
  PROFILE_THEME: 'apj.profile.Theme',
  PROFILE_RULES: 'apj.profile.Rules',
  PROFILE_NOTIFICATIONS: 'apj.profile.Notifications',
  PROFILE_CHANGE_PASSWORD: 'apj.profile.ChangePassword',
  PROFILE_ADMIN_CONTACTS: 'apj.profile.AdminContacts',
  ADMIN_DASHBOARD: 'apj.admin.Dashboard',
  ADMIN_CONCERN_DETAIL: 'apj.admin.ConcernDetail',
  ADMIN_CREATE_NOTICE: 'apj.admin.CreateNotice',
  ADMIN_PROFILE: 'apj.admin.Profile',
  ADMIN_STUDENT_DETAIL: 'apj.admin.StudentDetail',
  ADMIN_MESS_QR: 'apj.admin.MessQR',
  MESS_THREAD: 'apj.mess.Thread',
  STUDENT_CREATE_MEAL_REVIEW: 'apj.student.CreateMealReview',
} as const;

export const STACKS = {
  AUTH: 'APJ_AUTH_STACK',
  STUDENT: 'APJ_STUDENT_STACK',
  ADMIN: 'APJ_ADMIN_STACK',
} as const;
