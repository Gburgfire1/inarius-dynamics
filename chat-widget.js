/* Inarius AI chat widget.
   CSP-safe on purpose: all styling is in /site.css, and this file only
   toggles classes and attributes. Do not inject <style> or set element.style;
   the site CSP (style-src 'self'; style-src-attr 'none') blocks both.
   Replies come from /api/chat (same origin), which forwards to the
   Inarius chat gateway on Nick's Mac. */
(function () {
    'use strict';

    if (document.getElementById('chat-widget')) return;

    var SVG_NS = 'http://www.w3.org/2000/svg';
    var STORE_KEY = 'inarius-chat-history';
    var MAX_HISTORY = 12;
    var MAX_LEN = 1000;
    var CONTACT_TEXT = 'Please use the contact page: https://www.inariusdynamics.com/contact.html';
    /* label is what the chip shows; message is what it sends (defaults to the label). */
    var SUGGESTIONS = [
        { label: 'What does FurianES do?' },
        { label: 'Can you modernize our legacy database?' },
        { label: 'How does ShopLine work?' },
        { label: 'Book a demo', message: 'I\'d like to book a demo.' }
    ];

    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text) node.textContent = text;
        return node;
    }

    function icon(className, paths) {
        var svg = document.createElementNS(SVG_NS, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('focusable', 'false');
        svg.setAttribute('class', className);
        paths.forEach(function (d) {
            var path = document.createElementNS(SVG_NS, 'path');
            path.setAttribute('d', d);
            svg.appendChild(path);
        });
        return svg;
    }

    var store = {
        get: function () {
            try {
                var raw = window.sessionStorage.getItem(STORE_KEY);
                var list = raw ? JSON.parse(raw) : [];
                return Array.isArray(list) ? list.slice(-MAX_HISTORY) : [];
            } catch (e) {
                return [];
            }
        },
        set: function (list) {
            try {
                window.sessionStorage.setItem(STORE_KEY, JSON.stringify(list.slice(-MAX_HISTORY)));
            } catch (e) { /* private mode: keep it in memory only */ }
        }
    };

    /* ---- Build the DOM ---- */
    var widget = el('div', 'chat-widget');
    widget.id = 'chat-widget';

    var panel = el('div', 'chat-panel');
    panel.id = 'chat-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-labelledby', 'chat-title');
    panel.setAttribute('aria-describedby', 'chat-subtitle');

    var header = el('div', 'chat-header');
    var heading = el('div');
    var title = el('h2', 'chat-title', 'Inarius AI');
    title.id = 'chat-title';
    var subtitle = el('p', 'chat-subtitle', 'Ask about our services and products');
    subtitle.id = 'chat-subtitle';
    heading.appendChild(title);
    heading.appendChild(subtitle);

    var closeBtn = el('button', 'chat-close', '\u00D7');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Close chat');
    header.appendChild(heading);
    header.appendChild(closeBtn);

    var log = el('div', 'chat-log');
    log.id = 'chat-log';
    log.setAttribute('role', 'log');
    log.setAttribute('aria-live', 'polite');
    log.setAttribute('aria-relevant', 'additions');
    log.setAttribute('tabindex', '0');
    log.setAttribute('aria-label', 'Chat messages');

    var form = el('form', 'chat-form');
    form.setAttribute('novalidate', '');
    var label = el('label', 'sr-only', 'Your question');
    label.setAttribute('for', 'chat-input');
    var input = el('input', 'chat-input');
    input.id = 'chat-input';
    input.type = 'text';
    input.name = 'message';
    input.maxLength = MAX_LEN;
    input.autocomplete = 'off';
    input.placeholder = 'Ask about Inarius Dynamics';
    var sendBtn = el('button', 'chat-send', 'Send');
    sendBtn.type = 'submit';
    form.appendChild(label);
    form.appendChild(input);
    form.appendChild(sendBtn);

    var suggestions = el('div', 'chat-suggestions');
    suggestions.setAttribute('role', 'group');
    suggestions.setAttribute('aria-label', 'Suggested questions');
    SUGGESTIONS.forEach(function (item) {
        var message = item.message || item.label;
        var chip = el('button', 'chat-chip', item.label);
        chip.type = 'button';
        chip.addEventListener('click', function () {
            if (busy) return;
            input.value = message;
            if (typeof form.requestSubmit === 'function') form.requestSubmit();
            else form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        });
        suggestions.appendChild(chip);
    });

    var note = el('p', 'chat-note', 'AI answers can be wrong. For a project or quote, ');
    var contactLink = el('a', '', 'contact us');
    contactLink.href = '/contact.html';
    note.appendChild(contactLink);
    note.appendChild(document.createTextNode('.'));

    panel.appendChild(header);
    panel.appendChild(log);
    panel.appendChild(form);
    panel.appendChild(note);

    var bubble = el('button', 'chat-bubble');
    bubble.type = 'button';
    bubble.setAttribute('aria-label', 'Open chat with Inarius AI');
    bubble.setAttribute('aria-expanded', 'false');
    bubble.setAttribute('aria-controls', 'chat-panel');
    bubble.appendChild(icon('icon-chat', ['M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z']));
    bubble.appendChild(icon('icon-close', ['M6 6l12 12', 'M18 6L6 18']));

    widget.appendChild(panel);
    widget.appendChild(bubble);
    document.body.appendChild(widget);

    /* ---- Messages ---- */
    var history = store.get();
    var busy = false;
    if (history.length) suggestions.hidden = true;

    function addMessage(text, who, pending) {
        var msg = el('div', 'chat-msg from-' + who + (pending ? ' is-pending' : ''), text);
        if (who === 'user') {
            var sr = el('span', 'sr-only', 'You: ');
            msg.insertBefore(sr, msg.firstChild);
        }
        log.appendChild(msg);
        log.scrollTop = log.scrollHeight;
        return msg;
    }

    addMessage('Hi, I\u2019m Inarius AI. Ask me about Inarius Dynamics: our AI apps, modernization services, and products.', 'bot');
    log.appendChild(suggestions);
    history.forEach(function (m) {
        addMessage(m.content, m.role === 'user' ? 'user' : 'bot');
    });

    /* ---- Open / close ---- */
    function isOpen() {
        return widget.classList.contains('is-open');
    }

    function openPanel() {
        widget.classList.add('is-open');
        bubble.setAttribute('aria-expanded', 'true');
        bubble.setAttribute('aria-label', 'Close chat with Inarius AI');
        input.focus();
    }

    function closePanel(returnFocus) {
        widget.classList.remove('is-open');
        bubble.setAttribute('aria-expanded', 'false');
        bubble.setAttribute('aria-label', 'Open chat with Inarius AI');
        if (returnFocus) bubble.focus();
    }

    bubble.addEventListener('click', function () {
        if (isOpen()) closePanel(true); else openPanel();
    });
    closeBtn.addEventListener('click', function () { closePanel(true); });

    document.addEventListener('keydown', function (event) {
        if (!isOpen()) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            closePanel(true);
            return;
        }
        if (event.key !== 'Tab') return;
        /* Keep Tab inside the panel and its toggle while open */
        var focusables = [closeBtn, log, input, sendBtn, contactLink, bubble].filter(function (n) {
            return !n.disabled;
        });
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (!widget.contains(document.activeElement)) {
            event.preventDefault();
            first.focus();
        } else if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    });

    /* ---- Send ---- */
    form.addEventListener('submit', function (event) {
        event.preventDefault();
        var text = input.value.trim().slice(0, MAX_LEN);
        if (!text || busy) return;

        if (suggestions.contains(document.activeElement)) input.focus();
        suggestions.hidden = true;

        busy = true;
        sendBtn.disabled = true;
        input.value = '';
        addMessage(text, 'user');
        var pending = addMessage('Thinking\u2026', 'bot', true);
        var sentHistory = history.slice(-MAX_HISTORY);

        var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        var timer = controller ? setTimeout(function () { controller.abort(); }, 60000) : null;

        fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: text, history: sentHistory }),
            signal: controller ? controller.signal : undefined
        })
            .then(function (r) {
                return r.json().catch(function () { return {}; });
            })
            .then(function (data) {
                var reply = data && typeof data.reply === 'string' && data.reply ? data.reply
                    : 'The assistant is offline right now. ' + CONTACT_TEXT;
                pending.remove();
                addMessage(reply, 'bot');
                if (data && data.ok) {
                    history.push({ role: 'user', content: text });
                    history.push({ role: 'assistant', content: reply });
                    history = history.slice(-MAX_HISTORY);
                    store.set(history);
                }
            })
            .catch(function () {
                pending.remove();
                addMessage('The assistant is offline right now. ' + CONTACT_TEXT, 'bot');
            })
            .then(function () {
                if (timer) clearTimeout(timer);
                busy = false;
                sendBtn.disabled = false;
                input.focus();
            });
    });
})();
