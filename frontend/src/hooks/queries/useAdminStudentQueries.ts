import { useQuery } from '@tanstack/react-query';
import { adminService } from '../../services/admin/adminService';
import { QUERY_KEYS } from '../../utils/queryClient';

export function useAdminStudents(enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.adminStudents,
    queryFn: () => adminService.getStudents(),
    staleTime: 60 * 1000,
    enabled,
  });
}
