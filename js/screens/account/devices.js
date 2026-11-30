import { renderStub } from './_stub.js';

export function openAccountDevices() {
    renderStub({
        title: 'Устройства и сессии',
        icon: '📱',
        parentFn: 'openAccount',
        fields: [
        ['Текущее устройство','Просмотр'],
        ['Активные сессии','Список'],
        ['Завершить все сессии','Кнопка'],
        ['Доверенные устройства','Список'],
        ['История входов','Список']
        ]
    });
}

window.openAccountDevices = openAccountDevices;
