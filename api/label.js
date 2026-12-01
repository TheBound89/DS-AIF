const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const KEY = process.env.GEMINI_API_KEY;
const URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

const SYS =
  "Sei un estrattore di dati da etichette di calzature. " +
  "Dal testo fornito estrai SOLO i campi realmente presenti e rispondi ESCLUSIVAMENTE con un JSON valido, senza commenti. " +
  "Campi possibili: brand, name, articleCode, color, size, ean. " +
  "Se un campo non è presente, omettilo. " +
  'Esempio: {"brand":"Nike","articleCode":"AH7230","color":"NERO","size":"42","ean":"8809876543210"}';

function extractJson(text) {
  if (!text) return {};
  const matches = String(text).match(/\{[\s\S]*\}/g);
  if (!matches || !matches.length) return {};
  try {
    return JSON.parse(matches[matches.length - 1]);
  } catch {
    return {};
  }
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
    const text = String(body.text || "").trim();
    if (!text) return res.status(400).json({ error: "text obbligatorio" });

    const payload = {
      system_instruction: { parts: [{ text: SYS }] },
      contents: [{ role: "user", parts: [{ text: "Testo etichetta:\n" + text }] }],
      generationConfig: { maxOutputTokens: 120, temperature: 0.1 }
    };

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
    const content = parts.map(p => p.text || "").join("");
    return res.status(200).json({ fields: extractJson(content) });
  } catch (e) {
    return res.status(500).json({ error: String(e.message || e) });
  }
}