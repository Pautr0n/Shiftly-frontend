import axios from 'axios';
import type { ApiError } from '@/types/api.types';

export function createApiError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const statusCode = error.response?.status ?? 500;
    const responseData = error.response?.data as Record<string, unknown> | undefined;
    return {
      statusCode,
      message:
        (typeof responseData?.message === 'string' && responseData.message) ||
        error.message ||
        'An unexpected error occurred',
      errorCode: responseData?.errorCode as string | undefined,
      timestamp: responseData?.timestamp as string | undefined,
    };
  }
  return {
    statusCode: 500,
    message: 'An unexpected error occurred',
  };
}
