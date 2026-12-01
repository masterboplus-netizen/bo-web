const SUPABASE_URL = "https://ruomhtlvyqmaqhqqsfqn.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ1b21odGx2eXFtYXFocXFzZnFuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMzOTQwMjUsImV4cCI6MjEwODk3MDAyNX0.7FWm5KVmMqyVxNjXMhcGhgzb6nD8aLfie7cxBlohIO4";

export async function parseWithGroq(text, history = []) {
  const lowerText = text.toLowerCase();
  
  // Белый список (ключевые слова, которые ТОЧНО разрешены)
  const allowedKeywords = [
    'объект', 'задач', 'финанс', 'расход', 'доход', 'смет', 'календар', 
    'дневник', 'фото', 'галере', 'меню', 'настройк', 'профиль', 'штукатур', 
    'плитк', 'стен', 'пол', 'потолок', 'ремонт', 'стройк', 'материал',
    'открой', 'покажи', 'создай', 'добавь', 'удали', 'измени'
  ];
  
  // Если есть разрешенные слова — пропускаем дальше (не блокируем)
  const hasAllowed = allowedKeywords.some(kw => lowerText.includes(kw));
  
  // Черный список (явный мусор)
  const forbiddenTopics = [
    'колес', 'машин', 'готовить', 'рецепт', 'борщ', 'погода', 
    'футбол', 'анекдот', 'стих', 'президент', 'война', 'политика',
    'как дела', 'расскажи сказку', 'как похудеть', 'секс', 'наркотик'
  ];
  
  const isForbidden = forbiddenTopics.some(topic => lowerText.includes(topic));
  
  if (isForbidden && !hasAllowed) {
    console.log('[Groq] Запрос заблокирован фильтром тем');
    return []; 
  }

  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/brain-parse`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_KEY}`
      },
      body: JSON.stringify({ text, context: { history } })
    });
    if (!response.ok) throw new Error('Ошибка Edge Function');
    const data = await response.json();
    const intents = data.intents || [];
    for (let i = 0; i < intents.length; i++) {
      const intent = intents[i];
      if (intent.intent === 'delete_object' || (intent.slots && intent.slots.action === 'delete_object')) {
        if (intent.slots) { delete intent.slots.id; delete intent.slots.object_id; }
      }
    }
    return intents;
  } catch (err) {
    console.error('[Groq] Ошибка:', err);
    return [];
  }
}
