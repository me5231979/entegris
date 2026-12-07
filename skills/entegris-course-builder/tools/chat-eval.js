// Check the course chat helper against a question set.
// Usage: node chat-eval.js http://localhost:8765/index.html path/to/chat/eval.json [--all]
// eval.json: [{ "q": "...", "accept": ["intent-id" | "passage" | "maybe" | "none", ...], "set": "tuned" | "fresh" }]
// HIT: an accepted answer. SOFT: "Did you mean" offered an accepted question. SAFE: an off-topic question
// got suggestions instead of an answer. MISS: nothing useful. WRONG: a confident answer that isn't accepted.
const { chromium } = require('playwright');
const [url, file] = process.argv.slice(2);
const rows = JSON.parse(require('fs').readFileSync(file, 'utf8'));
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto(url + '#p/home/1'); await p.waitForFunction(() => window.courseAsk);
  const res = await p.evaluate((rows) => rows.map(r => {
    const a = window.courseAsk.answer(r.q), got = a.type === 'qa' ? a.item.id : a.type;
    const oos = r.accept.length === 1 && r.accept[0] === 'none';
    const cat = r.accept.indexOf(got) >= 0 ? 'HIT' : (a.type === 'maybe' && a.ids.some(id => r.accept.indexOf(id) >= 0)) ? 'SOFT'
      : (oos && got === 'maybe') ? 'SAFE' : (got === 'none' || got === 'maybe') ? 'MISS' : 'WRONG';
    return { q: r.q, set: r.set || '', got, cat };
  }), rows);
  const sum = {};
  res.forEach(r => { const k = r.set || 'all'; sum[k] = sum[k] || {}; sum[k][r.cat] = (sum[k][r.cat] || 0) + 1;
    if (process.argv.includes('--all') || r.cat === 'WRONG' || r.cat === 'MISS') console.log(r.cat.padEnd(5), r.got.padEnd(18), r.q); });
  console.log(JSON.stringify(sum));
  await b.close();
  process.exit(res.some(r => r.cat === 'WRONG' && r.set !== 'fresh') ? 1 : 0);
})();
