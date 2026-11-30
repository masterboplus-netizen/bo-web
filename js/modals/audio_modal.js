let mediaRecorder;
let audioChunks = [];
let isRecording = false;
let timerInterval = null;
let recordingTime = 0;
let drawer = null;

export function initAudioButton() {
    const micBtn = document.getElementById('main-mic-btn');
    if (!micBtn) return;

    const startHandler = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!isRecording) startRecording();
    };

    const stopHandler = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (isRecording) stopRecording();
    };

    micBtn.addEventListener('mousedown', startHandler);
    micBtn.addEventListener('touchstart', startHandler, { passive: false });
    micBtn.addEventListener('mouseup', stopHandler);
    micBtn.addEventListener('mouseleave', stopHandler);
    micBtn.addEventListener('touchend', stopHandler);
    micBtn.addEventListener('touchcancel', stopHandler);
}

async function startRecording() {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
    }
    if (isRecording) return;
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorder = new MediaRecorder(stream);
        audioChunks = [];
        recordingTime = 0;
        if (timerInterval) clearInterval(timerInterval);
        
        showDrawer();

        mediaRecorder.ondataavailable = event => {
            audioChunks.push(event.data);
        };

        mediaRecorder.onstop = async () => {
            const currentChunks = [...audioChunks];
            audioChunks = [];
            mediaRecorder = null; // <-- УНИЧТОЖАЕМ РЕКОРДЕР
            const audioBlob = new Blob(currentChunks, { type: 'audio/webm' });
            stream.getTracks().forEach(track => track.stop());
            hideDrawer();
            clearInterval(timerInterval);
            await processAudio(audioBlob);
        };

        mediaRecorder.start();
        isRecording = true;
        
        timerInterval = setInterval(() => {
            recordingTime++;
            const timeEl = document.getElementById('recording-time');
            if (timeEl) {
                const mins = Math.floor(recordingTime / 60).toString().padStart(2, '0');
                const secs = (recordingTime % 60).toString().padStart(2, '0');
                timeEl.textContent = `${mins}:${secs}`;
            }
        }, 1000);

    } catch (err) {
        console.error('Ошибка доступа к микрофону:', err);
        alert('Нет доступа к микрофону');
    }
}

function stopRecording() {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
        isRecording = false;
        clearInterval(timerInterval);
    }
}

function showDrawer() {
    if (drawer) return;
    drawer = document.createElement('div');
    drawer.id = 'audio-drawer';
    drawer.style.cssText = 'position: fixed; bottom: 0; left: 0; right: 0; height: 70px; background: var(--bg2); border-top: 1px solid var(--bg3); padding: 10px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px; z-index: 100000; transform: translateY(100%); transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1); box-shadow: 0 -4px 20px rgba(0,0,0,0.6); pointer-events: none;';
    
    drawer.innerHTML = `
        <div style="font-size: 18px; font-weight: bold; color: var(--fg); font-family: monospace; letter-spacing: 2px;" id="recording-time">00:00</div>
        <div id="eq-bars" style="display: flex; gap: 3px; align-items: flex-end; height: 20px;">
            ${Array(9).fill(0).map((_, i) => `<div class="eq-bar" style="width: 4px; background: var(--accent); border-radius: 2px; height: 5px; animation: eqAnim 0.4s infinite ease-in-out alternate; animation-delay: ${i * 0.1}s;"></div>`).join('')}
        </div>
    `;

    if (!document.getElementById('eq-style')) {
        const style = document.createElement('style');
        style.id = 'eq-style';
        style.textContent = `
            @keyframes eqAnim {
                0% { height: 5px; }
                100% { height: 18px; }
            }
        `;
        document.head.appendChild(style);
    }

    document.body.appendChild(drawer);
    
    setTimeout(() => drawer.style.transform = 'translateY(0)', 10);
}

function hideDrawer() {
    if (drawer) {
        drawer.style.transform = 'translateY(100%)';
        setTimeout(() => { if (drawer) { drawer.remove(); drawer = null; } }, 300);
    }
}

async function processAudio(audioBlob) {
    try {
        console.log('🎤 [DEBUG] Оригинальный размер:', (audioBlob.size / 1024).toFixed(2), 'КБ');
        
        // Конвертация в WAV для обхода бага Groq с секундами
        const arrayBuffer = await audioBlob.arrayBuffer();
        const audioContext = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
        const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
        
        const wavBlob = new Blob([audioBufferToWav(audioBuffer)], { type: 'audio/wav' });
        console.log('🎤 [DEBUG] Размер после конвертации в WAV:', (wavBlob.size / 1024).toFixed(2), 'КБ');

        const formData = new FormData();
        formData.append('file', wavBlob, 'audio.wav');

        const SUPABASE_URL = "https://ruomhtlvyqmaqhqqsfqn.supabase.co";
        const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ1b21odGx2eXFtYXFocXFzZnFuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMzOTQwMjUsImV4cCI6MjEwODk3MDAyNX0.7FWm5KVmMqyVxNjXMhcGhgzb6nD8aLfie7cxBlohIO4";

        const response = await fetch(`${SUPABASE_URL}/functions/v1/voice-task`, {
            method: 'POST',
            headers: { 
                'Authorization': `Bearer ${SUPABASE_KEY}`
            },
            body: formData
        });

        if (!response.ok) {
            const errText = await response.text();
            throw new Error('Voice Task error: ' + errText);
        }

        const data = await response.json();
        const text = data.text;

        if (!text || text.trim() === '') {
            alert('Не удалось распознать речь.');
            return;
        }

        if (window.openAssistantWithText) {
            window.openAssistantWithText(text);
        } else if (window.MasterBossBrain && window.MasterBossBrain.handle) {
            const result = await window.MasterBossBrain.handle(text, { tenant_id: 1 });
            if (result.results && result.results.length > 0) {
                alert(result.results.map(r => r.message).join('\n'));
            }
        } else {
            console.error('Ошибка: ни openAssistantWithText, ни MasterBossBrain не найдены');
        }
    } catch (e) {
        console.error('Ошибка обработки аудио:', e);
        alert('Ошибка: ' + e.message);
    }
}

function audioBufferToWav(buffer) {
    const numOfChan = buffer.numberOfChannels;
    const length = buffer.length * numOfChan * 2 + 44;
    const bufferArr = new ArrayBuffer(length);
    const view = new DataView(bufferArr);
    const channels = [];
    let i, sample, offset = 0, pos = 0;

    function setUint16(data) { view.setUint16(pos, data, true); pos += 2; }
    function setUint32(data) { view.setUint32(pos, data, true); pos += 4; }

    setUint32(0x46464952); setUint32(length - 8); setUint32(0x45564157);
    setUint32(0x20746d66); setUint32(16); setUint16(1); setUint16(numOfChan);
    setUint32(buffer.sampleRate); setUint32(buffer.sampleRate * 2 * numOfChan);
    setUint16(numOfChan * 2); setUint16(16); setUint32(0x61746164);
    setUint32(length - pos - 4);

    for (i = 0; i < buffer.numberOfChannels; i++) channels.push(buffer.getChannelData(i));
    while (pos < length) {
        for (i = 0; i < numOfChan; i++) {
            sample = Math.max(-1, Math.min(1, channels[i][offset]));
            sample = (0.5 + sample < 0 ? sample * 32768 : sample * 32767) | 0;
            view.setInt16(pos, sample, true); pos += 2;
        }
        offset++;
    }
    return bufferArr;
}

