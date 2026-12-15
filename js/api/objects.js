import { db } from './supabase.js';

// 1. Получение одного объекта
export async function fetchObject(id) {
    const { data, error } = await db.from('objects').select('*').eq('id', id).single();
    if (error) throw error;
    return data;
}

// 2. Получение списка всех объектов
export async function fetchObjects() {
    const { data, error } = await db.from('objects').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return data;
}

// 3. Универсальное обновление
export async function updateObject(id, arg2, arg3, arg4) {
    let updates = {};
    if (arg3 !== undefined || arg4 !== undefined) {
        updates = { name: arg2, address: arg3, budget: (arg4 === '' || isNaN(Number(arg4))) ? 0 : Number(arg4) };
    } else {
        updates = arg2;
    }
    const { data, error } = await db.from('objects').update(updates).eq('id', id).select().single();
    if (error) throw error;
    return data;
}

// 4. Удаление
export async function deleteObject(id) {
    const { error } = await db.from('objects').delete().eq('id', id);
    if (error) throw error;
    return true;
}

// 5. НОВАЯ функция (с владельцем)
export async function createObjectWithOwner(name, address = '', budget = 0, code = null) {
    const { data: { user } } = await db.auth.getUser();
    if (!user) throw new Error('Не авторизован');

    const safeBudget = (budget === '' || isNaN(Number(budget))) ? 0 : Number(budget);

    const { data: newObj, error: objError } = await db
        .from('objects')
        .insert({ 
            name: name, 
            budget: safeBudget, 
            city: address,
            created_by: user.id,
            status: 'active'
        })
        .select()
        .single();
    
    if (objError) throw objError;

    const { error: memError } = await db
        .from('object_members')
        .insert({
            object_id: newObj.id,
            user_id: user.id,
            role_name: 'owner',
            can_view_tasks: true,
            can_create_tasks: true,
            can_view_finance: true,
            can_view_diary: true,
            can_view_photos: true
        });

    if (memError) throw memError;
    return newObj;
}

// 6. СТАРАЯ функция-обертка (чтобы старые файлы не ругались на createObject)
export async function createObject(name, address, budget) {
    return createObjectWithOwner(name, address, budget, code);
}

// ===== УЧАСТНИКИ ОБЪЕКТА (с профилем и должностью) =====
export async function fetchObjectMembers(objectId) {
    const { data: members, error } = await db
        .from('object_members')
        .select('user_id, role_name, position_id, can_view_tasks, can_create_tasks, can_view_finance, can_view_diary, can_view_photos')
        .eq('object_id', objectId);
    if (error) throw error;
    if (!members || !members.length) return [];

    const userIds = [...new Set(members.map(m => m.user_id).filter(Boolean))];
    const positionIds = [...new Set(members.map(m => m.position_id).filter(Boolean))];

    let profilesById = {};
    if (userIds.length) {
        const { data: profiles, error: pErr } = await db
            .from('profiles')
            .select('id, first_name, last_name, username, avatar_url')
            .in('id', userIds);
        if (pErr) throw pErr;
        (profiles || []).forEach(p => { profilesById[p.id] = p; });
    }

    let positionsById = {};
    if (positionIds.length) {
        const { data: positions, error: posErr } = await db
            .from('ref_positions')
            .select('id, name')
            .in('id', positionIds);
        if (posErr) throw posErr;
        (positions || []).forEach(p => { positionsById[p.id] = p.name; });
    }

    return members.map(m => ({
        ...m,
        profile: profilesById[m.user_id] || null,
        position_name: m.position_id ? (positionsById[m.position_id] || null) : null,
    }));
}

export async function updateMemberPosition(objectId, userId, positionId) {
    const { error } = await db
        .from('object_members')
        .update({ position_id: positionId || null })
        .eq('object_id', objectId)
        .eq('user_id', userId);
    if (error) throw error;
    return true;
}
