# Phase 3 Sprint Plan: Security & Operational Auditing

## Sprint goal

Introduce a durable, role-protected audit trail for important SmartPOS activities without interrupting POS, inventory, or account workflows.

## Scope and planning assumptions

- Audit records are persisted in browser `localStorage` during this phase.
- Audit logging is best-effort: a logging error must not prevent a sale, void, stock update, or role change.
- The Audit Log is available only to **Administrator** and **Auditor** roles.
- Passwords, payment details, authentication tokens, and other sensitive values must not be recorded.
- Offline-sales synchronization and Kitchen/Barista Display System (KDS) implementation are Phase 4 candidates. This sprint only defines storage boundaries that allow later expansion.

## User stories

### US-301 - Persistent audit logger

**Priority:** P0  
**Estimate:** 1.5 days

**As an** Administrator,  
**I want** important system actions to be recorded persistently,  
**so that** I can investigate operational and security events after a page refresh or session change.

**Acceptance criteria**

- A new `AuditModule` records a unique ID, timestamp, active user, active role, action type, and structured details.
- Audit records are written to and restored from `localStorage`.
- Entries are returned in newest-first order.
- Invalid, unavailable, or full storage is handled safely and does not break the originating workflow.
- Detail payloads are safely serializable and exclude passwords, payment data, and tokens.
- The module uses a small storage abstraction so an IndexedDB or API-backed store can replace `localStorage` later.

### US-302 - Audit Log view and navigation

**Priority:** P0  
**Estimate:** 1 day

**As an** Administrator or Auditor,  
**I want** an Audit Log screen,  
**so that** I can review recorded activity from within SmartPOS.

**Acceptance criteria**

- The sidebar includes an **Audit Log** item under Management & Compliance.
- The view shows timestamp, user, role, action type, and event details in a readable table.
- The most recent audit entries appear first.
- A clear empty state is shown when no records exist.
- The table remains usable on the application's supported responsive layouts.

### US-303 - Audit Log role protection

**Priority:** P0  
**Estimate:** 0.5 day

**As a** system owner,  
**I want** audit records to be visible only to authorized roles,  
**so that** sensitive operational history is not exposed to ordinary users.

**Acceptance criteria**

- Administrator and Auditor can see and open the Audit Log.
- Cashier, Manager, Inventory Clerk, and other unauthorized roles do not see the Audit Log navigation item.
- Direct attempts to open the Audit Log while unauthorized are denied using the existing access-control behavior.
- Existing role access remains unchanged except for the Audit Log permission.

### US-304 - Critical action audit hooks

**Priority:** P0  
**Estimate:** 1.5 days

**As an** Administrator or Auditor,  
**I want** key operational actions to be captured automatically,  
**so that** activity history explains who did what and when.

**Acceptance criteria**

- Login and logout events capture the applicable user and role context.
- Active-role switches record the prior and new role.
- Discount applications record the order reference and discount value or method, without recording payment data.
- Stock adjustments record the product reference, adjustment quantity, and reason when provided.
- Order voids record the order reference and void reason when provided.
- Each event contains enough context to understand the action without exposing sensitive data.
- Failed audit writes do not prevent the underlying action from succeeding.

### US-305 - Audit filtering and export

**Priority:** P1  
**Estimate:** 1 day

**As an** Administrator or Auditor,  
**I want** to filter and export audit history,  
**so that** I can investigate a specific event or retain records outside the browser.

**Acceptance criteria**

- Users can filter records by action type, actor, and date range.
- Filters can be cleared and show an accurate empty result state.
- Authorized users can export the current audit data as CSV or JSON.
- Exported data uses readable headers and excludes sensitive fields.
- Exports respect the currently selected filters, if filters are implemented in the same release.

### US-306 - Retention and operational safeguards

**Priority:** P1  
**Estimate:** 0.5 day

**As an** Administrator,  
**I want** bounded local audit storage,  
**so that** browser storage does not grow without limit.

**Acceptance criteria**

- A documented maximum record count is enforced before persistence.
- When the limit is exceeded, the oldest entries are removed first.
- Retention behavior is predictable and does not corrupt valid records.
- The limit and retention behavior are documented for support and future migration work.

### US-307 - Verification and documentation

**Priority:** P1  
**Estimate:** 1 day

**As a** project maintainer,  
**I want** repeatable verification and up-to-date documentation,  
**so that** Phase 3 can be released with confidence.

**Acceptance criteria**

- JavaScript syntax checks pass for affected modules.
- `npx vite build` completes successfully.
- `docs/TEST_CASES.md` includes manual test coverage for logging, persistence, role restrictions, and the critical action hooks.
- `docs/ROLES.md` documents Audit Log access.
- `RELEASE_NOTES.md` describes the released audit capability.
- New defects found during verification are recorded in `docs/ISSUES.md`.

## Estimate summary

| Work item | Estimate |
| --- | ---: |
| P0: US-301 to US-304 | 4.5 days |
| P1: US-305 to US-307 | 2.5 days |
| **Total** | **7 working days** |

## Dependencies and sequencing

1. Implement `AuditModule` and its storage abstraction (US-301).
2. Configure the Audit Log permission and view (US-302, US-303).
3. Connect the critical application events (US-304).
4. Add filtering, export, retention, and verification documentation (US-305 through US-307).

## Definition of done

- P0 stories meet all acceptance criteria.
- Audit records persist across refreshes and are protected by RBAC.
- Audit logging never blocks critical POS or inventory operations.
- No sensitive credentials, tokens, or payment details are written to the audit trail.
- Required build and manual verification checks pass.
- Relevant role, test, issue, and release documentation is updated.

## Phase 4 follow-up candidates

- Queue offline sales locally with pending, synchronized, and failed states, then synchronize through an API when connectivity returns.
- Add KDS ticket dispatch with Pending, Preparing, and Ready status changes; make audio chimes configurable.
- Replace or supplement browser storage with IndexedDB and/or an API for multi-terminal audit and transaction synchronization.
