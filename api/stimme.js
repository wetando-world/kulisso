// Natuerliche Vorlesestimme. Schluessel: Umgebungsvariable GOOGLE_TTS_KEY in Vercel.
const LOG = {};
function erlaubt(req) {
  try { const h = new URL(req.headers.referer || req.headers.origin || "").host; return h === req.headers.host || /(^|\.)kulisso\.de$/.test(h); } catch (e) { return false; }
}
module.exports = async function (req, res) {
  const key = process.env.GOOGLE_TTS_KEY;
  const q = req.query || {};
  if (q.status) { res.setHeader("Cache-Control", "no-store"); res.status(200).json({ bereit: !!key }); return; }
  res.setHeader("Cache-Control", "no-store");
  if (!key) { res.status(503).json({ fehlt: true }); return; }
  if (!erlaubt(req)) { res.status(403).json({ fehler: "nicht erlaubt" }); return; }
  const text = String(q.t || "").slice(0, 700).trim(); if (!text) { res.status(400).json({ fehler: "leer" }); return; }
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0], t = Date.now();
  LOG[ip] = (LOG[ip] || []).filter(function (x) { return t - x < 3600000; });
  if (LOG[ip].length >= 400) { res.status(429).json({ fehler: "zu viel" }); return; } LOG[ip].push(t);
  try {
    const a = await fetch("https://texttospeech.googleapis.com/v1/text:synthesize", { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ input: { text: text }, voice: { languageCode: "de-DE", name: process.env.KULISSO_STIMME || "de-DE-Chirp3-HD-Aoede" }, audioConfig: { audioEncoding: "MP3" } }) });
    if (!a.ok) { console.error("TTS", a.status, (await a.text()).slice(0, 300)); res.status(502).json({ fehler: "Stimme nicht erreichbar" }); return; }
    const j = await a.json();
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=31536000");
    res.status(200).send(Buffer.from(j.audioContent, "base64"));
  } catch (e) { console.error(e); res.status(502).json({ fehler: "Stimme nicht erreichbar" }); }
};
