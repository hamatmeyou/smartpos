/**
 * MOCK_SALES_DATA
 * Sample transaction records for the Sales Module.
 * Replace / extend this with real data from your backend or POS terminal.
 */
const MOCK_SALES_DATA = [
    { invoiceNo: "INV-2026-0091", dateTime: "2026-06-29T14:32:00", customer: "Juan Dela Cruz", customerNote: "Member", total: 1450.00, paymentMethod: "GCash", status: "Completed", items: "2x Iced Spanish Latte, 1x Caramel Macchiato" },
    { invoiceNo: "INV-2026-0090", dateTime: "2026-06-29T13:15:00", customer: "Maria Santos", customerNote: "Walk-in", total: 780.00, paymentMethod: "Cash", status: "Completed", items: "1x Creamy Bacon Carbonara" },
    { invoiceNo: "INV-2026-0089", dateTime: "2026-06-29T11:58:00", customer: "Walk-in Customer", customerNote: "", total: 200.00, paymentMethod: "Cash", status: "Completed", items: "1x Iced Spanish Latte" },
    { invoiceNo: "INV-2026-0088", dateTime: "2026-06-29T10:42:00", customer: "Pedro Reyes", customerNote: "Member", total: 1250.00, paymentMethod: "Card", status: "Pending", items: "2x Classic Beef Burger" },
    { invoiceNo: "INV-2026-0087", dateTime: "2026-06-28T17:30:00", customer: "Walk-in Customer", customerNote: "", total: 90.00, paymentMethod: "Cash", status: "Completed", items: "1x Blueberry Cheesecake" },
    { invoiceNo: "INV-2026-0086", dateTime: "2026-06-28T16:05:00", customer: "Ana Lim", customerNote: "Member", total: 3200.00, paymentMethod: "Bank Transfer", status: "Completed", items: "5x Iced Spanish Latte, 3x Caramel Macchiato" },
    { invoiceNo: "INV-2026-0085", dateTime: "2026-06-28T14:48:00", customer: "Carlos Tan", customerNote: "Walk-in", total: 540.00, paymentMethod: "GCash", status: "Refunded", items: "2x Matcha Green Tea Latte" },
    { invoiceNo: "INV-2026-0084", dateTime: "2026-06-28T12:20:00", customer: "Walk-in Customer", customerNote: "", total: 320.00, paymentMethod: "Cash", status: "Completed", items: "1x Classic Beef Burger" },
    { invoiceNo: "INV-2026-0083", dateTime: "2026-06-27T18:10:00", customer: "Liza Manalo", customerNote: "Member", total: 980.00, paymentMethod: "Card", status: "Cancelled", items: "2x Creamy Bacon Carbonara" },
    { invoiceNo: "INV-2026-0082", dateTime: "2026-06-27T15:55:00", customer: "Walk-in Customer", customerNote: "", total: 150.00, paymentMethod: "Cash", status: "Completed", items: "1x Iced Spanish Latte" },
    { invoiceNo: "INV-2026-0081", dateTime: "2026-06-27T11:02:00", customer: "Mark Villanueva", customerNote: "Member", total: 2100.00, paymentMethod: "GCash", status: "Completed", items: "3x Classic Beef Burger, 2x Caramel Macchiato" },
    { invoiceNo: "INV-2026-0080", dateTime: "2026-06-26T19:40:00", customer: "Walk-in Customer", customerNote: "", total: 60.00, paymentMethod: "Cash", status: "Pending", items: "1x Blueberry Cheesecake" }
];

/**
 * SalesController
 * Thin persistence layer over localStorage. Falls back to MOCK_SALES_DATA
 * on first run, then reads/writes from storage afterward.
 */
const SalesController = (() => {
    const STORAGE_KEY = "group10pos_sales";

    function _load() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed) && parsed.length > 0) return parsed;
            }
        } catch (e) {
            console.warn("SalesController: failed to parse stored sales, using mock data.", e);
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(MOCK_SALES_DATA));
        return MOCK_SALES_DATA;
    }

    function _save(data) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }

    return {
        getAll() {
            return _load();
        },
        getByInvoice(invoiceNo) {
            return _load().find(s => s.invoiceNo === invoiceNo) || null;
        },
        add(sale) {
            const data = _load();
            data.unshift(sale);
            _save(data);
            return data;
        },
        updateStatus(invoiceNo, status) {
            const data = _load();
            const sale = data.find(s => s.invoiceNo === invoiceNo);
            if (sale) {
                sale.status = status;
                _save(data);
            }
            return data;
        },
        viewReceipt(sale) {
            if (!sale) return;
            
            // Parse items string or array
            let soldItems = [];
            if (typeof sale.items === 'string') {
                soldItems = sale.items.split(', ').map((str, idx) => {
                    const match = str.match(/^(\d+)x\s+(.+)$/);
                    if (match) {
                        return {
                            name: match[2],
                            qty: parseInt(match[1]),
                            price: sale.total / (parseInt(match[1]) || 1),
                            sku: `ITEM-${idx + 1}`
                        };
                    }
                    return { name: str, qty: 1, price: sale.total, sku: `ITEM-${idx + 1}` };
                });
            } else if (Array.isArray(sale.items)) {
                soldItems = sale.items;
            }

            const totals = {
                subtotal: sale.total,
                discountAmt: 0,
                taxAmt: sale.total * 0.12,
                total: sale.total
            };

            if (typeof PosModule !== 'undefined' && PosModule.showReceipt) {
                PosModule.showReceipt(
                    sale.invoiceNo,
                    totals,
                    sale.total,
                    0,
                    sale.paymentMethod || 'cash',
                    soldItems
                );
            } else {
                alert(`Receipt for ${sale.invoiceNo}\nCustomer: ${sale.customer}\nTotal: ₱ ${sale.total.toFixed(2)}\nStatus: ${sale.status}`);
            }
        },
        reset() {
            _save(MOCK_SALES_DATA);
            return MOCK_SALES_DATA;
        }
    };
})();

window.MOCK_SALES_DATA = MOCK_SALES_DATA;
window.SalesController = SalesController;

