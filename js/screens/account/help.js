import { renderStub } from './_stub.js';

export function openAccountHelp() {
    renderStub({
        title: 'Помощь и поддержка',
        icon: '❓',
        parentFn: 'openAccount',
        fields: [
        ['FAQ','Ссылка'],
        ['Связаться с поддержкой','Кнопка'],
        ['Сообщить об ошибке','Кнопка'],
        ['Версия приложения','Просмотр'],
        ['Что нового','Список'],
        ['Лицензия','Ссылка'],
        ['О приложении','Просмотр']
        ]
    });
}

window.openAccountHelp = openAccountHelp;
