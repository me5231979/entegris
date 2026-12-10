// Coach cards: each optional talking-head clip is on a page, plays with sound and captions,
// stops on page turn, and pauses the narration. Usage: node example-coach.js http://localhost:8765/ noshots
const {chromium,devices}=require('playwright');
const U=process.argv[2]||'http://localhost:8765/';
const SHOTS=process.argv[3]!=='noshots';
let pass=0,fail=0;const ok=(n,c,x)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n+(x?' :: '+x:''));};
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
for(const [dev,o] of [['desktop',{viewport:{width:1366,height:860}}],['phone',devices['iPhone 13']]]){
  const c=await b.newContext(o);const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(U,{waitUntil:'networkidle'});
  const cards=await p.evaluate(()=>[...document.querySelectorAll('.coach')].map(a=>({k:a.dataset.coach,pg:!!a.closest('.page')})));
  ok(dev+': five coach cards, each on a page',cards.length===5&&cards.every(x=>x.pg),JSON.stringify(cards.map(x=>x.k)));
  for(const {k} of cards){
    await p.evaluate(k=>{const a=document.querySelector('.coach[data-coach="'+k+'"]');const pg=a.closest('.page');const m=pg.id.match(/^pg-(.+)-(\d+)$/)||[];location.hash='#p/'+(pg.getAttribute('data-key')||m[1])+'/'+(pg.getAttribute('data-n')||m[2]);},k);
    await p.waitForTimeout(500);
    let vis=await p.evaluate(k=>{const a=document.querySelector('.coach[data-coach="'+k+'"]');return a.closest('.page').classList.contains('cur');},k);
    if(!vis){ // fall back: page through until the card's page is current
      await p.goto(U,{waitUntil:'networkidle'});
      for(let i=0;i<30&&!vis;i++){await p.click('#pgNext').catch(()=>{});await p.waitForTimeout(250);vis=await p.evaluate(k=>document.querySelector('.coach[data-coach="'+k+'"]').closest('.page').classList.contains('cur'),k);}
    }
    const a=p.locator('.coach[data-coach="'+k+'"]');
    await a.scrollIntoViewIfNeeded();await p.waitForTimeout(250);
    if(SHOTS) await p.screenshot({path:`coach/shots/${dev}-${k}.png`});
    const box=await a.boundingBox(), vw=p.viewportSize().width;
    ok(`${dev}/${k}: card on its page and inside the width`,vis&&box&&box.x>=0&&box.x+box.width<=vw+1,box?Math.round(box.width)+'px':'none');
    await a.locator('.film-play').click();await p.waitForTimeout(2600);
    const st=await a.evaluate(el=>{const v=el.querySelector('video');return{playing:!v.paused&&v.currentTime>0.5,muted:v.muted,t:+v.currentTime.toFixed(1),cap:el.querySelector('.film-cap').textContent,label:el.querySelector('.film-play span').textContent};});
    ok(`${dev}/${k}: plays with sound and a caption`,st.playing&&!st.muted&&st.cap.length>8&&st.label==='Pause',JSON.stringify(st).slice(0,150));
    await a.locator('.film-cc').click();
    ok(`${dev}/${k}: captions can be turned off`,await a.evaluate(el=>el.querySelector('.film-cap').hidden&&el.querySelector('.film-cc').getAttribute('aria-pressed')==='false'));
    await a.locator('.film-cc').click();
    await p.click('#pgNext');await p.waitForTimeout(500);
    ok(`${dev}/${k}: stops when the page turns`,await p.evaluate(k=>document.querySelector('.coach[data-coach="'+k+'"] video').paused,k));
  }
  // narration: Listen on, then play the coach
  await p.goto(U+'#p/name/1',{waitUntil:'networkidle'});await p.waitForTimeout(500);
  await p.click('#narBtn').catch(()=>{});await p.waitForTimeout(1500);
  const n0=await p.evaluate(()=>{const N=window.courseNarration;return N?{on:N.isOn(),playing:!N.audio.paused}:null;});
  await p.locator('.page.cur .coach .film-play').click();await p.waitForTimeout(1500);
  const n1=await p.evaluate(()=>{const N=window.courseNarration;const v=document.querySelector('.page.cur .coach video');return{narrPaused:N.audio.paused,coach:!v.paused,muted:v.muted};});
  ok(dev+': with Listen on, the narrator stops while the coach speaks',n0&&n0.on&&n1.narrPaused&&n1.coach&&!n1.muted,JSON.stringify({n0,n1}));
  ok(dev+': no page errors',errs.length===0,errs.join(' | ').slice(0,200));
  await c.close();
}
console.log(pass+' passed, '+fail+' failed');await b.close();})();
