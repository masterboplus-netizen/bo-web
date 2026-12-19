// ===== УВЕДОМЛЕНИЯ — initNotifications (realtime + polling) =====
import { db } from '../api/supabase.js';
import { getCurrentUserId } from '../social/api.js';
import { updateAllBadges } from './ui.js';

let channel = null;
let pollTimer = null;

export async function initNotifications() {
    const me = await getCurrentUserId();
    if (!me) return;

    // сразу — обновить счётчики
    await updateAllBadges();

    // realtime — на новые уведомления для меня
    if (channel) { try { channel.unsubscribe(); } catch (e) {} channel = null; }
    channel = db.channel('notifications-' + me)
        .on('postgres_changes', {
            event: 'INSERT',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${me}`,
        }, () => { updateAllBadges(); })
        .on('postgres_changes', {
            event: 'UPDATE',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${me}`,
        }, () => { updateAllBadges(); })
        .subscribe();
    window.__notificationsChannel = channel;

    // polling — fallback (раз в 30 сек)
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(() => { updateAllBadges(); }, 30000);
    window.__notificationsPoll = pollTimer;
}

export function stopNotifications() {
    if (channel) { try { channel.unsubscribe(); } catch (e) {} channel = null; }
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
    if (window.__notificationsChannel) window.__notificationsChannel = null;
    if (window.__notificationsPoll) window.__notificationsPoll = null;
}
