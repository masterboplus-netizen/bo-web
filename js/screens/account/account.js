export const ACCOUNT_SECTIONS = [
    { id: 'menu',          icon: '📱', title: 'Меню и капсула',       desc: 'Настройка виджетов и кнопок' },
    { id: 'profile',       icon: '👤', title: 'Профиль',              desc: 'Имя, фото, должность, роль' },
    { id: 'security',      icon: '🔐', title: 'Безопасность',         desc: 'Пароль, 2FA, сессии' },
    { id: 'contacts',      icon: '📞', title: 'Контакты',             desc: 'Телефон, email, мессенджеры' },
    { id: 'company',       icon: '🏢', title: 'Компания и роль',      desc: 'Организация, должность, доступ' },
    { id: 'notifications', icon: '🔔', title: 'Уведомления',          desc: 'Каналы, типы, расписание' },
    { id: 'privacy',       icon: '🛡️', title: 'Приватность',          desc: 'Видимость, данные, доступ' },
    { id: 'subscription',  icon: '💳', title: 'Подписка',             desc: 'Тариф, оплата, лимиты' },
    { id: 'devices',       icon: '📱', title: 'Устройства и сессии',  desc: 'Активные входы, выход' },
    { id: 'danger',        icon: '🗑️', title: 'Удаление аккаунта',    desc: 'Опасная зона' },
];

export function openAccount() {
    let cards = ''; // Восстановленная переменная
    // Сворачиваем капсулу через клик по язычку
    const toggleBtn = document.getElementById('toggle-capsule');
    if (toggleBtn) {
        const isExpanded = toggleBtn.querySelector('svg').style.transform !== 'rotate(180deg)';
        if (isExpanded) {
            toggleBtn.click();
            window._capsuleWasExpanded = true;
        } else {
            window._capsuleWasExpanded = false;
        }
    }

    // Скрываем элементы Бо
    window._boElements = [];
    const possibleBoSelectors = ['#assistant-capsule', '#chat-container', '.assistant-chat-window', '#bo-chat', '[id*="assistant"]', '[class*="assistant"]'];
    possibleBoSelectors.forEach(sel => {
        document.querySelectorAll(sel).forEach(el => {
            if (el.style.display !== 'none') {
                window._boElements.push({ el: el, originalDisplay: el.style.display });
                el.style.display = 'none';
            }
        });
    });

    document.getElementById('app-content').innerHTML = `
        <div style="padding:20px; max-width:600px; margin:0 auto; padding-bottom:100px;">
            <button onclick="window.restoreCapsules(); window.renderMainMenu();" style="background:transparent; border:none; color:var(--fg-dim); cursor:pointer; margin-bottom:15px; font-size:14px; display:flex; align-items:center; gap:8px;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
                Назад на главную
            </button>
            <h2 style="color:var(--fg); margin-bottom:20px;">Личный кабинет</h2>
            ${cards}
        </div>
    `;
}

export function openAccountSection(id) {
    const map = {
        menu:          'window.openMenuSettings',
        profile:       'window.openAccountProfile',
        security:      'window.openAccountSecurity',
        contacts:      'window.openAccountContacts',
        company:       'window.openAccountCompany',
        finance:       'window.openAccountFinance',
        objects:       'window.openAccountObjects',
        notifications: 'window.openAccountNotifications',
        privacy:       'window.openAccountPrivacy',
        integrations:  'window.openAccountIntegrations',
        data:          'window.openAccountData',
        subscription:  'window.openAccountSubscription',
        devices:       'window.openAccountDevices',
        help:          'window.openAccountHelp',
        danger:        'window.openAccountDanger',
    };
    const fn = map[id];
    if (fn && typeof window[fn.replace('window.','')] === 'function') {
        window[fn.replace('window.','')]();
    } else {
        console.warn('Раздел не найден:', id);
    }
}

window.openAccount = openAccount;
window.openAccountSection = openAccountSection;

export function restoreCapsules() {
    // Разворачиваем капсулу обратно, если она была развернута
    const toggleBtn = document.getElementById('toggle-capsule');
    if (toggleBtn && window._capsuleWasExpanded) {
        toggleBtn.click();
    }

    // Возвращаем элементы Бо
    if (window._boElements) {
        window._boElements.forEach(item => {
            item.el.style.display = item.originalDisplay;
        });
        window._boElements = [];
    }

    window._capsuleWasExpanded = false;
}
