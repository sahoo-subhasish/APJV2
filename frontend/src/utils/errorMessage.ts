import type { ApiErrorShape } from '../types/api';

export function isApiErrorShape(error: unknown): error is ApiErrorShape {
  return (
    typeof error === 'object' &&
    error !== null &&
    'statusCode' in error &&
    'message' in error
  );
}

export function getUserFriendlyError(
  error: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  if (isApiErrorShape(error)) {
    if (error.isNetworkError) {
      return 'Unable to reach the server. Check your internet connection and try again.';
    }
    if (error.message?.trim()) {
      return error.message;
    }
  }

  if (error instanceof Error && error.message?.trim()) {
    return error.message;
  }

  return fallback;
}
