/**
 * InsightsModule
 * Comprehensive AI Insights with 7 advanced charts and tabbed navigation.
 */
const InsightsModule = (() => {
    let initialized = false;
    const charts = {}; // Store chart instances

    function getMockDates(days) {
        const dates = [];
        const today = new Date();
        for (let i = days - 1; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            dates.push(d.toLocaleDateString('default', { month: 'short', day: 'numeric' }));
        }
        return dates;
    }

    function initTabs() {
        const tabBtns = document.querySelectorAll('.insight-tab-btn');
        tabBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                // Remove active from all buttons and contents
                document.querySelectorAll('.insight-tab-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.insight-tab-content').forEach(c => c.classList.remove('active'));
                
                // Add active to clicked button and its target content
                const targetTab = e.currentTarget.getAttribute('data-tab');
                e.currentTarget.classList.add('active');
                document.getElementById(targetTab).classList.add('active');
                
                // Re-render charts for the active tab to ensure proper sizing
                renderChartsForTab(targetTab);
            });
        });
    }

    function renderChartsForTab(tabId) {
        if (typeof Chart === 'undefined') return;

        if (tabId === 'tab-sales-trends') {
            renderLineChart();
            renderAreaChart();
            renderWaterfallChart();
        } else if (tabId === 'tab-products') {
            renderColumnChart();
            renderStackedBarChart();
        } else if (tabId === 'tab-inventory') {
            renderComboChart();
            renderBulletChart();
        }
    }

    function renderLineChart() {
        const ctx = document.getElementById('insightLineChart');
        if (!ctx) return;
        if (charts.line) charts.line.destroy();

        charts.line = new Chart(ctx, {
            type: 'line',
            data: {
                labels: getMockDates(7),
                datasets: [{
                    label: 'Daily Revenue (₱)',
                    data: [1200, 1900, 1500, 2200, 1800, 2900, 2400],
                    borderColor: '#8b5cf6',
                    backgroundColor: 'rgba(139, 92, 246, 0.1)',
                    borderWidth: 2,
                    tension: 0.3,
                    pointBackgroundColor: '#8b5cf6'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } }
            }
        });
    }

    function renderAreaChart() {
        const ctx = document.getElementById('insightAreaChart');
        if (!ctx) return;
        if (charts.area) charts.area.destroy();

        charts.area = new Chart(ctx, {
            type: 'line',
            data: {
                labels: getMockDates(7),
                datasets: [{
                    label: 'Cumulative Sales (₱)',
                    data: [1200, 3100, 4600, 6800, 8600, 11500, 13900],
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.2)', // Area fill
                    borderWidth: 2,
                    fill: true, // This makes it an Area chart
                    tension: 0.3,
                    pointRadius: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } }
            }
        });
    }

    function renderWaterfallChart() {
        const ctx = document.getElementById('insightWaterfallChart');
        if (!ctx) return;
        if (charts.waterfall) charts.waterfall.destroy();

        // Waterfall simulated using floating bar charts
        // Format for floating bars: [startValue, endValue]
        charts.waterfall = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Gross Sales', 'Returns', 'Discounts', 'Operating Costs', 'Net Profit'],
                datasets: [{
                    label: 'Financial Breakdown',
                    data: [
                        [0, 15000],          // Gross Sales (0 to 15k)
                        [14200, 15000],      // Returns (15k down to 14.2k)
                        [13200, 14200],      // Discounts (14.2k down to 13.2k)
                        [8000, 13200],       // Costs (13.2k down to 8k)
                        [0, 8000]            // Net profit (0 to 8k)
                    ],
                    backgroundColor: [
                        '#8b5cf6', // Gross (Primary)
                        '#ef4444', // Returns (Negative)
                        '#f59e0b', // Discounts (Warning)
                        '#64748b', // Costs (Gray)
                        '#10b981'  // Net (Success)
                    ],
                    borderRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                const v = context.raw;
                                return '₱ ' + (v[1] - v[0]).toLocaleString();
                            }
                        }
                    }
                },
                scales: {
                    y: { beginAtZero: true, title: { display: true, text: 'Amount (₱)' } }
                }
            }
        });
    }

    function renderColumnChart() {
        const ctx = document.getElementById('insightColumnChart');
        if (!ctx) return;
        if (charts.column) charts.column.destroy();

        charts.column = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Product A', 'Product B', 'Product C', 'Product D', 'Product E'],
                datasets: [{
                    label: 'Units Sold',
                    data: [120, 95, 40, 15, 8],
                    backgroundColor: [
                        '#10b981', '#10b981', // Top performers (Green)
                        '#94a3b8',           // Average (Gray)
                        '#ef4444', '#ef4444' // Low performers (Red)
                    ],
                    borderRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } }
            }
        });
    }

    function renderStackedBarChart() {
        const ctx = document.getElementById('insightStackedBarChart');
        if (!ctx) return;
        if (charts.stacked) charts.stacked.destroy();

        charts.stacked = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May'],
                datasets: [
                    { label: 'Beverages', data: [300, 400, 350, 500, 600], backgroundColor: '#3b82f6' },
                    { label: 'Snacks', data: [200, 250, 220, 300, 350], backgroundColor: '#f59e0b' },
                    { label: 'Essentials', data: [150, 150, 180, 200, 250], backgroundColor: '#8b5cf6' }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { stacked: true },
                    y: { stacked: true }
                }
            }
        });
    }

    function renderComboChart() {
        const ctx = document.getElementById('insightComboChart');
        if (!ctx) return;
        if (charts.combo) charts.combo.destroy();

        charts.combo = new Chart(ctx, {
            type: 'bar', // Base type
            data: {
                labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
                datasets: [
                    {
                        type: 'line',
                        label: 'Inventory Level',
                        data: [500, 420, 250, 180],
                        borderColor: '#ef4444',
                        backgroundColor: '#ef4444',
                        borderWidth: 2,
                        yAxisID: 'y1'
                    },
                    {
                        type: 'bar',
                        label: 'Sales Volume',
                        data: [80, 170, 70, 90],
                        backgroundColor: '#8b5cf6',
                        borderRadius: 4,
                        yAxisID: 'y'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { type: 'linear', display: true, position: 'left', title: { display: true, text: 'Sales Vol' } },
                    y1: { type: 'linear', display: true, position: 'right', grid: { drawOnChartArea: false }, title: { display: true, text: 'Stock Level' } }
                }
            }
        });
    }

    function renderBulletChart() {
        const ctx = document.getElementById('insightBulletChart');
        if (!ctx) return;
        if (charts.bullet) charts.bullet.destroy();

        // Simulate Bullet Chart using horizontal bar with stacked background zones and a target line plugin
        charts.bullet = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Beverages', 'Snacks', 'Essentials'],
                datasets: [
                    {
                        label: 'Actual Turnover (%)',
                        data: [85, 60, 45],
                        backgroundColor: '#10b981',
                        barThickness: 20
                    }
                ]
            },
            options: {
                indexAxis: 'y', // horizontal bar
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { max: 100, title: { display: true, text: 'Turnover Rate % (Target: 75%)' } }
                },
                plugins: {
                    legend: { display: false },
                    annotation: {
                        // Assuming chartjs-plugin-annotation is not loaded, we can just draw targets in a simple way or skip annotations.
                        // We will just let the axis title indicate the target to keep it dependency-free.
                    }
                }
            }
        });
    }

    function init() {
        if (!initialized) {
            initTabs();
            initialized = true;
        }
        // Force render the currently active tab
        const activeTab = document.querySelector('.insight-tab-btn.active');
        if (activeTab) {
            renderChartsForTab(activeTab.getAttribute('data-tab'));
        }
    }

    return { init };
})();

window.InsightsModule = InsightsModule;

