import { apiClient } from '../../api/axiosInstance';
import { API_ENDPOINTS } from '../../api/endpoints';
import type { ApiResponse } from '../../types/api';
import type { StudentNoticesPayload } from '../../types/models';

export const noticeService = {
  async getStudentNotices(): Promise<StudentNoticesPayload> {
    const res = await apiClient.get<ApiResponse<StudentNoticesPayload>>(
      API_ENDPOINTS.student.notices
    );
    return res.data.data;
  },

  async getUnseenCount(): Promise<number> {
    const res = await apiClient.get<ApiResponse<{ unseenCount: number }>>(
      API_ENDPOINTS.student.unseenNoticeCount
    );
    return res.data.data.unseenCount;
  },

  async markNoticeRead(noticeId: string): Promise<{ noticeId: string; unseenCount: number }> {
    const res = await apiClient.patch<ApiResponse<{ noticeId: string; unseenCount: number }>>(
      API_ENDPOINTS.student.markNoticeRead(noticeId)
    );
    return res.data.data;
  },

  async markNoticesSeen(): Promise<{ lastSeenNoticeAt: string }> {
    const res = await apiClient.patch<ApiResponse<{ lastSeenNoticeAt: string }>>(
      API_ENDPOINTS.student.markNoticesSeen
    );
    return res.data.data;
  },
};
