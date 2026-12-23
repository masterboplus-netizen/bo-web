import { understand } from './engine/understanding.js';
import { buildPlan } from './engine/reasoning.js';
import { executeActions } from './engine/action.js';

export const MasterBossBrain = {
  plan: async function(text, context = {}) {
    if (!text) return { status: 'error', message: 'Пустой ввод' };
    const intents = await understand(text, context);
    return buildPlan(intents, context);
  },
  execute: async function(plan, context = {}) {
    if (plan.status !== 'ok') return plan;
    return await executeActions(plan, context);
  },
  handle: async function(text, context = {}) {
    const plan = await this.plan(text, context);
    if (plan.status !== 'ok') return plan;
    return await this.execute(plan, context);
  }
};

window.brainTest = async (text) => {
  console.log(`[ТЕСТ] Отправляю в мозг: "${text}"`);
  const result = await MasterBossBrain.handle(text, { tenant_id: 1, object_id: 1, room_id: 5 });
  console.log('[РЕЗУЛЬТАТ]', result);
  return result;
};

window.MasterBossBrain = MasterBossBrain;


// Офлайн-очередь: выполнить при появлении сети
window.addEventListener('online', async () => {
  try {
    const q = JSON.parse(localStorage.getItem('bo_offline_queue') || '[]');
    if (!q.length) return;
    const rest = [];
    for (const item of q) {
      try {
        const res = await window.MasterBossBrain.handle(item.text, item.context || {});
        if (res && res.status === 'completed') {
          console.log('[offline queue] выполнено:', item.text);
        } else {
          rest.push(item);
        }
      } catch (e) {
        rest.push(item);
      }
    }
    localStorage.setItem('bo_offline_queue', JSON.stringify(rest));
    if (window.renderTasks) window.renderTasks();
  } catch (e) { console.warn('offline queue error', e); }
});
