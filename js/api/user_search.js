// ===== УНИВЕРСАЛЬНЫЙ ПОИСК ПОЛЬЗОВАТЕЛЕЙ =====
// Используется в чате, бригадах, объектах, ассистенте.
import { db } from './supabase.js';

export function displayName(profile) {
    if (!profile) return 'Пользователь';
    const full = [profile.first_name, profile.last_name].filter(Boolean).join(' ').trim();
    return full || profile.username || profile.display_id || 'Пользователь';
}

/**
 * searchUsers(query, options)
 * options = {
 *   limit: number (default 15),
 *   excludeIds: string[],
 *   role: string | null,        // например 'плиточник' или 'worker' — ищем по подстроке
 *   company_id: string | null,  // точное совпадение
 *   city: string | null,        // подстрока
 *   includeEmail: boolean       // по умолчанию false
 * }
 */
export async function searchUsers(query, options = {}) {
    const {
        limit = 15,
        excludeIds = [],
        role = null,
        company_id = null,
        city = null,
        includeEmail = false,
    } = options;

    const q = (query || '').trim().replace(/^@/, '');

    // Если запроса нет, но есть фильтр (роль/компания/город) — ищем по фильтру
    const hasQuery = q.length >= 2;
    const hasFilter = role || company_id || city;
    if (!hasQuery && !hasFilter) return [];

    const fields = [
        'id', 'display_id', 'first_name', 'last_name',
        'username', 'avatar_url', 'phone', 'phone_public',
        'city', 'company_id', 'position', 'role',
    ];
    if (includeEmail) fields.push('email');

    let builder = db.from('profiles').select(fields.join(',')).limit(limit + excludeIds.length);

    if (hasQuery) {
        const orFilters = [
            `username.ilike.%${q}%`,
            `first_name.ilike.%${q}%`,
            `last_name.ilike.%${q}%`,
            `display_id.ilike.%${q}%`,
            `city.ilike.%${q}%`,
            `role.ilike.%${q}%`,       // поиск по названию роли (плиточник и т.п.)
            `position.ilike.%${q}%`,
        ];

        const digits = q.replace(/[^0-9]/g, '');
        if (digits.length >= 4) {
            orFilters.push(`and(phone_public.eq.true,phone.ilike.%${digits}%)`);
        }
        if (includeEmail && q.includes('@')) {
            orFilters.push(`email.ilike.%${q}%`);
        }

        builder = builder.or(orFilters.join(','));
    }

    if (role) builder = builder.ilike('role', `%${role}%`);
    if (company_id) builder = builder.eq('company_id', company_id);
    if (city) builder = builder.ilike('city', `%${city}%`);

    const { data, error } = await builder;
    if (error) throw error;

    return (data || [])
        .filter(u => !excludeIds.includes(u.id))
        .slice(0, limit)
        .map(u => ({ ...u, displayName: displayName(u) }));
}

// Короткая карточка пользователя для UI (чат, бригады, объекты)
export async function getUserBrief(userId) {
    if (!userId) return null;
    const { data, error } = await db
        .from('profiles')
        .select('id, display_id, first_name, last_name, username, avatar_url, city, company_id, position, role')
        .eq('id', userId)
        .single();
    if (error) return null;
    return { ...data, displayName: displayName(data) };
}
