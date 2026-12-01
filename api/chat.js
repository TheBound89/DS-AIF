const MODEL = process.env.HF_MODEL || "HuggingFaceTB/SmolLM2-135M-Instruct";
const ENDPOINT = "https://router.huggingface.co/v1/chat/completions";

async function callModel(messages, max_tokens, temperature) {
  const token = process.env.HF_TOKEN;
  if (!token) {
    const err = new Error("HF_TOKEN non impostata nelle Environment Variables di Vercel");
    err.status = 500;
    throw err;
  }
  const r = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ model: MODEL, messages, max_tokens, temperature })
  });
  if (!r.ok) {
    const detail = (await r.text()).slice(0, 400);
    const err = new Error(`upstream ${r.status}: ${detail}`);
    err.status = 502;
    throw err;
  }
  const data = await r.json();
  return (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || "";
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Usa POST" });
  }
  try {
    const body = req.body || {};
    const messages = Array.isArray(body.messages) ? body.messages : null;
    if (!messages || !messages.length) {
      return res.status(400).json({ error: "messages obbligatorio" });
    }
    const max_tokens = Math.min(Number(body.max_tokens) || 200, 400);
    const temperature = typeof body.temperature === "number" ? body.temperature : 0.3;
    const reply = await callModel(messages, max_tokens, temperature);
    return res.status(200).json({ reply });
  } catch (e) {
    return res.status(e.status || 500).json({ error: String(e.message || e) });
  }
}