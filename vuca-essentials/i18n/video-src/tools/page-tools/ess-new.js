const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1366,height:860},acceptDownloads:true});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
const R=[];const ok=(n,c,x)=>{R.push((c?'PASS ':'FAIL ')+n+(x?' :: '+x:''));};
const U='http://localhost:8770/vuca-essentials/';
const go=async h=>{await p.goto(U+'#p/'+h);await p.waitForTimeout(600);};
await go('home/1');
ok('progress shows 0/6',(await p.textContent('#progCount')).trim()==='0/6');
const wl=await p.evaluate(()=>{const pg=document.querySelector('article.page.cur');return{jump:[...pg.querySelectorAll('a[href^="#"]')].filter(a=>!/^#(src|c)-?\d|^#src/.test(a.getAttribute('href'))&&!a.closest('sup')).map(a=>a.getAttribute('href')),coach:pg.querySelectorAll('.coach').length,next:/99-second video, on the next page/.test(pg.textContent)};});
ok('welcome page: no jump links, one coach card, says what is next',wl.jump.length===0&&wl.coach===1&&wl.next,JSON.stringify(wl));
await p.click('#pgNext');await p.waitForTimeout(600);
ok('Next opens the video page',(await p.evaluate(()=>location.hash))==='#p/film/1',await p.evaluate(()=>location.hash));
// film
const F='article.page.cur figure.film-main';
await p.click(F+' .film-play');await p.waitForTimeout(6500);
let st=await p.evaluate(s=>{const f=document.querySelector(s),v=f.querySelector('video');return {paused:v.paused,t:v.currentTime,muted:v.muted,btn:f.querySelector('.film-play span').textContent,cap:f.querySelector('.film-cap').textContent,bar:f.querySelector('.film-prog span').style.width,clock:f.querySelector('.film-time').textContent,ctl:v.controls}},F);
ok('film plays with sound',!st.paused&&st.t>4&&!st.muted,JSON.stringify(st));
ok('button says Pause',st.btn==='Pause');
ok('caption shows under picture',st.cap.length>5,st.cap);
ok('progress and clock move',parseFloat(st.bar)>3&&/0:0\d \/ 1:39/.test(st.clock),st.bar+' '+st.clock);
ok('no native controls',st.ctl===false);
await p.click(F+' .film-cc');
ok('captions off hides line',await p.evaluate(s=>document.querySelector(s+' .film-cap').hidden&&document.querySelector(s+' .film-cc').getAttribute('aria-pressed')==='false',F));
await p.click(F+' .film-cc');
await p.click(F+' .film-play');await p.waitForTimeout(200);
ok('pause works',await p.evaluate(s=>document.querySelector(s+' video').paused,F));
await p.focus(F+' .film-play');await p.keyboard.press('Enter');await p.waitForTimeout(400);
ok('keyboard plays',await p.evaluate(s=>!document.querySelector(s+' video').paused,F));
await p.click(F+' summary');ok('transcript opens',await p.evaluate(s=>document.querySelector(s+' details').open,F));
await p.evaluate(s=>{const v=document.querySelector(s+' video');if(v.paused)document.querySelector(s+' .film-play').click();},F);await p.waitForTimeout(500);
ok('video is playing before the page turn',await p.evaluate(s=>!document.querySelector(s+' video').paused,F));
await p.click('#pgNext');await p.waitForTimeout(700);
ok('video stops when Next is pressed',await p.evaluate(()=>[...document.querySelectorAll('.film video')].every(v=>v.paused)));
await p.click('#pgPrev');await p.waitForTimeout(700);
await p.evaluate(s=>document.querySelector(s+' .film-play').click(),F);await p.waitForTimeout(500);
ok('video plays again after coming back',await p.evaluate(s=>!document.querySelector(s+' video').paused,F));
await p.click('#pgPrev');await p.waitForTimeout(700);
ok('video stops when Back is pressed',await p.evaluate(()=>[...document.querySelectorAll('.film video')].every(v=>v.paused)));
await go('film/1');
await go('respond/1');
ok('film pauses on page turn',await p.evaluate(()=>[...document.querySelectorAll('.film-main video')].every(v=>v.paused)));
// clips
const C='article.page.cur .resp.has-clip';
ok('four clips',await p.locator(C).count()===4);
await p.locator(C+' .film-play').first().click();await p.waitForTimeout(13600);
st=await p.evaluate(s=>{const v=document.querySelector(s+' video');return {ended:v.ended,muted:v.muted,btn:document.querySelector(s+' .film-play span').textContent}},C);
ok('clip plays with its voice to the end, button Replay',st.ended&&!st.muted&&st.btn==='Replay',JSON.stringify(st));
// stepped drill
await go('respond/2');
const D='article.page.cur .drill.is-stepped';
ok('stepped drill present',await p.locator(D).count()===1);
ok('one item visible',await p.locator(D+' .drill-item:visible').count()===1);
ok('next locked before answer',await p.locator(D+' [data-next]').isDisabled());
const ans=['s','e','m','t'];
for(let i=0;i<4;i++){await p.click(D+' .drill-item:visible button[data-v="'+ans[i]+'"]');if(i<3)await p.click(D+' [data-next]');}
ok('drill 4 of 4',/4 of 4 correct/.test(await p.textContent(D+' .drill-score')),await p.textContent(D+' .drill-score'));
ok('last one message',/last one/.test(await p.textContent(D+' .drill-pos')));
await p.click('article.page.cur #pk-test ~ .opts button[data-ok]');
ok('test pick feedback',(await p.textContent('article.page.cur .pick .fb')).length>10);
// tell
await go('tell/1');ok('tell5 five parts',await p.locator('article.page.cur .tell5 li').count()===5);
await go('tell/3');
const vals={known:'Order 114 moved to the front',unknown:'if overtime is approved',priority:'safe changeover',next:'Ana starts the changeover',update:'at 15:00'};
for(const k in vals)await p.fill('article.page.cur [data-msg="'+k+'"]',vals[k]);
ok('builder 5 of 5',await p.locator('#msgCheck li.ok').count()===5);
ok('preview built',/I’ll update you at 15:00\./.test(await p.textContent('#msgPreview')),await p.textContent('#msgPreview'));
await p.click('#msgExample');ok('example shows',await p.locator('#msgEx').isVisible());
await p.click('article.page.cur .mark-done');await p.waitForTimeout(200);
ok('progress 1/6 after marking tell',(await p.textContent('#progCount')).trim()==='1/6');
// quiz
await go('quiz/1');
for(const [q,v] of [['q1','c'],['q2','c'],['q3','d'],['q4','b'],['q5','a']])await p.check('input[name='+q+'][value='+v+']');
await p.click('#quizSubmit');await p.waitForTimeout(700);
ok('quiz 5 of 5',/5 of 5|5\/5/.test(await p.evaluate(()=>document.querySelector('#quizScore').textContent)),(await p.evaluate(()=>document.querySelector('#quizScore').textContent)).slice(0,80));
// plan + calendar
await go('nextstep/1');
await p.evaluate(()=>{window.__opened=[];window.open=(u)=>{window.__opened.push(u);return null;};});
await p.click('[data-cal="action"]');
ok('calendar asks for action first',/Type your one action first/.test(await p.textContent('#icsSt'))&&(await p.evaluate(()=>window.__opened.length))===0);
await p.fill('[data-plan="1"]','Priorities change daily; volatility');await p.fill('[data-plan="2"]','Stabilize');await p.fill('[data-plan="3"]','When the plan changes, I will hold a huddle; by Friday');
await p.click('[data-cal="action"]');
let ou=new URL((await p.evaluate(()=>window.__opened))[0]);
const dd=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
ok('day 7 opens an Outlook invite with the action',ou.host==='outlook.office.com'&&/\/calendar\/0\/(action|deeplink)\/compose$/.test(ou.pathname)&&ou.searchParams.get('rru')==='addevent'&&ou.searchParams.get('allday')==='true'&&ou.searchParams.get('startdt')===dd(7)&&ou.searchParams.get('enddt')===dd(8)&&/VUCA/.test(ou.searchParams.get('subject'))&&/hold a huddle; by Friday/.test(ou.searchParams.get('body')),ou.pathname+' '+ou.searchParams.get('startdt')+' '+ou.searchParams.get('subject'));
ok('status says what to do in Outlook; button reads Open again',/Outlook opened in a new tab/.test(await p.textContent('#icsSt'))&&/Open again/.test(await p.textContent('[data-cal="action"]')));
for(const k of ['0','1','2'])await p.click('[data-cal="'+k+'"]');
const all=(await p.evaluate(()=>window.__opened)).map(u=>new URL(u));
ok('three refreshers open Outlook on days 2, 14 and 30 with floor cues',all.length===4&&[2,14,30].every((n,i)=>all[i+1].searchParams.get('startdt')===dd(n))&&/Line 3\. A rush order/.test(all[1].searchParams.get('body'))&&!all.some(u=>/island/i.test(u.search)),all.slice(1).map(u=>u.searchParams.get('startdt')).join(','));
const fs=require('fs');
let [d1]=await Promise.all([p.waitForEvent('download'),p.click('[data-ics="all"]')]);
let t=fs.readFileSync(await d1.path(),'utf8').replace(/\r\n /g,'');
ok('one file fallback: 4 events, action and cues',d1.suggestedFilename()==='vuca-calendar.ics'&&(t.match(/BEGIN:VEVENT/g)||[]).length===4&&/huddle\\; by Friday/.test(t)&&/Line 3\. A rush order/.test(t)&&!/island/i.test(t),d1.suggestedFilename());
// summary film + print
await go('summary/1');ok('summary has no second player, a link back to the video, and 4 recap cards in words only',await p.locator('article.page.cur .film-main').count()===0&&await p.locator('article.page.cur a[href="#film"]').count()===1&&await p.locator('article.page.cur .rc-img').count()===0&&await p.locator('article.page.cur .recap').count()===4);
await go('nextstep/1');
await p.evaluate(()=>{window.print=()=>{window.__printed=(window.__printed||0)+1;};});
await p.click('article.page.cur .print-btn');
await p.waitForFunction(()=>window.__printed>0,null,{timeout:6000}).catch(()=>{});
const pi=await p.evaluate(()=>{const P=document.querySelector('#printSummary');return{printed:window.__printed||0,sheets:P.querySelectorAll('.ps').length,pages:P.querySelectorAll('.ps-page').length,cards:P.querySelectorAll('.ps-card').length,imgs:[...P.querySelectorAll('img')].every(i=>i.complete&&i.naturalWidth>0),nimg:P.querySelectorAll('img').length,text:P.innerText||P.textContent};});
ok('print sheet: one sheet, two pages, four response cards, pictures loaded',pi.printed===1&&pi.sheets===1&&pi.pages===2&&pi.cards===4&&pi.imgs&&pi.nimg>=7,JSON.stringify({p:pi.printed,s:pi.sheets,pg:pi.pages,c:pi.cards,n:pi.nimg}));
ok('print sheet carries the plan, the typed update and the results',/hold a huddle; by Friday/.test(pi.text)&&/My team update \(order 114\)/i.test(pi.text)&&/5 of 5/.test(pi.text)&&/Stabilize/.test(pi.text)&&!/film/i.test(pi.text)&&!/[–—]/.test(pi.text));
await p.click('article.page.cur .print-btn');await p.waitForTimeout(300);
ok('printing twice keeps one sheet',(await p.evaluate(()=>document.querySelectorAll('#printSummary .ps').length))===1);
// storage privacy
const keys=await p.evaluate(()=>Object.keys(localStorage));
ok('only page and done keys stored',keys.every(k=>/^vucaess-/.test(k))&&!JSON.stringify(await p.evaluate(()=>({...localStorage}))).includes('huddle'),keys.join(','));
// images load
for(const h of ['why/1','name/1','respond/1','tell/1','summary/1']){await go(h);await p.waitForTimeout(500);const bad=await p.evaluate(()=>[...document.querySelectorAll('article.page.cur img')].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src));ok('images load '+h,bad.length===0,bad.join(','));}
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('PASS')).length+'/'+R.length,'errors:',errs.length?errs:'none');
await b.close();})();
