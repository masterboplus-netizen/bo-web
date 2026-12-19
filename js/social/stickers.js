// ===== СТИКЕРЫ (Supabase: таблица stickers + bucket photos, путь stickers/...) =====
import { db } from '../api/supabase.js';

let _cache = null;

export async function fetchStickers(force = false) {
    if (_cache && !force) return _cache;
    try {
        const { data, error } = await db
            .from('stickers')
            .select('id, pack_id, name, file_path, emoji, sort_order')
            .order('sort_order', { ascending: true });
        if (error) throw error;
        const list = (data || []).map(s => {
            const { data: urlData } = db.storage.from('stickers').getPublicUrl(s.file_path);
            return { ...s, url: urlData?.publicUrl || '' };
        });
        _cache = list;
        return list;
    } catch (e) {
        console.error('fetchStickers error:', e);
        return [];
    }
}

export function clearStickersCache() { _cache = null; }
