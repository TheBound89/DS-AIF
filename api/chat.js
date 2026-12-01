const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const KEY = process.env.GEMINI_API_KEY;
const URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

function toContents(messages) {
  let sys = "";
  const contents = [];
  for (const m of messages) {
    if (m.role === "system") { sys += (m.content || "") + "\n"; continue; }
    const role = m.role === "assistant" ? "model" : "user";
    contents.push({ role, parts: [{ text: String(m.content || "") }] });
  }
  return { sys, contents };
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Usa POST" });
  }
  if (!KEY) {
    return res.status(500).json({ error: "GEMINI_API_KEY non impostata nelle Environment Variables di Vercel" });
  }
  try {
    const body = req.body || {};
    const messages = Array.isArray(body.messages) ? body.messages : null;
    if (!messages || !messages.length) {
      return res.status(400).json({ error: "messages obbligatorio" });
    }
    const max_tokens = Math.min(Number(body.max_tokens) || 200, 400);
    const temperature = typeof body.temperature === "number" ? body.temperature : 0.3;
    const { sys, contents } = toContents(messages);

    const payload = {
      contents,
      generationConfig: { maxOutputTokens: max_tokens, temperature }
    };
    if (sys.trim()) payload.system_instruction = { parts: [{ text: sys.trim() }] };

    const r = await fetch(`${URL}?key=${KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!r.ok) {
      const detail = (await r.text()).slice(0, 400);
      return res.status(502).json({ error: `upstream ${r.status}: ${detail}` });
    }
    const data = await r.json();
    const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
    const reply = parts.map(p => p.text || "").join("").trim();
    return res.status(200).json({ reply });
  } catch (e) {
    return res.status(500).json({ error: String(e.message || e) });
  }
}