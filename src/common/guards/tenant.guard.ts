import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { UserRole } from '../enums/user-role.enum';

/**
 * Tenant Guard
 * Verifies user can only access their own tenant's resources
 * Super admins bypass this check (they can access any tenant)
 * Must be used after JwtAuthGuard
 */
@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const tenant = request.tenant;

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    // Super admins can access any tenant
    if (user.role === UserRole.SUPER_ADMIN) {
      return true;
    }

    // If tenant context is not set, allow (might be tenant-agnostic endpoint)
    if (!tenant) {
      return true;
    }

    // Verify user belongs to the requested tenant
    if (user.tenantId !== tenant.id) {
      throw new ForbiddenException(
        'Access denied. You do not have permission to access this tenant',
      );
    }

    return true;
  }
}
