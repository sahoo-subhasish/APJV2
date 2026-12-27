import { useQuery } from '@tanstack/react-query';
import { adminService } from '../../services/admin/adminService';
import type { MealType } from '../../types/models';
import { QUERY_KEYS } from '../../utils/queryClient';

export function useMessOverview(date?: string, type?: MealType) {
  return useQuery({
    queryKey: QUERY_KEYS.messOverview(date, type),
    queryFn: () => adminService.getMessOverview({ date, type }),
    staleTime: 10 * 1000,
    refetchInterval: 5000,
  });
}

export function useMessQRCurrent() {
  return useQuery({
    queryKey: QUERY_KEYS.messQRCurrent,
    queryFn: () => adminService.getCurrentMessQR(),
    staleTime: 15 * 1000,
    retry: false,
  });
}
