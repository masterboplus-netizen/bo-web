import { db } from '../../api/supabase.js';
import { getCurrentUser } from '../../api/auth.js';

export async function fetchProfile() {
    const user = await getCurrentUser();
    if (!user) throw new Error('Пользователь не найден');

    const { data, error } = await db.from('profiles').select('*').eq('id', user.id).single();
    if (error && error.code !== 'PGRST116') throw error;

    return data || { id: user.id, first_name: '', last_name: '', username: '', phone: '', company_name: '', position: '', bio: '', looking_for_job: false, avatar_url: '', birthday: '', hide_birthday_year: false, phone_public: false };
}

export async function saveProfile(updates) {
    const { error } = await db.from('profiles').upsert(updates);
    if (error) throw error;
    return true;
}

export function generateUsername(firstName, userId) {
    const base = (firstName || 'user').toLowerCase().replace(/[^a-z0-9]/g, '');
    const suffix = String(userId || Math.floor(1000 + Math.random() * 9000)).slice(-4);
    return `${base}_${suffix}`;
}
