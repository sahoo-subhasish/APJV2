import type { Concern, Notice, StudentTabKey } from './models';

export interface NoticeDetailProps {
  noticeId: string;
  initialNotice?: Notice;
}

export interface ConcernDetailProps {
  concernId: string;
  initialConcern?: Concern;
  isCommitteeView?: boolean;
}

export interface CreateConcernProps {
  onCreated?: () => void;
}

export interface AdminConcernDetailProps {
  concernId: string;
  initialConcern?: Concern;
}

export interface AdminStudentDetailProps {
  student: import('./models').Student;
}

export interface StudentShellProps {
  initialTab?: StudentTabKey;
}

export interface ChangePasswordProps {
  role: 'student' | 'admin';
}

export interface MealThreadProps {
  mealId: string;
  mealEntryId: string;
  type: import('./models').MealType;
  initialReview?: import('./models').MealReviewPostItem;
  highlightReplyId?: string;
}

export interface CreateMealReviewProps {
  mealId: string;
  mealEntryId: string;
  type: import('./models').MealType;
  date: string;
  onSubmitted?: () => void;
}
