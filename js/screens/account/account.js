export const ACCOUNT_SECTIONS = [
    { id: 'menu',          icon: '📱', title: 'Настройки меню',       desc: 'Настройка кнопок навигации' },
    { id: 'profile',       icon: '👤', title: 'Профиль',              desc: 'Имя, фото, должность, контакты' },
    { id: 'security',      icon: '🛡️', title: 'Безопасность',         desc: 'Пароль, 2FA, сессии' },
    { id: 'notifications', icon: '🔔', title: 'Уведомления',          desc: 'Объекты, задачи, дневник, документы' },
    { id: 'subscription',  icon: '💳', title: 'Подписка и данные',    desc: 'Тариф, оплата, экспорт, бэкап' },
    { id: 'help',          icon: '❓', title: 'Помощь и поддержка',   desc: 'FAQ, связь, версия' },
    { id: 'danger',        icon: '🗑️', title: 'Удаление аккаунта',    desc: 'Опасная зона' },
];

export function openAccount() {
    // 1. Сворачиваем капсулу через клик по язычку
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

    // 2. Скрываем элементы Бо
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

    // 3. Рисуем карточки
    let cards = '';
    ACCOUNT_SECTIONS.forEach(s => {
        cards += `
            <div onclick="window.openAccountSection('${s.id}')" style="display:flex; align-items:center; gap:12px; background:var(--bg2); border:1px solid var(--bg3); border-radius:12px; padding:14px; margin-bottom:10px; cursor:pointer;">
                <div style="font-size:22px; width:32px; text-align:center;">${s.icon}</div>
                <div style="flex:1;">
                    <div style="color:var(--fg); font-size:15px; font-weight:600;">${s.title}</div>
                    <div style="color:var(--fg-dim); font-size:12px;">${s.desc}</div>
                </div>
                <div style="color:var(--fg-dim);">›</div>
            </div>
        `;
    });

    // 4. Отрисовываем экран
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
        notifications: 'window.openAccountNotifications',
        subscription:  'window.openAccountSubscription',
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

window.openAccount = openAccount;
window.openAccountSection = openAccountSection;
window.restoreCapsules = restoreCapsules;
