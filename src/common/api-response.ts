import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Request, Response } from 'express';
import { STATUS_CODES, StatusCode, ERROR_CODES, ErrorCode } from './constants';

// ============================================================================
// INTERFACES
// ============================================================================

/**
 * Pagination metadata interface
 */
export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

/**
 * Standard API Response Interface
 */
export interface ApiResponse<T = any> {
  acknowledged: boolean;
  success: boolean;
  statusCode: StatusCode | number;
  message: string;
  data?: T;
  error?: {
    code: ErrorCode | string;
    details?: any;
  };
  meta?: {
    timestamp: string;
    requestId?: string;
    pagination?: PaginationMeta;
  };
}

/**
 * Success Response Type
 */
export interface ApiSuccessResponse<T = any> extends Omit<ApiResponse<T>, 'error'> {
  success: true;
  data: T;
}

/**
 * Error Response Type
 */
export interface ApiErrorResponse extends Omit<ApiResponse, 'data'> {
  success: false;
  error: {
    code: ErrorCode | string;
    details?: any;
  };
}

/**
 * Paginated Response Type
 */
export interface ApiPaginatedResponse<T = any> extends ApiSuccessResponse<T[]> {
  meta: {
    timestamp: string;
    requestId?: string;
    pagination: PaginationMeta;
  };
}

// ============================================================================
// RESPONSE INTERCEPTOR
// ============================================================================

/**
 * Global Response Interceptor
 * Automatically wraps all successful responses in a standard format
 */
@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, ApiResponse<T>> {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponse<T>> {
    const ctx = context.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();

    return next.handle().pipe(
      map((data) => {
        const statusCode = response.statusCode || STATUS_CODES.OK;

        // If response is already formatted as ApiResponse, return as is
        if (data && typeof data === 'object' && 'acknowledged' in data && 'success' in data) {
          return data;
        }

        // Handle pagination response
        const isPaginated = data && typeof data === 'object' && 'items' in data && 'meta' in data;

        const formattedResponse: ApiResponse<T> = {
          acknowledged: true,
          success: true,
          statusCode,
          message: this.getSuccessMessage(statusCode, request.method),
          data: isPaginated ? data.items : data,
          meta: {
            timestamp: new Date().toISOString(),
            requestId: request.headers['x-request-id'] || undefined,
            ...(isPaginated && { pagination: data.meta }),
          },
        };

        return formattedResponse;
      }),
    );
  }

  private getSuccessMessage(statusCode: number, method: string): string {
    switch (statusCode) {
      case STATUS_CODES.CREATED:
        return 'Resource created successfully';
      case STATUS_CODES.NO_CONTENT:
        return 'Operation completed successfully';
      case STATUS_CODES.ACCEPTED:
        return 'Request accepted for processing';
      default:
        switch (method) {
          case 'POST':
            return 'Resource created successfully';
          case 'PUT':
          case 'PATCH':
            return 'Resource updated successfully';
          case 'DELETE':
            return 'Resource deleted successfully';
          default:
            return 'Request completed successfully';
        }
    }
  }
}

// ============================================================================
// EXCEPTION FILTER
// ============================================================================

/**
 * Global HTTP Exception Filter
 * Catches all exceptions and formats them in the standard API response format
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let statusCode: number;
    let message: string;
    let errorCode: string;
    let details: any = undefined;

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
        errorCode = this.mapStatusToErrorCode(statusCode);
      } else if (typeof exceptionResponse === 'object') {
        const responseObj = exceptionResponse as Record<string, any>;
        message = responseObj.message || exception.message;
        errorCode = responseObj.errorCode || this.mapStatusToErrorCode(statusCode);
        details = responseObj.details || responseObj.errors || undefined;

        // Handle class-validator errors
        if (Array.isArray(message)) {
          details = message;
          message = 'Validation failed';
          errorCode = ERROR_CODES.VALIDATION_ERROR;
        }
      } else {
        message = exception.message;
        errorCode = this.mapStatusToErrorCode(statusCode);
      }
    } else if (exception instanceof Error) {
      statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
      message = 'An unexpected error occurred';
      errorCode = ERROR_CODES.INTERNAL_ERROR;
      this.logger.error(`Unhandled exception: ${exception.message}`, exception.stack);
    } else {
      statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
      message = 'An unexpected error occurred';
      errorCode = ERROR_CODES.INTERNAL_ERROR;
    }

    const errorResponse: ApiErrorResponse = {
      acknowledged: true,
      success: false,
      statusCode,
      message,
      error: {
        code: errorCode,
        ...(details && { details }),
      },
      meta: {
        timestamp: new Date().toISOString(),
        requestId: request.headers['x-request-id'] as string || undefined,
      },
    };

    response.status(statusCode).json(errorResponse);
  }

  private mapStatusToErrorCode(statusCode: number): string {
    switch (statusCode) {
      case STATUS_CODES.BAD_REQUEST:
        return ERROR_CODES.INVALID_INPUT;
      case STATUS_CODES.UNAUTHORIZED:
        return ERROR_CODES.UNAUTHORIZED;
      case STATUS_CODES.FORBIDDEN:
        return ERROR_CODES.FORBIDDEN;
      case STATUS_CODES.NOT_FOUND:
        return ERROR_CODES.RESOURCE_NOT_FOUND;
      case STATUS_CODES.CONFLICT:
        return ERROR_CODES.RESOURCE_CONFLICT;
      case STATUS_CODES.UNPROCESSABLE_ENTITY:
        return ERROR_CODES.VALIDATION_ERROR;
      case STATUS_CODES.TOO_MANY_REQUESTS:
        return ERROR_CODES.QUOTA_EXCEEDED;
      case STATUS_CODES.SERVICE_UNAVAILABLE:
        return ERROR_CODES.SERVICE_UNAVAILABLE;
      default:
        return ERROR_CODES.INTERNAL_ERROR;
    }
  }
}
