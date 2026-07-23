/**
 * DashboardModule
 * Binds real data from SalesController and ProductController to the Dashboard view.
 */
const DashboardModule = (() => {

    function formatCurrency(value) {
        const s = typeof SettingsModule !== 'undefined' ? SettingsModule.load() : null;
        const sym = s ? s.currencySymbol : '₱';
        return sym + ' ' + Number(value).toLocaleString('en-US', { minimumFractionDigits: 2 });
    }

    function refreshKPIs() {
        const sales = typeof SalesController !== 'undefined' ? SalesController.getAll() : [];
        const products = typeof ProductController !== 'undefined' ? ProductController.getAll() : [];
        
        // 1. Total Sales Today & Transactions
        const todayStr = new Date().toISOString().split('T')[0];
        let todaySales = 0;
        let todayTxCount = 0;
        
        sales.forEach(sale => {
            if (sale.dateTime.startsWith(todayStr)) {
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

        // 4. Update Inventory Chart Data if donutChart exists in app.js (we might need to redraw or trigger an event)
        // Since donutChart is local to app.js, we can dispatch an event for app.js to catch, or expose a global update fn.
        // For now, we will update the static text in the middle of the chart
        const elDonutTotal = document.querySelector('.donut-val');
        if (elDonutTotal) elDonutTotal.innerHTML = products.length;

        // We also update the legend numbers manually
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
        
        // Expose counts for Chart.js update in app.js
        window.__inventoryStats = [inStock, lowStock, outOfStock];
        document.dispatchEvent(new CustomEvent('inventoryStatsUpdated'));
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
                <td><a href="#sales" class="invoice-link nav-trigger" data-target="sales" onclick="setTimeout(()=>document.getElementById('filter-invoice').value='${sale.invoiceNo}'; if(typeof SalesModule !== 'undefined') SalesModule.refresh();, 100)">${sale.invoiceNo}</a></td>
                <td>${sale.customer}</td>
                <td class="amount-val">${formatCurrency(sale.total)}</td>
                <td>${timePart}</td>
            </tr>
            `;
        }).join('');
    }

    function init() {
        refreshKPIs();
        refreshRecentTransactions();
    }

    return { init, refreshKPIs };
})();
