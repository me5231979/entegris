// Simulation round trip: the typed-message judge and time parser, an ideal run for each of the
// three causes (outcome A, 90+), an unapproved wrong change (C), an idle shift with the timed
// interruptions (C), and the result message an embedding page receives.
// Usage: node example-roundtrip-sim.js http://localhost:8765/vuca/sim/
const {chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8765/vuca/sim/';
let pass=0, fail=0; const fails=[];
function ok(c,msg){ if(c){pass++;} else {fail++; fails.push(msg); console.log('  FAIL '+msg);} }
async function start(b, q, vp){
  const ctx=await b.newContext({viewport:vp||{width:1440,height:900}, reducedMotion:'reduce'});
  const p=await ctx.newPage(); p.errs=[];
  p.on('pageerror',e=>p.errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')p.errs.push(m.text())});
  await p.goto(URL+q,{waitUntil:'networkidle'});
  await p.click('#startBtn'); await p.waitForTimeout(150);
  return p;
}
const op=(p,k)=>p.click('.dock [data-open="'+k+'"]');
const close=async p=>{ if(await p.evaluate(()=>document.querySelector('#dlg').open)){ await p.click('#dlgX'); } await p.waitForTimeout(60); };
const act=(p,a)=>p.click('#dlg [data-act="'+a+'"]');
async function gather(p){ for(const k of ['dana','luis','keisha','hmi','tag','wi','radio']){ await op(p,k); await p.waitForTimeout(60); await close(p);} }
async function quiz(p, key, prefix){
  await op(p,key);
  // first pass: pick the first option everywhere, read the corrections, then fix
  const names=await p.evaluate(pre=>[...new Set([...document.querySelectorAll('#dlg input[type=radio]')].map(i=>i.name))],prefix);
  for(const n of names){ await p.check('#dlg input[name="'+n+'"] >> nth=0'); }
  await act(p,'go');
  const fix=await p.evaluate(()=>[...document.querySelectorAll('#dlg .sortrow')].map(r=>({name:r.querySelector('input').name, fb:r.querySelector('.fbk').textContent, labels:[...r.querySelectorAll('label')].map(l=>l.textContent.trim())})));
  for(const r of fix){ const m=r.fb.match(/^Not quite: it is (?:an? )?([a-z]+)/); if(m){ const idx=r.labels.findIndex(l=>l.toLowerCase()===m[1]); if(idx<0) throw new Error('no label for '+m[1]+' in '+r.labels); await p.check('#dlg input[name="'+r.name+'"] >> nth='+idx); } }
  await act(p,'go');
  const st=await p.textContent('#dlg #err'); await close(p); return st;
}
const GOOD=['The slot width average has been climbing and is at the control limit, still in spec.','We do not know the cause yet. The resin is one theory.','Quality comes first. Nothing out of spec goes in the bin.','Keisha, measure every part and hold anything over 12.10. I will call Quality.','You will hear from me at 22:40.'];
async function fill(p, id, arr){ for(let i=0;i<arr.length;i++){ if(arr[i]!==null) await p.fill('#'+id+'-'+i, arr[i]); } }
async function idealRun(b, cause){
  console.log('ideal run: '+cause);
  const p=await start(b,'?noevents=1&cause='+cause);
  ok(await p.evaluate(()=>window.sim.cause)===cause, cause+': cause param honoured');
  await gather(p);
  ok(await p.textContent('#notesN')==='9 of 9', cause+': nine notes after talking to everyone, got '+await p.textContent('#notesN'));
  const d=await quiz(p,'diagnose'); ok(/4 of 4 right/.test(d), cause+': diagnose reaches 4 of 4 ('+d.slice(0,40)+')');
  const s=await quiz(p,'sort'); ok(/9 of 9 right/.test(s), cause+': sort reaches 9 of 9 ('+s.slice(0,40)+')');
  await op(p,'huddle'); await fill(p,'hb',GOOD); 
  ok(await p.textContent('#hb-n')==='5 of 5 written', cause+': builder counts 5 written');
  await act(p,'go'); await p.waitForTimeout(80);
  const hh=await p.textContent('#dlg h2'); ok(hh==='The team settles.', cause+': 5 of 5 huddle heading, got "'+hh+'"');
  ok(await p.evaluate(()=>window.sim.S.inspect===true), cause+': "measure every part" in the huddle turns inspection on');
  ok(await p.evaluate(()=>window.sim.S.promise===22*60+40), cause+': promise set to 22:40');
  await close(p);
  await op(p,'call'); await p.fill('#ask','Can we make the change in the work instruction and keep running while we measure every part?');
  await p.check('#dlg input[name="ev"][value="c2"]'); await p.check('#dlg input[name="ev"][value="c1"]'); await p.check('#dlg input[name="ev"][value="c4"]');
  const dis=await p.evaluate(()=>[...document.querySelectorAll('#dlg input[name="ev"]')].filter(i=>i.disabled).length); ok(dis===6, cause+': other notes disabled after three chosen, got '+dis);
  await p.check('#dlg input[name="own1"][value="q"]'); await p.check('#dlg input[name="own2"][value="me"]');
  await act(p,'go'); await p.waitForTimeout(80);
  ok(await p.textContent('#dlg h2')==='Priya says yes.', cause+': Quality approves');
  await act(p,'fix'); await p.waitForTimeout(80); await act(p,'go'); await p.waitForTimeout(80);
  ok(await p.evaluate(()=>window.sim.S.reverted===true), cause+': approved change made');
  await p.evaluate(()=>window.sim.advance(1));
  await op(p,'update'); await p.waitForTimeout(60);
  await fill(p,'ub',['The change is made and the last averages are coming down.','We do not know yet if it holds for five averages.','Quality still comes first, nothing over 12.10 goes in the bin.','Keep measuring every part until I say stop.','Next update at 22:55.']);
  await act(p,'go'); await p.waitForTimeout(80); 
  ok(await p.evaluate(()=>window.sim.S.kept===true), cause+': update before the promised time counts as kept');
  await close(p);
  await p.evaluate(()=>window.sim.advance(14));
  await op(p,'end'); await act(p,'go'); await p.waitForTimeout(300);
  const r=await p.evaluate(()=>({open:document.querySelector('#debrief').open, h:document.querySelector('#debrief h2').textContent, total:window.sim.scores().total, sc:window.sim.scores(), esc:window.sim.S.escaped, txt:document.querySelector('#dbBody').innerText}));
  ok(r.open && r.h==='Line 3 is back in control.', cause+': outcome A heading, got "'+r.h+'"');
  ok(r.total>=90, cause+': ideal run scores 90+, got '+r.total+' '+JSON.stringify([r.sc.st,r.sc.ex,r.sc.si,r.sc.te,r.sc.nn]));
  ok(/gold/i.test(r.txt), cause+': Gold rating shown');
  ok(r.esc===0, cause+': no out-of-spec parts in the bin');
  ok(p.errs.length===0, cause+': no console errors '+p.errs.join(' | '));
  await p.context().close();
}
(async()=>{const b=await chromium.launch();
// ---- unit checks on the judge and the time parser
{ const p=await start(b,'?noevents=1&cause=pressure');
  const J=(t,now)=>p.evaluate(([t,now])=>window.sim.judge(t,now).map(r=>r.ok?'ok':r.code),[t,now||22*60+14]);
  ok((await J(GOOD)).join()==='ok,ok,ok,ok,ok','judge: a good message lands 5 of 5: '+await J(GOOD));
  ok((await J(['','','','','']))+''==='empty,empty,empty,empty,empty','judge: empty parts');
  ok((await J(['It is definitely the resin lot.','','','','']))[0]==='sure','judge: certain cause in part 1 is rejected');
  ok((await J(['It is the new resin.','','','','']))[0]==='sure','judge: claim of cause in part 1 is rejected');
  ok((await J(['We are in trouble, this is a disaster.','','','','']))[0]==='panic','judge: panic');
  ok((await J(['It is fine, nothing to worry about.','','','','']))[0]==='shrug','judge: shrug');
  ok((await J(['The readings are rising toward the limit.','I am not sure what is causing it.','','','']))[1]==='ok','judge: "not sure" counts as honest doubt');
  ok((await J(['x','It is the resin lot.','','','']))[1]==='sure','judge: cause stated as fact in part 2');
  ok((await J(['x','x','Whatever it takes, the order comes first.','','']))[2]==='grab','judge: cut-corners priority');
  ok((await J(['x','x','Safety and quality come first.','','']))[2]==='ok','judge: safety and quality priority');
  ok((await J(['x','x','x','Good luck everyone.','']))[3]==='thin','judge: no action');
  ok((await J(['x','x','x','x','I will be back soon.']))[4]==='thin','judge: "soon" is not a time');
  ok((await J(['x','x','x','x','Back at 22:05.']))[4]==='thin','judge: time in the past');
  ok((await J(['x','x','x','x','Back in 15 minutes.']))[4]==='ok','judge: "in 15 minutes"');
  ok((await J(['x','x','x','x','Update in ten minutes.']))[4]==='ok','judge: number word');
  ok((await J(['x','x','x','x','I will update you at 10:40.']))[4]==='ok','judge: 10:40 read as 22:40');
  ok((await J(['x','x','x','x','At 23:30.']))[4]==='thin','judge: after shift end');
  const T=(t)=>p.evaluate(t=>window.sim.parseTime(t,22*60+14),t);
  ok(await T('at 22:40')===1360,'time: 22:40'); ok(await T('2240')===1360,'time: 2240'); ok(await T('22.40')===1360,'time: 22.40');
  ok(await T('half an hour')===22*60+44,'time: half an hour'); ok(await T('later')===null,'time: none');
  ok(await T('we have 4 parts and I will be back at 22:45')===1365,'time: ignores other numbers');
  // stems: start-it-for-me then nothing else typed must count as empty
  await op(p,'huddle'); await p.click('#hb .mb-stem >> nth=0'); const v0=await p.inputValue('#hb-0'); ok(v0.length>3,'stem: "Start it for me" writes a sentence opener: "'+v0+'"');
  ok((await p.evaluate(v=>window.sim.judge([v,'','','',''],1334)[0].code,v0))==='empty','stem alone counts as nothing said');
  await act(p,'go'); ok(/at least two/.test(await p.textContent('#dlg #err')),'huddle refuses fewer than two parts');
  await close(p); ok(await p.evaluate(()=>!window.sim.S.huddle),'cancelled huddle is not recorded');
  await p.context().close(); }
for(const c of ['pressure','heater','resin']) await idealRun(b,c);
// ---- outcome C: unapproved, wrong change
{ console.log('bad run'); const p=await start(b,'?noevents=1&cause=heater');
  await op(p,'fix'); await act(p,'any'); await p.click('#dlg [data-w="pressure"]'); await p.waitForTimeout(80);
  ok(await p.evaluate(()=>window.sim.S.violation && window.sim.S.wrong==='pressure' && !window.sim.S.reverted),'bad: wrong unapproved change is a violation and does not stop the drift');
  await p.evaluate(()=>window.sim.advance(50)); await p.waitForTimeout(400);
  const r=await p.evaluate(()=>({open:document.querySelector('#debrief').open, h:document.querySelector('#debrief h2')&&document.querySelector('#debrief h2').textContent, sc:window.sim.scores(), txt:document.querySelector('#dbBody').innerText}));
  ok(r.open,'bad: shift ends by itself at 23:00'); ok(r.h==='Quality puts the night on hold.','bad: outcome C heading, got '+r.h); ok(r.sc.nn===0,'bad: protect score is 0'); ok(/on hold/i.test(r.txt),'bad: rating On hold');
  ok(/Run it again/.test(r.txt),'bad: replay offered');
  ok(p.errs.length===0,'bad: no console errors '+p.errs.join(' | ')); await p.context().close(); }
// ---- outcome B + timed events
{ console.log('events run'); const p=await start(b,'?cause=resin');
  await p.evaluate(()=>window.sim.advance(10.5)); await p.waitForTimeout(200);
  ok(/Keisha: Nobody has told us anything/.test(await p.textContent('#feedMsg')),'events: Keisha nudges at 22:20 with no huddle: '+await p.textContent('#feedMsg'));
  await p.evaluate(()=>window.sim.advance(10)); await p.waitForTimeout(500);
  ok(await p.evaluate(()=>document.querySelector('#dlg').open && /production manager/.test(document.querySelector('#dlg h2').textContent)),'events: Amara calls at 22:30');
  await p.fill('#am','Yes, the order is safe, no problem.'); await act(p,'go'); await p.waitForTimeout(80);
  ok(await p.textContent('#dlg h2')==='You promised more than you know.','events: overpromise detected');
  await close(p);
  ok(await p.evaluate(()=>window.sim.S.amara.over===true),'events: overpromise recorded');
  await p.evaluate(()=>window.sim.advance(31)); await p.waitForTimeout(400);
  const r=await p.evaluate(()=>({open:document.querySelector('#debrief').open, h:document.querySelector('#debrief h2').textContent, esc:window.sim.S.escaped}));
  ok(r.open,'events: ends at 23:00'); console.log('  outcome heading:', r.h, 'escaped', r.esc);
  ok(p.errs.length===0,'events: no console errors '+p.errs.join(' | ')); await p.context().close(); }
// ---- embed: result message reaches the parent
{ console.log('embed'); const ctx=await b.newContext({reducedMotion:'reduce'}); const p=await ctx.newPage();
  await p.setContent('<iframe id="f" src="'+URL+'?embed=1&noevents=1&cause=pressure" style="width:1200px;height:800px"></iframe><script>window.got=[];addEventListener("message",e=>got.push(e.data))</script>');
  const f=p.frameLocator('#f'); await f.locator('#startBtn').click(); await p.waitForTimeout(200);
  await p.frames()[1].evaluate(()=>{window.sim.advance(50)}); await p.waitForTimeout(500);
  const got=await p.evaluate(()=>window.got); const m=got.find(g=>g&&g.type==='vuca-sim-result');
  ok(!!m && ['A','B','C'].includes(m.outcome) && typeof m.score==='number' && m.scores && ['stabilize','explore','simplify','test','nonNegotiables'].every(k=>typeof m.scores[k]==='number'),'embed: result message has outcome, score and five scores: '+JSON.stringify(m));
  await ctx.close(); }
console.log('\n'+pass+' passed, '+fail+' failed'); if(fail) console.log(fails.join('\n'));
await b.close(); process.exit(fail?1:0);})().catch(e=>{console.log('CRASH',e.message.slice(0,1500)); process.exit(1)});
