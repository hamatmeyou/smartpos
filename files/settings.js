/**
 * SettingsModule
 * Full Customization Hub for Group10 POS.
 * Tabs: Store Identity | Appearance | Dashboard | Business Rules | Receipt
 * Persists to localStorage. Applies live via CSS custom properties.
 */
const SettingsModule = (() => {
    const STORAGE_KEY = 'group10pos_settings';

    const DEFAULTS = {
        // Store Identity
        businessName: 'Group10 POS',
        businessTagline: 'AI-Powered POS & Inventory System',
        currencySymbol: '₱',
        ownerName: 'Moscoso Andrei Matt',
        ownerRole: 'Administrator',
        // Appearance
        accentColor: '#2563eb',
        sidebarStyle: 'dark',
        darkMode: false,
        fontFamily: 'Inter',
        // Dashboard Widgets
        showSalesKPI: true,
        showTransactionsKPI: true,
        showProductsKPI: true,
        showStockKPI: true,
        showAIRecommendation: true,
        // Business Rules
        taxRate: 12,
        defaultPayment: 'Cash',
        lowStockThreshold: 10,
        // Receipt
        receiptHeader: 'Thank you for your purchase!',
        receiptFooter: 'No returns after 7 days.',
        showTaxLine: true,
        showDiscountLine: false,
    };

    const COLOR_PRESETS = [
        { label: 'Ocean Blue',   value: '#2563eb' },
        { label: 'Violet',       value: '#7c3aed' },
        { label: 'Emerald',      value: '#059669' },
        { label: 'Rose',         value: '#e11d48' },
        { label: 'Sunset',       value: '#ea580c' },
        { label: 'Cyan',         value: '#0891b2' },
        { label: 'Amber',        value: '#d97706' },
        { label: 'Hot Pink',     value: '#db2777' },
    ];

    const SIDEBAR_STYLES = [
        { value: 'dark',     label: 'Midnight', bg: '#0f1e36' },
        { value: 'navy',     label: 'Navy',     bg: '#1e3a5f' },
        { value: 'charcoal', label: 'Charcoal', bg: '#1f2937' },
        { value: 'slate',    label: 'Slate',    bg: '#334155' },
    ];

    const FONT_OPTIONS = [
        { value: 'Inter',   label: 'Inter',   sample: 'Aa' },
        { value: 'Poppins', label: 'Poppins', sample: 'Aa' },
        { value: 'Outfit',  label: 'Outfit',  sample: 'Aa' },
        { value: 'Roboto',  label: 'Roboto',  sample: 'Aa' },
    ];

    // ── Storage ───────────────────────────────────────────────────────────────

    function load() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
        } catch (e) {
            console.warn('SettingsModule: load error', e);
        }
        return { ...DEFAULTS };
    }

    function save(settings) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    }

    // ── Color Utilities ───────────────────────────────────────────────────────

    function hexToRgb(hex) {
        return {
            r: parseInt(hex.slice(1, 3), 16),
            g: parseInt(hex.slice(3, 5), 16),
            b: parseInt(hex.slice(5, 7), 16),
        };
    }

    function adjustBrightness(hex, amount) {
        const { r, g, b } = hexToRgb(hex);
        const clamp = v => Math.min(255, Math.max(0, v));
        return '#' + [r + amount, g + amount, b + amount]
            .map(v => clamp(v).toString(16).padStart(2, '0'))
            .join('');
    }

    function hexToRgba(hex, alpha) {
        const { r, g, b } = hexToRgb(hex);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    function applyAccentColor(hex) {
        const root = document.documentElement;
        const hover = adjustBrightness(hex, -28);
        const light = hexToRgba(hex, 0.09);
        root.style.setProperty('--primary-color', hex);
        root.style.setProperty('--primary-hover', hover);
        root.style.setProperty('--primary-light', light);
        root.style.setProperty('--sidebar-active', hex);
        // Update sidebar active item color inline
        document.querySelectorAll('.menu-item.active a').forEach(a => {
            a.style.backgroundColor = hex;
        });
    }

    // ── Font Loading ──────────────────────────────────────────────────────────

    function loadFont(family) {
        if (family === 'Inter') return;
        const id = `gfont-${family.toLowerCase()}`;
        if (!document.getElementById(id)) {
            const link = document.createElement('link');
            link.id = id;
            link.rel = 'stylesheet';
            link.href = `https://fonts.googleapis.com/css2?family=${family}:wght@300;400;500;600;700;800&display=swap`;
            document.head.appendChild(link);
        }
    }

    // ── Apply All (called on boot + after save) ───────────────────────────────

    function applyAll() {
        const s = load();

        // Accent color
        applyAccentColor(s.accentColor);

        // Dark mode
        document.documentElement.setAttribute('data-theme', s.darkMode ? 'dark' : 'light');

        // Sidebar style
        const sidebar = document.querySelector('.sidebar');
        if (sidebar) {
            sidebar.classList.remove('sidebar-navy', 'sidebar-charcoal', 'sidebar-slate');
            if (s.sidebarStyle !== 'dark') sidebar.classList.add(`sidebar-${s.sidebarStyle}`);
        }

        // Font
        loadFont(s.fontFamily);
        document.documentElement.style.setProperty(
            '--font-main',
            `'${s.fontFamily}', -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`
        );

        // Branding
        applyBranding(s);

        // Dashboard KPI visibility
        applyDashboard(s);
    }

    function applyBranding(s) {
        const q = sel => document.querySelector(sel);
        if (q('.sidebar-brand h1')) q('.sidebar-brand h1').textContent = s.businessName;
        if (q('.sidebar-brand p'))  q('.sidebar-brand p').textContent  = s.businessTagline;
        if (q('.profile-name'))     q('.profile-name').textContent     = s.ownerName;
        if (q('.profile-role'))     q('.profile-role').textContent     = s.ownerRole;
    }

    function applyDashboard(s) {
        const dashMap = {
            showSalesKPI:        '.sales-kpi',
            showTransactionsKPI: '.transactions-kpi',
            showProductsKPI:     '.products-kpi',
            showStockKPI:        '.stock-kpi',
            showAIRecommendation:'.ai-recommendation-card',
        };
        Object.entries(dashMap).forEach(([key, selector]) => {
            const el = document.querySelector(selector);
            if (el) el.style.display = s[key] ? '' : 'none';
        });
    }

    // ── HTML Helpers ──────────────────────────────────────────────────────────

    function escHtml(str) {
        const d = document.createElement('div');
        d.textContent = String(str);
        return d.innerHTML;
    }

    function renderToggle(id, checked) {
        return `
          <label class="toggle-switch" for="${id}" aria-label="${id}">
            <input type="checkbox" id="${id}" ${checked ? 'checked' : ''}>
            <span class="toggle-track"><span class="toggle-thumb"></span></span>
          </label>`;
    }

    // ── UI Render ─────────────────────────────────────────────────────────────

    function renderUI() {
        const view = document.getElementById('view-settings');
        if (!view) return;
        const s = load();

        view.innerHTML = `
<div class="settings-page">

  <!-- Hero banner -->
  <div class="settings-hero">
    <div class="settings-hero-icon"><i data-lucide="settings-2"></i></div>
    <div class="settings-hero-text">
      <h2 class="settings-hero-title">Customization Hub</h2>
      <p class="settings-hero-sub">Personalize your POS to match your brand and workflow.</p>
    </div>
    <button class="btn btn-ghost settings-reset-btn" id="settings-reset" type="button">
      <i data-lucide="rotate-ccw"></i> Reset to Defaults
    </button>
  </div>

  <!-- Main layout: tabs + panels -->
  <div class="settings-layout">

    <!-- Tab Nav (left) -->
    <nav class="settings-tabs" aria-label="Settings Categories">
      <button class="settings-tab-btn active" data-tab="identity" type="button">
        <i data-lucide="store"></i><span>Store Identity</span>
      </button>
      <button class="settings-tab-btn" data-tab="appearance" type="button">
        <i data-lucide="palette"></i><span>Appearance</span>
      </button>
      <button class="settings-tab-btn" data-tab="dashboard" type="button">
        <i data-lucide="layout-dashboard"></i><span>Dashboard</span>
      </button>
      <button class="settings-tab-btn" data-tab="business" type="button">
        <i data-lucide="briefcase"></i><span>Business Rules</span>
      </button>
      <button class="settings-tab-btn" data-tab="receipt" type="button">
        <i data-lucide="receipt"></i><span>Receipt</span>
      </button>
    </nav>

    <!-- Panels (right) -->
    <div class="settings-panels">

      <!-- ── IDENTITY ──────────────────────────────── -->
      <div class="settings-panel active" id="tab-identity">
        <h3 class="settings-section-title">Store Identity</h3>
        <p class="settings-section-desc">This information appears across the app and on receipts.</p>

        <div class="settings-form-grid">
          <div class="settings-field">
            <label class="settings-label" for="s-business-name">Business Name</label>
            <input class="settings-input" id="s-business-name" type="text"
              value="${escHtml(s.businessName)}" placeholder="e.g. My Sari-Sari Store" autocomplete="off">
          </div>
          <div class="settings-field">
            <label class="settings-label" for="s-tagline">Business Tagline</label>
            <input class="settings-input" id="s-tagline" type="text"
              value="${escHtml(s.businessTagline)}" placeholder="e.g. Fresh goods, everyday" autocomplete="off">
          </div>
          <div class="settings-field">
            <label class="settings-label" for="s-currency">Currency Symbol</label>
            <select class="settings-select" id="s-currency">
              <option value="₱" ${s.currencySymbol === '₱' ? 'selected' : ''}>₱ — Philippine Peso</option>
              <option value="$" ${s.currencySymbol === '$' ? 'selected' : ''}>$ — US Dollar</option>
              <option value="€" ${s.currencySymbol === '€' ? 'selected' : ''}>€ — Euro</option>
              <option value="£" ${s.currencySymbol === '£' ? 'selected' : ''}>£ — British Pound</option>
              <option value="¥" ${s.currencySymbol === '¥' ? 'selected' : ''}>¥ — Japanese Yen</option>
              <option value="฿" ${s.currencySymbol === '฿' ? 'selected' : ''}>฿ — Thai Baht</option>
            </select>
          </div>
          <div class="settings-field">
            <label class="settings-label" for="s-owner-name">Store Owner / User Name</label>
            <input class="settings-input" id="s-owner-name" type="text"
              value="${escHtml(s.ownerName)}" placeholder="e.g. Maria Santos" autocomplete="off">
          </div>
          <div class="settings-field">
            <label class="settings-label" for="s-owner-role">Role / Position</label>
            <input class="settings-input" id="s-owner-role" type="text"
              value="${escHtml(s.ownerRole)}" placeholder="e.g. Manager" autocomplete="off">
          </div>
        </div>
      </div>

      <!-- ── APPEARANCE ─────────────────────────────── -->
      <div class="settings-panel" id="tab-appearance">
        <h3 class="settings-section-title">Appearance</h3>
        <p class="settings-section-desc">Make the app look and feel like your brand.</p>

        <!-- Accent Color -->
        <div class="settings-field settings-group-card">
          <label class="settings-label">Accent Color</label>
          <p class="settings-hint">Used for buttons, active nav items, and highlights. Changes apply instantly.</p>
          <div class="color-swatch-grid">
            ${COLOR_PRESETS.map(p => `
              <button class="color-swatch${s.accentColor === p.value ? ' selected' : ''}"
                data-color="${p.value}" title="${p.label}" type="button"
                style="background:${p.value};">
                <i data-lucide="check" class="swatch-check"></i>
              </button>
            `).join('')}
            <div class="color-custom-wrap" title="Pick a custom color">
              <input type="color" id="s-accent-custom" value="${s.accentColor}">
              <label for="s-accent-custom" class="color-custom-label">
                <i data-lucide="pipette"></i>
              </label>
            </div>
          </div>
          <div class="accent-preview">
            <span class="accent-preview-badge" id="accent-preview-badge"
              style="background:${s.accentColor};">Preview Button</span>
            <span class="accent-preview-hex" id="accent-preview-hex">${s.accentColor}</span>
          </div>
        </div>

        <!-- Sidebar Style -->
        <div class="settings-field settings-group-card">
          <label class="settings-label">Sidebar Style</label>
          <div class="sidebar-card-grid">
            ${SIDEBAR_STYLES.map(ss => `
              <button class="sidebar-style-card${s.sidebarStyle === ss.value ? ' selected' : ''}"
                data-sidebar="${ss.value}" type="button" style="background:${ss.bg};"
                title="${ss.label}">
                <div class="sidebar-card-preview">
                  <div class="sc-dot sc-active" style="background:${s.accentColor};"></div>
                  <div class="sc-dot"></div>
                  <div class="sc-dot"></div>
                </div>
                <span class="sidebar-card-label">${ss.label}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Dark Mode -->
        <div class="settings-field settings-group-card settings-toggle-row">
          <div class="sti-text">
            <label class="settings-label" for="s-dark-mode">Dark Mode</label>
            <p class="settings-hint">Switch the entire app to a dark theme.</p>
          </div>
          ${renderToggle('s-dark-mode', s.darkMode)}
        </div>

        <!-- Font Family -->
        <div class="settings-field settings-group-card">
          <label class="settings-label">Font Family</label>
          <div class="font-card-grid">
            ${FONT_OPTIONS.map(f => `
              <button class="font-card${s.fontFamily === f.value ? ' selected' : ''}"
                data-font="${f.value}" type="button"
                style="font-family:'${f.value}',sans-serif;">
                <span class="font-sample">${f.sample}</span>
                <span class="font-name">${f.label}</span>
              </button>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- ── DASHBOARD ──────────────────────────────── -->
      <div class="settings-panel" id="tab-dashboard">
        <h3 class="settings-section-title">Dashboard Layout</h3>
        <p class="settings-section-desc">Choose which widgets and KPI cards appear on your Dashboard.</p>

        <div class="settings-toggle-list">
          <div class="settings-toggle-item">
            <div class="sti-text">
              <span class="sti-label"><i data-lucide="dollar-sign"></i> Total Sales Today</span>
              <span class="sti-desc">Daily revenue KPI card</span>
            </div>
            ${renderToggle('s-show-sales', s.showSalesKPI)}
          </div>
          <div class="settings-toggle-item">
            <div class="sti-text">
              <span class="sti-label"><i data-lucide="shopping-cart"></i> Transactions</span>
              <span class="sti-desc">Daily transaction count KPI card</span>
            </div>
            ${renderToggle('s-show-tx', s.showTransactionsKPI)}
          </div>
          <div class="settings-toggle-item">
            <div class="sti-text">
              <span class="sti-label"><i data-lucide="package"></i> Total Products</span>
              <span class="sti-desc">Inventory product count KPI card</span>
            </div>
            ${renderToggle('s-show-products', s.showProductsKPI)}
          </div>
          <div class="settings-toggle-item">
            <div class="sti-text">
              <span class="sti-label"><i data-lucide="alert-triangle"></i> Low Stock Items</span>
              <span class="sti-desc">Items needing restocking KPI card</span>
            </div>
            ${renderToggle('s-show-stock', s.showStockKPI)}
          </div>
          <div class="settings-toggle-item">
            <div class="sti-text">
              <span class="sti-label"><i data-lucide="sparkles"></i> AI Recommendation</span>
              <span class="sti-desc">AI-powered inventory reorder suggestions widget</span>
            </div>
            ${renderToggle('s-show-ai', s.showAIRecommendation)}
          </div>
        </div>
      </div>

      <!-- ── BUSINESS RULES ─────────────────────────── -->
      <div class="settings-panel" id="tab-business">
        <h3 class="settings-section-title">Business Rules</h3>
        <p class="settings-section-desc">Configure business-wide defaults that affect calculations and workflows.</p>

        <div class="settings-form-grid">
          <div class="settings-field">
            <label class="settings-label" for="s-tax-rate">Tax Rate</label>
            <p class="settings-hint">Applied in receipt totals (e.g. 12 for 12% VAT).</p>
            <div class="input-with-suffix">
              <input class="settings-input" id="s-tax-rate" type="number"
                min="0" max="100" step="0.01" value="${escHtml(String(s.taxRate))}">
              <span class="input-suffix">%</span>
            </div>
          </div>
          <div class="settings-field">
            <label class="settings-label" for="s-default-payment">Default Payment Method</label>
            <p class="settings-hint">Pre-selected when creating a new sale.</p>
            <select class="settings-select" id="s-default-payment">
              ${['Cash', 'GCash', 'Card', 'Bank Transfer'].map(m =>
                `<option value="${m}"${s.defaultPayment === m ? ' selected' : ''}>${m}</option>`
              ).join('')}
            </select>
          </div>
          <div class="settings-field">
            <label class="settings-label" for="s-low-stock">Low Stock Threshold</label>
            <p class="settings-hint">Items at or below this quantity are flagged as "Low Stock".</p>
            <div class="input-with-suffix">
              <input class="settings-input" id="s-low-stock" type="number"
                min="1" step="1" value="${escHtml(String(s.lowStockThreshold))}">
              <span class="input-suffix">pcs</span>
            </div>
          </div>
        </div>
      </div>

      <!-- ── RECEIPT ────────────────────────────────── -->
      <div class="settings-panel" id="tab-receipt">
        <h3 class="settings-section-title">Receipt Customization</h3>
        <p class="settings-section-desc">Control what appears on printed and digital receipts.</p>

        <div class="settings-form-grid">
          <div class="settings-field" style="grid-column: 1 / -1;">
            <label class="settings-label" for="s-receipt-header">Header Message</label>
            <p class="settings-hint">Shown at the top of every receipt.</p>
            <textarea class="settings-textarea" id="s-receipt-header"
              rows="2" placeholder="e.g. Welcome to our store!">${escHtml(s.receiptHeader)}</textarea>
          </div>
          <div class="settings-field" style="grid-column: 1 / -1;">
            <label class="settings-label" for="s-receipt-footer">Footer Message</label>
            <p class="settings-hint">Shown at the bottom of every receipt.</p>
            <textarea class="settings-textarea" id="s-receipt-footer"
              rows="2" placeholder="e.g. No returns after 7 days.">${escHtml(s.receiptFooter)}</textarea>
          </div>
        </div>

        <div class="settings-toggle-list" style="margin-top: 16px;">
          <div class="settings-toggle-item">
            <div class="sti-text">
              <span class="sti-label"><i data-lucide="percent"></i> Show Tax Line</span>
              <span class="sti-desc">Display the computed tax amount on receipts</span>
            </div>
            ${renderToggle('s-show-tax', s.showTaxLine)}
          </div>
          <div class="settings-toggle-item">
            <div class="sti-text">
              <span class="sti-label"><i data-lucide="tag"></i> Show Discount Line</span>
              <span class="sti-desc">Display any applied discounts on receipts</span>
            </div>
            ${renderToggle('s-show-discount', s.showDiscountLine)}
          </div>
        </div>
      </div>

    </div><!-- /.settings-panels -->
  </div><!-- /.settings-layout -->

  <!-- Footer Save Bar -->
  <div class="settings-footer">
    <p class="settings-save-hint">
      <i data-lucide="info"></i>
      Changes marked with a <strong>live</strong> tag apply instantly. Click <strong>Save Changes</strong> to persist everything across sessions.
    </p>
    <button class="btn btn-primary settings-save-btn" id="settings-save" type="button">
      <i data-lucide="save"></i> Save Changes
    </button>
  </div>

</div>
        `;

        if (window.lucide) lucide.createIcons();
        bindEvents();
    }

    // ── Read form state ───────────────────────────────────────────────────────

    function readForm() {
        const g = id => document.getElementById(id);
        return {
            businessName:        g('s-business-name')?.value.trim()  || DEFAULTS.businessName,
            businessTagline:     g('s-tagline')?.value.trim()         || DEFAULTS.businessTagline,
            currencySymbol:      g('s-currency')?.value               || DEFAULTS.currencySymbol,
            ownerName:           g('s-owner-name')?.value.trim()      || DEFAULTS.ownerName,
            ownerRole:           g('s-owner-role')?.value.trim()      || DEFAULTS.ownerRole,
            accentColor:         g('s-accent-custom')?.value          || DEFAULTS.accentColor,
            sidebarStyle:        document.querySelector('.sidebar-style-card.selected')?.dataset.sidebar || DEFAULTS.sidebarStyle,
            darkMode:            g('s-dark-mode')?.checked             ?? false,
            fontFamily:          document.querySelector('.font-card.selected')?.dataset.font || DEFAULTS.fontFamily,
            showSalesKPI:        g('s-show-sales')?.checked            ?? true,
            showTransactionsKPI: g('s-show-tx')?.checked               ?? true,
            showProductsKPI:     g('s-show-products')?.checked         ?? true,
            showStockKPI:        g('s-show-stock')?.checked            ?? true,
            showAIRecommendation:g('s-show-ai')?.checked               ?? true,
            taxRate:             parseFloat(g('s-tax-rate')?.value)    || 12,
            defaultPayment:      g('s-default-payment')?.value         || 'Cash',
            lowStockThreshold:   parseInt(g('s-low-stock')?.value)     || 10,
            receiptHeader:       g('s-receipt-header')?.value          || DEFAULTS.receiptHeader,
            receiptFooter:       g('s-receipt-footer')?.value          || DEFAULTS.receiptFooter,
            showTaxLine:         g('s-show-tax')?.checked              ?? true,
            showDiscountLine:    g('s-show-discount')?.checked          ?? false,
        };
    }

    // ── Event Bindings ────────────────────────────────────────────────────────

    function bindEvents() {
        const view = document.getElementById('view-settings');
        if (!view) return;

        // ── Tab switching ──
        view.querySelectorAll('.settings-tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                view.querySelectorAll('.settings-tab-btn').forEach(b => b.classList.remove('active'));
                view.querySelectorAll('.settings-panel').forEach(p => p.classList.remove('active'));
                btn.classList.add('active');
                document.getElementById(`tab-${btn.dataset.tab}`)?.classList.add('active');
            });
        });

        // ── Color swatches ──
        view.querySelectorAll('.color-swatch').forEach(swatch => {
            swatch.addEventListener('click', () => {
                const color = swatch.dataset.color;
                view.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('selected'));
                swatch.classList.add('selected');
                document.getElementById('s-accent-custom').value = color;
                updateAccentPreview(color);
                applyAccentColor(color);
            });
        });

        // ── Custom color input ──
        const customPicker = document.getElementById('s-accent-custom');
        if (customPicker) {
            customPicker.addEventListener('input', e => {
                view.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('selected'));
                updateAccentPreview(e.target.value);
                applyAccentColor(e.target.value);
            });
        }

        // ── Sidebar style cards ──
        view.querySelectorAll('.sidebar-style-card').forEach(card => {
            card.addEventListener('click', () => {
                view.querySelectorAll('.sidebar-style-card').forEach(c => c.classList.remove('selected'));
                card.classList.add('selected');
                const style = card.dataset.sidebar;
                const sidebar = document.querySelector('.sidebar');
                if (sidebar) {
                    sidebar.classList.remove('sidebar-navy', 'sidebar-charcoal', 'sidebar-slate');
                    if (style !== 'dark') sidebar.classList.add(`sidebar-${style}`);
                }
            });
        });

        // ── Dark mode — live ──
        const darkToggle = document.getElementById('s-dark-mode');
        if (darkToggle) {
            darkToggle.addEventListener('change', () => {
                document.documentElement.setAttribute('data-theme', darkToggle.checked ? 'dark' : 'light');
            });
        }

        // ── Font cards — live ──
        view.querySelectorAll('.font-card').forEach(card => {
            card.addEventListener('click', () => {
                const font = card.dataset.font;
                view.querySelectorAll('.font-card').forEach(c => c.classList.remove('selected'));
                card.classList.add('selected');
                loadFont(font);
                document.documentElement.style.setProperty(
                    '--font-main', `'${font}', -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`
                );
            });
        });

        // ── Business name — live ──
        const nameInput = document.getElementById('s-business-name');
        if (nameInput) {
            nameInput.addEventListener('input', () => {
                const h1 = document.querySelector('.sidebar-brand h1');
                if (h1) h1.textContent = nameInput.value || DEFAULTS.businessName;
            });
        }

        // ── Tagline — live ──
        const taglineInput = document.getElementById('s-tagline');
        if (taglineInput) {
            taglineInput.addEventListener('input', () => {
                const p = document.querySelector('.sidebar-brand p');
                if (p) p.textContent = taglineInput.value || DEFAULTS.businessTagline;
            });
        }

        // ── Owner name — live ──
        const ownerInput = document.getElementById('s-owner-name');
        if (ownerInput) {
            ownerInput.addEventListener('input', () => {
                const el = document.querySelector('.profile-name');
                if (el) el.textContent = ownerInput.value || DEFAULTS.ownerName;
            });
        }

        // ── Role — live ──
        const roleInput = document.getElementById('s-owner-role');
        if (roleInput) {
            roleInput.addEventListener('input', () => {
                const el = document.querySelector('.profile-role');
                if (el) el.textContent = roleInput.value || DEFAULTS.ownerRole;
            });
        }

        // ── Dashboard KPI toggles — live ──
        const dashMap = {
            's-show-sales':    '.sales-kpi',
            's-show-tx':       '.transactions-kpi',
            's-show-products': '.products-kpi',
            's-show-stock':    '.stock-kpi',
            's-show-ai':       '.ai-recommendation-card',
        };
        Object.entries(dashMap).forEach(([id, selector]) => {
            const toggle = document.getElementById(id);
            if (toggle) {
                toggle.addEventListener('change', () => {
                    const el = document.querySelector(selector);
                    if (el) el.style.display = toggle.checked ? '' : 'none';
                });
            }
        });

        // ── Save button ──
        const saveBtn = document.getElementById('settings-save');
        if (saveBtn) {
            saveBtn.addEventListener('click', () => {
                const newSettings = readForm();
                save(newSettings);
                applyAll();
                showToast('✅ Settings saved successfully!', 'success');
            });
        }

        // ── Reset to defaults ──
        const resetBtn = document.getElementById('settings-reset');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                if (confirm('Reset all settings to defaults? This cannot be undone.')) {
                    save({ ...DEFAULTS });
                    applyAll();
                    renderUI();
                    showToast('Settings reset to defaults.', 'info');
                }
            });
        }
    }

    function updateAccentPreview(color) {
        const badge = document.getElementById('accent-preview-badge');
        const hex   = document.getElementById('accent-preview-hex');
        if (badge) badge.style.background = color;
        if (hex)   hex.textContent = color;
    }

    // ── Toast Notification ────────────────────────────────────────────────────

    function showToast(message, type = 'success') {
        let toast = document.getElementById('settings-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'settings-toast';
            document.body.appendChild(toast);
        }
        toast.className = `settings-toast settings-toast--${type}`;
        toast.textContent = message;
        toast.classList.add('show');
        clearTimeout(toast._hideTimer);
        toast._hideTimer = setTimeout(() => toast.classList.remove('show'), 3200);
    }

    // ── Public API ────────────────────────────────────────────────────────────

    function init() {
        renderUI();
    }

    return { init, applyAll, load };
})();

window.SettingsModule = SettingsModule;

