// ===== PRESENCE (онлайн-статус) через Supabase Realtime =====
import { db } from '../api/supabase.js';

let channel = null;
let onlineUsers = new Set();
let currentUserId = null;
let heartbeatTimer = null;
const listeners = new Set();

export function onPresenceChange(cb) {
    listeners.add(cb);
    return () => listeners.delete(cb);
}

function emit() {
    const snapshot = { online: new Set(onlineUsers) };
    listeners.forEach(cb => { try { cb(snapshot); } catch (e) { console.error(e); } });
}

export function isUserOnline(userId) {
    return onlineUsers.has(userId);
}

export async function initPresence() {
    const { data: { user } } = await db.auth.getUser();
    if (!user) return;
    currentUserId = user.id;

    channel = db.channel('presence:online', {
        config: { presence: { key: currentUserId } }
    });

    channel
        .on('presence', { event: 'sync' }, () => {
            const state = channel.presenceState();
            onlineUsers = new Set(Object.keys(state));
            emit();
        })
        .on('presence', { event: 'join' }, ({ key }) => {
            onlineUsers.add(key);
            emit();
        })
        .on('presence', { event: 'leave' }, ({ key }) => {
            onlineUsers.delete(key);
            emit();
        })
        .subscribe(async (status) => {
            if (status === 'SUBSCRIBED') {
                await channel.track({ user_id: currentUserId, online_at: new Date().toISOString() });
            }
        });

    const updateLastSeen = async () => {
        if (!currentUserId) return;
        try {
            await db.from('profiles').update({ last_seen: new Date().toISOString() }).eq('id', currentUserId);
        } catch (e) { /* silent */ }
    };
    updateLastSeen();
    heartbeatTimer = setInterval(updateLastSeen, 60 * 1000);

    window.addEventListener('beforeunload', () => {
        if (channel) channel.untrack();
    });
}

export function teardownPresence() {
    if (heartbeatTimer) clearInterval(heartbeatTimer);
    if (channel) { channel.unsubscribe(); channel = null; }
    onlineUsers = new Set();
    emit();
}
