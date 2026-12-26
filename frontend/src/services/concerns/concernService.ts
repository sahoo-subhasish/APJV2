import { apiClient } from '../../api/axiosInstance';
import { API_ENDPOINTS } from '../../api/endpoints';
import { ENV } from '../../config/env';
import type { ApiResponse } from '../../types/api';
import type {
  CommitteeConcernsPayload,
  Concern,
  ConcernStatus,
  ConcernSubject,
  PickedImageFile,
} from '../../types/models';

export interface ConcernFilters {
  status?: ConcernStatus;
  subject?: ConcernSubject;
  search?: string;
}

export interface CreateConcernInput {
  subject: ConcernSubject;
  complaint: string;
  image?: PickedImageFile | null;
  isAnonymous?: boolean;
}

export const concernService = {
  async getMyConcerns(filters?: ConcernFilters): Promise<Concern[]> {
    const res = await apiClient.get<ApiResponse<Concern[]>>(API_ENDPOINTS.student.concerns, {
      params: filters,
    });
    return res.data.data;
  },

  async getCommitteeConcerns(filters?: ConcernFilters): Promise<CommitteeConcernsPayload> {
    const res = await apiClient.get<ApiResponse<CommitteeConcernsPayload>>(
      API_ENDPOINTS.student.committeeConcerns,
      { params: filters }
    );
    return res.data.data;
  },

  async getConcernById(concernId: string): Promise<Concern> {
    const res = await apiClient.get<ApiResponse<Concern>>(
      API_ENDPOINTS.student.concernById(concernId)
    );
    return res.data.data;
  },

  async createConcern(input: CreateConcernInput): Promise<Concern> {
    const formData = new FormData();
    formData.append('subject', input.subject);
    formData.append('complaint', input.complaint.trim());
    if (input.subject === 'antiragging' && input.isAnonymous) {
      formData.append('isAnonymous', 'true');
    }
    if (input.image) {
      formData.append('concernImage', {
        uri: input.image.uri,
        name: input.image.name,
        type: input.image.type,
      } as unknown as Blob);
    }

    const res = await apiClient.post<ApiResponse<Concern>>(
      API_ENDPOINTS.student.concerns,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: ENV.UPLOAD_TIMEOUT_MS,
      }
    );
    return res.data.data;
  },

  async editConcern(concernId: string, newConcern: string): Promise<Concern> {
    const res = await apiClient.patch<ApiResponse<Concern>>(API_ENDPOINTS.student.concerns, {
      concernId,
      newConcern: newConcern.trim(),
    });
    return res.data.data;
  },

  async updateConcernImage(concernId: string, image: PickedImageFile): Promise<Concern> {
    const formData = new FormData();
    formData.append('concernId', concernId);
    formData.append('concernImage', {
      uri: image.uri,
      name: image.name,
      type: image.type,
    } as unknown as Blob);

    const res = await apiClient.patch<ApiResponse<Concern>>(
      API_ENDPOINTS.student.concernImage,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: ENV.UPLOAD_TIMEOUT_MS,
      }
    );
    return res.data.data;
  },

  async deleteConcern(concernId: string): Promise<void> {
    await apiClient.delete<ApiResponse<Record<string, never>>>(API_ENDPOINTS.student.concerns, {
      params: { concernId },
      data: { concernId },
    });
  },

  async forwardConcern(concernId: string, wardenId: string): Promise<Concern> {
    const res = await apiClient.patch<ApiResponse<Concern>>(
      API_ENDPOINTS.student.forwardConcern(wardenId),
      { concernId }
    );
    return res.data.data;
  },

  async updateConcernStatusAsStudent(
    concernId: string,
    status: 'resolved' | 'rejected'
  ): Promise<Concern> {
    const res = await apiClient.patch<ApiResponse<Concern>>(
      API_ENDPOINTS.student.concernStatus(status),
      { concernId }
    );
    return res.data.data;
  },
};
