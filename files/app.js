document.addEventListener('DOMContentLoaded', () => {
    // Initialize Lucide Icons
    lucide.createIcons();

    // Elements
    const sidebar = document.querySelector('.sidebar');
    const menuToggle = document.querySelector('.menu-toggle');
    const menuItems = document.querySelectorAll('.sidebar-menu .menu-item, .sidebar-footer .menu-item');
    const navTriggers = document.querySelectorAll('.nav-trigger');
    const pageTitle = document.getElementById('page-title');
    
    // View Views
    const viewDashboard = document.getElementById('view-dashboard');
    const viewPos = document.getElementById('view-pos');
    const viewSales = document.getElementById('view-sales');
    const viewProducts = document.getElementById('view-products');
    const viewInventory = document.getElementById('view-inventory');
    const viewSettings = document.getElementById('view-settings');
    const viewInsights = document.getElementById('view-insights');
    const viewFallback = document.getElementById('view-fallback');
    const restrictedModuleName = document.getElementById('restricted-module-name');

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
        // Remove active class from all menu items
        menuItems.forEach(item => {
            if (item.getAttribute('data-target') === targetId) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });

        // Close sidebar on mobile
        sidebar.classList.remove('sidebar-open');

        // Scroll content wrapper to top
        document.querySelector('.content-wrapper').scrollTop = 0;

        // View handling
        if (targetId === 'dashboard') {
            viewDashboard.classList.add('active-view');
            viewSales.classList.remove('active-view');
            viewProducts.classList.remove('active-view');
            viewInventory.classList.remove('active-view');
            viewSettings.classList.remove('active-view');
            viewInsights.classList.remove('active-view');
            viewFallback.classList.remove('active-view');
            pageTitle.textContent = 'Dashboard';
            // Trigger charts re-animation and live data update
            if (typeof DashboardModule !== 'undefined') DashboardModule.refreshKPIs();
            initCharts();
        } else if (targetId === 'pos') {
            viewDashboard.classList.remove('active-view');
            viewProducts.classList.remove('active-view');
            viewInventory.classList.remove('active-view');
            viewSales.classList.remove('active-view');
            viewSettings.classList.remove('active-view');
            viewInsights.classList.remove('active-view');
            viewFallback.classList.remove('active-view');
            viewPos.classList.add('active-view');
            pageTitle.textContent = 'Point of Sale';
            if (typeof PosModule !== 'undefined') {
                PosModule.init();
            }
        } else if (targetId === 'sales') {
            viewDashboard.classList.remove('active-view');
            viewPos.classList.remove('active-view');
            viewProducts.classList.remove('active-view');
            viewInventory.classList.remove('active-view');
            viewSettings.classList.remove('active-view');
            viewInsights.classList.remove('active-view');
            viewFallback.classList.remove('active-view');
            viewSales.classList.add('active-view');
            pageTitle.textContent = 'Sales';
            if (typeof SalesModule !== 'undefined') {
                SalesModule.init();
            }
        } else if (targetId === 'products') {
            viewDashboard.classList.remove('active-view');
            viewPos.classList.remove('active-view');
            viewSales.classList.remove('active-view');
            viewInventory.classList.remove('active-view');
            viewSettings.classList.remove('active-view');
            viewInsights.classList.remove('active-view');
            viewFallback.classList.remove('active-view');
            viewProducts.classList.add('active-view');
            pageTitle.textContent = 'Products';
            if (typeof ProductsModule !== 'undefined') {
                ProductsModule.init();
            }
        } else if (targetId === 'inventory') {
            viewDashboard.classList.remove('active-view');
            viewPos.classList.remove('active-view');
            viewSales.classList.remove('active-view');
            viewProducts.classList.remove('active-view');
            viewSettings.classList.remove('active-view');
            viewInsights.classList.remove('active-view');
            viewFallback.classList.remove('active-view');
            viewInventory.classList.add('active-view');
            pageTitle.textContent = 'Inventory';
            if (typeof InventoryModule !== 'undefined') {
                InventoryModule.init();
            }
        } else if (targetId === 'settings') {
            viewDashboard.classList.remove('active-view');
            viewPos.classList.remove('active-view');
            viewSales.classList.remove('active-view');
            viewProducts.classList.remove('active-view');
            viewInventory.classList.remove('active-view');
            viewFallback.classList.remove('active-view');
            viewInsights.classList.remove('active-view');
            viewSettings.classList.add('active-view');
            pageTitle.textContent = 'Settings';
            if (typeof SettingsModule !== 'undefined') {
                SettingsModule.init();
            }
        } else if (targetId === 'insights') {
            viewDashboard.classList.remove('active-view');
            viewPos.classList.remove('active-view');
            viewSales.classList.remove('active-view');
            viewProducts.classList.remove('active-view');
            viewInventory.classList.remove('active-view');
            viewSettings.classList.remove('active-view');
            viewFallback.classList.remove('active-view');
            viewInsights.classList.add('active-view');
            pageTitle.textContent = 'AI Insights';
            if (typeof InsightsModule !== 'undefined') {
                InsightsModule.init();
            }
        } else {
            viewDashboard.classList.remove('active-view');
            viewPos.classList.remove('active-view');
            viewSales.classList.remove('active-view');
            viewProducts.classList.remove('active-view');
            viewInventory.classList.remove('active-view');
            viewSettings.classList.remove('active-view');
            viewInsights.classList.remove('active-view');
            viewFallback.classList.add('active-view');
            
            // Format name nicely
            let formattedName = targetId.toUpperCase();
            if (targetId === 'insights') formattedName = 'AI Insights';
            else if (targetId === 'pos') formattedName = 'POS';
            else if (targetId === 'logout') formattedName = 'Logout';
            else {
                // Capitalize first letter
                formattedName = targetId.charAt(0).toUpperCase() + targetId.slice(1);
            }

            pageTitle.textContent = formattedName;
            restrictedModuleName.textContent = formattedName;
        }
    }

    // Bind sidebar clicks
    menuItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = item.getAttribute('data-target');
            if (targetId) {
                navigateToSection(targetId);
            }
        });
    });

    // Bind general nav triggers (like "View All" links)
    navTriggers.forEach(trigger => {
        trigger.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = trigger.getAttribute('data-target');
            if (targetId) {
                navigateToSection(targetId);
            }
        });
    });

    // Listen to hash changes for standard anchors
    window.addEventListener('hashchange', () => {
        const hash = window.location.hash.replace('#', '');
        if (hash) {
            // Find if there is a menu item or trigger matching this
            const matchingItem = Array.from(menuItems).find(item => item.getAttribute('data-target') === hash);
            if (matchingItem) {
                navigateToSection(hash);
            }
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

    // Chart.js Initializers
    function initCharts() {
        // Destroy existing chart instances to avoid hover overlaps or canvas memory leaks
        if (salesChart) salesChart.destroy();
        if (donutChart) donutChart.destroy();

        const salesCtx = document.getElementById('salesOverviewChart');
        const donutCtx = document.getElementById('inventoryStatusChart');

        if (salesCtx) {
            // Gradient creation for area fill
            const ctx = salesCtx.getContext('2d');
            const gradient = ctx.createLinearGradient(0, 0, 0, 300);
            gradient.addColorStop(0, 'rgba(37, 99, 235, 0.25)');
            gradient.addColorStop(1, 'rgba(37, 99, 235, 0.00)');

            salesChart = new Chart(salesCtx, {
                type: 'line',
                data: {
                    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                    datasets: [{
                        label: 'Sales Overview',
                        data: [3500, 5800, 8000, 5000, 7000, 9000, 5800],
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
                        legend: {
                            display: false
                        },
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
                            min: 0,
                            max: 10000,
                            ticks: {
                                stepSize: 2000,
                                callback: function(value) {
                                    if (value === 0) return '0';
                                    return value / 1000 + 'K';
                                },
                                font: { family: 'Inter', size: 11, weight: '500' },
                                color: '#94a3b8'
                            },
                            grid: {
                                color: '#f1f5f9',
                                drawBorder: false
                            }
                        },
                        x: {
                            ticks: {
                                font: { family: 'Inter', size: 11, weight: '500' },
                                color: '#94a3b8'
                            },
                            grid: {
                                display: false,
                                drawBorder: false
                            }
                        }
                    }
                }
            });
        }

        if (donutCtx) {
            // Function to update the chart data
            function updateDonutChart() {
                const stats = window.__inventoryStats || [110, 22, 20];
                if (donutChart) {
                    donutChart.data.datasets[0].data = stats;
                    donutChart.update();
                } else {
                    createDonutChart(stats);
                }
            }

            function createDonutChart(stats) {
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
                            legend: {
                                display: false
                            },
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
            
            updateDonutChart();
            
            // Listen for data updates
            document.addEventListener('inventoryStatsUpdated', updateDonutChart);
        }
    }
});
