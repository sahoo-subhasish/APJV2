import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  mealService,
  type DeleteMealRatingInput,
  type RateMealInput,
} from '../../services/meals/mealService';

export function useScanMealQR() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (token: string) => mealService.scanMealQR(token),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['student', 'meals'] });
    },
  });
}

export function useRateMeal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: RateMealInput) => mealService.rateMeal(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['student', 'meals'] });
    },
  });
}

export function useDeleteMealRating() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: DeleteMealRatingInput) => mealService.deleteMealRating(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['student', 'meals'] });
    },
  });
}
