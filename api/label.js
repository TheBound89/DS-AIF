const MODEL = process.env.HF_MODEL || "HuggingFaceTB/SmolLM2-135M-Instruct";
const ENDPOINT = "https://router.huggingface.co/v1/chat/completions";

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
  try {
    const body = req.body || {};
    const text = String(body.text || "").trim();
    if (!text) return res.status(400).json({ error: "text obbligatorio" });

    const token = process.env.HF_TOKEN;
    if (!token) {
      return res.status(500).json({ error: "HF_TOKEN non impostata nelle Environment Variables di Vercel" });
    }

    const r = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: SYS },
          { role: "user", content: "Testo etichetta:\n" + text }
        ],
        max_tokens: 120,
        temperature: 0.1
      })
    });

    if (!r.ok) {
      const detail = (await r.text()).slice(0, 400);
      return res.status(502).json({ error: `upstream ${r.status}: ${detail}` });
    }

    const data = await r.json();
    const content = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || "";
    return res.status(200).json({ fields: extractJson(content) });
  } catch (e) {
    return res.status(500).json({ error: String(e.message || e) });
  }
}