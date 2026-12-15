// ===== УНИВЕРСАЛЬНЫЙ ПОИСК ПОЛЬЗОВАТЕЛЕЙ =====
// Используется в чате, бригадах, объектах, ассистенте.
import { db } from './supabase.js';

async function getCurrentUserId() {
    const { data: { user } } = await db.auth.getUser();
    return user ? user.id : null;
}

export function displayName(profile) {
    if (!profile) return 'Пользователь';
    const full = [profile.first_name, profile.last_name].filter(Boolean).join(' ').trim();
    return full || profile.username || profile.display_id || 'Пользователь';
}

/**
 * Универсальный поиск через RPC search_profiles.
 * Поддерживает:
 *  - query: текст (имя, фамилия, username, display_id, город, должность, название навыка)
 *  - skillId: точный id из ref_skills
 *  - companyId: uuid компании
 */
export async function searchProfiles({ query = null, skillId = null, companyId = null, limit = 20 } = {}) {
    if (!query && !skillId && !companyId) return [];

    const { data, error } = await db.rpc('search_profiles', {
        p_query: query || null,
        p_skill_id: skillId || null,
        p_company_id: companyId || null,
        p_limit: limit,
    });
    if (error) throw error;

    return (data || []).map(u => ({
        ...u,
        position: u.position_text,
        displayName: displayName(u),
    }));
}

/**
 * Поиск по названию навыка (например, «плитка» → «Укладка плитки»).
 * Возвращает id из ref_skills.
 */
export async function findSkillByName(name) {
    if (!name || name.trim().length < 2) return null;
    const { data, error } = await db.rpc('find_skill', { p_query: name.trim() });
    if (error) throw error;
    return data && data.length ? data[0] : null;
}

/**
 * Умный поиск для UI/чата:
 *  - сначала пробуем найти навык по запросу (ref_skills.name ilike);
 *  - если нашли — ищем по skill_id (через RPC);
 *  - если нет — ищем по тексту (p_query).
 */
export async function searchUsersSmart(query, options = {}) {
    const q = (query || '').trim().replace(/^@/, '');
    if (q.length < 2) return [];

    const me = await getCurrentUserId();
    const excludeSelf = (arr) => (arr || []).filter(u => u.id !== me);

    // 1. пытаемся найти навык
    let skill = null;
    try {
        skill = await findSkillByName(q);
    } catch (e) {
        console.warn('findSkillByName error:', e);
    }

    if (skill) {
        const bySkill = excludeSelf(await searchProfiles({ skillId: skill.id, companyId: options.company_id || null, limit: options.limit || 20 }));
        if (bySkill.length) return bySkill;
        // если по навыку никого — падаем на текстовый поиск
    }

    // 2. текстовый поиск через RPC
    return excludeSelf(await searchProfiles({
        query: q,
        companyId: options.company_id || null,
        limit: options.limit || 20,
    }));
}

/**
 * Прямой поиск по таблице profiles (без RPC) — оставлен для совместимости
 * и быстрых проверок. Поддерживает телефон (phone_public) и email (если появится).
 */
export async function searchUsers(query, options = {}) {
    const { limit = 15, excludeIds = [], role = null, company_id = null, city = null } = options;
    const q = (query || '').trim().replace(/^@/, '');
    const hasQuery = q.length >= 2;
    if (!hasQuery && !role && !company_id && !city) return [];

    let builder = db
        .from('profiles')
        .select('id, display_id, first_name, last_name, username, avatar_url, phone, phone_public, city, company_id, position, role')
        .limit(limit + excludeIds.length);

    if (hasQuery) {
        const orFilters = [
            `username.ilike.%${q}%`,
            `first_name.ilike.%${q}%`,
            `last_name.ilike.%${q}%`,
            `display_id.ilike.%${q}%`,
            `city.ilike.%${q}%`,
            `position.ilike.%${q}%`,
            `role.ilike.%${q}%`,
        ];
        const digits = q.replace(/[^0-9]/g, '');
        if (digits.length >= 4) {
            orFilters.push(`and(phone_public.eq.true,phone.ilike.%${digits}%)`);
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

// Короткая карточка пользователя для UI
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
