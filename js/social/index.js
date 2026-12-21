// js/social/index.js
import { renderUI } from './ui.js';

export function renderSocialScreen() {
    if (window.resetAppContentStyles) window.resetAppContentStyles();
    const container = document.getElementById('app-content');
    if (container) {
        renderUI(container);
    } else {
        console.error('[Social] Контейнер #content не найден');
    }
}

if (typeof window !== 'undefined') window.renderSocialScreen = renderSocialScreen;


// Открыть профиль пользователя (отдельный экран, шапка/навигация остаются)
window.openUserProfile = async function(userId) {
    if (window.resetCurrentChat) window.resetCurrentChat();
    if (window.resetAppContentStyles) window.resetAppContentStyles();
    const container = document.getElementById('app-content');
    if (!container) return;
    container.innerHTML = '';
    try {
        const mod = await import('./user_profile.js');
        if (mod && mod.renderUserProfile) {
            mod.renderUserProfile(container, userId, { onBack: () => window.renderSocialScreen() });
        }
    } catch (e) {
        container.innerHTML = `<div style="padding:20px; color:#ff453a;">Ошибка профиля: ${e.message}</div>`;
    }
};


// Открыть профиль собеседника из чата (по chatId)
window.openPeerProfile = async function(chatId) {
    if (!chatId) return;
    console.log('openPeerProfile called', chatId);
    try {
        const { db } = await import('../api/supabase.js');
        const { getCurrentUserId, BOT_ID } = await import('./api.js');
        const me = await getCurrentUserId();
        // тип чата
        const { data: chat } = await db.from('chats').select('type').eq('id', chatId).maybeSingle();
        if (!chat) return;
        if (chat.type === 'bot') {
            if (typeof window.openUserProfile === 'function') window.openUserProfile(BOT_ID);
            return;
        }
        if (chat.type === 'group') {
            import('./group_profile.js').then(m => { if (m && m.openGroupProfile) m.openGroupProfile(chatId); }).catch(e => { alert('group_profile import error: ' + e.message); });
            return;
        }
        if (chat.type === 'direct') {
            const { data: peer } = await db.from('chat_members').select('profile_id').eq('chat_id', chatId).neq('profile_id', me).limit(1).maybeSingle();
            if (peer?.profile_id && typeof window.openUserProfile === 'function') window.openUserProfile(peer.profile_id);
        }
    } catch (e) { console.warn('openPeerProfile error', e); }
};
