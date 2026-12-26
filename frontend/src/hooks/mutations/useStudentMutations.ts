import { useMutation, useQueryClient } from '@tanstack/react-query';
import { studentService } from '../../services/students/studentService';
import { authStore } from '../../store/authStore';
import { QUERY_KEYS } from '../../utils/queryClient';

export function useToggleAttendance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => studentService.toggleAttendance(),
    onSuccess: (updatedStudent) => {
      authStore.setStudent(updatedStudent);
      qc.setQueryData(QUERY_KEYS.studentMe, updatedStudent);
    },
  });
}

export function useSaveFCMToken() {
  return useMutation({
    mutationFn: (fcmToken: string) => studentService.saveFCMToken(fcmToken),
  });
}
