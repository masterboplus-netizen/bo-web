// ===== ШАПКА ЧАТА: бот / статус собеседника (вынесено из chat_screen.js) =====
import { db } from '../../api/supabase.js';
import { onPresenceChange, isUserOnline } from '../presence.js';
import { formatLastSeen } from './render_message.js';

export function initHeader({ chatId, chatType, currentUserId }) {
        if (chatType === 'bot') {
            const nameEl = document.getElementById('chat-peer-name');
            const avatarEl = document.getElementById('chat-peer-avatar');
            const statusEl = document.getElementById('chat-peer-status');
            if (nameEl) nameEl.innerHTML = 'Бо <span style="font-size:11px; font-weight:500; color:#4da3ff; background:rgba(0,122,255,0.15); padding:2px 6px; border-radius:6px; margin-left:6px; vertical-align:middle;">Ассистент</span>';
            if (avatarEl) {
                avatarEl.style.display = 'flex';
                avatarEl.style.background = 'var(--accent)';
                avatarEl.style.color = '#fff';
                avatarEl.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/><circle cx="7.5" cy="14.5" r="1.5"/><circle cx="16.5" cy="14.5" r="1.5"/></svg>';
                (async () => {
                    try {
                        const { data: botRow } = await db
                            .from('profiles')
                            .select('avatar_url')
                            .eq('id', chatId)
                            .maybeSingle();
                        if (botRow?.avatar_url) {
                            avatarEl.style.background = 'transparent';
                            avatarEl.innerHTML = `<img src="${botRow.avatar_url}" style="width:100%;height:100%;object-fit:cover;">`;
                        }
                    } catch (e) { console.warn('bot avatar error', e); }
                })();
            }
            if (statusEl) statusEl.innerHTML = '<span style="color:#43C98B;">в сети</span>';
        }

        // Статус собеседника в шапке (только для direct)
        if (chatType === 'direct') {
            (async () => {
                try {
                    const { data: peerRow } = await db
                        .from('chat_members')
                        .select('profile_id, profiles!inner(id, last_seen, first_name, last_name, username, avatar_url)')
                        .eq('chat_id', chatId)
                        .neq('profile_id', currentUserId)
                        .limit(1)
                        .maybeSingle();
                    const peer = peerRow?.profiles || null;
                    const peerId = peerRow?.profile_id;
                    const peerLastSeen = peer?.last_seen || null;
                    const statusEl = document.getElementById('chat-peer-status');
                    const nameEl = document.getElementById('chat-peer-name');
                    const avatarEl = document.getElementById('chat-peer-avatar');
                    if (peer) {
                        const fullName = [peer.first_name, peer.last_name].filter(Boolean).join(' ').trim();
                        const displayName = fullName || peer.username || 'Пользователь';
                        if (nameEl) nameEl.textContent = displayName;
                        if (avatarEl) {
                            if (peer.avatar_url) {
                                avatarEl.innerHTML = `<img src="${peer.avatar_url}" style="width:100%; height:100%; object-fit:cover;">`;
                            } else {
                                avatarEl.textContent = (displayName[0] || '?').toUpperCase();
                            }
                            avatarEl.style.display = 'flex';
                        }
                    }
                    if (statusEl && peerId) {
                        const render = () => {
                            if (isUserOnline(peerId)) statusEl.innerHTML = '<span style="color:#43C98B;">в сети</span>';
                            else if (peerLastSeen) statusEl.textContent = formatLastSeen(peerLastSeen);
                            else statusEl.textContent = '';
                        };
                        render();
                        onPresenceChange(render);
                    }
                } catch (e) { console.warn('peer status error', e); }
            })();
        }

        if (chatType === 'group') {
        (async () => {
            try {
                const { data: chat } = await db.from('chats').select('title, avatar_url, description').eq('id', chatId).maybeSingle();
                const { data: members } = await db.from('chat_members').select('profile_id').eq('chat_id', chatId);
                const nameEl = document.getElementById('chat-peer-name');
                const avatarEl = document.getElementById('chat-peer-avatar');
                const statusEl = document.getElementById('chat-peer-status');
                const title = chat?.title || 'Групповой чат';
                if (nameEl) nameEl.textContent = title;
                if (avatarEl) {
                    if (chat?.avatar_url) avatarEl.innerHTML = `<img src="${chat.avatar_url}" style="width:100%; height:100%; object-fit:cover;">`;
                    else avatarEl.textContent = (title[0] || 'Г').toUpperCase();
                    avatarEl.style.display = 'flex';
                }
                if (statusEl) {
                    const cnt = (members || []).length;
                    statusEl.textContent = chat?.description || (cnt ? `${cnt} участников` : '');
                }
            } catch (e) { console.warn('group header error', e); }
        })();
    }

    // Кнопки запроса / блокировки / выхода из группы
}
