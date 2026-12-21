import { db } from '../../api/supabase.js';
import { getCurrentUserId } from '../../social/api.js';

export async function openAccountAssistant() {
    const app = document.getElementById('app-content');
    if (!app) return;
    app.innerHTML = '<div style="padding:20px; color:var(--fg-dim);">Загрузка...</div>';

    const userId = await getCurrentUserId().catch(() => null);
    let s = { gender: 'neutral', tone: 'friendly', style: 'balanced', language: 'ru' };
    if (userId) {
        try {
            const { data } = await db.from('assistant_settings')
                .select('gender, tone, style, language')
                .eq('user_id', userId)
                .maybeSingle();
            if (data) s = { ...s, ...data };
        } catch (e) { console.warn('assistant settings load', e); }
    }

    app.innerHTML = `
        <div style="padding:20px; max-width:600px; margin:0 auto; padding-bottom:100px;">
            <button onclick="window.openAccount()" style="background:transparent; border:none; color:var(--fg-dim); cursor:pointer; margin-bottom:15px; font-size:14px; display:flex; align-items:center; gap:8px;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
                Назад
            </button>
            <h2 style="color:var(--fg); margin-bottom:20px;">Настройки ассистента</h2>

            <label style="display:block; font-size:13px; color:var(--fg-dim); margin-bottom:4px;">Пол</label>
            <select id="as-gender" style="width:100%; padding:10px; margin-bottom:14px; border-radius:10px; border:1px solid var(--border); background:var(--bg3); color:var(--fg);">
                <option value="neutral" ${s.gender === 'neutral' ? 'selected' : ''}>Нейтральный</option>
                <option value="male" ${s.gender === 'male' ? 'selected' : ''}>Мужской</option>
                <option value="female" ${s.gender === 'female' ? 'selected' : ''}>Женский</option>
            </select>

            <label style="display:block; font-size:13px; color:var(--fg-dim); margin-bottom:4px;">Тон</label>
            <select id="as-tone" style="width:100%; padding:10px; margin-bottom:14px; border-radius:10px; border:1px solid var(--border); background:var(--bg3); color:var(--fg);">
                <option value="friendly" ${s.tone === 'friendly' ? 'selected' : ''}>Дружелюбный</option>
                <option value="formal" ${s.tone === 'formal' ? 'selected' : ''}>Формальный</option>
                <option value="short" ${s.tone === 'short' ? 'selected' : ''}>Короткий</option>
                <option value="playful" ${s.tone === 'playful' ? 'selected' : ''}>Игривый</option>
            </select>

            <label style="display:block; font-size:13px; color:var(--fg-dim); margin-bottom:4px;">Стиль</label>
            <select id="as-style" style="width:100%; padding:10px; margin-bottom:14px; border-radius:10px; border:1px solid var(--border); background:var(--bg3); color:var(--fg);">
                <option value="balanced" ${s.style === 'balanced' ? 'selected' : ''}>Сбалансированный</option>
                <option value="brief" ${s.style === 'brief' ? 'selected' : ''}>Краткий</option>
                <option value="detailed" ${s.style === 'detailed' ? 'selected' : ''}>Подробный</option>
            </select>

            <label style="display:block; font-size:13px; color:var(--fg-dim); margin-bottom:4px;">Язык</label>
            <select id="as-language" style="width:100%; padding:10px; margin-bottom:18px; border-radius:10px; border:1px solid var(--border); background:var(--bg3); color:var(--fg);">
                <option value="ru" ${s.language === 'ru' ? 'selected' : ''}>Русский</option>
                <option value="en" ${s.language === 'en' ? 'selected' : ''}>English</option>
            </select>

            <button id="as-save-btn" style="width:100%; padding:12px; background:var(--accent); color:#fff; border:none; border-radius:12px; font-size:15px; font-weight:600; cursor:pointer;">Сохранить</button>
            <div id="as-status" style="font-size:13px; color:var(--fg-dim); margin-top:10px;"></div>
        </div>
    `;

    const saveBtn = document.getElementById('as-save-btn');
    const status = document.getElementById('as-status');
    saveBtn.onclick = async () => {
        try {
            const gender = document.getElementById('as-gender').value;
            const tone = document.getElementById('as-tone').value;
            const style = document.getElementById('as-style').value;
            const language = document.getElementById('as-language').value;
            const { error } = await db.from('assistant_settings').upsert({
                user_id: userId, gender, tone, style, language,
                updated_at: new Date().toISOString()
            }, { onConflict: 'user_id' });
            if (error) throw error;
            status.textContent = 'Сохранено';
            status.style.color = '#43C98B';
        } catch (e) {
            status.textContent = 'Ошибка: ' + (e.message || e);
            status.style.color = '#ff6b6b';
        }
    };
}

window.openAccountAssistant = openAccountAssistant;
