import { apiClient } from '../../api/axiosInstance';
import { API_ENDPOINTS } from '../../api/endpoints';
import type { ApiResponse } from '../../types/api';
import type {
  Admin,
  LoginAdminResponse,
  LoginStudentResponse,
  Student,
  UserRole,
} from '../../types/models';

export interface ChangePasswordPayload {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export const authService = {
  async loginStudent(regNumber: string, password: string): Promise<LoginStudentResponse> {
    const res = await apiClient.post<ApiResponse<LoginStudentResponse>>(
      API_ENDPOINTS.student.login,
      { regNumber: regNumber.trim(), password }
    );
    return res.data.data;
  },

  async loginAdmin(contactNumber: string, password: string): Promise<LoginAdminResponse> {
    const res = await apiClient.post<ApiResponse<LoginAdminResponse>>(
      API_ENDPOINTS.admin.login,
      { contactNumber: contactNumber.trim(), password }
    );
    return res.data.data;
  },

  async logout(role: UserRole): Promise<void> {
    const endpoint = role === 'admin' ? API_ENDPOINTS.admin.logout : API_ENDPOINTS.student.logout;
    await apiClient.post<ApiResponse<Record<string, never>>>(endpoint);
  },

  async getStudentMe(): Promise<Student> {
    const res = await apiClient.get<ApiResponse<Student>>(API_ENDPOINTS.student.me);
    return res.data.data;
  },

  async getAdminMe(): Promise<Admin> {
    const res = await apiClient.get<ApiResponse<Admin>>(API_ENDPOINTS.admin.me);
    return res.data.data;
  },

  async updatePassword(role: UserRole, payload: ChangePasswordPayload): Promise<void> {
    const endpoint =
      role === 'admin' ? API_ENDPOINTS.admin.updatePassword : API_ENDPOINTS.student.updatePassword;
    await apiClient.patch<ApiResponse<Record<string, never>>>(endpoint, payload);
  },
};
