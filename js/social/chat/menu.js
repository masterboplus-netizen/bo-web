// ===== МЕНЮ ЧАТА: запросы / блокировка / очистка / удаление (вынесено из chat_screen.js) =====
import { acceptChatRequest, declineChatRequest, blockUser, unblockUser, leaveGroup, hideChat, unhideChat, pinChat, unpinChat, clearHistory } from '../api.js';
import { db } from '../../api/supabase.js';

export function initMenu({ chatId, currentUserId, chatType, chatRequestState, blockedInDirect, myPinnedAt, container, ctx, rerender }) {
        const acceptBtn = document.getElementById('accept-request');
        const blockBtn = document.getElementById('block-request');
        const unblockBtn = document.getElementById('unblock-btn');
        const leaveGroupBtn = document.getElementById('leave-group-btn');
        if (acceptBtn) acceptBtn.onclick = async () => { try { await acceptChatRequest(chatId); } catch (e) { alert('Ошибка: ' + e.message); } rerender(); };
        if (blockBtn) blockBtn.onclick = async () => { try { await blockUser(chatId, chatRequestState.from_user); } catch (e) { alert('Ошибка: ' + e.message); } rerender(); };
        if (unblockBtn) unblockBtn.onclick = async () => { const otherId = chatRequestState ? (chatRequestState.from_user === currentUserId ? chatRequestState.to_user : chatRequestState.from_user) : null; console.log('UNBLOCK', { chatId, otherId, chatRequestState, currentUserId }); try { await unblockUser(otherId, chatId); } catch (e) { alert('Ошибка: ' + e.message); } rerender(); };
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
                    rerender();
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
                            rerender();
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
                            rerender();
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
                        rerender();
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

}
