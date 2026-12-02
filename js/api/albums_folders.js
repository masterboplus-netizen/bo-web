import { db } from './supabase.js';
import { linkPhoto, unlinkPhoto } from './photos.js';

// === ПАПКИ ===
export async function fetchFolders() {
    const { data, error } = await db.from('photo_folders').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return data;
}

export async function createFolder(name) {
    const { data, error } = await db.from('photo_folders').insert([{ name }]).select();
    if (error) throw error;
    return data[0];
}

// === АЛЬБОМЫ ===
export async function fetchAlbums(folderId = null) {
    let query = db.from('photo_albums').select('*').order('created_at', { ascending: false });
    if (folderId !== null) query = query.eq('folder_id', folderId);
    const { data, error } = await query;
    if (error) throw error;
    return data;
}

export async function createAlbum(name, folderId = null) {
    const { data, error } = await db.from('photo_albums').insert([{ name, folder_id: folderId }]).select();
    if (error) throw error;
    return data[0];
}

// === ФОТО В АЛЬБОМЕ (через photo_links) ===
export async function fetchAlbumPhotos(albumId) {
    const { data, error } = await db.from('photo_links')
        .select('photos(*)')
        .eq('link_type', 'album')
        .eq('link_id', albumId);
    if (error) throw error;
    return (data || []).map(l => l.photos).filter(Boolean);
}

export async function addPhotoToAlbum(albumId, photoId) {
    await linkPhoto(photoId, 'album', albumId);
}

export async function fetchAlbumPreview(albumId) {
    const { data, error } = await db.from('photo_links')
        .select('photos(storage_path)')
        .eq('link_type', 'album')
        .eq('link_id', albumId)
        .limit(4);
    if (error) throw error;
    return (data || []).map(l => l.photos?.storage_path).filter(Boolean);
}

// === ФОТО В ПАПКЕ (через photo_links) ===
export async function fetchFolderPhotos(folderId) {
    const { data, error } = await db.from('photo_links')
        .select('photos(*)')
        .eq('link_type', 'folder')
        .eq('link_id', folderId);
    if (error) throw error;
    return (data || []).map(l => l.photos).filter(Boolean);
}
