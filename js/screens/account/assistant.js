import { db } from '../../api/supabase.js';
import { getCurrentUserId } from '../../social/api.js';

const OPTIONS = {
    gender: [
        { value: 'neutral', label: 'Нейтральный' },
        { value: 'male', label: 'Мужской' },
        { value: 'female', label: 'Женский' }
    ],
    tone: [
        { value: 'friendly', label: 'Дружелюбный' },
        { value: 'formal', label: 'Формальный' },
        { value: 'short', label: 'Короткий' },
        { value: 'playful', label: 'Игривый' }
    ],
    style: [
        { value: 'balanced', label: 'Сбалансированный' },
        { value: 'brief', label: 'Краткий' },
        { value: 'detailed', label: 'Подробный' }
    ],
    language: [
        { value: 'ru', label: 'Русский' },
        { value: 'en', label: 'English' }
    ]
};

const LABELS = { gender: 'Пол', tone: 'Тон', style: 'Стиль', language: 'Язык' };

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

    const labelOf = (key, val) => (OPTIONS[key].find(o => o.value === val) || OPTIONS[key][0]).label;

    const render = () => {
        app.innerHTML = `
            <div style="padding:20px; max-width:600px; margin:0 auto; padding-bottom:100px;">
                <button onclick="window.openAccount()" style="background:transparent; border:none; color:var(--fg-dim); cursor:pointer; margin-bottom:15px; font-size:14px; display:flex; align-items:center; gap:8px;">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
                    Назад
                </button>
                <h2 style="color:var(--fg); margin-bottom:20px;">Настройки ассистента</h2>

                ${Object.keys(LABELS).map(key => `
                    <div style="margin-bottom:14px;">
                        <div style="font-size:13px; color:var(--fg-dim); margin-bottom:4px;">${LABELS[key]}</div>
                        <div onclick="window.__asOpen('${key}')" style="width:100%; padding:12px 14px; border-radius:10px; border:1px solid var(--border); background:var(--bg3); color:var(--fg); cursor:pointer; display:flex; justify-content:space-between; align-items:center;">
                            <span>${labelOf(key, s[key])}</span>
                            <span style="color:var(--fg-dim);">▾</span>
                        </div>
                    </div>
                `).join('')}

                
<button id="as-diag-btn" style="width:100%; padding:12px; background:var(--bg3); color:var(--fg); border:none; border-radius:12px; font-size:14px; cursor:pointer; margin-top:10px;">Проверить push</button>
<div id="as-diag" style="font-size:13px; color:var(--fg-dim); margin-top:10px; white-space:pre-wrap;"></div>
<button id="as-save-btn" style="width:100%; padding:12px; background:var(--accent); color:#fff; border:none; border-radius:12px; font-size:15px; font-weight:600; cursor:pointer; margin-top:8px;">Сохранить</button>
                <div id="as-status" style="font-size:13px; color:var(--fg-dim); margin-top:10px;"></div>
            </div>
        `;

        const saveBtn = document.getElementById('as-save-btn');

        const diagBtn = document.getElementById('as-diag-btn');
        const diag = document.getElementById('as-diag');
        if (diagBtn) {
            diagBtn.onclick = async () => {
                let out = '';
                try {
                    out += 'Notification.permission: ' + Notification.permission + '\n';
                    const reg = await navigator.serviceWorker.getRegistration();
                    out += 'SW registration: ' + (reg ? 'есть' : 'нет') + '\n';
                    const sub = reg ? await reg.pushManager.getSubscription() : null;
                    out += 'Push subscription: ' + (sub ? sub.endpoint.slice(0, 60) + '...' : 'нет') + '\n';
                    if (reg) {
                        await reg.showNotification('Тест показа', { body: 'Проверка SW showNotification', icon: '/icon-192.png' });
                        out += 'showNotification вызван — смотри шторку\n';
                    }
                } catch (e) {
                    out += 'Ошибка: ' + (e.message || e) + '\n';
                }
                if (diag) diag.textContent = out;
            };
        }

        const status = document.getElementById('as-status');
        saveBtn.onclick = async () => {
            try {
                const { error } = await db.from('assistant_settings').upsert({
                    user_id: userId,
                    gender: s.gender,
                    tone: s.tone,
                    style: s.style,
                    language: s.language,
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
    };

    window.__asOpen = (key) => {
        const modal = document.createElement('div');
        modal.id = 'as-modal';
        modal.style.cssText = 'position:fixed; inset:0; z-index:99999; display:flex; align-items:center; justify-content:center; background:rgba(0,0,0,0.55); padding:20px;';
        modal.innerHTML = `
            <div style="width:100%; max-width:360px; background:var(--bg2); border:1px solid var(--border); border-radius:16px; overflow:hidden;">
                <div style="max-height:60vh; overflow-y:auto;">
                    ${OPTIONS[key].map(o => `
                        <div onclick="window.__asSelect('${key}','${o.value}')" style="padding:14px 16px; display:flex; justify-content:space-between; align-items:center; cursor:pointer; color:var(--fg); border-bottom:1px solid var(--border);">
                            <span>${o.label}</span>
                            ${s[key] === o.value ? '<span style="color:var(--accent); font-weight:700;">✓</span>' : '<span style="width:18px;"></span>'}
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
        modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
        document.body.appendChild(modal);
    };

    window.__asSelect = (key, val) => {
        s[key] = val;
        document.getElementById('as-modal')?.remove();
        render();
    };

    render();
}

window.openAccountAssistant = openAccountAssistant;
