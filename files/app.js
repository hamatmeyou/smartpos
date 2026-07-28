document.addEventListener('DOMContentLoaded', () => {
    // Initialize Lucide Icons
    lucide.createIcons();

    // Elements
    const sidebar = document.querySelector('.sidebar');
    const menuToggle = document.querySelector('.menu-toggle');
    const pageTitle = document.getElementById('page-title');
    
    // Charts references
    let salesChart = null;
    let donutChart = null;

    // Mobile Sidebar Toggle
    if (menuToggle) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('sidebar-open');
        });
    }

    // Close sidebar when clicking main content on mobile
    document.querySelector('.main-content').addEventListener('click', (e) => {
        if (!e.target.closest('.sidebar') && !e.target.closest('.menu-toggle')) {
            sidebar.classList.remove('sidebar-open');
        }
    });

    // Navigation Logic
    function navigateToSection(targetId) {
        if (typeof AccountsModule !== 'undefined' && !AccountsModule.canAccess(targetId)) {
            targetId = 'dashboard';
        }

        // View elements helper
        const viewsMap = {
            dashboard: document.getElementById('view-dashboard'),
            pos: document.getElementById('view-pos'),
            sales: document.getElementById('view-sales'),
            products: document.getElementById('view-products'),
            inventory: document.getElementById('view-inventory'),
            settings: document.getElementById('view-settings'),
            insights: document.getElementById('view-insights'),
            accounts: document.getElementById('view-accounts'),
            audit: document.getElementById('view-audit'),
            fallback: document.getElementById('view-fallback')
        };

        const activeKey = viewsMap[targetId] ? targetId : 'fallback';

        // Null-safe view switching
        Object.keys(viewsMap).forEach(key => {
            const el = viewsMap[key];
            if (el) {
                if (key === activeKey) {
                    el.classList.add('active-view');
                } else {
                    el.classList.remove('active-view');
                }
            }
        });

        // Update active class on menu items & clear inline background overrides
        const allMenuItems = document.querySelectorAll('.sidebar-menu .menu-item, .sidebar-footer .menu-item');
        allMenuItems.forEach(item => {
            const link = item.querySelector('a');
            if (link) link.style.backgroundColor = '';

            if (item.getAttribute('data-target') === targetId) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });

        // Close sidebar on mobile
        if (sidebar) sidebar.classList.remove('sidebar-open');

        // Scroll content wrapper to top
        const contentWrap = document.querySelector('.content-wrapper');
        if (contentWrap) contentWrap.scrollTop = 0;

        // Specific module initializer hooks
        if (activeKey === 'dashboard') {
            if (pageTitle) pageTitle.textContent = 'Dashboard';
            if (typeof DashboardModule !== 'undefined') DashboardModule.refreshKPIs();
            initCharts();
        } else if (activeKey === 'pos') {
            if (pageTitle) pageTitle.textContent = 'Point of Sale';
            if (typeof PosModule !== 'undefined') PosModule.init();
        } else if (activeKey === 'sales') {
            if (pageTitle) pageTitle.textContent = 'Sales';
            if (typeof SalesModule !== 'undefined') SalesModule.init();
        } else if (activeKey === 'products') {
            if (pageTitle) pageTitle.textContent = 'Products';
            if (typeof ProductsModule !== 'undefined') ProductsModule.init();
        } else if (activeKey === 'inventory') {
            if (pageTitle) pageTitle.textContent = 'Inventory';
            if (typeof InventoryModule !== 'undefined') InventoryModule.init();
        } else if (activeKey === 'settings') {
            if (pageTitle) pageTitle.textContent = 'Settings';
            if (typeof SettingsModule !== 'undefined') SettingsModule.init();
        } else if (activeKey === 'insights') {
            if (pageTitle) pageTitle.textContent = 'AI Insights';
            if (typeof InsightsModule !== 'undefined') InsightsModule.init();
        } else if (activeKey === 'accounts') {
            if (pageTitle) pageTitle.textContent = 'Accounts';
            if (typeof AccountsModule !== 'undefined') AccountsModule.render();
        } else if (activeKey === 'audit') {
            if (pageTitle) pageTitle.textContent = 'System Audit Log';
            if (typeof renderAuditLog === 'function') renderAuditLog();
        } else {
            let formattedName = targetId ? targetId.toUpperCase() : 'RESTRICTED';
            if (targetId === 'logout') formattedName = 'Logout';
            else if (targetId) formattedName = targetId.charAt(0).toUpperCase() + targetId.slice(1);

            if (pageTitle) pageTitle.textContent = formattedName;
            const restr = document.getElementById('restricted-module-name');
            if (restr) restr.textContent = formattedName;
        }
    }

    // Bind sidebar clicks with robust event delegation
    if (sidebar) {
        sidebar.addEventListener('click', (e) => {
            const targetEl = e.target.closest('[data-target]');
            if (targetEl) {
                e.preventDefault();
                const targetId = targetEl.getAttribute('data-target');
                if (targetId) {
                    navigateToSection(targetId);
                }
            }
        });
    }

    // Bind general nav triggers (like "View All" links)
    document.addEventListener('click', (e) => {
        const trigger = e.target.closest('.nav-trigger');
        if (trigger) {
            e.preventDefault();
            const targetId = trigger.getAttribute('data-target');
            if (targetId) {
                navigateToSection(targetId);
            }
        }
    });

    // Listen to hash changes for standard anchors
    window.addEventListener('hashchange', () => {
        const hash = window.location.hash.replace('#', '');
        if (hash) {
            navigateToSection(hash);
        }
    });

    // Apply saved customization settings immediately on boot
    if (typeof SettingsModule !== 'undefined') {
        SettingsModule.applyAll();
    }

    if (typeof DashboardModule !== 'undefined') {
        DashboardModule.init();
    }
    
    if (typeof PosModule !== 'undefined') {
        PosModule.init();
    }

    if (typeof NotificationsModule !== 'undefined') {
        NotificationsModule.init();
    }

    // Handle initial hash check
    const initialHash = window.location.hash.replace('#', '');
    if (initialHash) {
        navigateToSection(initialHash);
    } else {
        initCharts();
    }

    // ── Global Inventory Chart Listener Handler ──────────────────────────────
    function updateDonutChart() {
        const donutCtx = document.getElementById('inventoryStatusChart');
        if (!donutCtx) return;
        const stats = window.__inventoryStats || [110, 22, 20];
        if (donutChart) {
            donutChart.data.datasets[0].data = stats;
            donutChart.update();
        } else {
            createDonutChart(donutCtx, stats);
        }
    }

    function createDonutChart(donutCtx, stats) {
        if (donutChart) donutChart.destroy();
        donutChart = new Chart(donutCtx, {
            type: 'doughnut',
            data: {
                labels: ['In Stock', 'Low Stock', 'Out of Stock'],
                datasets: [{
                    data: stats,
                    backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
                    borderWidth: 4,
                    borderColor: '#ffffff',
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '75%',
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: '#0f172a',
                        titleFont: { family: 'Inter', size: 12, weight: 'bold' },
                        bodyFont: { family: 'Inter', size: 13 },
                        padding: 12,
                        cornerRadius: 8,
                        callbacks: {
                            label: function(context) {
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const value = context.raw;
                                const percentage = total ? ((value / total) * 100).toFixed(1) : 0;
                                return ` ${context.label}: ${value} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    }

    // Register inventory stats update listener ONCE at document level
    document.addEventListener('inventoryStatsUpdated', updateDonutChart);

    // Timeline Filter Change Listener
    const timelineFilter = document.getElementById('dash-sales-filter');
    if (timelineFilter) {
        timelineFilter.addEventListener('change', () => initCharts());
    }

    // Chart.js Initializers
    function initCharts() {
        if (salesChart) salesChart.destroy();

        const salesCtx = document.getElementById('salesOverviewChart');
        const donutCtx = document.getElementById('inventoryStatusChart');

        if (salesCtx) {
            // Dynamic Sales Overview Data from SalesController
            const salesList = typeof SalesController !== 'undefined' ? SalesController.getAll() : [];
            const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
            const dayTotals = { Sun:0, Mon:0, Tue:0, Wed:0, Thu:0, Fri:0, Sat:0 };

            salesList.forEach(s => {
                const dt = new Date(s.dateTime);
                if (!isNaN(dt.getTime())) {
                    const dayName = days[dt.getDay()];
                    dayTotals[dayName] = (dayTotals[dayName] || 0) + (parseFloat(s.total) || 0);
                }
            });

            const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
            const salesSeries = labels.map(d => dayTotals[d] || 0);

            const ctx = salesCtx.getContext('2d');
            const gradient = ctx.createLinearGradient(0, 0, 0, 300);
            gradient.addColorStop(0, 'rgba(37, 99, 235, 0.25)');
            gradient.addColorStop(1, 'rgba(37, 99, 235, 0.00)');

            salesChart = new Chart(salesCtx, {
                type: 'line',
                data: {
                    labels: labels,
                    datasets: [{
                        label: 'Sales Overview',
                        data: salesSeries,
                        borderColor: '#2563eb',
                        borderWidth: 3,
                        pointBackgroundColor: '#2563eb',
                        pointBorderColor: '#ffffff',
                        pointBorderWidth: 2,
                        pointRadius: 6,
                        pointHoverRadius: 8,
                        tension: 0.4,
                        fill: true,
                        backgroundColor: gradient
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            backgroundColor: '#0f172a',
                            titleFont: { family: 'Inter', size: 12, weight: 'bold' },
                            bodyFont: { family: 'Inter', size: 13 },
                            padding: 12,
                            cornerRadius: 8,
                            displayColors: false,
                            callbacks: {
                                label: function(context) {
                                    return ' ₱ ' + context.raw.toLocaleString('en-US', { minimumFractionDigits: 2 });
                                }
                            }
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            grid: { color: 'rgba(226, 232, 240, 0.6)' },
                            ticks: {
                                callback: function(value) {
                                    return '₱ ' + value.toLocaleString('en-US');
                                }
                            }
                        },
                        x: {
                            grid: { display: false }
                        }
                    }
                }
            });
        }

        if (donutCtx) {
            updateDonutChart();
        }
    }

    // ── Phase 4A: Network Connection Monitor & Auto-Sync Engine ──────────────
    function updateConnectionStatus() {
        const badge = document.getElementById('connection-status-badge');
        const textEl = document.getElementById('connection-status-text');
        const isOnline = navigator.onLine;

        if (badge && textEl) {
            if (isOnline) {
                badge.className = 'connection-status-badge status-online';
                textEl.textContent = 'Online';
            } else {
                badge.className = 'connection-status-badge status-offline';
                textEl.textContent = 'Offline (Queued)';
            }
        }
    }

    window.addEventListener('online', () => {
        updateConnectionStatus();
        if (typeof NotificationsModule !== 'undefined') {
            NotificationsModule.push('info', 'Connection restored! Reconnected to network.', 'wifi');
        }
        if (typeof AuditModule !== 'undefined') {
            AuditModule.logEvent('SYSTEM_CONNECTIVITY', 'Network connection restored (Online)');
        }
        if (typeof PosModule !== 'undefined' && PosModule.syncOfflineQueue) {
            PosModule.syncOfflineQueue();
        }
    });

    window.addEventListener('offline', () => {
        updateConnectionStatus();
        if (typeof NotificationsModule !== 'undefined') {
            NotificationsModule.push('warning', 'Network connection lost. POS running in Offline Mode.', 'wifi-off');
        }
        if (typeof AuditModule !== 'undefined') {
            AuditModule.logEvent('SYSTEM_CONNECTIVITY', 'Network connection lost (Offline mode activated)');
        }
    });

    // Offline Queue Badge Click Trigger
    const queueBtn = document.getElementById('offline-queue-badge');
    if (queueBtn) {
        queueBtn.addEventListener('click', () => {
            if (!navigator.onLine) {
                alert('Device is currently offline. Connect to network to synchronize pending sales.');
                return;
            }
            if (typeof PosModule !== 'undefined' && PosModule.syncOfflineQueue) {
                const count = PosModule.syncOfflineQueue();
                if (count > 0 && typeof showToast !== 'undefined') {
                    showToast(`Synchronized ${count} pending offline transaction(s)!`, 'success');
                }
            }
        });
    }

    // ── Live Account Profile Switcher Dropdown Binding ────────────────────────
    const profileTrigger = document.getElementById('user-profile-trigger');
    const accountDropdownMenu = document.getElementById('account-dropdown-menu');

    function renderAccountSwitchList() {
        const switchList = document.getElementById('account-switch-list');
        if (!switchList || typeof AccountsModule === 'undefined') return;

        const all = AccountsModule.accounts();
        const active = AccountsModule.activeAccount();

        switchList.innerHTML = all.map(acc => {
            const isActive = acc.id === active.id;
            return `
                <div class="account-switch-item ${isActive ? 'active' : ''}" data-acc-id="${acc.id}">
                    <div class="account-switch-avatar">
                        <img src="https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(acc.username)}" alt="${acc.name}">
                    </div>
                    <div class="account-switch-details">
                        <span class="acc-name">${acc.name}</span>
                        <span class="acc-role">${acc.role}</span>
                    </div>
                    ${isActive ? '<i data-lucide="check" class="acc-check-icon"></i>' : ''}
                </div>
            `;
        }).join('');

        if (window.lucide) lucide.createIcons();

        // Bind clicks on individual account items
        switchList.querySelectorAll('.account-switch-item').forEach(item => {
            item.addEventListener('click', () => {
                const id = item.getAttribute('data-acc-id');
                if (id) {
                    AccountsModule.setActiveAccount(id);
                    renderAccountSwitchList();
                    if (accountDropdownMenu) accountDropdownMenu.classList.remove('active');
                    if (typeof showToast !== 'undefined') {
                        const newActive = AccountsModule.activeAccount();
                        showToast(`Switched active profile to ${newActive.name} (${newActive.role})`, 'info');
                    }
                }
            });
        });
    }

    if (profileTrigger && accountDropdownMenu) {
        profileTrigger.addEventListener('click', (e) => {
            e.stopPropagation();
            accountDropdownMenu.classList.toggle('active');
            if (accountDropdownMenu.classList.contains('active')) {
                renderAccountSwitchList();
            }
        });

        document.addEventListener('click', (e) => {
            if (!e.target.closest('.user-profile-wrapper')) {
                accountDropdownMenu.classList.remove('active');
            }
        });
    }

    // Initialize connection status on boot
    updateConnectionStatus();
});
