import { db } from '../../api/supabase.js';
import { getCurrentUser } from '../../api/auth.js';

export async function fetchProfile() {
    const user = await getCurrentUser();
    if (!user) throw new Error('Пользователь не найден');

    const { data, error } = await db.from('profiles').select('*').eq('id', user.id).single();
    if (error && error.code !== 'PGRST116') throw error;

    return data || { id: user.id, display_id: '', first_name: '', last_name: '', username: '', phone: '', company_name: '', position: '', position_id: null, role: 'master', country: 'Россия', city: '', experience_years: 0, social_links: '', bio: '', looking_for_job: false, avatar_url: '', birthday: '', hide_birthday_year: false, phone_public: false, email: user.email };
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

// Загрузка аватарки в Storage
export async function uploadAvatar(file) {
    const user = await getCurrentUser();
    if (!user) throw new Error('Пользователь не найден');

    const fileExt = file.name.split('.').pop();
    const filePath = `${user.id}/avatar.${fileExt}`;

    const { error: uploadError } = await db.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true });

    if (uploadError) throw uploadError;

    const { data } = db.storage.from('avatars').getPublicUrl(filePath);
    return data.publicUrl;
}

// Сжатие изображения перед загрузкой (чтобы не грузить 10 МБ)
export function compressImage(file, maxWidth = 400, quality = 0.8) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const scaleSize = maxWidth / img.width;
                canvas.width = maxWidth;
                canvas.height = img.height * scaleSize;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                canvas.toBlob((blob) => {
                    resolve(new File([blob], file.name, { type: 'image/jpeg' }));
                }, 'image/jpeg', quality);
            };
            img.onerror = (e) => reject(e);
        };
    });
}

// === НАВЫКИ ===
export async function fetchSkills(profileId) {
    const { data, error } = await db.from('profile_skills').select('*').eq('profile_id', profileId).order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
}

export async function addSkill(skill) {
    const { data, error } = await db.from('profile_skills').insert([skill]).select();
    if (error) throw error;
    return data[0];
}

export async function deleteSkill(id) {
    const { error } = await db.from('profile_skills').delete().eq('id', id);
    if (error) throw error;
    return true;
}

// Проверка, свободен ли никнейм
export async function isUsernameAvailable(username, currentUserId) {
    // Если ник не изменился — он доступен
    if (!username) return true;
    
    const { data, error } = await db
        .from('profiles')
        .select('id')
        .eq('username', username)
        .neq('id', currentUserId); // Исключаем самого себя

    if (error) throw error;
    
    // Если массив пустой — ник свободен
    return data.length === 0;
}

// === КОМПАНИИ ===
export async function fetchCompanies() {
    const { data, error } = await db.from('companies').select('*').order('name');
    if (error) throw error;
    return data || [];
}

export async function createCompany(name) {
    const { data, error } = await db.from('companies').insert([{ name }]).select();
    if (error) {
        if (error.code === '23505') { // Unique violation
            const { data: existing } = await db.from('companies').select('*').eq('name', name).single();
            return existing;
        }
        throw error;
    }
    return data[0];
}

// ===== НАВЫКИ ИЗ СПРАВОЧНИКА (ref_skills / profile_ref_skills) =====
export async function fetchRefSkills() {
    const { data, error } = await db
        .from('ref_skills')
        .select('id, name, category')
        .order('category', { ascending: true })
        .order('name', { ascending: true });
    if (error) throw error;
    return data || [];
}

export async function fetchUserRefSkills(profileId) {
    const { data, error } = await db
        .from('profile_ref_skills')
        .select('skill_id')
        .eq('profile_id', profileId);
    if (error) throw error;
    return (data || []).map(r => Number(r.skill_id));
}

export async function saveUserRefSkills(profileId, skillIds) {
    const { error: delErr } = await db
        .from('profile_ref_skills')
        .delete()
        .eq('profile_id', profileId);
    if (delErr) throw delErr;
    if (skillIds && skillIds.length) {
        const rows = skillIds.map(id => ({ profile_id: profileId, skill_id: id }));
        const { error: insErr } = await db.from('profile_ref_skills').insert(rows);
        if (insErr) throw insErr;
    }
    return true;
}

// ===== ДОЛЖНОСТИ ИЗ СПРАВОЧНИКА (ref_positions) =====
export async function fetchRefPositions() {
    const { data, error } = await db
        .from('ref_positions')
        .select('id, name')
        .order('name', { ascending: true });
    if (error) throw error;
    return data || [];
}

// ===== НАСТРОЙКИ МЕССЕНДЖЕРА / ПОИСКА =====
export const MESSENGER_SETTINGS_KEYS = [
    'show_online', 'notify_messages',
    'search_name', 'search_city', 'search_position',
    'search_skills', 'search_company', 'search_username',
];

export async function fetchMessengerSettings(profileId) {
    const { data, error } = await db
        .from('profiles')
        .select(MESSENGER_SETTINGS_KEYS.join(','))
        .eq('id', profileId)
        .single();
    if (error) throw error;
    return data || {};
}

export async function saveMessengerSettings(profileId, settings) {
    const { error } = await db
        .from('profiles')
        .update(settings)
        .eq('id', profileId);
    if (error) throw error;
    return true;
}
