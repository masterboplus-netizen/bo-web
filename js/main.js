import { openPhotoLinkModal } from './modals/photo_link_modal.js';
window.openPhotoLinkModal = openPhotoLinkModal;
import { getPublicUrl } from './api/photos.js';
window.getPublicUrl = getPublicUrl;
import { db } from './api/supabase.js';
import { renderDiary } from './screens/diary.js';
import { openDiaryCreate } from './modals/diary_create.js';
import './modals/diary_edit.js';
import { renderNotepad } from './screens/notepad.js';
import { renderSocialScreen } from './social/index.js';
import { getCurrentUser, onAuthStateChange } from './api/auth.js';
import { renderLogin } from './screens/login.js';
import { renderFinance } from './screens/finance.js';
import { renderCashFlow } from './screens/cashflow.js';
import './modals/finance_operation.js';
import { openMenu } from './screens/menu.js';
import { showStub } from './ui/stub.js';
import { showConfirm } from './ui/confirm.js';
import { openMenuSettings, openWidgetSettings } from './screens/settings.js';
import { renderCalendar } from './screens/calendar.js';
import { renderPhotos } from './screens/photos.js';
import { renderObjects } from './screens/objects.js';
import { initFloatingMenu } from './ui/floating_menu.js';
import { initAssistantCapsule } from './ui/assistant_capsule.js';
import { fetchObjects } from './api/objects.js';
import { openAddMenu } from './modals/add_menu.js';
import { initAudioButton } from './modals/audio_modal.js';
import './modals/camera_modal.js';
import { renderTasks } from './screens/tasks.js';
import { openNewTask, saveNewTask } from './modals/task_create.js';
import { openObject } from './screens/objectDetail.js';
import './modals/object_edit.js';
import './modals/object_create.js';
import './screens/taskDetail.js';
import './screens/taskEdit.js';
import './modals/task_actions.js';
import './modals/task_field_edit.js';
import './ui/calendar_modal.js';
import './modals/photo_title.js';
import './modals/photo_upload.js';
import './screens/task_gallery.js';
console.log('🚀 main.js успешно загружен!');

window.openAccount = async () => {
    try {
        const mod = await import('./screens/account/account.js');
        if (mod && mod.openAccount) mod.openAccount();
    } catch (e) {
        console.error('Ошибка ЛК:', e);
        alert('Ошибка ЛК: ' + e.message);
    }
};
window.openAccountSection = async (id) => {
    try {
        const mod = await import('./screens/account/account.js');
        if (mod && mod.openAccountSection) mod.openAccountSection(id);
    } catch (e) {
        console.error('Ошибка раздела:', e);
        alert('Ошибка раздела: ' + e.message);
    }
};

function saveCurrentScreen(screen) { localStorage.setItem('currentScreen', screen); }
window.openObject = openObject;

window.renderMainMenu = function() {
    const content = document.getElementById('app-content');
    if (!content) return;
    content.innerHTML = `<div style="text-align: center; margin-top: 50px; color: var(--fg-dim);">
        <h3 style="color: var(--fg);">Добро пожаловать в Master&Boss!</h3>
        <p>Выберите раздел в меню внизу.</p>
    </div>`;
    setNavActive('main');
};

window.openObjects = async function() {
    saveCurrentScreen('objects');
    const content = document.getElementById('app-content');
    if (!content) return;
    content.innerHTML = '<div style="text-align: center; margin-top: 50px; color: var(--fg-dim);">Загрузка объектов...</div>';
    try {
        const objects = await fetchObjects();
        renderObjects(objects);
    } catch (e) {
        content.innerHTML = `<div style="color: red; text-align: center; margin-top: 50px;">Ошибка: ${e.message}</div>`;
    }
    setNavActive('objects');
};

window.openTasks = function() { saveCurrentScreen('tasks'); renderTasks(); };
window.openNewTask = openNewTask;
window.saveNewTask = saveNewTask;
window.openAddMenu = openAddMenu;

export function setNavActive(tabId) {
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.active').forEach(el => el.classList.remove('active'));
    const el = document.getElementById('nav-' + tabId);
    if (el) el.classList.add('active');
}

window.hideSplash = () => {
    const splash = document.getElementById('splash-screen');
    const logo = document.getElementById('splash-logo');
    if (splash && logo) {
        logo.style.width = '120px';
        logo.style.height = '120px';
        logo.style.borderRadius = '28px';
        logo.style.transform = 'translateY(-15vh)';
        setTimeout(() => {
            splash.style.opacity = '0';
            setTimeout(() => splash.style.display = 'none', 600);
        }, 400);
    }
};

async function startApp() {

    console.log('🔥 startApp() начал выполняться');
    const user = await getCurrentUser();
    if (!user) {
        document.querySelector('nav').style.display = 'none';
        const header = document.getElementById('app-header');
        if (header) header.style.display = 'none';
        document.body.classList.add('login-mode');
        renderLogin(document.getElementById('app-content'));
        return;
    }
    document.querySelector('nav').style.display = 'flex';
    const header = document.getElementById('app-header');
    if (header) header.style.display = 'flex';
    document.body.classList.remove('login-mode');
    
    // Загружаем аватарку в шапку при старте
    try {
        const { data: prof } = await db.from('profiles').select('avatar_url').eq('id', user.id).single();
        const avatarDiv = document.querySelector('#app-header > div:last-child > div:last-child');
        
        if (avatarDiv) {
            // Всегда назначаем обработчик клика (с динамическим импортом)
            avatarDiv.onclick = async () => {
                try {
                    const mod = await import('./screens/account/profile.js');
                    if (mod && mod.openAccountProfile) mod.openAccountProfile();
                } catch (e) {
                    console.error('Ошибка загрузки профиля:', e);
                }
            };

            // Показываем аватарку или заглушку
            if (prof && prof.avatar_url) {
                avatarDiv.innerHTML = `<img src="${prof.avatar_url}" style="width:100%; height:100%; object-fit:cover; border-radius:50%;">`;
            } else {
                avatarDiv.innerText = 'А';
            }
        }
    } catch (e) { console.warn('Не удалось загрузить аватарку', e); }

    window.renderMainMenu();
    initAudioButton();
    setTimeout(() => initFloatingMenu(), 100);
    if (typeof initAssistantCapsule === 'function') initAssistantCapsule();
    onAuthStateChange((event) => { if (event === 'SIGNED_OUT') window.location.reload(); });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => {
    startApp();
    setTimeout(() => window.hideSplash(), 300);
});
else {
    startApp();
    setTimeout(() => window.hideSplash(), 300);
}

window.openCalendar = function() { saveCurrentScreen('calendar'); renderCalendar(); };
window.openPhotos = function() { saveCurrentScreen('photos'); renderPhotos(); };
window.openDiary = function() { saveCurrentScreen('diary'); renderDiary(); };
window.openSocial = function() { saveCurrentScreen('social'); setNavActive(''); renderSocialScreen(); };
window.openNotepad = function() { saveCurrentScreen('notepad'); renderNotepad(); };
window.openFinance = function() { saveCurrentScreen('finance'); renderFinance(); };
window.setNavActive = setNavActive;
window.saveCurrentScreen = saveCurrentScreen;

// ===== Глобальный перехват ошибок =====
window.addEventListener('error', function(e) {
    console.error('ГЛОБАЛЬНАЯ ОШИБКА:', e.message);
    const app = document.getElementById('app-content');
    if (app) app.innerHTML = '<div style="color:red; padding:20px;">Ошибка: ' + e.message + '</div>';
});
window.addEventListener('unhandledrejection', function(e) {
    console.error('НЕОБРАБОТАННЫЙ PROMISE:', e.reason);
    const app = document.getElementById('app-content');
    if (app) app.innerHTML = '<div style="color:red; padding:20px;">Promise Ошибка: ' + e.reason + '</div>';
});



window.openDiaryCreate = openDiaryCreate;
