// js/brain/object_context.js
// Единый слой контекста объектов для мозга и ассистента

const STORAGE_KEY = 'bo_object_context_v1';

window.ObjectContext = {
  state: {
    currentObjectId: null,
    currentObjectName: null,
    recentObjects: [] // [{id, name, lastUsed}]
  },

  init() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          this.state = { ...this.state, ...parsed };
        }
      }
    } catch (e) {
      console.warn('[ObjectContext] init error', e);
    }
  },

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (e) {}
  },

  setCurrent(objectId, objectName) {
    if (!objectId) return;
    this.state.currentObjectId = objectId;
    this.state.currentObjectName = objectName || null;

    // Обновляем recentObjects
    const existing = this.state.recentObjects.filter(o => o.id !== objectId);
    existing.unshift({ id: objectId, name: objectName || objectId, lastUsed: Date.now() });
    this.state.recentObjects = existing.slice(0, 5);
    this.save();
  },

  clear() {
    this.state.currentObjectId = null;
    this.state.currentObjectName = null;
    this.save();
  },

  getCurrent() {
    if (!this.state.currentObjectId) return null;
    return { id: this.state.currentObjectId, name: this.state.currentObjectName };
  },

  getRecent() {
    return this.state.recentObjects || [];
  },

  async getAvailable() {
    try {
      const sb = window.supabaseClient || window.sb;
      if (!sb) return [];
      const { data, error } = await sb.from('objects').select('id, name').order('created_at', { ascending: false }).limit(20);
      if (error) throw error;
      return data || [];
    } catch (e) {
      console.warn('[ObjectContext] getAvailable error', e);
      return [];
    }
  },

  // Нечёткий поиск объекта по тексту
  async resolveFromText(text) {
    if (!text) return { match: null, confidence: 0, source: 'empty' };
    const lower = text.toLowerCase();

    // 1. Поиск среди recentObjects по подстроке
    for (const obj of this.getRecent()) {
      if (obj.name && lower.includes(obj.name.toLowerCase())) {
        return { match: obj, confidence: 1.0, source: 'recent_exact' };
      }
    }

    // 2. Поиск по доступным объектам из БД
    const available = await this.getAvailable();
    for (const obj of available) {
      if (obj.name && lower.includes(obj.name.toLowerCase())) {
        return { match: obj, confidence: 1.0, source: 'db_exact' };
      }
    }

    // 3. Если есть текущий объект в контексте
    if (this.state.currentObjectId) {
      return {
        match: { id: this.state.currentObjectId, name: this.state.currentObjectName },
        confidence: 0.6,
        source: 'current_context'
      };
    }

    return { match: null, confidence: 0, source: 'none' };
  }
};

// Автоинициализация
window.ObjectContext.init();
