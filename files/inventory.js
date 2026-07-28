/**
 * InventoryModule
 * Renders the stock levels table and handles stock adjustments.
 */
const InventoryModule = (() => {
    let initialized = false;

    function escapeHtml(str) {
        if (!str) return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function getStockStatus(stock) {
        const threshold = typeof SettingsModule !== 'undefined' ? SettingsModule.load().lowStockThreshold : 10;
        if (stock <= 0) return { label: 'Out of Stock', class: 'status-cancelled', raw: 'out' };
        if (stock <= threshold) return { label: 'Low Stock', class: 'status-pending', raw: 'low' };
        return { label: 'In Stock', class: 'status-completed', raw: 'in' };
    }

    function renderInventoryTable(products) {
        const tbody = document.getElementById('inventory-table-body');
        const emptyState = document.getElementById('inventory-empty-state');
        const tableEl = document.getElementById('inventory-table');
        if (!tbody || !tableEl) return;

        const tableWrap = tableEl.closest('.table-responsive');

        if (!products || products.length === 0) {
            tbody.innerHTML = '';
            if (emptyState) emptyState.hidden = false;
            if (tableWrap) tableWrap.style.display = 'none';
            return;
        }

        if (emptyState) emptyState.hidden = true;
        if (tableWrap) tableWrap.style.display = '';

        const canAdjust = typeof AccountsModule === 'undefined' || AccountsModule.can('inventory.adjust');
        tbody.innerHTML = products.map(p => {
            const status = getStockStatus(p.stock);
            return `
            <tr>
                <td class="invoice-cell">${escapeHtml(p.sku)}</td>
                <td>
                    <div class="product-text">
                        <span class="product-name">${escapeHtml(p.name)}</span>
                    </div>
                </td>
                <td>
                    <span class="stock-val large-stock">${p.stock}</span>
                </td>
                <td><span class="status-badge ${status.class}">${status.label}</span></td>
                <td class="text-right">
                    ${canAdjust ? `
                    <button class="btn btn-secondary adjust-btn" data-sku="${escapeHtml(p.sku)}" type="button">
                        <i data-lucide="package-plus"></i> Adjust
                    </button>` : '<span class="text-muted">View only</span>'}
                </td>
            </tr>
        `}).join('');

        if (window.lucide) lucide.createIcons();
    }

    function applyFilters() {
        const searchInput = document.getElementById('filter-inventory-search');
        const statusSelect = document.getElementById('filter-inventory-status');
        
        const q = (searchInput?.value || '').trim().toLowerCase();
        const statFilter = statusSelect?.value || '';

        const all = ProductController.getAll();
        const filtered = all.filter(p => {
            const matchQ = !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
            const status = getStockStatus(p.stock).raw;
            const matchStat = !statFilter || status === statFilter;
            return matchQ && matchStat;
        });

        renderInventoryTable(filtered);
    }

    // Modal Logic
    function openModal(sku) {
        if (typeof AccountsModule !== 'undefined' && !AccountsModule.can('inventory.adjust')) return;
        const modal = document.getElementById('adjust-modal');
        const product = ProductController.getBySku(sku);
        if (!product || !modal) return;
        
        document.getElementById('a-sku').value = product.sku;
        document.getElementById('a-name-display').textContent = product.name;
        document.getElementById('a-current-stock').textContent = product.stock;
        document.getElementById('a-qty').value = '';
        
        modal.classList.add('active');
        document.getElementById('a-qty').focus();
    }

    function closeModal() {
        document.getElementById('adjust-modal').classList.remove('active');
    }

    function handleFormSubmit(e) {
        e.preventDefault();
        if (typeof AccountsModule !== 'undefined' && !AccountsModule.can('inventory.adjust')) return;
        const sku = document.getElementById('a-sku').value;
        const type = document.getElementById('a-type').value;
        const qty = parseInt(document.getElementById('a-qty').value, 10) || 0;
        
        if (qty > 0) {
            const change = type === 'add' ? qty : -qty;
            const prod = ProductController.getBySku(sku);
            ProductController.adjustStock(sku, change);

            if (typeof AuditModule !== 'undefined') {
                AuditModule.logEvent(
                    AuditModule.ACTION_TYPES.INVENTORY_ADJUST,
                    `Adjusted stock for SKU ${sku} (${prod ? prod.name : 'Product'}): ${type === 'add' ? '+' : '-'}${qty} units`,
                    { sku, type, quantity: qty, change }
                );
            }
        }

        closeModal();
        applyFilters();
        if (typeof DashboardModule !== 'undefined') DashboardModule.refreshKPIs();
    }

    function bindEvents() {
        const searchInput = document.getElementById('filter-inventory-search');
        const statusSelect = document.getElementById('filter-inventory-status');
        const resetBtn = document.getElementById('filter-inventory-reset');
        const tbody = document.getElementById('inventory-table-body');
        const modalForm = document.getElementById('adjust-form');
        const modalClose = document.querySelectorAll('.close-adjust-modal');

        if (!searchInput) return;

        searchInput.addEventListener('input', applyFilters);
        statusSelect.addEventListener('change', applyFilters);
        resetBtn.addEventListener('click', () => {
            searchInput.value = '';
            statusSelect.value = '';
            applyFilters();
        });

        modalClose.forEach(btn => btn.addEventListener('click', closeModal));
        modalForm.addEventListener('submit', handleFormSubmit);

        tbody.addEventListener('click', (e) => {
            const btn = e.target.closest('.adjust-btn');
            if (btn) {
                openModal(btn.getAttribute('data-sku'));
            }
        });

        initialized = true;
    }

    function init() {
        if (!initialized) bindEvents();
        applyFilters();
    }

    return { init, refresh: applyFilters };
})();

window.InventoryModule = InventoryModule;

