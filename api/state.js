const TOKEN = process.env.GITHUB_TOKEN;
const REPO = process.env.GITHUB_REPO || "TheBound89/DS-AIF"; // formato "owner/repo"
const BRANCH = process.env.STATE_BRANCH || "data"; // branch separato: i commit non fanno redeploy
const PATH = process.env.STATE_PATH || "data/magazzino.json";

function ghHeaders() {
  return {
    Authorization: `Bearer ${TOKEN}`,
    Accept: "application/vnd.github+json",
    "Content-Type": "application/json"
  };
}

async function readFile() {
  const url = `https://api.github.com/repos/${REPO}/contents/${PATH}?ref=${BRANCH}`;
  const r = await fetch(url, { headers: ghHeaders() });
  if (r.status === 404) return { sha: null, state: null };
  if (!r.ok) throw new Error(`github read ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const data = await r.json();
  const content = Buffer.from(data.content || "", "base64").toString("utf8");
  let state = null;
  try { state = JSON.parse(content); } catch { state = null; }
  return { sha: data.sha, state };
}

async function writeFile(state, sha) {
  const url = `https://api.github.com/repos/${REPO}/contents/${PATH}`;
  const body = {
    message: "chore: aggiorna magazzino",
    branch: BRANCH,
    content: Buffer.from(JSON.stringify(state), "utf8").toString("base64")
  };
  if (sha) body.sha = sha;
  const r = await fetch(url, { method: "PUT", headers: ghHeaders(), body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`github write ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return r.json();
}

export default async function handler(req, res) {
  if (!TOKEN || !REPO) {
    return res.status(500).json({ error: "GITHUB_TOKEN o GITHUB_REPO non impostati nelle Environment Variables di Vercel" });
  }
  try {
    if (req.method === "GET") {
      const { sha, state } = await readFile();
      return res.status(200).json({ state, sha });
    }
    if (req.method === "POST") {
      const body = req.body || {};
      const incoming = body.state;
      if (!incoming || typeof incoming !== "object") {
        return res.status(400).json({ error: "state obbligatorio" });
      }
      const current = await readFile();
      // Non sovrascrivere un DB non vuoto con uno vuoto (evita cancellazioni accidentali)
      const emptyIncoming = incoming && (!incoming.order || !incoming.order.length) && (!incoming.catalog || !incoming.catalog.length);
      const hasExisting = current.state && ((current.state.order && current.state.order.length) || (current.state.catalog && current.state.catalog.length));
      if (emptyIncoming && hasExisting) {
        return res.status(200).json({ ok: true, skipped: true });
      }
      try {
        await writeFile(incoming, current.sha);
      } catch (e) {
        const r2 = await readFile();
        await writeFile(incoming, r2.sha);
      }
      return res.status(200).json({ ok: true });
    }
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Usa GET o POST" });
  } catch (e) {
    return res.status(500).json({ error: String(e.message || e) });
  }
}