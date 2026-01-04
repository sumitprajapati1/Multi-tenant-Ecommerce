/**
 * User roles in the multi-tenant system
 */
export enum UserRole {
  /**
   * Platform owner - can manage all tenants and platform settings
   * Not scoped to any tenant (tenantId = null)
   */
  SUPER_ADMIN = 'SUPER_ADMIN',

  /**
   * Shop/business owner - can manage their tenant's data
   * Scoped to specific tenant
   */
  TENANT_ADMIN = 'TENANT_ADMIN',

  /**
   * Staff member with limited admin access
   * Scoped to specific tenant
   */
  TENANT_STAFF = 'TENANT_STAFF',

  /**
   * End customer of a specific tenant
   * Can browse products, place orders
   * Scoped to specific tenant
   */
  CUSTOMER = 'CUSTOMER',
}
