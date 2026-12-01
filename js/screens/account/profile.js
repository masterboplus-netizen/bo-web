import { fetchProfile, saveProfile, generateUsername, uploadAvatar, compressImage, fetchSkills, addSkill, deleteSkill, isUsernameAvailable, fetchCompanies, createCompany } from './profile_api.js';
import { SKILL_CATEGORIES } from './profile_constants.js';
import { POSITIONS } from './profile_constants.js';

let currentProfile = null;
let currentSkills = [];
let currentCompanies = [];

export async function openAccountProfile() {
    const container = document.getElementById('app-content');
    container.innerHTML = '<div style="padding:20px; text-align:center; color:var(--fg-dim);">Загрузка профиля...</div>';

    try {
        currentProfile = await fetchProfile();
        currentSkills = await fetchSkills(currentProfile.id);
        currentCompanies = await fetchCompanies();
        
        if (!currentProfile.username) {
            currentProfile.username = generateUsername(currentProfile.first_name, currentProfile.id);
        }

        renderProfile(container, currentProfile);
        // Обработчик выбора "Добавить новую компанию"
        setTimeout(() => {
            const sel = document.getElementById('prof-company');
            const inp = document.getElementById('prof-new-company');
            if (sel && inp) {
                sel.onchange = () => {
                    if (sel.value === 'new') {
                        inp.style.display = 'block';
                        inp.focus();
                    } else {
                        inp.style.display = 'none';
                    }
                };
            }
        }, 100);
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
                    <select id="prof-company" style="width:100%; background:transparent; border:none; color:var(--fg); font-size:15px; outline:none;">
                        <option value="">Не выбрана</option>
                        ${currentCompanies.map(c => `<option value="${c.id}" ${p.company_id === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
                        <option value="new">+ Добавить новую...</option>
                    </select>
                    <input type="text" id="prof-new-company" placeholder="Название новой компании" style="display:none; width:100%; margin-top:8px; padding:8px; background:var(--bg3); border:1px solid var(--border); border-radius:6px; color:var(--fg); font-size:14px; box-sizing:border-box;">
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

                <!-- Роль -->
                <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:12px;">
                    <div style="color:var(--fg-dim); font-size:11px; margin-bottom:4px;">Роль в системе</div>
                    <select id="prof-role" style="width:100%; background:transparent; border:none; color:var(--fg); font-size:15px; outline:none;">
                        <option value="master" ${p.role === 'master' ? 'selected' : ''}>Мастер / Прораб</option>
                        <option value="customer" ${p.role === 'customer' ? 'selected' : ''}>Заказчик</option>
                        <option value="manager" ${p.role === 'manager' ? 'selected' : ''}>Менеджер</option>
                    </select>
                </div>

                <!-- Страна -->
                <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:12px;">
                    <div style="color:var(--fg-dim); font-size:11px; margin-bottom:4px;">Страна</div>
                    <input type="text" id="prof-country" value="${p.country || ''}" placeholder="Россия" style="width:100%; background:transparent; border:none; color:var(--fg); font-size:15px; outline:none;">
                </div>

                <!-- Город -->
                <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:12px;">
                    <div style="color:var(--fg-dim); font-size:11px; margin-bottom:4px;">Город</div>
                    <input type="text" id="prof-city" value="${p.city || ''}" placeholder="Москва" style="width:100%; background:transparent; border:none; color:var(--fg); font-size:15px; outline:none;">
                </div>

                <!-- Общий опыт -->
                <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:12px;">
                    <div style="color:var(--fg-dim); font-size:11px; margin-bottom:4px;">Общий опыт работы (лет)</div>
                    <input type="number" id="prof-experience" value="${p.experience_years || 0}" placeholder="5" style="width:100%; background:transparent; border:none; color:var(--fg); font-size:15px; outline:none;">
                </div>

                <!-- Соцсети -->
                <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:12px;">
                    <div style="color:var(--fg-dim); font-size:11px; margin-bottom:4px;">Ссылки на соцсети (Telegram, VK)</div>
                    <input type="text" id="prof-social" value="${p.social_links || ''}" placeholder="@username или ссылка" style="width:100%; background:transparent; border:none; color:var(--fg); font-size:15px; outline:none;">
                </div>

                <!-- Блок навыков -->
                <div style="margin-top:10px; border-top:1px solid var(--border); padding-top:15px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                        <h3 style="color:var(--fg); margin:0; font-size:16px;">Навыки и квалификация</h3>
                        <button onclick="window.openAddSkillModal()" style="background:var(--accent); color:white; border:none; border-radius:8px; padding:6px 12px; font-size:12px; cursor:pointer;">+ Добавить</button>
                    </div>
                    <div id="skills-list-container">
                        ${currentSkills.map(sk => `
                            <div style="background:var(--bg3); border-radius:10px; padding:12px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center;">
                                <div>
                                    <div style="color:var(--fg); font-weight:600; font-size:14px;">${sk.profession}</div>
                                    <div style="color:var(--fg-dim); font-size:12px;">${sk.category}${sk.rank ? ', ' + sk.rank : ''}${sk.experience_years ? ' • Опыт: ' + sk.experience_years + ' лет' : ''} ${sk.document ? '(' + sk.document + ')' : ''}</div>
                                </div>
                                <button onclick="window.removeSkill('${sk.id}')" style="background:transparent; border:none; color:#ff4444; cursor:pointer; font-size:16px;">✕</button>
                            </div>
                        `).join('') || '<div style="color:var(--fg-dim); font-size:13px; text-align:center; padding:10px;">Навыки не добавлены</div>'}
                    </div>
                </div>

                <button id="prof-save-btn" onclick="window.saveProf()" style="background:var(--accent); color:white; border:none; border-radius:10px; padding:14px; font-size:16px; font-weight:600; cursor:pointer; margin-top:10px;">
                    Сохранить
                </button>
            </div>
        </div>
    `;
}

window.genUsername = async () => {
    let attempts = 0;
    while (attempts < 10) {
        const num = Math.floor(1000 + Math.random() * 9000);
        const candidate = `user_${num}`;
        const available = await isUsernameAvailable(candidate, currentProfile.id);
        if (available) {
            document.getElementById('prof-username').value = candidate;
            return;
        }
        attempts++;
    }
    alert('Не удалось сгенерировать свободный ник, попробуйте вручную.');
};

window.saveProf = async function() {
    const btn = document.getElementById('prof-save-btn');
    const origText = btn.innerText;
    
    // 1. Проверяем никнейм перед сохранением
    const newUsername = document.getElementById('prof-username').value.trim();
    if (newUsername) {
        btn.innerText = 'Проверка ника...';
        btn.disabled = true;
        try {
            const isAvailable = await isUsernameAvailable(newUsername, currentProfile.id);
            if (!isAvailable) {
                alert('Этот никнейм уже занят. Пожалуйста, выберите другой или нажмите "Сгенерировать".');
                btn.innerText = origText;
                btn.disabled = false;
                return;
            }
        } catch (e) {
            alert('Ошибка проверки ника: ' + e.message);
            btn.innerText = origText;
            btn.disabled = false;
            return;
        }
    }

    // 2. Сохраняем
    btn.innerText = 'Сохранение...';
    try {
        // Валидация телефона (только цифры, +, -, пробелы, скобки)
        const phoneVal = document.getElementById('prof-phone').value.trim();
        if (phoneVal && !/^[+\d\s\-()]+$/.test(phoneVal)) {
            alert('Телефон должен содержать только цифры и символы +, -, (, ).');
            btn.innerText = origText;
            btn.disabled = false;
            return;
        }

        // Обработка компании
        let companyId = document.getElementById('prof-company').value;
        if (companyId === 'new') {
            const newCompanyName = document.getElementById('prof-new-company').value.trim();
            if (!newCompanyName) {
                alert('Введите название новой компании');
                btn.innerText = origText;
                btn.disabled = false;
                return;
            }
            const newCompany = await createCompany(newCompanyName);
            companyId = newCompany.id;
        }

        const updates = {
            id: currentProfile.id,
            first_name: document.getElementById('prof-first').value,
            last_name: document.getElementById('prof-last').value,
            username: document.getElementById('prof-username').value,
            phone: document.getElementById('prof-phone').value,
            phone_public: document.getElementById('prof-phone-public').checked,
            company_id: companyId || null,
            position: document.getElementById('prof-position').value,
            role: document.getElementById('prof-role').value,
            country: document.getElementById('prof-country').value,
            city: document.getElementById('prof-city').value,
            experience_years: parseInt(document.getElementById('prof-experience').value) || 0,
            social_links: document.getElementById('prof-social').value,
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
        // Возвращаем кнопку в исходное состояние
        const label = document.querySelector('label[for="avatar-upload"]');
        if (label) label.innerHTML = `Изменить фото<input type="file" id="avatar-upload" accept="image/*" style="display:none;" onchange="window.handleAvatarUpload(event)">`;
    }
};

window.updateHeaderAvatar = function(url) {
    const avatarDiv = document.querySelector('#app-header > div:last-child > div:last-child');
    if (avatarDiv) {
        avatarDiv.onclick = () => window.openAccountProfile();
        if (url) {
    const avatarDiv = document.querySelector('#app-header > div:last-child > div:last-child');
    if (avatarDiv) {
        if (url) {
            avatarDiv.innerHTML = `<img src="${url}" style="width:100%; height:100%; object-fit:cover; border-radius:50%;">`;
        } else {
            avatarDiv.innerText = 'А';
        }
    }
};

window.updateSkillProfessions = function(catName) {
    const cat = SKILL_CATEGORIES.find(c => c.name === catName);
    const profSelect = document.getElementById('skill-prof');
    if (cat && profSelect) {
        profSelect.innerHTML = cat.professions.map(p => `<option value="${p}">${p}</option>`).join('');
    }
};

window.openAddSkillModal = function() {
    // Строим опции категорий
    let catOptions = SKILL_CATEGORIES.map(c => `<option value="${c.name}">${c.name}</option>`).join('');

    const modal = document.createElement('div');
    modal.id = 'add-skill-modal';
    modal.style.cssText = 'position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.8); z-index:200000; display:flex; align-items:center; justify-content:center; padding:20px; box-sizing:border-box;';
    modal.innerHTML = `
        <div style="background:var(--bg2); border-radius:16px; width:100%; max-width:400px; padding:20px;">
            <h3 style="color:var(--fg); margin-top:0;">Добавить навык</h3>
            <select id="skill-cat" onchange="window.updateSkillProfessions(this.value)" style="width:100%; padding:10px; background:var(--bg3); border:1px solid var(--border); color:var(--fg); border-radius:8px; margin-bottom:10px;">
                ${catOptions}
            </select>
            <select id="skill-prof" style="width:100%; padding:10px; background:var(--bg3); border:1px solid var(--border); color:var(--fg); border-radius:8px; margin-bottom:10px; box-sizing:border-box;">
                <!-- Заполнится через JS -->
            </select>
            <div style="display:flex; gap:10px; margin-bottom:10px;">
                <input type="text" id="skill-rank" placeholder="Разряд" style="flex:1; padding:10px; background:var(--bg3); border:1px solid var(--border); color:var(--fg); border-radius:8px;">
                <input type="number" id="skill-exp" placeholder="Опыт (лет)" style="flex:1; padding:10px; background:var(--bg3); border:1px solid var(--border); color:var(--fg); border-radius:8px;">
                <input type="text" id="skill-doc" placeholder="Документ" style="flex:2; padding:10px; background:var(--bg3); border:1px solid var(--border); color:var(--fg); border-radius:8px;">
            </div>
            <div style="display:flex; gap:10px;">
                <button onclick="document.getElementById('add-skill-modal').remove()" style="flex:1; padding:12px; background:var(--bg3); border:none; color:var(--fg); border-radius:8px; cursor:pointer;">Отмена</button>
                <button onclick="window.saveNewSkill()" style="flex:1; padding:12px; background:var(--accent); border:none; color:white; border-radius:8px; cursor:pointer;">Добавить</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    // Заполняем профессии для первой категории
    const firstCat = SKILL_CATEGORIES[0].name;
    window.updateSkillProfessions(firstCat);

};

window.saveNewSkill = async function() {
    const cat = document.getElementById('skill-cat').value;
    const prof = document.getElementById('skill-prof').value;
    const rank = document.getElementById('skill-rank').value.trim();
    const exp = parseInt(document.getElementById('skill-exp').value) || 0;
    const doc = document.getElementById('skill-doc').value.trim();

    if (!prof) return alert('Введите профессию');

    try {
        await addSkill({
            profile_id: currentProfile.id,
            category: cat,
            profession: prof,
            rank: rank,
            experience_years: exp,
            document: doc
        });
        document.getElementById('add-skill-modal').remove();
        window.openAccountProfile(); // Перезагружаем профиль
    } catch (e) {
        alert('Ошибка: ' + e.message);
    }
};

window.removeSkill = async function(id) {
    if (!confirm('Удалить этот навык?')) return;
    try {
        await deleteSkill(id);
        window.openAccountProfile();
    } catch (e) {
        alert('Ошибка удаления: ' + e.message);
    }
};

window.openAccountProfile = openAccountProfile;
