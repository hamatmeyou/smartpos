# SmartPOS Account Roles

Priority account roles for the SmartPOS system:

1. **Administrator (You)**
   - **Description**: Complete access to the system.
   - **Permissions**: User accounts, permissions, settings, products, inventory, sales, reports, and audit logs.
   - **Restrictions**: None.

2. **Manager**
   - **Description**: Manages store operations and staff.
   - **Permissions**: Products, inventory, sales reports, and approves refunds/discounts.
   - **Restrictions**: Cannot manage accounts, change system-wide settings, or access audit-only controls.

3. **Cashier**
   - **Description**: Processes day-to-day customer transactions.
   - **Permissions**: Sales, payments, customer transactions, and handles only their assigned cash drawer.
   - **Restrictions**: Cannot apply discounts, alter products or inventory, view reports, or change settings.

4. **Inventory Clerk**
   - **Description**: Manages stock and inventory records.
   - **Permissions**: Receives stock, updates quantities, and conducts stock counts.
   - **Restrictions**: Product catalog is view-only; cannot sell, change prices, view reports, or change settings.

5. **Accountant**
   - **Description**: Handles financial oversight and reconciliation.
   - **Permissions**: Accesses sales summaries, taxes, payment records, financial reports, and reconciliations.
   - **Restrictions**: Read-only access; cannot create sales, alter products/inventory, or change settings.

6. **Auditor**
   - **Description**: Reviews system activity for compliance and accuracy.
   - **Permissions**: Read-only access to transactions, inventory history, reports, and activity logs.
   - **Restrictions**: Read-only access; cannot make any operational or configuration changes.
