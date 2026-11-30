import { renderStub } from './_stub.js';

export function openAccountCompany() {
    renderStub({
        title: 'Компания и роль',
        icon: '🏢',
        parentFn: 'openAccount',
        fields: [
        ['Название организации','Текст'],
        ['ИНН / реквизиты','Текст'],
        ['Роль в компании','Список'],
        ['Отдел','Текст'],
        ['Руководитель','Текст'],
        ['Права доступа','Список'],
        ['Пригласить сотрудника','Кнопка']
        ]
    });
}

window.openAccountCompany = openAccountCompany;
