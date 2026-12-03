/* ============================================================
   Inarius AI Chat Widget — CSP-safe (CSS in site.css, class toggles)
   Include via: <script src="/chat-widget.js"></script>
   ============================================================ */

(function () {
  'use strict';

  /* --- Safe storage helper (works in Private Browsing) --- */
  var _store = {};
  var _safeStorage = {
    getItem: function (key) { return _store[key] || null; },
    setItem: function (key, val) { _store[key] = val; },
    removeItem: function (key) { delete _store[key]; }
  };
  try {
    typeof sessionStorage !== 'undefined' && sessionStorage.getItem('test');
    _safeStorage = sessionStorage;
  } catch (e) { /* use in-memory fallback */ }

  /* --- Build DOM (createElement only, no innerHTML) --- */
  var bubble, closeBtn, panel, input, sendBtn, messages;

  try {
    var widget = document.createElement('div');
    widget.id = 'inarius-chat-widget';

    /* Bubble button — text emoji (Mobile Safari SVG issue avoided) */
    bubble = document.createElement('button');
    bubble.id = 'inarius-chat-bubble';
    bubble.setAttribute('aria-label', 'Open AI chat');
    bubble.textContent = '\uD83D\uDCAC'; /* 💬 */

    /* Panel */
    panel = document.createElement('div');
    panel.id = 'inarius-chat-panel';

    /* Header */
    var header = document.createElement('div');
    header.id = 'inarius-chat-header';

    var brand = document.createElement('span');
    brand.className = 'widget-brand';
    brand.textContent = 'ID Inarius AI';

    closeBtn = document.createElement('button');
    closeBtn.className = 'close-btn';
    closeBtn.setAttribute('aria-label', 'Close chat');
    closeBtn.textContent = '\u00D7';

    header.appendChild(brand);
    header.appendChild(closeBtn);

    /* Messages area */
    messages = document.createElement('div');
    messages.id = 'inarius-chat-messages';

    /* Input row */
    var inputRow = document.createElement('div');
    inputRow.id = 'inarius-chat-input-row';

    input = document.createElement('input');
    input.id = 'inarius-chat-input';
    input.type = 'text';
    input.placeholder = 'Ask about Inarius Dynamics...';
    input.setAttribute('autocomplete', 'off');

    sendBtn = document.createElement('button');
    sendBtn.id = 'inarius-chat-send';
    sendBtn.setAttribute('aria-label', 'Send');
    sendBtn.textContent = '\u2192';

    inputRow.appendChild(input);
    inputRow.appendChild(sendBtn);
    panel.appendChild(header);
    panel.appendChild(messages);
    panel.appendChild(inputRow);
    widget.appendChild(bubble);
    widget.appendChild(panel);

    document.body.appendChild(widget);
  } catch (e) {
    /* Silent fail — no debug overlays (CSP blocks them anyway) */
    return;
  }

  /* --- State --- */
  var isOpen = false;
  var history = [];
  var isLoading = false;

  /* --- Toggle panel (class toggles only — no element.style) --- */
  function openPanel() {
    isOpen = true;
    panel.classList.add('is-open');
    bubble.classList.add('is-hidden');
    input.focus();
    _safeStorage.setItem('inarius-chat-open', '1');
  }

  function closePanel() {
    isOpen = false;
    panel.classList.remove('is-open');
    bubble.classList.remove('is-hidden');
    _safeStorage.removeItem('inarius-chat-open');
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

    /* Typing indicator */
    var typing = addMessage('Thinking...', 'typing');

    fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: text,
        history: history
      })
    })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      typing.remove();
      if (data.ok && data.reply) {
        addMessage(data.reply, 'bot');
        history.push({ role: 'assistant', content: data.reply });
      } else {
        addMessage(data.error || "I'm having trouble connecting. Please email hello@inariusdynamics.com", 'bot');
      }
    })
    .catch(function () {
      typing.remove();
      addMessage("Connection error. Please email hello@inariusdynamics.com", 'bot');
    })
    .finally(function () {
      isLoading = false;
      sendBtn.disabled = false;
      input.focus();
    });
  }

  sendBtn.addEventListener('click', sendMessage);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  /* --- Persist open state across page loads --- */
  if (_safeStorage.getItem('inarius-chat-open') === '1') {
    openPanel();
  }
})();
