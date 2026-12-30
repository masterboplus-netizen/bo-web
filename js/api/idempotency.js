// js/api/idempotency.js
// Общий модуль идемпотентности для diary_create.js и dictaphone.js.
// Чистые функции + работа с localStorage; без UI (confirm/alert).

export function uuidv4() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    if (typeof crypto === 'undefined' || typeof crypto.getRandomValues !== 'function') {
        throw new Error('crypto.getRandomValues недоступен — невозможно сгенерировать request_id');
    }
    const b = new Uint8Array(16);
    crypto.getRandomValues(b);
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    const h = Array.from(b).map(x => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
}

export function isValidUuid(s) {
    return typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
}

export function isValidStatus(s) {
    return s === 'pending' || s === 'needs_review' || s === 'partial' || s === 'conflict';
}

export function lsGetStrict(key) {
    let raw;
    try { raw = localStorage.getItem(key); }
    catch (e) { throw new Error('localStorage недоступен (чтение): ' + e.message); }
    if (raw === null) return { exists: false, value: null };
    let parsed;
    try { parsed = JSON.parse(raw); }
    catch (e) { return { exists: true, corrupted: true, raw }; }
    return { exists: true, value: parsed };
}

export function lsSetStrict(key, value) {
    const raw = JSON.stringify(value);
    try { localStorage.setItem(key, raw); }
    catch (e) { throw new Error('localStorage недоступен (запись): ' + e.message); }
    let check;
    try { check = localStorage.getItem(key); }
    catch (e) { throw new Error('localStorage недоступен (проверка): ' + e.message); }
    if (check !== raw) throw new Error('localStorage: операция не сохранилась (проверка не совпала)');
}

export function lsRemoveStrict(key) {
    try { localStorage.removeItem(key); }
    catch (e) { throw new Error('localStorage недоступен (удаление): ' + e.message); }
}

export function canonicalJson(obj) {
    if (obj === null || typeof obj !== 'object') return JSON.stringify(obj);
    if (Array.isArray(obj)) return '[' + obj.map(canonicalJson).join(',') + ']';
    const keys = Object.keys(obj).sort();
    return '{' + keys.map(k => JSON.stringify(k) + ':' + canonicalJson(obj[k])).join(',') + '}';
}

export function toFiniteOrNull(v) {
    if (v === '' || v === null || v === undefined) return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
}

export function normalizeText(v) {
    return String(v ?? '').trim();
}

export function normalizeWorkId(v) {
    if (v === '' || v === null || v === undefined) return null;
    const n = typeof v === 'number' ? v : parseInt(String(v), 10);
    if (!Number.isSafeInteger(n) || n <= 0) return null;
    return n;
}

// Строгое чтение op: { op, corrupted, invalid }
export function readOp(key) {
    const r = lsGetStrict(key);
    if (!r.exists) return { op: null, corrupted: false, invalid: false };
    if (r.corrupted) return { op: null, corrupted: true, invalid: false };
    const o = r.value;
    if (!o || typeof o !== 'object') return { op: null, corrupted: false, invalid: true };
    if (!isValidUuid(o.request_id) || typeof o.payload_str !== 'string' || !isValidStatus(o.status)) {
        return { op: null, corrupted: false, invalid: true };
    }
    return { op: o, corrupted: false, invalid: false };
}

export function writePending(key, requestId, payloadStr, operationPayloadStr) {
    lsSetStrict(key, {
        request_id: requestId,
        payload_str: payloadStr,
        ...(operationPayloadStr != null ? { operation_payload_str: operationPayloadStr } : {}),
        status: 'pending',
        created_at: new Date().toISOString()
    });
    const chk = lsGetStrict(key);
    if (!chk.exists || chk.corrupted || !chk.value || chk.value.request_id !== requestId) {
        throw new Error('Не удалось безопасно сохранить request_id. Отправка остановлена.');
    }
}

export function cleanupIfOwn(key, requestId) {
    try {
        const cur = lsGetStrict(key);
        if (cur.exists && cur.value && cur.value.request_id === requestId) lsRemoveStrict(key);
    } catch (e) { console.error('op cleanup failed', e); }
}

export function setStatus(key, requestId, payloadStr, operationPayloadStr, status, errorText) {
    try {
        const cur = lsGetStrict(key);
        if (cur.exists && cur.value && cur.value.request_id === requestId) {
            lsSetStrict(key, {
                request_id: requestId,
                payload_str: payloadStr,
                ...(operationPayloadStr != null ? { operation_payload_str: operationPayloadStr } : {}),
                status: status,
                ...(errorText ? { error: String(errorText) } : {}),
                created_at: cur.value.created_at || new Date().toISOString()
            });
            return true;
        }
    } catch (e) { console.error('status save failed (' + status + ')', e); }
    return false;
}
