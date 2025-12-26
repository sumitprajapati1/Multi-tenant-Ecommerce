/**
 * HTTP Status Codes
 * Comprehensive list of standard HTTP status codes for API responses
 */

// 2xx - Success
export const STATUS_CODES = {
  // Success
  OK: 200, // Standard success response
  CREATED: 201, // Resource created successfully
  ACCEPTED: 202, // Request accepted, processing not complete
  NO_CONTENT: 204, // Success but no content to return

  // 3xx - Redirection
  MOVED_PERMANENTLY: 301, // Resource moved permanently
  FOUND: 302, // Temporary redirect
  NOT_MODIFIED: 304, // Resource not modified (caching)

  // 4xx - Client Errors
  BAD_REQUEST: 400, // Invalid request syntax/parameters
  UNAUTHORIZED: 401, // Authentication required or failed
  PAYMENT_REQUIRED: 402, // Payment required (reserved for future)
  FORBIDDEN: 403, // Authenticated but not authorized
  NOT_FOUND: 404, // Resource not found
  METHOD_NOT_ALLOWED: 405, // HTTP method not supported
  NOT_ACCEPTABLE: 406, // Cannot produce acceptable response
  REQUEST_TIMEOUT: 408, // Request took too long
  CONFLICT: 409, // Conflict with current state (e.g., duplicate)
  GONE: 410, // Resource permanently deleted
  PRECONDITION_FAILED: 412, // Precondition in headers failed
  PAYLOAD_TOO_LARGE: 413, // Request body too large
  URI_TOO_LONG: 414, // Request URI too long
  UNSUPPORTED_MEDIA_TYPE: 415, // Unsupported content type
  UNPROCESSABLE_ENTITY: 422, // Validation error
  TOO_MANY_REQUESTS: 429, // Rate limit exceeded

  // 5xx - Server Errors
  INTERNAL_SERVER_ERROR: 500, // Generic server error
  NOT_IMPLEMENTED: 501, // Feature not implemented
  BAD_GATEWAY: 502, // Invalid response from upstream
  SERVICE_UNAVAILABLE: 503, // Service temporarily unavailable
  GATEWAY_TIMEOUT: 504, // Upstream timeout
  INSUFFICIENT_STORAGE: 507, // Server storage full
} as const;

export type StatusCode = (typeof STATUS_CODES)[keyof typeof STATUS_CODES];

/**
 * Application Error Codes
 * Standardized error codes for consistent error handling across all APIs
 */
export const ERROR_CODES = {
  // Authentication & Authorization
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  INSUFFICIENT_PERMISSIONS: 'INSUFFICIENT_PERMISSIONS',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',

  // Validation
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_INPUT: 'INVALID_INPUT',
  MISSING_REQUIRED_FIELD: 'MISSING_REQUIRED_FIELD',

  // Resource
  RESOURCE_NOT_FOUND: 'RESOURCE_NOT_FOUND',
  DUPLICATE_RESOURCE: 'DUPLICATE_RESOURCE',
  RESOURCE_CONFLICT: 'RESOURCE_CONFLICT',
  USER_NOT_FOUND: 'USER_NOT_FOUND',
  USER_ALREADY_EXISTS: 'USER_ALREADY_EXISTS',

  // Business Logic
  INSUFFICIENT_BALANCE: 'INSUFFICIENT_BALANCE',
  OPERATION_NOT_ALLOWED: 'OPERATION_NOT_ALLOWED',
  QUOTA_EXCEEDED: 'QUOTA_EXCEEDED',

  // System
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  DATABASE_ERROR: 'DATABASE_ERROR',
  EXTERNAL_SERVICE_ERROR: 'EXTERNAL_SERVICE_ERROR',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];
