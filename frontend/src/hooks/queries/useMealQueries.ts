import { useQuery } from '@tanstack/react-query';
import { mealService } from '../../services/meals/mealService';
import { QUERY_KEYS } from '../../utils/queryClient';

export function useStudentMeals(month?: string) {
  return useQuery({
    queryKey: QUERY_KEYS.studentMeals(month),
    queryFn: () => mealService.getStudentMeals(month),
    staleTime: 60 * 1000,
  });
}

export function useMessBill() {
  return useQuery({
    queryKey: QUERY_KEYS.messBill,
    queryFn: () => mealService.getMessBill(),
    staleTime: 60 * 1000,
  });
}

export function useMessMenu() {
  return useQuery({
    queryKey: QUERY_KEYS.messMenu,
    queryFn: () => mealService.getMessMenu(),
    staleTime: 10 * 60 * 1000,
  });
}
