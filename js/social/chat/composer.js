// ===== КОМПОЗЕР ЧАТА (вынесено из chat_screen.js) =====
import { sendMessageToDB, BOT_ID } from '../api.js';
import { db } from '../../api/supabase.js';
import { renderMessageHtml } from './render_message.js';
import { openEmojiPanel } from './emoji_panel.js';
import { openAttachSheet } from './attach.js';
import { MasterBossBrain } from '../../brain/index.js';

export function initComposer({ chatId, currentUserId, isBotChat, chatType, botMode }) {
        const history = document.getElementById('social-chat-history');
        const input = document.getElementById('social-chat-input');
        if (input) input.addEventListener('focus', () => { try { const _cap = document.getElementById('floating-capsule-wrapper'); if (_cap) _cap.style.display = 'none'; } catch (e) {} });
        const btn = document.getElementById('social-chat-send');
        const attachBtn = document.getElementById('social-chat-attach');
        if (attachBtn) attachBtn.onclick = () => openAttachSheet(chatId, currentUserId, history);
            const emojiBtn = document.getElementById('emoji-btn');
            if (emojiBtn) emojiBtn.onclick = () => openEmojiPanel(chatId, currentUserId, history, input);
        if (history) history.scrollTop = history.scrollHeight;


    if (btn) btn.addEventListener('mousedown', (e) => e.preventDefault());
    // send handler moved to delegated global listener

}
async function __socialSendHandler(e) {

            const text = input.value.trim();
            if (!text) return;
            document.getElementById('chat-no-messages')?.remove();
            try {
                await sendMessageToDB(chatId, currentUserId, text);
                input.value = '';
            } catch (e) { console.error('send error:', e); try { const _h = document.getElementById('social-chat-history'); if (_h) { const _d = document.createElement('div'); _d.style.cssText = 'align-self:flex-start;color:#ff6b6b;font-size:13px;padding:4px 0;'; _d.textContent = 'Не отправлено: ' + (e && e.message ? e.message : e); _h.appendChild(_d); _h.scrollTop = _h.scrollHeight; } } catch(_) {} return; }

            if (!isBotChat) {
                if (chatType !== 'group') return;
                const _mode = botMode || 'mention';
                if (_mode === 'off') return;
                if (_mode === 'mention') {
                    const _mention = /(^|\s)@?бо(\s|[,.!?]|$)/i.test(text || '');
                    if (!_mention) return;
                }
            }

            const loadingDiv = document.createElement('div');
            loadingDiv.id = 'chat-loading';
            loadingDiv.style.cssText = 'align-self: flex-start; color: var(--fg-dim); font-style: italic; padding: 10px;';
            loadingDiv.textContent = 'Бо думает...';
            history.appendChild(loadingDiv);
            history.scrollTop = history.scrollHeight;

            let botResponse = '';
            let result = null;
            try {
                const historyData = await db.from('messages')
                    .select('sender_id, text')
                    .eq('chat_id', chatId)
                    .order('created_at', { ascending: false })
                    .limit(10);

                const historyForBrain = historyData.data.reverse().map(m => ({
                    role: m.sender_id === currentUserId ? 'user' : 'assistant',
                    text: m.text
                }));

                result = await MasterBossBrain.handle(text, {
                    tenant_id: 1,
                    object_id: 1,
                    room_id: 5,
                    history: historyForBrain
                });
                document.getElementById('chat-loading')?.remove();

                if (result.status === 'error') {
                    botResponse = '⚠️ Ошибка: ' + (result.errors ? result.errors.join(', ') : 'Неизвестная ошибка');
                } else if (result.results && result.results.length > 0) {
                    botResponse = result.results.map(r => r.status === 'ok' ? '✅ ' + r.message : '⚠️ ' + r.message).join('<br>');
                } else {
                    botResponse = '🤔 Мозг не вернул действий.';
                }
            } catch (e) {
                document.getElementById('chat-loading')?.remove();
                botResponse = '❌ Ошибка связи с мозгом: ' + e.message;
            }

            if (result.results && result.results.some(r => r.is_navigation)) {
                setTimeout(() => {
                    if (window.closeChat) window.closeChat();
                }, 500);
            }

            await sendMessageToDB(chatId, BOT_ID, botResponse);
        
}

// Делегированный обработчик: работает независимо от перерисовок чата
if (!window.__socialSendDelegated) {
  window.__socialSendDelegated = true;
  const _isSendTarget = (t) => t && (t.closest ? !!t.closest('#social-chat-send') : false);
  document.addEventListener('click', (e) => {
    if (_isSendTarget(e.target)) { e.preventDefault(); window.__socialSendHandler(e); }
  });
  document.addEventListener('touchend', (e) => {
    if (_isSendTarget(e.target)) { e.preventDefault(); window.__socialSendHandler(e); }
  }, { passive: false });
}
window.__socialSendHandler = __socialSendHandler;
