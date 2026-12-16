import {
  fetchUserChats, fetchMessages, sendMessageToDB, BOT_ID,
  getCurrentUserId, getOrCreateDirectChat, createGroupChat, searchUsers, searchUsersSmart
} from './api.js';
import { db } from '../api/supabase.js';
import { onPresenceChange, isUserOnline } from './presence.js';

function formatLastSeen(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    const diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return 'был(а) только что';
    if (diff < 3600) return `был(а) ${Math.floor(diff/60)} мин назад`;
    if (diff < 86400) return `был(а) ${Math.floor(diff/3600)} ч назад`;
    return `был(а) ${d.toLocaleDateString('ru-RU')}`;
}
function renderPeerStatus(peer) {
    if (!peer) return 'Личный чат';
    if (isUserOnline(peer.id)) return '<span style="color:#43C98B;">в сети</span>';
    if (peer.last_seen) return formatLastSeen(peer.last_seen);
    return 'Личный чат';
}
import { MasterBossBrain } from '../brain/index.js';

let currentChat = null;
let currentChannel = null;

export async function renderUI(container) {
    if (currentChat) {
        renderChatScreen(container, currentChat);
    } else {
        renderChatList(container);
    }
}

// ===== СПИСОК ЧАТОВ =====
async function renderChatList(container) {
    container.innerHTML = '<div style="padding: 20px; color: var(--fg-dim); text-align: center;">Загрузка чатов...</div>';
    try {
        const chats = await fetchUserChats();
        let html = `
          <div style="display: flex; flex-direction: column; height: 100%; background: var(--bg);">
            <div style="padding: 15px; border-bottom: 1px solid var(--border); background: var(--bg2);">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                <h3 style="margin: 0; font-size: 20px;">Чаты</h3>
                <button id="new-group-btn" title="Новая группа" style="background:var(--bg3); color:var(--fg); border:none; border-radius:50%; width:36px; height:36px; font-size:16px; cursor:pointer;">👥</button>
              </div>
              <div style="position:relative;">
                <input id="chat-search-input" type="text" placeholder="Поиск пользователей..." autocomplete="off"
                  style="width:100%; box-sizing:border-box; padding:10px 12px 10px 34px; background:var(--bg3); color:var(--fg); border:1px solid var(--bg3); border-radius:12px; font-size:15px; outline:none;">
                <svg style="position:absolute; left:10px; top:50%; transform:translateY(-50%); color:var(--fg-dim);"
                  width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
              </div>
            </div>
            <div id="chat-search-results" style="display:none; padding: 10px 15px;"></div>
            <div id="chat-list-body" style="flex: 1; overflow-y: auto;">`;

        if (chats.length === 0) {
            html += '<div style="padding: 20px; color: var(--fg-dim); text-align: center;">Нет чатов</div>';
        } else {
            chats.forEach(chat => {
                const isBot = chat.type === 'bot';
                const isGroup = chat.type === 'group';
                const title = chat.displayTitle || (isBot ? 'Бо ассистент' : isGroup ? 'Групповой чат' : 'Личный чат');
                const subtitle = isBot ? 'Бо ассистент' : isGroup ? 'Групповой чат' : renderPeerStatus(chat.peer);
                const avatar = chat.peer?.avatar_url
                    ? `<img src="${chat.peer.avatar_url}" style="width:100%; height:100%; object-fit:cover;">`
                    : (isBot
                        ? '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/><circle cx="7.5" cy="14.5" r="1.5"/><circle cx="16.5" cy="14.5" r="1.5"/></svg>'
                        : isGroup
                            ? '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>'
                            : '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/></svg>');

                html += `
                  <div onclick="window.openChat('${chat.id}')" style="display: flex; align-items: center; padding: 15px; border-bottom: 1px solid var(--border); cursor: pointer; gap: 12px;">
                    <div style="width: 50px; height: 50px; border-radius: 50%; background: var(--accent); display: flex; align-items: center; justify-content: center; color: white; overflow:hidden;">${avatar}</div>
                    <div style="flex: 1; min-width:0;">
                      <div style="font-weight: bold; font-size: 16px; margin-bottom: 4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${title}</div>
                      <div data-status-peer="${chat.type === 'direct' ? (chat.peer?.id || '') : ''}" data-last-seen="${chat.type === 'direct' ? (chat.peer?.last_seen || '') : ''}" style="color: var(--fg-dim); font-size: 13px;">${subtitle}</div>
                    </div>
                  </div>`;
            });
        }

        html += '</div></div>';
        container.innerHTML = html;
        window.openChat = (chatId) => { currentChat = chatId; renderUI(container); };

        onPresenceChange(() => {
            container.querySelectorAll('[data-status-peer]').forEach(el => {
                const pid = el.getAttribute('data-status-peer');
                if (!pid) return;
                const ls = el.getAttribute('data-last-seen');
                if (isUserOnline(pid)) el.innerHTML = '<span style="color:#43C98B;">в сети</span>';
                else if (ls) el.textContent = formatLastSeen(ls);
            });
        });

        document.getElementById('new-group-btn')?.addEventListener('click', () => openNewGroupModal(container));

        // Живой поиск пользователей
        const searchInput = document.getElementById('chat-search-input');
        const searchResults = document.getElementById('chat-search-results');
        const listBody = document.getElementById('chat-list-body');
        let timer = null;

        searchInput.addEventListener('input', () => {
            clearTimeout(timer);
            timer = setTimeout(async () => {
                const q = searchInput.value.trim();
                if (q.length < 2) {
                    searchResults.style.display = 'none';
                    searchResults.innerHTML = '';
                    listBody.style.display = '';
                    return;
                }
                listBody.style.display = 'none';
                searchResults.style.display = '';
                searchResults.innerHTML = '<div style="color:var(--fg-dim); padding:10px;">Поиск...</div>';
                try {
                    const users = await searchUsersSmart(q);
                    if (!users.length) {
                        searchResults.innerHTML = '<div style="color:var(--fg-dim); padding:10px;">Не найдено</div>';
                        return;
                    }
                    searchResults.innerHTML = users.map(u => `
                      <div data-uid="${u.id}" style="padding:10px 0; border-bottom:1px solid var(--border); cursor:pointer; display:flex; align-items:center; gap:10px;">
                        <div style="width:40px; height:40px; border-radius:50%; background:var(--bg3); display:flex; align-items:center; justify-content:center; overflow:hidden; flex-shrink:0;">
                          ${u.avatar_url ? `<img src="${u.avatar_url}" style="width:100%;height:100%;object-fit:cover;">` : (u.displayName[0] || '?')}
                        </div>
                        <div style="min-width:0; flex:1;">
                          <div style="font-size:15px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${u.displayName}</div>
                          <div style="font-size:12px; color:var(--fg-dim); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                            ${u.username ? '@' + u.username : ''}${u.username && u.display_id ? ' · ' : ''}${u.display_id ? 'ID ' + u.display_id : ''}
                          </div>
                          ${(u.city || u.position || u.role) ? `<div style="font-size:12px; color:var(--fg-dim); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${[u.city, u.position || u.role].filter(Boolean).join(' · ')}</div>` : ''}
                          ${(u.skills && u.skills.length) ? `<div style="font-size:12px; color:var(--fg-dim); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${u.skills.slice(0,3).join(', ')}${u.skills.length > 3 ? '…' : ''}</div>` : ''}
                        </div>
                      </div>
                    `).join('');
                    searchResults.querySelectorAll('[data-uid]').forEach(el => {
                        el.addEventListener('click', async () => {
                            const uid = el.getAttribute('data-uid');
                            const me = await getCurrentUserId();
                            const chatId = await getOrCreateDirectChat(me, uid);
                            window.openChat(chatId);
                        });
                    });
                } catch (e) {
                    searchResults.innerHTML = `<div style="color:#ff6b6b; padding:10px;">Ошибка: ${e.message}</div>`;
                }
            }, 350);
        });
    } catch (e) {
        console.error('CHAT LIST ERROR:', e);
        container.innerHTML = `<div style="color: red; padding: 20px; font-size: 14px;"><b>Ошибка загрузки чатов:</b><br>${e.message}</div>`;
    }
}

// ===== МОДАЛКА: ЛИЧНЫЙ ЧАТ =====
function openNewChatModal(container) {
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed; inset:0; background:rgba(0,0,0,0.7); z-index:99999; display:flex; align-items:flex-end; justify-content:center;';
    overlay.innerHTML = `
      <div style="width:100%; max-width:560px; background:var(--bg2); border-radius:20px 20px 0 0; padding:16px; color:var(--fg); max-height:70vh; display:flex; flex-direction:column;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <div style="font-size:17px; font-weight:700;">Новый личный чат</div>
          <button id="nc-close" style="background:none; border:none; color:var(--fg-dim); font-size:22px; cursor:pointer;">×</button>
        </div>
        <input id="nc-search" placeholder="Поиск пользователя..." autocomplete="off"
          style="width:100%; box-sizing:border-box; padding:12px 14px; background:var(--bg3); color:var(--fg); border:1px solid var(--bg3); border-radius:12px; font-size:15px; outline:none; margin-bottom:10px;">
        <div id="nc-results" style="overflow-y:auto; flex:1;"></div>
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.querySelector('#nc-close').onclick = () => overlay.remove();
    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });

    const input = overlay.querySelector('#nc-search');
    const results = overlay.querySelector('#nc-results');
    let timer = null;
    input.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(async () => {
            const q = input.value;
            if (q.trim().length < 2) { results.innerHTML = ''; return; }
            results.innerHTML = '<div style="color:var(--fg-dim); padding:10px;">Поиск...</div>';
            try {
                const users = await searchUsersSmart(q);
                if (!users.length) { results.innerHTML = '<div style="color:var(--fg-dim); padding:10px;">Не найдено</div>'; return; }
                results.innerHTML = users.map(u => `
                  <div data-uid="${u.id}" data-name="${u.displayName}" style="padding:10px; border-radius:10px; cursor:pointer; display:flex; align-items:center; gap:10px;">
                    <div style="width:36px; height:36px; border-radius:50%; background:var(--bg3); display:flex; align-items:center; justify-content:center; overflow:hidden; flex-shrink:0;">
                      ${u.avatar_url ? `<img src="${u.avatar_url}" style="width:100%;height:100%;object-fit:cover;">` : (u.displayName[0] || '?')}
                    </div>
                    <div style="min-width:0;">
                      <div style="font-size:15px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${u.displayName}</div>
                      <div style="font-size:12px; color:var(--fg-dim); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                        ${u.username ? '@' + u.username : ''}${u.username && u.display_id ? ' · ' : ''}${u.display_id ? 'ID ' + u.display_id : ''}
                      </div>
                      ${(u.city || u.position || u.role) ? `<div style="font-size:12px; color:var(--fg-dim); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${[u.city, u.position || u.role].filter(Boolean).join(' · ')}</div>` : ''}
                      ${(u.skills && u.skills.length) ? `<div style="font-size:12px; color:var(--fg-dim); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${u.skills.slice(0,3).join(', ')}${u.skills.length > 3 ? '…' : ''}</div>` : ''}
                    </div>
                  </div>
                `).join('');
                results.querySelectorAll('[data-uid]').forEach(el => {
                    el.addEventListener('click', async () => {
                        const uid = el.getAttribute('data-uid');
                        const me = await getCurrentUserId();
                        const chatId = await getOrCreateDirectChat(me, uid);
                        overlay.remove();
                        window.openChat(chatId);
                    });
                });
            } catch (e) {
                results.innerHTML = `<div style="color:#ff6b6b; padding:10px;">Ошибка: ${e.message}</div>`;
            }
        }, 350);
    });
}

// ===== МОДАЛКА: ГРУППОВОЙ ЧАТ =====
function openNewGroupModal(container) {
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed; inset:0; background:rgba(0,0,0,0.7); z-index:99999; display:flex; align-items:flex-end; justify-content:center;';
    overlay.innerHTML = `
      <div style="width:100%; max-width:560px; background:var(--bg2); border-radius:20px 20px 0 0; padding:16px; color:var(--fg); max-height:80vh; display:flex; flex-direction:column;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <div style="font-size:17px; font-weight:700;">Новая группа</div>
          <button id="ng-close" style="background:none; border:none; color:var(--fg-dim); font-size:22px; cursor:pointer;">×</button>
        </div>
        <input id="ng-title" placeholder="Название группы" style="width:100%; box-sizing:border-box; padding:12px 14px; background:var(--bg3); color:var(--fg); border:1px solid var(--bg3); border-radius:12px; font-size:15px; outline:none; margin-bottom:10px;">
        <input id="ng-search" placeholder="Поиск участников..." autocomplete="off" style="width:100%; box-sizing:border-box; padding:12px 14px; background:var(--bg3); color:var(--fg); border:1px solid var(--bg3); border-radius:12px; font-size:15px; outline:none; margin-bottom:10px;">
        <div id="ng-selected" style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:10px;"></div>
        <div id="ng-results" style="overflow-y:auto; flex:1; margin-bottom:10px;"></div>
        <button id="ng-create" style="background:var(--accent); color:white; border:none; border-radius:12px; padding:12px; font-size:15px; font-weight:600; cursor:pointer;">Создать группу</button>
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.querySelector('#ng-close').onclick = () => overlay.remove();
    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });

    const selected = new Map();
    const selectedEl = overlay.querySelector('#ng-selected');
    const renderSelected = () => {
        selectedEl.innerHTML = [...selected.entries()].map(([id, name]) =>
            `<span style="background:var(--bg3); border-radius:12px; padding:4px 10px; font-size:13px; display:inline-flex; align-items:center; gap:6px;">${name} <span data-remove="${id}" style="cursor:pointer; color:var(--fg-dim);">×</span></span>`
        ).join('');
        selectedEl.querySelectorAll('[data-remove]').forEach(el => {
            el.onclick = () => { selected.delete(el.getAttribute('data-remove')); renderSelected(); };
        });
    };

    const searchInput = overlay.querySelector('#ng-search');
    const results = overlay.querySelector('#ng-results');
    let timer = null;
    searchInput.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(async () => {
            const q = searchInput.value;
            if (q.trim().length < 2) { results.innerHTML = ''; return; }
            results.innerHTML = '<div style="color:var(--fg-dim); padding:10px;">Поиск...</div>';
            try {
                const users = await searchUsersSmart(q);
                if (!users.length) { results.innerHTML = '<div style="color:var(--fg-dim); padding:10px;">Не найдено</div>'; return; }
                results.innerHTML = users.map(u => `
                  <div data-uid="${u.id}" data-name="${u.displayName}" style="padding:10px; border-radius:10px; cursor:pointer; display:flex; align-items:center; gap:10px;">
                    <div style="width:36px; height:36px; border-radius:50%; background:var(--bg3); display:flex; align-items:center; justify-content:center; overflow:hidden; flex-shrink:0;">
                      ${u.avatar_url ? `<img src="${u.avatar_url}" style="width:100%;height:100%;object-fit:cover;">` : (u.displayName[0] || '?')}
                    </div>
                    <div style="min-width:0;">
                      <div style="font-size:15px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${u.displayName}</div>
                      <div style="font-size:12px; color:var(--fg-dim); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                        ${u.username ? '@' + u.username : ''}${u.username && u.display_id ? ' · ' : ''}${u.display_id ? 'ID ' + u.display_id : ''}
                      </div>
                      ${(u.city || u.position || u.role) ? `<div style="font-size:12px; color:var(--fg-dim); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${[u.city, u.position || u.role].filter(Boolean).join(' · ')}</div>` : ''}
                      ${(u.skills && u.skills.length) ? `<div style="font-size:12px; color:var(--fg-dim); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${u.skills.slice(0,3).join(', ')}${u.skills.length > 3 ? '…' : ''}</div>` : ''}
                    </div>
                  </div>
                `).join('');
                results.querySelectorAll('[data-uid]').forEach(el => {
                    el.addEventListener('click', () => {
                        const id = el.getAttribute('data-uid');
                        const name = el.getAttribute('data-name');
                        if (!selected.has(id)) selected.set(id, name);
                        renderSelected();
                    });
                });
            } catch (e) {
                results.innerHTML = `<div style="color:#ff6b6b; padding:10px;">Ошибка: ${e.message}</div>`;
            }
        }, 350);
    });

    overlay.querySelector('#ng-create').onclick = async () => {
        const title = overlay.querySelector('#ng-title').value.trim();
        const memberIds = [...selected.keys()];
        if (!memberIds.length) { alert('Выберите хотя бы одного участника'); return; }
        try {
            const chatId = await createGroupChat(title, memberIds);
            overlay.remove();
            window.openChat(chatId);
        } catch (e) {
            alert('Ошибка создания группы: ' + e.message);
        }
    };
}

// ===== ЭКРАН ПЕРЕПИСКИ =====
async function renderChatScreen(container, chatId) {
    container.innerHTML = '<div style="padding: 20px; color: var(--fg-dim); text-align: center;">Загрузка...</div>';

    const currentUserId = await getCurrentUserId();

    if (currentChannel) {
        currentChannel.unsubscribe();
        currentChannel = null;
    }

    try {
        const { data: chatInfo } = await db.from('chats').select('type, title').eq('id', chatId).single();
        const chatType = chatInfo?.type || 'direct';
        const isBotChat = chatType === 'bot';
        const title = isBotChat ? 'Бо ассистент'
            : chatType === 'group' ? (chatInfo?.title || 'Групповой чат')
            : 'Личный чат';

        const messages = await fetchMessages(chatId);
        const appContent = document.getElementById('app-content');
        if (appContent) {
            appContent.style.padding = '0';
            appContent.style.overflow = 'hidden';
            appContent.style.height = 'calc(100vh - 80px)';
            appContent.style.display = 'flex';
            appContent.style.flexDirection = 'column';
        }

        let html = `<div style="display: flex; flex-direction: column; flex: 1; background: var(--bg); overflow: hidden;">
            <div style="padding: 15px; border-bottom: 1px solid var(--border); background: var(--bg2); display: flex; align-items: center; gap: 10px; padding-top: 25px;">
                <div onclick="window.closeChat()" style="cursor: pointer; padding: 5px;"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--fg)" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg></div>
                <div style="flex: 1;">
                    <div style="font-weight: bold; font-size: 16px;">${title}</div>
                    <div id="chat-peer-status" style="font-size:12px; color:var(--fg-dim);"></div>
                </div>
            </div>
            <div id="social-chat-history" style="flex: 1; overflow-y: auto; padding: 15px; display: flex; flex-direction: column; gap: 10px;">`;
        if (messages.length === 0) {
            html += '<div style="text-align: center; color: var(--fg-dim); font-size: 13px; margin-top: 20px;">Нет сообщений</div>';
        } else {
            messages.forEach(msg => {
                const isUser = msg.sender_id === currentUserId;
                const style = isUser
                    ? 'align-self: flex-end; background: var(--accent); color: white; padding: 10px 14px; border-radius: 16px 16px 0 16px; max-width: 80%; word-wrap: break-word;'
                    : 'align-self: flex-start; background: var(--bg3); color: var(--fg); padding: 10px 14px; border-radius: 16px 16px 16px 0; max-width: 80%; word-wrap: break-word;';
                html += `<div style="${style}">${msg.text}</div>`;
            });
        }
        html += `</div>
            <div style="padding: 10px 15px 100px 15px; border-top: 1px solid var(--border); background: var(--bg2); display: flex; gap: 10px; align-items: center; flex-shrink: 0;">
                <input type="text" id="social-chat-input" placeholder="Написать..." style="flex: 1; padding: 12px 16px; border-radius: 20px; border: 1px solid var(--border); background: var(--bg3); color: var(--fg); font-size: 15px; outline: none;">
                <button id="social-chat-send" style="background: var(--accent); color: white; border: none; border-radius: 50%; width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; cursor: pointer;">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
                </button>
            </div>
        </div>`;
        container.innerHTML = html;

        // Статус собеседника в шапке (только для direct)
        if (chatType === 'direct') {
            (async () => {
                try {
                    const { data: peerRow } = await db
                        .from('chat_members')
                        .select('profile_id, profiles!inner(id, last_seen)')
                        .eq('chat_id', chatId)
                        .neq('profile_id', currentUserId)
                        .limit(1)
                        .maybeSingle();
                    const peerId = peerRow?.profile_id;
                    const peerLastSeen = peerRow?.profiles?.last_seen || null;
                    const statusEl = document.getElementById('chat-peer-status');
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
        const btn = document.getElementById('social-chat-send');
        history.scrollTop = history.scrollHeight;

        currentChannel = db.channel('realtime-messages')
            .on('postgres_changes', {
                event: 'INSERT',
                schema: 'public',
                table: 'messages',
                filter: `chat_id=eq.${chatId}`
            }, (payload) => {
                const newMsg = payload.new;
                const isUser = newMsg.sender_id === currentUserId;
                const msgDiv = document.createElement('div');
                msgDiv.style.cssText = isUser
                    ? 'align-self: flex-end; background: var(--accent); color: white; padding: 10px 14px; border-radius: 16px 16px 0 16px; max-width: 80%; word-wrap: break-word;'
                    : 'align-self: flex-start; background: var(--bg3); color: var(--fg); padding: 10px 14px; border-radius: 16px 16px 16px 0; max-width: 80%; word-wrap: break-word;';
                msgDiv.textContent = newMsg.text;
                history.appendChild(msgDiv);
                history.scrollTop = history.scrollHeight;
            })
            .subscribe();

        btn.onclick = async () => {
            const text = input.value.trim();
            if (!text) return;
            input.value = '';
            const msgDiv = document.createElement('div');
            msgDiv.style.cssText = 'align-self: flex-end; background: var(--accent); color: white; padding: 10px 14px; border-radius: 16px 16px 0 16px; max-width: 80%; word-wrap: break-word;';
            msgDiv.textContent = text;
            history.appendChild(msgDiv);
            history.scrollTop = history.scrollHeight;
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
            if (currentChannel) currentChannel.unsubscribe();
            currentChannel = null;
            currentChat = null;
            const appContent = document.getElementById('app-content');
            if (appContent) {
                appContent.style.padding = '10px 20px 20px 20px';
                appContent.style.overflow = 'auto';
                appContent.style.height = 'auto';
                appContent.style.display = 'block';
            }
            renderUI(container);
        };
    } catch (e) {
        container.innerHTML = `<div style="color: red; padding: 20px;">Ошибка загрузки: ${e.message}</div>`;
    }
}
