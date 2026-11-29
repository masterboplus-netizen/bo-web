import { db } from './supabase.js';

// Функция для бота: находит объект по названию и возвращает его UUID
export async function findObjectByName(name) {
    const { data: { user } } = await db.auth.getUser();
    if (!user) return null;

    // Ищем объект, где мы владелец или участник, и название совпадает (без учета регистра)
    const { data, error } = await db
        .from('objects')
        .select('id, name')
        .ilike('name', `%${name}%`) // Ищем по частичному совпадению
        .limit(1);

    if (error || !data || data.length === 0) return null;
    return data[0]; // Возвращаем { id, name }
}
