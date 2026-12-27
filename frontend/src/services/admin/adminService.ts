import { apiClient } from '../../api/axiosInstance';
import { API_ENDPOINTS } from '../../api/endpoints';
import type { ApiResponse } from '../../types/api';
import type {
  Concern,
  MealType,
  MessOverviewPayload,
  MessQRPayload,
  Notice,
  Student,
} from '../../types/models';

export const adminService = {
  async getConcerns(): Promise<Concern[]> {
    const res = await apiClient.get<ApiResponse<Concern[]>>(API_ENDPOINTS.admin.concerns);
    return res.data.data;
  },

  async updateConcernStatus(
    concernId: string,
    status: 'resolved' | 'rejected'
  ): Promise<Concern> {
    const res = await apiClient.patch<ApiResponse<Concern>>(
      API_ENDPOINTS.admin.concernStatus(status),
      { concernId }
    );
    return res.data.data;
  },

  async getNotices(): Promise<Notice[]> {
    const res = await apiClient.get<ApiResponse<Notice[]>>(API_ENDPOINTS.admin.notices);
    return res.data.data;
  },

  async createNotice(notice: string): Promise<Notice> {
    const res = await apiClient.post<ApiResponse<Notice>>(API_ENDPOINTS.admin.createNotice, {
      notice: notice.trim(),
    });
    return res.data.data;
  },

  async deleteNotice(noticeId: string): Promise<void> {
    await apiClient.delete<ApiResponse<Record<string, never>>>(
      API_ENDPOINTS.admin.deleteNotice(noticeId)
    );
  },

  async getStudents(): Promise<Student[]> {
    const res = await apiClient.get<ApiResponse<Student[]>>(API_ENDPOINTS.admin.students);
    return res.data.data;
  },

  async getMessOverview(params?: { date?: string; type?: MealType }): Promise<MessOverviewPayload> {
    const res = await apiClient.get<ApiResponse<MessOverviewPayload>>(
      API_ENDPOINTS.admin.messOverview,
      { params }
    );
    return res.data.data;
  },

  async getCurrentMessQR(): Promise<MessQRPayload> {
    const res = await apiClient.get<ApiResponse<MessQRPayload>>(
      API_ENDPOINTS.admin.messQRCurrent
    );
    return res.data.data;
  },

  async regenerateMessQR(): Promise<MessQRPayload> {
    const res = await apiClient.post<ApiResponse<MessQRPayload>>(
      API_ENDPOINTS.admin.messQRRegenerate
    );
    return res.data.data;
  },

  async saveFCMToken(fcmToken: string): Promise<void> {
    await apiClient.post<ApiResponse<Record<string, never>>>(API_ENDPOINTS.admin.fcmToken, {
      fcmToken,
    });
  },
};
