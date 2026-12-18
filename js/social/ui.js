import {
  fetchUserChats, fetchMessages, sendMessageToDB, BOT_ID,
  getCurrentUserId, getOrCreateDirectChat, createGroupChat, searchUsers, searchUsersSmart
} from './api.js';
import { db } from '../api/supabase.js';
import { onPresenceChange, isUserOnline } from './presence.js';
import { renderChatScreen } from './chat_screen.js';
import { openNewGroupModal } from './modals/group_modal.js';
import { openNewChatModal } from './modals/direct_modal.js';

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
        renderChatScreen(container, currentChat, { onBack: () => { currentChat = null; renderUI(container); } });
    } else {
        renderChatList(container);
    }
}

// ===== СПИСОК ЧАТОВ =====
async function renderChatList(container, onlyPinned = false) {
    container.innerHTML = '<div style="padding: 20px; color: var(--fg-dim); text-align: center;">Загрузка чатов...</div>';
    try {
        let chats = await fetchUserChats();
            if (onlyPinned) chats = chats.filter(c => c.pinned_at);
        let html = `
          <div style="display: flex; flex-direction: column; height: 100%; background: var(--bg);">
            <div style="padding: 15px; border-bottom: 1px solid var(--border); background: var(--bg2);">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                <h3 style="margin: 0; font-size: 20px;">Чаты</h3>
                <button id="new-group-btn" title="Новая группа" style="background:var(--bg3); color:var(--fg); border:none; border-radius:50%; width:36px; height:36px; font-size:16px; cursor:pointer;">👥</button>
                            <button id="chat-list-menu-btn" title="Меню" style="background:var(--bg3); color:var(--fg); border:none; border-radius:50%; width:36px; height:36px; font-size:16px; cursor:pointer;">⋮</button>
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
                  <div data-chat-id="${chat.id}" data-pinned="${chat.pinned_at ? '1' : '0'}" onclick="window.openChat('${chat.id}')" style="display: flex; align-items: center; padding: 15px; border-bottom: 1px solid var(--border); cursor: pointer; gap: 12px;">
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

        // Долгий тап по чату → меню Закрепить/Открепить
        container.querySelectorAll('[data-chat-id]').forEach(row => {
            const chatId = row.getAttribute('data-chat-id');
            const pinned = row.getAttribute('data-pinned') === '1';
            let timer = null;
            const showMenu = () => {
                document.getElementById('chat-item-menu')?.remove();
                const menu = document.createElement('div');
                menu.id = 'chat-item-menu';
                menu.style.cssText = 'position:fixed; z-index:99999; background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:6px 0; min-width:180px; box-shadow:0 8px 24px rgba(0,0,0,0.5);';
                const item = document.createElement('div');
                item.textContent = pinned ? 'Открепить' : 'Закрепить';
                item.style.cssText = 'padding:12px 16px; color:var(--fg); cursor:pointer; font-size:15px;';
                item.onclick = async (ev) => {
                    ev.stopPropagation();
                    menu.remove();
                    try {
                        if (pinned) await unpinChat(chatId);
                        else await pinChat(chatId);
                    } catch (e) { console.error('pin error', e); }
                    renderChatList(container);
                };
                menu.appendChild(item);
                document.body.appendChild(menu);
                const closeMenu = (ev) => {
                    if (!menu.contains(ev.target)) { menu.remove(); document.removeEventListener('click', closeMenu); }
                };
                setTimeout(() => document.addEventListener('click', closeMenu), 0);
            };
            row.addEventListener('touchstart', () => {
                timer = setTimeout(() => { timer = null; showMenu(); }, 500);
            }, { passive: true });
            row.addEventListener('touchend', () => { if (timer) { clearTimeout(timer); timer = null; } });
            row.addEventListener('touchmove', () => { if (timer) { clearTimeout(timer); timer = null; } });
            row.addEventListener('contextmenu', (e) => { e.preventDefault(); showMenu(); });
        });

        // Меню ⋮ в шапке (фильтр закреплённых)
        const listMenuBtn = document.getElementById('chat-list-menu-btn');
        if (listMenuBtn) {
            listMenuBtn.onclick = (e) => {
                e.stopPropagation();
                document.getElementById('chat-list-menu')?.remove();
                const menu = document.createElement('div');
                menu.id = 'chat-list-menu';
                menu.style.cssText = 'position:fixed; z-index:99999; background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:6px 0; min-width:180px; box-shadow:0 8px 24px rgba(0,0,0,0.5);';
                const rect = listMenuBtn.getBoundingClientRect();
                menu.style.top = (rect.bottom + 6) + 'px';
                menu.style.left = Math.max(8, rect.right - 180) + 'px';
                const itemAll = document.createElement('div');
                itemAll.textContent = 'Все чаты';
                itemAll.style.cssText = 'padding:12px 16px; color:var(--fg); cursor:pointer; font-size:15px;';
                itemAll.onclick = () => { menu.remove(); renderChatList(container, false); };
                const itemPinned = document.createElement('div');
                itemPinned.textContent = 'Только закреплённые';
                itemPinned.style.cssText = 'padding:12px 16px; color:var(--fg); cursor:pointer; font-size:15px;';
                itemPinned.onclick = () => { menu.remove(); renderChatList(container, true); };
                menu.appendChild(itemAll);
                menu.appendChild(itemPinned);
                document.body.appendChild(menu);
                const close = (ev) => { if (!menu.contains(ev.target)) { menu.remove(); document.removeEventListener('click', close); } };
                setTimeout(() => document.addEventListener('click', close), 0);
            };
        }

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
                    el.addEventListener('click', () => {
                        const uid = el.getAttribute('data-uid');
                        window.openUserProfile(uid);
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
