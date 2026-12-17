// lang-test.js <lang> [base url]: language-independent run-through of one language page.
// Checks that the page works exactly as the English one does, and that no English text is left on screen.
const {chromium}=require('playwright');const fs=require('fs');
const lang=process.argv[2];const U=(process.argv[3]||'http://localhost:8770/vuca-essentials/')+lang+'.html';
const REPO='/home/user/entegris/vuca-essentials/';
const tr=JSON.parse(fs.readFileSync(REPO+'i18n/'+lang+'.json','utf8'));const src=JSON.parse(fs.readFileSync(REPO+'i18n/source.json','utf8'));
const strip=s=>s.replace(/<[^>]+>/g,'').replace(/\{\{[^}]+\}\}/g,'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&[a-z]+;/g,' ').replace(/\s+/g,' ').trim();
// English strings that must not be visible: every source string whose translation differs
const EN=[];
const add=(en,loc)=>{en=strip(en);loc=strip(loc||'');if(en.length<4||!/[A-Za-z]{3}/.test(en)||en===loc||loc.includes(en))return;EN.push(en);};
for(const part of ['page','settings'])for(const id in src[part]||{})add(src[part][id],(tr[part]||{})[id]);
for(const k in tr.js)add(k,tr.js[k]);
const allLoc=['page','settings','js'].map(p=>Object.values(tr[p]||{}).map(strip).join('\n')).join('\n');
const uniq=[...new Set(EN)].filter(s=>!allLoc.includes(s)).sort((a,b)=>b.length-a.length);
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const RX=uniq.map(s=>[s,new RegExp('(^|[^A-Za-z])'+esc(s)+'($|[^A-Za-z])')]);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1366,height:860},acceptDownloads:true});
p.setDefaultTimeout(8000);const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push(m.text())});
const R=[];const ok=(n,c,x)=>{if(process.env.TRACE)console.error((c?'ok ':'FAIL ')+n);R.push((c?'PASS ':'FAIL ')+n+((x&&!c)?' :: '+String(x).slice(0,400):''));};
const left=new Map();
const scan=async where=>{const t=await p.evaluate(()=>{const pg=document.querySelector('article.page.cur')||document.body;const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0;};
  const out=[pg.innerText,document.querySelector('header')?.innerText||'',document.querySelector('.pg-bar, #pgBar, footer')?.innerText||''];
  for(const e of document.querySelectorAll('[aria-label],[title],[alt],[placeholder]')){if(!vis(e)&&!e.closest('article.page.cur'))continue;for(const a of ['aria-label','title','alt','placeholder']){const v=e.getAttribute(a);if(v)out.push(v);}}
  return out.join('\n');});
  const lines=t.split('\n').map(x=>x.replace(/\s+/g,' ').trim()).filter(x=>/[A-Za-z]{3}/.test(x));
  for(const ln of lines)for(const [s,rx] of RX){if(rx.test(ln)){if(!left.has(s))left.set(s,where);break;}}};
const go=async h=>{await p.goto(U+'#p/'+h);await p.waitForTimeout(500);};
await p.goto(U);await p.waitForTimeout(800);
ok('html lang and direction',await p.evaluate(([l,d])=>document.documentElement.lang===l&&(document.documentElement.dir||'ltr')===d,[lang,tr._dir||'ltr']));
ok('progress shows 0/6',(await p.textContent('#progCount')).trim()==='0/6',await p.textContent('#progCount'));
const pk=await p.evaluate(()=>{const s=document.getElementById('langPick');return{n:s.options.length,v:s.value,names:[...s.options].map(o=>o.textContent)}});
ok('language picker lists the languages and shows this one',pk.n>=2&&pk.v===lang+'.html',JSON.stringify(pk));
// every page by Next: scan for English, open every tab and disclosure
let pages=0,seen=[];
for(let i=0;i<40;i++){
  const h=await p.evaluate(()=>location.hash);seen.push(h);pages++;
  await scan(h||'cover');
  const n=await p.evaluate(()=>{const pg=document.querySelector('article.page.cur');let k=0;pg.querySelectorAll('[role=tab]').forEach(t=>{t.click();k++;});pg.querySelectorAll('details:not([open]) > summary').forEach(s=>{s.click();k++;});pg.querySelectorAll('button[aria-expanded="false"]').forEach(s=>{s.click();k++;});return k;});
  if(n){await p.waitForTimeout(250);await scan((h||'cover')+' opened');}
  const dis=await p.evaluate(()=>{const n=document.getElementById('pgNext');return !n||n.disabled||n.hidden||n.getAttribute('aria-disabled')==='true';});
  if(dis)break;await p.click('#pgNext');await p.waitForTimeout(350);
  if((await p.evaluate(()=>location.hash))===h)break;
}
ok('all pages turn with Next',pages>=21,pages+' pages: '+seen.join(' '));
// overview video
await go('film/1');const F='article.page.cur figure.film-main';
const vi=await p.evaluate(s=>{const f=document.querySelector(s),v=f.querySelector('video'),t=f.querySelector('track');return{src:v.currentSrc||v.querySelector('source')?.src||v.src,track:t&&t.getAttribute('src'),sl:t&&t.srclang,poster:v.poster}},F);
const hasVid=fs.existsSync(REPO+'assets/video/'+lang+'/overview.mp4');
ok('overview uses this language’s captions',vi.sl===lang&&vi.track.includes('/'+lang+'/'),JSON.stringify(vi));
ok('overview uses this language’s video'+(hasVid?'':' (NOT BUILT YET)'),!hasVid||(vi.src.includes('/'+lang+'/overview.mp4')),vi.src);
await p.click(F+' .film-play');await p.waitForTimeout(7000);
let st=await p.evaluate(s=>{const f=document.querySelector(s),v=f.querySelector('video');return{paused:v.paused,t:v.currentTime,muted:v.muted,btn:f.querySelector('.film-play span').textContent,cap:f.querySelector('.film-cap').textContent}},F);
ok('overview plays with sound',!st.paused&&st.t>4&&!st.muted,JSON.stringify(st));
ok('button says Pause in this language',st.btn===tr.js['Pause'],st.btn);
const vtt=fs.readFileSync(REPO+'assets/video/'+lang+'/overview.vtt','utf8');
ok('caption line comes from this language’s captions',st.cap.trim().length>1&&vtt.includes(st.cap.trim()),st.cap);
await scan('film playing');
await p.click('#pgNext');await p.waitForTimeout(600);
ok('video stops on page turn',await p.evaluate(()=>[...document.querySelectorAll('video')].filter(v=>!v.closest('.cover')&&!v.muted).every(v=>v.paused)));
// coach clip
await go('home/1');const K='article.page.cur .coach';
if(await p.locator(K).count()){const ci=await p.evaluate(s=>{const c=document.querySelector(s),v=c.querySelector('video'),t=c.querySelector('track');return{src:v.currentSrc||v.querySelector('source')?.src||v.src,sl:t&&t.srclang,poster:v.poster}},K);
  ok('coach clip uses this language’s captions',ci.sl===lang,JSON.stringify(ci));
  const hv=fs.existsSync(REPO+'assets/video/'+lang+'/coach-welcome.mp4');ok('coach clip uses this language’s video'+(hv?'':' (NOT BUILT YET)'),!hv||(ci.src.includes('/'+lang+'/')&&ci.poster.includes('/'+lang+'/')),ci.src+' '+ci.poster);
  await p.locator(K+' button').first().click();await p.waitForTimeout(4000);
  ok('coach clip plays with sound',await p.evaluate(s=>{const v=document.querySelector(s+' video');return !v.paused&&v.currentTime>2&&!v.muted},K));await scan('coach playing');
  await p.evaluate(s=>document.querySelector(s+' video').pause(),K);}
// response clips
await go('respond/1');const C='article.page.cur .resp.has-clip';
ok('four response clips',await p.locator(C).count()===4);
await p.locator(C+' .film-play').first().click();
await p.waitForFunction(s=>document.querySelector(s+' video').ended,C,{timeout:30000}).catch(()=>{});
st=await p.evaluate(s=>{const v=document.querySelector(s+' video');return{ended:v.ended,muted:v.muted,btn:document.querySelector(s+' .film-play span').textContent}},C);
ok('clip plays to the end with its voice, button says Replay in this language',st.ended&&!st.muted&&st.btn===tr.js['Replay'],JSON.stringify(st));
// drill
await go('respond/2');const D='article.page.cur .drill.is-stepped';
const ans=['s','e','m','t'];
await p.click(D+' .drill-item:visible button[data-v="'+ans[1]+'"]').catch(()=>{});await p.waitForTimeout(150);await scan('drill wrong answer');
await go('respond/2');
for(let i=0;i<4;i++){await p.click(D+' .drill-item:visible button[data-v="'+ans[i]+'"]');await p.waitForTimeout(120);await scan('drill item '+(i+1));if(i<3)await p.click(D+' [data-next]');}
const ds=await p.textContent(D+' .drill-score');ok('drill scores 4 of 4',(ds.match(/4/g)||[]).length>=2,ds);
await p.click('article.page.cur #pk-test ~ .opts button[data-ok]').catch(()=>{});await p.waitForTimeout(150);await scan('pick feedback');
for(const sel of ['article.page.cur .opts button:not([data-ok])']){const n=await p.locator(sel).count();for(let i=0;i<n;i++){await p.locator(sel).nth(i).click().catch(()=>{});await p.waitForTimeout(80);}await scan('pick wrong');}
// every other choice activity on every page: click every option once and scan the feedback
for(const h of seen.filter(x=>x)){await p.goto(U+h);await p.waitForTimeout(300);
  const n=await p.evaluate(()=>{const pg=document.querySelector('article.page.cur');let k=0;pg.querySelectorAll('.opts button, .drill-item button[data-v], .sort button, .pick button, [data-diag] button, .diag button, .choice button').forEach(b=>{if(!b.disabled&&b.offsetParent){b.click();k++;}});return k;});
  if(n){await p.waitForTimeout(200);await scan(h+' options');}}
// builder
await go('tell/3');
const vals={known:'114 111',unknown:'OT 222',priority:'P1 333',next:'N2 444',update:'15:00'};
for(const k in vals)await p.fill('article.page.cur [data-msg="'+k+'"]',vals[k]);
ok('update builder marks five parts',await p.locator('#msgCheck li.ok').count()===5);
const pv=await p.textContent('#msgPreview');ok('preview carries what was typed',/114/.test(pv)&&/15:00/.test(pv),pv);await scan('builder');
await p.click('#msgExample');await scan('builder example');
await p.click('article.page.cur .mark-done');await p.waitForTimeout(200);
ok('progress 1/6 after marking a section',(await p.textContent('#progCount')).trim()==='1/6');ok('marked section button shows the word for Done',(await p.textContent('article.page.cur .mark-done')).trim()===tr.js['Done'],await p.textContent('article.page.cur .mark-done'));await scan('marked done');
// quiz: one wrong first, then all right
await go('quiz/1');
await p.click('#quizSubmit');await p.waitForTimeout(300);await scan('quiz unanswered');
for(const [q,v] of [['q1','c'],['q2','a'],['q3','d'],['q4','a'],['q5','a']])await p.check('input[name='+q+'][value='+v+']');
await p.click('#quizSubmit');await p.waitForTimeout(600);await scan('quiz with two wrong');await go('quiz/1');await scan('quiz feedback under questions');await go('quiz/2');
const rv=await p.evaluate(()=>document.querySelector('#quizScore').innerText);
ok('quiz review list has no English "Q"',!/\bQ[0-9]/.test(rv),rv);
await go('quiz/1');await p.click('#quizReset');await p.waitForTimeout(200);await scan('quiz cleared');
for(const [q,v] of [['q1','c'],['q2','c'],['q3','d'],['q4','b'],['q5','a']])await p.check('input[name='+q+'][value='+v+']');
await p.click('#quizSubmit');await p.waitForTimeout(600);await scan('quiz all right');
const qs=await p.evaluate(()=>document.querySelector('#quizScore').textContent);ok('quiz scores 5 of 5',(qs.match(/5/g)||[]).length>=2,qs.slice(0,120));
// plan and calendar
await go('nextstep/1');
await p.evaluate(()=>{window.__opened=[];window.open=(u)=>{window.__opened.push(u);return null;};});
await p.click('[data-cal="action"]');await scan('calendar needs action');
ok('calendar asks for the action first',(await p.evaluate(()=>window.__opened.length))===0&&(await p.textContent('#icsSt')).trim().length>3);
await p.fill('[data-plan="1"]','AAA1');await p.fill('[data-plan="2"]','BBB2');await p.fill('[data-plan="3"]','CCC3');
await p.click('[data-cal="action"]');
const ou=new URL((await p.evaluate(()=>window.__opened))[0]);
const subj=ou.searchParams.get('subject')||'',body=ou.searchParams.get('body')||'';
const enHit=t=>RX.filter(([s,rx])=>s.length>=10&&rx.test(t)).map(x=>x[0]);
ok('calendar opens an Outlook invite carrying the action',ou.host==='outlook.office.com'&&/CCC3/.test(body+subj),ou.href.slice(0,200));
ok('invite text is in this language',enHit(subj+'\n'+body).length===0,enHit(subj+'\n'+body).join(' | ')+' :: '+subj+' // '+body.slice(0,200));
for(const k of ['0','1','2'])await p.click('[data-cal="'+k+'"]');
const all=(await p.evaluate(()=>window.__opened)).map(u=>new URL(u));
const rb=all.slice(1).map(u=>(u.searchParams.get('subject')||'')+'\n'+(u.searchParams.get('body')||'')).join('\n');
ok('three refreshers open, in this language',all.length===4&&enHit(rb).length===0,enHit(rb).join(' | '));await scan('calendar opened');
const [d1]=await Promise.all([p.waitForEvent('download'),p.click('[data-ics="all"]')]);
const ics=fs.readFileSync(await d1.path(),'utf8').replace(/\r\n /g,'');
ok('calendar file has 4 events in this language',(ics.match(/BEGIN:VEVENT/g)||[]).length===4&&/CCC3/.test(ics)&&enHit(ics.replace(/\\n/g,'\n').replace(/\\([,;])/g,'$1')).length===0,enHit(ics.replace(/\\n/g,'\n')).join(' | '));
await p.evaluate(()=>{window.print=()=>{window.__printed=(window.__printed||0)+1;};});
await p.click('article.page.cur .print-btn');await p.waitForFunction(()=>window.__printed>0,null,{timeout:6000}).catch(()=>{});
const pi=await p.evaluate(()=>{const P=document.querySelector('#printSummary');return{printed:window.__printed||0,pages:P.querySelectorAll('.ps-page').length,cards:P.querySelectorAll('.ps-card').length,imgs:[...P.querySelectorAll('img')].every(i=>i.complete&&i.naturalWidth>0),text:P.textContent.replace(/\s+/g,' ')}});
const pl=[];for(const [s,rx] of RX)if(s.length>=6&&rx.test(pi.text))pl.push(s);
ok('printed summary builds: two pages, four cards, pictures',pi.printed===1&&pi.pages===2&&pi.cards===4&&pi.imgs,JSON.stringify({p:pi.printed,pg:pi.pages,c:pi.cards}));
ok('printed summary carries the plan and is in this language',/CCC3/.test(pi.text)&&pl.length===0&&!/[–—]/.test(pi.text),pl.slice(0,8).join(' | '));
const keys=await p.evaluate(()=>Object.keys(localStorage));
ok('nothing typed is stored',!JSON.stringify(await p.evaluate(()=>({...localStorage}))).includes('CCC3'),keys.join(','));
// switch language keeps the page
await go('tell/1');await p.selectOption('#langPick','index.html');await p.waitForTimeout(700);
ok('switching to English keeps the same page',/index\.html#p\/tell\/1$/.test(p.url()),p.url());
ok('no English left on screen',left.size===0,[...left].slice(0,40).map(([s,w])=>'['+w+'] '+s.slice(0,70)).join('\n      '));
ok('no script errors',errs.length===0,errs.slice(0,5).join(' | '));
console.log(R.join('\n'));console.log(lang+': '+R.filter(x=>x.startsWith('PASS')).length+'/'+R.length);
await b.close();})();
