
const {chromium}=require('playwright');
const [lang, outdir, total, only, W] = [process.argv[2], process.argv[3], +process.argv[4], process.argv[5], +process.argv[6]||4];
const FPS=24, N=Math.round(FPS*total);
(async()=>{const b=await chromium.launch();
const list = only && only!=='all' ? only.split(',').map(Number) : null;
await Promise.all([...Array(list?1:W).keys()].map(async w=>{
  const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
  p.on('pageerror',e=>console.log('PAGEERR',e.message));
  await p.goto('http://localhost:8791/loc-'+lang+'.html');await p.evaluate(()=>window.ready);
  if(w===0) console.log('LOC '+JSON.stringify(await p.evaluate(()=>window.LOC)));
  if(list){ for(const t of list){ await p.evaluate(t=>window.render(t),t); await p.screenshot({path:`${outdir}/t${String(t.toFixed(2)).padStart(6,'0')}.jpg`,type:'jpeg',quality:80}); } return; }
  for(let i=w;i<N;i+=W){await p.evaluate(t=>window.render(t),i/FPS);
    await p.screenshot({path:`${outdir}/f${String(i).padStart(5,'0')}.jpg`,type:'jpeg',quality:93});}
}));
await b.close();console.log('frames',list?list.length:N);})();
