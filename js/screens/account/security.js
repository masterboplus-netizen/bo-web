import { renderStub } from './_stub.js';

export function openAccountSecurity() {
    renderStub({
        title: 'Безопасность',
        icon: '🔐',
        parentFn: 'openAccount',
        fields: [
        ['Смена пароля','Текущий/Новый/Повтор'],
        ['Двухфакторная аутентификация','Переключатель'],
        ['Резервные коды','Скачать'],
        ['Вопросы безопасности','3 вопроса'],
        ['История входов','Список'],
        ['Автовыход по таймауту','Выбор минут'],
        ['Биометрия','Переключатель'],
        ['PIN-код приложения','Установить']
        ]
    });
}

window.openAccountSecurity = openAccountSecurity;
