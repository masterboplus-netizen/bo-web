// ===== WEB PUSH (подписка) =====
import { db } from './supabase.js';

const VAPID_PUBLIC = 'BNCTwmVKXk4YQJBdKFe1KONJ7ObJsQPQfmf4VNKjGWNJEMo1J5QuLUipZm3f_Vh-o5msodUYHOi11TfwChNRIKI';

function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
    return outputArray;
}

export async function initPush() {
    try {
        if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
            console.warn('Push not supported');
            return;
        }
        const { data: { user } } = await db.auth.getUser();
        if (!user) return;

        if (Notification.permission === 'denied') return;
        if (Notification.permission === 'default') {
            const perm = await Notification.requestPermission();
            if (perm !== 'granted') return;
        }

        const registration = await navigator.serviceWorker.ready;
        let sub = await registration.pushManager.getSubscription();
        if (!sub) {
            sub = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC),
            });
        }

        const subJson = sub.toJSON();
        const p256dh = subJson.keys?.p256dh;
        const auth = subJson.keys?.auth;
        if (!p256dh || !auth) return;

        const { error } = await db.from('push_subscriptions').upsert(
            { user_id: user.id, endpoint: subJson.endpoint, p256dh, auth },
            { onConflict: 'user_id,endpoint' }
        );
        if (error) console.warn('push subscribe save error', error);
        else console.log('Push subscribed');
    } catch (e) {
        console.warn('initPush error', e);
    }
}
