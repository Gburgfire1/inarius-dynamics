/* ============================================================
   Inarius AI Chat Widget — include via <script src="/chat-widget.js"></script>
   ============================================================ */

(function () {
  'use strict';

  /* --- CSS (injected into document) --- */
  var css = [
    '#inarius-chat-widget {',
    '  position: fixed;',
    '  bottom: 24px;',
    '  right: 24px;',
    '  z-index: 9999;',
    '  font-family: "Inter", -apple-system, BlinkMacSystemFont, sans-serif;',
    '}',
    '#inarius-chat-bubble {',
    '  width: 60px;',
    '  height: 60px;',
    '  border-radius: 50%;',
    '  background: linear-gradient(135deg, #00d4ff, #0088cc);',
    '  border: none;',
    '  cursor: pointer;',
    '  display: flex;',
    '  align-items: center;',
    '  justify-content: center;',
    '  box-shadow: 0 4px 20px rgba(0, 212, 255, 0.4);',
    '  transition: transform 0.2s, box-shadow 0.2s;',
    '  color: #070b12;',
    '  font-size: 24px;',
    '}',
    '#inarius-chat-bubble:hover {',
    '  transform: scale(1.08);',
    '  box-shadow: 0 6px 28px rgba(0, 212, 255, 0.6);',
    '}',
    '#inarius-chat-panel {',
    '  display: none;',
    '  position: fixed;',
    '  bottom: 100px;',
    '  right: 24px;',
    '  width: 380px;',
    '  max-height: 520px;',
    '  height: 80vh;',
    '  background: #0a0f1a;',
    '  border: 1px solid rgba(0, 212, 255, 0.2);',
    '  border-radius: 16px;',
    '  box-shadow: 0 8px 40px rgba(0, 0, 0, 0.6);',
    '  flex-direction: column;',
    '  overflow: hidden;',
    '}',
    '#inarius-chat-panel.is-open {',
    '  display: flex;',
    '}',
    '#inarius-chat-header {',
    '  display: flex;',
    '  align-items: center;',
    '  justify-content: space-between;',
    '  padding: 14px 18px;',
    '  background: rgba(0, 212, 255, 0.08);',
    '  border-bottom: 1px solid rgba(0, 212, 255, 0.15);',
    '  color: #00d4ff;',
    '  font-size: 15px;',
    '  font-weight: 600;',
    '}',
    '#inarius-chat-header .close-btn {',
    '  background: none;',
    '  border: none;',
    '  color: #00d4ff;',
    '  font-size: 20px;',
    '  cursor: pointer;',
    '  padding: 0 4px;',
    '  line-height: 1;',
    '}',
    '#inarius-chat-messages {',
    '  flex: 1;',
    '  overflow-y: auto;',
    '  padding: 16px;',
    '  display: flex;',
    '  flex-direction: column;',
    '  gap: 12px;',
    '}',
    '#inarius-chat-messages::-webkit-scrollbar { width: 5px; }',
    '#inarius-chat-messages::-webkit-scrollbar-track { background: transparent; }',
    '#inarius-chat-messages::-webkit-scrollbar-thumb { background: rgba(0,212,255,0.3); border-radius: 3px; }',
    '.inarius-msg {',
    '  max-width: 85%;',
    '  padding: 10px 14px;',
    '  border-radius: 14px;',
    '  font-size: 14px;',
    '  line-height: 1.5;',
    '  word-wrap: break-word;',
    '}',
    '.inarius-msg.bot {',
    '  align-self: flex-start;',
    '  background: rgba(0, 212, 255, 0.1);',
    '  border: 1px solid rgba(0, 212, 255, 0.15);',
    '  color: #c8e6ff;',
    '  border-bottom-left-radius: 4px;',
    '}',
    '.inarius-msg.user {',
    '  align-self: flex-end;',
    '  background: linear-gradient(135deg, #00d4ff, #0088cc);',
    '  color: #070b12;',
    '  border-bottom-right-radius: 4px;',
    '}',
    '.inarius-msg.typing {',
    '  color: #667788;',
    '  font-style: italic;',
    '}',
    '#inarius-chat-input-row {',
    '  display: flex;',
    '  padding: 12px;',
    '  border-top: 1px solid rgba(0, 212, 255, 0.15);',
    '  gap: 8px;',
    '}',
    '#inarius-chat-input {',
    '  flex: 1;',
    '  padding: 10px 14px;',
    '  background: rgba(255, 255, 255, 0.06);',
    '  border: 1px solid rgba(0, 212, 255, 0.2);',
    '  border-radius: 24px;',
    '  color: #c8e6ff;',
    '  font-size: 14px;',
    '  font-family: inherit;',
    '  outline: none;',
    '}',
    '#inarius-chat-input::placeholder { color: #556677; }',
    '#inarius-chat-input:focus { border-color: #00d4ff; }',
    '#inarius-chat-send {',
    '  width: 40px;',
    '  height: 40px;',
    '  border-radius: 50%;',
    '  background: linear-gradient(135deg, #00d4ff, #0088cc);',
    '  border: none;',
    '  cursor: pointer;',
    '  display: flex;',
    '  align-items: center;',
    '  justify-content: center;',
    '  color: #070b12;',
    '  font-size: 18px;',
    '  transition: opacity 0.2s;',
    '}',
    '#inarius-chat-send:hover { opacity: 0.85; }',
    '#inarius-chat-send:disabled { opacity: 0.4; cursor: default; }',
    '@media (max-width: 480px) {',
    '  #inarius-chat-panel {',
    '    right: 8px;',
    '    bottom: 90px;',
    '    width: calc(100vw - 16px);',
    '    max-height: 70vh;',
    '    border-radius: 12px;',
    '  }',
    '  #inarius-chat-widget { bottom: 16px; right: 16px; }',
    '}'
  ].join('\n');

  /* Inject styles */
  var styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  /* --- Build DOM --- */
  var widget = document.createElement('div');
  widget.id = 'inarius-chat-widget';
  widget.innerHTML =
    '<button id="inarius-chat-bubble" aria-label="Open AI chat">' +
      '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>' +
      '</svg>' +
    '</button>' +
    '<div id="inarius-chat-panel">' +
      '<div id="inarius-chat-header">' +
        '<span>🤖 Inarius AI Assistant</span>' +
        '<button class="close-btn" aria-label="Close chat">&times;</button>' +
      '</div>' +
      '<div id="inarius-chat-messages"></div>' +
      '<div id="inarius-chat-input-row">' +
        '<input id="inarius-chat-input" type="text" placeholder="Ask about Inarius Dynamics..." autocomplete="off" />' +
        '<button id="inarius-chat-send" aria-label="Send">➤</button>' +
      '</div>' +
    '</div>';

  document.body.appendChild(widget);

  /* --- Elements --- */
  var bubble = document.getElementById('inarius-chat-bubble');
  var panel = document.getElementById('inarius-chat-panel');
  var closeBtn = panel.querySelector('.close-btn');
  var messages = document.getElementById('inarius-chat-messages');
  var input = document.getElementById('inarius-chat-input');
  var sendBtn = document.getElementById('inarius-chat-send');

  var isOpen = false;
  var history = [];
  var isLoading = false;

  /* --- Toggle panel --- */
  function openPanel() {
    isOpen = true;
    panel.classList.add('is-open');
    bubble.style.display = 'none';
    input.focus();
  }

  function closePanel() {
    isOpen = false;
    panel.classList.remove('is-open');
    bubble.style.display = 'flex';
  }

  bubble.addEventListener('click', openPanel);
  closeBtn.addEventListener('click', closePanel);

  /* --- Add message to UI --- */
  function addMessage(text, role) {
    var div = document.createElement('div');
    div.className = 'inarius-msg ' + role;
    div.textContent = text;
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
    return div;
  }

  /* --- Send message --- */
  function sendMessage() {
    var text = input.value.trim();
    if (!text || isLoading) return;

    addMessage(text, 'user');
    history.push({ role: 'user', content: text });
    input.value = '';
    isLoading = true;
    sendBtn.disabled = true;

    // Show typing indicator
    var typing = addMessage('Thinking...', 'typing');

    fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: text,
        history: history
      })
    })
    .then(function(r) { return r.json(); })
    .then(function(data) {
      typing.remove();
      if (data.ok && data.reply) {
        addMessage(data.reply, 'bot');
        history.push({ role: 'assistant', content: data.reply });
      } else {
        addMessage(data.error || "I'm having trouble connecting. Please email hello@inariusdynamics.com", 'bot');
      }
    })
    .catch(function() {
      typing.remove();
      addMessage("Connection error. Please email hello@inariusdynamics.com", 'bot');
    })
    .finally(function() {
      isLoading = false;
      sendBtn.disabled = false;
      input.focus();
    });
  }

  sendBtn.addEventListener('click', sendMessage);
  input.addEventListener('keydown', function(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  /* --- Persist open state across page loads (session) --- */
  if (sessionStorage.getItem('inarius-chat-open') === '1') {
    openPanel();
  }

  var origOpen = openPanel;
  openPanel = function() {
    origOpen();
    sessionStorage.setItem('inarius-chat-open', '1');
  };
  var origClose = closePanel;
  closePanel = function() {
    origClose();
    sessionStorage.removeItem('inarius-chat-open');
  };

})();
