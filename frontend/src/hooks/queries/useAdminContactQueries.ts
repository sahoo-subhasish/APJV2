import { useQuery } from '@tanstack/react-query';
import { studentService } from '../../services/students/studentService';
import { QUERY_KEYS } from '../../utils/queryClient';

export function useAdminContacts(role?: string, enabled = true) {
  return useQuery({
    queryKey: role ? [...QUERY_KEYS.adminContacts, role] : QUERY_KEYS.adminContacts,
    queryFn: () => studentService.getAdminContacts(role),
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}
