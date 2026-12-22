import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);

webpush.setVapidDetails(
  Deno.env.get('VAPID_SUBJECT')!,
  Deno.env.get('VAPID_PUBLIC_KEY')!,
  Deno.env.get('VAPID_PRIVATE_KEY')!
);

Deno.serve(async (req) => {
  try {
    console.log('CHECK env:', JSON.stringify({
      pub_len: VAPID_PUBLIC?.length,
      pub_start: VAPID_PUBLIC?.slice(0, 12),
      priv_len: VAPID_PRIVATE?.length,
      priv_start: VAPID_PRIVATE?.slice(0, 12),
      subj: VAPID_SUBJECT,
    }));
    const body = await req.json();
    const rec = body.record || body;
    const userId = rec.user_id;
    if (!userId) return new Response('no user_id', { status: 400 });

    const { data: subs } = await supabase
      .from('push_subscriptions')
      .select('endpoint, p256dh, auth')
      .eq('user_id', userId);

    if (!subs?.length) return new Response('no subs', { status: 200 });

    const payload = JSON.stringify({
      title: rec.title || 'Master&Boss',
      body: rec.body || '',
      url: rec.link || '/'
    });

    for (const s of subs) {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          payload
        );
      } catch (e: any) {
        if (e.statusCode === 410 || e.statusCode === 404) {
          await supabase.from('push_subscriptions').delete().eq('endpoint', s.endpoint);
        }
      }
    }
    return new Response('ok', { status: 200 });
  } catch (e: any) {
    return new Response('error: ' + e.message, { status: 500 });
  }
});
