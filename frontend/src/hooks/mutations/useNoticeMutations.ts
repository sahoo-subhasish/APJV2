import { useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService } from '../../services/admin/adminService';
import { noticeService } from '../../services/notices/noticeService';
import type { StudentNoticesPayload } from '../../types/models';
import { QUERY_KEYS } from '../../utils/queryClient';

export function useMarkNoticeRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (noticeId: string) => noticeService.markNoticeRead(noticeId),
    onSuccess: (result) => {
      qc.setQueryData<StudentNoticesPayload>(QUERY_KEYS.studentNotices, (prev) => {
        if (!prev) return prev;
        const notices = prev.notices.map((n) =>
          n._id === result.noticeId ? { ...n, isNew: false } : n
        );
        return {
          notices,
          unseenCount: result.unseenCount,
        };
      });
      qc.setQueryData<number>(QUERY_KEYS.unseenNoticeCount, result.unseenCount);
      qc.invalidateQueries({ queryKey: QUERY_KEYS.studentNotices });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.unseenNoticeCount });
    },
  });
}

export function useMarkNoticesSeen() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => noticeService.markNoticesSeen(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.studentNotices });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.unseenNoticeCount });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.studentMe });
    },
  });
}

export function useCreateNotice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (notice: string) => adminService.createNotice(notice),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.adminNotices });
    },
  });
}

export function useDeleteNotice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (noticeId: string) => adminService.deleteNotice(noticeId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.adminNotices });
    },
  });
}
