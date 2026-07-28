/**
 * Local demo accounts, versatile business profiles, and role access for SmartPOS.
 */
const AccountsModule = (() => {
    const STORAGE_KEY = 'group10pos_accounts';
    const ACTIVE_KEY = 'group10pos_active_account';

    const ROLE_ACCESS = {
        Administrator: ['dashboard', 'pos', 'products', 'inventory', 'sales', 'reports', 'insights', 'settings', 'audit', 'accounts'],
        Manager: ['dashboard', 'pos', 'products', 'inventory', 'sales', 'reports', 'insights', 'accounts'],
        Cashier: ['dashboard', 'pos'],
        Barista: ['dashboard', 'pos'],
        'Chef / Kitchen Staff': ['dashboard', 'pos'],
        'Inventory Clerk': ['dashboard', 'products', 'inventory'],
        Accountant: ['dashboard', 'sales', 'reports'],
        Auditor: ['dashboard', 'sales', 'reports', 'inventory', 'audit']
    };

    const ACTION_ACCESS = {
        Administrator: ['product.manage', 'inventory.adjust', 'pos.sell', 'pos.discount', 'account.manage', 'settings.manage', 'audit.view', 'audit.export', 'audit.clear'],
        Manager: ['product.manage', 'inventory.adjust', 'pos.sell', 'pos.discount'],
        Cashier: ['pos.sell'],
        Barista: ['pos.sell'],
        'Chef / Kitchen Staff': ['pos.sell'],
        'Inventory Clerk': ['inventory.adjust'],
        Accountant: [],
        Auditor: ['audit.view', 'audit.export']
    };

    const BUSINESS_TEMPLATES = {
        cafe: {
            label: "Café & Coffee Shop (Beverages Modifiers & Barista Dispatch)",
            posMode: "restaurant",
            enableStationNotifications: true,
            defaultCategory: "Beverages",
            icon: "coffee"
        },
        restaurant: {
            label: "Restaurant & Bistro (Foods & Drinks Modifiers + Dual Dispatch)",
            posMode: "restaurant",
            enableStationNotifications: true,
            defaultCategory: "Meals & Food",
            icon: "utensils"
        },
        convenience: {
            label: "Convenience Store / Grocery (Retail Inventory & Stock Alerts)",
            posMode: "retail",
            enableStationNotifications: false,
            defaultCategory: "Snacks & Groceries",
            icon: "shopping-bag"
        },
        bakery: {
            label: "Bakery & Pastry Shop (Pastry Modifiers + Kitchen Routing)",
            posMode: "restaurant",
            enableStationNotifications: true,
            defaultCategory: "Bakery & Pastries",
            icon: "croissant"
        },
        retail: {
            label: "General Retail & Boutique (Standard Merchandise)",
            posMode: "retail",
            enableStationNotifications: false,
            defaultCategory: "Merchandise",
            icon: "package"
        }
    };

    const DEFAULT_ACCOUNTS = [
        { 
            id: 'admin-001', 
            name: 'Moscoso Andrei Matt', 
            username: 'admin', 
            role: 'Administrator', 
            password: 'Admin123!', 
            status: 'Active',
            businessType: 'cafe',
            assignedStation: 'all'
        },
        { 
            id: 'manager-001', 
            name: 'Maria Santos', 
            username: 'manager', 
            role: 'Manager', 
            password: 'Manager123!', 
            status: 'Active',
            businessType: 'cafe',
            assignedStation: 'all'
        },
        { 
            id: 'barista-001', 
            name: 'Marco Polo', 
            username: 'barista', 
            role: 'Barista', 
            password: 'Barista123!', 
            status: 'Active',
            businessType: 'cafe',
            assignedStation: 'barista'
        },
        { 
            id: 'chef-001', 
            name: 'Chef Antonio', 
            username: 'chef', 
            role: 'Chef / Kitchen Staff', 
            password: 'Chef123!', 
            status: 'Active',
            businessType: 'restaurant',
            assignedStation: 'kitchen'
        },
        { 
            id: 'cashier-001', 
            name: 'Juan Dela Cruz', 
            username: 'cashier', 
            role: 'Cashier', 
            password: 'Cashier123!', 
            status: 'Active',
            businessType: 'cafe',
            assignedStation: 'counter'
        }
    ];

    function accounts() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
            if (Array.isArray(saved) && saved.length) return saved;
        } catch (_) { /* seed default accounts */ }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_ACCOUNTS));
        return [...DEFAULT_ACCOUNTS];
    }

    function _save(list) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    }

    function activeAccount() {
        const list = accounts();
        const activeId = localStorage.getItem(ACTIVE_KEY) || 'admin-001';
        return list.find(account => account.id === activeId && account.status === 'Active') || list[0];
    }

    function canAccess(module) {
        const account = activeAccount();
        return module === 'logout' || (ROLE_ACCESS[account.role] || []).includes(module);
    }

    function can(action) {
        const account = activeAccount();
        return (ACTION_ACCESS[account.role] || []).includes(action);
    }

    function setActiveAccount(id) {
        const previous = activeAccount();
        const account = accounts().find(item => item.id === id && item.status === 'Active');
        if (!account) return;
        localStorage.setItem(ACTIVE_KEY, id);
        
        // Auto-configure system operational settings based on business template
        if (account.businessType && BUSINESS_TEMPLATES[account.businessType] && typeof SettingsModule !== 'undefined') {
            const tmpl = BUSINESS_TEMPLATES[account.businessType];
            const currentSettings = SettingsModule.load();
            currentSettings.posMode = tmpl.posMode;
            currentSettings.enableStationNotifications = tmpl.enableStationNotifications;
            SettingsModule.save(currentSettings);
        }

        if (typeof AuditModule !== 'undefined') {
            AuditModule.logEvent(
                AuditModule.ACTION_TYPES.ROLE_SWITCH,
                `User ${previous.name} (${previous.role}) switched active account profile to ${account.name} (${account.role})`,
                { fromId: previous.id, toId: account.id },
                { user: previous.name, role: previous.role }
            );
        }

        applyAccess();
        document.dispatchEvent(new CustomEvent('accountChanged', { detail: account }));
    }

    function addAccount(accData) {
        const list = accounts();
        const id = 'acc-' + Date.now();
        const account = {
            id,
            name: accData.name.trim(),
            username: accData.username.trim().toLowerCase(),
            role: accData.role || 'Cashier',
            password: accData.password || 'Pass123!',
            status: 'Active',
            businessType: accData.businessType || 'cafe',
            assignedStation: accData.assignedStation || 'all'
        };

        list.push(account);
        _save(list);

        if (typeof NotificationsModule !== 'undefined') {
            NotificationsModule.push('info', `New user account created: ${account.name} (${account.role})`, 'user-plus');
        }

        return account;
    }

    function deleteAccount(id) {
        let list = accounts();
        const target = list.find(a => a.id === id);
        if (!target) return;
        list = list.filter(a => a.id !== id);
        _save(list);
    }

    function applyAccess() {
        const account = activeAccount();

        // Update sidebar visibility based on permissions
        document.querySelectorAll('.sidebar-menu .menu-item').forEach(item => {
            const target = item.dataset.target;
            const permitted = canAccess(target);
            item.hidden = !permitted;
        });

        // Update header user badge
        const nameEl = document.querySelector('.profile-name');
        const roleEl = document.querySelector('.profile-role');
        const avatarEl = document.getElementById('user-profile-avatar');

        if (nameEl) nameEl.textContent = account.name;
        if (roleEl) roleEl.textContent = account.role;
        if (avatarEl) {
            avatarEl.src = `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(account.username)}`;
        }
    }

    function render() {
        const container = document.getElementById('view-accounts');
        if (!container) return;

        if (!can('account.manage')) {
            container.innerHTML = `
                <div class="empty-state" style="padding:40px; text-align:center;">
                    <i data-lucide="shield-alert" style="width:48px; height:48px; opacity:0.4;"></i>
                    <h4 style="margin-top:12px;">Access Restricted</h4>
                    <p class="text-muted">You do not have permission to manage user accounts.</p>
                </div>`;
            if (window.lucide) lucide.createIcons();
            return;
        }

        const list = accounts();

        function escapeHtml(str) {
            if (!str) return '';
            const div = document.createElement('div');
            div.textContent = str;
            return div.innerHTML;
        }

        container.innerHTML = `
            <div class="section-header">
                <div>
                    <h3 class="section-title">User Accounts & Role-Based Access Control (RBAC)</h3>
                    <p class="section-desc">Manage system staff accounts, roles, access permissions, and active statuses.</p>
                </div>
                <div class="actions-group">
                    <button type="button" class="btn btn-primary" id="btn-add-account">
                        <i data-lucide="user-plus"></i> Add Staff Account
                    </button>
                </div>
            </div>

            <div class="alert alert-warning" style="margin-top: 16px; display: flex; align-items: center; gap: 12px; background: rgba(245, 158, 11, 0.1); border: 1px solid rgba(245, 158, 11, 0.3); border-radius: 8px; padding: 12px 16px; color: #d97706;">
                <i data-lucide="shield-alert" style="width:20px; height:20px; flex-shrink:0;"></i>
                <div style="font-size: 13px;">
                    <strong>Prototype Storage Model:</strong> User credentials and role policies are stored in browser <code>localStorage</code> for demonstration and offline testing. In a production deployment, credentials must be authenticated via secure server-side sessions with cryptographic password hashing.
                </div>
            </div>

            <div class="card" style="margin-top:20px;">
                <div class="card-header" style="display:flex; justify-content:space-between; align-items:center;">
                    <h4 class="card-title">Staff Members (${list.length})</h4>
                </div>
                <div class="card-body p-0">
                    <div class="table-responsive">
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>Staff Member</th>
                                    <th>Username</th>
                                    <th>Assigned Role</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${list.map(a => `
                                    <tr>
                                        <td>
                                            <div style="display:flex; align-items:center; gap:10px;">
                                                <img src="https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(a.username)}" style="width:32px; height:32px; border-radius:50%; background:#e2e8f0;" alt="${escapeHtml(a.name)}" />
                                                <strong>${escapeHtml(a.name)}</strong>
                                            </div>
                                        </td>
                                        <td style="font-family:monospace;">${escapeHtml(a.username)}</td>
                                        <td><span class="status-badge status-pending">${escapeHtml(a.role)}</span></td>
                                        <td><span class="status-badge status-active">${escapeHtml(a.status)}</span></td>
                                        <td>
                                            ${a.id !== activeAccount().id ? `
                                            <button type="button" class="action-btn delete-btn delete-acc-btn" data-id="${a.id}" title="Delete Account">
                                                <i data-lucide="trash-2"></i>
                                            </button>` : '<span class="text-muted" style="font-size:12px;">Active Session</span>'}
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;

        if (window.lucide) lucide.createIcons();

        // Bind delete buttons
        container.querySelectorAll('.delete-acc-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                if (id && confirm('Are you sure you want to delete this staff account?')) {
                    deleteAccount(id);
                    render();
                    applyAccess();
                }
            });
        });

        // Bind Add Staff Account modal
        const addBtn = document.getElementById('btn-add-account');
        if (addBtn) {
            addBtn.addEventListener('click', () => {
                const name = prompt('Enter staff member full name:');
                if (!name) return;
                const username = prompt('Enter username:');
                if (!username) return;
                const role = prompt('Enter role (Administrator, Manager, Cashier, Barista, Chef / Kitchen Staff, Inventory Clerk):', 'Cashier');
                if (!role) return;

                addAccount({
                    name: name.trim(),
                    username: username.trim().toLowerCase(),
                    role: role.trim(),
                    password: 'Password123!',
                    status: 'Active'
                });

                render();
                applyAccess();
            });
        }
    }

    function init() {
        accounts();
        applyAccess();
    }

    return { 
        init, 
        render,
        canAccess, 
        can, 
        activeAccount, 
        setActiveAccount, 
        accounts, 
        addAccount, 
        deleteAccount,
        BUSINESS_TEMPLATES 
    };
})();

document.addEventListener('DOMContentLoaded', () => {
    AccountsModule.init();
});

window.AccountsModule = AccountsModule;

