/**
 * ProductsModule
 * Renders and manages the Products catalog (prices, names, categories).
 */
const ProductsModule = (() => {
    let initialized = false;

    function formatCurrency(value) {
        // Read currency symbol from settings if available, else fallback to ₱
        const s = typeof SettingsModule !== 'undefined' ? SettingsModule.load() : null;
        const sym = s ? s.currencySymbol : '₱';
        return sym + ' ' + Number(value).toLocaleString('en-US', { minimumFractionDigits: 2 });
    }

    function escapeHtml(str) {
        if (!str) return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function getStockStatus(stock) {
        const threshold = typeof SettingsModule !== 'undefined' ? SettingsModule.load().lowStockThreshold : 10;
        if (stock <= 0) return { label: 'Out of Stock', class: 'status-cancelled' };
        if (stock <= threshold) return { label: 'Low Stock', class: 'status-pending' };
        return { label: 'In Stock', class: 'status-completed' };
    }

    function renderProductsTable(products) {
        const tbody = document.getElementById('products-table-body');
        const emptyState = document.getElementById('products-empty-state');
        const tableEl = document.getElementById('products-table');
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

        tbody.innerHTML = products.map(p => {
            const status = getStockStatus(p.stock);
            return `
            <tr>
                <td class="product-info-cell">
                    <div class="product-thumb-small">
                        <i data-lucide="${escapeHtml(p.icon || 'package')}"></i>
                    </div>
                    <div class="product-text">
                        <span class="product-name">${escapeHtml(p.name)}</span>
                        <span class="product-sku">${escapeHtml(p.sku)}</span>
                    </div>
                </td>
                <td><span class="category-badge">${escapeHtml(p.category || 'Uncategorized')}</span></td>
                <td class="amount-cell">${formatCurrency(p.price)}</td>
                <td>
                    <div class="stock-cell">
                        <span class="stock-val">${p.stock}</span>
                        <span class="status-badge ${status.class} small-badge">${status.label}</span>
                    </div>
                </td>
                <td class="text-right">
                    <button class="action-btn edit-btn" data-sku="${escapeHtml(p.sku)}" title="Edit Product" type="button">
                        <i data-lucide="edit-2"></i>
                    </button>
                    <button class="action-btn delete-btn" data-sku="${escapeHtml(p.sku)}" title="Delete Product" type="button">
                        <i data-lucide="trash-2"></i>
                    </button>
                </td>
            </tr>
        `}).join('');

        if (window.lucide) lucide.createIcons();
    }

    function populateCategoryFilter() {
        const select = document.getElementById('filter-category');
        if (!select) return;
        
        const currentVal = select.value;
        const categories = ProductController.getCategories();
        
        select.innerHTML = '<option value="">All Categories</option>' + 
            categories.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
            
        select.value = currentVal; // preserve selection if still exists
    }

    function applyFilters() {
        const searchInput = document.getElementById('filter-product-search');
        const catSelect = document.getElementById('filter-category');
        
        const q = (searchInput?.value || '').trim().toLowerCase();
        const cat = catSelect?.value || '';

        const all = ProductController.getAll();
        const filtered = all.filter(p => {
            const matchQ = !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
            const matchCat = !cat || p.category === cat;
            return matchQ && matchCat;
        });

        renderProductsTable(filtered);
    }

    // Modal Logic
    function openModal(sku = null) {
        const modal = document.getElementById('product-modal');
        const form = document.getElementById('product-form');
        const title = document.getElementById('product-modal-title');
        
        // Reset form
        form.reset();
        document.getElementById('p-sku').value = '';

        // Datalist for categories
        const datalist = document.getElementById('category-list');
        if (datalist) {
            datalist.innerHTML = ProductController.getCategories()
                .map(c => `<option value="${escapeHtml(c)}">`).join('');
        }

        if (sku) {
            title.textContent = 'Edit Product';
            const product = ProductController.getBySku(sku);
            if (product) {
                document.getElementById('p-sku').value = product.sku;
                document.getElementById('p-name').value = product.name;
                document.getElementById('p-category').value = product.category;
                document.getElementById('p-brand').value = product.brand || '';
                document.getElementById('p-description').value = product.description || '';
                document.getElementById('p-cost').value = product.cost || '';
                document.getElementById('p-price').value = product.price;
                document.getElementById('p-stock').value = product.stock;
                document.getElementById('p-unit').value = product.unit || 'pcs';
                document.getElementById('p-icon').value = product.icon || 'package';
                document.getElementById('p-barcode').value = product.barcode || '';
            }
        } else {
            title.textContent = 'Add New Product';
        }

        modal.classList.add('active');
        if (window.lucide) lucide.createIcons();
    }

    function closeModal() {
        document.getElementById('product-modal').classList.remove('active');
    }

    function handleFormSubmit(e) {
        e.preventDefault();
        const sku = document.getElementById('p-sku').value;
        const barcode = document.getElementById('p-barcode').value.trim();
        const p = {
            name: document.getElementById('p-name').value.trim(),
            category: document.getElementById('p-category').value.trim(),
            brand: document.getElementById('p-brand').value.trim(),
            description: document.getElementById('p-description').value.trim(),
            cost: parseFloat(document.getElementById('p-cost').value) || 0,
            price: parseFloat(document.getElementById('p-price').value) || 0,
            stock: parseInt(document.getElementById('p-stock').value, 10) || 0,
            unit: document.getElementById('p-unit').value,
            icon: document.getElementById('p-icon').value.trim() || 'package',
            barcode: barcode
        };

        if (sku) {
            ProductController.update(sku, p);
        } else {
            ProductController.add(p);
            if (typeof NotificationsModule !== 'undefined') {
                NotificationsModule.push('new-product', `New product added: ${p.name}`, 'package-plus');
            }
        }

        closeModal();
        populateCategoryFilter();
        applyFilters();
        
        if (typeof DashboardModule !== 'undefined') DashboardModule.refreshKPIs();
    }

    function bindEvents() {
        const searchInput = document.getElementById('filter-product-search');
        const catSelect = document.getElementById('filter-category');
        const resetBtn = document.getElementById('filter-product-reset');
        const addBtn = document.getElementById('btn-add-product');
        const tbody = document.getElementById('products-table-body');
        const modalForm = document.getElementById('product-form');
        const modalClose = document.querySelectorAll('.close-modal');

        if (!searchInput) return;

        searchInput.addEventListener('input', applyFilters);
        catSelect.addEventListener('change', applyFilters);
        resetBtn.addEventListener('click', () => {
            searchInput.value = '';
            catSelect.value = '';
            applyFilters();
        });

        addBtn.addEventListener('click', () => openModal(null));

        modalClose.forEach(btn => btn.addEventListener('click', closeModal));
        modalForm.addEventListener('submit', handleFormSubmit);

        tbody.addEventListener('click', (e) => {
            const editBtn = e.target.closest('.edit-btn');
            const delBtn = e.target.closest('.delete-btn');

            if (editBtn) {
                openModal(editBtn.getAttribute('data-sku'));
            } else if (delBtn) {
                const sku = delBtn.getAttribute('data-sku');
                const product = ProductController.getBySku(sku);
                const productName = product ? product.name : sku;
                if (confirm('Are you sure you want to delete this product?')) {
                    ProductController.delete(sku);
                    populateCategoryFilter();
                    applyFilters();
                    if (typeof DashboardModule !== 'undefined') DashboardModule.refreshKPIs();
                    if (typeof NotificationsModule !== 'undefined') {
                        NotificationsModule.push('delete-product', `Product removed: ${productName}`, 'trash-2');
                    }
                }
            }
        });

        initialized = true;
    }

    function init() {
        if (!initialized) bindEvents();
        populateCategoryFilter();
        applyFilters();
    }

    return { init, refresh: applyFilters };
})();
