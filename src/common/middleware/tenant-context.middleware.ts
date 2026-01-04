import {
  Injectable,
  NestMiddleware,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Tenant Context Middleware
 * Extracts tenant slug from X-Tenant-Slug header
 * Validates tenant exists and is active
 * Attaches tenant to request for downstream use
 */
@Injectable()
export class TenantContextMiddleware implements NestMiddleware {
  constructor(private prisma: PrismaService) {}

  async use(req: Request, res: Response, next: NextFunction) {
    // Extract tenant slug from header
    const tenantSlug = req.headers['x-tenant-slug'] as string;

    // Skip tenant validation for certain routes
    const skipTenantRoutes = [
      '/health',
      '/auth/super-admin/login',
      '/super-admin',
    ];

    const shouldSkip = skipTenantRoutes.some((route) =>
      req.path.startsWith(route),
    );

    if (shouldSkip) {
      return next();
    }

    // Require tenant slug for non-skipped routes
    if (!tenantSlug) {
      throw new BadRequestException(
        'X-Tenant-Slug header is required for this endpoint',
      );
    }

    // Lookup tenant by slug
    const tenant = await this.prisma.tenant.findUnique({
      where: { slug: tenantSlug },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        subdomain: true,
        logoUrl: true,
        primaryColor: true,
        secondaryColor: true,
      },
    });

    if (!tenant) {
      throw new BadRequestException(`Tenant with slug '${tenantSlug}' not found`);
    }

    // Check tenant status
    if (tenant.status === 'SUSPENDED') {
      throw new ForbiddenException(
        'This tenant is currently suspended. Please contact support.',
      );
    }

    // Attach tenant to request
    req['tenant'] = tenant;

    next();
  }
}
