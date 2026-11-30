import { renderStub } from './_stub.js';

export function openAccountPrivacy() {
    renderStub({
        title: 'Приватность',
        icon: '🛡️',
        parentFn: 'openAccount',
        fields: [
        ['Видимость профиля','Список'],
        ['Кто видит финансы','Список'],
        ['Кто видит дневники','Список'],
        ['Сбор аналитики','Переключатель'],
        ['Персональные данные','Скачать'],
        ['Согласия','Список'],
        ['Блокировка пользователей','Список']
        ]
    });
}

window.openAccountPrivacy = openAccountPrivacy;
