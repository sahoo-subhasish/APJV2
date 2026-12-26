export interface ApiResponse<T> {
  statusCode: number;
  data: T;
  message: string;
  success: boolean;
}

export interface ApiErrorShape {
  statusCode: number;
  message: string;
  errors: unknown[];
  isNetworkError: boolean;
  isUnauthorized: boolean;
}
