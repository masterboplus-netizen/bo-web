import { db } from '../api/supabase.js';
import { getCurrentUserId, getOrCreateDirectChat, pinChat, unpinChat, clearHistory } from './api.js';

function displayName(p) {
    if (!p) return 'Пользователь';
    const full = [p.first_name, p.last_name].filter(Boolean).join(' ').trim();
    return full || p.username || p.display_id || 'Пользователь';
}

export async function renderUserProfile(container, userId, ctx = {}) {
    const appContent = document.getElementById('app-content');
    if (appContent) {
        appContent.style.padding = '';
        appContent.style.overflow = 'auto';
        appContent.style.height = '';
        appContent.style.maxHeight = '';
        appContent.style.display = 'block';
        appContent.style.flexDirection = '';
        appContent.style.flexGrow = '';
        appContent.style.flexShrink = '';
        appContent.style.flexBasis = '';
        appContent.style.boxSizing = '';
    }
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

        const _meId = await getCurrentUserId().catch(() => null);
        const isOwnProfile = _meId && _meId === userId;
        let assistantSettings = null;
        if (isOwnProfile) {
            try {
                const { data: _as } = await db
                    .from('assistant_settings')
                    .select('gender, tone, language, style')
                    .eq('user_id', userId)
                    .maybeSingle();
                assistantSettings = _as || null;
            } catch (e) { console.warn('assistant_settings load:', e); }
        }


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

                    ${isOwnProfile ? `
            <div style="width:100%; max-width:400px; margin-top:8px; padding:14px; border:1px solid var(--border); border-radius:12px; background:var(--bg2); text-align:left;">
                <div style="font-weight:600; font-size:15px; margin-bottom:10px;">Настройки ассистента</div>
                <label style="display:block; font-size:13px; color:var(--fg-dim); margin-bottom:4px;">Пол</label>
                <select id="as-gender" style="width:100%; padding:8px 10px; margin-bottom:10px; border-radius:8px; border:1px solid var(--border); background:var(--bg3); color:var(--fg);">
                    <option value="neutral" ${(!assistantSettings?.gender || assistantSettings.gender === 'neutral') ? 'selected' : ''}>Нейтральный</option>
                    <option value="male" ${assistantSettings?.gender === 'male' ? 'selected' : ''}>Мужской</option>
                    <option value="female" ${assistantSettings?.gender === 'female' ? 'selected' : ''}>Женский</option>
                </select>
                <label style="display:block; font-size:13px; color:var(--fg-dim); margin-bottom:4px;">Тон</label>
                <select id="as-tone" style="width:100%; padding:8px 10px; margin-bottom:10px; border-radius:8px; border:1px solid var(--border); background:var(--bg3); color:var(--fg);">
                    <option value="friendly" ${(!assistantSettings?.tone || assistantSettings.tone === 'friendly') ? 'selected' : ''}>Дружелюбный</option>
                    <option value="formal" ${assistantSettings?.tone === 'formal' ? 'selected' : ''}>Формальный</option>
                    <option value="short" ${assistantSettings?.tone === 'short' ? 'selected' : ''}>Короткий</option>
                    <option value="playful" ${assistantSettings?.tone === 'playful' ? 'selected' : ''}>Игривый</option>
                </select>
                <label style="display:block; font-size:13px; color:var(--fg-dim); margin-bottom:4px;">Стиль</label>
                <select id="as-style" style="width:100%; padding:8px 10px; margin-bottom:10px; border-radius:8px; border:1px solid var(--border); background:var(--bg3); color:var(--fg);">
                    <option value="balanced" ${(!assistantSettings?.style || assistantSettings.style === 'balanced') ? 'selected' : ''}>Сбалансированный</option>
                    <option value="brief" ${assistantSettings?.style === 'brief' ? 'selected' : ''}>Краткий</option>
                    <option value="detailed" ${assistantSettings?.style === 'detailed' ? 'selected' : ''}>Подробный</option>
                </select>
                <label style="display:block; font-size:13px; color:var(--fg-dim); margin-bottom:4px;">Язык</label>
                <select id="as-language" style="width:100%; padding:8px 10px; margin-bottom:10px; border-radius:8px; border:1px solid var(--border); background:var(--bg3); color:var(--fg);">
                    <option value="ru" ${(!assistantSettings?.language || assistantSettings.language === 'ru') ? 'selected' : ''}>Русский</option>
                    <option value="en" ${assistantSettings?.language === 'en' ? 'selected' : ''}>English</option>
                </select>
                <button id="as-save-btn" style="width:100%; padding:10px; background:var(--accent); color:#fff; border:none; border-radius:10px; font-size:14px; font-weight:600; cursor:pointer;">Сохранить настройки</button>
                <div id="as-status" style="font-size:12px; color:var(--fg-dim); margin-top:8px;"></div>
            </div>` : ''}
            <button id="up-write-btn" style="margin-top: 16px; width: 100%; max-width: 400px; padding: 14px; background: var(--accent); color: white; border: none; border-radius: 12px; font-size: 16px; font-weight: 600; cursor: pointer;">Написать</button>
                    <button id="up-coop-btn" style="width: 100%; max-width: 400px; padding: 12px; background: var(--bg3); color: var(--fg); border: none; border-radius: 12px; font-size: 15px; cursor: pointer;">Предложить сотрудничество</button>
                    <button id="up-personnel-btn" style="width: 100%; max-width: 400px; padding: 12px; background: var(--bg3); color: var(--fg); border: none; border-radius: 12px; font-size: 15px; cursor: pointer;">Открыть в Персонале</button>
                    <button id="up-share-btn" style="width: 100%; max-width: 400px; padding: 12px; background: var(--bg3); color: var(--fg); border: none; border-radius: 12px; font-size: 15px; cursor: pointer;">Поделиться контактом</button>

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

    // --- Настройки ассистента: сохранение ---
    setTimeout(() => {
        const _saveBtn = document.getElementById('as-save-btn');
        const _status = document.getElementById('as-status');
        if (!_saveBtn) return;
        _saveBtn.onclick = async () => {
            try {
                const gender = document.getElementById('as-gender')?.value || 'neutral';
                const tone = document.getElementById('as-tone')?.value || 'friendly';
                const style = document.getElementById('as-style')?.value || 'balanced';
                const language = document.getElementById('as-language')?.value || 'ru';
                const { error } = await db.from('assistant_settings').upsert({
                    user_id: userId, gender, tone, style, language, updated_at: new Date().toISOString()
                }, { onConflict: 'user_id' });
                if (error) throw error;
                if (_status) { _status.textContent = 'Сохранено'; _status.style.color = '#43C98B'; }
            } catch (e) {
                if (_status) { _status.textContent = 'Ошибка: ' + (e.message || e); _status.style.color = '#ff6b6b'; }
            }
        };
    }, 0);

}
