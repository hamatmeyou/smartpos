# Test Cases

Use this template to document and track test cases for the project.

| Test Case ID | Module / Feature | Description | Pre-conditions | Steps to Reproduce | Expected Result | Actual Result | Status (Pass/Fail) |
|---|---|---|---|---|---|---|---|
| TC-001 | Example Feature | Verify successful operation with valid inputs | System is running | 1. Navigate to feature<br>2. Input valid data<br>3. Submit | Success message displayed | | |
| TC-002 | Example Feature | Verify error handling with invalid inputs | System is running | 1. Navigate to feature<br>2. Input invalid data<br>3. Submit | Error message displayed | | |
| TC-003 | Test accounts | Verify all seeded role accounts are available | Open SmartPOS | 1. Open Accounts<br>2. Confirm the listed accounts | Administrator, Manager, Cashier, Inventory Clerk, Accountant, and Auditor are listed with temporary credentials | | |
| TC-004 | Role access | Verify module access changes by role | Open Accounts as Administrator | 1. Select “Test this role” for each account<br>2. Inspect sidebar and attempt restricted routes | Only the role's permitted modules are visible and accessible | | |
| TC-005 | Test accounts | Restore the default demo setup | Account data has been changed | 1. Open Accounts<br>2. Select “Restore test accounts” | All six original accounts are restored and Administrator becomes active | | |
| TC-006 | Role restrictions | Verify restricted actions cannot be performed | Test account is active | 1. Switch to Cashier, Inventory Clerk, Accountant, or Auditor<br>2. Open accessible modules | Product edit/delete and stock adjustment controls are hidden unless granted; only Manager/Administrator can apply POS discounts | | |
| TC-007 | Audit trail | Verify persistent logging of operational actions | System is running | 1. Switch active role<br>2. Perform POS sale, discount, cart void, and stock adjustment<br>3. Open Audit Log | Every action is logged with timestamp, user, role, action type, and details | Pass | Pass |
| TC-008 | Audit RBAC | Verify Audit Log permission protection | Active account set to Cashier or Manager | 1. Inspect sidebar navigation<br>2. Try navigating to #audit | Audit Log item is hidden and access is denied | Pass | Pass |
| TC-009 | Audit filtering & export | Verify audit filter toolbar and CSV/JSON export | Audit records exist | 1. Apply Action Type or User filter<br>2. Click Export CSV and Export JSON | Table updates to matching records and valid CSV/JSON files download | Pass | Pass |
| TC-010 | Audit retention safeguard | Verify max records limit enforcement | Storage limit reached | 1. Generate > 500 audit events | Oldest events are pruned; system remains performant and no storage errors occur | Pass | Pass |
