// Sub narration: with Listen on, an activity move stops the page clip and the opened item's clip plays.
const {chromium}=require('playwright');
const U=process.argv[2]||'http://localhost:8770/vuca-essentials/';
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});let pass=0,fail=0;const ok=(n,c,x)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n+(x?' :: '+x:''));};
for(const vp of [{width:1366,height:860},{width:390,height:844}]){
 const tag=vp.width>600?'desktop':'phone';
 const p=await b.newPage({viewport:vp});const errs=[],bad=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 p.on('response',r=>{if(/\/narr\//.test(r.url())&&r.status()>=400)bad.push(r.url().split('/').pop())});
 const st=()=>p.evaluate(()=>{const n=window.courseNarration,a=n.audio;return {src:(a.getAttribute('src')||'').split('/').pop(),paused:a.paused,on:n.isOn(),label:document.getElementById('narLabel').textContent,text:document.getElementById('narBody').textContent.slice(0,40)}});
 const go=async h=>{await p.goto(U+'#p/'+h);await p.waitForTimeout(700);};
 await go('name/1');
 // listen off: a flip requests no audio
 await p.locator('article.page.cur .flip-btn').first().click();await p.waitForTimeout(300);
 let s=await st();ok(tag+': Listen off, flip plays nothing',!s.on&&s.src==='',JSON.stringify(s));
 await p.locator('article.page.cur .flip-btn').first().click();
 await p.evaluate(()=>window.courseNarration.start());await p.waitForTimeout(900);
 s=await st();ok(tag+': page clip plays',s.src==='name-1.mp3'&&!s.paused,JSON.stringify(s));
 await p.locator('article.page.cur .flip-btn').first().click();await p.waitForTimeout(700);
 s=await st();ok(tag+': flip stops the page clip and plays the card clip',s.src==='name-f1.mp3'&&!s.paused,JSON.stringify(s));
 ok(tag+': strip names the card and shows its text',/Volatility/.test(s.label)&&/^Volatility means/.test(s.text),s.label+' | '+s.text);
 await p.locator('article.page.cur .flip-btn').nth(1).click();await p.waitForTimeout(600);
 s=await st();ok(tag+': second card replaces the first',s.src==='name-f2.mp3'&&!s.paused,s.src);
 await p.locator('article.page.cur .flip-btn').nth(1).click();await p.waitForTimeout(300);
 s=await st();ok(tag+': closing the card stops its clip',s.paused,JSON.stringify(s));
 // drill feedback
 await go('name/2');await p.waitForTimeout(600);
 s=await st();ok(tag+': next page plays its own clip',s.src==='name-2.mp3'&&!s.paused,JSON.stringify(s));
 await p.locator('article.page.cur .drill-item').first().locator('.opts button').first().click();await p.waitForTimeout(600);
 s=await st();ok(tag+': drill answer plays its feedback clip',s.src==='name-d1.mp3'&&!s.paused,JSON.stringify(s));
 // response clip cards
 await go('respond/1');await p.waitForTimeout(600);
 const rp=p.locator('article.page.cur .resp .film-play').first();
 if(await rp.count()){const before=await st();await rp.click();await p.waitForTimeout(1500);
  const v=await p.evaluate(()=>{const v=document.querySelector('article.page.cur .resp video');return {paused:v.paused,muted:v.muted,t:v.currentTime,cap:document.querySelector('article.page.cur .resp .film-cap').textContent,hasAudio:(v.webkitAudioDecodedByteCount||0)>0||v.mozHasAudio||false}});
  s=await st();ok(tag+': response clip plays with its own voice and stops the page clip',!before.paused&&s.paused&&!v.paused&&!v.muted&&v.hasAudio,JSON.stringify(v));
  ok(tag+': response clip shows captions',v.cap.length>3,v.cap);
  await rp.click();}
 else ok(tag+': response cards on respond/1',false,'not found');
 // a pick
 let found=false;for(const h of ['respond/1','respond/2','tell/1','tell/2','tell/3']){await go(h);const n=await p.locator('article.page.cur [data-pick] .opts button').count();if(n){found=h;break;}}
 if(found){await p.waitForTimeout(500);const btn=p.locator('article.page.cur [data-pick] .opts button').first();const id=await btn.getAttribute('data-nar');await btn.click();await p.waitForTimeout(600);
  s=await st();ok(tag+': pick plays its feedback clip ('+found+')',s.src===id+'.mp3'&&!s.paused,JSON.stringify(s));}
 else ok(tag+': a pick was found',false);
 // typing stops the page clip and starts nothing
 let ta=false;for(const h of ['tell/1','tell/2','tell/3','nextstep/1']){await go(h);if(await p.locator('article.page.cur textarea, article.page.cur input[type=text]').count()){ta=h;break;}}
 if(ta){await p.waitForTimeout(600);const before=await st();await p.locator('article.page.cur textarea, article.page.cur input[type=text]').first().fill('We know the readings are moving.');await p.waitForTimeout(300);
  s=await st();ok(tag+': typing stops the page clip ('+ta+')',!before.paused&&s.paused&&s.src===before.src,JSON.stringify([before,s]));}
 else ok(tag+': a text field was found',false);
 // quiz radio stops the page clip
 await go('quiz/1');await p.waitForTimeout(600);const q0=await st();
 const rad=p.locator('article.page.cur input[type=radio]').first();if(await rad.count()){await rad.check({force:true});await p.waitForTimeout(300);s=await st();ok(tag+': quiz answer stops the page clip',!q0.paused&&s.paused,JSON.stringify([q0.src,s.paused]));}
 // strip controls still work
 await p.click('#narReplay');await p.waitForTimeout(400);s=await st();ok(tag+': Replay still works',!s.paused);
 // cover Listen is not cut off by its own click
 await p.evaluate(()=>window.courseNarration.stop());await go('cover/1');await p.waitForTimeout(400);
 if(await p.locator('#coverListen').isVisible()){await p.click('#coverListen');await p.waitForTimeout(900);s=await st();ok(tag+': cover Listen starts and keeps playing',s.on&&!s.paused&&s.src==='cover-1.mp3',JSON.stringify(s));}
 if(tag==='desktop'){
  const r=await p.evaluate(async()=>{const N=window.COURSE_NARR;const ids=[...document.querySelectorAll('[data-nar]')].map(e=>e.getAttribute('data-nar'));const miss=ids.filter(i=>!N[i]);const res=await Promise.all(ids.map(i=>fetch('assets/audio/narr/'+i+'.mp3',{method:'HEAD'}).then(r=>r.ok?null:i)));
   const txt=document.getElementById('main').innerText;const links=[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')).filter(h=>/^\.\.\/vuca\/(?!sim\/)/.test(h)||/^\.\.\/vuca$/.test(h));
   return {n:ids.length,miss,nofile:res.filter(Boolean),other:/75 minutes|full course|longer course|full VUCA/i.test(txt)||/75 minutes|full course|longer course/i.test(Object.values(N).join(' ')),links};});
  ok('every data-nar item has a script and a clip',r.n>=33&&!r.miss.length&&!r.nofile.length,JSON.stringify(r).slice(0,300));
  ok('no mention of or link to another course',!r.other&&!r.links.length,JSON.stringify(r.links));
 }
 ok(tag+': no failed audio and no console errors',!bad.length&&!errs.length,JSON.stringify([bad,errs]).slice(0,300));
 await p.close();}
console.log(pass+' passed, '+fail+' failed');await b.close();process.exit(fail?1:0);})().catch(e=>{console.log('CRASH',e.message.slice(0,600));process.exit(1)});
