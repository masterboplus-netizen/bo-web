import { renderStub } from './_stub.js';

export function openAccountSubscription() {
    renderStub({
        title: 'Подписка',
        icon: '💳',
        parentFn: 'openAccount',
        fields: [
        ['Текущий тариф','Просмотр'],
        ['История платежей','Список'],
        ['Способ оплаты','Карта'],
        ['Лимиты тарифа','Просмотр'],
        ['Продлить подписку','Кнопка'],
        ['Промокод','Текст']
        ]
    });
}

window.openAccountSubscription = openAccountSubscription;
