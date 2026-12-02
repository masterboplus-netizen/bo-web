import { db } from './supabase.js';

export async function fetchAllPhotos() {
    const { data, error } = await db.from('photos').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return data;
}

export async function fetchPhotosByLink(linkType, linkId) {
    const { data, error } = await db
        .from('photo_links')
        .select('photo_id, photos(*)')
        .eq('link_type', linkType)
        .eq('link_id', linkId);
    if (error) throw error;
    return (data || []).map(l => l.photos).filter(Boolean);
}

export async function createPhoto({ storagePath, mime = 'image/jpeg', size = 0, title = null, category = 'none' }) {
    const { data: { user } } = await db.auth.getUser();
    const { data, error } = await db.from('photos').insert([{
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
    const { error } = await db.from('photos').delete().eq('id', photoId);
    if (error) throw error;
}

export function getPublicUrl(storagePath) {
    if (!storagePath) return '';
    const { data } = db.storage.from('photos').getPublicUrl(storagePath);
    return data.publicUrl;
}

// 7. Получить все связи конкретного фото
export async function fetchPhotoLinks(photoId) {
    const { data, error } = await db.from('photo_links').select('link_type, link_id').eq('photo_id', photoId);
    if (error) throw error;
    return data || [];
}
