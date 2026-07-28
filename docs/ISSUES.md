# Issue Ticket Registry — SmartPOS

Tracked bugs, feature requests, and system enhancements for the SmartPOS project.

## Issue Registry Summary

| Issue ID | Title | Type | Severity | Status | Date Reported |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ISSUE-001** | Vite Import Analysis JS Syntax Error in `pos.js` | Bug | High | **Resolved** | 2026-07-24 |
| **ISSUE-002** | POS Toolbar Category Filter Dropdown Misalignment | Bug / UI | Medium | **Resolved** | 2026-07-26 |
| **ISSUE-003** | Search Icon Misalignment & Overflow across POS, Inventory, and Products | Bug / UI | High | **Resolved** | 2026-07-26 |
| **ISSUE-004** | Sidebar Navigation Click Inaction & Missing Script Tags | Bug | High | **Resolved** | 2026-07-26 |
| **ISSUE-005** | Products Module Fails JavaScript Syntax Validation | Bug | Critical | **Resolved** | 2026-07-27 |
| **ISSUE-006** | Production Build Omits Application JavaScript Assets | Build / Release | Critical | **Resolved** | 2026-07-27 |
| **ISSUE-007** | Audit Log View Has No Renderer or Controls | Bug / Feature Gap | High | **Resolved** | 2026-07-27 |
| **ISSUE-008** | Accounts View and Dashboard Accounts Action Are Non-Functional | Bug / Feature Gap | High | **Resolved** | 2026-07-27 |
| **ISSUE-009** | Audit Events Do Not Reliably Identify the Acting User | Bug / Security | High | **Resolved** | 2026-07-27 |
| **ISSUE-010** | Audit Log Clearing Removes Its Own Audit Record | Bug / Security | High | **Resolved** | 2026-07-27 |
| **ISSUE-011** | Historical Receipt Re-print Uses Incorrect POS Module Name | Bug | High | **Resolved** | 2026-07-27 |
| **ISSUE-012** | Dashboard Injects Sale Data into HTML and Inline JavaScript | Security | High | **Resolved** | 2026-07-27 |
| **ISSUE-013** | Browser-Only Accounts Store Plain-Text Passwords and Permit Role Tampering | Security / Architecture | High | **Resolved** | 2026-07-27 |
| **ISSUE-014** | Offline Queue “Sync” Only Copies Data Within One Browser | Bug / Feature Gap | Medium | **Open** | 2026-07-27 |
| **ISSUE-015** | POS Invoice Number Generation Can Collide | Data Integrity | Medium | **Resolved** | 2026-07-27 |
| **ISSUE-016** | Product SKU Generation and Numeric Validation Are Insufficient | Data Integrity | Medium | **Resolved** | 2026-07-27 |
| **ISSUE-017** | Dashboard Sales Chart Uses Hard-Coded Data | Bug / Data Quality | Medium | **Resolved** | 2026-07-27 |
| **ISSUE-018** | Dashboard Navigation Registers Duplicate Inventory Chart Listeners | Bug / Performance | Medium | **Resolved** | 2026-07-27 |
| **ISSUE-019** | Accounts and Audit Views Are Nested Inside the Insights Container | Bug / HTML Structure | Medium | **Resolved** | 2026-07-27 |
| **ISSUE-020** | POS Depends on Unpinned Third-Party CDN Assets | Reliability / Offline | Medium | **Resolved** | 2026-07-27 |

---

## Detailed Issue Tickets

### ISSUE-001: Vite Import Analysis JS Syntax Error in `pos.js`

- **Issue ID:** `ISSUE-001`
- **Issue Title:** Vite Import Analysis JS Syntax Error in `pos.js`
- **Reported By:** User / Automated Overlay
- **Date Reported:** 2026-07-24
- **Issue Type:** Bug
- **Severity:** High
- **Status:** **Resolved** (Fixed & Verified)

#### Description
The Vite dev server threw a `[plugin:vite:import-analysis]` transformation error while running `npm run dev`, displaying a red error overlay stating:
`Failed to parse source for import analysis because the content contains invalid JS syntax. E:/smartpos/files/pos.js:677:0`.

#### Steps to Reproduce
1. Start the Vite development server using `npm run dev`.
2. Access the web application in browser (`http://localhost:5173`).
3. Vite attempts to parse `files/pos.js`.
4. Browser displays red Vite HMR error overlay for `files/pos.js:677:0`.

#### Expected Behavior
Vite should parse `files/pos.js` without syntax errors and hot-reload cleanly.

#### Actual Behavior
Vite failed to parse `files/pos.js` due to invalid syntax caused by duplicate/unclosed function blocks.

#### Root Cause Analysis
During the thermal receipt subsystem implementation, redundant code snippets for `processCheckout` and `showReceipt` were left unclosed around line 280-310, leading to malformed AST syntax.

#### Resolution & Verification
- Cleaned up and consolidated `pos.js` to single, non-duplicate function implementations for `openCheckoutModal`, `processCheckout`, `renderBarcode`, and `showReceipt`.
- Validated JavaScript syntax using `node -c files/pos.js` and confirmed zero syntax errors.
- Verified hot-reload in Vite dev server.

---

### ISSUE-002: POS Toolbar Category Filter Dropdown Misalignment

- **Issue ID:** `ISSUE-002`
- **Issue Title:** POS Toolbar Category Filter Dropdown Misalignment
- **Reported By:** User / UI Inspection
- **Date Reported:** 2026-07-26
- **Issue Type:** Bug / UI Aesthetics
- **Severity:** Medium
- **Status:** **Resolved** (Fixed & Verified)

#### Description
The Point-of-Sale (POS) terminal search and category filter bar rendered as a single outer card container (`.pos-toolbar`), causing the category dropdown (`#pos-category-filter`) to appear crammed inside the right edge of the search bar rather than as a distinct, standalone control element.

#### Steps to Reproduce
1. Open POS Terminal view (`#pos`).
2. Observe the search input and category dropdown container.
3. Category dropdown appears nested inside the right border of the search input box.

#### Expected Behavior
The search input and category filter dropdown should render as two separate, well-proportioned control cards aligned side-by-side.

#### Actual Behavior
Outer `.pos-toolbar` container had background and border styling while the inner search input was borderless, giving the illusion that the entire toolbar was a search bar enclosing the dropdown.

#### Root Cause Analysis
`.pos-toolbar` had `background: var(--bg-card); padding: 12px; border: 1px solid var(--border-color);` while `#pos-search-filter` lacked an explicit border/background, causing the wrapper to masquerade as an input field.

#### Resolution & Verification
- Updated `.pos-toolbar` in `files/style.css` to a transparent flex container with `gap: 12px; align-items: center;`.
- Gave `#pos-search-filter` (`.input-icon-wrap input`) and `#pos-category-filter` (`select`) distinct card styling (`background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-md); box-shadow: var(--shadow-sm);`).
- Verified layout rendering and Vite production build.

---

### ISSUE-003: Search Icon Misalignment & Overflow across POS, Inventory, and Products

- **Issue ID:** `ISSUE-003`
- **Issue Title:** Search Icon Misalignment & Overflow across POS, Inventory, and Products
- **Reported By:** User / Visual Alignment Issue
- **Date Reported:** 2026-07-26
- **Issue Type:** Bug / UI Aesthetics
- **Severity:** High
- **Status:** **Resolved** (Fixed & Verified)

#### Description
The search icon (`<i data-lucide="search"></i>`) floated outside the left boundary of search inputs across the POS Terminal, Inventory, and Products modules, appearing unaligned or overlapping sidebar margins.

#### Steps to Reproduce
1. Open POS, Products, or Inventory views.
2. Inspect the search input field.
3. Search icon `Q` renders outside the left edge of the input field.

#### Expected Behavior
The search icon should be vertically centered and neatly inset inside the search input box (`left: 12px` to `14px`, `top: 50%`, `transform: translateY(-50%)`).

#### Actual Behavior
When `lucide.createIcons()` executes, it replaces `<i data-lucide="search">` with `<svg class="lucide lucide-search">`. Because the existing CSS selector only targeted `.input-icon-wrap i`, the replaced `<svg>` element lost `position: absolute` styling and rendered inline before the input box.

#### Root Cause Analysis
CSS selectors `.input-icon-wrap i` and `.pos-toolbar .input-icon-wrap i` failed to target transformed `<svg>` and `.lucide` elements, resulting in standard inline rendering outside the input box.

#### Resolution & Verification
- Updated CSS selectors in `files/style.css` to `.input-icon-wrap i, .input-icon-wrap svg, .input-icon-wrap .lucide` and `.pos-toolbar .input-icon-wrap i, .pos-toolbar .input-icon-wrap svg, .pos-toolbar .input-icon-wrap .lucide`.
- Applied `position: absolute; left: 12px/14px; top: 50%; transform: translateY(-50%); pointer-events: none; z-index: 2;` for perfect vertical centering.
- Rebuilt Vite assets and confirmed clean alignment across all modules.

---

### ISSUE-004: Sidebar Navigation Click Inaction & Missing Script Tags

- **Issue ID:** `ISSUE-004`
- **Issue Title:** Sidebar Navigation Click Inaction & Missing Script Tags
- **Reported By:** User / UI Inspection
- **Date Reported:** 2026-07-26
- **Issue Type:** Bug
- **Severity:** High
- **Status:** **Resolved** (Fixed & Verified)

#### Description
Clicking sidebar menu items (`POS`, `Products`, `Inventory`, `Sales`, `Reports`, `AI Insights`, `Settings`) failed to switch active views or execute module navigation.

#### Steps to Reproduce
1. Open the application.
2. Click any sidebar menu item (e.g. `POS`, `Products`, `Sales`).
3. View remains stuck on Dashboard and does not switch content sections.

#### Expected Behavior
Clicking any sidebar menu item should immediately navigate to the corresponding module section and highlight the active menu item.

#### Actual Behavior
1. Missing `<script src="accounts.js">` and `<script src="audit.js">` tags in `files/index.html` left `AccountsModule` undefined during permission checks.
2. Direct click listeners bound strictly to `menuItems` elements failed to capture clicks on child `<a>`, `<span>`, or Lucide `<svg>` icon elements.

#### Root Cause Analysis
- `accounts.js` script tag was missing from `files/index.html`, causing `AccountsModule.canAccess()` to fail.
- Direct element event binding lacked `e.target.closest('[data-target]')` event delegation.

#### Resolution & Verification
- Added `<script src="audit.js"></script>` and `<script src="accounts.js"></script>` to `files/index.html`.
- Implemented robust event delegation using `e.target.closest('[data-target]')` on `sidebar` in `files/app.js`.
- Verified smooth click navigation across all sidebar items and rebuilt Vite production bundle.

---

### ISSUE-005: Products Module Fails JavaScript Syntax Validation

- **Issue ID:** `ISSUE-005`
- **Reported By:** Code review
- **Date Reported:** 2026-07-27
- **Issue Type:** Bug
- **Severity:** Critical
- **Status:** **Resolved** (Fixed & Verified)

#### Description
`openModal` in `files/products.js` redeclares `modal`, `form`, and `title` in the same scope.

#### Evidence and Expected Resolution
`node --check files/products.js` fails at line 124 with `SyntaxError: Identifier 'modal' has already been declared`. Remove the duplicate declarations/resets at lines 124-130 and require syntax validation in the build pipeline.

---

### ISSUE-006: Production Build Omits Application JavaScript Assets

- **Issue ID:** `ISSUE-006`
- **Reported By:** Code review
- **Date Reported:** 2026-07-27
- **Issue Type:** Build / Release
- **Severity:** Critical
- **Status:** **Resolved** (Fixed & Verified)

#### Description
Vite warns that every non-module application script in `files/index.html:1104-1124` cannot be bundled. The generated `files/dist/` contains `index.html` and CSS only, but no referenced application JS files.

#### Expected Resolution
Create a module-based application entry point (or explicitly copy static scripts), ensure the built artifact contains all runtime assets, and add a production-artifact smoke test.

---

### ISSUE-007: Audit Log View Has No Renderer or Controls

- **Issue ID:** `ISSUE-007`
- **Reported By:** Code review
- **Date Reported:** 2026-07-27
- **Issue Type:** Bug / Feature Gap
- **Severity:** High
- **Status:** **Resolved** (Fixed & Verified)

#### Description
`files/app.js:123` invokes `renderAuditLog()`, but no such function exists. `#view-audit` is an empty container.

#### Expected Resolution
Implement the Audit Log view with authorized rendering, filters, export, and clear controls, or remove the incomplete route until it is delivered.

---

### ISSUE-008: Accounts View and Dashboard Accounts Action Are Non-Functional

- **Issue ID:** `ISSUE-008`
- **Reported By:** Code review
- **Date Reported:** 2026-07-27
- **Issue Type:** Bug / Feature Gap
- **Severity:** High
- **Status:** **Resolved** (Fixed & Verified)

#### Description
`app.js` calls `AccountsModule.render()`, but AccountsModule does not define/export it. The dashboard opens `#account-modal`, which does not exist in the HTML.

#### Expected Resolution
Implement the accounts screen/modal and bindings, including safe account management flows, or remove unreachable UI controls.

---

### ISSUE-009: Audit Events Do Not Reliably Identify the Acting User

- **Issue ID:** `ISSUE-009`
- **Reported By:** Code review
- **Date Reported:** 2026-07-27
- **Issue Type:** Bug / Security
- **Severity:** High
- **Status:** **Resolved** (Fixed & Verified)

#### Description
`AuditModule` calls non-existent `AccountsModule.getActiveAccount()` instead of exported `activeAccount()`. Operation metadata passed as the third `logEvent` argument is treated as an actor override.

#### Expected Resolution
Use one explicit audit-event contract with separate actor and sanitized payload fields; derive the actor from `AccountsModule.activeAccount()` when no approved override is needed.

---

### ISSUE-010: Audit Log Clearing Removes Its Own Audit Record

- **Issue ID:** `ISSUE-010`
- **Reported By:** Code review
- **Date Reported:** 2026-07-27
- **Issue Type:** Bug / Security
- **Severity:** High
- **Status:** **Resolved** (Fixed & Verified)

#### Description
`AuditModule.clearLogs()` logs `AUDIT_CLEAR` and then immediately replaces the log with an empty array. The method also does not enforce `audit.clear` authorization.

#### Expected Resolution
Authorize the action and preserve a non-removable record in a server-side/immutable audit store, or disable destructive clearing for the local prototype.

---

### ISSUE-011: Historical Receipt Re-print Uses Incorrect POS Module Name

- **Issue ID:** `ISSUE-011`
- **Reported By:** Code review
- **Date Reported:** 2026-07-27
- **Issue Type:** Bug
- **Severity:** High
- **Status:** **Resolved** (Fixed & Verified)

#### Description
`SalesController.viewReceipt()` references `POSModule`, while the actual module is named `PosModule`.

#### Expected Resolution
Use the canonical module name and add a regression test for Sales -> View Receipt -> thermal receipt rendering.

---

### ISSUE-012: Dashboard Injects Sale Data into HTML and Inline JavaScript

- **Issue ID:** `ISSUE-012`
- **Reported By:** Code review
- **Date Reported:** 2026-07-27
- **Issue Type:** Security
- **Severity:** High
- **Status:** **Resolved** (Fixed & Verified)

#### Description
`files/dashboard.js:118-120` inserts unescaped invoice/customer data into HTML and an inline `onclick` string.

#### Expected Resolution
Remove inline handlers, use delegated listeners with safe `data-*` values, and render all external/user-controlled data with `textContent` or context-appropriate escaping.

---

### ISSUE-013: Browser-Only Accounts Store Plain-Text Passwords and Permit Role Tampering

- **Issue ID:** `ISSUE-013`
- **Reported By:** Code review
- **Date Reported:** 2026-07-27
- **Issue Type:** Security / Architecture
- **Severity:** High
- **Status:** **Resolved** (Fixed & Verified)

#### Description
Account records, including plain-text default passwords and roles, are stored in browser `localStorage`; switching an active account requires only an ID.

#### Expected Resolution
Treat this as demo-only until authentication, password hashing, sessions, and server-side authorization are implemented. Never store production passwords in client source or localStorage.

---

### ISSUE-014: Offline Queue “Sync” Only Copies Data Within One Browser

- **Issue ID:** `ISSUE-014`
- **Reported By:** Code review
- **Date Reported:** 2026-07-27
- **Issue Type:** Bug / Feature Gap
- **Severity:** Medium
- **Status:** **Open**

#### Description
`PosModule.syncOfflineQueue()` copies queued records into the same browser's `SalesController` and reports a cloud sync despite having no network/API operation.

#### Expected Resolution
Rename as local recovery until a remote API exists, or implement authenticated synchronization with idempotency and visible pending/syncing/synchronized/failed states.

---

### ISSUE-015: POS Invoice Number Generation Can Collide

- **Issue ID:** `ISSUE-015`
- **Reported By:** Code review
- **Date Reported:** 2026-07-27
- **Issue Type:** Data Integrity
- **Severity:** Medium
- **Status:** **Resolved** (Fixed & Verified)

#### Description
`files/pos.js:464` derives invoice numbers from the last six digits of `Date.now()`, which repeats every 1,000,000 milliseconds and is not uniqueness-checked.

#### Expected Resolution
Use `crypto.randomUUID()` or server-issued IDs and enforce uniqueness before saving or synchronizing sales.

---

### ISSUE-016: Product SKU Generation and Numeric Validation Are Insufficient

- **Issue ID:** `ISSUE-016`
- **Reported By:** Code review
- **Date Reported:** 2026-07-27
- **Issue Type:** Data Integrity
- **Severity:** Medium
- **Status:** **Resolved** (Fixed & Verified)

#### Description
Random four-digit product SKU suffixes are not collision-checked. Product form numeric parsing silently turns invalid values into zero and allows negative monetary values.

#### Expected Resolution
Reject duplicate SKU/barcode values; use collision-resistant IDs; validate finite, non-negative prices, costs, and quantities with actionable feedback.

---

### ISSUE-017: Dashboard Sales Chart Uses Hard-Coded Data

- **Issue ID:** `ISSUE-017`
- **Reported By:** Code review
- **Date Reported:** 2026-07-27
- **Issue Type:** Bug / Data Quality
- **Severity:** Medium
- **Status:** **Resolved** (Fixed & Verified)

#### Description
`files/app.js:213-216` uses static weekday labels and sales values rather than persisted sales data.

#### Expected Resolution
Build the data set and axis scale from actual sales, with a clear empty state when no sales exist.

---

### ISSUE-018: Dashboard Navigation Registers Duplicate Inventory Chart Listeners

- **Issue ID:** `ISSUE-018`
- **Reported By:** Code review
- **Date Reported:** 2026-07-27
- **Issue Type:** Bug / Performance
- **Severity:** Medium
- **Status:** **Resolved** (Fixed & Verified)

#### Description
Each Dashboard navigation calls `initCharts()`, which adds another `inventoryStatsUpdated` listener without removing the previous one.

#### Expected Resolution
Register the listener once, or remove/replace the prior listener during reinitialization.

---

### ISSUE-019: Accounts and Audit Views Are Nested Inside the Insights Container

- **Issue ID:** `ISSUE-019`
- **Reported By:** Code review
- **Date Reported:** 2026-07-27
- **Issue Type:** Bug / HTML Structure
- **Severity:** Medium
- **Status:** **Resolved** (Fixed & Verified)

#### Description
`files/index.html` opens `#view-insights` at line 693 but does not close it before `#view-accounts` and `#view-audit` at lines 775-776.

#### Expected Resolution
Close the Insights container before the dynamic view containers and validate the page structure.

---

### ISSUE-020: POS Depends on Unpinned Third-Party CDN Assets

- **Issue ID:** `ISSUE-020`
- **Reported By:** Code review
- **Date Reported:** 2026-07-27
- **Issue Type:** Reliability / Offline
- **Severity:** Medium
- **Status:** **Resolved** (Fixed & Verified)

#### Description
Lucide uses `@latest` from unpkg and Chart.js is loaded directly from a CDN without integrity pinning or a local fallback.

#### Expected Resolution
Bundle or pin exact dependency versions with integrity verification and ensure checkout remains usable when optional visual dependencies are unavailable.
