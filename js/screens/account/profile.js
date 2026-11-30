import { renderStub } from './_stub.js';

export function openAccountProfile() {
    renderStub({
        title: 'Профиль',
        icon: '👤',
        parentFn: 'openAccount',
        fields: [
        ['Фото профиля','Загрузить'],
        ['Имя','Текст'],
        ['Фамилия','Текст'],
        ['Должность','Текст'],
        ['Роль в системе','Список'],
        ['Краткое био','Многострочный'],
        ['Язык интерфейса','Выбор'],
        ['Часовой пояс','Выбор']
        ]
    });
}

window.openAccountProfile = openAccountProfile;
