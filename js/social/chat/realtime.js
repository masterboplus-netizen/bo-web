// ===== REALTIME-ПОДПИСКА ЧАТА (вынесено из chat_screen.js) =====
import { db } from '../../api/supabase.js';
import { unhideChat } from '../api.js';
import { renderMessageHtml } from './render_message.js';
import { markChatRead } from '../../notifications/api.js';
import { updateAllBadges } from '../../notifications/ui.js';

export function initRealtime({ chatId, currentUserId, history }) {
    let currentChannel = null;
        window.__chatChannel = currentChannel = db.channel('realtime-messages-' + chatId + '-' + Date.now())
            .on('postgres_changes', {
                event: 'INSERT',
                schema: 'public',
                table: 'messages',
                filter: `chat_id=eq.${chatId}`
            }, async (payload) => {
                const newMsg = payload.new;
                try { await markChatRead(chatId); updateAllBadges(); } catch (e) {}
                const isUser = newMsg.sender_id === currentUserId;
                document.getElementById('chat-no-messages')?.remove();
                unhideChat(chatId).catch(() => {});
                const wrap = document.createElement('div');
                wrap.innerHTML = renderMessageHtml(newMsg);
                if (wrap.firstElementChild) {
                    if (newMsg.id) wrap.firstElementChild.setAttribute('data-msg-id', newMsg.id);
                    if (!newMsg.id || !history.querySelector('[data-msg-id="' + newMsg.id + '"]')) {
                        history.appendChild(wrap.firstElementChild);
                    }
                }
                history.scrollTop = history.scrollHeight;
            })
            .subscribe();


    return currentChannel;
}
