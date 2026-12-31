// js/api/idempotency_journal.js
// C1: проверка полноты операции (isOperationComplete) — для reuse/восстановления (C5).
import { isValidUuid, recalcAggregate, ELEMENT_STATUSES } from './idempotency.js';

function _isPlainObj(x) { return x !== null && typeof x === 'object' && !Array.isArray(x); }

export function isOperationComplete(op) {
    try {
        if (!op || typeof op !== 'object') return false;
        if (!op.steps || typeof op.steps !== 'object' || !op.steps_meta || typeof op.steps_meta !== 'object') return false;
        if (op.steps.parent !== 'done') return false;
        if (!isValidUuid(op.entry_id)) return false;
        const sm = op.steps_meta;
        const snap = op.normalized_snapshot;
        if (!snap || typeof snap !== 'object') return false;
        if (!Array.isArray(snap.works) || !Array.isArray(snap.photos) || !Array.isArray(snap.workers) ||
            !Array.isArray(snap.incidents) || !Array.isArray(snap.needs) || !Array.isArray(snap.blocks)) return false;
        if (!Array.isArray(sm.tasks) || !Array.isArray(sm.diary_tasks) || !Array.isArray(sm.task_progress) ||
            !Array.isArray(sm.workers) || !Array.isArray(sm.events) || !Array.isArray(sm.photos)) return false;
        if (!sm.tasks.every(_isPlainObj) || !sm.diary_tasks.every(_isPlainObj) || !sm.task_progress.every(_isPlainObj) ||
            !sm.workers.every(_isPlainObj) || !sm.events.every(_isPlainObj) || !sm.photos.every(_isPlainObj)) return false;
        if (sm.tasks.length !== snap.works.length) return false;
        if (sm.task_progress.length !== snap.works.length) return false;
        if (sm.workers.length !== snap.workers.length) return false;
        if (sm.events.length !== (snap.incidents.length + snap.needs.length + snap.blocks.length)) return false;
        if (sm.photos.length !== snap.photos.length) return false;
        if (!op.stable_ids || typeof op.stable_ids !== 'object') return false;
        if (!Array.isArray(op.stable_ids.events) || op.stable_ids.events.length !== sm.events.length) return false;
        if (!Array.isArray(op.stable_ids.photos) || op.stable_ids.photos.length !== sm.photos.length) return false;
        if (!Array.isArray(op.stable_ids.progress) || op.stable_ids.progress.length !== sm.task_progress.length) return false;
        for (const t of sm.tasks) {
            if (t.status !== 'done' || t.phase !== 'done') return false;
            if (t.task_id === null || t.task_id === undefined) return false;
        }
        for (const d of sm.diary_tasks) { if (d.status !== 'done') return false; }
        for (const p of sm.task_progress) { if (p.status !== 'done' || !ELEMENT_STATUSES.includes(p.status)) return false; }
        for (const w of sm.workers) { if (w.status !== 'done') return false; }
        for (const e of sm.events) { if (e.status !== 'done') return false; }
        for (const p of sm.photos) { if (p.upload_status !== 'done' || p.row_status !== 'done') return false; }
        const groups = [sm.tasks, sm.diary_tasks, sm.task_progress, sm.workers, sm.events];
        for (const g of groups) { if (g.some(x => x.status === 'unknown' || x.status === 'error')) return false; }
        if (sm.photos.some(p => p.upload_status === 'unknown' || p.row_status === 'unknown' ||
            p.upload_status === 'error' || p.row_status === 'error')) return false;
        const agg = recalcAggregate(sm);
        for (const k of ['tasks','diary_tasks','task_progress','workers','events','photos_upload','photos_rows']) {
            if (op.steps[k] !== agg[k]) return false;
        }
        return true;
    } catch (e) {
        return false;
    }
}
