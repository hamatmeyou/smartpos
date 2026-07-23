/**
 * MOCK_PRODUCT_DATA
 * Sample product records for the POS.
 */
const MOCK_PRODUCT_DATA = [
    { sku: "PRD-001", name: "Mineral Water 500ml", category: "Beverages", price: 20.00, stock: 120, icon: "droplet" },
    { sku: "PRD-002", name: "Nissin Cup Noodles", category: "Snacks", price: 35.00, stock: 95, icon: "soup" },
    { sku: "PRD-003", name: "Coca-Cola 500ml", category: "Beverages", price: 30.00, stock: 85, icon: "glass-water" },
    { sku: "PRD-004", name: "Lucky Me Pancit Canton", category: "Snacks", price: 20.00, stock: 70, icon: "croissant" },
    { sku: "PRD-005", name: "Piattos Cheese", category: "Snacks", price: 15.00, stock: 45, icon: "package" },
    { sku: "PRD-006", name: "Gatorade Blue 500ml", category: "Beverages", price: 40.00, stock: 8, icon: "glass-water" },
    { sku: "PRD-007", name: "Skyflakes Crackers", category: "Snacks", price: 7.00, stock: 150, icon: "package" },
    { sku: "PRD-008", name: "Gardenia White Bread", category: "Bakery", price: 75.00, stock: 0, icon: "croissant" },
    { sku: "PRD-009", name: "Nescafe 3-in-1", category: "Beverages", price: 12.00, stock: 200, icon: "coffee" },
    { sku: "PRD-010", name: "Safeguard Soap", category: "Essentials", price: 45.00, stock: 5, icon: "shield" }
];

/**
 * ProductController
 * Persistence layer for products using localStorage.
 */
const ProductController = (() => {
    const STORAGE_KEY = "group10pos_products";

    function _load() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) return JSON.parse(raw);
        } catch (e) {
            console.warn("ProductController: failed to parse stored products, using mock data.", e);
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(MOCK_PRODUCT_DATA));
        return MOCK_PRODUCT_DATA;
    }

    function _save(data) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }

    return {
        getAll() {
            return _load();
        },
        getBySku(sku) {
            return _load().find(p => p.sku === sku) || null;
        },
        add(product) {
            const data = _load();
            // Generate a random SKU if not provided
            if (!product.sku) {
                const rnd = Math.floor(Math.random() * 9000) + 1000;
                product.sku = `PRD-${rnd}`;
            }
            data.unshift(product);
            _save(data);
            return data;
        },
        update(sku, updatedFields) {
            const data = _load();
            const idx = data.findIndex(p => p.sku === sku);
            if (idx > -1) {
                data[idx] = { ...data[idx], ...updatedFields };
                _save(data);
            }
            return data;
        },
        delete(sku) {
            const data = _load().filter(p => p.sku !== sku);
            _save(data);
            return data;
        },
        adjustStock(sku, quantityChange) {
            const data = _load();
            const product = data.find(p => p.sku === sku);
            if (product) {
                product.stock += quantityChange;
                if (product.stock < 0) product.stock = 0; // Prevent negative stock
                _save(data);
            }
            return data;
        },
        getCategories() {
            const data = _load();
            const categories = new Set(data.map(p => p.category).filter(c => c));
            return Array.from(categories).sort();
        },
        reset() {
            _save(MOCK_PRODUCT_DATA);
            return MOCK_PRODUCT_DATA;
        }
    };
})();
