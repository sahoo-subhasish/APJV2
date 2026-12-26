import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authService, type ChangePasswordPayload } from '../../services/auth/authService';
import { authStore } from '../../store/authStore';
import type { UserRole } from '../../types/models';

export function useLoginStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ regNumber, password }: { regNumber: string; password: string }) =>
      authService.loginStudent(regNumber, password),
    onSuccess: async (data) => {
      qc.clear();
      await authStore.setStudentSession({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        student: data.student,
      });
    },
  });
}

export function useLoginAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ contactNumber, password }: { contactNumber: string; password: string }) =>
      authService.loginAdmin(contactNumber, password),
    onSuccess: async (data) => {
      qc.clear();
      await authStore.setAdminSession({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        admin: data.admin,
      });
    },
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (role: UserRole) => {
      try {
        await authService.logout(role);
      } catch {
        // Always clear local credentials even if server logout fails/offline.
      }
    },
    onSuccess: async () => {
      qc.clear();
      await authStore.clearSession({ triggerRedirect: true });
    },
  });
}

export function useUpdatePassword(role: UserRole) {
  return useMutation({
    mutationFn: (payload: ChangePasswordPayload) => authService.updatePassword(role, payload),
  });
}
