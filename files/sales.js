/**
 * SalesModule
 * Renders and filters the Sales transaction table.
 * Depends on: MOCK_SALES_DATA, SalesController (mock-sales-data.js), Lucide icons.
 */
const SalesModule = (() => {
    let currentData = [];
    let initialized = false;
    let userSalesChartInstance = null;

    function renderUserSalesChart(salesData) {
        const canvas = document.getElementById('userSalesChart');
        if (!canvas) return;

        const monthlySales = {};
        salesData.forEach(sale => {
            if (sale.status.toLowerCase() !== 'cancelled' && sale.status.toLowerCase() !== 'refunded') {
                const date = new Date(sale.dateTime);
                const monthYear = date.toLocaleString('default', { month: 'short', year: 'numeric' });
                const sortKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
                
                if (!monthlySales[sortKey]) {
                    monthlySales[sortKey] = { label: monthYear, value: 0 };
                }
                monthlySales[sortKey].value += sale.total;
            }
        });

        const sorted = Object.keys(monthlySales)
            .sort() // chronological sort
            .map(key => monthlySales[key]);

        const sortedLabels = sorted.map(item => item.label);
        const sortedData = sorted.map(item => item.value);

        if (userSalesChartInstance) {
            userSalesChartInstance.destroy();
        }

        if (typeof Chart === 'undefined') return;

        userSalesChartInstance = new Chart(canvas, {
            type: 'bar',
            data: {
                labels: sortedLabels,
                datasets: [{
                    label: 'Total Sales (₱)',
                    data: sortedData,
                    backgroundColor: '#8b5cf6',
                    borderRadius: 4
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
                        callbacks: {
                            label: function (context) {
                                return ' ₱ ' + context.raw.toLocaleString('en-US', { minimumFractionDigits: 2 });
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            font: { family: 'Inter', size: 11, weight: '500' },
                            color: '#94a3b8'
                        },
                        grid: { color: '#f1f5f9', drawBorder: false }
                    },
                    x: {
                        ticks: {
                            font: { family: 'Inter', size: 11, weight: '500' },
                            color: '#94a3b8'
                        },
                        grid: { display: false, drawBorder: false }
                    }
                }
            }
        });
    }

    function formatCurrency(value) {
        return '₱ ' + Number(value).toLocaleString('en-US', { minimumFractionDigits: 2 });
    }

    function formatDateTime(isoString) {
        const d = new Date(isoString);
        const datePart = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        const timePart = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
        return `${datePart}<span class="customer-sub">${timePart}</span>`;
    }

    function statusBadgeClass(status) {
        switch ((status || '').toLowerCase()) {
            case 'completed': return 'status-completed';
            case 'pending': return 'status-pending';
            case 'refunded': return 'status-refunded';
            case 'cancelled': return 'status-cancelled';
            default: return 'status-pending';
        }
    }

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function renderSalesTable(salesData) {
        const tbody = document.getElementById('sales-table-body');
        const emptyState = document.getElementById('sales-empty-state');
        const tableEl = document.getElementById('sales-table');
        if (!tbody || !tableEl) return;

        const tableWrap = tableEl.closest('.table-responsive');

        if (!salesData || salesData.length === 0) {
            tbody.innerHTML = '';
            if (emptyState) emptyState.hidden = false;
            if (tableWrap) tableWrap.style.display = 'none';
            return;
        }

        if (emptyState) emptyState.hidden = true;
        if (tableWrap) tableWrap.style.display = '';

        tbody.innerHTML = salesData.map(sale => `
            <tr data-invoice="${escapeHtml(sale.invoiceNo)}">
                <td class="invoice-cell">${escapeHtml(sale.invoiceNo)}</td>
                <td>${formatDateTime(sale.dateTime)}</td>
                <td>
                    <div class="customer-cell">
                        <span class="customer-name">${escapeHtml(sale.customer)}</span>
                        ${sale.customerNote ? `<span class="customer-sub">${escapeHtml(sale.customerNote)}</span>` : ''}
                    </div>
                </td>
                <td class="amount-cell">${formatCurrency(sale.total)}</td>
                <td>${escapeHtml(sale.paymentMethod)}</td>
                <td><span class="status-badge ${statusBadgeClass(sale.status)}">${escapeHtml(sale.status)}</span></td>
                <td class="text-right">
                    <button class="action-btn" data-action="view" data-invoice="${escapeHtml(sale.invoiceNo)}" title="View Receipt" type="button">
                        <i data-lucide="eye"></i>
                    </button>
                </td>
            </tr>
        `).join('');

        if (window.lucide) lucide.createIcons();
        renderUserSalesChart(salesData);
    }

    function applyFilters() {
        const invoiceInput = document.getElementById('filter-invoice');
        const paymentSelect = document.getElementById('filter-payment');
        const startDateInput = document.getElementById('filter-date-start');
        const endDateInput = document.getElementById('filter-date-end');

        const invoiceQuery = (invoiceInput?.value || '').trim().toLowerCase();
        const paymentFilter = paymentSelect?.value || '';
        const startDate = startDateInput?.value || '';
        const endDate = endDateInput?.value || '';

        const filtered = currentData.filter(sale => {
            const matchesInvoice = !invoiceQuery || sale.invoiceNo.toLowerCase().includes(invoiceQuery);
            const matchesPayment = !paymentFilter || sale.paymentMethod === paymentFilter;

            const saleDate = sale.dateTime.split('T')[0];
            const matchesStart = !startDate || saleDate >= startDate;
            const matchesEnd = !endDate || saleDate <= endDate;

            return matchesInvoice && matchesPayment && matchesStart && matchesEnd;
        });

        renderSalesTable(filtered);
    }

    function bindEvents() {
        const invoiceInput = document.getElementById('filter-invoice');
        const paymentSelect = document.getElementById('filter-payment');
        const startDateInput = document.getElementById('filter-date-start');
        const endDateInput = document.getElementById('filter-date-end');
        const resetBtn = document.getElementById('filter-reset');
        const tbody = document.getElementById('sales-table-body');

        if (!invoiceInput) return; // Sales view not in DOM

        invoiceInput.addEventListener('input', applyFilters);
        paymentSelect.addEventListener('change', applyFilters);
        startDateInput.addEventListener('change', applyFilters);
        endDateInput.addEventListener('change', applyFilters);

        resetBtn.addEventListener('click', () => {
            invoiceInput.value = '';
            paymentSelect.value = '';
            startDateInput.value = '';
            endDateInput.value = '';
            applyFilters();
        });

        tbody.addEventListener('click', (e) => {
            const btn = e.target.closest('.action-btn');
            if (!btn) return;
            const invoiceNo = btn.getAttribute('data-invoice');
            const sale = currentData.find(s => s.invoiceNo === invoiceNo);
            if (sale && typeof SalesController !== 'undefined' && SalesController.viewReceipt) {
                SalesController.viewReceipt(sale);
            }
        });

        initialized = true;
    }

    function init() {
        currentData = (typeof SalesController !== 'undefined' && SalesController.getAll)
            ? SalesController.getAll()
            : (typeof MOCK_SALES_DATA !== 'undefined' ? MOCK_SALES_DATA : []);

        if (!initialized) bindEvents();
        renderSalesTable(currentData);
    }

    return { init, renderSalesTable, refresh: applyFilters };
})();

window.SalesModule = SalesModule;

