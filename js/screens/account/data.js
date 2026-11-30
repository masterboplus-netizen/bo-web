import { renderStub } from './_stub.js';

export function openAccountData() {
    renderStub({
        title: 'Данные и экспорт',
        icon: '📤',
        parentFn: 'openAccount',
        fields: [
        ['Экспорт объектов','CSV / PDF'],
        ['Экспорт финансов','CSV / PDF'],
        ['Экспорт дневников','CSV / PDF'],
        ['Полный бэкап','ZIP'],
        ['Импорт данных','CSV'],
        ['Автобэкап','Расписание'],
        ['Очистить кэш','Кнопка']
        ]
    });
}

window.openAccountData = openAccountData;
