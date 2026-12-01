import { fetchProfile, saveProfile, generateUsername, uploadAvatar, compressImage } from './profile_api.js';
import { POSITIONS } from './profile_constants.js';

let currentProfile = null;

export async function openAccountProfile() {
    const container = document.getElementById('app-content');
    container.innerHTML = '<div style="padding:20px; text-align:center; color:var(--fg-dim);">Загрузка профиля...</div>';

    try {
        currentProfile = await fetchProfile();
        
        if (!currentProfile.username) {
            currentProfile.username = generateUsername(currentProfile.first_name, currentProfile.id);
        }

        renderProfile(container, currentProfile);
        if (window.updateHeaderAvatar) window.updateHeaderAvatar(currentProfile.avatar_url);
    } catch (e) {
        container.innerHTML = `<div style="padding:20px; color:red;">Ошибка: ${e.message}</div>`;
    }
}

function renderProfile(container, p) {
    const posOptions = POSITIONS.map(pos => 
        `<option value="${pos}" ${p.position === pos ? 'selected' : ''}>${pos}</option>`
    ).join('');

    container.innerHTML = `
        <div style="padding:20px; max-width:600px; margin:0 auto; padding-bottom:100px;">
            <button onclick="window.openAccount()" style="background:transparent; border:none; color:var(--fg-dim); cursor:pointer; margin-bottom:15px; font-size:14px; display:flex; align-items:center; gap:8px;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
                Назад в личный кабинет
            </button>
            <h2 style="color:var(--fg); margin-bottom:20px;">Профиль</h2>

            <div style="display:flex; flex-direction:column; align-items:center; margin-bottom:20px;">
                <div style="width:100px; height:100px; border-radius:50%; background:var(--bg3); display:flex; align-items:center; justify-content:center; overflow:hidden; border:2px solid var(--accent); margin-bottom:10px;">
                    ${p.avatar_url ? `<img src="${p.avatar_url}" style="width:100%; height:100%; object-fit:cover;">` : '<span style="font-size:40px; color:var(--fg-dim);">👤</span>'}
                </div>
                <label style="background:var(--bg3); border:1px solid var(--border); color:var(--fg); padding:6px 12px; border-radius:8px; font-size:12px; cursor:pointer; display:inline-block;">Изменить фото<input type="file" id="avatar-upload" accept="image/*" style="display:none;" onchange="window.handleAvatarUpload(event)"></label>
            </div>

            <div style="display:flex; flex-direction:column; gap:15px;">
                <div style="display:flex; gap:10px;">
                    <div style="flex:1; background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:12px;">
                        <div style="color:var(--fg-dim); font-size:11px; margin-bottom:4px;">Имя</div>
                        <input type="text" id="prof-first" value="${p.first_name || ''}" placeholder="Иван" style="width:100%; background:transparent; border:none; color:var(--fg); font-size:15px; outline:none;">
                    </div>
                    <div style="flex:1; background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:12px;">
                        <div style="color:var(--fg-dim); font-size:11px; margin-bottom:4px;">Фамилия</div>
                        <input type="text" id="prof-last" value="${p.last_name || ''}" placeholder="Иванов" style="width:100%; background:transparent; border:none; color:var(--fg); font-size:15px; outline:none;">
                    </div>
                </div>

                <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:12px; display:flex; justify-content:space-between; align-items:center;">
                    <div style="flex:1;">
                        <div style="color:var(--fg-dim); font-size:11px; margin-bottom:4px;">Никнейм</div>
                        <input type="text" id="prof-username" value="${p.username || ''}" placeholder="@username" style="width:100%; background:transparent; border:none; color:var(--fg); font-size:15px; outline:none;">
                    </div>
                    <button onclick="window.genUsername()" style="background:transparent; border:none; color:var(--accent); font-size:12px; cursor:pointer;">Сгенерировать</button>
                </div>

                <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:12px; display:flex; justify-content:space-between; align-items:center;">
                    <div style="flex:1;">
                        <div style="color:var(--fg-dim); font-size:11px; margin-bottom:4px;">Телефон</div>
                        <input type="tel" id="prof-phone" value="${p.phone || ''}" placeholder="+7 (999) 123-45-67" style="width:100%; background:transparent; border:none; color:var(--fg); font-size:15px; outline:none;">
                    </div>
                    <label style="display:flex; align-items:center; gap:8px; cursor:pointer;">
                        <span style="font-size:12px; color:var(--fg-dim);">Показывать</span>
                        <input type="checkbox" id="prof-phone-public" ${p.phone_public ? 'checked' : ''} style="width:16px; height:16px; accent-color:var(--accent);">
                    </label>
                </div>

                <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:12px;">
                    <div style="color:var(--fg-dim); font-size:11px; margin-bottom:4px;">Компания</div>
                    <input type="text" id="prof-company" value="${p.company_name || ''}" placeholder="Название компании" style="width:100%; background:transparent; border:none; color:var(--fg); font-size:15px; outline:none;">
                </div>

                <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:12px;">
                    <div style="color:var(--fg-dim); font-size:11px; margin-bottom:4px;">Должность</div>
                    <select id="prof-position" style="width:100%; background:transparent; border:none; color:var(--fg); font-size:15px; outline:none;">
                        <option value="">Выберите</option>
                        ${posOptions}
                    </select>
                </div>

                <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:12px; display:flex; justify-content:space-between; align-items:center;">
                    <div>
                        <div style="color:var(--fg); font-size:14px; font-weight:600;">Ищу работу</div>
                        <div style="color:var(--fg-dim); font-size:11px;">Показывать профиль работодателям</div>
                    </div>
                    <input type="checkbox" id="prof-looking" ${p.looking_for_job ? 'checked' : ''} style="width:20px; height:20px; accent-color:var(--accent);">
                </div>

                <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:12px;">
                    <div style="color:var(--fg-dim); font-size:11px; margin-bottom:4px;">О себе</div>
                    <textarea id="prof-bio" rows="3" placeholder="Расскажите о своем опыте..." style="width:100%; background:transparent; border:none; color:var(--fg); font-size:15px; outline:none; resize:none;">${p.bio || ''}</textarea>
                </div>

                <button id="prof-save-btn" onclick="window.saveProf()" style="background:var(--accent); color:white; border:none; border-radius:10px; padding:14px; font-size:16px; font-weight:600; cursor:pointer; margin-top:10px;">
                    Сохранить
                </button>
            </div>
        </div>
    `;
}

window.genUsername = () => {
    const num = Math.floor(1000 + Math.random() * 9000);
    document.getElementById('prof-username').value = `user_${num}`;
};

window.saveProf = async function() {
    const btn = document.getElementById('prof-save-btn');
    btn.innerText = 'Сохранение...';
    btn.disabled = true;

    try {
        const updates = {
            id: currentProfile.id,
            first_name: document.getElementById('prof-first').value,
            last_name: document.getElementById('prof-last').value,
            username: document.getElementById('prof-username').value,
            phone: document.getElementById('prof-phone').value,
            phone_public: document.getElementById('prof-phone-public').checked,
            company_name: document.getElementById('prof-company').value,
            position: document.getElementById('prof-position').value,
            looking_for_job: document.getElementById('prof-looking').checked,
            bio: document.getElementById('prof-bio').value,
            updated_at: new Date().toISOString()
        };
        
        await saveProfile(updates);
        btn.innerText = '✅ Сохранено';
        setTimeout(() => { btn.innerText = 'Сохранить'; btn.disabled = false; }, 2000);
    } catch (e) {
        alert('Ошибка: ' + e.message);
        btn.innerText = 'Сохранить';
        btn.disabled = false;
    }
};

window.handleAvatarUpload = async function(event) {
    let file = event.target.files[0];
    if (!file) return;

    try {
        // Сжимаем перед загрузкой
        file = await compressImage(file, 400, 0.8);
        const url = await uploadAvatar(file);
        if (url) {
            await saveProfile({ id: currentProfile.id, avatar_url: url });
            currentProfile.avatar_url = url;
            if (window.updateHeaderAvatar) window.updateHeaderAvatar(url);
            // Перерисовываем профиль
            window.openAccountProfile();
        }
    } catch (e) {
        alert('Ошибка загрузки фото: ' + e.message);
    }
};

window.updateHeaderAvatar = function(url) {
    const avatarDiv = document.querySelector('#app-header > div:last-child > div:last-child');
    if (avatarDiv) {
        if (url) {
            avatarDiv.innerHTML = `<img src="${url}" style="width:100%; height:100%; object-fit:cover; border-radius:50%;">`;
        } else {
            avatarDiv.innerText = 'А';
        }
    }
};

window.openAccountProfile = openAccountProfile;
