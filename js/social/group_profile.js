// ===== ПРОФИЛЬ ГРУППЫ =====
import { db } from '../api/supabase.js';
import { getCurrentUserId } from './api.js';

export async function openGroupProfile(chatId) {
    const container = document.getElementById('app-content');
    if (!container) return;
    const nav = document.querySelector('nav'); if (nav) nav.style.display = 'none';

    const uid = await getCurrentUserId();

    async function render() {
        const { data: chat } = await db.from('chats').select('id, title, avatar_url, description').eq('id', chatId).maybeSingle();
        const { data: members } = await db.from('chat_members').select('profile_id, profiles(id, first_name, last_name, username, avatar_url, is_bot)').eq('chat_id', chatId);
        if (!chat) { container.innerHTML = '<div style="padding:20px;color:red;">Группа не найдена</div>'; return; }

        const title = chat.title || 'Групповой чат';
        const membersHtml = (members || []).map(m => {
            const p = m.profiles || {};
            const name = [p.first_name, p.last_name].filter(Boolean).join(' ') || p.username || (p.is_bot ? 'Бо' : 'Участник');
            const av = p.avatar_url ? `<img src="${p.avatar_url}" style="width:100%;height:100%;object-fit:cover;">` : (name[0] || '?').toUpperCase();
            return `<div style="display:flex;align-items:center;gap:12px;padding:10px 12px;background:var(--bg2);border-radius:12px;border:1px solid var(--bg3);">
                <div style="width:44px;height:44px;border-radius:50%;background:var(--bg3);overflow:hidden;display:flex;align-items:center;justify-content:center;flex-shrink:0;">${av}</div>
                <div style="flex:1;min-width:0;"><div style="font-weight:600;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${name}</div>
                ${p.is_bot ? '<div style="font-size:12px;color:var(--fg-dim);">ассистент</div>' : ''}</div>
            </div>`;
        }).join('');

        container.innerHTML = `
        <div style="padding:15px;padding-bottom:80px;max-width:560px;margin:0 auto;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:20px;">
                <button onclick="window.closeGroupProfile()" style="background:transparent;border:none;color:var(--fg);cursor:pointer;font-size:15px;display:flex;align-items:center;gap:6px;padding:6px 0;">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg>
                    Назад
                </button>
                <button id="gp-edit" style="background:var(--bg3);border:none;color:var(--fg);border-radius:12px;padding:8px 14px;cursor:pointer;font-size:13px;display:flex;align-items:center;gap:6px;">
                    ✏️ Редактировать
                </button>
            </div>
            <div style="display:flex;flex-direction:column;align-items:center;gap:8px;margin-bottom:20px;">
                <div style="width:110px;height:110px;border-radius:50%;background:var(--bg3);overflow:hidden;display:flex;align-items:center;justify-content:center;font-size:36px;color:var(--fg);box-shadow:0 4px 16px rgba(0,0,0,0.3);">
                    ${chat.avatar_url ? `<img src="${chat.avatar_url}" style="width:100%;height:100%;object-fit:cover;">` : (title[0] || 'Г').toUpperCase()}
                </div>
                <div style="font-size:22px;font-weight:700;text-align:center;">${title}</div>
                ${chat.description ? `<div style="font-size:14px;color:var(--fg-dim);text-align:center;line-height:1.4;max-width:400px;">${chat.description}</div>` : ''}
            </div>
            <div style="font-size:13px;color:var(--fg-dim);margin-bottom:10px;font-weight:600;">Участники (${(members||[]).length})</div>
            <div style="display:flex;flex-direction:column;gap:8px;">${membersHtml}</div>
        </div>`;
        container.querySelector('#gp-edit').onclick = () => openEdit(chat);
    }

    function openEdit(chat) {
        const overlay = document.createElement('div');
        overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.7);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;';
        overlay.innerHTML = `
        <div style="width:100%;max-width:480px;background:var(--bg2);border-radius:20px;padding:20px;color:var(--fg);max-height:82vh;overflow-y:auto;box-shadow:0 8px 32px rgba(0,0,0,0.5);">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                <div style="font-size:16px;font-weight:700;">Редактировать группу</div>
                <button id="ge-close" style="background:none;border:none;color:var(--fg-dim);font-size:20px;cursor:pointer;">×</button>
            </div>
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
                <div style="width:56px;height:56px;border-radius:50%;background:var(--bg3);overflow:hidden;display:flex;align-items:center;justify-content:center;">
                    ${chat.avatar_url ? `<img src="${chat.avatar_url}" style="width:100%;height:100%;object-fit:cover;">` : (chat.title||'Г')[0].toUpperCase()}
                </div>
                <label style="background:var(--bg3);border-radius:10px;padding:8px 12px;cursor:pointer;font-size:13px;">Загрузить аватар
                    <input id="ge-avatar" type="file" accept="image/*" style="display:none;">
                </label>
            </div>
            <input id="ge-title" value="${(chat.title||'').replace(/"/g,'&quot;')}" placeholder="Название" style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1px solid var(--bg3);background:var(--bg3);color:var(--fg);margin-bottom:10px;">
            <textarea id="ge-desc" placeholder="Описание" rows="3" style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1px solid var(--bg3);background:var(--bg3);color:var(--fg);margin-bottom:10px;">${chat.description || ''}</textarea>
            <button id="ge-save" style="width:100%;padding:12px;border-radius:12px;border:none;background:var(--accent);color:#fff;font-weight:600;cursor:pointer;">Сохранить</button>
        </div>`;
        document.body.appendChild(overlay);
        overlay.querySelector('#ge-close').onclick = () => overlay.remove();
        overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });

        let newAvatarUrl = chat.avatar_url || '';
        overlay.querySelector('#ge-avatar').onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            try {
                const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
                const path = `group/${chatId}/avatar.${ext}`;
                const { error } = await db.storage.from('avatars').upload(path, file, { upsert: true });
                if (error) throw error;
                const { data } = db.storage.from('avatars').getPublicUrl(path);
                newAvatarUrl = data.publicUrl + '?t=' + Date.now();
                console.log('group avatar uploaded:', newAvatarUrl);
            } catch (err) { alert('Ошибка загрузки аватара: ' + err.message); }
        };

        overlay.querySelector('#ge-save').onclick = async () => {
            const title = overlay.querySelector('#ge-title').value.trim() || 'Групповой чат';
            const desc = overlay.querySelector('#ge-desc').value.trim();
            try {
                const { error } = await db.from('chats').update({ title, description: desc, avatar_url: newAvatarUrl || null }).eq('id', chatId);
                if (error) throw error;
                overlay.remove();
                await render();
            } catch (err) { alert('Ошибка сохранения: ' + err.message); }
        };
    }

    window.closeGroupProfile = () => {
        if (nav) nav.style.display = '';
        if (typeof window.renderSocialScreen === 'function') window.renderSocialScreen();
    };

    await render();
}

window.openGroupProfile = openGroupProfile;
