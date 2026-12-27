import { apiClient } from '../../api/axiosInstance';
import { API_ENDPOINTS } from '../../api/endpoints';
import { ENV } from '../../config/env';
import type { ApiResponse } from '../../types/api';
import type {
  MealScanPayload,
  MealSlotState,
  MealType,
  MessBillPayload,
  MessMenuPayload,
  PickedImageFile,
  StudentMealsPayload,
} from '../../types/models';

export interface RateMealInput {
  mealId: string;
  mealEntryId: string;
  type: MealType;
  rating: number;
  comment?: string;
  image?: PickedImageFile | null;
}

export interface DeleteMealRatingInput {
  mealId: string;
  mealEntryId: string;
  type: MealType;
}

export const mealService = {
  async getStudentMeals(month?: string): Promise<StudentMealsPayload> {
    const res = await apiClient.get<ApiResponse<StudentMealsPayload>>(
      API_ENDPOINTS.student.meals,
      { params: month ? { month } : undefined }
    );
    return res.data.data;
  },

  async getMessBill(): Promise<MessBillPayload> {
    const res = await apiClient.get<ApiResponse<MessBillPayload>>(
      API_ENDPOINTS.student.messBill
    );
    return res.data.data;
  },

  async getMessMenu(): Promise<MessMenuPayload> {
    const res = await apiClient.get<ApiResponse<MessMenuPayload>>(
      API_ENDPOINTS.student.messMenu
    );
    return res.data.data;
  },

  async scanMealQR(token: string): Promise<MealScanPayload> {
    const res = await apiClient.post<ApiResponse<MealScanPayload>>(
      API_ENDPOINTS.student.scanMealQR,
      { token: token.trim() }
    );
    return res.data.data;
  },

  async rateMeal(input: RateMealInput): Promise<MealSlotState> {
    const formData = new FormData();
    formData.append('mealId', input.mealId);
    formData.append('mealEntryId', input.mealEntryId);
    formData.append('type', input.type);
    formData.append('rating', String(input.rating));
    if (input.comment !== undefined) {
      formData.append('comment', input.comment.trim());
    }
    if (input.image) {
      formData.append('ratingImage', {
        uri: input.image.uri,
        name: input.image.name,
        type: input.image.type,
      } as unknown as Blob);
    }

    const res = await apiClient.patch<ApiResponse<MealSlotState>>(
      API_ENDPOINTS.student.mealRating,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: ENV.UPLOAD_TIMEOUT_MS,
      }
    );
    return res.data.data;
  },

  async deleteMealRating(input: DeleteMealRatingInput): Promise<MealSlotState> {
    const res = await apiClient.delete<ApiResponse<MealSlotState>>(
      API_ENDPOINTS.student.deleteMealRating(input.mealEntryId, input.type),
      {
        params: { mealId: input.mealId },
        data: { mealId: input.mealId },
      }
    );
    return res.data.data;
  },
};
