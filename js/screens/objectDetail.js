import { db } from '../api/supabase.js';
import { fetchObject, updateObject, deleteObject, fetchObjectMembers, updateMemberPosition } from '../api/objects.js';
import { fetchRefPositions } from './account/profile_api.js';
import { renderInviteScreen } from './invite.js';

function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, function(m) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
}

export async function openObject(objectId) {
    console.log("🔍 Открываем объект:", objectId);
    try {
        const obj = await fetchObject(objectId);
        if (!obj) throw new Error('Объект не найден');

        const { data: { user } } = await db.auth.getUser();
        const currentUserId = user ? user.id : null;
        let members = [];
        let refPositions = [];
        try { members = await fetchObjectMembers(objectId); } catch (e) { console.warn('members load error', e); }
        try { refPositions = await fetchRefPositions(); } catch (e) { console.warn('positions load error', e); }
        const isOwner = currentUserId && obj.created_by === currentUserId;
        const posNameById = {};
        (refPositions || []).forEach(p => { posNameById[p.id] = p.name; });

        let statusColor = obj.status === 'active' ? 'var(--accent)' : 'var(--fg-dim)';
        let statusText = obj.status === 'active' ? 'В работе' : 'Завершен';
        let address = 'Адрес не указан';
        
        // Безопасное извлечение адреса
        if (obj.city) address = obj.city;

        let yandexLink = 'https://yandex.ru/maps/?text=' + encodeURIComponent(address);
        let gisLink = 'https://2gis.ru/search/' + encodeURIComponent(address);
        
        if (address.includes('http')) {
            const parts = address.split('|');
            const possibleLink = parts.find(p => p.trim().startsWith('http'));
            if (possibleLink) yandexLink = possibleLink.trim();
        }

        const container = document.getElementById('app-content');
        container.style.paddingTop = '0';

        let html = `
            <div style="position: sticky; top: 0; background: var(--bg); z-index: 100; padding: 10px 0; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border); margin-bottom: 15px;">
                <button onclick="window.openObjects()" style="background: transparent; border: none; color: var(--fg-dim); cursor: pointer; padding: 10px 15px; display: flex; align-items: center;">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="19" y1="12" x2="5" y2="12"></line>
                        <polyline points="12 19 5 12 12 5"></polyline>
                    </svg>
                </button>
                <button onclick="window.openObjectActions('${obj.id}', '${escapeHtml(obj.name)}')" style="background: transparent; border: none; color: var(--fg-dim); cursor: pointer; padding: 10px 15px; display: flex; align-items: center;">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="12" r="1"></circle>
                        <circle cx="12" cy="5" r="1"></circle>
                        <circle cx="12" cy="19" r="1"></circle>
                    </svg>
                </button>
            </div>

            <div style="padding: 15px 10px 140px 10px; max-width: 100%; margin: 0 auto;">
                <div style="background: var(--bg2); border-radius: 16px; padding: 20px; margin-bottom: 20px; width: 100%; box-sizing: border-box; border: 1px solid var(--bg3); box-shadow: 0 4px 12px rgba(0,0,0,0.2);">
                    <div style="margin-bottom: 15px;">
                        <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 5px;">
                            <h2 style="margin: 0; font-size: 22px; color: var(--fg);">${escapeHtml(obj.name)}</h2>
                            ${obj.code ? `<span style="background: rgba(0, 122, 255, 0.15); color: var(--accent); padding: 2px 8px; border-radius: 6px; font-size: 12px; font-weight: bold; border: 1px solid rgba(0, 122, 255, 0.3);">${obj.code}</span>` : ''}
                        </div>
                        <span class="badge" style="background: ${statusColor}; margin-top: 8px; display: inline-block;">${statusText}</span>
                    </div>

                    <div onclick="window.openObjectEdit('${obj.id}')" style="color: var(--fg-dim); font-size: 14px; margin-bottom: 15px; cursor: pointer; text-decoration: underline;">${escapeHtml(address)}</div>

                    <div style="display: flex; gap: 8px; margin-bottom: 20px;">
                        <a href="${yandexLink}" target="_blank" style="flex: 1; text-align: center; padding: 10px; background: var(--bg3); border-radius: 10px; color: var(--fg); text-decoration: none; font-size: 13px;">Яндекс</a>
                        <a href="${gisLink}" target="_blank" style="flex: 1; text-align: center; padding: 10px; background: var(--bg3); border-radius: 10px; color: var(--fg); text-decoration: none; font-size: 13px;">2ГИС</a>
                    </div>

                    <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--bg3); padding-top: 15px;">
                        <span style="color: var(--fg-dim);">Бюджет</span>
                        <span style="font-size: 18px; font-weight: bold; color: var(--fg);">${obj.budget || 0} ₽</span>
                    </div>
                    
                    <button onclick="window.openInvite('${obj.id}')" style="width: 100%; margin-top: 20px; padding: 12px; background: var(--accent); color: white; border: none; border-radius: 10px; font-size: 15px; font-weight: bold; cursor: pointer;">
                        Пригласить участника
                    </button>
                </div>

                <div style="background: var(--bg2); border-radius: 16px; padding: 16px; margin-bottom: 20px; border: 1px solid var(--bg3);">
                    <div style="font-size: 15px; font-weight: 600; color: var(--fg); margin-bottom: 12px;">Участники (${members.length})</div>
                    ${members.length ? members.map(m => {
                        const name = m.profile ? ([m.profile.first_name, m.profile.last_name].filter(Boolean).join(' ') || m.profile.username || 'Пользователь') : 'Пользователь';
                        const roleBadge = m.role_name === 'owner' ? 'Владелец' : 'Участник';
                        const posName = m.position_name || (m.position_id ? posNameById[m.position_id] : '') || '';
                        const isSelf = m.user_id === currentUserId;
                        return `
                        <div style="display:flex; align-items:center; gap:10px; padding:10px 0; border-bottom:1px solid var(--bg3);">
                            <div style="width:36px; height:36px; border-radius:50%; background:var(--bg3); display:flex; align-items:center; justify-content:center; overflow:hidden; flex-shrink:0;">
                                ${m.profile?.avatar_url ? `<img src="${m.profile.avatar_url}" style="width:100%;height:100%;object-fit:cover;">` : (name[0] || '?')}
                            </div>
                            <div style="flex:1; min-width:0;">
                                <div style="font-size:14px; color:var(--fg); font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${name}${isSelf ? ' (вы)' : ''}</div>
                                <div style="font-size:12px; color:var(--fg-dim);">${roleBadge}${posName ? ' · ' + posName : ''}</div>
                            </div>
                            ${isOwner ? `
                                <button data-member-uid="${m.user_id}" data-current-pos="${m.position_id || ''}" style="background:var(--bg3); color:var(--fg); border:1px solid var(--border); border-radius:8px; font-size:12px; padding:6px 10px; cursor:pointer; max-width:140px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                    ${posName || 'Без должности'} ▾
                                </button>
                            ` : ''}
                        </div>`;
                    }).join('') : '<div style="color:var(--fg-dim); font-size:13px;">Участников пока нет</div>'}
                </div>
            </div>
        `;
        container.innerHTML = html;

        // Обработчики смены должности (только для владельца)
        container.querySelectorAll('button[data-member-uid]').forEach(btn => {
            btn.addEventListener('click', async () => {
                const uid = btn.getAttribute('data-member-uid');
                const currentPos = btn.getAttribute('data-current-pos');
                const { openPositionPicker } = await import('../modals/position_picker.js');
                const chosen = await openPositionPicker(refPositions, currentPos);
                if (chosen === undefined) return;
                try {
                    await updateMemberPosition(obj.id, uid, chosen ? Number(chosen) : null);
                    window.showToast?.('Должность обновлена');
                    openObject(obj.id);
                } catch (e) {
                    alert('Ошибка обновления должности: ' + e.message);
                }
            });
        });
    } catch (e) {
        console.error("❌ Ошибка открытия объекта:", e);
        document.getElementById('app-content').innerHTML = `<div style="color: red; text-align: center; margin-top: 50px;">Ошибка: ${e.message}</div>`;
    }
}

// ИСПРАВЛЕННОЕ МЕНЮ (три точки)
window.openObjectActions = function(id, name) {
    const oldMenu = document.getElementById('obj-action-menu');
    if (oldMenu) oldMenu.remove();

    const menu = document.createElement('div');
    menu.id = 'obj-action-menu';
    menu.style.cssText = 'position: fixed; top: 100px; right: 20px; background: var(--bg2); border: 1px solid var(--border); border-radius: 12px; box-shadow: 0 8px 24px rgba(0,0,0,0.6); z-index: 10005; overflow: hidden; min-width: 160px; display: flex; flex-direction: column;';

    menu.innerHTML = `
        <div onclick="this.parentElement.remove(); window.openObjectEdit('${id}')" style="padding: 14px 16px; color: var(--fg); font-size: 15px; cursor: pointer; border-bottom: 1px solid var(--bg3);">Редактировать</div>
        <div onclick="this.parentElement.remove(); window.deleteObjectById('${id}')" style="padding: 14px 16px; color: #ff3b30; font-size: 15px; cursor: pointer;">Удалить</div>
    `;

    document.body.appendChild(menu);

    setTimeout(() => {
        document.addEventListener('click', function closeMenu(e) {
            if (!menu.contains(e.target) && !e.target.closest('button[onclick*="openObjectActions"]')) {
                menu.remove();
                document.removeEventListener('click', closeMenu);
            }
        });
    }, 10);
};

window.deleteObjectById = async function(id) {
        try {
            const { error } = await db.from('objects').delete().eq('id', id);
            if (error) throw error;

            const toast = document.createElement('div');
            toast.style.cssText = 'position: fixed; bottom: 80px; left: 50%; transform: translateX(-50%); background: #333; color: white; padding: 12px 24px; border-radius: 20px; font-size: 14px; z-index: 100000; transition: opacity 0.3s;';
            toast.textContent = 'Объект удален';
            document.body.appendChild(toast);

            setTimeout(() => {
                toast.style.opacity = '0';
                setTimeout(() => toast.remove(), 300);
            }, 2000);

            if (window.openObjects) window.openObjects();
        } catch (e) {
            alert('Ошибка: ' + e.message);
        }
};


// Привязка к window для вызова из objects.js
window.openObject = openObject;


// Глобальная функция для вызова экрана приглашения
window.openInvite = function(objectId) {
    const container = document.getElementById('app-content');
    if (container) {
        renderInviteScreen(container, objectId);
    } else {
        console.error('Контейнер app-content не найден');
    }
};

// Принудительно добавляем функцию редактирования
window.openObjectEdit = function(id) {
    const menu = document.getElementById('obj-action-menu');
    if (menu) menu.remove();
    
    import('./objectEdit.js').then(mod => {
        if (mod && mod.openObjectEdit) {
            mod.openObjectEdit(id);
        } else {
            alert('Функция редактирования не найдена в objectEdit.js');
        }
    }).catch(e => {
        console.error('Ошибка загрузки objectEdit.js:', e);
        alert('Ошибка: ' + e.message);
    });
};
