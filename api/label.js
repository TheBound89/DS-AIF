const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const KEY = process.env.GEMINI_API_KEY;
const URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

const SYS =
  "Sei un estrattore di dati da etichette di calzature. Guarda l'immagine dell'etichetta e leggi SOLO i dati del prodotto. " +
  "Ignora completamente testo legale, istruzioni, avvertenze e frasi generiche. " +
  "Mappa ogni informazione al campo corretto: brand (marca), name (modello), articleCode (codice articolo/modello), " +
  "color (colore), size (taglia, solo numero), ean (codice a barre 8-14 cifre). " +
  "Rispondi ESCLUSIVAMENTE con un JSON valido, senza commenti. Se un campo non è presente o non è leggibile, omettilo. " +
  'Esempio: {"brand":"Nike","name":"Air Max","articleCode":"CW2288","color":"nero","size":"42","ean":"8809876543210"}';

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
    const image = String(body.image || "");
    const ocrText = String(body.text || "").trim();

    if (!image && !ocrText) {
      return res.status(400).json({ error: "image o text obbligatorio" });
    }

    const parts = [{ text: SYS }];
    if (image) {
      const m = image.match(/^data:(.+?);base64,(.*)$/s);
      if (m) {
        parts.push({ inline_data: { mime_type: m[1], data: m[2] } });
      } else {
        parts.push({ inline_data: { mime_type: "image/jpeg", data: image } });
      }
    }
    if (ocrText) {
      parts.push({ text: "Testo OCR (potrebbe essere impreciso, usalo solo come supporto):\n" + ocrText });
    }

    const payload = {
      contents: [{ role: "user", parts }],
      generationConfig: { maxOutputTokens: 200, temperature: 0.1 }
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
    const cparts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
    const content = cparts.map(p => p.text || "").join("");
    return res.status(200).json({ fields: extractJson(content) });
  } catch (e) {
    return res.status(500).json({ error: String(e.message || e) });
  }
}