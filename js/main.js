import { renderDiary } from './screens/diary.js';
import { openAccount, openAccountSection } from './screens/account/account.js';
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
import { openSettings, openMenuSettings, openWidgetSettings } from './screens/settings.js';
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
import { openAccount, openAccountSection } from './screens/account/account.js';
import './screens/account/profile.js';
import './screens/account/security.js';
import './screens/account/contacts.js';
import './screens/account/company.js';
import './screens/account/finance.js';
import './screens/account/objects.js';
import './screens/account/notifications.js';
import './screens/account/privacy.js';
import './screens/account/integrations.js';
import './screens/account/data.js';
import './screens/account/subscription.js';
import './screens/account/devices.js';
import './screens/account/help.js';
import './screens/account/danger.js';

window.openAccount = () => {
    try {
        openAccount();
    } catch (e) {
        console.error('Ошибка при открытии ЛК:', e);
        alert('Ошибка в ЛК: ' + e.message);
    }
};
window.openAccountSection = (id) => {
    try {
        openAccountSection(id);
    } catch (e) {
        console.error('Ошибка раздела ЛК:', e);
        alert('Ошибка раздела: ' + e.message);
    }
};



































function saveCurrentScreen(screen) { localStorage.setItem('currentScreen', screen); }
window.openObject = openObject;

window.renderMainMenu = function() {
    const content = document.getElementById('app-content');
    if (!content) return;
    content.innerHTML = `<div style="text-align: center; margin-top: 50px; color: var(--fg-dim);">
        <h3 style="color: var(--fg);">Добро пожаловать в MasterBoss!</h3>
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

async function startApp() {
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
    window.renderMainMenu();
    initAudioButton();
    setTimeout(() => initFloatingMenu(), 100);
    if (typeof initAssistantCapsule === 'function') initAssistantCapsule();
    onAuthStateChange((event) => { if (event === 'SIGNED_OUT') window.location.reload(); });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startApp);
else startApp();

window.openCalendar = function() { saveCurrentScreen('calendar'); renderCalendar(); };
window.openPhotos = function() { saveCurrentScreen('photos'); renderPhotos(); };
window.openDiary = function() { saveCurrentScreen('diary'); renderDiary(); };
window.openSocial = function() { saveCurrentScreen('social'); setNavActive(''); renderSocialScreen(); };
window.openNotepad = function() { saveCurrentScreen('notepad'); renderNotepad(); };
window.openFinance = function() { saveCurrentScreen('finance'); renderFinance(); };
window.setNavActive = setNavActive;
window.saveCurrentScreen = saveCurrentScreen;

// ===== Личный кабинет =====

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

window.openAccount = () => {
    try {
        openAccount();
    } catch (e) {
        console.error('Ошибка ЛК:', e);
        alert('Ошибка в ЛК: ' + e.message);
    }
};
window.openAccountSection = (id) => {
    try {
        openAccountSection(id);
    } catch (e) {
        console.error('Ошибка раздела:', e);
        alert('Ошибка раздела: ' + e.message);
    }
};
