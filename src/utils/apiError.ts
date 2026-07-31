import axios from 'axios';

interface ApiErrorPayload {
  message?: string;
}

export function getApiErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    return error.response?.data?.message || fallback;
  }
  return error instanceof Error && error.message ? error.message : fallback;
}
