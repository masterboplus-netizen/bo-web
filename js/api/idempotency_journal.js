// js/api/idempotency_journal.js
// C1: проверка полноты операции (isOperationComplete) — для reuse/восстановления (C5).
import { isValidUuid, recalcAggregate, ELEMENT_STATUSES } from './idempotency.js';

function _isPlainObj(x) { return x !== null && typeof x === 'object' && !Array.isArray(x); }
function _isUuid(s) { return typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s); }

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

        // diary_tasks: ровно 1:1 с tasks; diary_task_key === index; позиционное соответствие task_id
        if (sm.diary_tasks.length !== sm.tasks.length) return false;
        const _dtTaskSeen = new Set();
        for (let i = 0; i < sm.diary_tasks.length; i++) {
            const d = sm.diary_tasks[i];
            if (d.diary_task_key !== i) return false;
            if (d.task_id === null || d.task_id === undefined) return false;
            if (!Number.isSafeInteger(d.task_id) || d.task_id <= 0) return false;
            if (_dtTaskSeen.has(d.task_id)) return false;
            _dtTaskSeen.add(d.task_id);
            const t = sm.tasks[i];
            if (!t || t.task_id === null || t.task_id === undefined) return false;
            if (d.task_id !== t.task_id) return false;
        }
        for (const t of sm.tasks) {
            if (t.task_id === null || t.task_id === undefined) return false;
            if (!Number.isSafeInteger(t.task_id) || t.task_id <= 0) return false;
            if (!_dtTaskSeen.has(t.task_id)) return false;
        }

        if (!op.stable_ids || typeof op.stable_ids !== 'object') return false;
        if (!Array.isArray(op.stable_ids.events) || op.stable_ids.events.length !== sm.events.length) return false;
        if (!Array.isArray(op.stable_ids.photos) || op.stable_ids.photos.length !== sm.photos.length) return false;
        if (!Array.isArray(op.stable_ids.progress) || op.stable_ids.progress.length !== sm.task_progress.length) return false;
        for (const arr of [op.stable_ids.events, op.stable_ids.photos, op.stable_ids.progress]) {
            if (!arr.every(_isUuid)) return false;
            if (new Set(arr).size !== arr.length) return false;
        }
        for (let i = 0; i < sm.events.length; i++) {
            if (sm.events[i].event_id !== op.stable_ids.events[i]) return false;
            if (!_isUuid(sm.events[i].event_id)) return false;
        }
        for (let i = 0; i < sm.photos.length; i++) {
            if (sm.photos[i].photo_id !== op.stable_ids.photos[i]) return false;
            if (!_isUuid(sm.photos[i].photo_id)) return false;
            if (sm.photos[i].file_idx !== i) return false;
        }
        for (let i = 0; i < sm.task_progress.length; i++) {
            if (sm.task_progress[i].progress_id !== op.stable_ids.progress[i]) return false;
            if (!_isUuid(sm.task_progress[i].progress_id)) return false;
            if (sm.task_progress[i].task_id === null || sm.task_progress[i].task_id === undefined) return false;
            if (!Number.isSafeInteger(sm.task_progress[i].task_id) || sm.task_progress[i].task_id <= 0) return false;
        }

        // согласованность метаданных со snapshot
        const _wIdx = new Set();
        for (const t of sm.tasks) {
            if (!Number.isInteger(t.work_idx) || t.work_idx < 0 || t.work_idx >= snap.works.length) return false;
            if (_wIdx.has(t.work_idx)) return false;
            _wIdx.add(t.work_idx);
            if (String(t.work_id) !== String(snap.works[t.work_idx].work_id)) return false;
        }
        const _tpIdx = new Set();
        for (const p of sm.task_progress) {
            if (!Number.isInteger(p.work_idx) || p.work_idx < 0 || p.work_idx >= snap.works.length) return false;
            if (_tpIdx.has(p.work_idx)) return false;
            _tpIdx.add(p.work_idx);
            const t = sm.tasks.find(x => x.work_idx === p.work_idx);
            if (!t || t.task_id === null || t.task_id === undefined) return false;
            if (t.task_id !== p.task_id) return false;
        }
        const _wkIdx = new Set();
        for (const w of sm.workers) {
            if (!Number.isInteger(w.idx) || w.idx < 0 || w.idx >= snap.workers.length) return false;
            if (_wkIdx.has(w.idx)) return false;
            _wkIdx.add(w.idx);
            if (String(w.worker_id) !== String(snap.workers[w.idx])) return false;
        }
        const _kindCounts = { incident: snap.incidents.length, need: snap.needs.length, block: snap.blocks.length };
        const _kindSeen = { incident: new Set(), need: new Set(), block: new Set() };
        for (const e of sm.events) {
            if (!['incident','need','block'].includes(e.kind)) return false;
            if (!Number.isInteger(e.idx) || e.idx < 0 || e.idx >= _kindCounts[e.kind]) return false;
            if (_kindSeen[e.kind].has(e.idx)) return false;
            _kindSeen[e.kind].add(e.idx);
        }
        for (const k of ['incident','need','block']) { if (_kindSeen[k].size !== _kindCounts[k]) return false; }
        for (let i = 0; i < sm.photos.length; i++) {
            const snapPh = snap.photos[i];
            if (!snapPh || sm.photos[i].name !== snapPh.name) return false;
            if (sm.photos[i].storage_path === null || sm.photos[i].storage_path === undefined) return false;
            if (typeof sm.photos[i].storage_path !== 'string' || sm.photos[i].storage_path.length === 0) return false;
        }

        for (const t of sm.tasks) {
            if (t.status !== 'done' || t.phase !== 'done') return false;
            if (t.task_id === null || t.task_id === undefined) return false;
            if (!Number.isSafeInteger(t.task_id) || t.task_id <= 0) return false;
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
