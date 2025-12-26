# Technical Implementation Guide (Multi-Tenant)
## Snacks E-commerce SaaS Platform - Code Reference

---

## 1. Project Architecture Overview

### 1.1 Technology Stack

| Layer | Technology | Multi-Tenant Usage |
|-------|------------|-------------------|
| **Runtime** | Node.js 20+ | Process-level isolation not needed |
| **Framework** | NestJS v11 | Tenant middleware, scoped providers |
| **Database** | PostgreSQL | Shared DB, tenant_id FK on all tables |
| **ORM** | Prisma | Query filters with tenant scoping |
| **Caching** | Redis + ioredis | Tenant-prefixed cache keys |
| **Authentication** | JWT + Passport | TenantId embedded in token payload |
| **File Storage** | AWS S3 / Cloudinary | Tenant-prefixed folders |
| **Documentation** | Swagger/OpenAPI | Tenant header documented |
| **Logging** | Winston | TenantId in log context |
| **Monitoring** | Sentry | Tenant tags on errors |

---

### 1.2 API Design Philosophy

**POST-Based Resource Retrieval**

This API follows a POST-based design pattern for resource retrieval when IDs or complex input is required:

| Operation Type | HTTP Method | Example |
|----------------|-------------|---------|
| List resources (no input) | GET | `GET /products/list` |
| Get resource by ID | POST | `POST /products/get-details` with `{ productId }` |
| Create resource | POST | `POST /products/create` |
| Update resource | PATCH | `PATCH /products/update` with `{ productId, ...updates }` |
| Delete resource | DELETE | `DELETE /products/delete` with `{ productId }` |

**Rationale**:
- **Security**: IDs not exposed in URLs or logs
- **Consistency**: All operations requiring input use request body
- **Flexibility**: Easier to extend with additional parameters
- **Privacy**: Prevents ID enumeration attacks

---

### 1.3 Module Architecture (Multi-Tenant)

```
src/
├── common/
│   ├── decorators/
│   │   ├── current-tenant.decorator.ts    # Extract tenant from request
│   │   ├── current-user.decorator.ts
│   │   └── roles.decorator.ts
│   ├── filters/
│   │   └── http-exception.filter.ts
│   ├── guards/
│   │   ├── jwt-auth.guard.ts
│   │   ├── roles.guard.ts
│   │   └── tenant.guard.ts                # Verify tenant access
│   ├── interceptors/
│   │   ├── response.interceptor.ts
│   │   └── tenant-logging.interceptor.ts  # Add tenantId to logs
│   ├── middleware/
│   │   └── tenant-context.middleware.ts   # Extract tenant from request
│   └── entities/
│       └── base-tenant.entity.ts          # Abstract base with tenantId
│
├── config/
│   ├── database.config.ts
│   ├── redis.config.ts
│   └── jwt.config.ts
│
├── modules/
│   ├── tenant/                            # NEW: Tenant management
│   │   ├── tenant.module.ts
│   │   ├── tenant.controller.ts
│   │   ├── tenant.service.ts
│   │   ├── entities/
│   │   │   └── tenant.entity.ts
│   │   └── dto/
│   │       ├── create-tenant.dto.ts
│   │       └── update-tenant.dto.ts
│   │
│   ├── super-admin/                       # NEW: Platform admin
│   │   ├── super-admin.module.ts
│   │   ├── super-admin.controller.ts
│   │   └── super-admin.service.ts
│   │
│   ├── auth/
│   ├── users/
│   ├── products/
│   ├── categories/
│   ├── orders/
│   ├── cart/
│   ├── admin/                             # Tenant admin
│   ├── notifications/
│   └── file-upload/
│
├── app.module.ts
└── main.ts
```

---

## 2. Entity Definitions (Multi-Tenant)

### 2.1 Tenant Entity

**File**: `src/modules/tenant/entities/tenant.entity.ts`

**Purpose**: Master table for all tenants (businesses) on the platform

**Fields**:
| Field | Type | Nullable | Description |
|-------|------|----------|-------------|
| id | UUID | No | Primary key |
| name | string(200) | No | Business display name |
| slug | string(100) | No | URL-safe unique identifier |
| subdomain | string(100) | No | For subdomain routing |
| domain | string(255) | Yes | Custom domain (optional) |
| ownerName | string(100) | Yes | Owner's full name |
| ownerEmail | string(255) | No | Owner's email (unique) |
| ownerPhone | string(15) | Yes | Owner's contact |
| businessAddress | text | Yes | Physical location |
| logoUrl | string(500) | Yes | Tenant logo |
| primaryColor | string(7) | Yes | Brand color (hex) |
| secondaryColor | string(7) | Yes | Secondary color |
| planType | enum | No | basic, premium, enterprise |
| status | enum | No | active, suspended, trial |
| trialEndsAt | timestamp | Yes | Trial expiry |
| maxProducts | integer | No | Product limit |
| maxOrdersPerMonth | integer | No | Order limit |
| settings | jsonb | No | Flexible config |
| createdAt | timestamp | No | Creation time |
| updatedAt | timestamp | No | Last update |

**Indexes**: slug (unique), subdomain (unique), ownerEmail (unique), status

**Enums**:
- PlanType: `BASIC`, `PREMIUM`, `ENTERPRISE`
- TenantStatus: `ACTIVE`, `SUSPENDED`, `TRIAL`

---

### 2.2 Base Tenant Entity (Abstract)

**File**: `src/common/entities/base-tenant.entity.ts`

**Purpose**: Abstract class that all tenant-scoped entities extend

**Fields**:
| Field | Type | Description |
|-------|------|-------------|
| tenantId | UUID | Foreign key to tenants table |
| tenant | Tenant | Relation object |

**Usage**: All entities that belong to a tenant (Products, Orders, Categories, Users) extend this base.

---

### 2.3 User Entity (Updated)

**File**: `src/modules/users/entities/user.entity.ts`

**Extends**: BaseTenantEntity

**Fields**:
| Field | Type | Nullable | Description |
|-------|------|----------|-------------|
| id | UUID | No | Primary key |
| tenantId | UUID | Yes | FK to tenants (null for super_admin) |
| email | string(255) | Yes | Unique within tenant |
| phone | string(15) | No | Unique within tenant |
| password | string | No | Hashed (bcrypt) |
| name | string(100) | No | Display name |
| role | enum | No | User role |
| isActive | boolean | No | Account status |
| createdAt | timestamp | No | Registration time |
| updatedAt | timestamp | No | Last update |

**Unique Constraint**: (tenantId, email), (tenantId, phone)

**Relations**:
- ManyToOne → Tenant
- OneToMany → Orders

**Enums** - UserRole:
- `SUPER_ADMIN`: Platform owner (tenantId = null)
- `TENANT_ADMIN`: Shop owner
- `TENANT_STAFF`: Staff with limited access
- `CUSTOMER`: End customer

---

### 2.4 Category Entity (Updated)

**File**: `src/modules/categories/entities/category.entity.ts`

**Extends**: BaseTenantEntity

**Fields**:
| Field | Type | Description |
|-------|------|-------------|
| id | UUID | Primary key |
| tenantId | UUID | FK to tenants |
| name | string(100) | Category name |
| slug | string(100) | URL slug |
| description | text | Description |
| imageUrl | string(500) | Category image |
| isActive | boolean | Visibility |
| sortOrder | integer | Display order |
| createdAt | timestamp | Creation time |

**Unique Constraint**: (tenantId, slug)

**Relations**:
- ManyToOne → Tenant
- OneToMany → Products

---

### 2.5 Product Entity (Updated)

**File**: `src/modules/products/entities/product.entity.ts`

**Extends**: BaseTenantEntity

**Fields**:
| Field | Type | Description |
|-------|------|-------------|
| id | UUID | Primary key |
| tenantId | UUID | FK to tenants |
| categoryId | UUID | FK to categories |
| name | string(200) | Product name |
| slug | string(200) | URL slug |
| description | text | Description |
| imageUrl | string(500) | Product image |
| basePrice | decimal(10,2) | Starting price |
| isActive | boolean | Visibility |
| inStock | boolean | Availability |
| createdAt | timestamp | Creation time |
| updatedAt | timestamp | Last update |

**Unique Constraint**: (tenantId, slug)

**Relations**:
- ManyToOne → Tenant
- ManyToOne → Category
- OneToMany → ProductVariants
- OneToMany → OrderItems

---

### 2.6 Product Variant Entity (Updated)

**File**: `src/modules/products/entities/product-variant.entity.ts`

**Extends**: BaseTenantEntity

**Fields**:
| Field | Type | Description |
|-------|------|-------------|
| id | UUID | Primary key |
| tenantId | UUID | FK to tenants |
| productId | UUID | FK to products |
| name | string(50) | e.g., "250g" |
| size | string(50) | Size description |
| price | decimal(10,2) | Variant price |
| isActive | boolean | Availability |
| stockQuantity | integer | Stock count |

**Relations**:
- ManyToOne → Tenant
- ManyToOne → Product

---

### 2.7 Order Entity (Updated)

**File**: `src/modules/orders/entities/order.entity.ts`

**Extends**: BaseTenantEntity

**Fields**:
| Field | Type | Description |
|-------|------|-------------|
| id | UUID | Primary key |
| tenantId | UUID | FK to tenants |
| orderNumber | string(20) | Unique reference |
| userId | UUID | FK to users (optional) |
| status | enum | Order status |
| source | enum | Order source |
| customerName | string(100) | Customer name |
| customerPhone | string(15) | Phone |
| customerArea | string(200) | Delivery area |
| notes | text | Order notes |
| totalAmount | decimal(10,2) | Total |
| createdAt | timestamp | Order time |
| confirmedAt | timestamp | Confirmation time |
| fulfilledAt | timestamp | Fulfillment time |

**Unique Constraint**: (tenantId, orderNumber)

**Enums**:
- OrderStatus: `PENDING`, `CONFIRMED`, `FULFILLED`, `CANCELLED`
- OrderSource: `WHATSAPP`, `CALL`, `FORM`

**Relations**:
- ManyToOne → Tenant
- ManyToOne → User
- OneToMany → OrderItems

---

### 2.8 Order Item Entity (Updated)

**File**: `src/modules/orders/entities/order-item.entity.ts`

**Extends**: BaseTenantEntity

**Fields**:
| Field | Type | Description |
|-------|------|-------------|
| id | UUID | Primary key |
| tenantId | UUID | FK to tenants |
| orderId | UUID | FK to orders |
| productId | UUID | Product reference |
| variantId | UUID | Variant reference |
| productName | string(200) | Snapshot |
| variantName | string(50) | Snapshot |
| price | decimal(10,2) | Price at order time |
| quantity | integer | Quantity |

**Relations**:
- ManyToOne → Tenant
- ManyToOne → Order

---

## 3. Multi-Tenant Infrastructure

### 3.1 Tenant Context Middleware

**File**: `src/common/middleware/tenant-context.middleware.ts`

**Purpose**: Extract tenant identifier from request and attach to context

**Logic**:
1. Check `X-Tenant-Slug` header
2. If not found, check `?tenant=` query param
3. If not found, check JWT payload for `tenantId`
4. Lookup tenant in database (cache result)
5. Verify tenant status is ACTIVE
6. Attach tenant to `request.tenant`
7. If no tenant found and route requires it, return 400 error

**Bypass**: Routes marked as @Public() or super-admin routes skip tenant requirement

---

### 3.2 Tenant Guard

**File**: `src/common/guards/tenant.guard.ts`

**Purpose**: Verify user can access the requested tenant's resources

**Logic**:
1. Extract user from JWT (via JwtAuthGuard)
2. If user.role === SUPER_ADMIN, allow all
3. Extract tenantId from request (params, body, or query)
4. Compare user.tenantId === requested tenantId
5. If mismatch, return 403 Forbidden

---

### 3.3 Current Tenant Decorator

**File**: `src/common/decorators/current-tenant.decorator.ts`

**Purpose**: Easily access tenant in controllers

**Usage in Controller**:
```
@Get('products')
findAll(@CurrentTenant() tenant: Tenant) {
  return this.productsService.findAll(tenant.id);
}
```

---

### 3.4 Tenant-Scoped Repository Pattern

**All service methods follow this pattern**:

**findAll**:
- Input: tenantId, filters, pagination
- Query: SELECT * FROM products WHERE tenant_id = :tenantId AND ...
- Never returns cross-tenant data

**findById**:
- Input: id, tenantId
- Query: SELECT * FROM products WHERE id = :id AND tenant_id = :tenantId
- Returns 404 if not found (prevents id enumeration)

**create**:
- Input: dto, tenantId
- Automatically sets tenantId on entity before save

**update**:
- First verify entity belongs to tenant
- Then update

**delete**:
- First verify entity belongs to tenant
- Then delete (or soft delete)

---

## 4. Authentication Flow (Multi-Tenant)

### 4.1 Login Flow

1. **Request**: POST /auth/login with email, password, tenant slug
2. **Validate Tenant**: Lookup tenant by slug, verify ACTIVE
3. **Find User**: Query user WHERE email = :email AND tenant_id = :tenantId
4. **Verify Password**: bcrypt.compare()
5. **Generate JWT**: Payload includes { userId, tenantId, role }
6. **Return**: { accessToken, refreshToken, user, tenant }

---

### 4.2 JWT Payload Structure

```
{
  "sub": "user-uuid",
  "tenantId": "tenant-uuid",  // null for super_admin
  "role": "tenant_admin",
  "iat": 1703289600,
  "exp": 1703894400
}
```

---

### 4.3 Super Admin Login

1. **Separate Endpoint**: POST /super-admin/login
2. **No Tenant Required**: Super admin exists without tenantId
3. **JWT Payload**: tenantId = null, role = super_admin
4. **Access**: Can access all tenant data, platform management

---

## 5. API Patterns

### 5.1 Public Routes (Tenant Required via Header)

**List Products (GET - no input required)**:
```
GET /api/v1/products/list
X-Tenant-Slug: mumbai-snacks
```

**Get Product Details (POST - requires input)**:
```
POST /api/v1/products/get-details
X-Tenant-Slug: mumbai-snacks
Content-Type: application/json

{
  "productId": "uuid-here"
  // or "slug": "product-slug"
}
```

---

### 5.2 Authenticated Routes (Tenant from JWT)

**List Orders (GET - no input required)**:
```
GET /api/v1/admin/orders/list
Authorization: Bearer <jwt-with-tenantId>
```

**Get Order Details (POST - requires orderId)**:
```
POST /api/v1/admin/orders/get-details
Authorization: Bearer <jwt-with-tenantId>
Content-Type: application/json

{
  "orderId": "uuid-here"
}
```

**Update Order (PATCH/POST - requires orderId + data)**:
```
PATCH /api/v1/admin/orders/confirm
Authorization: Bearer <jwt-with-tenantId>
Content-Type: application/json

{
  "orderId": "uuid-here"
}
```

**No need to pass tenant** - extracted from JWT

---

### 5.3 Super Admin Routes

**List All Tenants (GET - no input required)**:
```
GET /api/v1/super-admin/tenants/list
Authorization: Bearer <super-admin-jwt>
```

**Get Tenant Details (POST - requires tenantId)**:
```
POST /api/v1/super-admin/tenants/get-details
Authorization: Bearer <super-admin-jwt>
Content-Type: application/json

{
  "tenantId": "uuid-here"
}
```

**Access Any Tenant's Data (POST - requires tenantId)**:
```
POST /api/v1/super-admin/tenants/get-orders
Authorization: Bearer <super-admin-jwt>
Content-Type: application/json

{
  "tenantId": "uuid-here",
  "filters": { ... }
}
```

---

## 6. Cart Implementation (Redis, Tenant-Scoped)

### 6.1 Cart Key Pattern

**Format**: `cart:{tenantId}:{userId}` or `cart:{tenantId}:session:{sessionId}`

**Examples**:
- `cart:tenant-abc123:user-xyz789`
- `cart:tenant-abc123:session:sess-12345`

---

### 6.2 Cart Operations

**Get Cart**:
- Key: Construct from tenantId + user/session identifier
- GET from Redis
- Parse JSON
- Return cart object

**Add Item**:
- GET existing cart
- Check if product exists (within same tenant)
- Add or update quantity
- SET cart back to Redis with TTL (7 days)

**Merge Guest Cart to User Cart** (on login):
- GET guest cart (session-based)
- GET user cart (if exists)
- Merge items (sum quantities for same products)
- DELETE guest cart
- SET merged user cart

---

## 7. File Upload (Tenant-Scoped)

### 7.1 S3 Key Pattern

**Format**: `tenants/{tenantId}/products/{filename}`

**Example**: `tenants/abc123/products/mumbai-mix-250g.jpg`

---

### 7.2 Upload Flow

1. Receive file from admin
2. Extract tenantId from authenticated user
3. Generate unique filename
4. Construct S3 key with tenant prefix
5. Upload to S3
6. Return public URL

**Cloudinary Alternative**: Use folder path `tenants/{tenantId}/products`

---

## 8. Notification System (Tenant-Scoped)

### 8.1 Admin Notification on New Order

**Trigger**: Order created

**Flow**:
1. Get tenant details (including ownerEmail)
2. Format email with order details
3. Send to tenant owner's email
4. Log notification sent

---

### 8.2 Email Template Variables

- `{tenantName}` - Tenant's business name
- `{orderNumber}` - Order reference
- `{customerName}` - Customer who ordered
- `{items}` - List of order items
- `{totalAmount}` - Order total

---

## 9. Database Migrations

### 9.1 Migration Order

1. **Create tenants table** (no foreign keys)
2. **Create users table** (FK to tenants)
3. **Create categories table** (FK to tenants)
4. **Create products table** (FK to tenants, categories)
5. **Create product_variants table** (FK to tenants, products)
6. **Create orders table** (FK to tenants, users)
7. **Create order_items table** (FK to tenants, orders)

---

### 9.2 Indexing Strategy

**Every table with tenantId should have**:
- Composite index: (tenant_id, commonly_filtered_column)
- Example: products → (tenant_id, slug), (tenant_id, is_active)

**Why**: Queries always filter by tenant_id first, composite index makes this fast

---

## 10. Security Checklist

### 10.1 Tenant Isolation Verification

- [ ] Every query includes tenant_id WHERE clause
- [ ] No endpoint returns unscoped data
- [ ] findById validates tenantId ownership
- [ ] Create sets tenantId from authenticated user
- [ ] Update/Delete verify tenantId before mutation

### 10.2 Cross-Tenant Attack Prevention

- [ ] ID enumeration prevented (return 404 not 403)
- [ ] Tenant slug/domain validated on public routes
- [ ] JWT tenantId cannot be modified by client
- [ ] Super admin actions logged for audit

### 10.3 Data Leakage Tests

- [ ] Create test with 2 tenants
- [ ] Verify Tenant A cannot see Tenant B data
- [ ] Verify Tenant A cannot modify Tenant B data
- [ ] Verify error responses don't leak info

---

## 11. Environment Variables (Updated)

```
# Application
NODE_ENV=development
PORT=3000
API_PREFIX=api/v1

# Database - PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_password
DB_DATABASE=snacks_ecommerce
DB_SYNCHRONIZE=false

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=your-refresh-token-secret
JWT_REFRESH_EXPIRES_IN=30d

# AWS S3
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_S3_BUCKET=snacks-ecommerce-images
AWS_S3_PUBLIC_URL=https://your-bucket.s3.amazonaws.com

# Cloudinary (Alternative)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Email (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_app_password
SMTP_FROM=noreply@snacksecommerce.com

# Sentry
SENTRY_DSN=your_sentry_dsn

# Session
SESSION_SECRET=your-session-secret-key

# Frontend URL (CORS)
FRONTEND_URL=http://localhost:3001

# Super Admin (Initial Setup)
SUPER_ADMIN_EMAIL=superadmin@platform.com
SUPER_ADMIN_PASSWORD=SuperAdmin@123
```

---

## 12. Development Commands

```bash
# Start development server
npm run start:dev

# Run migrations
npm run migration:run

# Generate migration from entity changes
npm run migration:generate -- -n MigrationName

# Seed super admin
npm run seed:super-admin

# Run tests
npm run test

# Run e2e tests (creates test tenants)
npm run test:e2e

# Build for production
npm run build

# Start production
npm run start:prod
```

---

**End of Technical Implementation Guide**
