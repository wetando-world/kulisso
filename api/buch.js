// Liefert gemeinfreie Buchtexte von Project Gutenberg als reinen Text, gekuerzt um Kopf und Fuss.
const ERLAUBT = /^\d{1,6}$/;
module.exports = async function (req, res) {
  const id = String((req.query || {}).id || "");
  if (!ERLAUBT.test(id)) { res.status(400).json({ fehler: "id" }); return; }
  const quellen = ["https://www.gutenberg.org/cache/epub/" + id + "/pg" + id + ".txt", "https://www.gutenberg.org/files/" + id + "/" + id + "-0.txt", "https://www.gutenberg.org/files/" + id + "/" + id + "-8.txt"];
  for (const u of quellen) {
    try {
      const a = await fetch(u, { headers: { "user-agent": "Kulisso/1.0 (info@wetando.de)" } });
      if (!a.ok) continue;
      const roh = Buffer.from(await a.arrayBuffer());
      let t = roh.toString("utf8"); if (/\uFFFD/.test(t.slice(0, 20000)) && !/pg\d+\.txt$/.test(u)) t = roh.toString("latin1");
      const s = t.search(/\*\*\* ?START OF (THE|THIS) PROJECT GUTENBERG EBOOK[^\n]*\n/i); const e = t.search(/\*\*\* ?END OF (THE|THIS) PROJECT GUTENBERG EBOOK/i);
      if (s >= 0) t = t.slice(t.indexOf("\n", s) + 1); if (e > 0) t = t.slice(0, t.search(/\*\*\* ?END OF (THE|THIS) PROJECT GUTENBERG EBOOK/i));
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=31536000");
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.status(200).send(t.replace(/\r/g, "").trim()); return;
    } catch (x) { console.error(u, x && x.message); }
  }
  res.status(502).json({ fehler: "Buch nicht erreichbar" });
};
