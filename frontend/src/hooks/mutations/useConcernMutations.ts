import { useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService } from '../../services/admin/adminService';
import { concernService, type CreateConcernInput } from '../../services/concerns/concernService';
import type { PickedImageFile } from '../../types/models';
import { QUERY_KEYS } from '../../utils/queryClient';

export function useCreateConcern() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateConcernInput) => concernService.createConcern(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['student', 'concerns'] });
    },
  });
}

export function useEditConcern() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ concernId, newConcern }: { concernId: string; newConcern: string }) =>
      concernService.editConcern(concernId, newConcern),
    onSuccess: (updated) => {
      qc.setQueryData(QUERY_KEYS.concernDetail(updated._id), updated);
      qc.invalidateQueries({ queryKey: ['student', 'concerns'] });
    },
  });
}

export function useUpdateConcernImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ concernId, image }: { concernId: string; image: PickedImageFile }) =>
      concernService.updateConcernImage(concernId, image),
    onSuccess: (updated) => {
      qc.setQueryData(QUERY_KEYS.concernDetail(updated._id), updated);
      qc.invalidateQueries({ queryKey: ['student', 'concerns'] });
    },
  });
}

export function useDeleteConcern() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (concernId: string) => concernService.deleteConcern(concernId),
    onSuccess: (_, concernId) => {
      qc.removeQueries({ queryKey: QUERY_KEYS.concernDetail(concernId) });
      qc.invalidateQueries({ queryKey: ['student', 'concerns'] });
    },
  });
}

export function useForwardConcern() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ concernId, wardenId }: { concernId: string; wardenId: string }) =>
      concernService.forwardConcern(concernId, wardenId),
    onSuccess: (updated) => {
      qc.setQueryData(QUERY_KEYS.concernDetail(updated._id), updated);
      qc.invalidateQueries({ queryKey: ['student', 'concerns'] });
    },
  });
}

export function useUpdateConcernStatusStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ concernId, status }: { concernId: string; status: 'resolved' | 'rejected' }) =>
      concernService.updateConcernStatusAsStudent(concernId, status),
    onSuccess: (updated) => {
      qc.setQueryData(QUERY_KEYS.concernDetail(updated._id), updated);
      qc.invalidateQueries({ queryKey: ['student', 'concerns'] });
    },
  });
}

export function useUpdateConcernStatusAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ concernId, status }: { concernId: string; status: 'resolved' | 'rejected' }) =>
      adminService.updateConcernStatus(concernId, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.adminConcerns });
    },
  });
}
