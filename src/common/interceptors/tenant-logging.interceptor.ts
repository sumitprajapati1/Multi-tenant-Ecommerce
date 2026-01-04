import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

/**
 * Tenant Logging Interceptor
 * Adds tenant context to logs for debugging multi-tenant operations
 */
@Injectable()
export class TenantLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(TenantLoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const tenant = request.tenant;
    const user = request.user;
    const { method, url } = request;

    const logContext = {
      method,
      url,
      tenantId: tenant?.id || 'N/A',
      tenantSlug: tenant?.slug || 'N/A',
      userId: user?.id || 'N/A',
      userRole: user?.role || 'N/A',
    };

    const now = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          const responseTime = Date.now() - now;
          this.logger.log(
            `${method} ${url} - ${responseTime}ms`,
            JSON.stringify(logContext),
          );
        },
        error: (error) => {
          const responseTime = Date.now() - now;
          this.logger.error(
            `${method} ${url} - ${responseTime}ms - Error: ${error.message}`,
            JSON.stringify(logContext),
          );
        },
      }),
    );
  }
}
