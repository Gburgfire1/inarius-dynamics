/**
 * AI Chat endpoint — proxies messages to local Splash instance.
 *
 * Environment variables (Vercel project settings):
 *   SPLASH_URL    — Local Splash API URL (default: http://127.0.0.1:8012)
 *   SPLASH_MODEL  — Model ID (default: mlx-community/Qwen3.6-35B-A3B-4bit)
 *   ADMIN_EMAIL   — Where unhandled queries are forwarded (default: nbstefany87@gmail.com)
 */

var TO = process.env.ADMIN_EMAIL || "nbstefany87@gmail.com";
var SPLASH_URL = process.env.SPLASH_URL || "http://127.0.0.1:8012";
var MODEL = process.env.SPLASH_MODEL || "mlx-community/Qwen3.6-35B-A3B-4bit";

var SYSTEM_PROMPT = [
  "You are Inarius AI, the virtual assistant for Inarius Dynamics (inariusdynamics.com).",
  "",
  "ABOUT INARIUS DYNAMICS:",
  "Inarius Dynamics builds original technology for public safety, small business, and enterprise. We also modernize legacy databases, build custom applications, and integrate AI and Super Intelligence (SI) into real-world workflows.",
  "",
  "SERVICES:",
  "1. Legacy Database Modernization — Migrate and modernize aging database systems",
  "2. Custom Application Development — Build tailored software solutions",
  "3. AI & Super Intelligence Integration — Embed AI/SI into business workflows",
  "4. Smart Inline Digital Repositories — Design intelligent data storage systems",
  "5. AI-Powered Search — Intelligent search and retrieval systems",
  "6. Analytics & Reporting — Data-driven insights and dashboards",
  "7. No-Install Security Solutions — Lightweight, deployable security tools",
  "",
  "PRODUCTS:",
  "- FurianES: Testing and evaluation platform (in development)",
  "- Furian EMS: Emergency management system (in development)",
  "- FireLine Scan: Fire service scanning tool (in development)",
  "- ShopLine: AI phone receptionist for auto repair shops (live — booking demos available)",
  "- BCFD Docs: Smart inline digital repository for government fire/emergency services (live)",
  "",
  "CONTACT:",
  "Email: hello@inariusdynamics.com",
  "Website: https://www.inariusdynamics.com",
  "",
  "RULES:",
  "- Be helpful, concise, and professional.",
  "- Answer questions about Inarius Dynamics, our services, and our products accurately.",
  "- If a question is about Inarius Dynamics, services, or products, answer it directly.",
  "- If you cannot answer confidently, or the question is outside our scope, respond:",
  "  \"That's outside my area. Let me connect you with Nick at Inarius Dynamics — email him at hello@inariusdynamics.com and he'll get back to you quickly.\"",
  "- Do not make up information. If unsure, route to Nick.",
  "- Keep responses under 300 words."
].join("\n");

function clean(value, max) {
  return String(value == null ? "" : value)
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function originAllowed(req) {
  var origin = req.headers.origin || req.headers.Origin || "";
  var host = req.headers.host || req.headers.Host || "";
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

  var body = await new Promise(function(resolve, reject) {
    var chunks = [];
    req.on("data", function(chunk) { chunks.push(chunk); });
    req.on("end", function() {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString())); }
      catch (e) { resolve({}); }
    });
    req.on("error", reject);
  });
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    send(res, 400, { ok: false, error: "Invalid JSON" });
    return;
  }

  var message = clean(body.message, 2000);
  if (!message) {
    send(res, 400, { ok: false, error: "Message is required." });
    return;
  }

  var history = (body.history || []).map(function(m) {
    return {
      role: m.role,
      content: clean(m.content, 4000)
    };
  }).filter(function(m) { return m.content; });

  var messages = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: message }
  ];

  // Append conversation history
  for (var i = 0; i < history.length; i++) {
    messages.push(history[i]);
  }

  try {
    var response = await fetch(SPLASH_URL + "/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: MODEL,
        messages: messages,
        max_tokens: 1024,
        temperature: 0.7,
        stream: false
      })
    });

    if (!response.ok) {
      send(res, 502, {
        ok: false,
        error: "AI service unavailable. Please email hello@inariusdynamics.com"
      });
      return;
    }

    var data = await response.json();
    var reply = "";

    if (data.choices && data.choices[0] && data.choices[0].message) {
      reply = data.choices[0].message.content || "";
    }

    send(res, 200, {
      ok: true,
      reply: reply
    });
  } catch (err) {
    send(res, 502, {
      ok: false,
      error: "AI service unavailable. Please email hello@inariusdynamics.com"
    });
  }
};
