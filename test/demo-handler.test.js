const assert = require("node:assert/strict");
const test = require("node:test");
const handler = require("../api/demo.js");

const FAKE_KEY = "test-only-not-a-real-key";
const TO = "nbstefany87@gmail.com";
const DEFAULT_FROM = "Inarius Dynamics <onboarding@resend.dev>";

function request(body, extras) {
    return Object.assign({
        method: "POST",
        headers: {
            origin: "https://www.inariusdynamics.com",
            host: "www.inariusdynamics.com"
        },
        body: body
    }, extras);
}

function response() {
    return {
        statusCode: 0,
        headers: {},
        setHeader: function (key, value) {
            this.headers[key] = value;
        },
        end: function (payload) {
            this.raw = payload;
            this.json = JSON.parse(payload);
        }
    };
}

function validBody(overrides) {
    return Object.assign({
        product: "ai-website-assistant",
        name: "Ada Lovelace",
        company: "Analytical Engines",
        email: "ada@example.com",
        phone: "717-555-0100",
        location: "York, PA",
        time: "Weekday mornings",
        message: "Answer questions from our docs.",
        notes: ""
    }, overrides);
}

async function call(body, extras) {
    const res = response();
    await handler(request(body, extras), res);
    return res;
}

async function withMailer(env, fn) {
    const previousFetch = global.fetch;
    const previousKey = process.env.RESEND_API_KEY;
    const previousFrom = process.env.DEMO_FROM_EMAIL;
    const calls = [];
    if (env.key === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = env.key;
    if (env.from === undefined) delete process.env.DEMO_FROM_EMAIL;
    else process.env.DEMO_FROM_EMAIL = env.from;
    global.fetch = async function (url, options) {
        calls.push({ url: url, options: options });
        if (env.fail) return { ok: false };
        if (env.throw) throw new Error("network down");
        return { ok: true };
    };
    try {
        return await fn(calls);
    } finally {
        global.fetch = previousFetch;
        if (previousKey === undefined) delete process.env.RESEND_API_KEY;
        else process.env.RESEND_API_KEY = previousKey;
        if (previousFrom === undefined) delete process.env.DEMO_FROM_EMAIL;
        else process.env.DEMO_FROM_EMAIL = previousFrom;
    }
}

function mail(calls) {
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, "https://api.resend.com/emails");
    const payload = JSON.parse(calls[0].options.body);
    assert.equal(calls[0].options.headers.Authorization, "Bearer " + FAKE_KEY);
    return payload;
}

test("rejects a missing or unknown product without calling the mailer", async function () {
    await withMailer({ key: FAKE_KEY }, async function (calls) {
        const missing = await call(validBody({ product: "" }));
        assert.equal(missing.statusCode, 400);
        assert.equal(missing.json.errors.product, "Choose a product or service.");
        const hostile = "<script>alert(1)</script>";
        const unknown = await call(validBody({ product: hostile }));
        assert.equal(unknown.statusCode, 400);
        assert.equal(unknown.json.errors.product, "Choose a product or service.");
        assert.equal(unknown.raw.includes(hostile), false);
        assert.equal(unknown.raw.includes(FAKE_KEY), false);
        assert.equal(calls.length, 0);
    });
});

test("requires a company and still accepts the old shop field", async function () {
    await withMailer({ key: FAKE_KEY }, async function (calls) {
        const missing = await call(validBody({ company: "" }));
        assert.equal(missing.statusCode, 400);
        assert.equal(missing.json.errors.company, "Enter your company or organization.");

        const legacyMissing = await call({
            product: "frontbay",
            name: "Ada Lovelace",
            shop: "",
            email: "ada@example.com",
            phone: "717-555-0100",
            location: "York, PA",
            time: "Weekday mornings"
        });
        assert.equal(legacyMissing.statusCode, 400);
        assert.equal(legacyMissing.json.errors.shop, "Enter the shop name.");
        assert.equal(calls.length, 0);

        const legacy = await call({
            product: "frontbay",
            name: "Ada Lovelace",
            shop: "Main Street Auto",
            email: "ada@example.com",
            phone: "717-555-0100",
            location: "York, PA",
            time: "Weekday mornings",
            volume: "About 40 calls a day"
        });
        assert.equal(legacy.statusCode, 200);
        assert.equal(legacy.json.ok, true);
        const payload = mail(calls);
        assert.equal(payload.subject, "New demo request: FrontBay (auto repair shops) - Main Street Auto");
        assert.equal(payload.to.length, 1);
        assert.equal(payload.to[0], TO);
        assert.match(payload.text, /Product: FrontBay \(auto repair shops\)/);
        assert.match(payload.text, /Company: Main Street Auto/);
        assert.match(payload.text, /Calls today: About 40 calls a day/);
        assert.equal(payload.text.includes(FAKE_KEY), false);
    });
});

test("caps the optional message and names the product in the email", async function () {
    await withMailer({ key: FAKE_KEY, from: "Inarius Dynamics <demos@inariusdynamics.com>" }, async function (calls) {
        const tooLong = await call(validBody({ message: "a".repeat(2001) }));
        assert.equal(tooLong.statusCode, 400);
        assert.equal(tooLong.json.errors.message, "Keep this to 2000 characters.");
        assert.equal(calls.length, 0);

        const sent = await call(validBody({ message: "a".repeat(2000) }));
        assert.equal(sent.statusCode, 200);
        const payload = mail(calls);
        assert.equal(payload.from, "Inarius Dynamics <demos@inariusdynamics.com>");
        assert.equal(payload.to[0], TO);
        assert.equal(payload.reply_to, "ada@example.com");
        assert.equal(payload.subject, "New demo request: AI Website Assistant - Analytical Engines");
        assert.match(payload.text, /Product: AI Website Assistant/);
        assert.match(payload.text, /Company: Analytical Engines/);
        assert.match(payload.text, /What they hope to solve: a{2000}/);
        assert.equal(payload.text.includes("Calls today"), false);
        assert.equal(sent.raw.includes(FAKE_KEY), false);
    });
});

test("does not send mail for the honeypot, a missing key, or a rejected delivery", async function () {
    await withMailer({ key: FAKE_KEY }, async function (calls) {
        const honeypot = await call(validBody({ company_website: "https://spam.example" }));
        assert.equal(honeypot.statusCode, 200);
        assert.equal(honeypot.json.ok, true);
        assert.equal(calls.length, 0);
    });

    await withMailer({}, async function (calls) {
        const missingKey = await call(validBody());
        assert.equal(missingKey.statusCode, 503);
        assert.equal(missingKey.json.fallback, true);
        assert.equal(calls.length, 0);
        assert.equal(missingKey.raw.includes("RESEND"), false);
    });

    await withMailer({ key: FAKE_KEY, fail: true }, async function () {
        const rejected = await call(validBody());
        assert.equal(rejected.statusCode, 502);
        assert.equal(rejected.json.fallback, true);
        assert.equal(rejected.raw.includes(FAKE_KEY), false);
    });

    await withMailer({ key: FAKE_KEY, throw: true }, async function () {
        const thrown = await call(validBody());
        assert.equal(thrown.statusCode, 502);
        assert.equal(thrown.json.fallback, true);
    });
});

test("keeps the fixed sender default and refuses other methods and origins", async function () {
    await withMailer({ key: FAKE_KEY }, async function (calls) {
        const sent = await call(validBody({ product: "furianes", message: "" }));
        const payload = mail(calls);
        assert.equal(payload.from, DEFAULT_FROM);
        assert.equal(payload.subject, "New demo request: FurianES - Analytical Engines");
        assert.equal(sent.statusCode, 200);
    });

    const get = await call(validBody(), { method: "GET" });
    assert.equal(get.statusCode, 405);

    const foreign = await call(validBody(), {
        headers: { origin: "https://evil.example", host: "www.inariusdynamics.com" }
    });
    assert.equal(foreign.statusCode, 403);
    assert.equal(foreign.raw.includes(FAKE_KEY), false);
});
