import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../enums/user-role.enum';

export const ROLES_KEY = 'roles';

/**
 * Metadata decorator to specify required roles for an endpoint
 * Used in conjunction with RolesGuard
 * 
 * @example
 * @Roles(UserRole.TENANT_ADMIN, UserRole.SUPER_ADMIN)
 * @Get('dashboard')
 * getDashboard() {
 *   return this.service.getDashboard();
 * }
 */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);