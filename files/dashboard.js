/**
 * DashboardModule
 * Binds real data from SalesController, ProductController, and AccountsModule to the Admin Dashboard view.
 */
const DashboardModule = (() => {

    function formatCurrency(value) {
        const s = typeof SettingsModule !== 'undefined' ? SettingsModule.load() : null;
        const sym = s ? s.currencySymbol : '₱';
        return sym + ' ' + Number(value).toLocaleString('en-US', { minimumFractionDigits: 2 });
    }

    function refreshOwnerHeader() {
        if (typeof AccountsModule === 'undefined') return;
        const active = AccountsModule.activeAccount();
        if (!active) return;

        const nameEl = document.getElementById('dash-owner-name');
        const roleEl = document.getElementById('dash-owner-role');
        const stationEl = document.getElementById('dash-owner-station');
        const badgeEl = document.getElementById('dash-store-mode-badge');

        if (nameEl) nameEl.textContent = active.name;
        if (roleEl) roleEl.textContent = `${active.role} (${active.username})`;
        if (stationEl) stationEl.textContent = active.assignedStation ? `${active.assignedStation.toUpperCase()} Station` : 'All Stations (Storewide)';

        if (badgeEl) {
            const tmpl = AccountsModule.BUSINESS_TEMPLATES[active.businessType] || {};
            badgeEl.textContent = tmpl.label || 'Standard Operational Mode';
        }

        const btnAcc = document.getElementById('dash-btn-accounts');
        if (btnAcc) {
            btnAcc.onclick = () => {
                if (typeof navigateToSection === 'function') {
                    navigateToSection('accounts');
                } else {
                    window.location.hash = 'accounts';
                }
            };
        }
    }

    function refreshKPIs() {
        refreshOwnerHeader();

        const sales = typeof SalesController !== 'undefined' ? SalesController.getAll() : [];
        const products = typeof ProductController !== 'undefined' ? ProductController.getAll() : [];
        
        // 1. Total Sales Today & Transactions
        const todayStr = new Date().toISOString().split('T')[0];
        let todaySales = 0;
        let todayTxCount = 0;
        
        sales.forEach(sale => {
            if (sale.dateTime && sale.dateTime.startsWith(todayStr)) {
                if (sale.status.toLowerCase() === 'completed') {
                    todaySales += sale.total;
                }
                todayTxCount++;
            }
        });
        
        const elSales = document.querySelector('.sales-kpi .kpi-value');
        if (elSales) elSales.innerHTML = formatCurrency(todaySales);
        
        const elTx = document.querySelector('.transactions-kpi .kpi-value');
        if (elTx) elTx.innerHTML = todayTxCount;
        
        // 2. Total Products
        const elProd = document.querySelector('.products-kpi .kpi-value');
        if (elProd) elProd.innerHTML = products.length;
        
        // 3. Low Stock Items
        const threshold = typeof SettingsModule !== 'undefined' ? SettingsModule.load().lowStockThreshold : 10;
        const lowStockCount = products.filter(p => p.stock <= threshold).length;
        const elStock = document.querySelector('.stock-kpi .kpi-value');
        if (elStock) elStock.innerHTML = lowStockCount;

        // 4. Update Inventory Donut Chart Data
        const elDonutTotal = document.querySelector('.donut-val');
        if (elDonutTotal) elDonutTotal.innerHTML = products.length;

        const inStock = products.filter(p => p.stock > threshold).length;
        const lowStock = products.filter(p => p.stock > 0 && p.stock <= threshold).length;
        const outOfStock = products.filter(p => p.stock <= 0).length;

        const updateLegend = (selector, val) => {
            const el = document.querySelector(selector);
            if (el) {
                const perc = products.length ? ((val / products.length) * 100).toFixed(1) : 0;
                el.innerHTML = `${val} (${perc}%)`;
            }
        };

        updateLegend('.legend-item:nth-child(1) .legend-qty', inStock);
        updateLegend('.legend-item:nth-child(2) .legend-qty', lowStock);
        updateLegend('.legend-item:nth-child(3) .legend-qty', outOfStock);
        
        window.__inventoryStats = [inStock, lowStock, outOfStock];
        document.dispatchEvent(new CustomEvent('inventoryStatsUpdated'));
    }

    function escapeHtml(str) {
        if (!str) return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function refreshRecentTransactions() {
        const sales = typeof SalesController !== 'undefined' ? SalesController.getAll() : [];
        const recent = sales.slice(0, 5); // top 5
        
        const tbody = document.querySelector('.transactions-card tbody');
        if (!tbody) return;
        
        if (recent.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding: 20px;">No recent transactions</td></tr>';
            return;
        }

        tbody.innerHTML = recent.map(sale => {
            const d = new Date(sale.dateTime);
            const timePart = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
            return `
            <tr>
                <td><a href="#sales" class="invoice-link nav-trigger" data-target="sales" data-invoice="${escapeHtml(sale.invoiceNo)}">${escapeHtml(sale.invoiceNo)}</a></td>
                <td>${escapeHtml(sale.customer)}</td>
                <td class="amount-val">${formatCurrency(sale.total)}</td>
                <td>${escapeHtml(timePart)}</td>
            </tr>
            `;
        }).join('');
    }

    function refreshTopSellingProducts() {
        const listEl = document.querySelector('.top-selling-list');
        if (!listEl) return;

        const sales = typeof SalesController !== 'undefined' ? SalesController.getAll() : [];
        const itemMap = {};

        sales.forEach(s => {
            if (!s.items) return;
            const parts = s.items.split(',');
            parts.forEach(part => {
                const match = part.trim().match(/^(\d+)x\s+(.+)$/);
                if (match) {
                    const qty = parseInt(match[1], 10) || 1;
                    const rawName = match[2].split('(')[0].trim();
                    itemMap[rawName] = (itemMap[rawName] || 0) + qty;
                }
            });
        });

        const sorted = Object.keys(itemMap).map(name => ({
            name: name,
            qty: itemMap[name]
        })).sort((a, b) => b.qty - a.qty).slice(0, 4);

        if (sorted.length === 0) {
            listEl.innerHTML = '<li class="text-muted text-center" style="padding:20px;">No sales recorded yet</li>';
            return;
        }

        const maxQty = sorted[0].qty || 1;
        const iconClasses = ['blue-thumb', 'red-thumb', 'dark-thumb', 'orange-thumb'];
        const iconNames = ['coffee', 'droplet', 'package', 'shopping-bag'];

        listEl.innerHTML = sorted.map((item, idx) => {
            const perc = Math.min(100, Math.max(15, ((item.qty / maxQty) * 100).toFixed(1)));
            const thumbClass = iconClasses[idx % iconClasses.length];
            const iconName = iconNames[idx % iconNames.length];
            return `
                <li class="top-selling-item">
                    <div class="product-thumb">
                        <div class="thumb-wrapper ${thumbClass}">
                            <i data-lucide="${iconName}"></i>
                        </div>
                    </div>
                    <div class="product-info-col">
                        <div class="product-header-row">
                            <span class="product-name">${escapeHtml(item.name)}</span>
                            <span class="product-sales">${item.qty} <small>pcs</small></span>
                        </div>
                        <div class="progress-bar-container">
                            <div class="progress-bar" style="width: ${perc}%;"></div>
                        </div>
                    </div>
                </li>
            `;
        }).join('');

        if (window.lucide) lucide.createIcons();
    }

    function init() {
        refreshKPIs();
        refreshRecentTransactions();
        refreshTopSellingProducts();
    }

    return { init, refreshKPIs, refreshRecentTransactions, refreshTopSellingProducts };
})();

window.DashboardModule = DashboardModule;

