export function buildPlan(intents, context) {
  const actions = [];
  const errors = [];

  // "Докупить X" без суммы -> задача; "Купить X за N" -> закупка
  function normalizePurchaseVsTask(intent) {
    const raw = (intent.intent || '').toLowerCase().trim();
    const slots = intent.slots || {};
    const hasAmount = slots.amount != null || slots.price != null || slots.sum != null;

    if (raw === 'add_purchase' && !hasAmount) {
      return { ...intent, intent: 'add_task', slots: { ...slots, _from_purchase: true } };
    }
    return intent;
  }

  for (const rawIntent of intents) {
    const intent = normalizePurchaseVsTask(rawIntent);
    const raw = (intent.intent || '').toLowerCase().trim();

    if (raw === 'network_error') {
      actions.push({ tool: 'queue', payload: { text: intent.slots?.message || '' } });
      continue;
    }
    if (raw === 'unknown') {
      errors.push('Не понял фразу. Попробуйте переформулировать.');
      continue;
    }
    if (raw === 'clarify') {
      actions.push({ tool: 'clarify', payload: intent.slots });
      continue;
    }
    if (raw === 'chat') {
      actions.push({ tool: 'chat', payload: intent.slots });
      continue;
    }

    let toolName = raw;
    if (raw === 'create_obj' || raw === 'createobject' || raw === 'add_object') {
      toolName = 'create_object';
    }

    // Для add_task/add_purchase — пометим, что нужен резолв объекта (сделает action.js)
    if (toolName === 'add_task' || toolName === 'add_purchase') {
      actions.push({
        tool: toolName,
        payload: intent.slots || {},
        _needsObjectCheck: true
      });
      continue;
    }

    actions.push({ tool: toolName, payload: intent.slots || {} });
  }

  if (errors.length > 0 && actions.length === 0) {
    return { status: 'error', errors };
  }

  return { status: 'ok', actions };
}
