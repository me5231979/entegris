// Round trip for the VUCA live simulation: a strong run must end in outcome A, an idle run and an
// unapproved change in C, a stop-only run in B. Adapt the moves per simulation.
// Usage: node example-roundtrip-sim.js   (serve vuca/ on :8765 first)
const { chromium } = require('playwright');
const BASE = 'http://localhost:8765/sim/?fast=1';
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function page(b){ const p = await b.newPage({viewport:{width:1440,height:900}}); const errs=[]; p.on('pageerror', e=>errs.push(e.message)); p.on('console', m=>{ if(m.type()==='error' && !/net::|TUNNEL|404/.test(m.text())) errs.push(m.text()); }); await p.goto(BASE); await p.click('#startBtn'); await sleep(200); return [p, errs]; }
async function close(p){ await p.click('#dlgX'); await sleep(80); }
async function look(p, k){ await p.click(`.person[data-open="${k}"], .hs[data-open="${k}"]`); await sleep(120); await close(p); }
async function pick(p, name, i){ await p.check(`#dlgBody input[name="${name}"][value="${i}"]`); }
(async () => {
  const b = await chromium.launch(); const out = {};
  // strong run
  { const [p, errs] = await page(b);
    await p.click('[data-open="huddle"]'); await pick(p,'h1',1); await pick(p,'h2',2); await pick(p,'h3',0); await p.click('[data-act="go"]'); await sleep(150);
    out.huddleVideo = await p.$eval('#dlgBody video source', s => s.getAttribute('src')); await close(p);
    for (const k of ['dana','luis','keisha']) await look(p, k);
    for (const k of ['hmi','tag','wi']) { await p.click(`.hs[data-open="${k}"]`); await sleep(100); await close(p); }
    await p.click('[data-open="radio"]'); await p.click('[data-act="ok"]'); await sleep(100);
    await p.click('[data-open="diagnose"]'); for (const [i,k] of [[0,'v'],[1,'u'],[2,'c'],[3,'a']]) await p.check(`#dlgBody input[name="d-${i}"][value="${k}"]`); await p.click('[data-act="go"]'); await sleep(80); await p.click('#dlgX'); await sleep(80);
    await p.click('[data-open="sort"]'); const ids = await p.evaluate(()=>Object.keys(sim.S.cards));
    const K = {c1:'F',c2:'F',c3:'Q',c4:'F',c5:'A',c6:'F',c7:'Q',c8:'A',c9:'F'};
    for (const id of ids) await p.check(`#dlgBody input[name="s-${id}"][value="${K[id]}"]`);
    await p.click('[data-act="go"]'); await sleep(80); out.sortMsg = await p.textContent('#err'); await close(p);
    await p.click('[data-open="call"]'); await pick(p,'q1',1); await p.check('#dlgBody input[name="ev"][value="c2"]'); await p.check('#dlgBody input[name="ev"][value="c6"]'); await pick(p,'q3',2); await p.click('[data-act="go"]'); await sleep(100);
    out.priya = (await p.textContent('#dlgBody .reply')).slice(0,80); await close(p);
    await p.click('[data-open="revert"]'); await p.click('[data-act="go"]'); await sleep(100);
    await p.click('[data-open="update"]'); for (const [n,i] of [['u1',1],['u2',0],['u3',2],['u4',0],['u5',1]]) await pick(p,n,i); await p.click('[data-act="go"]'); await sleep(100); await close(p);
    await p.evaluate(()=>sim.advance(12)); await sleep(100);
    out.strongState = await p.evaluate(()=>({t:sim.S.t, escaped:sim.S.escaped, caught:sim.S.caught, checked:sim.S.checked, anx:Math.round(sim.S.anxPeak)}));
    await p.click('[data-open="end"]'); await p.click('[data-act="go"]'); await sleep(300);
    out.strong = await p.evaluate(()=>window.simResult && {o:simResult.outcome, total:simResult.scores.total, st:simResult.scores.st, ex:simResult.scores.ex, si:simResult.scores.si, te:simResult.scores.te, nn:simResult.scores.nn});
    out.debriefFocus = await p.evaluate(()=>document.activeElement && document.activeElement.id);
    await p.screenshot({path:'simtools/debrief.png'}); out.strongErrs = errs; await p.close(); }
  // idle run
  { const [p, errs] = await page(b); await p.evaluate(()=>sim.advance(60)); await sleep(400);
    out.idle = await p.evaluate(()=>window.simResult && {o:simResult.outcome, total:simResult.scores.total, escaped:sim.S.escaped, firstBad:sim.S.firstBadAt}); out.idleErrs = errs; await p.close(); }
  // violation run
  { const [p, errs] = await page(b); await p.click('#inspectBtn'); await p.click('[data-open="revert"]'); await p.click('[data-act="go"]'); await sleep(100);
    await p.evaluate(()=>sim.advance(60)); await sleep(400);
    out.viol = await p.evaluate(()=>window.simResult && {o:simResult.outcome, total:simResult.scores.total, v:sim.S.violation}); out.violErrs = errs; await p.close(); }
  // stop run
  { const [p, errs] = await page(b); await p.click('#stopBtn'); await p.click('[data-act="go"]'); await sleep(100);
    out.bodyStopped = await p.evaluate(()=>document.body.classList.contains('stopped'));
    await p.screenshot({path:'simtools/stopped.png'});
    await p.evaluate(()=>sim.advance(60)); await sleep(400);
    out.stop = await p.evaluate(()=>window.simResult && {o:simResult.outcome, total:simResult.scores.total}); out.stopErrs = errs; await p.close(); }
  // live clock check, normal speed
  { const p = await b.newPage({viewport:{width:1440,height:900}}); await p.goto('http://localhost:8765/sim/'); await sleep(300);
    await p.screenshot({path:'simtools/intro.png'});
    await p.click('#startBtn'); await sleep(1500); out.introVideo = await p.evaluate(()=>{ const v=document.querySelector('#intro video'); return v ? {t:v.currentTime.toFixed(1), paused:v.paused} : null; });
    await p.click('#startBtn'); await sleep(4000); out.clock = await p.textContent('#clock'); await p.screenshot({path:'simtools/live.png'}); await p.close(); }
  console.log(JSON.stringify(out, null, 1)); await b.close();
})();
