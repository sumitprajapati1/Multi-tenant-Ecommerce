# Functional Specification Document  
## Multi-Tenant Snacks E-commerce SaaS Platform

---

## 1. Document Overview

### 1.1 Purpose
This document defines the **functional requirements** for a **multi-tenant SaaS platform** enabling multiple **namkeen and snack businesses** to manage their own e-commerce stores through a shared infrastructure.

This specification focuses on:
- Multi-tenant business functionality
- User flows for different roles
- Module responsibilities across platform and tenant levels
- System behavior and data isolation

**Technical implementation details are covered in separate documents.**

---

### 1.2 Business Goals

**Platform Goals (Super Admin):**
- Enable multiple snack businesses to use the platform
- Manage tenants, monitor platform health, and ensure data isolation
- Scale to support 100+ independent shops

**Tenant Goals (Each Shop):**
- Enable local customers to easily browse products and place orders
- Capture orders without online payment (current phase)
- Allow shop owners to manage products, pricing, and orders
- Build trust through transparency and local credibility
- Prepare for future expansion (payments, delivery)

---

## 2. System Scope

### 2.1 In Scope

**Platform Level:**
- Super Admin dashboard for tenant management
- Tenant onboarding and configuration
- Platform-wide metrics and monitoring
- Tenant suspension/activation

**Tenant Level:**
- Customer-facing storefront (per tenant)
- Tenant Admin module for shop management
- Order capture via WhatsApp, phone, and order forms
- Manual order confirmation workflow

---

### 2.2 Out of Scope (Current Phase)
- Online payment gateway (future-ready)
- Automated delivery integration (future-ready)
- Mobile application (future-ready)
- Custom domains for tenants (future-ready)

---

## 3. High-Level Architecture Overview

### 3.1 Multi-Tenant System Layers

```
┌─────────────────────────────────────────────────────────────────┐
│                     PLATFORM LAYER                               │
│                   (Super Admin Scope)                            │
├─────────────────────────────────────────────────────────────────┤
│  • Tenant Management (Create, Update, Suspend, Activate)        │
│  • Platform Dashboard & Metrics                                  │
│  • Cross-Tenant Support Access                                   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     TENANT LAYER                                 │
│              (Isolated per Tenant/Shop)                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌───────────────────┐    ┌───────────────────┐                │
│  │   TENANT A        │    │   TENANT B        │                │
│  │  "Mumbai Snacks"  │    │  "Delhi Namkeen"  │                │
│  │                   │    │                   │                │
│  │  • Own Products   │    │  • Own Products   │                │
│  │  • Own Customers  │    │  • Own Customers  │                │
│  │  • Own Orders     │    │  • Own Orders     │                │
│  │  • Own Branding   │    │  • Own Branding   │                │
│  └───────────────────┘    └───────────────────┘                │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                  SHARED INFRASTRUCTURE                           │
│                (Single Database, Multi-Tenant)                   │
├─────────────────────────────────────────────────────────────────┤
│  • All data stored in shared database with tenant_id isolation  │
│  • Redis caching with tenant-prefixed keys                      │
│  • Shared file storage with tenant folders                      │
└─────────────────────────────────────────────────────────────────┘
```

---

### 3.2 User Role Hierarchy

| Role | Scope | Description |
|------|-------|-------------|
| **Super Admin** | Platform-wide | Platform owner (you). Manages all tenants. |
| **Tenant Admin** | Single Tenant | Shop owner. Full control of their shop. |
| **Tenant Staff** | Single Tenant | Staff member with limited permissions. |
| **Customer** | Single Tenant | End customer of a specific shop. |

---

## 4. Super Admin Module – Functional Requirements

### 4.1 Target Users
- Platform owner (you)
- Technical support staff (future)

---

### 4.2 Features

#### 4.2.1 Tenant Management Dashboard
**Purpose:** View and manage all tenants on the platform

**Features:**
- List all tenants with status (Active, Suspended, Trial)
- Search/filter tenants by name, owner email, status
- View tenant details (owner info, plan, limits, created date)
- Quick actions: Suspend, Activate, View Details

---

#### 4.2.2 Create New Tenant (Onboarding)
**Purpose:** Add a new shop to the platform

**Required Information:**
- Tenant name (business name)
- Slug (URL identifier, e.g., "mumbai-snacks")
- Owner name
- Owner email (unique across platform)
- Owner phone

**Optional Information:**
- Business address
- Logo URL
- Brand colors

**Behavior:**
- Auto-create tenant_admin user with temporary password
- Send welcome email with login credentials
- Tenant status set to "Active" or "Trial"

---

#### 4.2.3 Tenant Suspension
**Purpose:** Temporarily disable a tenant's access

**Behavior:**
- Set tenant status to "Suspended"
- Tenant admin and staff cannot login
- Customer-facing pages show "temporarily unavailable"
- Data preserved (not deleted)
- Reactivation restores full access

---

#### 4.2.4 Platform Metrics Dashboard
**Purpose:** Monitor overall platform health

**Metrics Displayed:**
- Total tenants (by status breakdown)
- Total orders today (platform-wide)
- Total customers (platform-wide)
- Active tenants this week
- Tenants approaching limits (products, orders)

---

#### 4.2.5 Tenant Impersonation (Support)
**Purpose:** Access a tenant's admin panel for support

**Behavior:**
- Super admin can "login as" a tenant admin
- All actions logged for audit
- Used only for troubleshooting
- Session clearly marked as impersonated

---

## 5. Tenant Admin Module – Functional Requirements

### 5.1 Target Users
- Shop owner (Tenant Admin)
- Shop staff (Tenant Staff)

---

### 5.2 Features

#### 5.2.1 Tenant Dashboard
**Purpose:** Overview of shop performance

**Metrics Displayed:**
- Pending orders count
- Today's confirmed orders
- This week's revenue
- Low stock products
- Recent orders list

**Note:** All data is scoped to THIS tenant only.

---

#### 5.2.2 Product Management
**Capabilities:**
- Add new products (name, category, price, image, variants)
- Edit existing products
- Update pricing
- Enable/disable products
- Manage product variants (250g, 500g, 1kg, etc.)

**Tenant Isolation:**
- Products belong to this tenant only
- Product slug unique within tenant (not platform-wide)
- Product limits enforced based on plan (e.g., max 100 products)

---

#### 5.2.3 Category Management
**Capabilities:**
- Create categories (Namkeen, Snacks, Combos, Specials)
- Edit category details
- Set category display order
- Enable/disable categories

**Tenant Isolation:**
- Categories are per-tenant
- Each tenant defines their own category structure

---

#### 5.2.4 Inventory Management
**Capabilities:**
- View all products with stock status
- Quick toggle: In Stock ↔ Out of Stock
- Bulk update for multiple products

**Behavior:**
- Stock status reflects immediately on customer storefront
- Changes affect ONLY this tenant's products

---

#### 5.2.5 Order Inbox
**Order States:**
- New / Pending
- Confirmed
- Fulfilled
- Cancelled

**Order Information Displayed:**
- Customer details (name, phone, area)
- Ordered products with quantities
- Total amount
- Order source (WhatsApp / Call / Form)
- Date and time

**Tenant Isolation:**
- Only shows orders for THIS tenant
- Order numbers unique within tenant

---

#### 5.2.6 Order Confirmation Workflow
**Process:**
1. Admin reviews new order in inbox
2. Admin contacts customer via WhatsApp or Call
3. Admin confirms order details
4. Order status updated to "Confirmed"
5. After delivery/collection, status updated to "Fulfilled"

---

#### 5.2.7 Staff Management (Future)
**Capabilities:**
- Invite staff members
- Assign role (Tenant Staff)
- Revoke access

**Tenant Staff Permissions:**
- View orders
- Confirm/fulfill orders
- Update stock status
- Cannot: Add/delete products, manage categories

---

## 6. Customer Module – Functional Requirements

### 6.1 Target Users
- Local customers of a specific tenant/shop
- Non-technical, mobile-first users

---

### 6.2 Tenant Identification
Customers access a specific tenant's storefront via:
- URL parameter: `?tenant=mumbai-snacks`
- Header: `X-Tenant-Slug: mumbai-snacks`
- Future: Subdomain like `mumbai.platform.com`

---

### 6.3 Pages & Features

#### 6.3.1 Home Page
**Purpose:** Introduce the tenant's brand and drive ordering

**Features:**
- Tenant branding (logo, colors, name)
- Business introduction (family-owned, local trust)
- Best-selling products (from THIS tenant)
- CTA buttons: Order on WhatsApp, Call to Order, View Products
- Trust indicators: Testimonials, experience, hygiene claims

---

#### 6.3.2 Product Listing Page
**Purpose:** Browse tenant's products

**Features:**
- Only products from THIS tenant are shown
- Filter by category (tenant's categories)
- Product cards: name, image, price, availability, Add to Cart

---

#### 6.3.3 Product Detail Page
**Purpose:** Detailed product information

**Features:**
- Product description
- Variants (weight/size options)
- Price per variant
- Add to Cart button
- WhatsApp Order button (pre-filled with product + tenant info)

---

#### 6.3.4 Cart (Order Intent Only)
**Purpose:** Collect order intent without payment

**Features:**
- List of selected products (all from same tenant)
- Quantity adjustment
- Total amount (informational only)
- Checkout options: WhatsApp Order, Call Request, Order Form

**Tenant Isolation:**
- Cart is tenant-specific
- Cannot mix products from different tenants

---

#### 6.3.5 Order Form Page
**Purpose:** Capture structured order details

**Fields:**
- Customer Name
- Phone Number
- Area / Locality
- Selected Products (from cart)
- Optional notes

**Behavior:**
- Submission creates order in THAT tenant's Order Inbox
- Tenant admin receives notification
- Customer sees confirmation message

---

#### 6.3.6 About / Trust Page
**Purpose:** Build credibility for THIS tenant

**Content:**
- Tenant's business story
- Quality & hygiene practices
- Local community presence

---

## 7. Backend Core – Logical Responsibilities

### 7.1 Tenant Service
- Stores tenant configuration and branding
- Manages tenant lifecycle (create, suspend, activate)
- Enforces plan limits

---

### 7.2 Product Service
- Stores product data (scoped by tenant_id)
- Manages pricing and variants
- Enforces product limits per tenant

---

### 7.3 Category Service
- Manages categories (scoped by tenant_id)
- Controls category visibility and order

---

### 7.4 Orders Service
- Receives order intents (scoped by tenant_id)
- Maintains order lifecycle states
- Generates tenant-unique order numbers

---

### 7.5 Cart Service (Redis-based)
- Stores cart data with tenant-prefixed keys
- Prevents cross-tenant cart mixing
- Merges guest cart to user cart on login

---

### 7.6 Customer/User Service
- Stores user data (scoped by tenant_id)
- Manages roles and permissions
- Same email can exist in different tenants

---

### 7.7 Notification Service
- Sends notifications to tenant admins
- Includes tenant branding in emails
- Future: SMS, WhatsApp integration

---

## 8. Order Lifecycle (Tenant-Scoped)

1. Customer accesses tenant's storefront
2. Customer browses tenant's products
3. Customer adds items to tenant-scoped cart
4. Customer selects order method (Form/WhatsApp/Call)
5. Order is captured with tenant_id
6. Order appears in THAT tenant's Admin Inbox
7. Tenant admin confirms order
8. Order fulfilled and marked complete

---

## 9. Non-Functional Requirements

- Mobile-first design for customer storefront
- Simple UI for non-technical tenant admins
- Fast page load (CDN for images)
- Complete data isolation between tenants
- Minimal clicks to place order

---

## 10. Future Scalability (Design Considerations)

The system is designed to later support:
- Online payment gateway (per-tenant configuration)
- Delivery partner integration
- Custom domains for tenants
- Mobile App / PWA
- Advanced analytics per tenant
- Tiered pricing plans

---

## 11. Assumptions & Constraints

- Orders are manually confirmed by tenant admins
- No automated delivery tracking (current phase)
- Tenant admins are non-technical users
- All tenants share the same infrastructure
- Data isolation enforced at application level

---

## 12. Approval & Change Management

Any changes to:
- Tenant onboarding flow
- Order processing
- Data isolation rules
- Role permissions

Must be reviewed against this document to ensure multi-tenant consistency.

---

**End of Functional Specification**
