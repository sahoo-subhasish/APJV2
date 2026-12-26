import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { authService } from '../../services/auth/authService';
import { authStore } from '../../store/authStore';
import { QUERY_KEYS } from '../../utils/queryClient';

export function useStudentMe(enabled = true) {
  const query = useQuery({
    queryKey: QUERY_KEYS.studentMe,
    queryFn: () => authService.getStudentMe(),
    enabled,
    staleTime: 2 * 60 * 1000,
  });

  useEffect(() => {
    if (query.data) {
      authStore.setStudent(query.data);
    }
  }, [query.data]);

  return query;
}

export function useAdminMe(enabled = true) {
  const query = useQuery({
    queryKey: QUERY_KEYS.adminMe,
    queryFn: () => authService.getAdminMe(),
    enabled,
    staleTime: 2 * 60 * 1000,
  });

  useEffect(() => {
    if (query.data) {
      authStore.setAdmin(query.data);
    }
  }, [query.data]);

  return query;
}
