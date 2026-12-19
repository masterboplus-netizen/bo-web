import { db } from '../api/supabase.js';
import { fetchMessages, sendMessageToDB, BOT_ID, getCurrentUserId, acceptChatRequest, declineChatRequest, blockUser, unblockUser, leaveGroup, hideChat, unhideChat, getChatRequestStatus, isBlockedInDirect, pinChat, unpinChat, clearHistory } from './api.js';
import { markChatRead } from '../notifications/api.js';
import { updateAllBadges } from '../notifications/ui.js';
import { MasterBossBrain } from '../brain/index.js';
import { onPresenceChange, isUserOnline } from './presence.js';
import { uploadChatImage, uploadChatVideo, uploadChatFile, buildObjectCard, buildTaskCard } from '../api/chat_attachments.js';
import { fetchStickers } from './stickers.js';

let currentChannel = null;



function openAttachSheet(chatId, currentUserId, history) {
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed; inset:0; z-index:99999; background:rgba(0,0,0,0.7); display:flex; align-items:flex-end; justify-content:center;';
    overlay.innerHTML = `
      <div style="width:100%; max-width:560px; background:var(--bg2); color:var(--fg); border-radius:20px 20px 0 0; border:1px solid var(--bg3); border-bottom:none; padding:16px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
          <div style="font-size:17px; font-weight:700;">Отправить</div>
          <button id="attach-close" style="background:none; border:none; color:var(--fg-dim); font-size:22px; cursor:pointer;">×</button>
        </div>
        <div style="display:flex; gap:10px;">
          <button data-attach="image" style="flex:1; padding:14px; background:var(--bg3); color:var(--fg); border:none; border-radius:12px; font-size:14px; cursor:pointer;">📷 Фото</button>
          <button data-attach="video" style="flex:1; padding:14px; background:var(--bg3); color:var(--fg); border:none; border-radius:12px; font-size:14px; cursor:pointer;">🎥 Видео</button>
          <button data-attach="file" style="flex:1; padding:14px; background:var(--bg3); color:var(--fg); border:none; border-radius:12px; font-size:14px; cursor:pointer;">📄 Документ</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.querySelector('#attach-close').onclick = () => overlay.remove();
    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });

    overlay.querySelectorAll('[data-attach]').forEach(b => {
        b.onclick = () => {
            const type = b.getAttribute('data-attach');
            overlay.remove();
            const fileInput = document.createElement('input');
            fileInput.type = 'file';
            fileInput.accept = type === 'image' ? 'image/*' : type === 'video' ? 'video/*' : '.pdf,.doc,.docx,.xls,.xlsx,.txt,.zip,.rar';
            fileInput.onchange = async () => {
                const file = fileInput.files?.[0];
                if (!file) return;
                try {
                    let attachment;
                    if (type === 'image') {
                        const url = await uploadChatImage(file, chatId);
                        attachment = { type: 'image', url, meta: { name: file.name, size: file.size } };
                    } else if (type === 'video') {
                        const url = await uploadChatVideo(file, chatId);
                        attachment = { type: 'video', url, meta: { name: file.name, size: file.size } };
                    } else {
                        const url = await uploadChatFile(file, chatId);
                        attachment = { type: 'file', url, meta: { name: file.name, size: file.size, mime: file.type } };
                    }
                    await sendMessageToDB(chatId, currentUserId, '', attachment);
                    const wrap = document.createElement('div');
                    wrap.innerHTML = renderMessageHtml({ sender_id: currentUserId, attachment_type: attachment.type, attachment_url: attachment.url, attachment_meta: JSON.stringify(attachment.meta) });
                    if (wrap.firstElementChild) history.appendChild(wrap.firstElementChild);
                    history.scrollTop = history.scrollHeight;
                } catch (e) {
                    alert('Ошибка загрузки: ' + e.message);
                }
            };
            fileInput.click();
        };
    });
}

function renderMessageHtml(msg) {
    const isUser = msg.sender_id === window.__chatCurrentUserId;
    const style = isUser
        ? 'align-self: flex-end; background: var(--accent); color: white; padding: 10px 14px; border-radius: 16px 16px 0 16px; max-width: 80%; word-wrap: break-word;'
        : 'align-self: flex-start; background: var(--bg3); color: var(--fg); padding: 10px 14px; border-radius: 16px 16px 16px 0; max-width: 80%; word-wrap: break-word;';

    if (msg.attachment_type === 'sticker' && msg.attachment_url) {
        return `<div style="padding:4px;"><img src="${msg.attachment_url}" style="width:120px; max-width:40vw; display:block;"></div>`;
    }
    if (msg.attachment_type === 'image' && msg.attachment_url) {
        return `<div style="${style}; padding: 6px;"><img src="${msg.attachment_url}" style="max-width: 220px; border-radius: 10px; display:block; cursor:pointer;" onclick="window.open('${msg.attachment_url}','_blank')"></div>`;
    }
    if (msg.attachment_type === 'video' && msg.attachment_url) {
        return `<div style="${style}; padding: 6px;"><video src="${msg.attachment_url}" controls style="max-width: 220px; border-radius: 10px; display:block;"></video></div>`;
    }
    if (msg.attachment_type === 'file' && msg.attachment_url) {
        const meta = typeof msg.attachment_meta === 'string' ? JSON.parse(msg.attachment_meta) : (msg.attachment_meta || {});
        const size = meta.size ? (meta.size > 1048576 ? (meta.size/1048576).toFixed(1)+' МБ' : Math.round(meta.size/1024)+' КБ') : '';
        return `<div style="${style}; cursor:pointer;" onclick="window.open('${msg.attachment_url}','_blank')"><div style="font-size:12px; opacity:.75; margin-bottom:2px;">📄 Файл</div><div style="font-weight:600;">${meta.name || 'файл'}${size ? ' · ' + size : ''}</div></div>`;
    }
    if (msg.attachment_type === 'object' || msg.attachment_type === 'task') {
        const meta = typeof msg.attachment_meta === 'string' ? JSON.parse(msg.attachment_meta) : (msg.attachment_meta || {});
        const title = msg.attachment_type === 'object' ? (meta.name || 'Объект') : (meta.title || 'Задача');
        const icon = msg.attachment_type === 'object' ? '🏠' : '📋';
        const metaJson = JSON.stringify(meta).replace(/"/g, '&quot;');
        return `<div style="${style}; cursor:pointer;" onclick="window.openAttachment('${msg.attachment_type}', '${metaJson}')"><div style="font-size:12px; opacity:.75; margin-bottom:2px;">${icon} ${msg.attachment_type === 'object' ? 'Объект' : 'Задача'}</div><div style="font-weight:600;">${title}</div></div>`;
    }
    return `<div style="${style}">${msg.text || ''}</div>`;
}

function formatLastSeen(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    const diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return 'был(а) только что';
    if (diff < 3600) return `был(а) ${Math.floor(diff/60)} мин назад`;
    if (diff < 86400) return `был(а) ${Math.floor(diff/3600)} ч назад`;
    return `был(а) ${d.toLocaleDateString('ru-RU')}`;
}


// ===== ПАНЕЛЬ ЭМОДЗИ / СТИКЕРОВ (как в ТГ) =====
const EMOJI_LIST = ['😀','😂','😊','😍','😎','🤔','😢','😡','👍','👎','👌','🙏','🔥','❤️','🎉','✅','❌','💪','🤝','🙂','😉','😅','🤣','😘','🥰','😇','🤗','🤩','😴','🤤','😜','🤪','🧐','🤓','😏','😒','😞','😔','😟','😕','🙁','😣','😖','😫','😩','🥺','😤','😠','😱','😨','😰','😥','😓','🤗','🤭','🤫','🤥','😶','😐','😑','😬','🙄','😯','😦','😧','😮','😲','🥱','😴','🤯','🤠','🥳','😎','🤓','🧐'];
let emojiPanelEl = null;
let emojiPanelTab = 'emoji';

function closeEmojiPanel() {
    if (emojiPanelEl) { emojiPanelEl.remove(); emojiPanelEl = null; } const _eb = document.getElementById('emoji-btn'); if (_eb) _eb.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>';
}

async function openEmojiPanel(chatId, currentUserId, history, input) {
    if (emojiPanelEl) { closeEmojiPanel(); try { input.focus(); } catch (e) {} return; }
    try { const _cap = document.getElementById('floating-capsule-wrapper'); if (_cap) _cap.style.display = 'none'; } catch (e) {}
    try { input.blur(); } catch (e) {}

    const panel = document.createElement('div');
    panel.id = 'emoji-panel';
    panel.style.cssText = 'width:100%; box-sizing:border-box; background:#ffffff; color:#111; border-top:1px solid #ddd; padding:10px 12px 14px 12px; max-height:35vh; overflow-y:auto; flex:none;';
    emojiPanelEl = panel;

    panel.innerHTML = `
        <div style="display:flex; justify-content:center; margin-bottom:10px;">
            <div style="display:flex; background:#e9e9ee; border-radius:999px; padding:4px; gap:4px;">
                <button id="ep-tab-emoji" style="border:none; border-radius:999px; padding:6px 16px; font-size:13px; cursor:pointer; background:var(--accent); color:#fff;">Эмодзи</button>
                <button id="ep-tab-stickers" style="border:none; border-radius:999px; padding:6px 16px; font-size:13px; cursor:pointer; background:transparent; color:var(--fg);">Стикеры</button>
            </div>
        </div>
        <div id="ep-content"></div>`;

    const host = document.getElementById('emoji-panel-host');
    if (host) { host.appendChild(panel); } else { document.body.appendChild(panel); }

    const _eb = document.getElementById('emoji-btn'); if (_eb) _eb.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="6" y1="9" x2="6.01" y2="9"/><line x1="10" y1="9" x2="10.01" y2="9"/><line x1="14" y1="9" x2="14.01" y2="9"/><line x1="18" y1="9" x2="18.01" y2="9"/><line x1="6" y1="13" x2="6.01" y2="13"/><line x1="10" y1="13" x2="10.01" y2="13"/><line x1="14" y1="13" x2="14.01" y2="13"/><line x1="18" y1="13" x2="18.01" y2="13"/><line x1="8" y1="17" x2="16" y2="17"/></svg>';
    const content = panel.querySelector('#ep-content');
    const tabEmoji = panel.querySelector('#ep-tab-emoji');
    const tabStickers = panel.querySelector('#ep-tab-stickers');

    function setTab(tab) {
        emojiPanelTab = tab;
        tabEmoji.style.background = tab === 'emoji' ? 'var(--accent)' : 'transparent';
        tabEmoji.style.color = tab === 'emoji' ? '#fff' : '#333';
        tabStickers.style.background = tab === 'stickers' ? 'var(--accent)' : 'transparent';
        tabStickers.style.color = tab === 'stickers' ? '#fff' : '#333';
        renderContent();
    }

    function renderContent() {
        if (emojiPanelTab === 'emoji') {
            content.innerHTML = `<div style="display:grid; grid-template-columns:repeat(8, 1fr); gap:4px;">
                ${EMOJI_LIST.map(e => `<button class="ep-emoji" data-e="${e}" style="background:transparent; border:none; font-size:24px; padding:4px; cursor:pointer;">${e}</button>`).join('')}
            </div>`;
            content.querySelectorAll('.ep-emoji').forEach(b => {
                b.onclick = () => {
                    input.value += b.getAttribute('data-e');
                    input.dispatchEvent(new Event('input'));
                };
            });
        } else {
            content.innerHTML = '<div style="color:var(--fg-dim); font-size:13px; text-align:center; padding:20px;">Загрузка стикеров...</div>';
            fetchStickers().then(list => {
                if (!list.length) {
                    content.innerHTML = '<div style="color:var(--fg-dim); font-size:13px; text-align:center; padding:20px;">Стикеры скоро</div>';
                    return;
                }
                content.innerHTML = `<div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:8px;">
                    ${list.map(st => `<button class="ep-sticker" data-url="${st.url}" data-name="${st.name}" data-pack="${st.pack_id}" style="background:transparent; border:none; padding:4px; cursor:pointer;"><img src="${st.url}" style="width:100%; max-width:90px; display:block; margin:0 auto;"></button>`).join('')}
                </div>`;
                content.querySelectorAll('.ep-sticker').forEach(b => {
                    b.onclick = async () => {
                        const url = b.getAttribute('data-url');
                        const name = b.getAttribute('data-name');
                        const pack_id = b.getAttribute('data-pack');
                        closeEmojiPanel();
                        try {
                            await sendMessageToDB(chatId, currentUserId, '', { type: 'sticker', url, meta: { name, pack_id } });
                            const wrap = document.createElement('div');
                            wrap.innerHTML = renderMessageHtml({ sender_id: currentUserId, attachment_type: 'sticker', attachment_url: url, attachment_meta: JSON.stringify({ name, pack_id }) });
                            if (wrap.firstElementChild) history.appendChild(wrap.firstElementChild);
                            history.scrollTop = history.scrollHeight;
                        } catch (e) { alert('Ошибка: ' + e.message); }
                    };
                });
            });
        }
    }

    tabEmoji.onclick = () => setTab('emoji');
    tabStickers.onclick = () => setTab('stickers');
    setTab('emoji');

    // Закрытие панели при фокусе на поле ввода (появится системная клавиатура)
    
    // Закрытие по клику вне панели
    
}

export async function renderChatScreen(container, chatId, ctx = {}) {
    try { const _cap = document.getElementById('floating-capsule-wrapper'); if (_cap) _cap.style.display = ''; } catch (e) {}
    try { const _nav = document.querySelector('nav'); if (_nav) _nav.style.display = 'none'; } catch (e) {}
    container.innerHTML = '<div style="padding: 20px; color: var(--fg-dim); text-align: center;">Загрузка...</div>';

    const currentUserId = await getCurrentUserId();
    window.__chatCurrentUserId = currentUserId;
    let myPinnedAt = null;
    try {
        const { data: myCm } = await db.from('chat_members').select('pinned_at').eq('chat_id', chatId).eq('profile_id', currentUserId).maybeSingle();
        myPinnedAt = myCm?.pinned_at || null;
    } catch (e) {}

    if (currentChannel) {
        currentChannel.unsubscribe();
        currentChannel = null;
    }

    try {
        const { data: chatInfo } = await db.from('chats').select('type, title').eq('id', chatId).single();
        const chatType = chatInfo?.type || 'direct';
        const isBotChat = chatType === 'bot';
        const title = isBotChat ? 'Бо'
            : chatType === 'group' ? (chatInfo?.title || 'Групповой чат')
            : 'Личный чат';

        const messages = await fetchMessages(chatId);
        let chatRequestState = null;
        let blockedInDirect = false;
        if (chatType === 'direct') {
            try { chatRequestState = await getChatRequestStatus(chatId); } catch (e) {}
            try { blockedInDirect = await isBlockedInDirect(chatId); } catch (e) {}
        }
        const appContent = document.getElementById('app-content');
        if (appContent) {
            appContent.style.padding = '0';
            appContent.style.overflow = 'hidden';
            appContent.style.display = 'flex';
            appContent.style.flexDirection = 'column';
            appContent.style.boxSizing = 'border-box';
            // flex-grow остаётся 1 — #app-content занимает всё пространство между шапкой и низом,
            // а padding-bottom 90px уводит чат из-под навигации
            appContent.style.flexGrow = '1';
            appContent.style.flexShrink = '1';
            appContent.style.flexBasis = 'auto';
            appContent.style.height = '';
            appContent.style.minHeight = '0';
            appContent.style.maxHeight = '';
            }

        let html = `<div id="chat-root" style="display: flex; flex-direction: column; flex: 1; min-height: 0; background: var(--bg); overflow: hidden;">
            <div style="padding: 15px; border-bottom: 1px solid var(--border); background: var(--bg2); display: flex; align-items: center; gap: 10px; padding-top: 25px;">
                <div onclick="window.closeChat()" style="cursor: pointer; padding: 5px;"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--fg)" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg></div>
                    <div id="chat-peer-avatar" onclick="window.openPeerProfile('${chatId}')" style="width:36px; height:36px; border-radius:50%; background:var(--bg3); display:none; align-items:center; justify-content:center; overflow:hidden; flex-shrink:0; font-size:14px; color:var(--fg); font-weight:600; cursor:pointer;"></div>
                    <div style="flex: 1; min-width:0;">
                        <div id="chat-peer-name" onclick="window.openPeerProfile('${chatId}')" style="font-weight: bold; font-size: 16px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; cursor:pointer;">${title}</div>
                        <div id="chat-peer-status" style="font-size:12px; color:var(--fg-dim);"></div>
                    </div>
                    <div id="chat-menu-btn" style="cursor:pointer; padding:5px 8px; color:var(--fg); font-size:20px; line-height:1;">⋮</div>
            </div>
            <div id="social-chat-history" style="flex: 1; min-height: 0; overflow-y: auto; padding: 15px 15px 15px 15px; display: flex; flex-direction: column; gap: 10px;">`;
        if (messages.length === 0) {
            html += '<div id="chat-no-messages" style="text-align: center; color: var(--fg-dim); font-size: 13px; margin-top: 20px;">Нет сообщений</div>';
        } else {
            messages.forEach(msg => {
                html += renderMessageHtml(msg);
            });
        }
        html += `</div>`;

        const isPendingForMe = chatRequestState && chatRequestState.to_user === currentUserId && chatRequestState.status === 'pending';
        if (chatType === 'direct' && isPendingForMe) {
            html += `
            <div style="padding: 12px 15px 100px 15px; border-top: 1px solid var(--border); background: var(--bg2); display: flex; gap: 10px; align-items: center; flex: none;">
                <button id="accept-request" style="flex:1; padding:12px; border-radius:12px; background:#2ecc71; color:#fff; border:none; font-weight:600; cursor:pointer;">Принять</button>
                <button id="block-request" style="flex:1; padding:12px; border-radius:12px; background:#e74c3c; color:#fff; border:none; font-weight:600; cursor:pointer;">Заблокировать</button>
            </div>`;
        } else if (chatType === 'direct' && blockedInDirect) {
            html += `
            <div style="padding: 12px 15px 100px 15px; border-top: 1px solid var(--border); background: var(--bg2); text-align:center; color:var(--fg-dim); flex-shrink: 0;">
                Вы заблокированы этим пользователем
            </div>`;
        } else if (chatType === 'direct' && chatRequestState && chatRequestState.to_user === currentUserId && chatRequestState.status === 'blocked') {
            html += `
            <div style="padding: 12px 15px 100px 15px; border-top: 1px solid var(--border); background: var(--bg2); text-align:center; color:var(--fg-dim); flex-shrink: 0;">
                <div style="flex:1; color:var(--fg-dim);">Вы заблокировали пользователя</div>
                
            </div>`;
        } else {
            html += `
            <div style="padding: 10px 15px 10px 15px; border-top: 1px solid var(--border); background: var(--bg2); display: flex; gap: 10px; align-items: center; flex-shrink: 0;">
                <button id="emoji-btn" type="button" title="Эмодзи" style="background:var(--bg3); color:var(--fg); border:none; border-radius:50%; width:40px; height:40px; display:flex; align-items:center; justify-content:center; cursor:pointer; flex-shrink:0;">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>
                </button>
                <input type="text" id="social-chat-input" placeholder="Написать..." style="flex: 1; padding: 12px 16px; border-radius: 20px; border: 1px solid var(--border); background: var(--bg3); color: var(--fg); font-size: 15px; outline: none;">
                <button id="social-chat-attach" style="background:var(--bg3); color:var(--fg); border:none; border-radius:50%; width:40px; height:40px; display:flex; align-items:center; justify-content:center; cursor:pointer; flex-shrink:0;">📎</button>
                <button id="social-chat-send" style="background: var(--accent); color: white; border: none; border-radius: 50%; width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; cursor: pointer;">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
                </button>
                
            </div>
            <div id="emoji-panel-host" style="width:100%; flex:none;"></div>`;
        }

        if (chatType === 'group') {
            html += `
            <div style="padding: 12px 15px 100px 15px; border-top: 1px solid var(--border); background: var(--bg2); text-align:center; flex-shrink:0;">
                <button id="leave-group-btn" style="padding:10px 14px; border-radius:12px; background:var(--bg3); color:#e74c3c; border:none; cursor:pointer;">Выйти из группы</button>
            </div>`;
        }

        html += `</div>`;

        container.innerHTML = html;
    try {
        const _histEl = document.getElementById('social-chat-history');
        if (_histEl) {
            _histEl.addEventListener('click', () => {
                try { const _inp = document.getElementById('social-chat-input'); if (_inp) _inp.blur(); } catch (e) {}
                closeEmojiPanel();
                try { const _cap = document.getElementById('floating-capsule-wrapper'); if (_cap) _cap.style.display = ''; } catch (e) {}
            });
        }
    } catch (e) {}

    try {
        const vv = window.visualViewport;
        const _applyVH = () => { if (_chatRoot && vv) _chatRoot.style.height = vv.height + 'px'; };
        if (vv) {
            vv.addEventListener('resize', _applyVH);
            vv.addEventListener('scroll', _applyVH);
            _applyVH();
            window.__chatVvCleanup = () => { vv.removeEventListener('resize', _applyVH); vv.removeEventListener('scroll', _applyVH); };
        }
    } catch (e) {}

        try { await markChatRead(chatId); updateAllBadges(); } catch (e) {}

        // Шапка для бота (svg-робот + Бо + "ассистент")
        if (chatType === 'bot') {
            const nameEl = document.getElementById('chat-peer-name');
            const avatarEl = document.getElementById('chat-peer-avatar');
            const statusEl = document.getElementById('chat-peer-status');
            if (nameEl) nameEl.innerHTML = 'Бо <span style="font-size:11px; font-weight:500; color:#4da3ff; background:rgba(0,122,255,0.15); padding:2px 6px; border-radius:6px; margin-left:6px; vertical-align:middle;">Ассистент</span>';
            if (avatarEl) {
                avatarEl.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/><circle cx="7.5" cy="14.5" r="1.5"/><circle cx="16.5" cy="14.5" r="1.5"/></svg>';
                avatarEl.style.display = 'flex';
                avatarEl.style.background = 'var(--accent)';
                avatarEl.style.color = '#fff';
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

        const history = document.getElementById('social-chat-history');
        const input = document.getElementById('social-chat-input');
        if (input) input.addEventListener('focus', () => { try { const _cap = document.getElementById('floating-capsule-wrapper'); if (_cap) _cap.style.display = 'none'; } catch (e) {} });
        const btn = document.getElementById('social-chat-send');
        const attachBtn = document.getElementById('social-chat-attach');
        if (attachBtn) attachBtn.onclick = () => openAttachSheet(chatId, currentUserId, history);
            const emojiBtn = document.getElementById('emoji-btn');
            if (emojiBtn) emojiBtn.onclick = () => openEmojiPanel(chatId, currentUserId, history, input);
        if (history) history.scrollTop = history.scrollHeight;

        // Кнопки запроса / блокировки / выхода из группы
        const acceptBtn = document.getElementById('accept-request');
        const blockBtn = document.getElementById('block-request');
        const unblockBtn = document.getElementById('unblock-btn');
        const leaveGroupBtn = document.getElementById('leave-group-btn');
        if (acceptBtn) acceptBtn.onclick = async () => { try { await acceptChatRequest(chatId); } catch (e) { alert('Ошибка: ' + e.message); } renderChatScreen(container, chatId, ctx); };
        if (blockBtn) blockBtn.onclick = async () => { try { await blockUser(chatId, chatRequestState.from_user); } catch (e) { alert('Ошибка: ' + e.message); } renderChatScreen(container, chatId, ctx); };
        if (unblockBtn) unblockBtn.onclick = async () => { const otherId = chatRequestState ? (chatRequestState.from_user === currentUserId ? chatRequestState.to_user : chatRequestState.from_user) : null; console.log('UNBLOCK', { chatId, otherId, chatRequestState, currentUserId }); try { await unblockUser(otherId, chatId); } catch (e) { alert('Ошибка: ' + e.message); } renderChatScreen(container, chatId, ctx); };
        if (leaveGroupBtn) leaveGroupBtn.onclick = async () => { await leaveGroup(chatId); window.closeChat(); };

        // Меню ⋯ (удалить чат / выйти из группы)
        const chatMenuBtn = document.getElementById('chat-menu-btn');
        if (chatMenuBtn) {
            chatMenuBtn.onclick = (e) => {
                e.stopPropagation();
                // Закрываем предыдущее меню, если есть
                document.getElementById('chat-menu-overlay')?.remove();
                const overlay = document.createElement('div');
                overlay.id = 'chat-menu-overlay';
                overlay.style.cssText = 'position:fixed; inset:0; z-index:99998;';
                const menu = document.createElement('div');
                menu.style.cssText = 'position:absolute; background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:6px 0; min-width:180px; box-shadow:0 8px 24px rgba(0,0,0,0.5);';
                // Закрепить / Открепить
                const itemPin = document.createElement('div');
                itemPin.textContent = myPinnedAt ? 'Открепить' : 'Закрепить';
                itemPin.style.cssText = 'padding:12px 16px; color:var(--fg); cursor:pointer; font-size:15px;';
                itemPin.onclick = async () => {
                    overlay.remove();
                    try {
                        if (myPinnedAt) {
                            await unpinChat(chatId);
                            if (window.showToast) window.showToast('Чат откреплён');
                        } else {
                            // лимит 3
                            const { count } = await db.from('chat_members').select('*', { count: 'exact', head: true }).eq('profile_id', currentUserId).not('pinned_at', 'is', null);
                            if ((count || 0) >= 3) { alert('Максимум 3 закреплённых чата'); return; }
                            await pinChat(chatId);
                            if (window.showToast) window.showToast('Чат закреплён');
                        }
                    } catch (e) { alert('Ошибка: ' + e.message); }
                    renderChatScreen(container, chatId, ctx);
                };
                menu.appendChild(itemPin);

                // Заблокировать / Разблокировать (только direct)
                if (chatType === 'direct') {
                    const iAmBlocker = chatRequestState && chatRequestState.to_user === currentUserId && chatRequestState.status === 'blocked';
                    if (iAmBlocker) {
                        const itemUnblock = document.createElement('div');
                        itemUnblock.textContent = 'Разблокировать';
                        itemUnblock.style.cssText = 'padding:12px 16px; color:var(--fg); cursor:pointer; font-size:15px;';
                        itemUnblock.onclick = async () => {
                            overlay.remove();
                            const otherId = chatRequestState ? (chatRequestState.from_user === currentUserId ? chatRequestState.to_user : chatRequestState.from_user) : null;
                            try { await unblockUser(otherId, chatId); if (window.showToast) window.showToast('Пользователь разблокирован'); } catch (e) { alert('Ошибка: ' + e.message); }
                            renderChatScreen(container, chatId, ctx);
                        };
                        menu.appendChild(itemUnblock);
                    } else if (!blockedInDirect) {
                        const itemBlock = document.createElement('div');
                        itemBlock.textContent = 'Заблокировать';
                        itemBlock.style.cssText = 'padding:12px 16px; color:var(--fg); cursor:pointer; font-size:15px;';
                        itemBlock.onclick = async () => {
                            overlay.remove();
                            const otherId = chatRequestState ? (chatRequestState.from_user === currentUserId ? chatRequestState.to_user : chatRequestState.from_user) : null;
                            try { await blockUser(chatId, otherId); if (window.showToast) window.showToast('Пользователь заблокирован'); } catch (e) { alert('Ошибка: ' + e.message); }
                            renderChatScreen(container, chatId, ctx);
                        };
                        menu.appendChild(itemBlock);
                    }
                }

                // Очистить историю (только у себя)
                const itemClear = document.createElement('div');
                itemClear.textContent = 'Очистить историю';
                itemClear.style.cssText = 'padding:12px 16px; color:var(--fg); cursor:pointer; font-size:15px;';
                itemClear.onclick = async () => {
                    overlay.remove();
                    const doClear = async () => {
                        try { await clearHistory(chatId); if (window.showToast) window.showToast('История очищена у вас'); } catch (e) { alert('Ошибка: ' + e.message); }
                        renderChatScreen(container, chatId, ctx);
                    };
                    if (window.showConfirm) {
                        window.showConfirm('Очистить историю?', doClear, { confirmText: 'Очистить', message: 'У собеседника история сохранится.' });
                    } else if (confirm('Очистить историю только у себя? У собеседника история сохранится.')) {
                        doClear();
                    }
                };
                menu.appendChild(itemClear);

                // Удалить чат / Выйти из группы
                const itemDel = document.createElement('div');
                itemDel.textContent = chatType === 'group' ? 'Выйти из группы' : 'Удалить чат';
                itemDel.style.cssText = 'padding:12px 16px; color:var(--fg); cursor:pointer; font-size:15px;';
                itemDel.onclick = async () => {
                    overlay.remove();
                    if (chatType === 'group') {
                        await leaveGroup(chatId);
                    } else {
                        await hideChat(chatId);
                    }
                    window.closeChat();
                };
                menu.appendChild(itemDel);
                overlay.appendChild(menu);
                overlay.addEventListener('click', () => overlay.remove());
                document.body.appendChild(overlay);
                // позиционируем меню под кнопкой
                const rect = chatMenuBtn.getBoundingClientRect();
                const menuWidth = 180;
                const top = rect.bottom + 6;
                const left = Math.max(8, rect.right - menuWidth);
                menu.style.top = top + 'px';
                menu.style.left = left + 'px';
            };
        }

        window.__chatChannel = currentChannel = db.channel('realtime-messages-' + chatId + '-' + Date.now())
            .on('postgres_changes', {
                event: 'INSERT',
                schema: 'public',
                table: 'messages',
                filter: `chat_id=eq.${chatId}`
            }, (payload) => {
                const newMsg = payload.new;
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

        if (btn && input) btn.onclick = async () => {
            const text = input.value.trim();
            if (!text) return;
            input.value = '';
            document.getElementById('chat-no-messages')?.remove();
            await sendMessageToDB(chatId, currentUserId, text);

            if (!isBotChat) return; // для direct/group бот не отвечает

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

            const botDiv = document.createElement('div');
            botDiv.style.cssText = 'align-self: flex-start; background: var(--bg3); color: var(--fg); padding: 10px 14px; border-radius: 16px 16px 16px 0; max-width: 80%; word-wrap: break-word;';
            botDiv.innerHTML = botResponse;
            history.appendChild(botDiv);
            history.scrollTop = history.scrollHeight;

            if (result.results && result.results.some(r => r.is_navigation)) {
                setTimeout(() => {
                    if (window.closeChat) window.closeChat();
                }, 500);
            }

            await sendMessageToDB(chatId, BOT_ID, botResponse);
        };

        window.closeChat = () => {
    try { const _nav = document.querySelector('nav'); if (_nav) _nav.style.display = ''; } catch (e) {}
        ['chat-menu-overlay','chat-item-menu','chat-list-menu'].forEach(id => document.getElementById(id)?.remove());
        if (window.resetAppContentStyles) window.resetAppContentStyles();
        if (window.resetAppContentStyles) window.resetAppContentStyles();
            if (window.__chatVvCleanup) { try { window.__chatVvCleanup(); } catch (e) {} window.__chatVvCleanup = null; }
        if (currentChannel) currentChannel.unsubscribe();
            currentChannel = null;
                const appContent = document.getElementById('app-content');
            if (appContent) {
                appContent.style.padding = '10px 20px 20px 20px';
                appContent.style.overflow = 'auto';
                appContent.style.height = 'auto';
                appContent.style.maxHeight = '';
                appContent.style.display = 'block';
                appContent.style.flexGrow = '';
                appContent.style.flexShrink = '';
                appContent.style.flexBasis = '';
            }
            if (typeof ctx.onBack === 'function') ctx.onBack(); else if (typeof window.renderSocialScreen === 'function') window.renderSocialScreen();
        };
    } catch (e) {
        container.innerHTML = `<div style="color: red; padding: 20px;">Ошибка загрузки: ${e.message}</div>`;
    }
}
