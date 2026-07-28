# Release Notes

All notable changes to this project will be documented in this file.

## [Unreleased]

### Account testing
- Added browser-based test accounts for Administrator, Manager, Cashier, Inventory Clerk, Accountant, and Auditor.
- Added an Accounts page and role-based module access for pre-deployment testing.
- Restricted product management, stock adjustments, POS sales, and discounts according to the active role.

### 🔒 Security & Operational Auditing (Phase 3)
- Created `AuditModule` (`files/audit.js`) providing durable, role-protected event logging backed by `localStorage`.
- Added System Audit Log screen with real-time filters (Action Type, Actor, Date Range) and CSV / JSON exports.
- Integrated automatic audit hooks across active-role switches, POS sales, manager discount applications, cart voids, and inventory stock adjustments.
- Enforced role-based access restricting Audit Log view to **Administrator** and **Auditor** roles only.
- Implemented maximum retention limit (500 entries) to bound browser storage usage.

### 🚀 Features
- Added thermal receipt layout preview card with 80mm standard and 58mm mobile paper size support.
- Added digital receipt export actions (Print, Email, SMS link, and Save .txt download).
- Extended Receipt Settings panel with TIN/VAT Reg No., store address, contact phone, and barcode toggle.
- Integrated Sales History viewer to render thermal receipts for past transactions.

### 🐛 Bug Fixes
- Fixed `[plugin:vite:import-analysis]` syntax error in `files/pos.js` by cleaning up duplicate checkout and receipt functions (ISSUE-001).

---

## [1.0.0] - 2026-07-24

### 🚀 Features
- Initial setup of the project.

### 🐛 Bug Fixes
- None yet.
