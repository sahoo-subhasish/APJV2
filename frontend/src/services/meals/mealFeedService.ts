import { apiClient } from '../../api/axiosInstance';
import { API_ENDPOINTS } from '../../api/endpoints';
import type { ApiResponse } from '../../types/api';
import type {
  MealFeedPayload,
  MealReplyItem,
  MealThreadPayload,
  MealType,
} from '../../types/models';

export interface CreateReplyInput {
  mealId: string;
  mealEntryId: string;
  type: MealType;
  body: string;
  parentReplyId?: string | null;
}

export const mealFeedService = {
  async getMealFeed(params?: { date?: string; type?: MealType }): Promise<MealFeedPayload> {
    const res = await apiClient.get<ApiResponse<MealFeedPayload>>(
      API_ENDPOINTS.messFeed.feed,
      { params }
    );
    return res.data.data;
  },

  async getReviewThread(
    mealId: string,
    mealEntryId: string,
    type: MealType
  ): Promise<MealThreadPayload> {
    const res = await apiClient.get<ApiResponse<MealThreadPayload>>(
      API_ENDPOINTS.messFeed.replies(mealId, mealEntryId, type)
    );
    return res.data.data;
  },

  async createReply(input: CreateReplyInput): Promise<MealReplyItem> {
    const res = await apiClient.post<ApiResponse<MealReplyItem>>(
      API_ENDPOINTS.messFeed.replies(input.mealId, input.mealEntryId, input.type),
      {
        body: input.body.trim(),
        ...(input.parentReplyId ? { parentReplyId: input.parentReplyId } : {}),
      }
    );
    return res.data.data;
  },

  async deleteReply(replyId: string): Promise<void> {
    await apiClient.delete<ApiResponse<{ deletedId: string }>>(
      API_ENDPOINTS.messFeed.deleteReply(replyId)
    );
  },
};
