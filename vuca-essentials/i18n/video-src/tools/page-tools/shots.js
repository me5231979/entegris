// shots.js <page file> <out dir> <width> <height> [indexes comma list | all]: screenshot pages of a course page by turning with Next
const {chromium}=require('playwright');
(async()=>{
const [file,out,w,h,which]=process.argv.slice(2);
const fs=require('fs'); fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch(); const c=await b.newContext({viewport:{width:+w,height:+h},deviceScaleFactor:1});
const p=await c.newPage(); const errs=[];
p.on('pageerror',e=>errs.push(String(e).slice(0,160)));
await p.goto('http://localhost:8770/vuca-essentials/'+file,{waitUntil:'load'});
await p.evaluate(()=>{try{localStorage.clear()}catch(e){}}); await p.reload({waitUntil:'load'}); await p.waitForTimeout(700);
const want=(!which||which==='all')?null:which.split(',').map(Number);
const res=[];
for(let i=0;i<40;i++){
  const info=await p.evaluate(()=>{
    const de=document.documentElement; const pg=document.querySelector('.page.is-current, .page[aria-hidden="false"], .page:not([hidden]):not([aria-hidden="true"])');
    // horizontal overflow: elements sticking out of the viewport in the visible page
    const vw=de.clientWidth; const bad=[];
    if(pg){ pg.querySelectorAll('*').forEach(el=>{ const r=el.getBoundingClientRect(); if(r.width&&r.height&&(r.right>vw+2||r.left<-2)){ const cs=getComputedStyle(el); if(cs.position==='fixed')return; let a=el,clip=false; while(a&&a!==pg){const s=getComputedStyle(a); if(/(hidden|auto|scroll|clip)/.test(s.overflowX)&&a!==el){clip=true;break;} a=a.parentElement;} if(!clip) bad.push((el.className||el.tagName).toString().slice(0,40)); } }); }
    return {hash:location.hash, sw:de.scrollWidth, cw:de.clientWidth, bad:[...new Set(bad)].slice(0,5)};
  });
  if(!want||want.includes(i)) await p.screenshot({path:`${out}/p${String(i).padStart(2,'0')}.png`});
  res.push(i+' '+info.hash+(info.sw>info.cw+1?' DOC-OVERFLOW '+info.sw+'>'+info.cw:'')+(info.bad.length?' OUT: '+info.bad.join(' | '):''));
  const next=await p.$('#pgNext, .pg-next, [data-pager="next"], button.next');
  const moved=await p.evaluate(()=>{const h=location.hash; const btns=[...document.querySelectorAll('button')].filter(x=>/next/i.test(x.id+' '+x.className)); const n=btns.find(x=>!x.disabled&&x.offsetParent); if(!n) return false; n.click(); return h;});
  if(moved===false) break; await p.waitForTimeout(450);
  const h2=await p.evaluate(()=>location.hash); if(h2===moved) break;
}
console.log(res.join('\n')); console.log('errors:',errs.length?errs.join(' ; '):'none');
await b.close();})();
