// ===== ВЛОЖЕНИЯ ЧАТА (вынесено из chat_screen.js) =====
import { sendMessageToDB } from '../api.js';
import { renderMessageHtml } from './render_message.js';
import { uploadChatImage, uploadChatVideo, uploadChatFile } from '../../api/chat_attachments.js';

export function openAttachSheet(chatId, currentUserId, history) {
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed; inset:0; z-index:99999; background:rgba(0,0,0,0.7); display:flex; align-items:flex-end; justify-content:center;';
    overlay.innerHTML = `
      <div style="width:100%; max-width:560px; background:var(--bg2); color:var(--fg); border-radius:20px 20px 0 0; border:1px solid var(--bg3); border-bottom:none; padding:16px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
          <div style="font-size:17px; font-weight:700;">Отправить</div>
          <button id="attach-close" style="background:none; border:none; color:var(--fg-dim); font-size:22px; cursor:pointer;">×</button>
        </div>
        <div style="display:flex; gap:10px;">
          <button data-attach="image" style="flex:1; padding:14px; background:var(--bg3); color:var(--fg); border:none; border-radius:12px; font-size:14px; cursor:pointer;">📷 Фото</button>
          <button data-attach="video" style="flex:1; padding:14px; background:var(--bg3); color:var(--fg); border:none; border-radius:12px; font-size:14px; cursor:pointer;">🎥 Видео</button>
          <button data-attach="file" style="flex:1; padding:14px; background:var(--bg3); color:var(--fg); border:none; border-radius:12px; font-size:14px; cursor:pointer;">📄 Документ</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.querySelector('#attach-close').onclick = () => overlay.remove();
    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });

    overlay.querySelectorAll('[data-attach]').forEach(b => {
        b.onclick = () => {
            const type = b.getAttribute('data-attach');
            overlay.remove();
            const fileInput = document.createElement('input');
            fileInput.type = 'file';
            fileInput.accept = type === 'image' ? 'image/*' : type === 'video' ? 'video/*' : '.pdf,.doc,.docx,.xls,.xlsx,.txt,.zip,.rar';
            fileInput.onchange = async () => {
                const file = fileInput.files?.[0];
                if (!file) return;
                try {
                    let attachment;
                    if (type === 'image') {
                        const url = await uploadChatImage(file, chatId);
                        attachment = { type: 'image', url, meta: { name: file.name, size: file.size } };
                    } else if (type === 'video') {
                        const url = await uploadChatVideo(file, chatId);
                        attachment = { type: 'video', url, meta: { name: file.name, size: file.size } };
                    } else {
                        const url = await uploadChatFile(file, chatId);
                        attachment = { type: 'file', url, meta: { name: file.name, size: file.size, mime: file.type } };
                    }
                    await sendMessageToDB(chatId, currentUserId, '', attachment);
                    const wrap = document.createElement('div');
                    wrap.innerHTML = renderMessageHtml({ sender_id: currentUserId, attachment_type: attachment.type, attachment_url: attachment.url, attachment_meta: JSON.stringify(attachment.meta) });
                    if (wrap.firstElementChild) history.appendChild(wrap.firstElementChild);
                    history.scrollTop = history.scrollHeight;
                } catch (e) {
                    alert('Ошибка загрузки: ' + e.message);
                }
            };
            fileInput.click();
        };
    });
}

