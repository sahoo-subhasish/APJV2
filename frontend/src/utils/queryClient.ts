import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      gcTime: 10 * 60 * 1000,
      retry: (failureCount, error) => {
        const status =
          typeof error === 'object' && error !== null && 'statusCode' in error
            ? Number((error as { statusCode: number }).statusCode)
            : 0;
        if (status >= 400 && status < 500) {
          return false;
        }
        return failureCount < 1;
      },
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 0,
    },
  },
});

export const QUERY_KEYS = {
  studentMe: ['student', 'me'] as const,
  studentConcerns: (filters?: { status?: string; subject?: string; search?: string }) =>
    ['student', 'concerns', filters ?? {}] as const,
  committeeConcerns: (filters?: { status?: string; subject?: string; search?: string }) =>
    ['student', 'concerns', 'committee', filters ?? {}] as const,
  concernDetail: (id: string) => ['concern', 'detail', id] as const,
  studentMeals: (month?: string) => ['student', 'meals', month ?? 'all'] as const,
  messBill: ['student', 'meals', 'bill'] as const,
  messMenu: ['student', 'mess', 'menu'] as const,
  studentNotices: ['student', 'notices'] as const,
  unseenNoticeCount: ['student', 'notices', 'unseen'] as const,
  adminContacts: ['student', 'admins'] as const,
  adminMe: ['admin', 'me'] as const,
  adminConcerns: ['admin', 'concerns'] as const,
  adminNotices: ['admin', 'notices'] as const,
} as const;
