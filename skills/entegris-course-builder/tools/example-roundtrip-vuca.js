const { chromium } = require('playwright');
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport:{width:1440,height:900} });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type()==='error') errs.push(m.text()); });
  // cold URL routing
  await p.goto('http://localhost:8765/#p/respond/3'); await p.waitForTimeout(300);
  let cur = await p.evaluate(() => coursePager.current());
  ok(cur.key === 'respond', 'cold URL lands on respond, index ' + cur.index);
  await p.goto('http://localhost:8765/#apply'); await p.waitForTimeout(300);
  ok((await p.evaluate(() => coursePager.current().key)) === 'apply', 'cold #apply anchor');
  await p.evaluate(() => localStorage.clear()); await p.goto('http://localhost:8765/'); await p.reload(); await p.waitForTimeout(300);
  ok(await p.locator('#bbDone').isHidden(), 'bar Mark done hidden on cover');
  ok((await p.evaluate(() => coursePager.current().key)) === 'cover', 'first page is the cover');
  ok((await p.locator('.cover-title .ch').count()) > 20, 'cover headline split into letters');
  ok((await p.locator('h1').count()) === 1 && (await p.locator('h1 .sr').textContent()) === 'Lead when the plan changes.', 'single h1 with full accessible text');
  ok(!(await p.evaluate(() => document.getElementById('coverVideo').paused)), 'cover video plays');
  await p.click('#coverPause'); ok(await p.evaluate(() => document.getElementById('coverVideo').paused) && (await p.locator('#coverPause').getAttribute('aria-pressed')) === 'true', 'pause motion works');
  await p.click('#coverPause');
  await p.click('.btn-cover'); await p.waitForTimeout(200); ok((await p.evaluate(() => coursePager.current().key)) === 'home', 'Begin goes to welcome');
  ok(await p.evaluate(() => document.getElementById('coverVideo').paused), 'video pauses off the cover');
  const go = async key => { await p.evaluate(k => coursePager.goToKey(k), key); await p.waitForTimeout(150); };
  const goEl = async sel => { await p.evaluate(s => coursePager.goToEl(document.querySelector(s)), sel); await p.waitForTimeout(150); };
  // flip card
  await go('why'); const f = p.locator('#why .flip-btn').first(); await f.click();
  ok(await f.getAttribute('aria-expanded') === 'true', 'flip card expands');
  await f.press('Enter'); ok(await f.getAttribute('aria-expanded') === 'false', 'flip card toggles by keyboard');
  // island game
  await goEl('#isle');
  const first = await p.locator('#isleList li .st').first().textContent();
  await p.locator('#isleList li').nth(0).locator('select.rk').selectOption('2');
  ok((await p.locator('#isleList li .st').nth(1).textContent()) === first, 'island move down');
  ok(await p.evaluate(() => document.activeElement.classList.contains('rk')), 'focus stays on moved control');
  ok((await p.locator('#isleLive').textContent()).includes('number 2'), 'island move announced');
  ok(await p.evaluate(() => { const v = [...document.querySelectorAll('#isleList select.rk')].map(s => s.value); return new Set(v).size === v.length; }), 'island numbers stay unique');
  await p.click('#isleNext2');
  ok(await p.evaluate(() => document.activeElement.id === 'isleTitle'), 'bottom lock-in moves focus to the news');
  for (let r = 0; r < 4; r++) { await p.locator("#isleList li").nth(11 - r).locator("select.rk").selectOption(String(11 - r)); await p.click(r % 2 ? '#isleNext' : '#isleNext2'); }
  ok(await p.locator('#isleNext').isDisabled(), 'island game completes');
  ok((await p.locator('#isleSummary').textContent()).includes('biggest mover'), 'island summary');
  // drills
  const drill = p.locator('[data-drill]').nth(1); await goEl('[data-drill][data-target]');
  const items = drill.locator('.drill-item'); const n = await items.count();
  for (let i = 0; i < n; i++) { const a = await items.nth(i).getAttribute('data-answer'); await items.nth(i).locator(`button[data-v="${a}"]`).click(); }
  ok((await drill.locator('.drill-score').textContent()).includes('8 of 8 correct'), 'sort drill score: ' + await drill.locator('.drill-score').textContent());
  await items.nth(0).locator('button[data-v="u"]').click();
  ok((await items.nth(0).locator('.fb').textContent()).startsWith('Not quite'), 'wrong answer feedback in words');
  ok((await drill.locator('.drill-score').textContent()).includes('target is 7') === false, 'score 7/8 still meets target');
  // pick
  const pk = p.locator('[data-pick]').first(); await goEl('[data-pick]');
  await pk.locator('button[data-ok]').click(); ok((await pk.locator('.fb').textContent()).startsWith('Best choice'), 'pick correct');
  // self assessment
  await go('self');
  ok(await p.locator('#saShow').isDisabled(), 'profile locked until rated');
  for (const [k, v] of [['v',4],['u',2],['c',3],['a',5]]) await p.locator(`input[name="sa-${k}"][value="${v}"]`).locator('xpath=..').click();
  await p.click('#saShow');
  const sa = await p.locator('#saOut').textContent();
  ok(sa.includes('Strongest:') && sa.includes('Ambiguity') && sa.includes('Uncertainty'), 'self-assessment profile');
  // scenario tabs
  await go('investigate');
  await p.locator('#tab-s1').focus(); await p.keyboard.press('ArrowRight');
  ok(await p.locator('#tab-s2').getAttribute('aria-selected') === 'true' && await p.locator('#tp-s2').isVisible(), 'tabs arrow key');
  ok((await p.evaluate(() => coursePager.current().key)) === 'investigate', 'arrow on tab does not turn page');
  await p.locator('#tp-s2 [data-diag-check]').click();
  ok((await p.locator('#tp-s2 > .fb').textContent()).includes('Tick at least one'), 'diagnosis requires a tick');
  await p.locator('#tp-s2 input[value="u"]').check(); await p.locator('#tp-s2 input[value="c"]').check(); await p.locator('#tp-s2 [data-diag-check]').click();
  ok((await p.locator('#tp-s2 > .fb').textContent()).includes('Good diagnosis') && await p.locator('#tp-s2 .reveal-box').isVisible(), 'diagnosis feedback + reveal');
  // FAQ columns
  const fq = p.locator('#faqCols').locator('xpath=preceding-sibling::*[1]'); await goEl('#faqCols');
  const fi = fq.locator('.drill-item');
  await fi.nth(0).locator('button[data-v="f"]').click(); await fi.nth(1).locator('button[data-v="a"]').click();
  ok((await p.locator('#faqCols ul[data-col="f"] li').count()) === 1 && (await p.locator('#faqCols ul[data-col="a"] li').count()) === 1, 'FAQ columns mirror sort');
  // sequencer
  await goEl('[data-seq]'); const seq = p.locator('[data-seq]');
  const order = ['q','s','m','r','v','d'];
  for (let t = 0; t < order.length; t++) {
    for (let guard = 0; guard < 8; guard++) {
      const keys = await seq.locator('li').evaluateAll(ls => ls.map(l => l.dataset.k));
      const at = keys.indexOf(order[t]); if (at === t) break;
      await seq.locator(`li[data-k="${order[t]}"] select.rk`).selectOption(String(t + 1));
    }
  }
  await seq.locator('[data-seq-check]').click();
  ok((await seq.locator(':scope > .fb').textContent()).startsWith('Correct'), 'sequencer correct order');
  // message builder
  await goEl('#msg');
  for (const k of ['known','unknown','priority','next','update']) await p.fill(`[data-msg="${k}"]`, 'Line two is drifting, ' + k);
  ok((await p.locator('#msgCheck li.ok').count()) === 5, 'message checklist 5/5');
  ok((await p.locator('#msgPreview').textContent()).startsWith('Here’s where we are.'), 'message preview');
  await p.click('#msgExample'); ok(await p.locator('#msgEx').isVisible(), 'example toggles');
  // quiz
  await go('quiz'); await p.click('#quizSubmit').catch(()=>{});
  await goEl('#quizSubmit'); await p.click('#quizSubmit');
  ok((await p.locator('#quizHint').textContent()).includes('10 left'), 'quiz requires all ten');
  const qs = p.locator('fieldset.qz'); const qn = await qs.count();
  for (let i = 0; i < qn; i++) { await p.evaluate(i => coursePager.goToEl(document.querySelectorAll("fieldset.qz")[i]), i); const okv = await qs.nth(i).getAttribute('data-ok'); const v = i === 0 ? (okv === 'a' ? 'b' : 'a') : okv; await qs.nth(i).locator(`input[value="${v}"]`).locator("xpath=..").click(); }
  await goEl('#quizSubmit'); await p.click('#quizSubmit'); await p.waitForTimeout(200);
  ok((await p.locator('#quizScore').textContent()).includes('9/10'), 'quiz scores 9/10');
  ok(await p.evaluate(() => document.activeElement.id) === 'quizScore', 'focus moves to score');
  await p.locator('#rating input[value="5"]').locator('xpath=..').click();
  // progress
  await goEl('.mark-done[data-done="name"]'); await p.locator('.mark-done[data-done="name"]').click();
  ok((await p.locator('#progCount').textContent()) === '1/9', 'progress 1/9 after marking');
  ok(await p.locator('#bbDone').isVisible() && await p.locator('#bbDone').getAttribute('aria-pressed') === 'true', 'bar Mark done reflects state');
  await p.reload(); await p.waitForTimeout(300);
  ok((await p.locator('#progCount').textContent()) === '1/9', 'progress persists on reload');
  ok((await p.evaluate(() => coursePager.current().key)) === 'name', 'page persists on reload');
  const keys = await p.evaluate(() => Object.keys(localStorage)); ok(keys.every(k => k.startsWith('vuca-')) && keys.length === 2, 'storage keys: ' + keys);
  await goEl('#progReset'); await p.click('#progReset');
  ok((await p.locator('#progCount').textContent()) === '0/9', 'progress resets');
  // print summary
  await goEl('[data-plan="8"]'); await p.fill('[data-plan="8"]', 'Run a 5-minute huddle at shift start.');
  await p.evaluate(() => { window.print = () => {}; }); await p.locator('#nextstep .print-btn').click();
  ok((await p.locator('#printSummary').textContent()).includes('Run a 5-minute huddle'), 'print summary includes plan');
  // menu escape
  await p.setViewportSize({width:390,height:844}); await p.waitForTimeout(200);
  await p.click('#menuBtn'); ok(await p.evaluate(() => document.body.classList.contains('menu-open')), 'mobile menu opens');
  await p.keyboard.press('Escape'); ok(await p.evaluate(() => !document.body.classList.contains('menu-open') && document.activeElement.id === 'menuBtn'), 'Escape closes menu, focus returns');
  ok(errs.length === 0, 'console clean ' + JSON.stringify(errs));
  await b.close();
})();
