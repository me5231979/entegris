// live-check.js <lang>: load the published page, open the overview video page, play it, read the caption.
const {chromium}=require('playwright');
(async()=>{const lang=process.argv[2]; const base='https://me5231979.github.io/entegris/vuca-essentials/';
const url=base+(lang==='en'?'':lang+'.html')+'?v='+(process.argv[3]||'17');
const b=await chromium.launch(); const c=await b.newContext({viewport:{width:1280,height:800}}); const p=await c.newPage();
const errs=[]; p.on('pageerror',e=>errs.push(String(e).slice(0,120)));
const bad=[]; p.on('response',r=>{if(r.status()>=400&&!/favicon/.test(r.url()))bad.push(r.status()+' '+r.url().split('/').slice(-3).join('/'));});
await p.goto(url,{waitUntil:'load',timeout:90000}); await p.waitForTimeout(1500);
const info=await p.evaluate(()=>({lang:document.documentElement.lang,dir:document.documentElement.dir,title:document.title,
 picker:[...document.querySelectorAll('a[lang],option[lang],[data-lang]')].map(a=>a.textContent.trim()).filter(Boolean).slice(0,12),
 vids:[...document.querySelectorAll('video')].map(v=>(v.currentSrc||v.getAttribute('src')||(v.querySelector('source')||{}).src||'').split('/').slice(-2).join('/')),
 tracks:[...document.querySelectorAll('track')].map(t=>t.getAttribute('src').split('/').slice(-2).join('/')+':'+t.srclang)}));
console.log(JSON.stringify(info));
// play the overview video directly
const r=await p.evaluate(async()=>{const v=[...document.querySelectorAll('video')].find(v=>/overview/.test(v.currentSrc||v.innerHTML||v.getAttribute('src')||''));
 if(!v)return 'no overview video'; v.muted=true; try{await v.play();}catch(e){return 'play failed '+e;} await new Promise(r=>setTimeout(r,6000));
 const t=v.textTracks[0]; let cue=''; if(t){t.mode='hidden'; await new Promise(r=>setTimeout(r,800)); cue=t.activeCues&&t.activeCues[0]?t.activeCues[0].text:'(no active cue) cues='+(t.cues?t.cues.length:0);} 
 return {t:v.currentTime.toFixed(1),dur:v.duration.toFixed(1),w:v.videoWidth,cue};});
console.log(JSON.stringify(r)); console.log('errors',errs.length?errs:'none','bad',bad.length?bad.slice(0,6):'none'); await b.close();})();
