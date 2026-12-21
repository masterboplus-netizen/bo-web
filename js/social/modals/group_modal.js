import { createGroupChat, searchUsersSmart } from '../api.js';

function openNewGroupModal(container) {
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed; inset:0; background:rgba(0,0,0,0.7); z-index:99999; display:flex; align-items:flex-start; justify-content:center; padding-top:8vh;';
    overlay.innerHTML = `
      <div style="width:100%; max-width:560px; background:var(--bg2); border-radius:20px; padding:16px; color:var(--fg); max-height:82vh; display:flex; flex-direction:column; overflow-y:auto; padding-bottom:24px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <div style="font-size:17px; font-weight:700;">Новая группа</div>
          <button id="ng-close" style="background:none; border:none; color:var(--fg-dim); font-size:22px; cursor:pointer;">×</button>
        </div>
        <input id="ng-title" placeholder="Название группы" style="width:100%; box-sizing:border-box; padding:12px 14px; background:var(--bg3); color:var(--fg); border:1px solid var(--bg3); border-radius:12px; font-size:15px; outline:none; margin-bottom:10px;">
        <input id="ng-search" placeholder="Поиск участников..." autocomplete="off" style="width:100%; box-sizing:border-box; padding:12px 14px; background:var(--bg3); color:var(--fg); border:1px solid var(--bg3); border-radius:12px; font-size:15px; outline:none; margin-bottom:10px;">
        <div id="ng-selected" style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:10px;"></div>
        <div id="ng-results" style="overflow-y:auto; flex:1; margin-bottom:10px;"></div>
        <button id="ng-create" style="background:var(--accent); color:white; border:none; border-radius:12px; padding:12px; font-size:15px; font-weight:600; cursor:pointer; position:sticky; bottom:0; margin-top:8px;">Создать группу</button>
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
        // участники не обязательны — можно создать группу и добавить позже
        try {
            const chatId = await createGroupChat(title, memberIds);
            overlay.remove();
            window.openChat(chatId);
        } catch (e) {
            alert('Ошибка создания группы: ' + e.message);
        }
    };
}


export { openNewGroupModal };
