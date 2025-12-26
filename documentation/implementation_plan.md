# Multi-Tenant Implementation Plan
## Snacks E-commerce SaaS Platform - Complete Development Guide

---

# Part 1: Multi-Tenancy Architecture Overview

## 1.1 What is Multi-Tenancy?

Multi-tenancy allows **multiple independent businesses (tenants)** to use the same application while keeping their data completely isolated. In our case:

- **You (Super Admin)** manage the platform and onboard tenants
- **Each Tenant** (e.g., "Mumbai Snacks", "Delhi Namkeen") has their own admin, products, orders
- **Customers** of each tenant see only that tenant's products

---

## 1.2 Architecture Decision: Shared Database with Tenant ID

We use **single database with `tenant_id` column** on all tables.

```
┌─────────────────────────────────────────────────────────┐
│                   Single Database                        │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  tenants                                                 │
│  ┌────────────────────────────────────────────────┐     │
│  │ id | name           | subdomain   | status     │     │
│  │ 1  | Mumbai Snacks  | mumbai      | active     │     │
│  │ 2  | Delhi Namkeen  | delhi       | active     │     │
│  └────────────────────────────────────────────────┘     │
│                                                          │
│  users (with tenant_id)                                  │
│  ┌────────────────────────────────────────────────┐     │
│  │ id | tenant_id | email        | role           │     │
│  │ 1  | 1         | admin@mumbai | tenant_admin   │     │
│  │ 2  | 1         | user@mumbai  | customer       │     │
│  │ 3  | 2         | admin@delhi  | tenant_admin   │     │
│  └────────────────────────────────────────────────┘     │
│                                                          │
│  products, orders, categories → all have tenant_id      │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

**Key Principle**: Every query includes `WHERE tenant_id = :currentTenantId`

---

## 1.3 Technology Stack (Updated for Multi-Tenancy)

| Technology | Purpose | Multi-Tenant Usage |
|------------|---------|-------------------|
| **NestJS v11** | Backend Framework | Tenant middleware, guards |
| **PostgreSQL** | Primary Database | Shared DB, tenant_id column |
| **Prisma** | ORM Layer | Query scoping with tenantId |
| **Redis** | Caching | Tenant-scoped cache keys |
| **JWT** | Authentication | Includes tenantId in payload |
| **Helmet + Throttler** | Security | Per-tenant rate limiting |

---

# Part 2: User Roles & Access Control

## 2.1 Role Hierarchy

```
┌─────────────────────────────────────────────────────────┐
│                     SUPER_ADMIN                          │
│        (You - Platform Owner)                           │
│  • Create/manage tenants                                │
│  • View all platform metrics                            │
│  • Suspend/activate tenants                             │
│  • Access any tenant's data (for support)               │
└─────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────┐
│                     TENANT_ADMIN                         │
│        (Shop Owner - e.g., Mumbai Snacks owner)         │
│  • Manage their products, categories                    │
│  • Manage their orders                                  │
│  • View their dashboard metrics                         │
│  • Cannot see other tenants' data                       │
└─────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────┐
│                      CUSTOMER                            │
│        (End user of a specific tenant)                  │
│  • Browse tenant's products                             │
│  • Place orders                                         │
│  • View their order history                             │
│  • Belongs to ONE tenant only                           │
└─────────────────────────────────────────────────────────┘
```

---

## 2.2 Role Definitions

| Role | Code | Tenant Scoped | Capabilities |
|------|------|---------------|--------------|
| Super Admin | `super_admin` | No (global) | Manage all tenants, platform settings |
| Tenant Admin | `tenant_admin` | Yes | Manage their tenant's data only |
| Tenant Staff | `tenant_staff` | Yes | Limited admin (view orders, update stock) |
| Customer | `customer` | Yes | Browse, cart, place orders |

---

# Part 3: Database Schema Design

## 3.1 Tenant Entity

This is the **master table** that defines each tenant (shop/business):

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `name` | VARCHAR(200) | Business display name |
| `slug` | VARCHAR(100) | URL-safe identifier (unique) |
| `subdomain` | VARCHAR(100) | For future subdomain routing (unique) |
| `domain` | VARCHAR(255) | Custom domain (optional, unique) |
| `owner_name` | VARCHAR(100) | Owner's full name |
| `owner_email` | VARCHAR(255) | Owner's email (unique) |
| `owner_phone` | VARCHAR(15) | Owner's phone |
| `business_address` | TEXT | Physical address |
| `logo_url` | VARCHAR(500) | Tenant's logo |
| `primary_color` | VARCHAR(7) | Hex color for branding |
| `secondary_color` | VARCHAR(7) | Secondary brand color |
| `plan_type` | ENUM | basic, premium, enterprise |
| `status` | ENUM | active, suspended, trial |
| `trial_ends_at` | TIMESTAMP | Trial expiry date |
| `max_products` | INTEGER | Product limit based on plan |
| `max_orders_per_month` | INTEGER | Order limit based on plan |
| `settings` | JSONB | Flexible settings storage |
| `created_at` | TIMESTAMP | When tenant was created |
| `updated_at` | TIMESTAMP | Last update time |

**Indexes**: slug, subdomain, status

---

## 3.2 User Entity (Updated)

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `tenant_id` | UUID | **Foreign key to tenants** (nullable for super_admin) |
| `email` | VARCHAR(255) | Unique within tenant |
| `phone` | VARCHAR(15) | Unique within tenant |
| `password` | VARCHAR(255) | Hashed password |
| `name` | VARCHAR(100) | Display name |
| `role` | ENUM | super_admin, tenant_admin, tenant_staff, customer |
| `is_active` | BOOLEAN | Account status |
| `created_at` | TIMESTAMP | Registration time |
| `updated_at` | TIMESTAMP | Last update |

**Unique Constraint**: `(tenant_id, email)` - Same email can exist in different tenants

---

## 3.3 Category Entity (Updated)

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| **`tenant_id`** | UUID | **Foreign key to tenants** |
| `name` | VARCHAR(100) | Category name |
| `slug` | VARCHAR(100) | URL slug |
| `description` | TEXT | Category description |
| `image_url` | VARCHAR(500) | Category image |
| `is_active` | BOOLEAN | Visibility status |
| `sort_order` | INTEGER | Display order |
| `created_at` | TIMESTAMP | Creation time |

**Unique Constraint**: `(tenant_id, slug)` - Slugs unique within tenant

---

## 3.4 Product Entity (Updated)

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| **`tenant_id`** | UUID | **Foreign key to tenants** |
| `category_id` | UUID | Foreign key to categories |
| `name` | VARCHAR(200) | Product name |
| `slug` | VARCHAR(200) | URL slug |
| `description` | TEXT | Product description |
| `image_url` | VARCHAR(500) | Product image |
| `base_price` | DECIMAL(10,2) | Starting price |
| `is_active` | BOOLEAN | Visibility status |
| `in_stock` | BOOLEAN | Availability status |
| `created_at` | TIMESTAMP | Creation time |
| `updated_at` | TIMESTAMP | Last update |

**Unique Constraint**: `(tenant_id, slug)` - Slugs unique within tenant

---

## 3.5 Product Variant Entity (Updated)

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| **`tenant_id`** | UUID | **Foreign key to tenants** |
| `product_id` | UUID | Foreign key to products |
| `name` | VARCHAR(50) | e.g., "250g", "500g" |
| `size` | VARCHAR(50) | Size description |
| `price` | DECIMAL(10,2) | Variant price |
| `is_active` | BOOLEAN | Availability |
| `stock_quantity` | INTEGER | Optional stock tracking |

---

## 3.6 Order Entity (Updated)

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| **`tenant_id`** | UUID | **Foreign key to tenants** |
| `order_number` | VARCHAR(20) | Unique order reference |
| `user_id` | UUID | Customer who placed order (optional) |
| `status` | ENUM | pending, confirmed, fulfilled, cancelled |
| `source` | ENUM | whatsapp, call, form |
| `customer_name` | VARCHAR(100) | Customer name |
| `customer_phone` | VARCHAR(15) | Customer phone |
| `customer_area` | VARCHAR(200) | Delivery area |
| `notes` | TEXT | Order notes |
| `total_amount` | DECIMAL(10,2) | Order total |
| `created_at` | TIMESTAMP | Order time |
| `confirmed_at` | TIMESTAMP | Confirmation time |
| `fulfilled_at` | TIMESTAMP | Fulfillment time |

**Unique Constraint**: `(tenant_id, order_number)` - Order numbers unique within tenant

---

## 3.7 Order Item Entity (Updated)

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| **`tenant_id`** | UUID | **Foreign key to tenants** |
| `order_id` | UUID | Foreign key to orders |
| `product_id` | UUID | Product reference |
| `variant_id` | UUID | Variant reference |
| `product_name` | VARCHAR(200) | Snapshot of name |
| `variant_name` | VARCHAR(50) | Snapshot of variant |
| `price` | DECIMAL(10,2) | Price at order time |
| `quantity` | INTEGER | Ordered quantity |

---

## 3.8 Entity Relationship Diagram

```
┌──────────────────────────────────────────────────────────────────────────┐
│                              TENANTS                                      │
│  id | name | slug | subdomain | owner_email | status | plan_type         │
└──────────────────────────────────────────────────────────────────────────┘
         │
         │ tenant_id (FK)
         ▼
┌────────────────────────────────────────────────────────────────┐
│                            USERS                                │
│  id | tenant_id | email | phone | password | role | is_active  │
└────────────────────────────────────────────────────────────────┘
         │
         │ user_id (FK)              tenant_id (FK)
         ▼                                  │
┌────────────────────────────────────────────────────────────────┐
│                          CATEGORIES                             │
│  id | tenant_id | name | slug | description | is_active        │
└────────────────────────────────────────────────────────────────┘
         │
         │ category_id (FK)
         ▼
┌────────────────────────────────────────────────────────────────┐
│                          PRODUCTS                               │
│  id | tenant_id | category_id | name | slug | price | in_stock │
└────────────────────────────────────────────────────────────────┘
         │
         │ product_id (FK)
         ▼
┌────────────────────────────────────────────────────────────────┐
│                      PRODUCT_VARIANTS                           │
│  id | tenant_id | product_id | name | size | price             │
└────────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────────┐
│                           ORDERS                                │
│  id | tenant_id | user_id | order_number | status | total      │
└────────────────────────────────────────────────────────────────┘
         │
         │ order_id (FK)
         ▼
┌────────────────────────────────────────────────────────────────┐
│                        ORDER_ITEMS                              │
│  id | tenant_id | order_id | product_id | variant_id | qty     │
└────────────────────────────────────────────────────────────────┘
```

---

# Part 4: User Stories (Multi-Tenant)

## 4.1 Super Admin Stories

### US-SA01: Create New Tenant
**As a** super admin,  
**I want to** create a new tenant (shop) with owner details,  
**So that** they can start using the platform.

**Acceptance Criteria:**
- Enter tenant name, slug, owner email, owner phone
- Slug must be unique across platform
- Owner email must be unique across platform
- Auto-create tenant_admin user for the owner
- Send welcome email with login credentials

---

### US-SA02: View All Tenants
**As a** super admin,  
**I want to** see a list of all tenants with their status,  
**So that** I can monitor the platform.

**Acceptance Criteria:**
- List shows: name, owner, status, plan, created date
- Filter by status (active, suspended, trial)
- Search by tenant name or owner email
- Pagination for large lists

---

### US-SA03: Suspend Tenant
**As a** super admin,  
**I want to** suspend a tenant's access,  
**So that** I can handle policy violations or non-payment.

**Acceptance Criteria:**
- Suspend button changes status to 'suspended'
- Tenant admin and customers cannot login
- Tenant's public pages show "temporarily unavailable"
- Reactivation option available

---

### US-SA04: View Platform Metrics
**As a** super admin,  
**I want to** see overall platform statistics,  
**So that** I understand platform health.

**Acceptance Criteria:**
- Total tenants (active, suspended, trial)
- Total orders across all tenants
- Total customers across all tenants
- Revenue metrics (if payment integrated)

---

## 4.2 Tenant Admin Stories

### US-TA01: Access Own Dashboard
**As a** tenant admin,  
**I want to** see my shop's dashboard,  
**So that** I can monitor my business.

**Acceptance Criteria:**
- Only shows MY tenant's data
- Pending orders count
- Today's orders count
- Low stock products
- This week's revenue

---

### US-TA02: Manage Products
**As a** tenant admin,  
**I want to** add and manage products for my shop,  
**So that** my customers can browse them.

**Acceptance Criteria:**
- Add product with name, category, price, image
- Products automatically get my tenant_id
- Cannot see other tenants' products
- Product slug unique within my tenant only

---

### US-TA03: Manage Orders
**As a** tenant admin,  
**I want to** view and process orders for my shop,  
**So that** I can fulfill customer requests.

**Acceptance Criteria:**
- Order inbox shows only MY tenant's orders
- Confirm, fulfill, cancel actions available
- Cannot see other tenants' orders

---

## 4.3 Customer Stories (Updated)

### US-C01: Browse Tenant's Products
**As a** customer,  
**I want to** browse products of a specific shop,  
**So that** I can find items to order.

**Acceptance Criteria:**
- Products shown are filtered by tenant_id
- Tenant's branding (logo, colors) displayed
- No products from other tenants visible

---

### US-C02: Place Order with Tenant
**As a** customer,  
**I want to** place an order with a specific shop,  
**So that** my order goes to the right business.

**Acceptance Criteria:**
- Order created with correct tenant_id
- Tenant admin receives notification
- Order appears in tenant's inbox only

---

# Part 5: Multi-Tenancy Implementation Details

## 5.1 Tenant Identification Flow

**How does the system know which tenant a request belongs to?**

### For Public/Customer Requests:
1. Frontend sends `X-Tenant-Slug` header or `?tenant=slug` query param
2. Middleware looks up tenant by slug
3. Tenant info attached to request context
4. All queries filter by this tenant_id

### For Authenticated Requests:
1. User logs in → JWT includes `tenantId`
2. Each request validates JWT → extracts `tenantId`
3. All queries automatically filter by this `tenantId`
4. Guards verify user's tenantId matches requested resource's tenantId

---

## 5.2 Tenant Context Middleware

**Purpose**: Extract tenant from request and make it available to all handlers

**How it works**:
1. Check for tenant identifier (header, query param, or JWT)
2. Lookup tenant in database (cache result in Redis)
3. Verify tenant is active
4. Attach tenant to request object
5. Reject request if tenant not found or suspended

---

## 5.3 Tenant Guard

**Purpose**: Ensure authenticated user can only access their tenant's data

**How it works**:
1. Extract user from JWT (includes tenantId)
2. Extract requested tenantId from params/body
3. Compare: user.tenantId === requested.tenantId
4. Super admin bypasses this check
5. Reject if mismatch

---

## 5.4 Base Entity Pattern

**All tenant-scoped entities inherit from a base class**:

**BaseEntity includes**:
- `tenantId` column with relation to Tenant
- Automatic tenantId assignment on create
- Query scope methods

---

## 5.5 Query Scoping Pattern

**Every service method that queries data must include tenant filter**:

**Pattern for findAll**:
- Accept `tenantId` as parameter
- Add WHERE clause: `tenant_id = :tenantId`
- Never return unscoped results

**Pattern for findById**:
- Lookup by id AND tenantId
- Return 404 if not found in tenant (prevents cross-tenant access)

---

## 5.6 Cart Handling (Redis)

**Cart keys include tenant identifier**:
- Key format: `cart:{tenantId}:{userId}` or `cart:{tenantId}:session:{sessionId}`
- Prevents cross-tenant cart confusion
- Cart expiry per tenant configurable

---

# Part 6: Implementation Phases (Updated)

## Phase 1: Foundation (Day 1-2)

### 1.1 Setup & Configuration
- Environment configuration with validation
- Database connection with TypeORM
- Redis connection for caching
- Global middleware (security, validation)

### 1.2 Tenant Module (NEW)
- Create Tenant entity with all fields
- Tenant service for CRUD
- Tenant repository
- Seed super admin user

---

## Phase 2: Authentication (Day 2-3)

### 2.1 Multi-Tenant Auth
- Login validates user within tenant context
- JWT payload includes: `userId`, `tenantId`, `role`
- Refresh token logic
- Super admin has null tenantId (global access)

### 2.2 Guards & Middleware
- Tenant Context Middleware: extract and validate tenant
- Tenant Guard: verify cross-tenant access prevention
- Roles Guard: role-based access control
- Combine guards for protected routes

---

## Phase 3: Core Entities (Day 3-4)

### 3.1 Base Tenant Entity
- Create abstract base entity with tenantId
- All tenant-scoped entities extend this

### 3.2 Create Entities
- User (with tenantId, updated roles)
- Category (with tenantId)
- Product (with tenantId)
- ProductVariant (with tenantId)
- Order (with tenantId)
- OrderItem (with tenantId)

### 3.3 Migrations
- Generate migrations for all tables
- Add foreign key constraints
- Add composite indexes for tenant queries

---

## Phase 4: Core Modules (Day 4-7)

### 4.1 Categories Module
- Scoped by tenantId
- Unique slug within tenant only
- Tenant admins see only their categories

### 4.2 Products Module
- Scoped by tenantId
- Category validation within same tenant
- Stock management per tenant

### 4.3 Orders Module
- Scoped by tenantId
- Order numbers unique within tenant
- Notifications to tenant admin

### 4.4 Cart Module
- Redis keys include tenantId
- Merge cart on login within tenant

---

## Phase 5: Admin Modules (Day 7-8)

### 5.1 Super Admin Module
- Tenant CRUD (create, read, update, suspend)
- Platform-wide dashboard
- Cross-tenant support access

### 5.2 Tenant Admin Module
- Dashboard scoped to tenant
- Product/category management
- Order inbox (tenant-only)
- Inventory management

---

## Phase 6: Polish (Day 8-10)

### 6.1 Swagger Documentation
- Tenant header documented
- Role requirements shown
- Response examples

### 6.2 Rate Limiting
- Per-tenant limits
- Stricter limits for trial tenants

### 6.3 Caching
- Cache tenant lookup results
- Cache product listings per tenant
- Invalidate on updates

---

# Part 7: API Endpoints (Multi-Tenant)

## 7.1 Super Admin Endpoints

| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|-------------|
| POST | `/super-admin/tenants/create` | Create tenant | { name, slug, ownerEmail, ... } |
| GET | `/super-admin/tenants/list` | List all tenants | N/A |
| POST | `/super-admin/tenants/get-details` | Get tenant details | { tenantId } |
| PATCH | `/super-admin/tenants/update` | Update tenant | { tenantId, ...updates } |
| POST | `/super-admin/tenants/suspend` | Suspend tenant | { tenantId } |
| POST | `/super-admin/tenants/activate` | Activate tenant | { tenantId } |
| GET | `/super-admin/dashboard` | Platform metrics | N/A |
| POST | `/super-admin/tenants/impersonate` | Login as tenant admin | { tenantId } |

---

## 7.2 Public Endpoints (Tenant-Scoped)

All requests include `X-Tenant-Slug` header.

| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|-------------|
| GET | `/tenant/info` | Get tenant branding/info | N/A |
| GET | `/categories/list` | List tenant's categories | N/A |
| GET | `/products/list` | List tenant's products | N/A |
| POST | `/products/get-details` | Product details | { slug or productId } |
| POST | `/auth/register` | Register as tenant's customer | { email, phone, password, name } |
| POST | `/auth/login` | Login to tenant | { email/phone, password } |

---

## 7.3 Tenant Admin Endpoints

Requires `tenant_admin` role. Routes automatically scoped by JWT's tenantId.

| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|-------------|
| GET | `/admin/dashboard` | Tenant dashboard | N/A |
| GET | `/admin/products/list` | List my products | N/A |
| POST | `/admin/products/get-details` | Get product details | { productId } |
| POST | `/admin/products/create` | Create product | { name, categoryId, price, ... } |
| PATCH | `/admin/products/update` | Update product | { productId, ...updates } |
| DELETE | `/admin/products/delete` | Delete product | { productId } |
| GET | `/admin/categories/list` | List my categories | N/A |
| POST | `/admin/categories/create` | Create category | { name, slug, description, ... } |
| POST | `/admin/categories/get-details` | Get category details | { categoryId } |
| PATCH | `/admin/categories/update` | Update category | { categoryId, ...updates } |
| DELETE | `/admin/categories/delete` | Delete category | { categoryId } |
| GET | `/admin/orders/list` | My order inbox | N/A |
| POST | `/admin/orders/get-details` | Get order details | { orderId } |
| PATCH | `/admin/orders/confirm` | Confirm order | { orderId } |
| PATCH | `/admin/orders/fulfill` | Fulfill order | { orderId } |
| POST | `/admin/upload/image` | Upload product image | FormData with file |

---

## 7.4 Customer Endpoints

Requires `customer` role. Routes scoped by JWT's tenantId.

| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|-------------|
| GET | `/cart` | Get my cart | N/A |
| POST | `/cart/add` | Add to cart | { productId, variantId?, quantity } |
| PATCH | `/cart/update` | Update cart item quantity | { cartItemId, quantity } |
| DELETE | `/cart/remove` | Remove item from cart | { cartItemId } |
| POST | `/orders/create` | Place order | { items, customerDetails, ... } |
| GET | `/orders/my-orders` | My order history | N/A |
| POST | `/orders/get-details` | Get specific order details | { orderId } |

---

# Part 8: Security Considerations

## 8.1 Cross-Tenant Access Prevention

**Critical Rule**: No single query should ever return data from multiple tenants (except super admin reports).

**Implementation**:
1. Every repository method accepts tenantId parameter
2. Every query includes WHERE tenant_id = ?
3. Guard validates user's tenantId matches resource's tenantId
4. Unit tests verify tenant isolation

---

## 8.2 Data Leakage Prevention

**Scenarios to prevent**:
- Customer of Tenant A seeing Tenant B products → Query scoping
- Tenant Admin A updating Tenant B order → Guard validation
- API returning all products without tenant filter → Code review

**Testing approach**:
- Create 2 tenants in test setup
- Verify all endpoints return only correct tenant's data
- Verify mutations fail for wrong tenant

---

## 8.3 Super Admin Access Logging

**When super admin accesses tenant data**:
- Log the action (who, what, when)
- Record reason for access
- Audit trail for compliance

---

# Part 9: Testing Strategy (Multi-Tenant)

## 9.1 Test Setup

Each test suite:
1. Creates 2 test tenants (Tenant A, Tenant B)
2. Creates admin and customer for each
3. Seeds test data for each tenant
4. Verifies isolation in every test

---

## 9.2 Test Cases

### Isolation Tests
- [ ] Tenant A admin cannot see Tenant B products
- [ ] Tenant A customer cannot see Tenant B orders
- [ ] Product created by Tenant A has correct tenantId
- [ ] API without tenantId returns 400 error

### Cross-Tenant Prevention Tests
- [ ] GET /products/:id with wrong tenant returns 404
- [ ] PATCH /orders/:id with wrong tenant returns 403
- [ ] Login with email existing in different tenant fails

### Super Admin Tests
- [ ] Super admin can list all tenants
- [ ] Super admin can suspend tenant
- [ ] Super admin can access any tenant's data (with logging)

---

# Part 10: Deployment Checklist (Multi-Tenant)

## Pre-Launch
- [ ] Tenant table created with proper indexes
- [ ] All entities have tenant_id column
- [ ] Middleware validates tenant on every request
- [ ] Guards prevent cross-tenant access
- [ ] Redis keys are tenant-scoped
- [ ] Super admin seeded
- [ ] Test tenant created for verification

## First Tenant Onboarding
- [ ] Create tenant via super admin API
- [ ] Tenant admin can login
- [ ] Tenant admin can add products
- [ ] Customer can browse tenant's products
- [ ] Customer can place order
- [ ] Tenant admin sees order in inbox
- [ ] Other tenant's data not visible

---

**End of Multi-Tenant Implementation Plan**
