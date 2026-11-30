import { renderStub } from './_stub.js';

export function openAccountNotifications() {
    renderStub({
        title: 'Уведомления',
        icon: '🔔',
        parentFn: 'openAccount',
        fields: [
        ['Push-уведомления','Переключатель'],
        ['Email-уведомления','Переключатель'],
        ['Telegram-уведомления','Переключатель'],
        ['Изменения в объектах','Переключатель'],
        ['Новые записи в дневнике','Переключатель'],
        ['Напоминания о финансах','Переключатель'],
        ['Расписание доставки','Выбор'],
        ['Тихие часы','Диапазон']
        ]
    });
}

window.openAccountNotifications = openAccountNotifications;
