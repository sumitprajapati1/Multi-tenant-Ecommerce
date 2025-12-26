# Admin SOP (Standard Operating Procedures)  
## Multi-Tenant Snacks E-commerce SaaS Platform

---

## 1. Document Purpose

This document defines the **operating procedures** for all admin roles:
- **Super Admin** (Platform Owner)
- **Tenant Admin** (Shop Owner)
- **Tenant Staff** (Shop Staff)

The SOP ensures:
- Smooth tenant onboarding
- Consistent shop operations
- Accurate inventory and order management
- Data isolation between tenants

---

## 2. Admin Roles & Responsibilities

### 2.1 Super Admin (Platform Owner)

| Responsibility | Description |
|----------------|-------------|
| Tenant Onboarding | Create new tenant accounts for shop owners |
| Tenant Monitoring | Monitor tenant status, usage, and health |
| Tenant Support | Access tenant data for troubleshooting |
| Platform Health | Monitor platform-wide metrics |
| Access Control | Suspend/activate tenants as needed |

**Access Level:** All tenants, platform settings

---

### 2.2 Tenant Admin (Shop Owner)

| Responsibility | Description |
|----------------|-------------|
| Product Management | Add, edit, delete products for their shop |
| Category Management | Create and manage product categories |
| Inventory Control | Update stock status |
| Order Processing | Confirm and fulfill orders |
| Staff Management | Invite and manage tenant staff (future) |

**Access Level:** Their tenant only

---

### 2.3 Tenant Staff

| Responsibility | Description |
|----------------|-------------|
| Order Processing | View, confirm, and fulfill orders |
| Stock Updates | Update inventory status |
| Dashboard View | View shop metrics |

**Access Level:** Their tenant only (limited permissions)

---

# PART A: SUPER ADMIN SOPs

---

## 3. Tenant Onboarding SOP

### 3.1 Creating a New Tenant

**When to create:**
- New shop owner signs up for the platform
- Existing business wants to use the platform

**Steps:**
1. Login to Super Admin Panel
2. Go to **Tenants → Create New**
3. Enter required information:
   - Tenant Name (business display name)
   - Slug (URL identifier, e.g., "mumbai-snacks")
   - Owner Name
   - Owner Email (must be unique)
   - Owner Phone
4. Optional: Add logo URL, brand colors
5. Set plan type (Basic, Premium, Enterprise)
6. Click **Create Tenant**

**Automatic Actions:**
- System creates tenant record
- System creates tenant_admin user with temporary password
- Welcome email sent to owner with login details

**Best Practices:**
- Verify owner email before creating
- Use lowercase-with-hyphens for slugs
- Confirm business legitimacy before Premium plans

---

### 3.2 Verifying Tenant Setup

**Steps:**
1. After creation, view tenant details
2. Verify:
   - Owner received welcome email
   - Owner can login to admin panel
   - Tenant slug works in customer URL
3. Document any issues

---

### 3.3 Suspending a Tenant

**When to suspend:**
- Non-payment (if payment is enabled)
- Policy violation
- Owner request (temporary pause)
- Fraudulent activity

**Steps:**
1. Go to **Tenants → [Tenant Name]**
2. Click **Suspend Tenant**
3. Enter suspension reason (for records)
4. Confirm action

**Effect:**
- Tenant admin and staff cannot login
- Customer pages show "temporarily unavailable"
- Data is preserved (not deleted)

**Best Practice:**
- Notify owner before suspension (unless fraud)
- Document reason in system

---

### 3.4 Reactivating a Tenant

**Steps:**
1. Go to **Tenants → [Tenant Name]**
2. Click **Activate Tenant**
3. Confirm action

**Effect:**
- Full access restored
- All data available again

---

### 3.5 Accessing Tenant Data (Support)

**When to access:**
- Tenant reports an issue
- Debugging required
- Dispute resolution

**Steps:**
1. Go to **Tenants → [Tenant Name]**
2. Click **Impersonate Admin**
3. Perform necessary actions
4. Click **Exit Impersonation**

**Important:**
- All actions are logged
- Use only when necessary
- Do not modify data without owner approval

---

## 4. Platform Monitoring SOP

### 4.1 Daily Platform Check

**Frequency:** Once daily (morning)

**Steps:**
1. Open Super Admin Dashboard
2. Review:
   - Total active tenants
   - New tenants (last 24h)
   - Suspended tenants
   - Platform error rate
3. Check for alerts or issues

---

### 4.2 Tenant Health Check

**Frequency:** Weekly

**Steps:**
1. Go to **Tenants → Overview**
2. Review tenants approaching limits:
   - Near product limit
   - Near order limit
3. Contact tenants if upgrade needed

---

### 4.3 Handling Tenant Limit Exceeded

**Scenario:** Tenant exceeds product or order limit

**Steps:**
1. System automatically notifies tenant admin
2. Review tenant's plan
3. Contact tenant to discuss upgrade
4. If necessary, temporarily increase limit

---

# PART B: TENANT ADMIN SOPs

---

## 5. Daily Tenant Admin Workflow

### Overview
1. Login to Admin Panel
2. Check dashboard for pending orders
3. Process new orders
4. Update inventory if needed
5. Review product availability

---

## 6. Product Management SOP

### 6.1 Adding a New Product

**Steps:**
1. Login to Admin Panel
2. Go to **Products → Add Product**
3. Enter:
   - Product name
   - Category (from your categories)
   - Description
   - Base price
   - Product image
4. Add variants (e.g., 250g - ₹80, 500g - ₹150)
5. Set status to **Enabled**
6. Click **Save**

**Best Practices:**
- Use clear, simple product names
- Good product images increase sales
- Price variants consistently
- Check product appears on storefront after save

**Limit Awareness:**
- Your plan allows maximum X products
- System will notify when approaching limit

---

### 6.2 Updating Product Price

**Steps:**
1. Go to **Products**
2. Find and select the product
3. Update base price or variant prices
4. Click **Save**

**Important:**
- Price changes reflect immediately on storefront
- Existing cart items are NOT affected
- Pending orders retain original prices

---

### 6.3 Disabling a Product

**When to disable:**
- Product out of stock temporarily
- Seasonal product unavailable
- Product being discontinued

**Steps:**
1. Go to **Products**
2. Find the product
3. Toggle status to **Disabled**
4. Click **Save**

**Effect:**
- Product hidden from customer storefront
- Existing orders not affected

---

### 6.4 Managing Categories

**Steps to Create Category:**
1. Go to **Categories → Add Category**
2. Enter category name
3. Add description (optional)
4. Set display order
5. Click **Save**

**Best Practices:**
- Keep categories simple (4-6 max)
- Use customer-friendly names
- Order by popularity

---

## 7. Inventory Management SOP

### 7.1 Daily Stock Update

**Frequency:** Start of each day

**Steps:**
1. Go to **Inventory**
2. Review all products
3. For each product:
   - If available → Mark **In Stock**
   - If unavailable → Mark **Out of Stock**
4. Save changes

---

### 7.2 Handling Low Stock

**Steps:**
1. System shows low stock alert on dashboard
2. Review product availability
3. Either restock or mark **Out of Stock**
4. Notify customers if orders affected

---

## 8. Order Management SOP

### 8.1 Checking New Orders

**Frequency:**
- Minimum: Every 1–2 hours
- Peak hours: Every 30 minutes

**Steps:**
1. Go to **Orders → Pending**
2. Review each new order:
   - Customer name and phone
   - Delivery area
   - Ordered products
   - Order source (Form / WhatsApp / Call)
   - Order time

---

### 8.2 Confirming an Order

**Steps:**
1. Open the pending order
2. Contact customer via WhatsApp or Call
3. Confirm:
   - Products and quantities
   - Total amount
   - Delivery/pickup time
4. If confirmed → Click **Confirm Order**
5. Add notes if needed

**Sample WhatsApp Message:**
> Hello 👋  
> This is from *[Your Shop Name]*.  
> Your order for *[Product Names]* is confirmed.  
> Total: ₹[Amount]  
> Delivery/Pickup: [Time]  
> Thank you 😊

---

### 8.3 Handling Order Changes

**If customer requests changes:**
1. Update order details (Edit Order)
2. Reconfirm with customer
3. Update status

**If product unavailable:**
1. Inform customer immediately
2. Offer alternatives
3. Update or cancel order as needed

---

### 8.4 Fulfilling an Order

**Steps:**
1. Prepare products
2. Pack carefully
3. Deliver or hand to customer
4. Mark order as **Fulfilled**

---

### 8.5 Cancelling an Order

**When to cancel:**
- Customer requests cancellation
- Customer not responding (after 24h)
- Product unavailable and no alternative

**Steps:**
1. Open the order
2. Click **Cancel Order**
3. Enter reason
4. Confirm

---

## 9. Staff Management SOP (Future)

### 9.1 Inviting Staff

**Steps:**
1. Go to **Settings → Staff**
2. Click **Invite Staff**
3. Enter staff email
4. Select role: Tenant Staff
5. Send invitation

**Staff Permissions:**
- View orders ✓
- Confirm/fulfill orders ✓
- Update stock ✓
- Add/delete products ✗
- Manage categories ✗
- Manage staff ✗

---

## 10. Handling Special Scenarios

### 10.1 Customer Does Not Respond
- Wait up to 24 hours
- Send one reminder message
- If no response → Cancel order

---

### 10.2 High Order Volume
- Temporarily disable low-priority products
- Extend delivery timelines
- Inform customers clearly

---

### 10.3 Complaints or Issues
- Listen calmly
- Apologize politely
- Offer replacement or discount if needed
- Note feedback for improvement

---

## 11. Weekly Tenant Admin Checklist

- [ ] Review product pricing
- [ ] Check inventory accuracy
- [ ] Review pending/cancelled orders
- [ ] Collect customer feedback
- [ ] Update testimonials if any

---

## 12. Monthly Tenant Admin Checklist

- [ ] Analyze best-selling products
- [ ] Identify slow-moving items
- [ ] Plan combo offers
- [ ] Review operational issues
- [ ] Check usage limits (products, orders)

---

## 13. Data & Access Guidelines

### For All Admins:
- Do NOT share login credentials
- Use strong passwords
- Logout after use on shared devices
- Report suspicious activity immediately

### Tenant-Specific:
- Your data is isolated from other tenants
- You cannot see other shops' data
- Your customers cannot see other shops
- All actions are logged

---

## 14. Getting Help

### For Tenant Admins:
- Contact platform support via email
- In-app help documentation (future)
- Super admin may access your data for support

### For Super Admin:
- Review system logs
- Check monitoring dashboards
- Contact development team for technical issues

---

## 15. SOP Change Management

Any changes to:
- Order processing workflow
- Pricing procedures
- Customer communication templates
- Staff permissions

Must be updated in this SOP document.

---

**End of Multi-Tenant Admin SOP**
