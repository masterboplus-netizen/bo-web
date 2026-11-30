import { renderStub } from './_stub.js';

export function openAccountDanger() {
    renderStub({
        title: 'Удаление аккаунта',
        icon: '🗑️',
        parentFn: 'openAccount',
        fields: [
        ['Экспорт перед удалением','Кнопка'],
        ['Деактивировать аккаунт','Кнопка'],
        ['Удалить аккаунт навсегда','Красная кнопка']
        ]
    });
}

window.openAccountDanger = openAccountDanger;
