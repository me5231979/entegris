// Simulation usability checks, written after a first-time-learner walkthrough: the clock waits
// for the first move, the deadline is always on screen, the time parser reads the time still
// ahead, typed parts are judged strictly but short good answers land, the main button stays in
// reach, the Quality call explains what landed and what missed, and the phone layout holds.
// Usage: node example-usability-sim.js http://localhost:8765/vuca/sim/
const {chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8765/vuca/sim/';
let pass=0, fail=0;
function ok(c,msg){ if(c){pass++;} else {fail++; console.log('  FAIL '+msg);} }
async function start(b,q,vp){ const ctx=await b.newContext({viewport:vp||{width:1440,height:900},reducedMotion:'reduce'}); const p=await ctx.newPage(); p.errs=[]; p.on('pageerror',e=>p.errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')p.errs.push(m.text())}); await p.goto(URL+q,{waitUntil:'networkidle'}); await p.click('#startBtn'); await p.waitForTimeout(150); return p; }
const op=(p,k)=>p.click('.dock [data-open="'+k+'"]');
const close=async p=>{ if(await p.evaluate(()=>document.querySelector('#dlg').open)){ await p.click('#dlgX'); } await p.waitForTimeout(60); };
const act=(p,a)=>p.click('#dlg [data-act="'+a+'"]');
(async()=>{ const b=await chromium.launch();
 { // clock waits for the first move, then runs at 10 s per shift minute
  const p=await start(b,'?cause=heater&noevents=1');
  const t0=await p.evaluate(()=>window.sim.S.t); await p.waitForTimeout(2500);
  const t1=await p.evaluate(()=>window.sim.S.t); ok(t1===t0,'clock does not run before the first move '+(t1-t0));
  ok(/first move/.test(await p.textContent('#feedDue')),'feed chip says the clock starts with the first move: '+await p.textContent('#feedDue'));
  await op(p,'dana'); await close(p);
  const a=await p.evaluate(()=>window.sim.S.t); await p.waitForTimeout(3000); const c=await p.evaluate(()=>window.sim.S.t);
  ok(c-a>0.2 && c-a<0.45,'clock runs about 0.1 shift min per second after the first move: '+(c-a).toFixed(2));
  ok(/Huddle by 22:25/.test(await p.textContent('#feedDue')),'chip shows the huddle deadline: '+await p.textContent('#feedDue'));
  ok(await p.evaluate(()=>!document.querySelector('#goalsBox').open && /^Next: /.test(document.querySelector('#goalsNext').textContent)),'goals closed with a Next line: '+await p.textContent('#goalsNext'));
  // time parsing
  const pt=await p.evaluate(()=>{ const n=22*60+35, f=window.sim.parseTime; return [f('Quality aproved a fix at 22:30. Dont know yet if it works. I call you back at 22:50',n), f('We swapped the resin lot at 22:36 and I will call you at 22:50.',n+3), f('I come back 22:15',n), f('in 20 mins',n), f('it reads 12.06 now, back to you at 22.55',n), f('soon',n), f('by 2240',n), f('zone 2. 30 parts held',n)]; });
  ok(pt[0]===22*60+50,'a past time then a future time reads the future one: '+pt[0]); ok(pt[1]===22*60+50,'same, second sample: '+pt[1]);
  ok(pt[2]===22*60+15,'a past time alone is still returned as past'); ok(pt[3]===22*60+55,'in 20 mins'); ok(pt[4]===22*60+55,'12.06 is not read as the promise: '+pt[4]); ok(pt[5]===null,'soon is not a time'); ok(pt[6]===22*60+40,'by 2240'); ok(pt[7]===null,'a sentence break is not a time: '+pt[7]);
  // judge leniency
  const j=await p.evaluate(()=>window.sim.judge(['The average is climbing toward the limit.','not sure','quality','keep running','at quarter to eleven'],22*60+20).map(r=>r.ok+':'+r.why));
  ok(j[1].startsWith('false'),'"not sure" alone no longer lands: '+j[1]); ok(j[2].startsWith('false'),'one word "quality" no longer lands'); ok(j[3].startsWith('false'),'"keep running" no longer lands');
  ok(/in numbers, such as 22:35/.test(j[4]),'time message suggests numbers: '+j[4]);
  const j2=await p.evaluate(()=>window.sim.judge(['The average is climbing toward the limit.','We do not know the cause yet.','Quality first.','Keisha, measure every part.','22:40'],22*60+20).map(r=>r.ok));
  ok(j2.every(Boolean),'short good answers still land: '+j2);
  // huddle: stem alone does not count, notes box present, sticky row
  await op(p,'hmi'); await close(p); await op(p,'huddle');
  await p.click('#hb .mb-stem >> nth=0');
  ok(/^0 of 5/.test(await p.textContent('#hb-n')),'a stem alone is not counted as written: '+await p.textContent('#hb-n'));
  ok(await p.locator('#dlg .mynotes').count()===1,'notes are available inside the huddle window');
  const vis=await p.evaluate(()=>{ const r=document.querySelector('#dlg .btn-row.stick').getBoundingClientRect(); return r.bottom<=innerHeight+1 && r.top>0; });
  ok(vis,'the main huddle button is on screen without scrolling');
  ok(/For example 22:\d\d\./.test(await p.textContent('#hb-h4')),'time hint gives a live example: '+await p.textContent('#hb-h4'));
  const G=['The slot width average has been climbing and is at the control limit, still in spec.','We do not know the cause yet. The resin is one theory.','Quality comes first. Nothing out of spec goes in the bin.','Keisha, measure every part and hold anything over 12.10. I will call Quality.','You will hear from me in 8 minutes.'];
  for(let i=0;i<5;i++) await p.fill('#hb-'+i,G[i]); await act(p,'go'); await p.waitForTimeout(100);
  ok(await p.evaluate(()=>document.activeElement && document.activeElement.tagName==='H2' && document.querySelector('#dlg .dlg-in').scrollTop===0),'huddle result opens at its title');
  await close(p);
  // promise reminder 3 minutes before
  const pr=await p.evaluate(()=>window.sim.S.promise); 
  await p.evaluate(()=>{ const S=window.sim.S; window.sim.advance(S.promise-3-S.t+0.2); }); await p.waitForTimeout(100);
  ok(/Your update to the team is due at/.test(await p.textContent('#feedMsg')) && await p.locator('#feedAct').count()===1,'reminder with a button three minutes before the promised time: '+await p.textContent('#feedMsg'));
  ok(/Update due/.test(await p.textContent('#feedDue')),'chip shows the update deadline: '+await p.textContent('#feedDue'));
  // weak quality call: breakdown, tip, prefill
  await p.evaluate(()=>{window.sim.S.inspect=false;});
  await op(p,'call'); await p.fill('#ask','line 3 is drifting up since the new resin, what should i do?'); await p.check('#dlg input[name="own1"][value="me"]'); await p.check('#dlg input[name="own2"][value="me"]'); await act(p,'go'); await p.waitForTimeout(100);
  const rows=await p.evaluate(()=>[...document.querySelectorAll('#dlg .mb-res li')].map(l=>l.textContent));
  ok(rows.length===4,'quality call result has a four-part breakdown: '+rows.length); console.log('   ',rows.join(' | ').slice(0,420));
  ok(await p.locator('#dlg [data-act="again"]').count()===1 && await p.locator('#dlg [data-act="insp"]').count()===1,'offers Call again and Start measuring');
  await act(p,'insp'); ok(await p.evaluate(()=>window.sim.S.inspect===true),'measuring can be switched on from the call result');
  await act(p,'again'); await p.waitForTimeout(80);
  ok((await p.inputValue('#ask')).startsWith('line 3 is drifting'),'the call form keeps what was typed');
  await close(p);
  // amara status that was marked wrong
  await p.evaluate(()=>{ window.sim.open('amara'); }); await p.waitForTimeout(80);
  await p.fill('#am','Line 3 slot width was drifting up, zone 2 was runing hot. Quality aproved a fix at 22:30. Dont know yet if it works. No bad parts so far, we measure every part. I call you back at 22:58');
  await act(p,'go'); await p.waitForTimeout(80);
  ok(await p.textContent('#dlg h2')==='She can work with that.','the manager status from the walkthrough now lands: '+await p.textContent('#dlg h2'));
  await close(p);
  await p.evaluate(()=>window.sim.advance(60)); await p.waitForTimeout(400);
  const nx=await p.textContent('#debrief .next'); console.log('    next rep:', nx.slice(0,300));
  ok(/On your next shift/.test(nx),'debrief has an on-the-job line'); ok(/Gold 90/.test(await p.textContent('#debrief .bands')),'rating bands explained');
  ok(p.errs.length===0,'no console errors '+p.errs.join(' | ')); await p.context().close(); }
 { // phone
  const p=await start(b,'?cause=resin&noevents=1',{width:390,height:844});
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'phone: no sideways scroll');
  await op(p,'dana'); await close(p); await op(p,'huddle'); await p.waitForTimeout(80);
  ok(await p.evaluate(()=>getComputedStyle(document.querySelector('#hb-0')).fontSize)==='16px','phone: text fields are 16px, so iOS does not zoom'); await close(p);
  await p.evaluate(()=>scrollTo(0,600)); await p.waitForTimeout(100);
  ok(p.errs.length===0,'phone: no console errors'); await p.context().close(); }
 console.log(pass+' passed, '+fail+' failed'); await b.close(); process.exit(fail?1:0); })().catch(e=>{console.log('CRASH',e.message.slice(0,900)); process.exit(1)});
