/* ============================================================
   Inarius AI Chat Widget — matches site design system (site.css)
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

  /* --- CSS (injected into document, matches site.css tokens) --- */
  var css = [
    '#inarius-chat-widget {',
    '  position: fixed;',
    '  bottom: 24px;',
    '  right: 24px;',
    '  z-index: 9999;',
    '  font-family: Inter, "Segoe UI", Helvetica, Arial, sans-serif;',
    '}',

    /* --- Chat bubble (floating button) --- */
    '#inarius-chat-bubble {',
    '  width: 56px;',
    '  height: 56px;',
    '  border-radius: 50%;',
    '  background: #2563eb;',
    '  border: 1.5px solid rgba(255, 255, 255, 0.12);',
    '  cursor: pointer;',
    '  display: flex;',
    '  align-items: center;',
    '  justify-content: center;',
    '  box-shadow: 0 8px 32px -12px rgba(37, 99, 235, 0.7);',
    '  transition: transform 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;',
    '  color: #fff;',
    '  padding: 0;',
    '}',
    '#inarius-chat-bubble:hover {',
    '  transform: scale(1.06);',
    '  box-shadow: 0 12px 40px -12px rgba(37, 99, 235, 0.85);',
    '  background: #1d4ed8;',
    '}',
    '#inarius-chat-bubble:active {',
    '  transform: scale(0.97);',
    '}',

    /* --- Chat panel (hidden by default) --- */
    '#inarius-chat-panel {',
    '  display: none;',
    '  position: fixed;',
    '  bottom: 96px;',
    '  right: 24px;',
    '  width: 380px;',
    '  max-width: calc(100vw - 48px);',
    '  max-height: 520px;',
    '  height: 75vh;',
    '  background: rgba(255, 255, 255, 0.035);',
    '  border: 1px solid rgba(255, 255, 255, 0.1);',
    '  border-radius: 22px;',
    '  box-shadow: 0 30px 70px -36px rgba(0, 0, 0, 0.85);',
    '  flex-direction: column;',
    '  overflow: hidden;',
    '}',
    '#inarius-chat-panel.is-open {',
    '  display: flex;',
    '}',

    /* --- Header bar --- */
    '#inarius-chat-header {',
    '  display: flex;',
    '  align-items: center;',
    '  justify-content: space-between;',
    '  padding: 14px 18px;',
    '  background: rgba(255, 255, 255, 0.03);',
    '  border-bottom: 1px solid rgba(255, 255, 255, 0.1);',
    '  color: #eef3f8;',
    '  font-size: 0.92rem;',
    '  font-weight: 600;',
    '  letter-spacing: 0.02em;',
    '  flex-shrink: 0;',
    '}',
    '#inarius-chat-header .widget-brand {',
    '  display: flex;',
    '  align-items: center;',
    '  gap: 8px;',
    '}',
    '#inarius-chat-header .widget-brand svg {',
    '  width: 20px;',
    '  height: 20px;',
    '  flex-shrink: 0;',
    '}',
    '#inarius-chat-header .close-btn {',
    '  background: none;',
    '  border: none;',
    '  color: #b7c6d8;',
    '  font-size: 22px;',
    '  cursor: pointer;',
    '  padding: 0 4px;',
    '  line-height: 1;',
    '  width: 32px;',
    '  height: 32px;',
    '  display: flex;',
    '  align-items: center;',
    '  justify-content: center;',
    '  border-radius: 8px;',
    '  transition: background 0.15s, color 0.15s;',
    '}',
    '#inarius-chat-header .close-btn:hover {',
    '  background: rgba(255, 255, 255, 0.06);',
    '  color: #eef3f8;',
    '}',

    /* --- Messages area --- */
    '#inarius-chat-messages {',
    '  flex: 1;',
    '  overflow-y: auto;',
    '  padding: 16px;',
    '  display: flex;',
    '  flex-direction: column;',
    '  gap: 10px;',
    '  min-height: 0;',
    '}',
    '#inarius-chat-messages::-webkit-scrollbar { width: 5px; }',
    '#inarius-chat-messages::-webkit-scrollbar-track { background: transparent; }',
    '#inarius-chat-messages::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.12); border-radius: 3px; }',

    /* --- Message bubbles --- */
    '.inarius-msg {',
    '  max-width: 85%;',
    '  padding: 10px 14px;',
    '  border-radius: 16px;',
    '  font-size: 0.92rem;',
    '  line-height: 1.55;',
    '  word-wrap: break-word;',
    '}',
    '.inarius-msg.bot {',
    '  align-self: flex-start;',
    '  background: rgba(59, 130, 246, 0.14);',
    '  border: 1px solid rgba(59, 130, 246, 0.22);',
    '  color: #eef3f8;',
    '  border-bottom-left-radius: 4px;',
    '}',
    '.inarius-msg.user {',
    '  align-self: flex-end;',
    '  background: #2563eb;',
    '  color: #fff;',
    '  border-bottom-right-radius: 4px;',
    '}',
    '.inarius-msg.typing {',
    '  color: #8ea3ba;',
    '  font-style: italic;',
    '}',

    /* --- Input row --- */
    '#inarius-chat-input-row {',
    '  display: flex;',
    '  padding: 12px;',
    '  border-top: 1px solid rgba(255, 255, 255, 0.1);',
    '  gap: 8px;',
    '  flex-shrink: 0;',
    '}',
    '#inarius-chat-input {',
    '  flex: 1;',
    '  padding: 10px 14px;',
    '  background: rgba(255, 255, 255, 0.04);',
    '  border: 1px solid rgba(255, 255, 255, 0.16);',
    '  border-radius: 999px;',
    '  color: #eef3f8;',
    '  font-size: 0.95rem;',
    '  font-family: inherit;',
    '  outline: none;',
    '  transition: border-color 0.2s;',
    '}',
    '#inarius-chat-input::placeholder { color: #8ea3ba; }',
    '#inarius-chat-input:focus { border-color: rgba(126, 235, 255, 0.55); }',
    '#inarius-chat-send {',
    '  width: 40px;',
    '  height: 40px;',
    '  border-radius: 50%;',
    '  background: #2563eb;',
    '  border: 1px solid rgba(255, 255, 255, 0.12);',
    '  cursor: pointer;',
    '  display: flex;',
    '  align-items: center;',
    '  justify-content: center;',
    '  color: #fff;',
    '  font-size: 18px;',
    '  transition: background 0.2s ease, opacity 0.2s;',
    '  padding: 0;',
    '}',
    '#inarius-chat-send:hover { background: #1d4ed8; }',
    '#inarius-chat-send:disabled { opacity: 0.4; cursor: default; }',

    /* --- Mobile --- */
    '@media (max-width: 480px) {',
    '  #inarius-chat-widget {',
    '    bottom: 16px;',
    '    right: 16px;',
    '  }',
    '  #inarius-chat-bubble {',
    '    width: 52px;',
    '    height: 52px;',
    '  }',
    '  #inarius-chat-panel {',
    '    right: 12px;',
    '    bottom: 76px;',
    '    width: calc(100vw - 24px);',
    '    max-width: calc(100vw - 24px);',
    '    max-height: calc(100vh - 100px);',
    '    border-radius: 18px;',
    '  }',
    '  #inarius-chat-header { padding: 12px 14px; font-size: 0.88rem; }',
    '  #inarius-chat-messages { padding: 12px; }',
    '  .inarius-msg { font-size: 0.9rem; padding: 9px 12px; max-width: 88%; }',
    '  #inarius-chat-input { font-size: 16px; padding: 10px 12px; }',
    '  #inarius-chat-send { width: 38px; height: 38px; }',
    '  #inarius-chat-input-row { padding: 10px; }',
    '}'
  ].join('\n');

  /* Inject styles */
  var styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);
  console.log('[inarius] styles injected');

  /* --- Debug indicator (visible dot in top-right corner) --- */
  var debugDot = document.createElement('div');
  debugDot.id = 'inarius-debug-dot';
  debugDot.style.cssText = 'position:fixed;top:8px;right:8px;width:12px;height:12px;border-radius:50%;background:#22c55e;z-index:99999;pointer-events:none;box-shadow:0 0 6px rgba(34,197,94,0.6);';
  document.body.appendChild(debugDot);
  console.log('[inarius] debug dot added');

  /* Purple square: appears immediately after green dot (confirms script continues past line 241) */
  var purpleSquare = document.createElement('div');
  purpleSquare.style.cssText = 'position:fixed;top:80px;right:8px;width:12px;height:12px;border-radius:2px;background:#a855f7;opacity:0.8;z-index:9996;pointer-events:none;';
  document.body.appendChild(purpleSquare);
  console.log('[inarius] purple square added');

  /* --- Build DOM (using createElement to avoid Mobile Safari innerHTML SVG bug) --- */
  /* Declare bubble and closeBtn outside try so event listeners can access them */
  var bubble, closeBtn;
  try {
    var widget = document.createElement('div');
    widget.id = 'inarius-chat-widget';

    /* Bubble button */
    bubble = document.createElement('button');
    bubble.id = 'inarius-chat-bubble';
    bubble.setAttribute('aria-label', 'Open AI chat');
    var bubbleSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    bubbleSvg.setAttribute('width', '26');
    bubbleSvg.setAttribute('height', '26');
    bubbleSvg.setAttribute('viewBox', '0 0 24 24');
    bubbleSvg.setAttribute('fill', 'none');
    bubbleSvg.setAttribute('stroke', 'currentColor');
    bubbleSvg.setAttribute('stroke-width', '2');
    bubbleSvg.setAttribute('stroke-linecap', 'round');
    bubbleSvg.setAttribute('stroke-linejoin', 'round');
    var bubblePath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    bubblePath.setAttribute('d', 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z');
    bubbleSvg.appendChild(bubblePath);
    bubble.appendChild(bubbleSvg);
    console.log('[inarius] bubble SVG appended');

    /* Orange square: appears immediately after bubble is created (confirms bubble creation succeeds) */
    var orangeSquare = document.createElement('div');
    orangeSquare.style.cssText = 'position:fixed;top:100px;right:8px;width:12px;height:12px;border-radius:2px;background:#f97316;opacity:0.8;z-index:9996;pointer-events:none;';
    document.body.appendChild(orangeSquare);
    console.log('[inarius] orange square added (bubble created)');

    /* Panel */
    var panel = document.createElement('div');
    panel.id = 'inarius-chat-panel';

    /* Header */
    var header = document.createElement('div');
    header.id = 'inarius-chat-header';

    var brand = document.createElement('span');
    brand.className = 'widget-brand';

    var brandSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    brandSvg.setAttribute('width', '20');
    brandSvg.setAttribute('height', '20');
    brandSvg.setAttribute('viewBox', '0 0 42 42');
    brandSvg.setAttribute('fill', 'none');
    var brandCircle1 = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    brandCircle1.setAttribute('cx', '21');
    brandCircle1.setAttribute('cy', '21');
    brandCircle1.setAttribute('r', '18');
    brandCircle1.setAttribute('fill', '#3b82f6');
    brandCircle1.setAttribute('fill-opacity', '0.15');
    brandCircle1.setAttribute('stroke', '#3b82f6');
    brandCircle1.setAttribute('stroke-width', '1.5');
    var brandCircle2 = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    brandCircle2.setAttribute('cx', '21');
    brandCircle2.setAttribute('cy', '21');
    brandCircle2.setAttribute('r', '8');
    brandCircle2.setAttribute('fill', '#3b82f6');
    var brandCircle3 = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    brandCircle3.setAttribute('cx', '21');
    brandCircle3.setAttribute('cy', '21');
    brandCircle3.setAttribute('r', '3.5');
    brandCircle3.setAttribute('fill', '#070b12');
    brandSvg.appendChild(brandCircle1);
    brandSvg.appendChild(brandCircle2);
    brandSvg.appendChild(brandCircle3);
    brand.appendChild(brandSvg);
    brand.appendChild(document.createTextNode('Inarius AI'));

    closeBtn = document.createElement('button');
    closeBtn.className = 'close-btn';
    closeBtn.setAttribute('aria-label', 'Close chat');
    closeBtn.textContent = '\u00D7';

    header.appendChild(brand);
    header.appendChild(closeBtn);

    /* Messages area */
    var messages = document.createElement('div');
    messages.id = 'inarius-chat-messages';

    /* Input row */
    var inputRow = document.createElement('div');
    inputRow.id = 'inarius-chat-input-row';

    var input = document.createElement('input');
    input.id = 'inarius-chat-input';
    input.type = 'text';
    input.placeholder = 'Ask about Inarius Dynamics...';
    input.setAttribute('autocomplete', 'off');

    var sendBtn = document.createElement('button');
    sendBtn.id = 'inarius-chat-send';
    sendBtn.setAttribute('aria-label', 'Send');
    var sendSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    sendSvg.setAttribute('width', '18');
    sendSvg.setAttribute('height', '18');
    sendSvg.setAttribute('viewBox', '0 0 24 24');
    sendSvg.setAttribute('fill', 'none');
    sendSvg.setAttribute('stroke', 'currentColor');
    sendSvg.setAttribute('stroke-width', '2.5');
    sendSvg.setAttribute('stroke-linecap', 'round');
    sendSvg.setAttribute('stroke-linejoin', 'round');
    var sendLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    sendLine.setAttribute('x1', '22');
    sendLine.setAttribute('y1', '2');
    sendLine.setAttribute('x2', '11');
    sendLine.setAttribute('y2', '13');
    var sendPoly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    sendPoly.setAttribute('points', '22 2 15 22 11 13 2 9 22 2');
    sendSvg.appendChild(sendLine);
    sendSvg.appendChild(sendPoly);
    sendBtn.appendChild(sendSvg);

    inputRow.appendChild(input);
    inputRow.appendChild(sendBtn);
    panel.appendChild(header);
    panel.appendChild(messages);
    panel.appendChild(inputRow);
    widget.appendChild(bubble);
    console.log('[inarius] bubble added to widget');
    widget.appendChild(panel);

    document.body.appendChild(widget);
    console.log('[inarius] widget appended to body');
    console.log('[inarius] bubble element exists:', !!document.getElementById('inarius-chat-bubble'));

    /* Yellow square: visible ONLY if bubble was successfully created */
    /* Use the bubble variable directly — no need for getElementById (Mobile Safari bug) */
    if (bubble) {
      var yellowSquare = document.createElement('div');
      yellowSquare.id = 'inarius-yellow-check';
      yellowSquare.style.cssText = 'position:fixed;top:60px;right:16px;width:12px;height:12px;border-radius:2px;background:yellow;opacity:0.8;z-index:9997;pointer-events:none;';
      document.body.appendChild(yellowSquare);
      console.log('[inarius] yellow square added (bubble OK)');
    }
  } catch(e) {
    console.error('[inarius] ERROR creating widget:', e.message, e.stack);
    /* Red X: visible if script fails */
    var errorX = document.createElement('div');
    errorX.style.cssText = 'position:fixed;top:40px;right:8px;width:12px;height:12px;border-radius:50%;background:#ef4444;z-index:99999;pointer-events:none;';
    document.body.appendChild(errorX);
    console.error('[inarius] error indicator added');
  }

  /* --- Elements (already declared above via createElement) --- */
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

  /* --- Persist open state across page loads (safe storage) --- */
  if (_safeStorage.getItem('inarius-chat-open') === '1') {
    openPanel();
  }

  var origOpen = openPanel;
  openPanel = function() {
    origOpen();
    _safeStorage.setItem('inarius-chat-open', '1');
  };
  var origClose = closePanel;
  closePanel = function() {
    origClose();
    _safeStorage.removeItem('inarius-chat-open');
  };

})();
