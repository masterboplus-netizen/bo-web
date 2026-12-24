import { db } from '../api/supabase.js';
import { sendMessageToDB, fetchMessages, getOrCreateBotChat, BOT_ID, getCurrentUserId } from '../social/api.js';

let capsuleEl = null;
let botChatId = null;
let isExpanded = false;
let isOpen = false;
let pendingAction = null; // Для подтверждения удаления

export async function initAssistantCapsule() {
    if (capsuleEl) return;

    // botChatId больше не используется — личный диалог в assistant_messages

    capsuleEl = document.createElement('div');
    capsuleEl.id = 'assistant-capsule';
    capsuleEl.style.cssText = `
        position: fixed;
        left: 0;
        bottom: 90px;
        width: calc(100% - 120px);
        max-width: 400px;
        height: 60vh;
        background: var(--bg3);
        border: 1px solid var(--border);
        border-radius: 0 20px 20px 0;
        box-shadow: 4px 0 24px rgba(0,0,0,0.6);
        z-index: 200000;
        display: flex;
        flex-direction: column;
        transform: translateX(-100%);
        transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), width 0.3s, height 0.3s, bottom 0.3s, border-radius 0.3s;
        overflow: hidden;
    `;

    capsuleEl.innerHTML = `
        <div style="padding: 15px; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; background: var(--bg2);">
            <div style="display:flex;align-items:center;gap:8px;"><img src="https://ruomhtlvyqmaqhqqsfqn.supabase.co/storage/v1/object/public/avatars/avatar.png" alt="Бо" style="width:28px;height:28px;border-radius:50%;object-fit:cover;"><span style="font-weight: bold; font-size: 16px; color: var(--fg);">Бо</span></div>
            <div id="close-assistant" onclick="window.hideAssistant()" style="cursor: pointer; padding: 5px; color: var(--fg-dim);">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </div>
        </div>
        <div id="assistant-messages" style="flex: 1; overflow-y: auto; padding: 15px; display: flex; flex-direction: column; gap: 10px;"></div>
        <div style="padding: 10px; border-top: 1px solid var(--border); background: var(--bg2); display: flex; gap: 10px;">
            <input type="text" id="assistant-input" placeholder="Написать..." style="flex: 1; padding: 10px 15px; border-radius: 20px; border: 1px solid var(--border); background: var(--bg3); color: var(--fg); font-size: 14px; outline: none;">
            <button id="assistant-send" style="background: var(--accent); color: white; border: none; border-radius: 50%; width: 40px; height: 40px; display: flex; align-items: center; justify-content: center; cursor: pointer;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
            </button>
        </div>
    `;

    document.body.appendChild(capsuleEl);

    const input = document.getElementById('assistant-input');
    const sendBtn = document.getElementById('assistant-send');

    input.onfocus = () => expandAssistant();
    input.onblur = () => {
        setTimeout(() => {
            if (document.activeElement !== input && document.activeElement !== sendBtn) {
                collapseAssistant();
            }
        }, 100);
    };

    const sendText = async () => {
        const text = input.value.trim();
        if (!text) return;
        input.value = '';
        await sendMessage('user', text);
    };

    sendBtn.onclick = sendText;
    input.onkeydown = (e) => { if (e.key === 'Enter') sendText(); };
}

function expandAssistant() {
    if (!capsuleEl || isExpanded) return;
    isExpanded = true;
  isExpanded = true;
  capsuleEl.style.top = '0';
  capsuleEl.style.bottom = '0';
  capsuleEl.style.left = '0';
  capsuleEl.style.right = '0';
  capsuleEl.style.width = '100%';
  capsuleEl.style.maxWidth = '100%';
  capsuleEl.style.height = '100dvh';
  capsuleEl.style.borderRadius = '0';
  capsuleEl.style.zIndex = '9999';

    const nav = document.querySelector('nav');
    if (nav) nav.style.display = 'none';
    const capsuleWrapper = document.getElementById('floating-capsule-wrapper');
    if (capsuleWrapper) capsuleWrapper.style.display = 'none';
    const fab = document.querySelector('.nav-add-btn');
    if (fab) fab.style.display = 'none';

    history.pushState({ assistantOpen: true }, '');
}

function collapseAssistant() {
    if (!capsuleEl || !isExpanded) return;
    isExpanded = false;
    capsuleEl.style.width = 'calc(100% - 120px)';
    capsuleEl.style.maxWidth = '400px';
    capsuleEl.style.height = '60vh';
    capsuleEl.style.bottom = '90px';
    capsuleEl.style.borderRadius = '0 20px 20px 0';

    const nav = document.querySelector('nav');
    if (nav) nav.style.display = 'flex';
    const capsuleWrapper = document.getElementById('floating-capsule-wrapper');
    if (capsuleWrapper) capsuleWrapper.style.display = 'flex';
    const fab = document.querySelector('.nav-add-btn');
    if (fab) fab.style.display = 'flex';
}

export async function showAssistant() {
    if (!capsuleEl) await initAssistantCapsule();
    isOpen = true;
    capsuleEl.style.transform = 'translateX(0)';
    // botChatId не нужен
    await loadHistory();
}

export function hideAssistant() {
    if (!capsuleEl) return;
    isOpen = false;
    capsuleEl.style.transform = 'translateX(-100%)';
    collapseAssistant();
}

window.addEventListener('popstate', (e) => {
    if (capsuleEl && isExpanded) {
        if (document.activeElement && document.activeElement.blur) {
            document.activeElement.blur();
        }
        collapseAssistant();
    }
});

export function addMessage(role, text, buttons = null) {
    if (!capsuleEl) return;
    const container = document.getElementById('assistant-messages');
    if (!container) return;
    const msgDiv = document.createElement('div');
    const isUser = role === 'user';
    msgDiv.style.cssText = isUser
        ? 'align-self: flex-end; background: var(--accent); color: white; padding: 10px 14px; border-radius: 16px 16px 0 16px; max-width: 85%; font-size: 14px; word-wrap: break-word;'
        : 'align-self: flex-start; background: var(--bg2); color: var(--fg); padding: 10px 14px; border-radius: 16px 16px 16px 0; max-width: 85%; font-size: 14px; word-wrap: break-word; border: 1px solid var(--border);';
    msgDiv.textContent = text;
    container.appendChild(msgDiv);
    container.scrollTop = container.scrollHeight;
}

async function sendMessage(role, text, opts = {}) {
    addMessage(role, text);
    try {
        const uid = await getCurrentUserId();
        await db.from('assistant_messages').insert({
            user_id: uid,
            sender: role === 'user' ? 'user' : 'assistant',
            text
        });
        if (role !== 'user' && opts && opts.notify) {
            try {
                await db.from('notifications').insert({
                    user_id: uid,
                    type: 'assistant',
                    title: 'Бо',
                    body: text,
                    link: 'assistant'
                });
            } catch (e) { console.error('assistant notify:', e); }
        }
    } catch (e) { console.error('assistant save:', e); }
    if (role === 'user') {
        await processBrain(text);
    }
}

async function processBrain(text) {
    const container = document.getElementById('assistant-messages');
    const loadingDiv = document.createElement('div');
    loadingDiv.id = 'assistant-loading';
    loadingDiv.style.cssText = 'align-self: flex-start; color: var(--fg-dim); font-style: italic; padding: 10px; font-size: 14px;';
    loadingDiv.textContent = 'Бо думает...';
    container.appendChild(loadingDiv);
    container.scrollTop = container.scrollHeight;

    // Обработка подтверждения удаления (Да/Нет)
    if (pendingAction && (pendingAction.type === 'delete_object' || pendingAction.type === 'add_task' || pendingAction.type === 'add_purchase')) {
        const lower = text.toLowerCase().trim();
        if (lower === 'да' || lower === 'удали' || lower === 'подтверждаю' || lower === 'yes') {
            document.getElementById('assistant-loading')?.remove();
            try {
                const result = await window.MasterBossBrain.execute(
                    { status: 'ok', actions: [{ tool: 'delete_object', payload: { name: pendingAction.name, confirm: true } }] },
                    { tenant_id: 1, user_id: await getCurrentUserId() }
                );
                const msg = result.results?.[0]?.message || 'Готово';
                await sendMessage('bot', msg);
            } catch (e) {
                await sendMessage('bot', '❌ Ошибка удаления: ' + e.message);
            }
            pendingAction = null;
            return;
        } else if (lower === 'нет' || lower === 'отмена' || lower === 'no') {
            document.getElementById('assistant-loading')?.remove();
            await sendMessage('bot', 'Удаление отменено.');
            pendingAction = null;
            return;
        }
    }

    try {
        if (window.MasterBossBrain && window.MasterBossBrain.handle) {
            let historyData = [];
            if (true) {
                const uid_hist = await getCurrentUserId();
                    const { data } = await db.from('assistant_messages').select('sender, text').eq('user_id', uid_hist).order('created_at', { ascending: false }).limit(10);
                if (data) {
                    const currentUserId = await getCurrentUserId();
                    historyData = data.reverse().map(m => ({ role: m.sender === 'user' ? 'user' : 'assistant', text: m.text }));
                }
            }
            
            const currentUserId = await getCurrentUserId();
            const result = await window.MasterBossBrain.handle(text, { tenant_id: 1, user_id: currentUserId, history: historyData });
            document.getElementById('assistant-loading')?.remove();

            let botReply = '';
            
            if (result.status === 'error') {
                botReply = '❌ Ошибка: ' + (result.errors ? result.errors.join(', ') : 'Неизвестная ошибка');
            } else if (result.results && result.results.length > 0) {
          const pendingAny = result.results.find(r => r.status === 'pending');
          if (pendingAny) {
            pendingAction = pendingAny;
            botReply = pendingAny.message || 'Подтвердите действие.';
            if (window.renderPendingButtons) window.renderPendingButtons(pendingAny);
            window.pendingConfirm = async (choice) => {
              const isClarify = pendingAction.type === 'clarify_object';
              let tool = pendingAction.original_tool || pendingAction.type;
              let payload = { ...(pendingAction.payload || pendingAction), confirm: true };
              if (isClarify) {
                if (choice === 'cancel') { pendingAction = null; await sendMessage('bot', 'Отменено.'); return; }
                if (choice === 'no_object') { payload.object_id = null; payload.object_name = null; }
                else if (choice && choice.object_id) { payload.object_id = choice.object_id; payload.object_name = choice.object_name || null; }
                else { pendingAction = null; await sendMessage('bot', 'Не понял выбор.'); return; }
                tool = 'add_task';
              } else if (choice === false) {
                pendingAction = null; await sendMessage('bot', 'Отменено.'); return;
              }
              const res = await window.MasterBossBrain.execute(
                { status: 'ok', actions: [{ tool, payload }] },
                { tenant_id: 1, user_id: await getCurrentUserId() }
              );
              const msg = res.results?.[0]?.message || 'Готово';
              await sendMessage('bot', msg);
              pendingAction = null;
            };
            botReply = result.results.map(r => r.status === 'ok' ? '✅ ' + r.message : '⚠️ ' + r.message).join('\n');
          }
            } else {
                botReply = '🤖 Мозг не вернул действий';
            }

            await sendMessage('bot', botReply);
        } else {
            document.getElementById('assistant-loading')?.remove();
            await sendMessage('bot', '❌ Мозг не загружен');
        }
    } catch (e) {
        document.getElementById('assistant-loading')?.remove();
        await sendMessage('bot', '❌ Ошибка связи: ' + e.message);
    }
}

async function loadHistory() {
    try {
        const uid = await getCurrentUserId();
        console.log('BO uid:', uid);
        const { data } = await db.from('assistant_messages').select('sender, text').eq('user_id', uid).order('created_at', { ascending: true });
        const container = document.getElementById('assistant-messages');
        if (!container) return;
        container.innerHTML = '';

        if (!data || data.length === 0) {
            addMessage('bot', 'Привет! Я Бо. Чем могу помочь?');
            await db.from('assistant_messages').insert({ user_id: uid, sender: 'assistant', text: 'Привет! Я Бо. Чем могу помочь?' });
        } else {
            data.forEach(msg => {
                addMessage(msg.sender === 'user' ? 'user' : 'bot', msg.text);
            });
        }
    } catch (e) {
        console.error('Ошибка загрузки истории:', e);
    }
}

window.openAssistantWithText = async (text) => {
    await showAssistant();
    await sendMessage('user', text);
};

window.openAssistant = async () => {
    if (isOpen) {
        hideAssistant();
    } else {
        await showAssistant();
    }
};

window.hideAssistant = hideAssistant;
window.showAssistant = showAssistant;


// Привязка FAB "+" к созданию задачи (если ещё не привязана)
document.addEventListener('click', (e) => {
  if (e.target.closest('.nav-add-btn')) {
    if (typeof window.openNewTask === 'function') window.openNewTask();
  }
});


// Кнопки подтверждения для pending (Да / Нет)
window.renderPendingButtons = function(pending) {
  const container = document.getElementById('assistant-messages');
  if (!container) return;
  const wrap = document.createElement('div');
  wrap.style.cssText = 'display:flex; flex-wrap:wrap; gap:8px; margin:8px 0;';
  const makeBtn = (label, onClick, primary) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = primary
      ? 'padding:8px 16px; border-radius:10px; border:none; background:var(--accent); color:#fff; cursor:pointer; font-size:14px;'
      : 'padding:8px 16px; border-radius:10px; border:1px solid var(--bg3); background:var(--bg2); color:var(--fg); cursor:pointer; font-size:14px;';
    b.onclick = async () => { wrap.remove(); if (window.pendingConfirm) await window.pendingConfirm(onClick); };
    return b;
  };
  if (pending.type === 'clarify_object') {
    (pending.options || []).forEach(opt => wrap.appendChild(makeBtn(opt.name, { object_id: opt.id, object_name: opt.name }, false)));
    wrap.appendChild(makeBtn('Без объекта', 'no_object', true));
    wrap.appendChild(makeBtn('Отмена', 'cancel', false));
  } else {
    wrap.appendChild(makeBtn('Да', true, true));
    wrap.appendChild(makeBtn('Нет', false, false));
  }
  container.appendChild(wrap);
  container.scrollTop = container.scrollHeight;
};
