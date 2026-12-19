// ===== РЕНДЕР СООБЩЕНИЙ (вынесено из chat_screen.js) =====

export function renderMessageHtml(msg) {
    const isUser = msg.sender_id === window.__chatCurrentUserId;
    const style = isUser
        ? 'align-self: flex-end; background: var(--accent); color: white; padding: 10px 14px; border-radius: 16px 16px 0 16px; max-width: 80%; word-wrap: break-word;'
        : 'align-self: flex-start; background: var(--bg3); color: var(--fg); padding: 10px 14px; border-radius: 16px 16px 16px 0; max-width: 80%; word-wrap: break-word;';

    if (msg.attachment_type === 'sticker' && msg.attachment_url) {
        const align = isUser ? 'flex-end' : 'flex-start';
        return `<div style="padding:4px; align-self:${align};"><img src="${msg.attachment_url}" style="width:120px; max-width:40vw; display:block;"></div>`;
    }
    if (msg.attachment_type === 'image' && msg.attachment_url) {
        return `<div style="${style}; padding: 6px;"><img src="${msg.attachment_url}" style="max-width: 220px; border-radius: 10px; display:block; cursor:pointer;" onclick="window.open('${msg.attachment_url}','_blank')"></div>`;
    }
    if (msg.attachment_type === 'video' && msg.attachment_url) {
        return `<div style="${style}; padding: 6px;"><video src="${msg.attachment_url}" controls style="max-width: 220px; border-radius: 10px; display:block;"></video></div>`;
    }
    if (msg.attachment_type === 'file' && msg.attachment_url) {
        const meta = typeof msg.attachment_meta === 'string' ? JSON.parse(msg.attachment_meta) : (msg.attachment_meta || {});
        const size = meta.size ? (meta.size > 1048576 ? (meta.size/1048576).toFixed(1)+' МБ' : Math.round(meta.size/1024)+' КБ') : '';
        return `<div style="${style}; cursor:pointer;" onclick="window.open('${msg.attachment_url}','_blank')"><div style="font-size:12px; opacity:.75; margin-bottom:2px;">📄 Файл</div><div style="font-weight:600;">${meta.name || 'файл'}${size ? ' · ' + size : ''}</div></div>`;
    }
    if (msg.attachment_type === 'object' || msg.attachment_type === 'task') {
        const meta = typeof msg.attachment_meta === 'string' ? JSON.parse(msg.attachment_meta) : (msg.attachment_meta || {});
        const title = msg.attachment_type === 'object' ? (meta.name || 'Объект') : (meta.title || 'Задача');
        const icon = msg.attachment_type === 'object' ? '🏠' : '📋';
        const metaJson = JSON.stringify(meta).replace(/"/g, '&quot;');
        return `<div style="${style}; cursor:pointer;" onclick="window.openAttachment('${msg.attachment_type}', '${metaJson}')"><div style="font-size:12px; opacity:.75; margin-bottom:2px;">${icon} ${msg.attachment_type === 'object' ? 'Объект' : 'Задача'}</div><div style="font-weight:600;">${title}</div></div>`;
    }
    return `<div style="${style}">${msg.text || ''}</div>`;
}

export function formatLastSeen(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    const diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return 'был(а) только что';
    if (diff < 3600) return `был(а) ${Math.floor(diff/60)} мин назад`;
    if (diff < 86400) return `был(а) ${Math.floor(diff/3600)} ч назад`;
    return `был(а) ${d.toLocaleDateString('ru-RU')}`;
}


// ===== ПАНЕЛЬ ЭМОДЗИ / СТИКЕРОВ (как в ТГ) =====
