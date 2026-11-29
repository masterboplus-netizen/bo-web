import { db } from './supabase.js';
import { getCurrentUserId } from './auth.js';

export async function logVoiceRequest(data) {
    try {
        const userId = await getCurrentUserId();
        if (!userId) return;

        await db.from('voice_logs').insert([{
            user_id: userId,
            ...data
        }]);
    } catch (e) {
        console.error('Не удалось записать лог:', e);
    }
}
