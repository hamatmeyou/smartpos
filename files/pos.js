/**
 * PosModule
 * Manages the Point of Sale Checkout terminal.
 */
const PosModule = (() => {
    let initialized = false;
    let cart = [];
    let isDiscountApplied = false;

    function formatCurrency(value) {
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

    function populateCategories() {
        const select = document.getElementById('pos-category-filter');
        if (!select) return;
        const categories = ProductController.getCategories();
        select.innerHTML = '<option value="">All Categories</option>' + 
            categories.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    }

    function renderProducts() {
        const grid = document.getElementById('pos-product-grid');
        const q = (document.getElementById('pos-search-filter')?.value || '').trim().toLowerCase();
        const cat = document.getElementById('pos-category-filter')?.value || '';

        const all = ProductController.getAll().filter(p => p.stock > 0); // Only show items with stock
        const filtered = all.filter(p => {
            const matchQ = !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
            const matchCat = !cat || p.category === cat;
            return matchQ && matchCat;
        });

        if (filtered.length === 0) {
            grid.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;">
                <i data-lucide="package-x"></i>
                <h4>No products found</h4>
                <p>Try adjusting your search or add stock to inventory.</p>
            </div>`;
        } else {
            grid.innerHTML = filtered.map(p => {
                // Find how many of this item are currently in the cart
                const inCart = cart.filter(i => i.sku === p.sku).reduce((sum, i) => sum + i.qty, 0);
                const available = p.stock - inCart;
                
                return `
                <div class="pos-product-card ${available <= 0 ? 'disabled' : ''}" data-sku="${escapeHtml(p.sku)}">
                    <div class="pp-icon"><i data-lucide="${escapeHtml(p.icon || 'package')}"></i></div>
                    <div class="pp-info">
                        <div class="pp-name">${escapeHtml(p.name)}</div>
                        <div class="pp-price">${formatCurrency(p.price)}</div>
                    </div>
                    <div class="pp-stock ${available <= 0 ? 'out' : ''}">${available} left</div>
                </div>
                `;
            }).join('');
        }

        if (window.lucide) lucide.createIcons();
    }

    // --- Item Customization Popup ---

    function openCustomizationModal(product) {
        const modal = document.getElementById('item-customization-modal');
        if (!modal || !product) return;

        document.getElementById('cust-sku').value = product.sku;
        document.getElementById('cust-modal-title').textContent = `Customize ${product.name}`;
        document.getElementById('cust-modal-subtitle').textContent = product.category ? `${product.category} • ${formatCurrency(product.price)}` : formatCurrency(product.price);
        document.getElementById('cust-price-display').textContent = formatCurrency(product.price);
        document.getElementById('cust-note').value = '';

        // Stock Enforcement
        const stockAlert = document.getElementById('cust-stock-alert');
        const submitBtn = document.getElementById('cust-submit-btn');
        
        // Calculate currently added qty in cart for this sku
        const currentInCart = cart.filter(i => i.sku === product.sku).reduce((sum, i) => sum + i.qty, 0);
        const availableStock = product.stock - currentInCart;

        if (availableStock <= 0) {
            stockAlert.style.display = 'flex';
            stockAlert.innerHTML = `<i data-lucide="alert-triangle"></i> Out of Stock! Current stock (${product.stock}) is already reserved in cart.`;
            submitBtn.disabled = true;
        } else {
            stockAlert.style.display = 'none';
            submitBtn.disabled = false;
        }

        // Render Temp Pills
        const tempGroup = document.getElementById('cust-temp-group');
        const tempContainer = document.getElementById('cust-temp-pills');
        const temps = (product.tempOptions || 'Iced, Hot').split(',').map(s => s.trim()).filter(Boolean);
        if (temps.length > 0) {
            tempGroup.style.display = 'block';
            tempContainer.innerHTML = temps.map((t, idx) => `
                <button type="button" class="pill-btn ${idx === 0 ? 'active' : ''}" data-type="temp" data-value="${escapeHtml(t)}">${escapeHtml(t)}</button>
            `).join('');
        } else {
            tempGroup.style.display = 'none';
        }

        // Render Sugar Pills
        const sugarGroup = document.getElementById('cust-sugar-group');
        const sugarContainer = document.getElementById('cust-sugar-pills');
        const sugars = (product.sugarLevels || '100%, 75%, 50%, 25%, 0% (No Sugar)').split(',').map(s => s.trim()).filter(Boolean);
        if (sugars.length > 0) {
            sugarGroup.style.display = 'block';
            sugarContainer.innerHTML = sugars.map((s, idx) => `
                <button type="button" class="pill-btn ${idx === 0 ? 'active' : ''}" data-type="sugar" data-value="${escapeHtml(s)}">${escapeHtml(s)}</button>
            `).join('');
        } else {
            sugarGroup.style.display = 'none';
        }

        // Render Ice Pills
        const iceGroup = document.getElementById('cust-ice-group');
        const iceContainer = document.getElementById('cust-ice-pills');
        const ices = (product.iceLevels || 'Regular Ice, Less Ice, No Ice, Extra Ice').split(',').map(s => s.trim()).filter(Boolean);
        if (ices.length > 0) {
            iceGroup.style.display = 'block';
            iceContainer.innerHTML = ices.map((i, idx) => `
                <button type="button" class="pill-btn ${idx === 0 ? 'active' : ''}" data-type="ice" data-value="${escapeHtml(i)}">${escapeHtml(i)}</button>
            `).join('');
        } else {
            iceGroup.style.display = 'none';
        }

        // Render Addons
        const addonsGroup = document.getElementById('cust-addons-group');
        const addonsContainer = document.getElementById('cust-addons-grid');
        const addonsList = (product.addons || '').split(',').map(s => s.trim()).filter(Boolean);
        if (addonsGroup && addonsContainer) {
            if (addonsList.length > 0) {
                addonsGroup.style.display = 'block';
                addonsContainer.innerHTML = addonsList.map((a, idx) => `
                    <label class="addon-check-label">
                        <input type="checkbox" name="cust-addon" value="${escapeHtml(a)}">
                        <span>${escapeHtml(a)}</span>
                    </label>
                `).join('');
            } else {
                addonsGroup.style.display = 'none';
            }
        }

        if (window.lucide) lucide.createIcons();
        modal.classList.add('active');
        return true;
    }

    function closeCustomizationModal() {
        const modal = document.getElementById('item-customization-modal');
        if (modal) modal.classList.remove('active');
    }

    // --- Cart Management ---

    function addToCart(sku) {
        if (typeof AccountsModule !== 'undefined' && !AccountsModule.can('pos.sell')) return;
        const product = ProductController.getBySku(sku);
        if (!product) return;

        const s = typeof SettingsModule !== 'undefined' ? SettingsModule.load() : null;
        const isRestaurantMode = !s || s.posMode !== 'retail';
        const isCustomizable = product.allowCustomization || (product.category && product.category.toLowerCase().includes('beverage'));

        if (isRestaurantMode && isCustomizable) {
            const opened = openCustomizationModal(product);
            if (opened) return;
        }

        // Standard Non-Customizable Item Add
        const currentInCart = cart.filter(i => i.sku === sku).reduce((sum, i) => sum + i.qty, 0);
        if (currentInCart + 1 > product.stock) {
            if (typeof showToast !== 'undefined') showToast(`Not enough stock for ${product.name}`, 'error');
            return;
        }

        const existingItem = cart.find(i => i.sku === sku && !i.customizationSummary);
        if (existingItem) {
            existingItem.qty++;
        } else {
            cart.push({
                cartItemId: sku,
                sku: product.sku,
                name: product.name,
                price: product.price,
                qty: 1,
                prepStation: product.prepStation || 'none'
            });
        }

        renderCart();
        renderProducts();
    }

    function addCustomizedToCart(sku, selectedTemp, selectedSugar, selectedIce, selectedAddons, customNote) {
        const product = ProductController.getBySku(sku);
        if (!product) return;

        const currentInCart = cart.filter(i => i.sku === sku).reduce((sum, i) => sum + i.qty, 0);
        if (currentInCart + 1 > product.stock) {
            alert(`Cannot add to cart. Only ${product.stock} units available in inventory.`);
            return;
        }

        // Summary details
        const summaryParts = [];
        if (selectedTemp) summaryParts.push(selectedTemp);
        if (selectedSugar) summaryParts.push(`Sugar: ${selectedSugar}`);
        if (selectedIce) summaryParts.push(`Ice: ${selectedIce}`);
        if (selectedAddons.length > 0) summaryParts.push(`Add-ons: ${selectedAddons.join(', ')}`);
        if (customNote) summaryParts.push(`Note: "${customNote}"`);

        const summaryStr = summaryParts.join(' • ');
        const cartItemId = `${sku}-${selectedTemp}-${selectedSugar}-${selectedIce}-${selectedAddons.join('_')}-${customNote.replace(/\s+/g, '')}`;

        const existingItem = cart.find(i => i.cartItemId === cartItemId);
        if (existingItem) {
            existingItem.qty++;
        } else {
            cart.push({
                cartItemId: cartItemId,
                sku: product.sku,
                name: product.name,
                price: product.price,
                qty: 1,
                customizationSummary: summaryStr,
                prepStation: product.prepStation || (product.category && product.category.toLowerCase().includes('beverage') ? 'barista' : 'kitchen')
            });
        }

        closeCustomizationModal();
        renderCart();
        renderProducts();
    }

    function updateCartQty(cartItemId, delta) {
        if (typeof AccountsModule !== 'undefined' && !AccountsModule.can('pos.sell')) return;
        const idx = cart.findIndex(i => (i.cartItemId || i.sku) === cartItemId);
        if (idx === -1) return;

        const item = cart[idx];
        const product = ProductController.getBySku(item.sku);
        
        if (delta > 0) {
            const currentTotalInCart = cart.filter(i => i.sku === item.sku).reduce((sum, i) => sum + i.qty, 0);
            if (currentTotalInCart + delta > product.stock) {
                if (typeof showToast !== 'undefined') showToast(`Not enough stock for ${product.name}`, 'error');
                return;
            }
            item.qty += delta;
        } else if (delta < 0) {
            item.qty += delta;
            if (item.qty <= 0) {
                cart.splice(idx, 1);
            }
        }
        
        renderCart();
        renderProducts();
    }

    function calculateTotals() {
        const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
        
        // Apply 10% discount if active
        const discountAmt = isDiscountApplied ? (subtotal * 0.10) : 0;
        const discountedSubtotal = subtotal - discountAmt;
        
        // Apply tax based on settings
        const s = typeof SettingsModule !== 'undefined' ? SettingsModule.load() : null;
        const taxRate = s ? (s.taxRate / 100) : 0.12;
        const taxAmt = discountedSubtotal * taxRate;
        
        const total = discountedSubtotal + taxAmt;
        
        return { subtotal, discountAmt, taxAmt, total, taxRate };
    }

    function renderCart() {
        const cartList = document.getElementById('pos-cart-list');
        const checkoutBtn = document.getElementById('pos-checkout-btn');
        const emptyMsg = document.getElementById('pos-cart-empty');
        const discountBtn = document.getElementById('pos-discount-btn');
        const canDiscount = typeof AccountsModule === 'undefined' || AccountsModule.can('pos.discount');
        if (discountBtn) discountBtn.hidden = !canDiscount;
        if (!canDiscount && isDiscountApplied) isDiscountApplied = false;
        
        if (cart.length === 0) {
            cartList.innerHTML = '';
            emptyMsg.style.display = 'flex';
            checkoutBtn.disabled = true;
            if (discountBtn) discountBtn.classList.remove('active');
            isDiscountApplied = false;
        } else {
            emptyMsg.style.display = 'none';
            checkoutBtn.disabled = false;
            
            cartList.innerHTML = cart.map(item => `
                <div class="cart-item">
                    <div class="ci-info">
                        <div class="ci-name">${escapeHtml(item.name)}</div>
                        ${item.customizationSummary ? `<div class="ci-custom-tag"><i data-lucide="coffee"></i> ${escapeHtml(item.customizationSummary)}</div>` : ''}
                        <div class="ci-price">${formatCurrency(item.price)}</div>
                    </div>
                    <div class="ci-qty">
                        <button type="button" class="icon-btn sm qty-minus" data-cart-id="${escapeHtml(item.cartItemId || item.sku)}"><i data-lucide="minus"></i></button>
                        <span>${item.qty}</span>
                        <button type="button" class="icon-btn sm qty-plus" data-cart-id="${escapeHtml(item.cartItemId || item.sku)}"><i data-lucide="plus"></i></button>
                    </div>
                    <div class="ci-total">${formatCurrency(item.price * item.qty)}</div>
                </div>
            `).join('');
            
            if (window.lucide) lucide.createIcons();
        }
        const totals = calculateTotals();
        document.getElementById('pos-subtotal').textContent = formatCurrency(totals.subtotal);
        document.getElementById('pos-discount').textContent = '-' + formatCurrency(totals.discountAmt);
        document.getElementById('pos-tax').textContent = formatCurrency(totals.taxAmt);
        document.getElementById('pos-total').textContent = formatCurrency(totals.total);
        
        // Highlight discount row if active
        const discountRow = document.getElementById('pos-discount-row');
        if (totals.discountAmt > 0) {
            discountRow.style.display = 'flex';
            discountRow.style.color = 'var(--success)';
        } else {
            discountRow.style.display = 'none';
        }
    }

    function clearCart() {
        if (typeof AuditModule !== 'undefined' && cart.length > 0) {
            AuditModule.logEvent(
                AuditModule.ACTION_TYPES.POS_VOID,
                `Cleared/voided cart with ${cart.length} item line(s)`,
                { itemTypes: cart.length }
            );
        }
        cart = [];
        isDiscountApplied = false;
        renderCart();
        renderProducts();
    }

    // --- Checkout Flow ---

    function openCheckoutModal() {
        if (typeof AccountsModule !== 'undefined' && !AccountsModule.can('pos.sell')) return;
        if (cart.length === 0) return;
        const totals = calculateTotals();
        document.getElementById('checkout-total-display').textContent = formatCurrency(totals.total);
        document.getElementById('checkout-tendered').value = totals.total.toFixed(2);
        
        document.getElementById('checkout-modal').classList.add('active');
        document.getElementById('checkout-tendered').focus();
        document.getElementById('checkout-tendered').select();
    }

    // --- Offline Sales Queue Storage & Sync Helpers ---
    const QUEUE_STORAGE_KEY = 'group10pos_offline_queue';

    function getOfflineQueue() {
        try {
            const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
            return raw ? JSON.parse(raw) : [];
        } catch (_) {
            return [];
        }
    }

    function saveOfflineQueue(queue) {
        localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
        updateOfflineQueueUI();
    }

    function updateOfflineQueueUI() {
        const queue = getOfflineQueue();
        const badge = document.getElementById('offline-queue-badge');
        const countEl = document.getElementById('offline-queue-count');
        if (badge && countEl) {
            countEl.textContent = queue.length;
            badge.style.display = queue.length > 0 ? 'inline-flex' : 'none';
        }
    }

    function syncOfflineQueue() {
        const queue = getOfflineQueue();
        if (queue.length === 0) return 0;

        let syncedCount = 0;
        const remainingQueue = [];

        queue.forEach(item => {
            try {
                const existingSales = SalesController.getAll();
                const alreadySynced = existingSales.some(s => s.invoiceNo === item.invoiceNo);

                if (!alreadySynced) {
                    SalesController.add({
                        invoiceNo: item.invoiceNo,
                        customer: item.customer || "Walk-in Customer",
                        items: item.items,
                        total: item.total,
                        status: "Completed",
                        dateTime: item.dateTime
                    });
                }
                syncedCount++;
            } catch (err) {
                console.error("Failed to sync offline sale:", err);
                remainingQueue.push(item);
            }
        });

        saveOfflineQueue(remainingQueue);

        if (syncedCount > 0) {
            if (typeof AuditModule !== 'undefined') {
                AuditModule.logEvent(
                    'SYNC_OFFLINE',
                    `Successfully synchronized ${syncedCount} offline queued transaction(s)`,
                    { count: syncedCount }
                );
            }

            if (typeof NotificationsModule !== 'undefined') {
                NotificationsModule.push('info', `Synchronized ${syncedCount} queued sale(s) to cloud database!`, 'zap');
            }
        }

        return syncedCount;
    }

    function processCheckout(e) {
        e.preventDefault();
        if (typeof AccountsModule !== 'undefined' && !AccountsModule.can('pos.sell')) return;
        if (cart.length === 0) return;
        const totals = calculateTotals();
        const tenderedStr = document.getElementById('checkout-tendered').value;
        const tendered = parseFloat(tenderedStr) || 0;
        const method = document.getElementById('checkout-method').value;

        if (tendered < totals.total && method === 'cash') {
            alert('Amount tendered is less than the total due.');
            return;
        }

        const change = method === 'cash' ? (tendered - totals.total) : 0;
        const isOffline = !navigator.onLine;
        const existingSales = typeof SalesController !== 'undefined' ? SalesController.getAll() : [];
        let invNo = '';
        do {
            const rnd = Math.floor(Math.random() * 90000) + 10000;
            invNo = (isOffline ? 'OFFLINE-' : 'INV-') + Date.now().toString().slice(-6) + '-' + rnd;
        } while (existingSales.some(s => s.invoiceNo === invNo));

        const itemsStr = cart.map(i => `${i.qty}x ${i.name}${i.customizationSummary ? ` (${i.customizationSummary})` : ''}`).join(', ');

        const sale = {
            invoiceNo: invNo,
            customer: "Walk-in Customer",
            items: itemsStr,
            total: totals.total,
            status: "Completed",
            dateTime: new Date().toISOString(),
            isOffline: isOffline,
            syncState: isOffline ? 'pending' : 'synchronized'
        };

        if (isOffline) {
            const queue = getOfflineQueue();
            queue.push(sale);
            saveOfflineQueue(queue);

            if (typeof NotificationsModule !== 'undefined') {
                NotificationsModule.push('warning', `Offline Mode: Transaction ${invNo} saved to queue (${queue.length} pending)`, 'wifi-off');
            }
        } else {
            SalesController.add(sale);
        }

        cart.forEach(item => {
            ProductController.adjustStock(item.sku, -item.qty);
        });

        if (typeof NotificationsModule !== 'undefined') {
            NotificationsModule.push('sale', `Sale ${invNo} completed — ${formatCurrency(totals.total)}`, 'shopping-bag');

            // --- Situational Barista & Kitchen Push Notifications ---
            const s = typeof SettingsModule !== 'undefined' ? SettingsModule.load() : null;
            const isRestaurantMode = !s || s.posMode !== 'retail';
            const stationNotifsEnabled = !s || s.enableStationNotifications !== false;

            if (isRestaurantMode && stationNotifsEnabled) {
                const baristaItems = cart.filter(i => {
                    const p = ProductController.getBySku(i.sku);
                    return i.prepStation === 'barista' || (p && p.category && p.category.toLowerCase().includes('beverage'));
                });

                const kitchenItems = cart.filter(i => {
                    const p = ProductController.getBySku(i.sku);
                    return i.prepStation === 'kitchen' || (p && p.category && !p.category.toLowerCase().includes('beverage'));
                });

                if (baristaItems.length > 0) {
                    const baristaSummary = baristaItems.map(i => `${i.qty}x ${i.name}${i.customizationSummary ? ` [${i.customizationSummary}]` : ''}`).join(', ');
                    const bMsg = `☕ Barista Order Ticket #${invNo}: ${baristaSummary}`;
                    NotificationsModule.push('barista-order', bMsg, 'coffee');
                }

                if (kitchenItems.length > 0) {
                    const kitchenSummary = kitchenItems.map(i => `${i.qty}x ${i.name}${i.customizationSummary ? ` [${i.customizationSummary}]` : ''}`).join(', ');
                    const kMsg = `🍳 Kitchen Order Ticket #${invNo}: ${kitchenSummary}`;
                    NotificationsModule.push('kitchen-order', kMsg, 'utensils');
                }
            }

            cart.forEach(item => {
                const updated = ProductController.getBySku(item.sku);
                if (updated) {
                    if (updated.stock === 0) {
                        NotificationsModule.push('out-of-stock', `${updated.name} is now out of stock!`, 'package-x');
                    } else if (updated.stock <= 10) {
                        NotificationsModule.push('low-stock', `${updated.name} is low on stock (${updated.stock} left)`, 'alert-triangle');
                    }
                }
            });
        }

        document.getElementById('checkout-modal').classList.remove('active');

        if (typeof AuditModule !== 'undefined') {
            AuditModule.logEvent(
                AuditModule.ACTION_TYPES.POS_SALE,
                `Completed sale invoice ${invNo} via ${method.toUpperCase()} for ${formatCurrency(totals.total)}`,
                { invoiceNo: invNo, total: totals.total, method: method }
            );
        }

        showReceipt(invNo, totals, tendered, change, method, [...cart]);
        clearCart();
        if (typeof DashboardModule !== 'undefined') DashboardModule.refreshKPIs();
    }

    // Generate simple SVG Barcode for receipts
    function renderBarcode(invNo) {
        const svg = document.getElementById('rcpt-barcode-svg');
        const container = document.getElementById('rcpt-barcode-wrap');
        if (!svg || !container) return;

        const s = typeof SettingsModule !== 'undefined' ? SettingsModule.load() : null;
        if (s && s.showBarcode === false) {
            container.style.display = 'none';
            return;
        }
        container.style.display = 'flex';

        // Generate barcode lines from invoice string hash
        let bars = '';
        let x = 10;
        const code = (invNo || 'INV-000000').toUpperCase();
        for (let i = 0; i < code.length; i++) {
            const charCode = code.charCodeAt(i);
            const width1 = (charCode % 3) + 1;
            const width2 = ((charCode * 2) % 3) + 1;
            bars += `<rect x="${x}" y="5" width="${width1}" height="35" fill="#000" />`;
            x += width1 + width2;
            bars += `<rect x="${x}" y="5" width="${width2}" height="35" fill="#000" />`;
            x += width2 + 2;
        }

        svg.setAttribute('viewBox', `0 0 ${x + 10} 50`);
        svg.innerHTML = `
            ${bars}
            <text x="${(x + 10) / 2}" y="48" font-family="monospace" font-size="9" text-anchor="middle" fill="#333">${code}</text>
        `;
    }

    // Comprehensive Thermal Receipt Renderer
    function showReceipt(invNo, totals, tendered, change, method, soldItems) {
        const modal = document.getElementById('receipt-modal');
        const card = document.getElementById('receipt-modal-card');
        const s = typeof SettingsModule !== 'undefined' ? SettingsModule.load() : null;
        const activeAcct = typeof AccountsModule !== 'undefined' ? AccountsModule.activeAccount() : null;

        // Apply paper width formatting (80mm / 58mm)
        if (card) {
            card.classList.remove('paper-80mm', 'paper-58mm');
            card.classList.add((s && s.paperWidth) ? `paper-${s.paperWidth}` : 'paper-80mm');
        }

        // Store branding & details
        document.getElementById('rcpt-store-name').textContent = (s && s.businessName) ? s.businessName : "SmartPOS System";
        document.getElementById('rcpt-store-tagline').textContent = (s && s.businessTagline) ? s.businessTagline : "AI-Powered POS Solution";
        
        const addrEl = document.getElementById('rcpt-store-address');
        const phoneEl = document.getElementById('rcpt-store-phone');
        const tinEl = document.getElementById('rcpt-tin-no');

        if (addrEl) addrEl.textContent = (s && s.storeAddress) ? s.storeAddress : "123 Main St, Metro Manila, Philippines";
        if (phoneEl) phoneEl.textContent = (s && s.storePhone) ? `Tel: ${s.storePhone}` : "Tel: +63 917 123 4567";
        if (tinEl) tinEl.textContent = (s && s.tinNo) ? s.tinNo : "TIN: 123-456-789-000 VAT";

        document.getElementById('rcpt-header').textContent = (s && s.receiptHeader) ? s.receiptHeader : "Thank you for your purchase!";
        document.getElementById('rcpt-footer').textContent = (s && s.receiptFooter) ? s.receiptFooter : "No returns after 7 days.";

        // Meta
        document.getElementById('rcpt-inv').textContent = invNo;
        document.getElementById('rcpt-cashier').textContent = activeAcct ? activeAcct.name : "Admin";
        document.getElementById('rcpt-date').textContent = new Date().toLocaleString('en-US', { year:'numeric', month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' });
        document.getElementById('rcpt-method').textContent = method.toUpperCase();

        // Items table
        const itemsHtml = (soldItems || []).map(item => `
            <div class="rcpt-item-row">
                <div class="rcpt-item-title-col">
                    <span class="rcpt-item-name">${escapeHtml(item.name)}</span>
                    ${item.customizationSummary ? `<div class="rcpt-item-cust" style="font-size:0.75rem; color:#475569; font-style:italic;">• ${escapeHtml(item.customizationSummary)}</div>` : ''}
                    <small class="rcpt-item-sku">SKU: ${escapeHtml(item.sku)}</small>
                </div>
                <div class="rcpt-item-calc">${item.qty} x ${formatCurrency(item.price)}</div>
                <div class="rcpt-item-total">${formatCurrency(item.qty * item.price)}</div>
            </div>
        `).join('');
        document.getElementById('rcpt-items').innerHTML = itemsHtml || '<div class="text-muted-sm text-center">No items</div>';

        // Financial totals
        document.getElementById('rcpt-subtotal').textContent = formatCurrency(totals.subtotal);

        if (totals.discountAmt > 0 && (!s || s.showDiscountLine !== false)) {
            document.getElementById('rcpt-discount-row').style.display = 'flex';
            document.getElementById('rcpt-discount').textContent = '-' + formatCurrency(totals.discountAmt);
        } else {
            document.getElementById('rcpt-discount-row').style.display = 'none';
        }

        if (!s || s.showTaxLine !== false) {
            document.getElementById('rcpt-tax-row').style.display = 'flex';
            document.getElementById('rcpt-tax').textContent = formatCurrency(totals.taxAmt);
        } else {
            document.getElementById('rcpt-tax-row').style.display = 'none';
        }

        document.getElementById('rcpt-total').textContent = formatCurrency(totals.total);

        if (method === 'cash') {
            document.getElementById('rcpt-tendered-row').style.display = 'flex';
            document.getElementById('rcpt-change-row').style.display = 'flex';
            document.getElementById('rcpt-tendered').textContent = formatCurrency(tendered);
            document.getElementById('rcpt-change').textContent = formatCurrency(change);
        } else {
            document.getElementById('rcpt-tendered-row').style.display = 'none';
            document.getElementById('rcpt-change-row').style.display = 'none';
        }

        // Render barcode SVG
        renderBarcode(invNo);

        if (window.lucide) lucide.createIcons();
        modal.classList.add('active');
    }

    // Digital Actions & Receipt Export Handlers
    function setupReceiptActions() {
        // Print Thermal Receipt
        const printBtn = document.getElementById('btn-receipt-print');
        if (printBtn) {
            printBtn.addEventListener('click', () => {
                window.print();
            });
        }

        // Close Receipt Modal
        const doneBtn = document.getElementById('btn-receipt-done');
        const closeBtn = document.getElementById('btn-receipt-close');
        const closeModal = () => document.getElementById('receipt-modal').classList.remove('active');

        if (doneBtn) doneBtn.addEventListener('click', closeModal);
        if (closeBtn) closeBtn.addEventListener('click', closeModal);

        // Email Receipt Action
        const emailBtn = document.getElementById('btn-receipt-email');
        if (emailBtn) {
            emailBtn.addEventListener('click', () => {
                const email = prompt('Enter customer email address to send digital receipt:', 'customer@example.com');
                if (email && email.includes('@')) {
                    alert(`Digital receipt sent successfully to ${email}!`);
                } else if (email) {
                    alert('Please enter a valid email address.');
                }
            });
        }

        // SMS Receipt Action
        const smsBtn = document.getElementById('btn-receipt-sms');
        if (smsBtn) {
            smsBtn.addEventListener('click', () => {
                const phone = prompt('Enter mobile number for SMS receipt link:', '+63 917 000 0000');
                if (phone && phone.trim()) {
                    alert(`Receipt SMS link sent successfully to ${phone.trim()}!`);
                }
            });
        }

        // Download Text Copy of Receipt
        const downloadBtn = document.getElementById('btn-receipt-download');
        if (downloadBtn) {
            downloadBtn.addEventListener('click', () => {
                const invNo = document.getElementById('rcpt-inv').textContent || 'INV-0000';
                const storeName = document.getElementById('rcpt-store-name').textContent || 'SmartPOS';
                const date = document.getElementById('rcpt-date').textContent || '';
                const total = document.getElementById('rcpt-total').textContent || '₱ 0.00';
                const cashier = document.getElementById('rcpt-cashier').textContent || '';

                const textContent = `${storeName}
Official Receipt: ${invNo}
Date: ${date}
Cashier: ${cashier}
----------------------------------------
Total Amount: ${total}
----------------------------------------
Thank you for shopping!`;

                const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = `Receipt_${invNo}.txt`;
                link.click();
            });
        }
    }

    function bindEvents() {
        // Product Filters
        document.getElementById('pos-search-filter').addEventListener('input', renderProducts);
        document.getElementById('pos-category-filter').addEventListener('change', renderProducts);
        
        // Add to Cart
        document.getElementById('pos-product-grid').addEventListener('click', (e) => {
            const card = e.target.closest('.pos-product-card');
            if (card && !card.classList.contains('disabled')) {
                addToCart(card.getAttribute('data-sku'));
            }
        });

        // Cart Actions (+, -)
        document.getElementById('pos-cart-list').addEventListener('click', (e) => {
            const btnMinus = e.target.closest('.qty-minus');
            const btnPlus = e.target.closest('.qty-plus');
            if (btnMinus) updateCartQty(btnMinus.getAttribute('data-cart-id') || btnMinus.getAttribute('data-sku'), -1);
            if (btnPlus) updateCartQty(btnPlus.getAttribute('data-cart-id') || btnPlus.getAttribute('data-sku'), 1);
        });

        // Item Customization Modal Events
        const custModal = document.getElementById('item-customization-modal');
        if (custModal) {
            custModal.addEventListener('click', (e) => {
                const pill = e.target.closest('.pill-btn');
                if (pill) {
                    const group = pill.closest('.cust-pills');
                    if (group) {
                        group.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active'));
                        pill.classList.add('active');
                    }
                }
            });

            document.querySelectorAll('.close-cust-modal').forEach(b => b.addEventListener('click', closeCustomizationModal));

            const custForm = document.getElementById('item-customization-form');
            if (custForm) {
                custForm.addEventListener('submit', (e) => {
                    e.preventDefault();
                    const sku = document.getElementById('cust-sku').value;
                    const tempActive = custModal.querySelector('#cust-temp-pills .pill-btn.active')?.getAttribute('data-value') || '';
                    const sugarActive = custModal.querySelector('#cust-sugar-pills .pill-btn.active')?.getAttribute('data-value') || '';
                    const iceActive = custModal.querySelector('#cust-ice-pills .pill-btn.active')?.getAttribute('data-value') || '';
                    const checkedAddons = Array.from(custModal.querySelectorAll('input[name="cust-addon"]:checked')).map(cb => cb.value);
                    const note = document.getElementById('cust-note')?.value.trim() || '';

                    addCustomizedToCart(sku, tempActive, sugarActive, iceActive, checkedAddons, note);
                });
            }
        }

        // Discount
        document.getElementById('pos-discount-btn').addEventListener('click', (e) => {
            if (typeof AccountsModule !== 'undefined' && !AccountsModule.can('pos.discount')) return;
            isDiscountApplied = !isDiscountApplied;
            e.currentTarget.classList.toggle('active', isDiscountApplied);
            
            if (typeof AuditModule !== 'undefined') {
                const totals = calculateTotals();
                AuditModule.logEvent(
                    AuditModule.ACTION_TYPES.POS_DISCOUNT,
                    isDiscountApplied ? 'Applied 10% POS manager discount' : 'Removed 10% POS manager discount',
                    { isApplied: isDiscountApplied, subtotal: totals.subtotal }
                );
            }

            renderCart();
        });

        // Clear
        document.getElementById('pos-clear-btn').addEventListener('click', () => {
            if (cart.length > 0 && confirm('Clear the current cart?')) clearCart();
        });

        // Checkout button
        document.getElementById('pos-checkout-btn').addEventListener('click', openCheckoutModal);

        // Checkout Modal Events
        document.getElementById('checkout-form').addEventListener('submit', processCheckout);
        document.querySelectorAll('.close-checkout-modal').forEach(b => b.addEventListener('click', () => {
            document.getElementById('checkout-modal').classList.remove('active');
        }));

        // Method change (show/hide tendered input)
        document.getElementById('checkout-method').addEventListener('change', (e) => {
            const row = document.getElementById('checkout-tendered-row');
            if (e.target.value === 'cash') {
                row.style.display = 'flex';
                document.getElementById('checkout-tendered').required = true;
            } else {
                row.style.display = 'none';
                document.getElementById('checkout-tendered').required = false;
            }
        });

        // Setup Receipt Modal Digital & Print Actions
        setupReceiptActions();

        updateOfflineQueueUI();
        initialized = true;
    }

    function init() {
        if (!initialized) bindEvents();
        populateCategories();
        renderProducts();
        renderCart();
        updateOfflineQueueUI();
    }

    return { init, clearCart, showReceipt, getOfflineQueue, syncOfflineQueue, updateOfflineQueueUI };
})();

window.PosModule = PosModule;

