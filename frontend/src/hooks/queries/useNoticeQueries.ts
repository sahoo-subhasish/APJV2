import { useQuery } from '@tanstack/react-query';
import { adminService } from '../../services/admin/adminService';
import { noticeService } from '../../services/notices/noticeService';
import { QUERY_KEYS } from '../../utils/queryClient';

export function useStudentNotices() {
  return useQuery({
    queryKey: QUERY_KEYS.studentNotices,
    queryFn: () => noticeService.getStudentNotices(),
    staleTime: 30 * 1000,
  });
}

export function useUnseenNoticeCount() {
  return useQuery({
    queryKey: QUERY_KEYS.unseenNoticeCount,
    queryFn: () => noticeService.getUnseenCount(),
    staleTime: 30 * 1000,
  });
}

export function useAdminNotices() {
  return useQuery({
    queryKey: QUERY_KEYS.adminNotices,
    queryFn: () => adminService.getNotices(),
    staleTime: 30 * 1000,
  });
}
