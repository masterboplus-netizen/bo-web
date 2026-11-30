import { renderStub } from './_stub.js';

export function openAccountContacts() {
    renderStub({
        title: 'Контакты',
        icon: '📞',
        parentFn: 'openAccount',
        fields: [
        ['Телефон','Текст'],
        ['Email основной','Текст'],
        ['Email дополнительный','Текст'],
        ['Telegram','Текст'],
        ['WhatsApp','Текст'],
        ['Экстренный контакт','Имя + телефон'],
        ['Адрес','Текст'],
        ['Сайт / портфолио','Текст']
        ]
    });
}

window.openAccountContacts = openAccountContacts;
