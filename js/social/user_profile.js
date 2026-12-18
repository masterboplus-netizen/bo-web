import { db } from '../api/supabase.js';
import { getCurrentUserId, getOrCreateDirectChat, pinChat, unpinChat, clearHistory } from './api.js';

function displayName(p) {
    if (!p) return 'Пользователь';
    const full = [p.first_name, p.last_name].filter(Boolean).join(' ').trim();
    return full || p.username || p.display_id || 'Пользователь';
}

export async function renderUserProfile(container, userId, ctx = {}) {
    container.innerHTML = '<div style="padding: 20px; color: var(--fg-dim); text-align: center;">Загрузка...</div>';

    try {
        const { data: profile, error } = await db
            .from('profiles')
            .select('id, display_id, first_name, last_name, username, avatar_url, city, position, role')
            .eq('id', userId)
            .single();

        if (error || !profile) {
            container.innerHTML = '<div style="padding: 20px; color: #ff453a;">Пользователь не найден</div>';
            return;
        }

        const name = displayName(profile);
        const initials = (name[0] || '?').toUpperCase();
        const avatarHtml = profile.avatar_url
            ? `<img src="${profile.avatar_url}" style="width:100%; height:100%; object-fit:cover;">`
            : initials;

        const cityRole = [profile.city, profile.position || profile.role].filter(Boolean).join(' · ');
        const skills = [];

        container.innerHTML = `
            <div style="display: flex; flex-direction: column; background: var(--bg); min-height: 100%;">
                <div style="padding: 15px; border-bottom: 1px solid var(--border); background: var(--bg2); display: flex; align-items: center; gap: 10px; padding-top: 25px;">
                    <div id="up-back" style="cursor: pointer; padding: 5px;">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--fg)" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg>
                    </div>
                    <div style="font-weight: bold; font-size: 16px;">Профиль</div>
                </div>

                <div style="padding: 20px; display: flex; flex-direction: column; align-items: center; gap: 12px;">
                    <div style="width: 96px; height: 96px; border-radius: 50%; background: var(--bg3); display: flex; align-items: center; justify-content: center; overflow: hidden; font-size: 32px; font-weight: 600; color: var(--fg);">
                        ${avatarHtml}
                    </div>
                    <div style="text-align: center;">
                        <div style="font-size: 20px; font-weight: 700; color: var(--fg);">${name}</div>
                        ${profile.username ? `<div style="font-size: 14px; color: var(--fg-dim); margin-top: 4px;">@${profile.username}</div>` : ''}
                        ${profile.display_id ? `<div style="font-size: 13px; color: var(--fg-dim); margin-top: 2px;">ID ${profile.display_id}</div>` : ''}
                    </div>

                    ${cityRole ? `<div style="font-size: 14px; color: var(--fg-dim); text-align: center;">${cityRole}</div>` : ''}

                    ${skills.length ? `
                        <div style="display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; margin-top: 4px;">
                            ${skills.map(s => `<span style="padding: 4px 10px; border-radius: 10px; background: var(--bg3); color: var(--fg); font-size: 12px;">${s}</span>`).join('')}
                        </div>` : ''}

                    <button id="up-write-btn" style="margin-top: 16px; width: 100%; max-width: 400px; padding: 14px; background: var(--accent); color: white; border: none; border-radius: 12px; font-size: 16px; font-weight: 600; cursor: pointer;">Написать</button>
                    <button id="up-coop-btn" style="width: 100%; max-width: 400px; padding: 12px; background: var(--bg3); color: var(--fg); border: none; border-radius: 12px; font-size: 15px; cursor: pointer;">Предложить сотрудничество</button>
                    <button id="up-personnel-btn" style="width: 100%; max-width: 400px; padding: 12px; background: var(--bg3); color: var(--fg); border: none; border-radius: 12px; font-size: 15px; cursor: pointer;">Открыть в Персонале</button>
                    <button id="up-share-btn" style="width: 100%; max-width: 400px; padding: 12px; background: var(--bg3); color: var(--fg); border: none; border-radius: 12px; font-size: 15px; cursor: pointer;">Поделиться контактом</button>
                    ${ctx.chatId ? `
                    <button id="up-pin-btn" style="width: 100%; max-width: 400px; padding: 12px; background: var(--bg3); color: var(--fg); border: none; border-radius: 12px; font-size: 15px; cursor: pointer;">${ctx.pinned ? 'Открепить чат' : 'Закрепить чат'}</button>
                    <button id="up-clear-btn" style="width: 100%; max-width: 400px; padding: 12px; background: var(--bg3); color: #ff453a; border: none; border-radius: 12px; font-size: 15px; cursor: pointer;">Очистить историю</button>
                    ` : ''}
                </div>
            </div>
        `;

        document.getElementById('up-back').onclick = () => {
            if (typeof ctx.onBack === 'function') ctx.onBack();
            else if (typeof window.renderSocialScreen === 'function') window.renderSocialScreen();
        };

        document.getElementById('up-write-btn').onclick = async () => {
            const me = await getCurrentUserId();
            const chatId = await getOrCreateDirectChat(me, userId);
            if (typeof window.openChat === 'function') window.openChat(chatId);
        };

        document.getElementById('up-coop-btn').onclick = () => {
            alert('Предложить сотрудничество — скоро');
        };
        document.getElementById('up-personnel-btn').onclick = () => {
            alert('Раздел «Персонал» — скоро');
        };
        const upPinBtn = document.getElementById('up-pin-btn');
        if (upPinBtn) {
            upPinBtn.onclick = async () => {
                try {
                    if (ctx.pinned) await unpinChat(ctx.chatId);
                    else await pinChat(ctx.chatId);
                    ctx.pinned = !ctx.pinned;
                    upPinBtn.textContent = ctx.pinned ? 'Открепить чат' : 'Закрепить чат';
                } catch (e) { alert('Ошибка: ' + e.message); }
            };
        }
        const upClearBtn = document.getElementById('up-clear-btn');
        if (upClearBtn) {
            upClearBtn.onclick = async () => {
                if (!confirm('Очистить историю только у себя? У собеседника история сохранится.')) return;
                try {
                    await clearHistory(ctx.chatId);
                    alert('История очищена у вас. У собеседника сохранена.');
                } catch (e) { alert('Ошибка: ' + e.message); }
            };
        }
        document.getElementById('up-share-btn').onclick = () => {
            const url = window.location.origin + window.location.pathname + '#profile/' + userId;
            const text = name + (profile.username ? ' (@' + profile.username + ')' : '') + ' в Master&Boss';
            const overlay = document.createElement('div');
            overlay.style.cssText = 'position:fixed; inset:0; z-index:99999; background:rgba(0,0,0,0.7); display:flex; align-items:flex-end; justify-content:center;';
            overlay.innerHTML = `
                <div style="width:100%; max-width:560px; background:var(--bg2); color:var(--fg); border-radius:20px 20px 0 0; border:1px solid var(--bg3); border-bottom:none; padding:16px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                        <div style="font-size:17px; font-weight:700;">Поделиться</div>
                        <button id="share-close" style="background:none; border:none; color:var(--fg-dim); font-size:22px; cursor:pointer;">×</button>
                    </div>
                    <div style="display:flex; flex-direction:column; gap:10px;">
                        <button id="share-sys" style="padding:14px; background:var(--bg3); color:var(--fg); border:none; border-radius:12px; font-size:15px; cursor:pointer;">Поделиться (система)</button>
                        <button id="share-copy" style="padding:14px; background:var(--bg3); color:var(--fg); border:none; border-radius:12px; font-size:15px; cursor:pointer;">Скопировать ссылку</button>
                        <button id="share-tg" style="padding:14px; background:var(--bg3); color:var(--fg); border:none; border-radius:12px; font-size:15px; cursor:pointer;">Telegram</button>
                        <button id="share-wa" style="padding:14px; background:var(--bg3); color:var(--fg); border:none; border-radius:12px; font-size:15px; cursor:pointer;">WhatsApp</button>
                        <button id="share-max" style="padding:14px; background:var(--bg3); color:var(--fg); border:none; border-radius:12px; font-size:15px; cursor:pointer;">MAX</button>
                        <button id="share-mb" style="padding:14px; background:var(--bg3); color:var(--fg); border:none; border-radius:12px; font-size:15px; cursor:pointer;">Поделиться в Master&Boss</button>
                    </div>
                </div>`;
            document.body.appendChild(overlay);
            overlay.querySelector('#share-close').onclick = () => overlay.remove();
            overlay.addEventListener('click', (ev) => { if (ev.target === overlay) overlay.remove(); });
            overlay.querySelector('#share-sys').onclick = async () => {
                if (navigator.share) {
                    try { await navigator.share({ title: 'Master&Boss', text, url }); } catch (e) {}
                } else {
                    alert('Системная шторка недоступна');
                }
                overlay.remove();
            };
            overlay.querySelector('#share-copy').onclick = async () => {
                try { await navigator.clipboard.writeText(url); alert('Ссылка скопирована'); } catch (e) { alert('Не удалось скопировать'); }
                overlay.remove();
            };
            overlay.querySelector('#share-tg').onclick = () => {
                window.open('https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text), '_blank');
                overlay.remove();
            };
            overlay.querySelector('#share-wa').onclick = () => {
                window.open('https://wa.me/?text=' + encodeURIComponent(text + ' ' + url), '_blank');
                overlay.remove();
            };
            overlay.querySelector('#share-max').onclick = () => {
                alert('MAX — скоро');
                overlay.remove();
            };
            overlay.querySelector('#share-mb').onclick = () => {
                alert('Поделиться в Master&Boss — скоро');
                overlay.remove();
            };
        };
    } catch (e) {
        container.innerHTML = `<div style="padding: 20px; color: #ff453a;">Ошибка загрузки профиля: ${e.message}</div>`;
    }
}
