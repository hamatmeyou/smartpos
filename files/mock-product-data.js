/**
 * MOCK_PRODUCT_DATA
 * Sample product records for the POS.
 */
const MOCK_PRODUCT_DATA = [
    {
        sku: "PRD-1001",
        name: "Iced Spanish Latte",
        category: "Beverages",
        brand: "House Special",
        description: "Espresso with condensed milk and steamed milk",
        cost: 45,
        price: 130,
        stock: 25,
        unit: "pcs",
        icon: "coffee",
        barcode: "8901001",
        allowCustomization: true,
        prepStation: "barista",
        sugarLevels: "100%, 75%, 50%, 25%, 0% (No Sugar)",
        iceLevels: "Regular Ice, Less Ice, No Ice, Extra Ice",
        tempOptions: "Iced, Hot",
        addons: "Extra Shot (+₱20), Oat Milk (+₱25), Pearls (+₱15)"
    },
    {
        sku: "PRD-1002",
        name: "Caramel Macchiato",
        category: "Beverages",
        brand: "Barista Series",
        description: "Rich espresso, vanilla syrup, and drizzle of caramel",
        cost: 50,
        price: 145,
        stock: 20,
        unit: "pcs",
        icon: "cup-soda",
        barcode: "8901002",
        allowCustomization: true,
        prepStation: "barista",
        sugarLevels: "100%, 75%, 50%, 25%, 0%",
        iceLevels: "Regular Ice, Less Ice, No Ice",
        tempOptions: "Iced, Hot",
        addons: "Extra Caramel Drizzle (+₱15), Oat Milk (+₱25)"
    },
    {
        sku: "PRD-1003",
        name: "Creamy Bacon Carbonara",
        category: "Meals & Food",
        brand: "Chef Kitchen",
        description: "Freshly cooked pasta with rich cream and crispy bacon",
        cost: 70,
        price: 180,
        stock: 15,
        unit: "pcs",
        icon: "utensils",
        barcode: "8901003",
        allowCustomization: true,
        prepStation: "kitchen",
        sugarLevels: "",
        iceLevels: "",
        tempOptions: "Hot",
        addons: "Extra Bacon Bits (+₱30), Extra Parmesan Cheese (+₱20)"
    }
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
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed) && parsed.length > 0) return parsed;
            }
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
                let generatedSku = '';
                do {
                    const rnd = Math.floor(Math.random() * 90000) + 10000;
                    generatedSku = `PRD-${rnd}`;
                } while (data.some(p => p.sku === generatedSku));
                product.sku = generatedSku;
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

window.MOCK_PRODUCT_DATA = MOCK_PRODUCT_DATA;
window.ProductController = ProductController;

