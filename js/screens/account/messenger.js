// ===== НАСТРОЙКИ МЕССЕНДЖЕРА (отдельный экран из ЛК) =====
import { fetchProfile, fetchMessengerSettings, saveMessengerSettings } from './profile_api.js';

function toggle(key, label, checked) {
    return `
      <label style="display:flex; justify-content:space-between; align-items:center; padding:12px 0; border-bottom:1px solid var(--bg3); cursor:pointer;">
        <span style="color:var(--fg); font-size:15px;">${label}</span>
        <input type="checkbox" class="msgr-toggle" data-key="${key}" ${checked ? 'checked' : ''} style="width:20px; height:20px; accent-color:var(--accent);">
      </label>
    `;
}

export async function openMessengerSettings() {
    const container = document.getElementById('app-content');
    if (!container) return;
    container.innerHTML = '<div style="padding:20px; color:var(--fg-dim); text-align:center;">Загрузка...</div>';

    try {
        const profile = await fetchProfile();
        const s = await fetchMessengerSettings(profile.id);

        container.innerHTML = `
          <div style="padding:20px; max-width:600px; margin:0 auto; padding-bottom:100px;">
            <button onclick="window.openAccount()" style="background:transparent; border:none; color:var(--fg-dim); cursor:pointer; margin-bottom:15px; font-size:14px; display:flex; align-items:center; gap:8px;">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
              Назад в личный кабинет
            </button>
            <h2 style="color:var(--fg); margin:0 0 20px;">Мессенджер</h2>

            <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:12px 16px; margin-bottom:16px;">
              <div style="color:var(--fg-dim); font-size:12px; margin-bottom:6px;">Статус и уведомления</div>
              ${toggle('show_online', 'Показывать статус «в сети»', s.show_online !== false)}
              ${toggle('notify_messages', 'Уведомления о сообщениях', s.notify_messages !== false)}
            </div>

            <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:12px 16px; margin-bottom:16px;">
              <div style="color:var(--fg-dim); font-size:12px; margin-bottom:6px;">Кто может найти меня в поиске</div>
              ${toggle('search_name', 'По имени и фамилии', s.search_name !== false)}
              ${toggle('search_city', 'По городу', s.search_city !== false)}
              ${toggle('search_position', 'По должности', s.search_position !== false)}
              ${toggle('search_skills', 'По навыкам', s.search_skills !== false)}
              ${toggle('search_company', 'По компании', s.search_company !== false)}
              ${toggle('search_username', 'По username', s.search_username !== false)}
            </div>

            <button id="msgr-save-btn" style="width:100%; padding:14px; background:var(--accent); color:white; border:none; border-radius:10px; font-size:16px; font-weight:600; cursor:pointer;">
              Сохранить
            </button>
          </div>
        `;

        document.getElementById('msgr-save-btn').onclick = async () => {
            const btn = document.getElementById('msgr-save-btn');
            btn.disabled = true; btn.textContent = 'Сохранение...';
            try {
                const settings = {};
                document.querySelectorAll('.msgr-toggle').forEach(cb => {
                    settings[cb.getAttribute('data-key')] = cb.checked;
                });
                await saveMessengerSettings(profile.id, settings);
                window.showToast?.('✅ Настройки мессенджера сохранены');
                btn.disabled = false; btn.textContent = 'Сохранить';
            } catch (e) {
                alert('Ошибка: ' + e.message);
                btn.disabled = false; btn.textContent = 'Сохранить';
            }
        };
    } catch (e) {
        container.innerHTML = `<div style="padding:20px; color:red;">Ошибка: ${e.message}</div>`;
    }
}
