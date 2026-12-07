// Mock-LMS test for a simulation SCORM package (1.2 and 2004).
// Setup: unzip the package into <dir>/pkg, copy lms12.html and lms2004.html into <dir>,
// serve <dir> on port 8766 (python3 -m http.server 8766), then: node sim-scorm-test.js
// Checks: a passing run, an idle (failing) run and a mid-run exit, for both API versions.
const { chromium } = require('playwright');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const BASE = 'http://localhost:8766/';
async function open(b, harness){ const p = await b.newPage({viewport:{width:1500,height:960}}); const errs=[]; p.on('pageerror', e=>errs.push(e.message));
  await p.goto(BASE+harness); await sleep(600); const f = p.frame({url:/pkg\/index\.html/}); await f.click('#startBtn'); await sleep(200); return [p,f,errs]; }
async function close(f){ await f.click('#dlgX'); await sleep(80); }
async function pick(f,n,i){ await f.check(`#dlgBody input[name="${n}"][value="${i}"]`); }
async function strong(f){
  await f.click('[data-open="huddle"]'); await pick(f,'h1',1); await pick(f,'h2',2); await pick(f,'h3',0); await f.click('[data-act="go"]'); await sleep(150); await close(f);
  for (const k of ['dana','luis','keisha']) { await f.click(`.person[data-open="${k}"], .hs[data-open="${k}"]`); await sleep(100); await close(f); }
  for (const k of ['hmi','tag','wi']) { await f.click(`.hs[data-open="${k}"]`); await sleep(100); await close(f); }
  await f.click('[data-open="radio"]'); await f.click('[data-act="ok"]'); await sleep(100);
  await f.click('[data-open="diagnose"]'); for (const [i,k] of [[0,'v'],[1,'u'],[2,'c'],[3,'a']]) await f.check(`#dlgBody input[name="d-${i}"][value="${k}"]`); await f.click('[data-act="go"]'); await sleep(80); await f.click('#dlgX'); await sleep(80);
    await f.click('[data-open="sort"]'); const ids = await f.evaluate(()=>Object.keys(sim.S.cards));
  const K={c1:'F',c2:'F',c3:'Q',c4:'F',c5:'A',c6:'F',c7:'Q',c8:'A',c9:'F'};
  for (const id of ids) await f.check(`#dlgBody input[name="s-${id}"][value="${K[id]}"]`);
  await f.click('[data-act="go"]'); await sleep(80); await close(f);
  await f.click('[data-open="call"]'); await pick(f,'q1',1); await f.check('#dlgBody input[name="ev"][value="c2"]'); await f.check('#dlgBody input[name="ev"][value="c6"]'); await pick(f,'q3',2); await f.click('[data-act="go"]'); await sleep(100); await close(f);
  await f.click('[data-open="revert"]'); await f.click('[data-act="go"]'); await sleep(100);
  await f.click('[data-open="update"]'); for (const [n,i] of [['u1',1],['u2',0],['u3',2],['u4',0],['u5',1]]) await pick(f,n,i); await f.click('[data-act="go"]'); await sleep(100); await close(f);
  await f.evaluate(()=>sim.advance(12)); await sleep(100);
  await f.click('[data-open="end"]'); await f.click('[data-act="go"]'); await sleep(400);
}
(async()=>{ const b = await chromium.launch(); const out={};
  for (const h of ['lms12.html','lms2004.html']) {
    { const [p,f,errs] = await open(b,h); await strong(f);
      out[h+' pass'] = await p.evaluate(()=>({data, last:calls.slice(-3), msg:msgs[msgs.length-1]}));
      out[h+' ui'] = await f.evaluate(()=>({inLms:document.documentElement.classList.contains('in-lms'), note:(document.querySelector('.lms-note')||{}).textContent, courseLinkShown: [...document.querySelectorAll('.course-link')].some(e=>e.offsetParent)}));
      out[h+' errs'] = errs; await p.close(); }
    { const [p,f,errs] = await open(b,h); await f.evaluate(()=>sim.advance(60)); await sleep(500);
      out[h+' idle'] = await p.evaluate(()=>({status:data['cmi.core.lesson_status']||data['cmi.success_status'], score:data['cmi.core.score.raw']||data['cmi.score.raw'], finished:calls.some(c=>c[0]==='finish')})); await p.close(); }
    { const [p,f] = await open(b,h); await sleep(300); await p.evaluate(()=>{document.getElementById('f').src='about:blank';}); await sleep(400);
      out[h+' leave'] = await p.evaluate(()=>({status:data['cmi.core.lesson_status']||data['cmi.completion_status'], exit:data['cmi.core.exit']||data['cmi.exit'], finished:calls.some(c=>c[0]==='finish'), time:data['cmi.core.session_time']||data['cmi.session_time']})); await p.close(); }
  }
  console.log(JSON.stringify(out,null,1)); await b.close(); })();
