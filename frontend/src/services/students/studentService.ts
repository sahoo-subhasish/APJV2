import { apiClient } from '../../api/axiosInstance';
import { API_ENDPOINTS } from '../../api/endpoints';
import type { ApiResponse } from '../../types/api';
import type { AdminContact, Student } from '../../types/models';

export const studentService = {
  async toggleAttendance(): Promise<Student> {
    const res = await apiClient.patch<ApiResponse<Student>>(API_ENDPOINTS.student.attendance);
    return res.data.data;
  },

  async saveFCMToken(fcmToken: string): Promise<void> {
    await apiClient.post<ApiResponse<Record<string, never>>>(API_ENDPOINTS.student.fcmToken, {
      fcmToken,
    });
  },

  async getAdminContacts(role?: string): Promise<AdminContact[]> {
    const res = await apiClient.get<ApiResponse<AdminContact[]>>(API_ENDPOINTS.student.admins, {
      params: role ? { role } : undefined,
    });
    return res.data.data;
  },
};
