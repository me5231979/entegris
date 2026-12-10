// Simulation accessibility gate: axe-core in every state of the sim (intro, intro film, the
// line, each dialog, typed-message results, the timed interruptions, the debrief), at 1440x900,
// at 320x640 and at 1440x900 with reduced motion; plus a horizontal-overflow check.
// Usage: node sim-a11y-audit.js http://localhost:8765/vuca/sim/
// Needs: playwright (preinstalled in cloud sessions) and axe-core (npm i axe-core@4).
const {chromium}=require('playwright'); const fs=require('fs');
const AXE=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
const URL=(process.argv[2]||'http://localhost:8765/vuca/sim/')+'?noevents=1&cause=pressure';
(async()=>{const b=await chromium.launch(); let total=0; const seen={};
for(const [w,h,rm] of [[1440,900,'no-preference'],[320,640,'no-preference'],[1440,900,'reduce']]){
  const p=await b.newPage({viewport:{width:w,height:h},reducedMotion:rm}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL,{waitUntil:'networkidle'}); await p.addScriptTag({content:AXE});
  const run=async(label)=>{ await p.waitForTimeout(350); const r=await p.evaluate(async()=>{const res=await axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}); return res.violations.filter(v=>['critical','serious'].includes(v.impact)).map(v=>v.id+': '+v.nodes.slice(0,3).map(n=>n.target.join(' ')+' {'+(n.any[0]&&n.any[0].message||'').slice(0,110)+'}').join(' | '));});
    r.forEach(x=>{const k=label+x; if(!seen[k]){seen[k]=1; total++; console.log(`FAIL ${w}${rm==='reduce'?' rm':''} [${label}] ${x}`);}});
    const ov=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1); if(ov){total++; console.log(`FAIL ${w} [${label}] horizontal overflow`);} };
  await run('intro');
  await p.click('#startBtn'); if(rm!=='reduce'){ await p.waitForTimeout(700); await run('intro film'); await p.click('#startBtn'); }
  await run('line');
  const dlg=async(k,label,pre)=>{ await p.click('.dock [data-open="'+k+'"]'); if(pre) await pre(); await run(label||k); if(await p.evaluate(()=>document.querySelector('#dlg').open)) await p.click('#dlgX'); };
  for(const k of ['dana','luis','keisha','hmi','tag','wi','radio']) await dlg(k);
  await dlg('diagnose'); await dlg('sort'); await dlg('huddle');
  await dlg('huddle','huddle result',async()=>{ await p.fill('#hb-0','The average is climbing toward the limit.'); await p.fill('#hb-4','soon'); await p.click('#dlg [data-act="go"]'); });
  await dlg('update'); await dlg('call'); await dlg('fix'); await dlg('stop');
  await dlg('call','call result',async()=>{ await p.fill('#ask','Can you come and take a look?'); await p.check('#dlg input[name="own1"][value="q"]'); await p.check('#dlg input[name="own2"][value="me"]'); await p.click('#dlg [data-act="go"]'); });
  await p.evaluate(()=>window.sim.open('amara')); await run('amara'); await p.click('#dlgX');
  await p.evaluate(()=>window.sim.open('argue')); await run('argue'); await p.click('#dlgX');
  await p.click('#helpBtn'); await run('help'); await p.click('#dlgX');
  await p.evaluate(()=>window.sim.finish('chose')); await run('debrief');
  if(errs.length){total++; console.log('FAIL page errors '+JSON.stringify(errs));}
  await p.close(); }
console.log('sim a11y: '+total+' serious/critical issue(s)'); await b.close(); process.exit(total?1:0);})().catch(e=>{console.log('CRASH '+e.message.slice(0,900));process.exit(1)});
