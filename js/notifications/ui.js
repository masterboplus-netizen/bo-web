// ===== УВЕДОМЛЕНИЯ — UI (кружок на аватарке, счётчики на чатах) =====
import { countUnread, countUnreadByChat } from './api.js';

// Кружок на аватарке в шапке (общий счётчик)
export async function updateHeaderBadge() {
    const badge = document.getElementById('header-avatar-badge');
    if (!badge) return;
    try {
        const count = await countUnread();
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

// Обновить всё (шапка + чаты + badge PWA)
export async function updateAllBadges() {
    await updateHeaderBadge();
    await updateChatBadges();
    try {
        const { updateAppBadge } = await import('./badge.js');
        if (updateAppBadge) await updateAppBadge();
    } catch (e) { /* ignore */ }
}
