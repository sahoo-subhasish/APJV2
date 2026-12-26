import { useQuery } from '@tanstack/react-query';
import { adminService } from '../../services/admin/adminService';
import { concernService, type ConcernFilters } from '../../services/concerns/concernService';
import { QUERY_KEYS } from '../../utils/queryClient';

export function useStudentConcerns(filters?: ConcernFilters) {
  return useQuery({
    queryKey: QUERY_KEYS.studentConcerns(filters),
    queryFn: () => concernService.getMyConcerns(filters),
    staleTime: 30 * 1000,
  });
}

export function useCommitteeConcerns(filters?: ConcernFilters, enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.committeeConcerns(filters),
    queryFn: () => concernService.getCommitteeConcerns(filters),
    enabled,
    staleTime: 30 * 1000,
  });
}

export function useConcernById(concernId: string, enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.concernDetail(concernId),
    queryFn: () => concernService.getConcernById(concernId),
    enabled: enabled && Boolean(concernId),
    staleTime: 15 * 1000,
  });
}

export function useAdminConcerns() {
  return useQuery({
    queryKey: QUERY_KEYS.adminConcerns,
    queryFn: () => adminService.getConcerns(),
    staleTime: 30 * 1000,
  });
}
