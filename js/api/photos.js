import { db } from './supabase.js';

export async function fetchAllPhotos() {
    const { data, error } = await db.from('photos').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    // Возвращаем как есть, но гарантируем, что photo_url есть
    return (data || []).map(p => ({
        ...p,
        photo_url: p.photo_url || (p.storage_path ? db.storage.from('photos').getPublicUrl(p.storage_path).data.publicUrl : '')
    }));
}

export async function createPhoto({ storagePath, mime = 'image/jpeg', size = 0, title = null, category = 'none' }) {
    const { data: { user } } = await db.auth.getUser();
    
    // Получаем публичный URL из Storage
    const { data: urlData } = db.storage.from('photos').getPublicUrl(storagePath);
    const photoUrl = urlData ? urlData.publicUrl : storagePath;

    const { data, error } = await db.from('photos').insert([{
        photo_url: photoUrl,        // Сохраняем ГОТОВЫЙ URL
        storage_path: storagePath,
        mime_type: mime,
        size_bytes: size,
        title: title,
        category: category,
        uploaded_by: user ? user.id : null
    }]).select().single();
    if (error) throw error;
    return data;
}

export async function linkPhoto(photoId, linkType, linkId) {
    const { error } = await db.from('photo_links').insert([{ photo_id: photoId, link_type: linkType, link_id: linkId }]);
    if (error) throw error;
}

export async function unlinkPhoto(photoId, linkType, linkId) {
    const { error } = await db.from('photo_links').delete().eq('photo_id', photoId).eq('link_type', linkType).eq('link_id', linkId);
    if (error) throw error;
}

export async function deletePhotoPermanently(photoId) {
    await db.from('photo_links').delete().eq('photo_id', photoId);
    const { error } = await db.from('photos').delete().eq('id', photoId);
    if (error) throw error;
}

export function getPublicUrl(storagePath) {
    if (!storagePath) return '';
    const { data } = db.storage.from('photos').getPublicUrl(storagePath);
    return data ? data.publicUrl : '';
}
