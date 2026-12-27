import { useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService } from '../../services/admin/adminService';
import { QUERY_KEYS } from '../../utils/queryClient';

export function useRegenerateMessQR() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => adminService.regenerateMessQR(),
    onSuccess: (data) => {
      qc.setQueryData(QUERY_KEYS.messQRCurrent, data);
    },
  });
}
