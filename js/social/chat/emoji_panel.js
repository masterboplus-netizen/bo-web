// ===== ПАНЕЛЬ ЭМОДЗИ / СТИКЕРОВ (вынесено из chat_screen.js) =====
import { sendMessageToDB } from '../api.js';
import { renderMessageHtml } from './render_message.js';
import { fetchStickers } from '../stickers.js';

const EMOJI_LIST = ['😀','😂','😊','😍','😎','🤔','😢','😡','👍','👎','👌','🙏','🔥','❤️','🎉','✅','❌','💪','🤝','🙂','😉','😅','🤣','😘','🥰','😇','🤗','🤩','😴','🤤','😜','🤪','🧐','🤓','😏','😒','😞','😔','😟','😕','🙁','😣','😖','😫','😩','🥺','😤','😠','😱','😨','😰','😥','😓','🤗','🤭','🤫','🤥','😶','😐','😑','😬','🙄','😯','😦','😧','😮','😲','🥱','😴','🤯','🤠','🥳','😎','🤓','🧐'];
let emojiPanelEl = null;
let emojiPanelTab = 'emoji';

export function closeEmojiPanel() {
    if (emojiPanelEl) { emojiPanelEl.remove(); emojiPanelEl = null; } const _eb = document.getElementById('emoji-btn'); if (_eb) _eb.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>';
}

export async function openEmojiPanel(chatId, currentUserId, history, input) {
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

