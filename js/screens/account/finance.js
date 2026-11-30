import { renderStub } from './_stub.js';

export function openAccountFinance() {
    renderStub({
        title: 'Финансы',
        icon: '💰',
        parentFn: 'openAccount',
        fields: [
        ['Основная валюта','Выбор'],
        ['Формат чисел','Выбор'],
        ['Формат даты','Выбор'],
        ['Категории личных трат','Список'],
        ['Категории трат по объектам','Список'],
        ['Бюджет по умолчанию','Текст'],
        ['Налоговый режим','Список'],
        ['Округление','Выбор']
        ]
    });
}

window.openAccountFinance = openAccountFinance;
