// ===== УВЕДОМЛЕНИЯ — UI (кружок на аватарке, счётчики на чатах) =====
import { countUnread, countUnreadByChat, fetchNotifications, markRead, markAllRead } from './api.js';

// Кружок на аватарке в шапке (общий счётчик)
export async function updateHeaderBadge(countArg) {
    const badge = document.getElementById('header-avatar-badge');
    if (!badge) return;
    try {
        const count = (countArg !== undefined) ? countArg : await countUnread();
        if (count > 0) {
            badge.textContent = count > 99 ? '99+' : String(count);
            badge.style.display = 'flex';
        } else {
            badge.style.display = 'none';
        }
    } catch (e) { /* ignore */ }
}

// Счётчики на чатах в списке (по data-chat-id)
export async function updateChatBadges() {
    try {
        const map = await countUnreadByChat();
        document.querySelectorAll('[data-chat-id]').forEach(row => {
            const chatId = row.getAttribute('data-chat-id');
            const count = map[chatId] || 0;
            let badge = row.querySelector('.chat-unread-badge');
            if (count > 0) {
                if (!badge) {
                    badge = document.createElement('div');
                    badge.className = 'chat-unread-badge';
                    badge.style.cssText = 'min-width:20px; height:20px; padding:0 6px; border-radius:10px; background:#ff453a; color:#fff; font-size:12px; font-weight:600; display:flex; align-items:center; justify-content:center; flex-shrink:0;';
                    row.appendChild(badge);
                }
                badge.textContent = count > 99 ? '99+' : String(count);
                badge.style.display = 'flex';
            } else if (badge) {
                badge.style.display = 'none';
            }
        });
    } catch (e) { /* ignore */ }
}

// Обновить всё (шапка + чаты)
export async function updateAllBadges() {
    const count = await countUnread();
    await updateHeaderBadge(count);
    await updateChatBadges();
    await updateMenuBadge(count);
    await updateMenuChatBadge(count);
    await updateMenuNotificationsBadge(count);
    await renderNotificationsWidget();
}


// Кружок на пункте «Чат» в плавающем меню (#nav-bo)
export async function updateMenuBadge(countArg) {
    try {
        const count = (countArg !== undefined) ? countArg : await countUnread();
        const el = document.getElementById('nav-bo');
        if (!el) return;
        let badge = el.querySelector('.menu-unread-badge');
        if (count > 0) {
            if (!badge) {
                badge = document.createElement('div');
                badge.className = 'menu-unread-badge';
                badge.style.cssText = 'position:absolute; top:-2px; right:-2px; min-width:16px; height:16px; padding:0 4px; border-radius:8px; background:#ff453a; color:#fff; font-size:10px; font-weight:700; display:flex; align-items:center; justify-content:center; border:1px solid var(--bg3); box-sizing:border-box;';
                el.style.position = 'relative';
                el.appendChild(badge);
            }
            badge.textContent = count > 99 ? '99+' : String(count);
            badge.style.display = 'flex';
        } else if (badge) {
            badge.style.display = 'none';
        }
    } catch (e) { /* ignore */ }
}

// Кружок на плитке «Чат» в главном меню (#menu-chat)
export async function updateMenuChatBadge(countArg) {
    try {
        const count = (countArg !== undefined) ? countArg : await countUnread();
        const el = document.getElementById('menu-chat');
        if (!el) return;
        let badge = el.querySelector('.menu-chat-badge');
        if (count > 0) {
            if (!badge) {
                badge = document.createElement('div');
                badge.className = 'menu-chat-badge';
                badge.style.cssText = 'position:absolute; top:6px; right:6px; min-width:18px; height:18px; padding:0 5px; border-radius:9px; background:#ff453a; color:#fff; font-size:11px; font-weight:700; display:flex; align-items:center; justify-content:center; box-sizing:border-box;';
                el.appendChild(badge);
            }
            badge.textContent = count > 99 ? '99+' : String(count);
            badge.style.display = 'flex';
        } else if (badge) {
            badge.style.display = 'none';
        }
    } catch (e) { /* ignore */ }
}
window.updateMenuChatBadge = updateMenuChatBadge;


export async function updateMenuNotificationsBadge(countArg) {
    try {
        const count = (countArg !== undefined) ? countArg : await countUnread();
        const el = document.getElementById('menu-notifications');
        if (!el) return;
        let badge = el.querySelector('.menu-notifications-badge');
        if (count > 0) {
            if (!badge) {
                badge = document.createElement('div');
                badge.className = 'menu-notifications-badge';
                badge.style.cssText = 'position:absolute; top:6px; right:6px; min-width:18px; height:18px; padding:0 5px; border-radius:9px; background:#ff453a; color:#fff; font-size:11px; font-weight:700; display:flex; align-items:center; justify-content:center; box-sizing:border-box;';
                el.appendChild(badge);
            }
            badge.textContent = count > 99 ? '99+' : String(count);
            badge.style.display = 'flex';
        } else if (badge) {
            badge.style.display = 'none';
        }
    } catch (e) { /* ignore */ }
}

function navigateByLink(link) {
    if (!link) return;
    try {
        if (link === 'assistant') {
            import('../ui/assistant_capsule.js').then(mod => { if (mod && mod.showAssistant) mod.showAssistant(); }).catch(() => {});
            return;
        }
        if (link.startsWith('chat/')) {
            const chatId = link.slice('chat/'.length);
            if (typeof window.openChat === 'function') { window.openChat(chatId); return; }
            window.__pendingChatId = chatId;
            if (typeof window.openSocial === 'function') { window.openSocial(); return; }
        }
        if (link.startsWith('task')) { if (typeof window.openTasks === 'function') { window.openTasks(); return; } }
        if (link.startsWith('object')) { if (typeof window.openObjects === 'function') { window.openObjects(); return; } }
    } catch (e) { /* ignore */ }
}

export async function openNotifications() {
    const container = document.getElementById('app-content');
    if (!container) return;
    container.innerHTML = `
        <div style="padding: 15px; max-width: 100%; margin: 0 auto; padding-bottom: 80px;">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 15px;">
                <button onclick="window.openMenu()" style="background: transparent; border: none; color: var(--fg-dim); cursor: pointer; padding: 8px 0; font-size: 15px;">← Назад</button>
                <button id="notif-mark-all" style="background: transparent; border: 1px solid var(--bg3); color: var(--fg); border-radius: 10px; padding: 8px 12px; cursor: pointer; font-size: 13px;">Прочитать все</button>
            </div>
            <h2 style="margin: 0 0 12px 0; font-size: 18px; color: var(--fg);">Уведомления</h2>
            <div id="notif-list" style="display: flex; flex-direction: column; gap: 8px;"></div>
        </div>`;

    async function renderList() {
        const listEl = document.getElementById('notif-list');
        if (!listEl) return;
        let items = [];
        try {
            const all = await fetchNotifications(100);
            items = (all || []).filter(n => !n.read_at);
        } catch (e) { items = []; }
        if (!items.length) {
            listEl.innerHTML = '<div style="color: var(--fg-dim); font-size: 14px; padding: 20px 0;">Нет непрочитанных уведомлений</div>';
            return;
        }
        listEl.innerHTML = items.map(n => `
            <div data-notif-id="${n.id}" data-link="${n.link || ''}" class="notif-item" style="background: var(--bg2); border-radius: 12px; border: 1px solid var(--bg3); padding: 12px; cursor: pointer;">
                <div style="display: flex; justify-content: space-between; gap: 8px;">
                    <div style="font-weight: 600; font-size: 14px; color: var(--fg);">${(n.title || 'Уведомление').replace(/</g,'&lt;')}</div>
                    <div style="font-size: 11px; color: var(--fg-dim); white-space: nowrap;">${new Date(n.created_at).toLocaleString()}</div>
                </div>
                <div style="font-size: 13px; color: var(--fg-dim); margin-top: 4px;">${(n.body || '').replace(/</g,'&lt;')}</div>
            </div>`).join('');

        listEl.querySelectorAll('.notif-item').forEach(el => {
            el.addEventListener('click', async () => {
                const id = el.getAttribute('data-notif-id');
                const link = el.getAttribute('data-link');
                try { await markRead(id); } catch (e) {}
                await updateAllBadges();
                if (link) navigateByLink(link);
                else renderList();
            });
        });
    }

    const markAllBtn = document.getElementById('notif-mark-all');
    if (markAllBtn) {
        markAllBtn.addEventListener('click', async () => {
            try { await markAllRead(); } catch (e) {}
            await updateAllBadges();
            await renderList();
        });
    }

    await renderList();
}

window.openNotifications = openNotifications;
window.updateMenuNotificationsBadge = updateMenuNotificationsBadge;


export async function renderNotificationsWidget() {
    const el = document.getElementById('notifications-widget');
    if (!el) return;
    let unread = [];
    try {
        const all = await fetchNotifications(100);
        unread = (all || []).filter(n => !n.read_at);
    } catch (e) { unread = []; }

    const boxStyle = 'background: var(--bg2); border-radius: 12px; border: 1px solid var(--bg3); padding: 12px;';
    const titleStyle = 'font-weight: 600; font-size: 14px; color: var(--fg); margin-bottom: 8px;';
    const rowStyle = 'padding: 8px 0; cursor: pointer; border-bottom: 1px solid var(--bg3);';
    const rowLastStyle = 'padding: 8px 0; cursor: pointer;';

    if (!unread.length) {
        el.innerHTML = `<div style="${boxStyle}">
            <div style="${titleStyle}">Уведомления</div>
            <div style="color: var(--fg-dim); font-size: 13px;">Уведомлений нет</div>
        </div>`;
        return;
    }

    const shown = unread.slice(0, 5);
    const rowsHtml = shown.map((n, i) => {
        const style = (i === shown.length - 1 && unread.length <= 5) ? rowLastStyle : rowStyle;
        return `<div data-notif-id="${n.id}" data-link="${n.link || ''}" class="notif-widget-item" style="${style}">
            <div style="display: flex; justify-content: space-between; gap: 8px;">
                <div style="font-weight: 600; font-size: 13px; color: var(--fg);">${(n.title || 'Уведомление').replace(/</g,'&lt;')}</div>
                <div style="font-size: 10px; color: var(--fg-dim); white-space: nowrap;">${new Date(n.created_at).toLocaleString()}</div>
            </div>
            <div style="font-size: 12px; color: var(--fg-dim); margin-top: 3px;">${(n.body || '').replace(/</g,'&lt;')}</div>
        </div>`;
    }).join('');

    let moreHtml = '';
    if (unread.length > 5) {
        moreHtml = `<div style="text-align: center; padding: 10px 0 2px 0;"><button onclick="window.openNotifications()" style="background: transparent; border: 1px solid var(--bg3); color: var(--fg); border-radius: 10px; padding: 8px 14px; cursor: pointer; font-size: 13px;">Все уведомления →</button></div>`;
    }

    el.innerHTML = `<div style="${boxStyle}">
        <div style="${titleStyle}">Уведомления</div>
        ${rowsHtml}
        ${moreHtml}
    </div>`;

    el.querySelectorAll('.notif-widget-item').forEach(item => {
        item.addEventListener('click', async () => {
            const id = item.getAttribute('data-notif-id');
            const link = item.getAttribute('data-link');
            try { await markRead(id); } catch (e) {}
            await updateAllBadges();
            if (link) navigateByLink(link);
            await renderNotificationsWidget();
        });
    });
}

window.renderNotificationsWidget = renderNotificationsWidget;
