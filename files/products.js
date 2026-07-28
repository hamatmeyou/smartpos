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

        const canManage = typeof AccountsModule === 'undefined' || AccountsModule.can('product.manage');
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
                <td class="text-right" ${canManage ? '' : 'aria-label="Read-only product access"'}>
                    ${canManage ? `
                    <button class="action-btn edit-btn" data-sku="${escapeHtml(p.sku)}" title="Edit Product" type="button">
                        <i data-lucide="edit-2"></i>
                    </button>
                    <button class="action-btn delete-btn" data-sku="${escapeHtml(p.sku)}" title="Delete Product" type="button">
                        <i data-lucide="trash-2"></i>
                    </button>` : '<span class="text-muted">View only</span>'}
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
        if (typeof AccountsModule !== 'undefined' && !AccountsModule.can('product.manage')) return;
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
        const allowCustEl = document.getElementById('p-allow-customization');
        const custOptionsWrap = document.getElementById('customization-options-container');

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

                if (allowCustEl) {
                    const isCust = product.allowCustomization || (product.category && product.category.toLowerCase().includes('beverage'));
                    allowCustEl.checked = !!isCust;
                    if (custOptionsWrap) custOptionsWrap.style.display = isCust ? 'block' : 'none';
                }
                if (document.getElementById('p-prep-station')) {
                    document.getElementById('p-prep-station').value = product.prepStation || (product.category && product.category.toLowerCase().includes('beverage') ? 'barista' : 'none');
                }
                if (document.getElementById('p-sugar-levels')) {
                    document.getElementById('p-sugar-levels').value = product.sugarLevels || '100%, 75%, 50%, 25%, 0% (No Sugar)';
                }
                if (document.getElementById('p-ice-levels')) {
                    document.getElementById('p-ice-levels').value = product.iceLevels || 'Regular Ice, Less Ice, No Ice, Extra Ice';
                }
                if (document.getElementById('p-temp-options')) {
                    document.getElementById('p-temp-options').value = product.tempOptions || 'Iced, Hot';
                }
                if (document.getElementById('p-addons')) {
                    document.getElementById('p-addons').value = product.addons || '';
                }
            }
        } else {
            title.textContent = 'Add New Product';
            if (allowCustEl) allowCustEl.checked = false;
            if (custOptionsWrap) custOptionsWrap.style.display = 'none';
        }

        modal.classList.add('active');
        if (window.lucide) lucide.createIcons();
    }

    function closeModal() {
        document.getElementById('product-modal').classList.remove('active');
    }

    function handleFormSubmit(e) {
        e.preventDefault();
        if (typeof AccountsModule !== 'undefined' && !AccountsModule.can('product.manage')) return;
        const sku = document.getElementById('p-sku').value;
        const barcode = document.getElementById('p-barcode').value.trim();
        const allowCust = document.getElementById('p-allow-customization')?.checked || false;
        const categoryVal = document.getElementById('p-category').value.trim();

        const rawCost = document.getElementById('p-cost').value.trim();
        const rawPrice = document.getElementById('p-price').value.trim();
        const rawStock = document.getElementById('p-stock').value.trim();

        const cost = parseFloat(rawCost);
        const price = parseFloat(rawPrice);
        const stock = parseInt(rawStock, 10);

        if (isNaN(cost) || isNaN(price) || isNaN(stock) || cost < 0 || price < 0 || stock < 0) {
            alert('Cost, Price, and Stock quantity must be valid non-negative numbers.');
            return;
        }

        // Barcode Uniqueness Validation
        if (barcode) {
            const allProducts = ProductController.getAll();
            const existingBarcode = allProducts.find(item => item.barcode === barcode && item.sku !== sku);
            if (existingBarcode) {
                alert(`Barcode '${barcode}' is already assigned to product '${existingBarcode.name}' (${existingBarcode.sku}). Barcodes must be unique.`);
                return;
            }
        }

        const p = {
            name: document.getElementById('p-name').value.trim(),
            category: categoryVal,
            brand: document.getElementById('p-brand').value.trim(),
            description: document.getElementById('p-description').value.trim(),
            cost: cost,
            price: price,
            stock: stock,
            unit: document.getElementById('p-unit').value,
            icon: document.getElementById('p-icon').value.trim() || (categoryVal.toLowerCase().includes('beverage') ? 'coffee' : 'package'),
            barcode: barcode,
            allowCustomization: allowCust,
            prepStation: document.getElementById('p-prep-station')?.value || (categoryVal.toLowerCase().includes('beverage') ? 'barista' : 'none'),
            sugarLevels: document.getElementById('p-sugar-levels')?.value.trim() || '100%, 75%, 50%, 25%, 0% (No Sugar)',
            iceLevels: document.getElementById('p-ice-levels')?.value.trim() || 'Regular Ice, Less Ice, No Ice, Extra Ice',
            tempOptions: document.getElementById('p-temp-options')?.value.trim() || 'Iced, Hot',
            addons: document.getElementById('p-addons')?.value.trim() || ''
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

        // Customization auto-detect category & toggle listeners
        const categoryInput = document.getElementById('p-category');
        const allowCustCheck = document.getElementById('p-allow-customization');
        const custWrap = document.getElementById('customization-options-container');

        if (categoryInput && allowCustCheck) {
            categoryInput.addEventListener('input', () => {
                const val = categoryInput.value.trim().toLowerCase();
                if (val.includes('beverage') || val.includes('drink') || val.includes('coffee') || val.includes('tea')) {
                    allowCustCheck.checked = true;
                    if (custWrap) custWrap.style.display = 'block';
                }
            });
        }

        if (allowCustCheck && custWrap) {
            allowCustCheck.addEventListener('change', () => {
                custWrap.style.display = allowCustCheck.checked ? 'block' : 'none';
            });
        }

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
        const addBtn = document.getElementById('btn-add-product');
        if (addBtn) addBtn.hidden = typeof AccountsModule !== 'undefined' && !AccountsModule.can('product.manage');
        populateCategoryFilter();
        applyFilters();
    }

    return { init, refresh: applyFilters };
})();

window.ProductsModule = ProductsModule;
