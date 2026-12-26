export type UserRole = 'student' | 'admin';

export type StudentRole = 'general' | 'committee-member' | 'general-secretary';

export type ConcernStatus = 'pending' | 'forwarded' | 'resolved' | 'rejected';

export type ConcernSubject =
  | 'electricity'
  | 'mess'
  | 'antiragging'
  | 'plumbing'
  | 'hygiene'
  | 'sports'
  | 'cultural'
  | 'antidrug';

export type MealType = 'breakfast' | 'lunch' | 'dinner';

export type DayOfWeek =
  | 'Sunday'
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday';

export interface Student {
  _id: string;
  fullName: string;
  regNumber: string;
  bed: 'A' | 'B';
  role: StudentRole;
  committeeSubjects?: ConcernSubject[];
  program: string;
  academicYear: string;
  branch: string;
  present: boolean;
  roomNumber: string;
  contactNumber: string;
  parentNumber: string;
  fcmToken?: string | null;
  lastSeenNoticeAt?: string | null;
  birthdate?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminConcernRef {
  concernId: string;
  forwardedBy: string;
}

export interface Admin {
  _id: string;
  fullName: string;
  role?: string;
  contactNumber: string;
  concerns?: AdminConcernRef[];
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminContact {
  _id: string;
  fullName: string;
  role?: string;
  contactNumber: string;
}

export interface StudentSummary {
  _id: string | null;
  fullName: string;
  regNumber: string;
  roomNumber: string;
  bed: 'A' | 'B' | string;
  branch: string;
  contactNumber?: string;
  role?: StudentRole;
}

export interface Concern {
  _id: string;
  studentId: string | StudentSummary;
  forwardedBy?: StudentSummary | null;
  complaint: string;
  complaintDate: string;
  status: ConcernStatus;
  subject: ConcernSubject;
  image?: string;
  isAnonymous?: boolean;
  wasForwarded?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CommitteeConcernsPayload {
  concerns: Concern[];
  counts: Record<ConcernStatus, number>;
  committeeSubjects?: string[];
}

export interface NoticeAuthor {
  _id: string;
  fullName: string;
  role?: string;
}

export interface Notice {
  _id: string;
  notice: string;
  adminId: string | NoticeAuthor;
  createdAt: string;
  updatedAt: string;
  isNew?: boolean;
}

export interface StudentNoticesPayload {
  notices: Notice[];
  unseenCount: number;
}

export interface MealSlotState {
  taken: boolean;
  rating?: number;
  comment?: string;
}

export interface MealEntry {
  _id: string;
  date: string;
  dateKey?: string;
  breakfast: MealSlotState;
  lunch: MealSlotState;
  dinner: MealSlotState;
}

export interface StudentMealsPayload {
  mealId: string | null;
  studentId: string;
  meals: MealEntry[];
  bill: number;
  totalDaysBilled: number;
  totalMealsTaken: number;
  ratePerDay: number;
}

export interface MessBillPayload {
  bill: number;
  totalDaysBilled: number;
  ratePerDay: number;
}

export interface MealScanPayload {
  dateKey: string;
  date: string;
  type: MealType;
  status: MealSlotState;
}

export interface MessMenuSlot {
  items: string[];
  startTime: string;
  endTime: string;
}

export interface MessMenuDay {
  _id: string;
  day: DayOfWeek;
  breakfast: MessMenuSlot;
  lunch: MessMenuSlot;
  dinner: MessMenuSlot;
}

export interface ActiveMealInfo {
  type: MealType;
  startsAt: string;
  expiresAt: string;
}

export interface MessMenuPayload {
  today: DayOfWeek;
  dateKey: string;
  todayMenu: MessMenuDay | null;
  activeMeal: ActiveMealInfo | null;
  menu: MessMenuDay[];
}

export interface LoginStudentResponse {
  student: Student;
  accessToken: string;
  refreshToken: string;
}

export interface LoginAdminResponse {
  admin: Admin;
  accessToken: string;
  refreshToken: string;
}

export interface RefreshTokenResponse {
  accessToken: string;
  refreshToken: string;
}

export interface PickedImageFile {
  uri: string;
  name: string;
  type: string;
}

export type ThemeMode = 'system' | 'light' | 'dark';

export type StudentTabKey = 'home' | 'concerns' | 'scan' | 'mess' | 'profile';
