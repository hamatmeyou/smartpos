/**
 * NotificationsModule
 * Manages in-app notifications with localStorage persistence.
 */
const NotificationsModule = (() => {
    const STORAGE_KEY = 'group10pos_notifications';
    const MAX_NOTIFICATIONS = 50;
    let isOpen = false;

    // --- Seed Data (first-time only) ---
    const SEED_NOTIFICATIONS = [
        {
            id: 'seed-1',
            type: 'low-stock',
            message: 'Gatorade Blue 500ml is low on stock (8 left)',
            icon: 'alert-triangle',
            timestamp: Date.now() - 3600000, // 1 hour ago
            read: false
        },
        {
            id: 'seed-2',
            type: 'out-of-stock',
            message: 'Gardenia White Bread is now out of stock!',
            icon: 'package-x',
            timestamp: Date.now() - 7200000, // 2 hours ago
            read: false
        },
        {
            id: 'seed-3',
            type: 'info',
            message: 'Welcome to SmartPOS! Your system is ready.',
            icon: 'sparkles',
            timestamp: Date.now() - 10800000, // 3 hours ago
            read: false
        }
    ];

    // --- Persistence ---
    function _load() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) return JSON.parse(raw);
        } catch (e) {
            console.warn('NotificationsModule: parse error, seeding.', e);
        }
        // First time: seed
        localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_NOTIFICATIONS));
        return [...SEED_NOTIFICATIONS];
    }

    function _save(data) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }

    // --- Public API ---

    function push(type, message, icon) {
        const data = _load();
        const notification = {
            id: 'n-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
            type: type,
            message: message,
            icon: icon || 'bell',
            timestamp: Date.now(),
            read: false
        };
        data.unshift(notification);
        // Cap at MAX
        if (data.length > MAX_NOTIFICATIONS) data.length = MAX_NOTIFICATIONS;
        _save(data);
        updateBadge();
        // If panel is open, re-render it live
        if (isOpen) renderPanel();
        return notification;
    }

    function getAll() {
        return _load();
    }

    function getUnreadCount() {
        return _load().filter(n => !n.read).length;
    }

    function markAllRead() {
        const data = _load();
        data.forEach(n => n.read = true);
        _save(data);
        updateBadge();
        renderPanel();
    }

    function clearAll() {
        _save([]);
        updateBadge();
        renderPanel();
    }

    // --- Badge ---

    function updateBadge() {
        const badge = document.querySelector('.badge-count');
        if (!badge) return;
        const count = getUnreadCount();
        if (count > 0) {
            badge.textContent = count > 9 ? '9+' : count;
            badge.style.display = 'flex';
        } else {
            badge.style.display = 'none';
        }
    }

    // --- Time Formatting ---

    function timeAgo(timestamp) {
        const seconds = Math.floor((Date.now() - timestamp) / 1000);
        if (seconds < 60) return 'Just now';
        const minutes = Math.floor(seconds / 60);
        if (minutes < 60) return minutes + ' min ago';
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return hours + 'h ago';
        const days = Math.floor(hours / 24);
        if (days === 1) return 'Yesterday';
        return days + ' days ago';
    }

    // --- Icon color by type ---

    function typeColor(type) {
        switch (type) {
            case 'low-stock': return '#f59e0b';
            case 'out-of-stock': return '#ef4444';
            case 'sale': return '#22c55e';
            case 'new-product': return '#8b5cf6';
            case 'delete-product': return '#ef4444';
            case 'barista-order': return '#06b6d4'; // Cyan / Barista Blue
            case 'kitchen-order': return '#f97316'; // Orange / Kitchen Flame
            default: return '#64748b';
        }
    }

    // --- Render ---

    function renderPanel() {
        const list = document.getElementById('notif-list');
        const emptyState = document.getElementById('notif-empty');
        if (!list) return;

        const data = _load();

        if (data.length === 0) {
            list.innerHTML = '';
            if (emptyState) emptyState.style.display = 'flex';
            return;
        }

        if (emptyState) emptyState.style.display = 'none';

        list.innerHTML = data.map(n => `
            <div class="notif-item ${n.read ? '' : 'unread'}" data-id="${n.id}">
                <div class="notif-icon" style="color: ${typeColor(n.type)};">
                    <i data-lucide="${n.icon}"></i>
                </div>
                <div class="notif-body">
                    <p class="notif-message">${escapeHtml(n.message)}</p>
                    <span class="notif-time">${timeAgo(n.timestamp)}</span>
                </div>
            </div>
        `).join('');

        if (window.lucide) lucide.createIcons();
    }

    function escapeHtml(str) {
        if (!str) return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // --- Toggle Panel ---

    function togglePanel() {
        const panel = document.getElementById('notification-panel');
        if (!panel) return;
        isOpen = !isOpen;
        panel.classList.toggle('active', isOpen);
        if (isOpen) renderPanel();
    }

    function closePanel() {
        const panel = document.getElementById('notification-panel');
        if (!panel) return;
        isOpen = false;
        panel.classList.remove('active');
    }

    // --- Init ---

    function init() {
        // Bell click
        const bell = document.querySelector('.notification-badge');
        if (bell) {
            bell.addEventListener('click', (e) => {
                e.stopPropagation();
                togglePanel();
            });
        }

        // Mark all read
        const markBtn = document.getElementById('notif-mark-read');
        if (markBtn) {
            markBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                markAllRead();
            });
        }

        // Clear all
        const clearBtn = document.getElementById('notif-clear-all');
        if (clearBtn) {
            clearBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                clearAll();
            });
        }

        // Close on outside click
        document.addEventListener('click', (e) => {
            const panel = document.getElementById('notification-panel');
            if (panel && isOpen && !panel.contains(e.target) && !e.target.closest('.notification-badge')) {
                closePanel();
            }
        });

        // Set initial badge count
        updateBadge();
    }

    return { init, push, getAll, getUnreadCount, markAllRead, clearAll, updateBadge };
})();

window.NotificationsModule = NotificationsModule;

