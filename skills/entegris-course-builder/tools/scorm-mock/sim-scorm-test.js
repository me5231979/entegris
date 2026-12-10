// Mock-LMS test for a simulation SCORM package (1.2 and 2004).
// Setup: unzip the package into <dir>/pkg, copy lms12.html and lms2004.html into <dir>,
// serve <dir> on port 8766 (python3 -m http.server 8766), then: node sim-scorm-test.js
// Checks: a passing run, an idle (failing) run and a mid-run exit, for both API versions.
const { chromium } = require('playwright');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const BASE = 'http://localhost:8766/';
async function open(b, harness){ const p = await b.newPage({viewport:{width:1500,height:960}, reducedMotion:'reduce'}); const errs=[]; p.on('pageerror', e=>errs.push(e.message));
  await p.goto(BASE+harness); await sleep(600); const f = p.frame({url:/pkg\/index\.html/}); await f.click('#startBtn'); await sleep(200); return [p,f,errs]; }
async function close(f){ if(await f.evaluate(()=>document.querySelector('#dlg').open)) await f.click('#dlgX'); await sleep(80); }
const op = (f,k) => f.click('.dock [data-open="'+k+'"]');
const act = (f,a) => f.click('#dlg [data-act="'+a+'"]');
// answer a quiz dialog: submit once, read the corrections, fix, submit again
async function quiz(f,key){
  await op(f,key);
  const names = await f.evaluate(()=>[...new Set([...document.querySelectorAll('#dlg input[type=radio]')].map(i=>i.name))]);
  for (const n of names) await f.check('#dlg input[name="'+n+'"] >> nth=0');
  await act(f,'go');
  const rows = await f.evaluate(()=>[...document.querySelectorAll('#dlg .sortrow')].map(r=>({name:r.querySelector('input').name, fb:r.querySelector('.fbk').textContent, labels:[...r.querySelectorAll('label')].map(l=>l.textContent.trim().toLowerCase())})));
  for (const r of rows){ const m = r.fb.match(/^Not quite: it is (?:an? )?([a-z]+)/); if(m) await f.check('#dlg input[name="'+r.name+'"] >> nth='+r.labels.indexOf(m[1])); }
  await act(f,'go'); await close(f);
}
async function strong(f){
  for (const k of ['dana','luis','keisha','hmi','tag','wi','radio']) { await op(f,k); await sleep(60); await close(f); }
  await quiz(f,'diagnose'); await quiz(f,'sort');
  await op(f,'huddle');
  const H = ['The slot width average has been climbing and is at the control limit, still in spec.','We do not know the cause yet.','Quality comes first. Nothing out of spec goes in the bin.','Measure every part and hold anything over 12.10. I will call Quality.','You will hear from me at 22:40.'];
  for (let i=0;i<5;i++) await f.fill('#hb-'+i, H[i]);
  await act(f,'go'); await sleep(100); await close(f);
  await op(f,'call'); await f.fill('#ask','Can we make the change in the work instruction and keep running while we measure every part?');
  for (const id of ['c2','c1','c4']) await f.check('#dlg input[name="ev"][value="'+id+'"]');
  await f.check('#dlg input[name="own1"][value="q"]'); await f.check('#dlg input[name="own2"][value="me"]');
  await act(f,'go'); await sleep(100); await act(f,'fix'); await sleep(100); await act(f,'go'); await sleep(100);
  await f.evaluate(()=>sim.advance(1));
  await op(f,'update');
  const U = ['The change is made and the averages are coming down.','We do not know yet if it holds for five averages.','Quality still comes first.','Keep measuring every part until I say stop.','Next update at 22:55.'];
  for (let i=0;i<5;i++) await f.fill('#ub-'+i, U[i]);
  await act(f,'go'); await sleep(100); await close(f);
  await f.evaluate(()=>sim.advance(14)); await sleep(100);
  await op(f,'end'); await act(f,'go'); await sleep(400);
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
