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

export interface StudentShellProps {
  initialTab?: StudentTabKey;
}

export interface ChangePasswordProps {
  role: 'student' | 'admin';
}
