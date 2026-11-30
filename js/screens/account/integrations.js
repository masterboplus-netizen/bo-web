import { renderStub } from './_stub.js';

export function openAccountIntegrations() {
    renderStub({
        title: 'Интеграции',
        icon: '🔌',
        parentFn: 'openAccount',
        fields: [
        ['Telegram','Подключить'],
        ['Google Календарь','Подключить'],
        ['Яндекс Календарь','Подключить'],
        ['Бухгалтерия','Подключить'],
        ['Облачное хранилище','Подключить'],
        ['API-ключи','Список'],
        ['Webhooks','Список']
        ]
    });
}

window.openAccountIntegrations = openAccountIntegrations;
