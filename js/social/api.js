import { db } from '../api/supabase.js';
import { searchUsers, searchUsersSmart, displayName } from '../api/user_search.js';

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
    // если чат был скрыт (hidden_at) — вернуть его в список
    try { await unhideChat(data); } catch (e) {}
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
    const me = await getCurrentUserId();
    let clearedAt = null;
    if (me) {
        const { data: cm } = await db
            .from('chat_members')
            .select('cleared_at')
            .eq('chat_id', chatId)
            .eq('profile_id', me)
            .maybeSingle();
        clearedAt = cm?.cleared_at || null;
    }
    let q = db.from('messages')
        .select('*')
        .eq('chat_id', chatId);
    if (clearedAt) q = q.gt('created_at', clearedAt);
    const { data, error } = await q.order('created_at', { ascending: true });
    if (error) throw error;
    return data;
}

// Имя пользователя из профиля

// Все чаты пользователя с данными собеседника (для direct) и названием
export async function fetchUserChats() {
    const userId = await getCurrentUserId();
    const { data, error } = await db
        .from('chat_members')
        .select('chat_id, pinned_at, hidden_at, chats!inner(*)')
        .eq('profile_id', userId);
    if (error) throw error;

    const chats = data.map(item => item.chats);
    const directIds = chats.filter(c => c.type === 'direct').map(c => c.id);

    let peers = {};
    if (directIds.length) {
        const { data: members, error: memErr } = await db
            .from('chat_members')
            .select('chat_id, profile_id, profiles!inner(id, first_name, last_name, username, avatar_url, last_seen)')
            .in('chat_id', directIds)
            .neq('profile_id', userId);
        if (memErr) throw memErr;
        (members || []).forEach(m => {
            peers[m.chat_id] = {
                id: m.profile_id,
                name: displayName(m.profiles),
                avatar_url: m.profiles?.avatar_url || null,
                last_seen: m.profiles?.last_seen || null,
            };
        });
    }

    const mapped = data.filter(item => !item.hidden_at).map(item => {
        const c = item.chats;
        return {
            ...c,
            pinned_at: item.pinned_at || null,
            peer: c.type === 'direct' ? peers[c.id] || null : null,
            displayTitle: c.type === 'bot'
                ? 'Бо'
                : (c.type === 'direct'
                    ? (peers[c.id]?.name || 'Личный чат')
                    : (c.title || 'Групповой чат')),
        };
    });
    mapped.sort((a, b) => {
        const pa = a.pinned_at ? 1 : 0;
        const pb = b.pinned_at ? 1 : 0;
        if (pa !== pb) return pb - pa;
        return new Date(b.created_at || 0) - new Date(a.created_at || 0);
    });
    return mapped;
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

export { searchUsers, searchUsersSmart };

// ===== ЗАПРОСЫ НА ОБЩЕНИЕ / БЛОКИРОВКА / ВЫХОД ИЗ ГРУППЫ =====

// Принять запрос на общение (я — to_user)
export async function acceptChatRequest(chatId) {
    const { error } = await db
        .from('chat_requests')
        .update({ status: 'accepted', updated_at: new Date().toISOString() })
        .eq('chat_id', chatId)
        .eq('to_user', (await getCurrentUserId()));
    if (error) throw error;
}

// Отклонить запрос (я — to_user)
export async function declineChatRequest(chatId) {
    const { error } = await db
        .from('chat_requests')
        .update({ status: 'declined', updated_at: new Date().toISOString() })
        .eq('chat_id', chatId)
        .eq('to_user', (await getCurrentUserId()));
    if (error) throw error;
}

// Заблокировать пользователя (я — blocker, blockedId — кого блокирую)
export async function blockUser(chatId, blockedId) {
    const me = await getCurrentUserId();
    if (!me || !blockedId || me === blockedId) return;
    const { error: e1 } = await db
        .from('blocked_users')
        .insert([{ blocker_id: me, blocked_id: blockedId }]);
    if (e1 && !String(e1.message || '').includes('duplicate')) throw e1;

    // если есть запрос в этом чате — помечаем blocked
    await db
        .from('chat_requests')
        .update({ status: 'blocked', updated_at: new Date().toISOString() })
        .eq('chat_id', chatId)
        .eq('to_user', me);
}

// Разблокировать пользователя
export async function unblockUser(blockedId, chatId) {
    const me = await getCurrentUserId();
    if (!me) return;
    if (blockedId) {
        const { error } = await db
            .from('blocked_users')
            .delete()
            .eq('blocker_id', me)
            .eq('blocked_id', blockedId);
        if (error) throw error;
    }
    if (chatId) {
        const { error: e2 } = await db
            .from('chat_requests')
            .update({ status: 'accepted', updated_at: new Date().toISOString() })
            .eq('chat_id', chatId)
            .eq('to_user', me);
        if (e2) throw e2;
    }
}

// Выйти из группы (удалить себя из chat_members)
export async function leaveGroup(chatId) {
    const me = await getCurrentUserId();
    if (!me) return;
    const { error } = await db
        .from('chat_members')
        .delete()
        .eq('chat_id', chatId)
        .eq('profile_id', me);
    if (error) throw error;
}

// Получить статус запроса для чата (для текущего пользователя)
export async function getChatRequestStatus(chatId) {
    const me = await getCurrentUserId();
    if (!me) return null;
    const { data, error } = await db
        .from('chat_requests')
        .select('*')
        .eq('chat_id', chatId)
        .or(`from_user.eq.${me},to_user.eq.${me}`)
        .limit(1)
        .maybeSingle();
    if (error) return null;
    return data;
}

// Проверить, заблокирован ли я собеседником в этом direct-чате
export async function isBlockedInDirect(chatId) {
    const me = await getCurrentUserId();
    if (!me) return false;
    const { data, error } = await db.rpc('is_blocked_in_direct', {
        p_chat_id: chatId,
        p_sender_id: me,
    });
    if (error) return false;
    return !!data;
}


// ===== ЗАКРЕПЛЕНИЕ ЧАТОВ =====
export async function pinChat(chatId) {
    const me = await getCurrentUserId();
    if (!me) return;
    const { error } = await db
        .from('chat_members')
        .update({ pinned_at: new Date().toISOString() })
        .eq('chat_id', chatId)
        .eq('profile_id', me);
    if (error) throw error;
}

export async function unpinChat(chatId) {
    const me = await getCurrentUserId();
    if (!me) return;
    const { error } = await db
        .from('chat_members')
        .update({ pinned_at: null })
        .eq('chat_id', chatId)
        .eq('profile_id', me);
    if (error) throw error;
}


// ===== СКРЫТЬ ЧАТ (у себя, как в Telegram) =====
export async function hideChat(chatId) {
    const me = await getCurrentUserId();
    if (!me) return;
    const { error } = await db
        .from('chat_members')
        .update({ hidden_at: new Date().toISOString() })
        .eq('chat_id', chatId)
        .eq('profile_id', me);
    if (error) throw error;
}

export async function unhideChat(chatId) {
    const me = await getCurrentUserId();
    if (!me) return;
    const { error } = await db
        .from('chat_members')
        .update({ hidden_at: null })
        .eq('chat_id', chatId)
        .eq('profile_id', me);
    if (error) throw error;
}


// ===== ОЧИСТИТЬ ИСТОРИЮ (только у себя) =====
export async function clearHistory(chatId) {
    const me = await getCurrentUserId();
    if (!me) return;
    const { error } = await db
        .from('chat_members')
        .update({ cleared_at: new Date().toISOString() })
        .eq('chat_id', chatId)
        .eq('profile_id', me);
    if (error) throw error;
}
