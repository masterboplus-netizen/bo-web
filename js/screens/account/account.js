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
    // Скрываем плавающие капсулы (меню) при входе в ЛК
    const capsuleWrapper = document.getElementById('floating-capsule-wrapper');
    if (capsuleWrapper) capsuleWrapper.style.display = 'none';
    
    // Сворачиваем чат Бо (эмулируем клик по крестику), если он открыт
    const assistantChat = document.querySelector('.assistant-chat-window, #chat-container');
    if (assistantChat) {
        // Ищем кнопку закрытия внутри чата
        const closeBtn = assistantChat.querySelector('.close-btn, [onclick*="close"], [onclick*="hide"]');
        if (closeBtn) {
            closeBtn.click(); // Программно нажимаем на крестик
        } else {
            // Если кнопки нет, просто скрываем окно чата
            assistantChat.style.display = 'none';
        }
    }
    
    // Не трогаем саму капсулу ассистента (assistant-capsule), она останется на месте
    window._capsuleHidden = true;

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
    const capsuleWrapper = document.getElementById('floating-capsule-wrapper');
    if (capsuleWrapper) capsuleWrapper.style.display = 'flex';
    
    // Ассистента не трогаем, он остается в том состоянии, в котором был (свернут)
    window._capsuleHidden = false;
}
