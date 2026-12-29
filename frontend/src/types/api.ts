export interface ApiSuccess<T> {
  success: true
  data: T
  meta?: { page: number; limit: number; total: number; pages: number }
}

export interface ApiErrorBody {
  success: false
  error: { code: string; message: string; details?: unknown }
}
