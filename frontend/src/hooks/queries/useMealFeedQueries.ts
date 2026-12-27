import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  mealFeedService,
  type CreateReplyInput,
} from '../../services/meals/mealFeedService';
import type { MealThreadPayload, MealType } from '../../types/models';
import { QUERY_KEYS } from '../../utils/queryClient';

export function useMealFeed(date?: string, type?: MealType, enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.mealFeed(date, type),
    queryFn: () => mealFeedService.getMealFeed({ date, type }),
    staleTime: 10 * 1000,
    refetchInterval: enabled ? 5000 : false,
  });
}

export function useMealThread(mealId: string, mealEntryId: string, type: MealType) {
  return useQuery({
    queryKey: QUERY_KEYS.mealThread(mealId, mealEntryId, type),
    queryFn: () => mealFeedService.getReviewThread(mealId, mealEntryId, type),
    staleTime: 5 * 1000,
    refetchInterval: 3000,
  });
}

export function useCreateMealReply() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateReplyInput) => mealFeedService.createReply(input),
    onSuccess: (createdReply, vars) => {
      const threadKey = QUERY_KEYS.mealThread(vars.mealId, vars.mealEntryId, vars.type);
      // Append immediately for instant social-media feel before background sync
      qc.setQueryData<MealThreadPayload>(threadKey, (prev) => {
        if (!prev) return prev;
        if (prev.replies.some((r) => r._id === createdReply._id)) return prev;
        return {
          review: {
            ...prev.review,
            replyCount: (prev.review.replyCount ?? 0) + 1,
          },
          replies: [...prev.replies, createdReply],
        };
      });
      qc.invalidateQueries({ queryKey: threadKey });
      qc.invalidateQueries({ queryKey: ['mess', 'feed'] });
      qc.invalidateQueries({ queryKey: ['admin', 'mess', 'overview'] });
    },
  });
}

export function useDeleteMealReply() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (replyId: string) => mealFeedService.deleteReply(replyId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['mess', 'thread'] });
      qc.invalidateQueries({ queryKey: ['mess', 'feed'] });
      qc.invalidateQueries({ queryKey: ['admin', 'mess', 'overview'] });
    },
  });
}
