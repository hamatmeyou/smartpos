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

    // --- Product Browser ---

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
                const inCart = cart.find(i => i.sku === p.sku)?.qty || 0;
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

    // --- Cart Management ---

    function addToCart(sku) {
        const product = ProductController.getBySku(sku);
        if (!product) return;

        const existingItem = cart.find(i => i.sku === sku);
        const currentQty = existingItem ? existingItem.qty : 0;
        
        // Strict inventory enforcement: do not allow negative stock
        if (currentQty + 1 > product.stock) {
            // Cannot add more than stock
            if (typeof showToast !== 'undefined') showToast(`Not enough stock for ${product.name}`, 'error');
            return;
        }

        if (existingItem) {
            existingItem.qty++;
        } else {
            cart.push({
                sku: product.sku,
                name: product.name,
                price: product.price,
                qty: 1
            });
        }
        
        renderCart();
        renderProducts(); // Re-render to update "left in stock" counts
    }

    function updateCartQty(sku, delta) {
        const idx = cart.findIndex(i => i.sku === sku);
        if (idx === -1) return;

        const item = cart[idx];
        const product = ProductController.getBySku(sku);
        
        if (delta > 0) {
            if (item.qty + delta > product.stock) {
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
                        <div class="ci-price">${formatCurrency(item.price)}</div>
                    </div>
                    <div class="ci-qty">
                        <button type="button" class="icon-btn sm qty-minus" data-sku="${item.sku}"><i data-lucide="minus"></i></button>
                        <span>${item.qty}</span>
                        <button type="button" class="icon-btn sm qty-plus" data-sku="${item.sku}"><i data-lucide="plus"></i></button>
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
        cart = [];
        isDiscountApplied = false;
        renderCart();
        renderProducts();
    }

    // --- Checkout Flow ---

    function openCheckoutModal() {
        if (cart.length === 0) return;
        const totals = calculateTotals();
        document.getElementById('checkout-total-display').textContent = formatCurrency(totals.total);
        document.getElementById('checkout-tendered').value = totals.total.toFixed(2);
        
        document.getElementById('checkout-modal').classList.add('active');
        document.getElementById('checkout-tendered').focus();
        document.getElementById('checkout-tendered').select();
    }

    function processCheckout(e) {
        e.preventDefault();
        const totals = calculateTotals();
        const tenderedStr = document.getElementById('checkout-tendered').value;
        const tendered = parseFloat(tenderedStr) || 0;
        const method = document.getElementById('checkout-method').value;

        if (tendered < totals.total && method === 'cash') {
            alert('Amount tendered is less than the total due.');
            return;
        }

        const change = method === 'cash' ? (tendered - totals.total) : 0;
        
        // 1. Generate Invoice No
        const invNo = 'INV-' + Date.now().toString().slice(-6);

        // 2. Prepare items string (for simple Sales module compatibility)
        const itemsStr = cart.map(i => `${i.qty}x ${i.name}`).join(', ');

        // 3. Record Sale
        const sale = {
            invoiceNo: invNo,
            customer: "Walk-in Customer",
            items: itemsStr,
            total: totals.total,
            status: "Completed",
            dateTime: new Date().toISOString()
        };
        SalesController.add(sale);

        // 4. Deduct Inventory & push notifications
        cart.forEach(item => {
            ProductController.adjustStock(item.sku, -item.qty);
        });

        // 5. Push notifications
        if (typeof NotificationsModule !== 'undefined') {
            NotificationsModule.push('sale', `Sale ${invNo} completed — ${formatCurrency(totals.total)}`, 'shopping-bag');
            
            // Check for low-stock / out-of-stock after deductions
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
        
        // 6. Show Receipt
        showReceipt(invNo, totals, tendered, change, method);
        
        // 7. Clear state
        clearCart();
        if (typeof DashboardModule !== 'undefined') DashboardModule.refreshKPIs();
    }

    function showReceipt(invNo, totals, tendered, change, method) {
        const modal = document.getElementById('receipt-modal');
        const s = typeof SettingsModule !== 'undefined' ? SettingsModule.load() : null;
        
        document.getElementById('rcpt-store-name').textContent = (s && s.businessName) ? s.businessName : "SmartPOS System";
        document.getElementById('rcpt-store-tagline').textContent = (s && s.tagline) ? s.tagline : "Thank you for shopping!";
        document.getElementById('rcpt-header').textContent = (s && s.receiptHeader) ? s.receiptHeader : "Receipt";
        document.getElementById('rcpt-footer').textContent = (s && s.receiptFooter) ? s.receiptFooter : "Please come again.";
        
        document.getElementById('rcpt-inv').textContent = invNo;
        document.getElementById('rcpt-date').textContent = new Date().toLocaleString();
        
        // Format cart items
        // Wait, the cart has been cleared already in processCheckout!
        // We need to pass the cloned cart or render it before clearing.
        // Let's rely on a global cloned cart or pass it to showReceipt.
        // Actually, we called showReceipt *before* clearCart in the function, but wait, we passed totals.
        // Let's pass the cart explicitly.
    }

    // Refactored to pass the exact cart state
    const originalShowReceipt = showReceipt;
    showReceipt = function(invNo, totals, tendered, change, method, soldItems) {
        const modal = document.getElementById('receipt-modal');
        const s = typeof SettingsModule !== 'undefined' ? SettingsModule.load() : null;
        
        document.getElementById('rcpt-store-name').textContent = (s && s.businessName) ? s.businessName : "SmartPOS System";
        document.getElementById('rcpt-store-tagline').textContent = (s && s.tagline) ? s.tagline : "";
        document.getElementById('rcpt-header').textContent = (s && s.receiptHeader) ? s.receiptHeader : "";
        document.getElementById('rcpt-footer').textContent = (s && s.receiptFooter) ? s.receiptFooter : "Thank you!";
        
        document.getElementById('rcpt-inv').textContent = invNo;
        document.getElementById('rcpt-date').textContent = new Date().toLocaleString('en-US', { year:'numeric', month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' });
        
        const itemsHtml = soldItems.map(item => `
            <div class="rcpt-item-row">
                <div class="rcpt-item-name">${escapeHtml(item.name)}</div>
                <div class="rcpt-item-calc">${item.qty} x ${formatCurrency(item.price)}</div>
                <div class="rcpt-item-total">${formatCurrency(item.qty * item.price)}</div>
            </div>
        `).join('');
        document.getElementById('rcpt-items').innerHTML = itemsHtml;
        
        document.getElementById('rcpt-subtotal').textContent = formatCurrency(totals.subtotal);
        
        if (totals.discountAmt > 0) {
            document.getElementById('rcpt-discount-row').style.display = 'flex';
            document.getElementById('rcpt-discount').textContent = '-' + formatCurrency(totals.discountAmt);
        } else {
            document.getElementById('rcpt-discount-row').style.display = 'none';
        }

        // Hide tax if setting is off
        if (s && s.showTaxLine === false) {
            document.getElementById('rcpt-tax-row').style.display = 'none';
        } else {
            document.getElementById('rcpt-tax-row').style.display = 'flex';
            document.getElementById('rcpt-tax').textContent = formatCurrency(totals.taxAmt);
        }

        document.getElementById('rcpt-total').textContent = formatCurrency(totals.total);
        document.getElementById('rcpt-method').textContent = method.toUpperCase();
        
        if (method === 'cash') {
            document.getElementById('rcpt-tendered-row').style.display = 'flex';
            document.getElementById('rcpt-change-row').style.display = 'flex';
            document.getElementById('rcpt-tendered').textContent = formatCurrency(tendered);
            document.getElementById('rcpt-change').textContent = formatCurrency(change);
        } else {
            document.getElementById('rcpt-tendered-row').style.display = 'none';
            document.getElementById('rcpt-change-row').style.display = 'none';
        }

        modal.classList.add('active');
    };

    // Replace the call inside processCheckout to pass the cloned cart
    function processCheckoutFixed(e) {
        e.preventDefault();
        const totals = calculateTotals();
        const tenderedStr = document.getElementById('checkout-tendered').value;
        const tendered = parseFloat(tenderedStr) || 0;
        const method = document.getElementById('checkout-method').value;

        if (tendered < totals.total && method === 'cash') {
            alert('Amount tendered is less than the total due.');
            return;
        }

        const change = method === 'cash' ? (tendered - totals.total) : 0;
        const invNo = 'INV-' + Date.now().toString().slice(-6);
        const itemsStr = cart.map(i => `${i.qty}x ${i.name}`).join(', ');

        const sale = {
            invoiceNo: invNo,
            customer: "Walk-in Customer",
            items: itemsStr,
            total: totals.total,
            status: "Completed",
            dateTime: new Date().toISOString()
        };
        SalesController.add(sale);

        cart.forEach(item => {
            ProductController.adjustStock(item.sku, -item.qty);
        });

        document.getElementById('checkout-modal').classList.remove('active');
        
        // Pass a copy of the cart since we clear it on the next line
        showReceipt(invNo, totals, tendered, change, method, [...cart]);
        
        clearCart();
        if (typeof DashboardModule !== 'undefined') DashboardModule.refreshKPIs();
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
            if (btnMinus) updateCartQty(btnMinus.getAttribute('data-sku'), -1);
            if (btnPlus) updateCartQty(btnPlus.getAttribute('data-sku'), 1);
        });

        // Discount
        document.getElementById('pos-discount-btn').addEventListener('click', (e) => {
            isDiscountApplied = !isDiscountApplied;
            e.currentTarget.classList.toggle('active', isDiscountApplied);
            renderCart();
        });

        // Clear
        document.getElementById('pos-clear-btn').addEventListener('click', () => {
            if (cart.length > 0 && confirm('Clear the current cart?')) clearCart();
        });

        // Checkout button
        document.getElementById('pos-checkout-btn').addEventListener('click', openCheckoutModal);

        // Checkout Modal Events
        document.getElementById('checkout-form').addEventListener('submit', processCheckoutFixed);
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

        // Receipt Modal Events
        document.getElementById('btn-receipt-done').addEventListener('click', () => {
            document.getElementById('receipt-modal').classList.remove('active');
        });
        document.getElementById('btn-receipt-print').addEventListener('click', () => {
            // Mock print action
            const printBtn = document.getElementById('btn-receipt-print');
            const originalHtml = printBtn.innerHTML;
            printBtn.innerHTML = '<i data-lucide="printer"></i> Printing...';
            if (window.lucide) lucide.createIcons();
            setTimeout(() => {
                printBtn.innerHTML = originalHtml;
                if (window.lucide) lucide.createIcons();
                document.getElementById('receipt-modal').classList.remove('active');
            }, 1500);
        });

        initialized = true;
    }

    function init() {
        if (!initialized) bindEvents();
        populateCategories();
        renderProducts();
        renderCart();
    }

    return { init, clearCart };
})();
