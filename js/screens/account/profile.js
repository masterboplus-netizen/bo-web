import { fetchProfile, saveProfile, generateUsername, uploadAvatar, compressImage, fetchSkills, addSkill, deleteSkill, isUsernameAvailable, fetchCompanies, createCompany, fetchRefSkills, fetchUserRefSkills, saveUserRefSkills, fetchRefPositions } from './profile_api.js';
import { POSITIONS, SKILL_CATEGORIES } from './profile_constants.js';

let currentProfile = null;
let currentSkills = [];
let refSkills = [];
let refPositions = [];
let userRefSkillIds = [];
let currentCompanies = [];
let isEditMode = false;

export async function openAccountProfile() {
    if (window.setNavActive) window.setNavActive('');
    const container = document.getElementById('app-content');


    try {
        currentProfile = await fetchProfile();
        currentSkills = await fetchSkills(currentProfile.id);
        refSkills = await fetchRefSkills();
        refPositions = await fetchRefPositions();
        userRefSkillIds = await fetchUserRefSkills(currentProfile.id);
        currentCompanies = await fetchCompanies();

        if (!currentProfile.username) {
            currentProfile.username = generateUsername(currentProfile.first_name, currentProfile.id);
        }

        renderProfile(container);
    } catch (e) {
        


    container.innerHTML = `<div style="padding:20px; color:red;">Ошибка: ${e.message}</div>`;
    }
}

// ==========================================
// РЕЖИМ ПРОСМОТРА
// ==========================================


// ==========================================
// РЕЖИМ РЕДАКТИРОВАНИЯ
// ==========================================


function renderProfile(container) {
    const p = currentProfile;

    // ===== Навыки из справочника (ref_skills / profile_ref_skills) =====
    const skillsByCategory = {};
    (refSkills || []).forEach(s => {
        const cat = s.category || 'Прочее';
        if (!skillsByCategory[cat]) skillsByCategory[cat] = [];
        skillsByCategory[cat].push(s);
    });
    const skillsHtml = Object.keys(skillsByCategory).map(cat => `
        <div style="margin-bottom:8px;">
            <div style="font-size:12px; color:var(--fg-dim); margin-bottom:4px;">${cat}</div>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
                ${skillsByCategory[cat].map(s => `
                    <label style="display:inline-flex; align-items:center; gap:4px; background:var(--bg3); border-radius:10px; padding:5px 10px; font-size:13px; cursor:pointer;">
                        <input type="checkbox" class="ref-skill-cb" value="${s.id}" ${(userRefSkillIds || []).map(Number).includes(Number(s.id)) ? 'checked' : ''} style="accent-color:var(--accent);">
                        ${s.name}
                    </label>
                `).join('')}
            </div>
        </div>
    `).join('');

    const posOptions = (refPositions || []).map(rp => 
        `<option value="${rp.id}" ${p.position_id != null && Number(p.position_id) === Number(rp.id) ? 'selected' : ''}>${rp.name}</option>`
    ).join('');

    const companyOptions = currentCompanies.map(c => 
        `<option value="${c.id}" ${p.company_id === c.id ? 'selected' : ''}>${c.name}</option>`
    ).join('');

    container.innerHTML = `
        <div style="padding:20px; max-width:600px; margin:0 auto; padding-bottom:100px; padding-top:10px;">
            <div style="margin-bottom:20px;">
                <div onclick="window.openAccount()" style="cursor:pointer; color:var(--fg-dim); display:flex; align-items:center; font-size:16px; margin-bottom:15px;"><span style="font-size:20px; margin-right:5px;">←</span> Назад в личный кабинет</div>
                <h2 style="color:var(--fg); margin:0;">Профиль</h2>
            </div>

            <div style="display:flex; flex-direction:column; align-items:center; margin-top:10px; margin-bottom:20px;">
                <div style="width:100px; height:100px; border-radius:50%; background:var(--bg3); display:flex; align-items:center; justify-content:center; overflow:hidden; border:2px solid var(--accent); margin-bottom:10px;">
                    ${p.avatar_url ? `<img src="${p.avatar_url}" style="width:100%; height:100%; object-fit:cover;">` : '<span style="font-size:40px; color:var(--fg-dim);">👤</span>'}
                </div>
                <label style="background:var(--bg3); border:1px solid var(--border); color:var(--fg); padding:6px 12px; border-radius:8px; font-size:12px; cursor:pointer; display:inline-block;">
                    Изменить фото
                    <input type="file" id="avatar-upload" accept="image/*" style="display:none;" onchange="window.handleAvatarUpload(event)">
                </label>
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

                <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:12px;">
                    <div style="color:var(--fg-dim); font-size:11px; margin-bottom:4px;">Никнейм</div>
                    <input type="text" id="prof-username" value="${p.username || ''}" placeholder="@username" style="width:100%; background:transparent; border:none; color:var(--fg); font-size:15px; outline:none;">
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
                        ${companyOptions}
                        <option value="new">+ Добавить новую...</option>
                    </select>
                    <input type="text" id="prof-new-company" placeholder="Название новой компании" style="display:none; width:100%; margin-top:8px; padding:8px; background:var(--bg3); border:1px solid var(--border); border-radius:6px; color:var(--fg); font-size:14px; box-sizing:border-box;">
                </div>

                <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:12px;">
                    <div style="color:var(--fg-dim); font-size:11px; margin-bottom:4px;">Должность</div>
                    <select id="prof-position-id" style="width:100%; background:transparent; border:none; color:var(--fg); font-size:15px; outline:none;">
                        <option value="">Выберите</option>
                        ${posOptions}
                    </select>
                </div>

                <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:12px;">
                    <div style="color:var(--fg-dim); font-size:11px; margin-bottom:8px;">Навыки</div>
                    ${skillsHtml || '<div style="color:var(--fg-dim); font-size:13px;">Справочник навыков пуст</div>'}
                </div>

                <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:12px;">
                    <div style="color:var(--fg-dim); font-size:11px; margin-bottom:4px;">Роль в системе</div>
                    <select id="prof-role" style="width:100%; background:transparent; border:none; color:var(--fg); font-size:15px; outline:none;">
                        <option value="master" ${p.role === 'master' ? 'selected' : ''}>Мастер / Прораб</option>
                        <option value="customer" ${p.role === 'customer' ? 'selected' : ''}>Заказчик</option>
                        <option value="manager" ${p.role === 'manager' ? 'selected' : ''}>Менеджер</option>
                    </select>
                </div>

                <div style="display:flex; gap:10px;">
                    <div style="flex:1; background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:12px;">
                        <div style="color:var(--fg-dim); font-size:11px; margin-bottom:4px;">Страна</div>
                        <input type="text" id="prof-country" value="${p.country || 'Россия'}" style="width:100%; background:transparent; border:none; color:var(--fg); font-size:15px; outline:none;">
                    </div>
                    <div style="flex:1; background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:12px;">
                        <div style="color:var(--fg-dim); font-size:11px; margin-bottom:4px;">Город</div>
                        <input type="text" id="prof-city" value="${p.city || ''}" placeholder="Москва" style="width:100%; background:transparent; border:none; color:var(--fg); font-size:15px; outline:none;">
                    </div>
                </div>

                <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:12px;">
                    <div style="color:var(--fg-dim); font-size:11px; margin-bottom:4px;">Общий опыт (лет)</div>
                    <input type="number" id="prof-experience" value="${p.experience_years || 0}" style="width:100%; background:transparent; border:none; color:var(--fg); font-size:15px; outline:none;">
                </div>

                <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:12px;">
                    <div style="color:var(--fg-dim); font-size:11px; margin-bottom:4px;">Соцсети (Telegram, VK)</div>
                    <input type="text" id="prof-social" value="${p.social_links || ''}" placeholder="@username" style="width:100%; background:transparent; border:none; color:var(--fg); font-size:15px; outline:none;">
                </div>

                

                <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:12px;">
                    <div style="color:var(--fg-dim); font-size:11px; margin-bottom:4px;">Портфолио (ссылка)</div>
                    <input type="url" id="prof-portfolio" value="${p.portfolio_url || ''}" placeholder="https://..." style="width:100%; background:transparent; border:none; color:var(--fg); font-size:15px; outline:none;">
                </div>

                <div style="background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:12px;">
                    <div style="color:var(--fg-dim); font-size:11px; margin-bottom:4px;">Дата рождения</div>
                    <input type="date" id="prof-birthday" value="${p.birthday || ''}" style="width:100%; background:transparent; border:none; color:var(--fg); font-size:15px; outline:none;">
                    <label style="display:flex; align-items:center; gap:8px; margin-top:8px; font-size:12px; color:var(--fg-dim);">
                        <input type="checkbox" id="prof-hide-year" ${p.hide_birthday_year ? 'checked' : ''} style="accent-color:var(--accent);"> Скрыть год
                    </label>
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
                    <textarea id="prof-bio" rows="3" style="width:100%; background:transparent; border:none; color:var(--fg); font-size:15px; outline:none; resize:none;">${p.bio || ''}</textarea>
                </div>

                

                

                <div style="display:flex; justify-content:space-between; align-items:center; margin-top:10px;">
                    <h3 style="color:var(--fg); margin:0; font-size:16px;">Навыки</h3>
                    <button onclick="window.openAddSkillModal()" style="background:var(--accent); color:white; border:none; border-radius:8px; padding:6px 12px; font-size:12px; cursor:pointer;">+ Добавить</button>
                </div>
                <div id="skills-list-edit">
                    ${currentSkills.map(sk => `
                        <div style="background:var(--bg3); border-radius:10px; padding:12px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center;">
                            <div>
                                <div style="color:var(--fg); font-weight:600; font-size:14px;">${sk.profession}</div>
                                <div style="color:var(--fg-dim); font-size:12px;">${sk.category}${sk.rank ? ', ' + sk.rank : ''}</div>
                            </div>
                            <button onclick="window.removeSkill('${sk.id}')" style="background:transparent; border:none; color:#ff4444; cursor:pointer; font-size:16px;">✕</button>
                        </div>
                    `).join('')}
                </div>

                <button id="prof-save-btn" onclick="window.saveProf(this)" style="background:var(--accent); color:white; border:none; border-radius:10px; padding:14px; font-size:16px; font-weight:600; cursor:pointer; margin-top:10px;">
                    Сохранить
                </button>
            </div>
        </div>
    `;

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
}

// ==========================================
// ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// ==========================================
window.updateHeaderAvatar = function(url) {
    const avatarDiv = document.querySelector('#app-header > div:last-child > div:last-child');
    if (avatarDiv) {
        avatarDiv.onclick = () => window.openAccountProfile();
        if (url) {
            avatarDiv.innerHTML = `<img src="${url}" style="width:100%; height:100%; object-fit:cover; border-radius:50%;">`;
        } else {
            avatarDiv.innerText = 'А';
        }
    }
};

window.handleAvatarUpload = async function(event) {
    let file = event.target.files[0];
    if (!file) return;

    try {
        file = await compressImage(file, 400, 0.8);
        const url = await uploadAvatar(file);
        if (url) {
            await saveProfile({ id: currentProfile.id, avatar_url: url });
            currentProfile.avatar_url = url;
            if (window.updateHeaderAvatar) window.updateHeaderAvatar(url);
            window.openAccountProfile();
        }
    } catch (e) {
        alert('Ошибка загрузки фото: ' + e.message);
    }
};



window.saveProf = async function(btn) {
    if (!btn) btn = document.getElementById('prof-save-btn');
    const origText = btn.innerText;
    
    const newUsername = document.getElementById('prof-username').value.trim();
    if (newUsername) {
        btn.innerText = 'Проверка ника...';
        btn.disabled = true;
        try {
            const isAvailable = await isUsernameAvailable(newUsername, currentProfile.id);
            if (!isAvailable) {
                window.showToast('Этот никнейм уже занят.');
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

    const phoneVal = document.getElementById('prof-phone').value.trim();
    if (phoneVal && !/^[+\d\s\-()]+$/.test(phoneVal)) {
        window.showToast('Телефон должен содержать только цифры и символы +, -, (, ).');
        btn.innerText = origText;
        btn.disabled = false;
        return;
    }

    btn.innerText = 'Сохранение...';
    try {
        let companyId = document.getElementById('prof-company').value;
        if (companyId === 'new') {
            const newCompanyName = document.getElementById('prof-new-company').value.trim();
            if (!newCompanyName) {
                window.showToast('Введите название новой компании');
                btn.innerText = origText;
                btn.disabled = false;
                return;
            }
            const newCompany = await createCompany(newCompanyName);
            companyId = newCompany.id;
            currentCompanies = await fetchCompanies();
        }

        const updates = {
            id: currentProfile.id,
            first_name: document.getElementById('prof-first').value,
            last_name: document.getElementById('prof-last').value,
            username: newUsername,
            phone: phoneVal,
            phone_public: document.getElementById('prof-phone-public').checked,
            company_id: companyId || null,
            position_id: document.getElementById('prof-position-id').value ? Number(document.getElementById('prof-position-id').value) : null,
            position: (refPositions.find(rp => String(rp.id) === document.getElementById('prof-position-id').value) || {}).name || '',
            role: document.getElementById('prof-role').value,
            country: document.getElementById('prof-country').value,
            city: document.getElementById('prof-city').value,
            experience_years: parseInt(document.getElementById('prof-experience').value) || 0,
            social_links: document.getElementById('prof-social').value,
            birthday: document.getElementById('prof-birthday').value || null,
            portfolio_url: document.getElementById('prof-portfolio') ? document.getElementById('prof-portfolio').value : '',
            hide_birthday_year: document.getElementById('prof-hide-year').checked,
            looking_for_job: document.getElementById('prof-looking').checked,
            bio: document.getElementById('prof-bio').value,
            updated_at: new Date().toISOString()
        };
        
        await saveProfile(updates);
            const selectedSkillIds = Array.from(document.querySelectorAll('.ref-skill-cb:checked')).map(cb => Number(cb.value));
            await saveUserRefSkills(currentProfile.id, selectedSkillIds);
            userRefSkillIds = selectedSkillIds;
        currentProfile = await fetchProfile();
        window.showToast('✅ Профиль сохранен');
        setTimeout(() => renderProfile(document.getElementById('app-content')), 500);
    } catch (e) {
        window.showToast('Ошибка: ' + e.message);
        btn.innerText = origText;
        btn.disabled = false;
    }
};

window.openAddSkillModal = function() {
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
            <select id="skill-prof" style="width:100%; padding:10px; background:var(--bg3); border:1px solid var(--border); color:var(--fg); border-radius:8px; margin-bottom:10px;"></select>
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
    window.updateSkillProfessions(SKILL_CATEGORIES[0].name);
};

window.updateSkillProfessions = function(catName) {
    const cat = SKILL_CATEGORIES.find(c => c.name === catName);
    const profSelect = document.getElementById('skill-prof');
    if (cat && profSelect) {
        profSelect.innerHTML = cat.professions.map(p => `<option value="${p}">${p}</option>`).join('');
    }
};

window.saveNewSkill = async function() {
    const prof = document.getElementById('skill-prof').value;
    const cat = document.getElementById('skill-cat').value;
    const rank = document.getElementById('skill-rank').value.trim();
    const exp = parseInt(document.getElementById('skill-exp').value) || 0;
    const doc = document.getElementById('skill-doc').value.trim();

    if (!prof) return window.showToast('Выберите профессию');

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
        currentSkills = await fetchSkills(currentProfile.id);
        refSkills = await fetchRefSkills();
        refPositions = await fetchRefPositions();
        userRefSkillIds = await fetchUserRefSkills(currentProfile.id);
        renderProfile(document.getElementById('app-content'));
    } catch (e) {
        window.showToast('Ошибка: ' + e.message);
    }
};

window.removeSkill = async function(id) {
    if (!confirm('Удалить этот навык?')) return;
    try {
        await deleteSkill(id);
        currentSkills = await fetchSkills(currentProfile.id);
        refSkills = await fetchRefSkills();
        refPositions = await fetchRefPositions();
        userRefSkillIds = await fetchUserRefSkills(currentProfile.id);
        renderProfile(document.getElementById('app-content'));
    } catch (e) {
        window.showToast('Ошибка удаления: ' + e.message);
    }
};


window.showToast = function(message) {
    const toast = document.createElement('div');
    toast.style.cssText = 'position:fixed; bottom:100px; left:50%; transform:translateX(-50%); background:rgba(40,40,40,0.95); color:white; padding:12px 24px; border-radius:30px; font-size:14px; z-index:999999; box-shadow:0 4px 12px rgba(0,0,0,0.5); transition:opacity 0.3s;';
    toast.innerText = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 2000);
};


window.openPositionSelector = function(currentValue) {
    const positions = ['Прораб', 'Менеджер', 'Инженер-строитель', 'Другая...'];
    let listHtml = positions.map(pos => `
        <div onclick="window.selectPosition('${pos}')" style="padding:16px; border-bottom:1px solid var(--bg3); color:var(--fg); font-size:16px; cursor:pointer; display:flex; justify-content:space-between; align-items:center;">
            <span>${pos}</span>
            ${currentValue === pos ? '<span style="color:var(--accent);">✓</span>' : ''}
        </div>
    `).join('');

    const modal = document.createElement('div');
    modal.id = 'position-selector';
    modal.style.cssText = 'position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.8); z-index:200000; display:flex; align-items:center; justify-content:center; padding:20px; box-sizing:border-box;';
    modal.innerHTML = `
        <div style="background:var(--bg2); border-radius:16px; width:100%; max-width:400px; overflow:hidden;">
            <div style="padding:16px; border-bottom:1px solid var(--bg3); color:var(--fg-dim); text-align:center; font-weight:600;">Выберите должность</div>
            ${listHtml}
            <div onclick="document.getElementById('position-selector').remove()" style="padding:16px; text-align:center; color:var(--accent); cursor:pointer; font-weight:600;">Отмена</div>
        </div>
    `;
    document.body.appendChild(modal);
};

window.selectPosition = function(pos) {
    document.getElementById('prof-position-id').value = pos;
    document.getElementById('position-selector').remove();
};

window.openAccountProfile = openAccountProfile;
