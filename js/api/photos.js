import { db } from './supabase.js';

export async function fetchAllPhotos() {
    const { data, error } = await db.from('photos').select('*').is('deleted_at', null).is('archived_at', null).order('created_at', { ascending: false });
    if (error) throw error;
    // Возвращаем как есть, но гарантируем, что photo_url есть
    return (data || []).map(p => ({
        ...p,
        photo_url: p.photo_url || (p.storage_path ? db.storage.from('photos').getPublicUrl(p.storage_path).data.publicUrl : '')
    }));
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
    
    if (error) throw new Error('Ошибка базы: ' + error.message);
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
    const { error: linkErr } = await db.from('photo_links').delete().eq('photo_id', photoId);
    if (linkErr) throw linkErr;
    const { error } = await db.from('photos').delete().eq('id', photoId);
    if (error) throw error;
}

export function getPublicUrl(storagePath) {
    if (!storagePath) return '';
    const { data } = db.storage.from('photos').getPublicUrl(storagePath);
    return data ? data.publicUrl : '';
}

// ==== КОРЗИНА (soft-delete) ====

export async function movePhotoToTrash(photoId) {
    const { error } = await db.from('photos')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', photoId);
    if (error) throw error;
}

export async function restorePhotoFromTrash(photoId) {
    const { error } = await db.from('photos')
        .update({ deleted_at: null })
        .eq('id', photoId);
    if (error) throw error;
}

export async function fetchTrashPhotos() {
    const { data, error } = await db.from('photos')
        .select('*')
        .not('deleted_at', 'is', null)
        .order('deleted_at', { ascending: false });
    if (error) throw error;
    return data || [];
}

// ==== АРХИВ ====
export async function movePhotoToArchive(photoId) {
    const { error } = await db.from('photos')
        .update({ archived_at: new Date().toISOString() })
        .eq('id', photoId);
    if (error) throw error;
}

export async function restorePhotoFromArchive(photoId) {
    const { error } = await db.from('photos')
        .update({ archived_at: null })
        .eq('id', photoId);
    if (error) throw error;
}

export async function fetchArchivedPhotos() {
    const { data, error } = await db.from('photos')
        .select('*')
        .not('archived_at', 'is', null)
        .is('deleted_at', null)
        .order('archived_at', { ascending: false });
    if (error) throw error;
    return data || [];
}
