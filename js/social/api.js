import { db } from '../api/supabase.js';

export const BOT_ID = '1d4c5ee8-abff-4eb3-9ad2-e90f80434e54';

// Получить или создать чат с ботом для конкретного пользователя
export async function getOrCreateBotChat(userId) {
    if (!userId) throw new Error('userId не передан');

    const { data: existingChats, error: findError } = await db
        .from('chat_members')
        .select('chat_id, chats!inner(type)')
        .eq('profile_id', userId)
        .eq('chats.type', 'bot');

    if (findError) throw findError;
    if (existingChats && existingChats.length > 0) return existingChats[0].chat_id;

    const { data: newChat, error: chatError } = await db
        .from('chats')
        .insert([{ type: 'bot' }])
        .select()
        .single();
    if (chatError) throw chatError;

    const { error: memberError } = await db.from('chat_members').insert([
        { chat_id: newChat.id, profile_id: userId },
        { chat_id: newChat.id, profile_id: BOT_ID }
    ]);
    if (memberError) throw memberError;

    return newChat.id;
}

// Получить или создать личный чат между двумя пользователями (через RPC с security definer)
export async function getOrCreateDirectChat(userA, userB) {
    if (!userA || !userB) throw new Error('userIds не переданы');
    const { data, error } = await db.rpc('create_direct_chat', { user_a: userA, user_b: userB });
    if (error) throw error;
    return data;
}

// Отправка сообщения (с вложением или без)
export async function sendMessageToDB(chatId, senderId, text, attachment = null) {
    const payload = {
        chat_id: chatId,
        sender_id: senderId,
        text: text || '',
    };
    if (attachment) {
        payload.attachment_url = attachment.url || null;
        payload.attachment_type = attachment.type || null;
        payload.attachment_meta = attachment.meta || null;
    }
    const { error } = await db.from('messages').insert([payload]);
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

// Имя пользователя из профиля
function displayName(profile) {
    if (!profile) return 'Пользователь';
    const full = [profile.first_name, profile.last_name].filter(Boolean).join(' ').trim();
    return full || profile.username || 'Пользователь';
}

// Все чаты пользователя с данными собеседника (для direct) и названием
export async function fetchUserChats() {
    const userId = await getCurrentUserId();
    const { data, error } = await db
        .from('chat_members')
        .select('chat_id, chats!inner(*)')
        .eq('profile_id', userId);
    if (error) throw error;

    const chats = data.map(item => item.chats);
    const directIds = chats.filter(c => c.type === 'direct').map(c => c.id);

    let peers = {};
    if (directIds.length) {
        const { data: members, error: memErr } = await db
            .from('chat_members')
            .select('chat_id, profile_id, profiles!inner(id, first_name, last_name, username, avatar_url)')
            .in('chat_id', directIds)
            .neq('profile_id', userId);
        if (memErr) throw memErr;
        (members || []).forEach(m => {
            peers[m.chat_id] = {
                id: m.profile_id,
                name: displayName(m.profiles),
                avatar_url: m.profiles?.avatar_url || null,
            };
        });
    }

    return chats.map(c => ({
        ...c,
        peer: c.type === 'direct' ? peers[c.id] || null : null,
        displayTitle: c.type === 'bot'
            ? 'Бо'
            : (c.type === 'direct'
                ? (peers[c.id]?.name || 'Личный чат')
                : (c.title || 'Групповой чат')),
    }));
}

// Поиск пользователей (для создания личного/группового чата)
export async function searchUsers(query) {
    if (!query || query.trim().length < 2) return [];
    const q = query.trim().replace(/^@/, '');

    // базовые поля: имя, фамилия, username, display_id
    const baseFilters = [
        `username.ilike.%${q}%`,
        `first_name.ilike.%${q}%`,
        `last_name.ilike.%${q}%`,
        `display_id.ilike.%${q}%`,
    ];

    // телефон — только если цифры и phone_public = true
    const digits = q.replace(/[^0-9]/g, '');
    const phoneFilter = digits.length >= 4
        ? `and(phone_public.eq.true,phone.ilike.%${digits}%)`
        : null;

    const orQuery = [...baseFilters, phoneFilter].filter(Boolean).join(',');

    const { data, error } = await db
        .from('profiles')
        .select('id, display_id, first_name, last_name, username, avatar_url, phone, phone_public')
        .or(orQuery)
        .limit(15);
    if (error) throw error;

    const me = await getCurrentUserId();
    return (data || [])
        .filter(u => u.id !== me && u.id !== BOT_ID)
        .map(u => ({ ...u, displayName: displayName(u) }));
}

// Текущий пользователь
export async function getCurrentUserId() {
    const { data: { user } } = await db.auth.getUser();
    return user ? user.id : null;
}

// Создать групповой чат
export async function createGroupChat(title, memberIds) {
  if (!memberIds || !memberIds.length) throw new Error('Выберите участников');
  const { data, error } = await db.rpc('create_group_chat', {
    group_title: title || 'Групповой чат',
    member_ids: memberIds,
  });
  if (error) throw error;
  return data;
}
