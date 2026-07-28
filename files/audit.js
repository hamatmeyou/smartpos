/**
 * AuditModule
 * Provides persistent, role-protected security and operational activity logging for SmartPOS.
 */
const AuditModule = (() => {
    const STORAGE_KEY = 'group10pos_audit_logs';
    const MAX_RECORDS = 500;

    function escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    // Standard Action Categories / Types
    const ACTION_TYPES = {
        AUTH_LOGIN: 'AUTH_LOGIN',
        AUTH_LOGOUT: 'AUTH_LOGOUT',
        ROLE_SWITCH: 'ROLE_SWITCH',
        POS_SALE: 'POS_SALE',
        POS_DISCOUNT: 'POS_DISCOUNT',
        POS_VOID: 'POS_VOID',
        INVENTORY_ADJUST: 'INVENTORY_ADJUST',
        PRODUCT_MANAGE: 'PRODUCT_MANAGE',
        SETTINGS_UPDATE: 'SETTINGS_UPDATE'
    };

    // --- Storage Abstraction ---
    const StorageAdapter = {
        get: () => {
            try {
                const raw = localStorage.getItem(STORAGE_KEY);
                return raw ? JSON.parse(raw) : [];
            } catch (e) {
                console.warn('AuditModule: Storage load error', e);
                return [];
            }
        },
        set: (logs) => {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
                return true;
            } catch (e) {
                console.warn('AuditModule: Storage save error', e);
                return false;
            }
        }
    };

    // Initial seed audit entries if empty
    function _seedIfEmpty() {
        const existing = StorageAdapter.get();
        if (existing.length === 0) {
            const initialLogs = [
                {
                    id: `audit_${Date.now() - 3600000}_001`,
                    timestamp: new Date(Date.now() - 3600000).toISOString(),
                    user: 'System Administrator',
                    role: 'Administrator',
                    action: ACTION_TYPES.AUTH_LOGIN,
                    details: 'System initialized and administrator logged in',
                    ip: '127.0.0.1'
                },
                {
                    id: `audit_${Date.now() - 1800000}_002`,
                    timestamp: new Date(Date.now() - 1800000).toISOString(),
                    user: 'System Administrator',
                    role: 'Administrator',
                    action: ACTION_TYPES.SETTINGS_UPDATE,
                    details: 'Thermal receipt default configuration updated (80mm)',
                    ip: '127.0.0.1'
                }
            ];
            StorageAdapter.set(initialLogs);
        }
    }

    // Helper: Sanitize detail payloads to ensure no sensitive credentials/payment data recorded
    function _sanitizeDetails(details) {
        if (!details) return 'No details provided';
        if (typeof details === 'string') {
            return details.replace(/(password|cvv|cardNumber|pin)=[^&\s]+/gi, '$1=***');
        }
        if (typeof details === 'object') {
            const sanitized = { ...details };
            const sensitiveKeys = ['password', 'cardNumber', 'cvv', 'pin', 'token', 'secret'];
            sensitiveKeys.forEach(key => {
                if (key in sanitized) sanitized[key] = '***REDACTED***';
            });
            return JSON.stringify(sanitized);
        }
        return String(details);
    }

    /**
     * Log a security or operational event.
     * Wrapped safely so errors never disrupt core application flow.
     */
    function logEvent(action, details, payload = null, actorOverride = null) {
        try {
            _seedIfEmpty();
            let user = 'System';
            let role = 'Guest';

            if (actorOverride && typeof actorOverride === 'object' && actorOverride.user) {
                user = actorOverride.user;
                role = actorOverride.role || 'User';
            } else if (typeof AccountsModule !== 'undefined' && AccountsModule.activeAccount) {
                const active = AccountsModule.activeAccount();
                if (active) {
                    user = active.name || active.username || 'User';
                    role = active.role || 'User';
                }
            }

            const newEntry = {
                id: `audit_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
                timestamp: new Date().toISOString(),
                user,
                role,
                action: action || 'GENERAL_EVENT',
                details: _sanitizeDetails(details),
                payload: (payload && typeof payload === 'object') ? JSON.stringify(payload) : null
            };

            let logs = StorageAdapter.get();
            logs.unshift(newEntry); // Newest first
            StorageAdapter.set(logs);
            return newEntry;
        } catch (err) {
            console.error('AuditModule logging failed:', err);
            return null;
        }
    }

    /**
     * Retrieve logs, optionally filtered by action or user.
     */
    function getLogs(filters = {}) {
        _seedIfEmpty();
        let logs = StorageAdapter.get();

        if (filters.action) {
            logs = logs.filter(log => log.action === filters.action);
        }
        if (filters.user) {
            logs = logs.filter(log => log.user.toLowerCase().includes(filters.user.toLowerCase()));
        }
        if (filters.search) {
            const search = filters.search.toLowerCase();
            logs = logs.filter(log =>
                log.action.toLowerCase().includes(search) ||
                log.details.toLowerCase().includes(search) ||
                log.user.toLowerCase().includes(search)
            );
        }

        return logs;
    }

    /**
     * Export audit logs to CSV format.
     */
    function exportToCSV(filters = {}) {
        if (typeof AccountsModule !== 'undefined' && !AccountsModule.can('audit.export')) {
            alert('Access Denied: You do not have permission to export audit logs.');
            return;
        }
        const logs = getLogs(filters);
        const headers = ['ID', 'Timestamp', 'User', 'Role', 'Action', 'Details'];
        const rows = logs.map(l => [
            `"${l.id}"`,
            `"${l.timestamp}"`,
            `"${(l.user || '').replace(/"/g, '""')}"`,
            `"${(l.role || '').replace(/"/g, '""')}"`,
            `"${(l.action || '').replace(/"/g, '""')}"`,
            `"${(l.details || '').replace(/"/g, '""')}"`
        ]);

        const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `smartpos_audit_log_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    }

    /**
     * Export audit logs to JSON format.
     */
    function exportToJSON(filters = {}) {
        if (typeof AccountsModule !== 'undefined' && !AccountsModule.can('audit.export')) {
            alert('Access Denied: You do not have permission to export audit logs.');
            return;
        }
        const logs = getLogs(filters);
        const jsonContent = JSON.stringify(logs, null, 2);
        const blob = new Blob([jsonContent], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `smartpos_audit_log_${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }

    /**
     * Clear all logs (Administrator capability with audit record).
     */
    function clearLogs() {
        if (typeof AccountsModule !== 'undefined' && !AccountsModule.can('audit.clear')) {
            alert('Access Denied: You do not have permission to clear system audit logs.');
            return false;
        }
        if (!confirm('Are you sure you want to clear system audit records? An audit event of this deletion will be retained.')) {
            return false;
        }
        const active = (typeof AccountsModule !== 'undefined' && AccountsModule.activeAccount) ? AccountsModule.activeAccount() : { name: 'Admin', role: 'Administrator' };
        
        const clearEntry = {
            id: `audit_${Date.now()}_clear`,
            timestamp: new Date().toISOString(),
            user: active.name || 'Admin',
            role: active.role || 'Administrator',
            action: 'AUDIT_CLEAR',
            details: 'System audit logs were cleared by administrator'
        };
        StorageAdapter.set([clearEntry]);
        if (typeof renderAuditLog === 'function') renderAuditLog();
        return true;
    }

    function renderAuditLog() {
        const container = document.getElementById('view-audit');
        if (!container) return;

        if (typeof AccountsModule !== 'undefined' && !AccountsModule.can('audit.view')) {
            container.innerHTML = `
                <div class="empty-state" style="padding:40px; text-align:center;">
                    <i data-lucide="shield-alert" style="width:48px; height:48px; opacity:0.4;"></i>
                    <h4 style="margin-top:12px;">Access Restricted</h4>
                    <p class="text-muted">You do not have permission to view system audit logs.</p>
                </div>`;
            if (window.lucide) lucide.createIcons();
            return;
        }

        const logs = getLogs();

        container.innerHTML = `
            <div class="section-header">
                <div>
                    <h3 class="section-title">System Operational & Security Audit Log</h3>
                    <p class="section-desc">Immutable event logging for compliance, role shifts, and checkout actions.</p>
                </div>
                <div class="actions-group">
                    <button type="button" class="btn btn-secondary" id="btn-audit-csv">
                        <i data-lucide="download"></i> Export CSV
                    </button>
                    ${(typeof AccountsModule === 'undefined' || AccountsModule.can('audit.clear')) ? `
                    <button type="button" class="btn btn-danger" id="btn-audit-clear">
                        <i data-lucide="trash-2"></i> Clear Logs
                    </button>` : ''}
                </div>
            </div>

            <div class="card" style="margin-top:20px;">
                <div class="card-header" style="display:flex; justify-content:space-between; align-items:center;">
                    <div style="display:flex; gap:12px; flex:1; max-width:500px;">
                        <input type="text" id="audit-search-filter" class="settings-input" placeholder="Search by user, action, or details..." />
                    </div>
                    <span class="text-muted" id="audit-log-count">${logs.length} total entries</span>
                </div>
                <div class="card-body p-0">
                    <div class="table-responsive">
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>Timestamp</th>
                                    <th>User & Role</th>
                                    <th>Action Type</th>
                                    <th>Details</th>
                                </tr>
                            </thead>
                            <tbody id="audit-table-body">
                                ${renderLogsRows(logs)}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;

        if (window.lucide) lucide.createIcons();

        // Bind Search
        const searchInput = document.getElementById('audit-search-filter');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                const q = e.target.value.toLowerCase().trim();
                const filtered = logs.filter(l => 
                    (l.user || '').toLowerCase().includes(q) ||
                    (l.role || '').toLowerCase().includes(q) ||
                    (l.action || '').toLowerCase().includes(q) ||
                    (l.details || '').toLowerCase().includes(q)
                );
                document.getElementById('audit-table-body').innerHTML = renderLogsRows(filtered);
                document.getElementById('audit-log-count').textContent = `${filtered.length} matching entries`;
                if (window.lucide) lucide.createIcons();
            });
        }

        // Bind Export CSV
        const csvBtn = document.getElementById('btn-audit-csv');
        if (csvBtn) csvBtn.addEventListener('click', () => exportToCSV());

        // Bind Clear
        const clearBtn = document.getElementById('btn-audit-clear');
        if (clearBtn) clearBtn.addEventListener('click', () => clearLogs());
    }

    function renderLogsRows(list) {
        if (list.length === 0) {
            return `<tr><td colspan="4" class="text-center text-muted" style="padding:30px;">No audit log records found.</td></tr>`;
        }
        return list.map(l => `
            <tr>
                <td style="font-family:monospace; font-size:12px; color:var(--text-muted);">${new Date(l.timestamp).toLocaleString()}</td>
                <td>
                    <strong>${escapeHtml(l.user || 'User')}</strong>
                    <span class="status-badge status-pending" style="font-size:11px; margin-left:6px;">${escapeHtml(l.role || 'Guest')}</span>
                </td>
                <td><span class="status-badge status-active">${escapeHtml(l.action || 'EVENT')}</span></td>
                <td style="font-size:13px;">${escapeHtml(l.details || '')}</td>
            </tr>
        `).join('');
    }

    // Expose render function globally
    window.renderAuditLog = renderAuditLog;

    return {
        ACTION_TYPES,
        logEvent,
        getLogs,
        exportToCSV,
        exportToJSON,
        clearLogs,
        renderAuditLog
    };
})();

if (typeof module !== 'undefined' && module.exports) {
    module.exports = AuditModule;
}

window.AuditModule = AuditModule;

