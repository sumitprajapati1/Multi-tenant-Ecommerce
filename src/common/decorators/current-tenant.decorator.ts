import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * Extract current tenant from request context
 * Tenant is attached to request by TenantContextMiddleware
 * 
 * @example
 * @Get('products')
 * getProducts(@CurrentTenant() tenant: Tenant) {
 *   return this.productsService.findAll(tenant.id);
 * }
 */
export const CurrentTenant = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.tenant;
  },
);
