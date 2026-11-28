import { db } from '../api/supabase.js';

export const BOT_ID = '1d4c5ee8-abff-4eb3-9ad2-e90f80434e54';

// Получить или создать чат с ботом для конкретного пользователя
export async function getOrCreateBotChat(userId) {
    if (!userId) {
        throw new Error('userId не передан');
    }

    // 1. Ищем существующий чат с ботом для этого пользователя
    const { data: existingChats, error: findError } = await db
        .from('chat_members')
        .select('chat_id, chats!inner(type)')
        .eq('profile_id', userId)
        .eq('chats.type', 'bot');

    if (findError) throw findError;

    if (existingChats && existingChats.length > 0) {
        return existingChats[0].chat_id;
    }

    // 2. Если чата нет, создаем новый
    const { data: newChat, error: chatError } = await db
        .from('chats')
        .insert([{ type: 'bot' }])
        .select()
        .single();

    if (chatError) throw chatError;

    // 3. Добавляем пользователя и БОТА в участники чата
    const { error: memberError } = await db.from('chat_members').insert([
        { chat_id: newChat.id, profile_id: userId },
        { chat_id: newChat.id, profile_id: BOT_ID }
    ]);

    if (memberError) throw memberError;

    return newChat.id;
}

// Отправка сообщения в базу
export async function sendMessageToDB(chatId, senderId, text) {
    const { error } = await db.from('messages').insert([{ 
        chat_id: chatId, 
        sender_id: senderId, 
        text: text 
    }]);
    if (error) throw error;
}

// Получение сообщений
export async function fetchMessages(chatId) {
    const { data, error } = await db.from('messages')
        .select('*')
        .eq('chat_id', chatId)
        .order('created_at', { ascending: true });
    if (error) throw error;
    return data;
}

// Получение всех чатов пользователя
export async function fetchUserChats() {
    const userId = await getCurrentUserId();
    const { data, error } = await db.from('chat_members')
        .select('chat_id, chats!inner(*)')
        .eq('profile_id', userId);
    if (error) throw error;
    return data.map(item => item.chats);
}

// Текущий пользователь
export async function getCurrentUserId() {
    const { data: { user } } = await db.auth.getUser();
    return user ? user.id : null;
}
