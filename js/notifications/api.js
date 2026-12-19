// ===== УВЕДОМЛЕНИЯ (in-app) — API =====
import { db } from '../api/supabase.js';
import { getCurrentUserId } from '../social/api.js';

// Все уведомления текущего пользователя (последние 100)
export async function fetchNotifications(limit = 100) {
    const me = await getCurrentUserId();
    if (!me) return [];
    const { data, error } = await db
        .from('notifications')
        .select('id, type, title, body, link, read_at, created_at')
        .eq('user_id', me)
        .order('created_at', { ascending: false })
        .limit(limit);
    if (error) throw error;
    return data || [];
}

// Общее число непрочитанных (по всем типам)
export async function countUnread() {
    const me = await getCurrentUserId();
    if (!me) return 0;
    const { count, error } = await db
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', me)
        .is('read_at', null);
    if (error) return 0;
    return count || 0;
}

// Непрочитанные по чатам: { chatId: count }
export async function countUnreadByChat() {
    const me = await getCurrentUserId();
    if (!me) return {};
    const { data, error } = await db
        .from('notifications')
        .select('link')
        .eq('user_id', me)
        .is('read_at', null)
        .like('link', 'chat/%');
    if (error) return {};
    const map = {};
    (data || []).forEach(row => {
        const m = /^chat\/(.+)$/.exec(row.link || '');
        if (m) map[m[1]] = (map[m[1]] || 0) + 1;
    });
    return map;
}

// Пометить одно уведомление прочитанным
export async function markRead(notificationId) {
    const me = await getCurrentUserId();
    if (!me || !notificationId) return;
    await db
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('id', notificationId)
        .eq('user_id', me);
}

// Пометить все прочитанными
export async function markAllRead() {
    const me = await getCurrentUserId();
    if (!me) return;
    await db
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('user_id', me)
        .is('read_at', null);
}

// Пометить все уведомления чата прочитанными (при открытии чата)
export async function markChatRead(chatId) {
    const me = await getCurrentUserId();
    if (!me || !chatId) return;
    await db
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('user_id', me)
        .eq('link', 'chat/' + chatId)
        .is('read_at', null);
}

// «Отметить непрочитанным» — сбросить read_at у последнего уведомления чата
export async function markChatUnread(chatId) {
    const me = await getCurrentUserId();
    if (!me || !chatId) return;
    const { data } = await db
        .from('notifications')
        .select('id')
        .eq('user_id', me)
        .eq('link', 'chat/' + chatId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
    if (data?.id) {
        await db
            .from('notifications')
            .update({ read_at: null })
            .eq('id', data.id)
            .eq('user_id', me);
    }
}
