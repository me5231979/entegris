// Accessibility gate for a live simulation page (window.sim API, ?fast=1): axe on each state at 1440x900, 320x640 and reduced motion.
const { chromium } = require('playwright');
const fs = require('fs');
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const URL = (process.argv[2] || 'http://localhost:8765/sim/') + '?fast=1';
const STATES = ['intro', 'line', 'dana', 'hmi', 'wi', 'radio', 'huddle', 'sort', 'call', 'update', 'stop', 'revert', 'help', 'debrief'];
(async () => {
  const b = await chromium.launch(); let total = 0;
  for (const [w, h, rm] of [[1440, 900, 'no-preference'], [320, 640, 'no-preference'], [1440, 900, 'reduce']]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: rm });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL); await p.addScriptTag({ content: AXE }); const seen = {};
    for (const st of STATES) {
      if (st === 'line') { await p.click('#startBtn'); await p.waitForTimeout(150); await p.evaluate(() => { sim.S.cards.c1 = 1; sim.S.cards.c2 = 1; sim.S.cards.c5 = 1; }); }
      else if (st === 'debrief') { await p.evaluate(() => { const d = document.getElementById('dlg'); if (d.open) d.close(); }); await p.waitForTimeout(100); await p.evaluate(() => sim.finish('chose')); await p.waitForTimeout(200); }
      else if (st !== 'intro') { await p.evaluate(s => { const d = document.getElementById('dlg'); if (d.open) d.close(); }, st); await p.waitForTimeout(80); await p.evaluate(s => sim.open(s), st); await p.waitForTimeout(150); }
      const r = await p.evaluate(async () => {
        const res = await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] });
        return res.violations.filter(v => ['critical', 'serious'].includes(v.impact)).map(v => v.id + ': ' + v.nodes.slice(0, 2).map(n => n.target.join(' ')).join(' | '));
      });
      r.forEach(x => { if (!seen[x]) { seen[x] = 1; total++; console.log(`FAIL ${w}${rm === 'reduce' ? ' reduced-motion' : ''} ${st}: ${x}`); } });
      const of = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
      if (of && !seen['of']) { seen['of'] = 1; total++; console.log(`FAIL ${w} ${st}: horizontal overflow`); }
    }
    if (errs.length) { total++; console.log(`FAIL ${w}: page errors ${JSON.stringify(errs)}`); }
    if (w === 320) { await p.screenshot({ path: 'simtools/mob-debrief.png' }); }
    await p.close();
  }
  console.log(`sim a11y gate: ${total} serious/critical issue(s)`);
  await b.close(); process.exit(total ? 1 : 0);
})();
