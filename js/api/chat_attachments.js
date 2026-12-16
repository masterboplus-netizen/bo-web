// ===== ВЛОЖЕНИЯ И КАРТОЧКИ В ЧАТЕ =====
import { db } from './supabase.js';

function compressImage(file, maxWidth = 1200, quality = 0.8) {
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
        reader.onerror = (e) => reject(e);
    });
}

// Загрузить картинку в Storage (бакет photos) и вернуть публичный URL
export async function uploadChatImage(file, chatId) {
    const compressed = await compressImage(file);
    const fileName = `chat/${chatId}/${Date.now()}.jpg`;
    const { error } = await db.storage.from('photos').upload(fileName, compressed, { contentType: 'image/jpeg' });
    if (error) throw error;
    const { data } = db.storage.from('photos').getPublicUrl(fileName);
    return data.publicUrl;
}

// Карточки-метаданные
export function buildObjectCard(object) {
    return {
        type: 'object',
        meta: { object_id: object.id, name: object.name || 'Объект', code: object.code || null },
    };
}

export function buildTaskCard(task) {
    return {
        type: 'task',
        meta: { task_id: task.id, title: task.title || 'Задача' },
    };
}

// Открыть карточку (вызывается по клику в ленте)
window.openAttachment = function (type, metaJson) {
    try {
        const meta = typeof metaJson === 'string' ? JSON.parse(metaJson) : metaJson;
        if (type === 'object' && meta?.object_id) {
            window.openObject?.(meta.object_id);
        } else if (type === 'task' && meta?.task_id) {
            window.openTaskDetail?.(meta.task_id);
        }
    } catch (e) { console.warn('openAttachment error', e); }
};

// Загрузить видео (без сжатия) в photos
export async function uploadChatVideo(file, chatId) {
    const ext = (file.name.split('.').pop() || 'mp4').toLowerCase();
    const fileName = `chat/${chatId}/${Date.now()}.${ext}`;
    const { error } = await db.storage.from('photos').upload(fileName, file, { contentType: file.type || 'video/mp4' });
    if (error) throw error;
    const { data } = db.storage.from('photos').getPublicUrl(fileName);
    return data.publicUrl;
}

// Загрузить документ (PDF, Excel, Word, txt) в photos
export async function uploadChatFile(file, chatId) {
    const ext = (file.name.split('.').pop() || 'bin').toLowerCase();
    const fileName = `chat/${chatId}/${Date.now()}_${(file.name || 'file').replace(/[^\w.\-]+/g, '_')}`;
    const { error } = await db.storage.from('photos').upload(fileName, file, { contentType: file.type || 'application/octet-stream' });
    if (error) throw error;
    const { data } = db.storage.from('photos').getPublicUrl(fileName);
    return data.publicUrl;
}
