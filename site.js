(function () {
    'use strict';

    var toggle = document.querySelector('.nav-toggle');
    var nav = document.getElementById('site-nav');
    if (!toggle || !nav) return;

    var label = toggle.querySelector('.sr-only');

    function setOpen(open) {
        nav.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (label) label.textContent = open ? 'Close menu' : 'Open menu';
    }

    toggle.addEventListener('click', function () {
        setOpen(!nav.classList.contains('is-open'));
    });

    nav.addEventListener('click', function (event) {
        if (event.target.closest('a')) setOpen(false);
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') setOpen(false);
    });
})();

(function () {
    'use strict';

    var MESSAGE_LIMIT = 2000;
    var PHONE_PRODUCTS = {
        frontbay: true,
        'ai-receptionist': true
    };
    var DEMO_EMAIL = 'nbstefany87@gmail.com';
    var DEMO_PHONE_TEXT = '717-414-0047';
    var DEMO_PHONE_TEL = '+17174140047';
    var form = document.getElementById('demo-form');
    if (!form) return;

    var submitBtn = document.getElementById('submit-btn');
    var formError = document.getElementById('form-error');
    var successSent = document.getElementById('success-sent');

    function setError(name, on) {
        var field = form.querySelector('[data-field="' + name + '"]');
        if (!field) return;
        field.classList.toggle('has-error', !!on);
        var control = field.querySelector('input, textarea, select');
        if (control) control.setAttribute('aria-invalid', on ? 'true' : 'false');
    }

    function validEmail(value) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    }

    function digits(value) {
        return value.replace(/\D/g, '');
    }

    function phoneProduct(product) {
        return !!PHONE_PRODUCTS[product];
    }

    function applyProduct() {
        var phone = phoneProduct(form.product.value);
        form.querySelector('[data-field="volume"]').hidden = !phone;
        form.querySelector('[data-field="message"]').hidden = phone;
        if (!phone) setError('volume', false);
        if (phone) setError('message', false);
    }

    function preselectProduct() {
        var requested = new URLSearchParams(window.location.search).get('product');
        if (!requested) return;
        var options = form.product.options;
        var i;
        for (i = 0; i < options.length; i++) {
            if (options[i].value === requested) {
                form.product.value = requested;
                return;
            }
        }
    }

    function values() {
        var phone = phoneProduct(form.product.value);
        return {
            product: form.product.value,
            name: form.name.value.trim(),
            company: form.company.value.trim(),
            email: form.email.value.trim(),
            phone: form.phone.value.trim(),
            location: form.location.value.trim(),
            time: form.time.value.trim(),
            volume: phone ? form.volume.value.trim() : '',
            message: phone ? '' : form.message.value.trim(),
            notes: form.notes.value.trim(),
            company_website: form.company_website.value.trim()
        };
    }

    function validate(fields) {
        var ok = true;
        var checks = {
            product: !fields.product,
            name: !fields.name,
            company: !fields.company,
            email: !fields.email || !validEmail(fields.email),
            phone: digits(fields.phone).length < 10 || digits(fields.phone).length > 15,
            location: !fields.location,
            time: !fields.time,
            message: fields.message.length > MESSAGE_LIMIT
        };
        Object.keys(checks).forEach(function (key) {
            setError(key, checks[key]);
            if (checks[key]) ok = false;
        });
        return ok;
    }

    function focusFirstInvalid() {
        var control = form.querySelector('.has-error input, .has-error textarea, .has-error select');
        if (control) control.focus();
    }

    function resetButton() {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Request a demo';
    }

    function showSuccess() {
        var nodes = Array.prototype.slice.call(successSent.childNodes);
        form.classList.add('is-hidden');
        formError.replaceChildren();
        successSent.replaceChildren();
        successSent.hidden = false;
        successSent.classList.add('is-visible');
        nodes.forEach(function (node) {
            successSent.appendChild(node);
        });
    }

    function failureSubject() {
        if (!form.product.value) return 'Demo request';
        return 'Demo request: ' + form.product.options[form.product.selectedIndex].text;
    }

    function showRequestFailed() {
        var mail = document.createElement('a');
        var phone = document.createElement('a');
        form.classList.remove('is-hidden');
        successSent.hidden = true;
        successSent.classList.remove('is-visible');
        resetButton();
        mail.href = 'mailto:' + DEMO_EMAIL + '?subject=' + encodeURIComponent(failureSubject());
        mail.textContent = DEMO_EMAIL;
        phone.href = 'tel:' + DEMO_PHONE_TEL;
        phone.textContent = DEMO_PHONE_TEXT;
        formError.replaceChildren();
        formError.append("The request didn't go through. Email ");
        formError.append(mail);
        formError.append(' or call ');
        formError.append(phone);
        formError.append('.');
    }

    preselectProduct();
    applyProduct();
    form.product.addEventListener('change', applyProduct);

    form.addEventListener('submit', function (event) {
        event.preventDefault();
        formError.textContent = '';
        var fields = values();
        if (!validate(fields)) {
            focusFirstInvalid();
            return;
        }

        if (fields.company_website) {
            showSuccess();
            return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending…';

        fetch('/api/demo', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(fields)
        }).then(function (response) {
            return response.json().then(function (payload) {
                return { status: response.status, payload: payload || {} };
            }).catch(function () {
                return { status: response.status, payload: {} };
            });
        }).then(function (result) {
            if (result.status === 200 && result.payload.ok) {
                showSuccess();
                return;
            }
            if (result.status === 400 && result.payload.errors) {
                Object.keys(result.payload.errors).forEach(function (key) {
                    setError(key, true);
                });
                resetButton();
                focusFirstInvalid();
                return;
            }
            showRequestFailed();
        }).catch(function () {
            showRequestFailed();
        });
    });
})();
