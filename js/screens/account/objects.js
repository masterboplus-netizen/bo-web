import { renderStub } from './_stub.js';

export function openAccountObjects() {
    renderStub({
        title: 'Объекты по умолчанию',
        icon: '🏗️',
        parentFn: 'openAccount',
        fields: [
        ['Единицы измерения','Метры/Футы'],
        ['Тип объекта по умолчанию','Список'],
        ['Часовой пояс','Выбор'],
        ['Статусы задач','Список'],
        ['Шаблоны объектов','Список'],
        ['Автонумерация','Переключатель'],
        ['Геолокация','Переключатель']
        ]
    });
}

window.openAccountObjects = openAccountObjects;
