import { db } from '../api/supabase.js';
import { getCurrentUserId, getOrCreateDirectChat } from './api.js';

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
            .select('id, display_id, first_name, last_name, username, avatar_url, city, position, role, skills')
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
        const skills = (profile.skills || []).slice(0, 10);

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
    } catch (e) {
        container.innerHTML = `<div style="padding: 20px; color: #ff453a;">Ошибка загрузки профиля: ${e.message}</div>`;
    }
}
