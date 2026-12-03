/**
 * /api/chat — the website chat bubble's backend.
 *
 * Forwards a visitor's question to the Inarius chat gateway on Nick's Mac
 * (which adds the business-only system prompt and calls the local Splash model).
 * Vercel cannot reach 127.0.0.1 on the Mac, so the gateway is published over
 * Tailscale Funnel and protected by a shared secret.
 *
 * Environment variables (Vercel project settings, Preview + Production):
 *   SPLASH_GATEWAY_URL    — e.g. https://<mac>.<tailnet>.ts.net:10000/chat
 *   SPLASH_GATEWAY_SECRET — shared secret, sent as X-Inarius-Gateway-Key
 *
 * Never put the gateway URL or secret in browser JS.
 */

var GATEWAY_URL = (process.env.SPLASH_GATEWAY_URL || "").trim();
var GATEWAY_SECRET = (process.env.SPLASH_GATEWAY_SECRET || "").trim();
var TIMEOUT_MS = 45000;
var MAX_MESSAGE = 1000;
var MAX_HISTORY = 12;
var MAX_HISTORY_ITEM = 2000;
var OFFLINE_REPLY = "The assistant is offline right now. Please use the contact page: https://www.inariusdynamics.com/contact.html";

function clean(value, max) {
  return String(value == null ? "" : value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
    .trim()
    .slice(0, max);
}

function originAllowed(req) {
  var origin = req.headers.origin || "";
  var host = req.headers.host || "";
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch (err) {
    return false;
  }
}

function send(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  if (req.body && typeof req.body === "object") return Promise.resolve(req.body);
  return new Promise(function (resolve) {
    var chunks = [];
    var size = 0;
    req.on("data", function (chunk) {
      size += chunk.length;
      if (size <= 64 * 1024) chunks.push(chunk);
    });
    req.on("end", function () {
      if (size > 64 * 1024) return resolve(null);
      try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8"))); }
      catch (e) { resolve(null); }
    });
    req.on("error", function () { resolve(null); });
  });
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    send(res, 405, { ok: false, error: "Method not allowed" });
    return;
  }

  if (!originAllowed(req)) {
    send(res, 403, { ok: false, error: "Forbidden" });
    return;
  }

  var body = await readBody(req);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    send(res, 400, { ok: false, error: "Invalid request." });
    return;
  }

  var message = clean(body.message, MAX_MESSAGE);
  if (!message) {
    send(res, 400, { ok: false, error: "Message is required." });
    return;
  }

  var history = (Array.isArray(body.history) ? body.history : [])
    .slice(-MAX_HISTORY)
    .map(function (m) {
      return {
        role: m && m.role === "assistant" ? "assistant" : "user",
        content: clean(m && m.content, MAX_HISTORY_ITEM)
      };
    })
    .filter(function (m) { return m.content; });

  if (!GATEWAY_URL || !GATEWAY_SECRET) {
    send(res, 200, { ok: false, offline: true, reply: OFFLINE_REPLY });
    return;
  }

  var controller = new AbortController();
  var timer = setTimeout(function () { controller.abort(); }, TIMEOUT_MS);
  // Pass only the first hop of the visitor IP so the gateway can rate-limit.
  var ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim().slice(0, 64);

  try {
    var response = await fetch(GATEWAY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Inarius-Gateway-Key": GATEWAY_SECRET,
        "X-Visitor-IP": ip
      },
      body: JSON.stringify({ message: message, history: history }),
      signal: controller.signal
    });

    var data = await response.json().catch(function () { return {}; });

    if (response.status === 429) {
      send(res, 429, { ok: false, reply: "You're sending messages quickly. Please wait a minute and try again." });
      return;
    }
    if (!response.ok || !data || typeof data.reply !== "string" || !data.reply) {
      send(res, 200, { ok: false, offline: true, reply: OFFLINE_REPLY });
      return;
    }

    send(res, 200, { ok: true, reply: data.reply.slice(0, 4000) });
  } catch (err) {
    send(res, 200, { ok: false, offline: true, reply: OFFLINE_REPLY });
  } finally {
    clearTimeout(timer);
  }
};
