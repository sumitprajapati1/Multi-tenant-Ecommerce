/**
 * Standard API response wrapper
 * All endpoints return data in this format (via ResponseInterceptor)
 */
export class ResponseDto<T> {
  success: boolean;
  data: T;
  message?: string;
  timestamp: string;
}

/**
 * Paginated response wrapper
 */
export class PaginatedResponseDto<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  timestamp: string;
}

/**
 * Error response structure
 */
export class ErrorResponseDto {
  success: false;
  statusCode: number;
  message: string;
  errors?: any;
  timestamp: string;
  path: string;
}
