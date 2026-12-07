// Accessibility gate: axe-core on every book page at 1440x900, at 320x640, and at 1440x900
// with reduced motion; plus a horizontal-overflow check. Blocks publish on any serious or
// critical violation.
// Usage: node a11y-audit.js http://localhost:8765/
// Needs: playwright (preinstalled in cloud sessions) and axe-core (npm i axe-core@4).
const { chromium } = require('playwright');
const fs = require('fs');
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const URL = process.argv[2] || 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(); let total = 0;
  for (const [w, h, rm] of [[1440, 900, 'no-preference'], [320, 640, 'no-preference'], [1440, 900, 'reduce']]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: rm });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL); await p.addScriptTag({ content: AXE });
    const n = await p.evaluate(() => window.coursePager ? window.coursePager.count : 1); const seen = {};
    for (let i = 0; i < n; i++) {
      await p.evaluate(i => window.coursePager && window.coursePager.go(i), i);
      await p.waitForTimeout(i === 0 ? 2600 : 420); // let the cover entrance finish
      const r = await p.evaluate(async () => {
        const root = document.querySelector('.page.cur') || document;
        const res = await axe.run(root, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] });
        return res.violations.filter(v => ['critical', 'serious'].includes(v.impact))
          .map(v => v.id + ': ' + v.nodes.slice(0, 2).map(n => n.target.join(' ')).join(' | '));
      });
      r.forEach(x => { if (!seen[x]) { seen[x] = 1; total++; console.log(`FAIL ${w}${rm === 'reduce' ? ' reduced-motion' : ''} page ${i + 1}: ${x}`); } });
    }
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1 ||
      [...document.querySelectorAll('.page')].some(pg => pg.scrollWidth > pg.clientWidth + 1));
    if (overflow) { total++; console.log(`FAIL ${w}: horizontal overflow`); }
    if (errs.length) { total++; console.log(`FAIL ${w}: page errors ${JSON.stringify(errs)}`); }
    await p.close();
  }
  console.log(`a11y gate: ${total} serious/critical issue(s)`);
  await b.close(); process.exit(total ? 1 : 0);
})();
