let familyMessageHistory = null;
let messageIsRecording = false;

function handleMessageInputKeydown(event) {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
}

async function sendMessage() {
  const input = document.getElementById('messageInput');
  const sendBtn = document.getElementById('messageSendBtn');
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;

  ensureFamilyMessageHistory();
  addMessageBubble('family', text);
  input.value = '';
  setMessageInputLoading(true);
  const pendingBubble = addMessageBubble('dh', '正在整理留言并生成回复...', { pending: true });

  try {
    const reply = await requestFamilyMessageReply(text);
    if (pendingBubble) pendingBubble.remove();
    addMessageBubble('dh', reply);
  } catch (error) {
    console.warn('留言回复失败');
    if (pendingBubble) pendingBubble.remove();
    addMessageBubble('dh', `暂时无法连接大模型：${error.message || '请稍后再试。'}`, { error: true });
  } finally {
    setMessageInputLoading(false);
    if (sendBtn) sendBtn.blur();
    input.focus();
  }
}

function ensureFamilyMessageHistory() {
  if (familyMessageHistory) return;
  familyMessageHistory = [];
  document.querySelectorAll('#page-message .message-bubble').forEach(bubble => {
    const content = bubble.children[1]?.textContent?.trim();
    if (!content) return;
    familyMessageHistory.push({
      role: bubble.classList.contains('family') ? 'user' : 'assistant',
      content
    });
  });
}

let familySessionToken = '';

async function requestFamilyMessageReply(text) {
  const getToken = window.YINLINGTONG_FAMILY_CHAT?.getSessionToken;
  const token = typeof getToken === 'function' ? await getToken() : '';
  if (familySessionToken !== token || !Array.isArray(familyMessageHistory)) {
    familyMessageHistory = [];
    familySessionToken = token;
  }
  if (!token) throw new Error('请先登录。');
  if (text.length > 2000) throw new Error('请将单条留言缩短至 2000 字以内。');
  const messages = [...familyMessageHistory, { role: 'user', content: text }].slice(-12);
  let total = messages.reduce((size, item) => size + item.content.length, 0);
  while (messages.length > 1 && total > 6000) {
    total -= messages.shift().content.length;
  }
  const response = await fetch('/api/v1/family/reply', {
    method: 'POST',
    mode: 'same-origin',
    credentials: 'omit',
    redirect: 'error',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + token
    },
    body: JSON.stringify({ messages })
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(payload?.error || '留言服务暂时不可用。');
  }
  const reply = payload?.reply?.trim();
  if (familySessionToken !== token || (await getToken()) !== token) {
    throw new Error('登录状态已变更，请重试。');
  }
  if (!reply) throw new Error('未收到有效回复。');
  familyMessageHistory = [...messages, { role: 'assistant', content: reply }];
  return reply;
}

function setMessageInputLoading(isLoading) {
  const input = document.getElementById('messageInput');
  const sendBtn = document.getElementById('messageSendBtn');
  const micBtn = document.getElementById('messageMicBtn');
  const stopBtn = document.getElementById('voiceStopBtn');
  if (input) input.disabled = isLoading;
  if (sendBtn) {
    sendBtn.disabled = isLoading;
    sendBtn.textContent = isLoading ? '发送中' : '发送';
  }
  if (micBtn) micBtn.disabled = isLoading;
  if (stopBtn) stopBtn.disabled = isLoading;
  if (isLoading) exitMessageVoiceMode();
}

function setMessageTemplate(template) {
  const input = document.getElementById('messageInput');
  if (!input || input.disabled) return;
  input.value = template;
  input.focus();
}

function toggleMessageVoiceMode() {
  const inputRow = document.getElementById('messageInputRow');
  if (!inputRow) return;

  if (inputRow.classList.contains('voice-mode')) {
    stopMessageRecording();
    return;
  }

  startMessageRecording();
}

function startMessageRecording() {
  const inputRow = document.getElementById('messageInputRow');
  const waveContainer = document.getElementById('waveContainer');
  const stopBtn = document.getElementById('voiceStopBtn');
  const micBtn = document.getElementById('messageMicBtn');
  if (!inputRow || !waveContainer || !stopBtn) return;

  inputRow.classList.add('voice-mode');
  waveContainer.style.display = 'flex';
  stopBtn.style.display = 'inline-flex';
  if (micBtn) micBtn.classList.add('recording');
  createMessageWaveBars();
  messageIsRecording = true;
}

function stopMessageRecording() {
  if (!messageIsRecording) {
    exitMessageVoiceMode();
    return;
  }

  messageIsRecording = false;
  simulateMessageVoiceToText();
  exitMessageVoiceMode();
}

function exitMessageVoiceMode() {
  const inputRow = document.getElementById('messageInputRow');
  const waveContainer = document.getElementById('waveContainer');
  const stopBtn = document.getElementById('voiceStopBtn');
  const micBtn = document.getElementById('messageMicBtn');

  messageIsRecording = false;
  if (inputRow) inputRow.classList.remove('voice-mode');
  if (waveContainer) {
    waveContainer.style.display = 'none';
    waveContainer.innerHTML = '';
  }
  if (stopBtn) stopBtn.style.display = 'none';
  if (micBtn) micBtn.classList.remove('recording');
}

function createMessageWaveBars() {
  const waveContainer = document.getElementById('waveContainer');
  if (!waveContainer) return;
  waveContainer.innerHTML = '';
  for (let i = 0; i < 10; i += 1) {
    const bar = document.createElement('div');
    bar.className = 'wave-bar';
    waveContainer.appendChild(bar);
  }
}

function simulateMessageVoiceToText() {
  const input = document.getElementById('messageInput');
  if (!input || input.disabled) return;

  const voiceTexts = [
    '今天天气很好，记得多出去走走',
    '注意身体，按时吃药',
    '晚上早点休息，不要熬夜',
    '明天会来看你，准备了你爱吃的',
    '有什么需要帮忙的随时告诉我'
  ];
  const randomText = voiceTexts[Math.floor(Math.random() * voiceTexts.length)];
  input.value = input.value.trim() ? `${input.value.trim()} ${randomText}` : randomText;
  input.focus();
}

function addMessageBubble(role, text, options = {}) {
  const chat = document.querySelector('#page-message .message-chat');
  if (!chat) return;
  const bubble = document.createElement('div');
  bubble.className = 'message-bubble ' + role;
  if (options.pending) bubble.classList.add('pending');
  if (options.error) bubble.classList.add('message-error');

  const sender = role === 'family' ? '家属' : '数字人';
  const time = new Date().toLocaleString('zh-CN', { hour12: false, month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  const from = document.createElement('div');
  from.className = 'message-from';
  from.textContent = sender;
  const content = document.createElement('div');
  content.textContent = text;
  const meta = document.createElement('div');
  meta.className = 'message-meta';
  meta.textContent = time;

  bubble.appendChild(from);
  bubble.appendChild(content);
  bubble.appendChild(meta);
  chat.appendChild(bubble);
  chat.scrollTop = chat.scrollHeight;
  return bubble;
}
