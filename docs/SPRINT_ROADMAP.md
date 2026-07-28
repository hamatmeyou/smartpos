# SmartPOS Sprint Roadmap

## Roadmap overview

| Phase | Theme | Status | Estimated duration |
| --- | --- | --- | ---: |
| 1 | Thermal receipts and digital delivery | Complete | Completed |
| 2 | RBAC and business templates | Complete | Completed |
| 3 | Security and operational auditing | Complete | Completed |
| 4A | Offline sales queueing & connectivity status | In Progress | 3-4 working days |
| 4B | Kitchen & barista ticket dispatch (KDS) | Proposed | 4-5 working days |
| 5 | Multi-terminal data platform | Proposed | 10-15 working days |
| 6 | Reporting, hardening, and release readiness | Proposed | 8-12 working days |

## Phase 1 - Thermal receipts and digital delivery

**Status:** Complete

Delivered:

- 80 mm and 58 mm thermal receipt profiles with responsive wrapping and scaling.
- Print, text-file download, SMS deep link, and email simulation actions.
- Merchant details, header notes, VAT/TIN information, and barcode/QR rendering.
- Historical receipt retrieval and re-printing from sales history.

## Phase 2 - RBAC and business templates

**Status:** Complete

Delivered:

- Administrator, Manager, Cashier, Inventory Clerk, Accountant, and Auditor roles.
- Navigation and action-level permissions for key POS and inventory actions.
- Café, Restaurant, Convenience Store, Bakery, and Retail business templates.
- Baseline role, test, issue, and release documentation.

## Phase 3 - Security and operational auditing

**Status:** Complete

**Goal:** Create a persistent, role-protected record of important security and operational actions.

**Estimate:** 7 working days

**Primary deliverables:**

- Persistent `AuditModule` backed by `localStorage` and designed for a later storage replacement.
- Administrator/Auditor-only Audit Log screen.
- Audit events for authentication, role changes, discounts, stock adjustments, and order voids.
- Filtering, export, retention limits, build verification, and updated documentation.

The complete stories and acceptance criteria are in [PHASE_3_SPRINT_PLAN.md](PHASE_3_SPRINT_PLAN.md).

## Phase 4 - Offline resilience and kitchen operations

**Status:** Proposed

**Goal:** Keep selling reliably during connectivity loss and improve fulfillment visibility for food-service profiles.

**Estimate:** 8-10 working days

### US-401 - Offline sales queue

**Estimate:** 2.5 days

**As a** Cashier,  
**I want** completed sales to queue safely while offline,  
**so that** checkout can continue without losing transactions.

**Acceptance criteria**

- Sales created while offline are saved locally with a unique client-side ID and a `pending` sync state.
- The cashier receives a clear confirmation that the sale is locally queued.
- Queued sales remain available after a page refresh or browser restart.
- The POS prevents duplicate queue creation when the same sale is retried.
- The queue does not include raw payment credentials or other sensitive payment data.

### US-402 - Synchronization status and recovery

**Estimate:** 2 days

**As a** Manager,  
**I want** queued sales to synchronize automatically and visibly after reconnection,  
**so that** I can resolve failed records before they affect reporting or stock.

**Acceptance criteria**

- The app detects offline and online states and displays a non-intrusive connection indicator.
- When a compatible remote endpoint is configured, pending sales synchronize automatically after reconnection.
- Each queued sale moves through `pending`, `syncing`, `synchronized`, or `failed` states.
- Failed items show an understandable error and can be retried without duplicating remote sales.
- Sync attempts and failures are written to the audit trail.

### US-403 - Kitchen and barista ticket dispatch

**Estimate:** 2.5 days

**As a** Kitchen or Barista staff member,  
**I want** incoming orders displayed as actionable tickets,  
**so that** I can prepare items in the right order.

**Acceptance criteria**

- Restaurant and Café templates can dispatch eligible order items to a KDS view.
- Tickets show an order reference, item list, quantities, modifiers/notes, creation time, and status.
- New tickets default to `Pending` and may progress to `Preparing` and `Ready`.
- Status changes are visible to the POS and are persisted locally.
- KDS-related roles are granted access without expanding unrelated POS permissions.

### US-404 - Configurable kitchen alerts

**Estimate:** 1 day

**As a** Kitchen or Barista staff member,  
**I want** an optional alert for incoming tickets,  
**so that** I notice new work promptly without disruptive noise.

**Acceptance criteria**

- Audio alerts are off by default or controlled by an explicit setting.
- The alert plays only for newly received tickets, not for every screen refresh.
- The UI provides a visual fallback when browser audio is blocked or unavailable.
- Alert preferences persist locally for the terminal.

### US-405 - Phase 4 verification

**Estimate:** 1-2 days

**Acceptance criteria**

- Manual tests cover an offline sale, refresh persistence, reconnection, retry, and duplicate prevention.
- Manual tests cover Pending -> Preparing -> Ready KDS progression.
- Build and affected-module syntax validation pass.
- Known limitations of local-only queueing are documented.

## Phase 5 - Multi-terminal data platform

**Status:** Proposed

**Goal:** Introduce a secure server-backed foundation for shared data, synchronization, and multi-terminal operation.

**Estimate:** 10-15 working days, excluding infrastructure procurement or third-party payment integration.

### US-501 - API and authentication foundation

**Estimate:** 3 days

**Acceptance criteria**

- A versioned API exposes authenticated endpoints for core SmartPOS data.
- Server-side authorization enforces role permissions; client-side RBAC remains a usability layer, not the security boundary.
- Secrets and credentials are not hard-coded in the browser application.
- Standard error responses and request validation are defined.

### US-502 - Centralized data and migration

**Estimate:** 3 days

**Acceptance criteria**

- Products, inventory, sales, users/roles, and audit logs have defined server-side schemas.
- A one-time, reviewable migration path imports existing `localStorage` data.
- Migration is idempotent or otherwise protects against duplicate imports.
- Backup and recovery expectations are documented.

### US-503 - Multi-terminal synchronization and conflicts

**Estimate:** 3 days

**Acceptance criteria**

- Product, inventory, sale, and audit changes made on one terminal become available to another terminal.
- Inventory updates have a documented conflict policy and never silently overwrite a newer confirmed adjustment.
- Offline queue synchronization uses idempotency keys to prevent duplicate transactions.
- Sync status remains understandable to cashiers and managers.

### US-504 - Security and operational readiness

**Estimate:** 1-3 days

**Acceptance criteria**

- Transport is protected in deployed environments.
- Audit history includes server-side authentication and privileged-action events.
- Basic health checks, error logging, and backup procedures are available.
- A deployment and rollback runbook is documented.

## Phase 6 - Reporting, hardening, and release readiness

**Status:** Proposed

**Goal:** Turn the operational foundation into a supportable production release with actionable reporting and quality controls.

**Estimate:** 8-12 working days

### US-601 - Business and inventory reporting

**Estimate:** 3 days

**Acceptance criteria**

- Authorized users can view daily sales, tender/payment summaries where applicable, discounts, voids, and inventory movement.
- Reports honor role permissions and date filters.
- Reports can be exported in a documented format.
- Totals agree with stored sales and audit records for the selected period.

### US-602 - Operational alerts and controls

**Estimate:** 2 days

**Acceptance criteria**

- Low-stock thresholds can be configured per product or category.
- Authorized users receive clear low-stock and failed-sync indicators.
- Inventory adjustments and overrides continue to be auditable.
- Alerts are actionable and do not interrupt active checkout unnecessarily.

### US-603 - Quality, accessibility, and performance hardening

**Estimate:** 2-3 days

**Acceptance criteria**

- Core checkout, inventory, receipt, audit, offline, and KDS flows have repeatable automated or documented regression coverage.
- Keyboard navigation and visible focus behavior work for core POS workflows.
- Responsive layouts are verified for the supported terminal sizes.
- Performance issues found in realistic catalog and sales-history volumes are addressed or documented.

### US-604 - Release candidate and handover

**Estimate:** 1-4 days

**Acceptance criteria**

- Release notes, setup guide, role guide, support runbook, and known-issues list are current.
- A full regression pass and release build succeed.
- Rollback and data-recovery steps have been reviewed.
- Product owner approval criteria and go/no-go checks are documented.

## Roadmap decision gates

| Gate | Decision required before proceeding |
| --- | --- |
| Before Phase 4 | Confirm the remote sync target/API contract and which business templates use KDS. |
| Before Phase 5 | Choose hosting, database, identity/authentication approach, backups, and privacy/compliance requirements. |
| Before Phase 6 | Confirm reporting definitions, supported devices/browsers, and production release ownership. |

## Recommended release sequence

1. Deliver and validate Phase 3 before adding new operational workflows.
2. Run Phase 4 first with local-first behavior and clearly labelled synchronization limitations.
3. Start Phase 5 only after architecture and hosting decisions are approved; it is the dependency for reliable multi-terminal operation.
4. Use Phase 6 to stabilize the product and establish a production release process.
