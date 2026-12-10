(function(){
'use strict';
var Q = new URLSearchParams(location.search);
var FAST = Q.has('fast');
var EMBED = Q.has('embed');   // opened inside the course: the course owns navigation and any LMS reporting
var NOEV = Q.has('noevents'); // tests: no timed interruptions
var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
var RATE = FAST ? 3 : 0.1;             // shift minutes per real second: one shift minute takes ten seconds on the line
var START = 22*60 + 10, END = 23*60;   // 22:10 to 23:00
var UCL = 12.06, USL = 12.10, NOM = 12.00, LSL = 11.90;
var AUD = window.SIM_AUDIO || [];      // voice lines that exist, written in by the build
var $ = function(s, r){ return (r || document).querySelector(s); };
var $$ = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

// ---------- which cause is behind the drift this run ----------
var CAUSES = ['pressure', 'heater', 'resin'];
var SEEN = (Q.get('seen') || '').split(',').filter(function(c){ return CAUSES.indexOf(c) > -1; });
var CAUSE = Q.get('cause');
if(CAUSES.indexOf(CAUSE) < 0){
  var pool = CAUSES.filter(function(c){ return SEEN.indexOf(c) < 0; });
  if(!pool.length) pool = CAUSES;
  CAUSE = pool[Math.floor(Math.random() * pool.length)];
}
var BEST = parseInt(Q.get('best'), 10); if(isNaN(BEST) || BEST < 0 || BEST > 100) BEST = null;
var RUN = Math.max(1, parseInt(Q.get('run'), 10) || 1);

// deterministic noise so a given cause always tells the same story
var seed = 20261207 + CAUSES.indexOf(CAUSE) * 7919;
function rnd(){ seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
function gauss(){ var u = 0; while(!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); }
function hhmm(t){ t = Math.floor(t + 1e-6); var h = Math.floor(t / 60) % 24, m = t % 60; return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m; }
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }

// ---------- people ----------
var P = {
  dana:   {n:'Dana Whitfield', f:'Dana',   r:'Lead operator, 19 years on line 3', c:'navy'},
  luis:   {n:'Luis Ortega',    f:'Luis',   r:'Process technician', c:'teal'},
  keisha: {n:'Keisha Tran',    f:'Keisha', r:'Operator, four months on the line', c:'amber'},
  priya:  {n:'Priya Nair',     f:'Priya',  r:'Quality engineer, covering four lines', c:'red'},
  marcus: {n:'Marcus Bell',    f:'Marcus', r:'Maintenance, working on line 7', c:'grey'},
  amara:  {n:'Amara Okafor',   f:'Amara',  r:'Production manager', c:'stone'}
};

// ---------- the three stories ----------
var ROW0 = ['19:00', 'Shift start, second shift', 'System', ''];
var ROWLOT = ['21:50', 'Material change, lot R2567-014B', 'KT', 'Not needed'];
var ROWCHK = ['22:04', 'Hourly check, 12.06 mm', 'KT', ''];
var SCN = {
  pressure: {
    name:'an unapproved change to hold pressure',
    c1:'The average started climbing around 20:30 and is now at the upper control limit.',
    c2:'Hold pressure went from 80 to 86 MPa at 20:15. The log shows no Quality approval.',
    c3:'Did the 20:15 pressure change start the drift?',
    c6:'The climb started before the 21:50 lot change.',
    w6:'The chart shows the climb before 21:50. A fact, and it weakens the resin theory.',
    d1:'The average has climbed for two hours, and the climb is speeding up.',
    lead:'The trend was flat until about 20:30, then started to climb. Here is tonight’s event log.',
    rows:[ROW0, ['20:15', 'Hold pressure setting changed, 80 to 86 MPa', 'TECH-B', 'None'], ROWLOT, ROWCHK],
    mark:{t:20*60 + 15, l:'20:15 hold pressure 80 to 86'},
    alt:'Flat until about 20:30, then climbing.',
    luis:'The chart started climbing before the lot change, though. Around 20:30.',
    luisAsk:'Not me. The technician before me had this machine. Check the event log.',
    fix:{btn:'Roll back hold pressure', h:'Roll hold pressure back to 80.', go:'Set hold pressure to 80 MPa (2 min)', done:'Hold pressure is back at 80 MPa.', log:'Rolled hold pressure back to 80 MPa', mark:'Back to 80 MPa', min:2, feed:'Hold pressure is set to 80 MPa.'},
    priya:'Roll hold pressure back to 80, as WI-0412 says. Keep measuring every part until five averages are under the control limit, and hold anything over 12.10. I will correct the WI tonight.',
    strong:'The climb began after the 20:15 pressure change and before the resin change. The event log held the key fact, and the resin tag did not.',
    after:'Dana: So it was not the resin. Fair enough.'
  },
  heater: {
    name:'a failing heater band on barrel zone 2',
    c1:'The average started climbing around 20:30 and is now at the upper control limit.',
    c2:'Barrel zone 2 has run hot since 20:25. It reads 311 °C against a 295 °C target, and the warning was acknowledged with no action.',
    c3:'Is the hot zone 2 pushing the slot width up?',
    c6:'The climb started before the 21:50 lot change.',
    w6:'The chart shows the climb before 21:50. A fact, and it weakens the resin theory.',
    d1:'The average has climbed for two hours, and the climb is speeding up.',
    lead:'The trend was flat until about 20:30, then started to climb. Here is tonight’s event log.',
    rows:[ROW0, ['20:25', 'Barrel zone 2 over temperature warning, acknowledged', 'TECH-B', 'None'], ROWLOT, ROWCHK],
    mark:{t:20*60 + 25, l:'20:25 zone 2 running hot'},
    alt:'Flat until about 20:30, then climbing.',
    luis:'The chart started climbing before the lot change, though. Around 20:30.',
    luisAsk:'No setting changes that I know of. But the technician before me cleared a warning. Check the event log.',
    fix:{btn:'Put zone 2 on manual control', h:'Put barrel zone 2 on manual control.', go:'Switch zone 2 to manual control (2 min)', done:'Zone 2 is on manual control and back near 295 °C.', log:'Put barrel zone 2 on manual control', mark:'Zone 2 on manual', min:2, feed:'Zone 2 is on manual control and the temperature is coming down.'},
    priya:'Put zone 2 on manual control as a temporary change. I will sign it now, and maintenance replaces the heater band when they are free. Keep measuring every part until five averages are under the control limit, and hold anything over 12.10.',
    strong:'The climb began before the resin change, and the event log showed zone 2 running hot since 20:25. Marcus guessed right, but it stayed a guess until the log confirmed it.',
    after:'Dana: So it was not the resin. Fair enough.'
  },
  resin: {
    name:'the new resin lot',
    c1:'The average was flat until 21:50, then rose fast. It is now at the upper control limit.',
    c2:'No setting changed tonight and every temperature is on target. The only event before the climb is the 21:50 lot change.',
    c3:'Does lot 014B run differently from the lot before it?',
    c6:'The climb started right after the 21:50 lot change.',
    w6:'The chart shows it. A fact, and it supports the resin theory.',
    d1:'The average was flat all night, then rose fast in the last twenty minutes.',
    lead:'The trend was flat until 21:50, then rose fast. Here is tonight’s event log.',
    rows:[ROW0, ROWLOT, ROWCHK, ['22:05', 'Settings check: no changes since shift start', 'System', '']],
    mark:null,
    alt:'Flat until 21:50, then rising fast.',
    luis:'It was flat all night. Then, right after the lot change, it took off.',
    luisAsk:'Not that I can see. The event log will tell you for sure.',
    fix:{btn:'Swap the resin lot', h:'Put lot 014B on hold and reload lot 013A.', go:'Tag 014B on hold and reload 013A (3 min)', done:'Lot 013A is feeding the machine and 014B is tagged on hold.', log:'Put lot 014B on hold and reloaded lot 013A', mark:'Back to lot 013A', min:3, feed:'Lot 014B is tagged on hold. Lot 013A is feeding the machine.'},
    priya:'Tag lot 014B on hold and reload 013A. I will open a supplier complaint in the morning. Keep measuring every part until five averages are under the control limit, and hold anything over 12.10.',
    strong:'The chart was flat until the lot change, and the event log showed nothing else had changed. Dana was right this time, but it stayed an assumption until the log ruled out the machine.',
    after:'Dana: Told you it was the lot. Luis: This time. And now we know, because we checked.'
  }
};
var C = SCN[CAUSE];

// ---------- evidence ----------
var CARDS = {
  c1: {k:'F', src:'Machine screen', t:C.c1},
  c2: {k:'F', src:'Machine event log', t:C.c2},
  c3: {k:'Q', src:'Machine event log', t:C.c3},
  c4: {k:'F', src:'Resin lot tag', t:'Resin lot R2567-014B was loaded at 21:50.'},
  c5: {k:'A', src:'Dana', t:'The new resin lot is causing it.'},
  c6: {k:'F', src:'Luis', t:C.c6},
  c7: {k:'Q', src:'Keisha', t:'Are the parts already in the bin in spec?'},
  c8: {k:'A', src:'Marcus, maintenance', t:'It is probably the heater bands again.'},
  c9: {k:'F', src:'Work instruction WI-0412', t:'WI-0412 covers out-of-spec parts. It says nothing about in-spec parts trending up.'}
};
var KIND = {F:'Fact', A:'Assumption', Q:'Question'};
var COND = {v:'Volatility', u:'Uncertainty', c:'Complexity', a:'Ambiguity'};
var DIAG = [
  {k:'v', t:C.d1, why:'What is changing quickly? The readings, during the shift. Volatility calls for stabilize.'},
  {k:'u', t:'When you arrived, nobody could say for certain what was causing the drift.', why:'What information is missing? The cause. Uncertainty calls for explore.'},
  {k:'c', t:'The fix touches the line, maintenance, Quality and the 06:00 order.', why:'What is interconnected? Several functions and a customer commitment. Complexity calls for simplify.'},
  {k:'a', t:'WI-0412 says nothing about in-spec parts trending the wrong way.', why:'What can be read more than one way? The instruction is silent on this case. Ambiguity calls for test.'}
];
var WHY = {
  c1:'You can see it on the chart, so it is a fact.',
  c2:'It is in the machine’s own log, so it is a fact.',
  c3:'Nobody knows yet. It is the question that matters most.',
  c4:'Printed on the tag. A fact.',
  c5:'Dana has seen it before, but nobody has checked this time. An assumption, even if it turns out right.',
  c6:C.w6,
  c7:'Nobody has measured them yet. A question.',
  c8:'Marcus has not seen the machine. An assumption, even if it turns out right.',
  c9:'It is in the binder. A fact, and it is the gap in tonight’s problem.'
};

// ---------- state ----------
var S = {
  t: START, live:false, paused:false, modal:false, ended:false,
  line:'run', inspect:false, mean:12.060, rate:0.0006, reverted:false, approved:false, violation:false, wrong:null,
  parts:0, caught:0, escaped:0, anxiety:52, anxPeak:52,
  cards:{}, sort:null, diag:null, huddle:null, huddleAt:null, update:null, updateAt:null, promise:null, kept:false,
  call:null, calls:0, amara:null, marcusPush:false, radioed:false, seen:{},
  firstBadAt:null, inspectAt:null, revertAt:null, stopAt:null, checkedAt:null, inControl:0, checked:false, found:false,
  partAcc:0, sampleAcc:0, samples:[], marks:[], flags:{}, log:[], queue:[], sound:true
};

// history, so the chart has a story before you arrive
function histMean(t){
  if(CAUSE === 'resin'){ var r0 = 21*60 + 50; return t < r0 ? NOM + 0.004 : NOM + 0.004 + 0.061 * (1 - Math.exp(-(t - r0) / 8)); }
  var t1 = 20*60 + 30; return t < t1 ? NOM + 0.004 : NOM + 0.004 + 0.00056 * (t - t1);
}
(function history(){ for(var t = 19*60 + 30; t < START; t += 2){ S.samples.push({t:t, v:histMean(t) + gauss() * 0.0025}); } })();

// ---------- log + floor feed ----------
function log(txt, neg){ S.log.push({t:S.t, txt:txt, neg:!!neg}); var li = document.createElement('li'); li.innerHTML = '<b>' + hhmm(S.t) + '</b>' + esc(txt); $('#logList').appendChild(li); }
var feedEl = $('#feedMsg'), feedBox = $('#feed');
// The feed is a docked bar with its own space, so messages never cover the floor.
function feed(txt, bad, action){
  feedBox.classList.toggle('bad', !!bad);
  feedEl.innerHTML = '<b>' + hhmm(S.t) + '</b> ' + esc(txt);
  var old = $('#feedAct'); if(old) old.remove();
  if(action){ var b = document.createElement('button'); b.type = 'button'; b.id = 'feedAct'; b.className = 'feed-btn'; b.textContent = action.label; b.addEventListener('click', function(){ b.remove(); opener = null; action.fn(); }); feedBox.appendChild(b); }
  feedBox.classList.remove('pop'); void feedBox.offsetWidth; feedBox.classList.add('pop');
  fitFeed();
}
function fitFeed(){ document.documentElement.style.setProperty('--feedH', Math.ceil(feedBox.getBoundingClientRect().height) + 'px'); }

// ---------- voice ----------
var player = new Audio(); player.preload = 'none';
function speak(key){ if(!S.sound || !key || AUD.indexOf(key) < 0) return; try{ player.pause(); player.src = 'assets/audio/' + key + '.mp3'; var p = player.play(); if(p && p.catch) p.catch(function(){}); }catch(e){} }
function hush(){ try{ player.pause(); }catch(e){} }

// ---------- simulation ----------
function advance(dm){
  var step = 0.1;
  while(dm > 1e-9 && !S.ended){
    var h = Math.min(step, dm); dm -= h; S.t += h;
    if(S.line === 'run'){
      if(!S.reverted){ S.rate += 0.00002 * h; S.mean += S.rate * h; }
      else if(S.mean > NOM + 0.012){ S.mean -= 0.004 * h; }
      S.partAcc += h;
      while(S.partAcc >= 0.5){ S.partAcc -= 0.5; makePart(); }
      S.sampleAcc += h;
      if(S.sampleAcc >= 2){ S.sampleAcc -= 2; sample(); }
    }
    // the team's nerves
    var a = S.line === 'stop' ? 0.05 : (S.huddle ? 0.45 - 0.066 * S.huddle.good : 0.45);
    if(S.promise && !S.update && S.t > S.promise + 2) a += 0.6;
    S.anxiety = clamp(S.anxiety + a * h, 0, 100);
    S.anxPeak = Math.max(S.anxPeak, S.anxiety);
    if(S.anxiety >= 85 && !S.flags.argue){ S.flags.argue = 1; log('The team started arguing on the floor.', true); feed('Voices are rising at line 3. The team is arguing.', true, {label:'Go to them', fn:function(){ open('argue'); }}); }
    if(S.promise && !S.update && S.t >= S.promise - 3 && S.t <= S.promise && !S.flags.due){ S.flags.due = 1; feed('Your update to the team is due at ' + hhmm(S.promise) + '.', false, {label:'Give the update', fn:function(){ open('update'); }}); }
    if(S.promise && !S.update && S.t > S.promise + 1 && !S.flags.promise){ S.flags.promise = 1; feed('Keisha: It is past ' + hhmm(S.promise) + '. You said you would be back with us.', true, {label:'Update the team', fn:function(){ open('update'); }}); log('Missed the update time you promised.', true); }
    if(!NOEV && S.t >= 22*60 + 20 && !S.huddle && !S.flags.nudge){ S.flags.nudge = 1; S.anxiety = clamp(S.anxiety + 5, 0, 100); log('Ten minutes in, the team had not heard from you.', true); feed('Keisha: Nobody has told us anything. Do we keep running?', true, {label:'Huddle now', fn:function(){ open('huddle'); }}); }
    if(!NOEV && S.t >= 22*60 + 30 && !S.flags.amara){ S.flags.amara = 1; S.queue.push('amara'); }
    if(S.t >= END){ S.t = END; finish('time'); return; }
  }
}
function makePart(){
  S.parts++;
  var v = S.mean + gauss() * 0.008;
  if(v > USL || v < LSL){
    if(S.firstBadAt === null){ S.firstBadAt = S.t; }
    if(S.inspect){ S.caught++; if(!S.flags.caught){ S.flags.caught = 1; feed('Keisha: This one reads ' + v.toFixed(3) + ' mm. It is in the hold tote.', true); log('First out-of-spec part caught and held: ' + v.toFixed(3) + ' mm.'); } }
    else { S.escaped++; }
  }
}
function sample(){
  var v = S.mean + gauss() * 0.0025;
  S.samples.push({t:S.t, v:v});
  if(+v.toFixed(3) > UCL && !S.flags.ucl){ S.flags.ucl = 1; feed('The sample average is over the upper control limit: ' + v.toFixed(3) + ' mm.', true); log('Sample average over the control limit.'); }
  if(v > USL - 0.012 && !S.flags.near){ S.flags.near = 1; feed('Average ' + v.toFixed(3) + ' mm. Single parts will start landing over 12.10.', true); }
  if(S.reverted && S.approved){
    S.inControl = v < UCL ? S.inControl + 1 : 0;
    if(S.inControl >= 5 && !S.checked){ S.checked = true; S.checkedAt = S.t; feed('Luis: Five averages in a row under the control limit. ' + C.after); log('Checked the result: five averages back under the control limit.'); }
  }
}

// ---------- chart ----------
var cv = $('#chart'), cx = cv.getContext('2d'), CW = 340, CH = 210;
function sizeChart(){
  var w = Math.max(240, Math.round(cv.getBoundingClientRect().width || 340)), dpr = window.devicePixelRatio || 1;
  CW = w; CH = Math.round(w * 0.62); cv.width = Math.round(w * dpr); cv.height = Math.round(CH * dpr);
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); S.dirty = true;
}
window.addEventListener('resize', function(){ sizeChart(); render(); fitFeed(); });
function drawChart(){
  var W = CW, H = CH, L = 44, R = 20, T = 12, B = 26;
  var t0 = 19*60 + 30, t1 = END, y0 = 11.96, y1 = 12.14;
  var X = function(t){ return L + (t - t0) / (t1 - t0) * (W - L - R); };
  var Y = function(v){ return T + (y1 - v) / (y1 - y0) * (H - T - B); };
  cx.clearRect(0, 0, W, H); cx.fillStyle = '#fff'; cx.fillRect(0, 0, W, H);
  // bands: watch zone between the limits, out of spec above
  cx.fillStyle = '#F6E9E9'; cx.fillRect(L, T, W - L - R, Y(USL) - T);
  cx.fillStyle = '#F7F5F5'; cx.fillRect(L, Y(USL), W - L - R, Y(UCL) - Y(USL));
  cx.font = "11.5px 'Open Sans', Arial, sans-serif"; cx.textBaseline = 'middle';
  cx.strokeStyle = '#E8E8E8'; cx.lineWidth = 1; cx.fillStyle = '#4F4B45';
  [11.98, 12.00, 12.02, 12.04, 12.06, 12.08, 12.10, 12.12].forEach(function(v){ cx.beginPath(); cx.moveTo(L, Y(v)); cx.lineTo(W - R, Y(v)); cx.stroke(); cx.textAlign = 'right'; cx.fillText(v.toFixed(2), L - 6, Y(v)); });
  cx.textAlign = 'center';
  for(var t = 20*60; t <= END; t += 30){ cx.textAlign = t === END ? 'right' : 'center'; cx.fillText(hhmm(t), t === END ? W - 2 : X(t), H - 11); }
  S.marks.forEach(function(m){ cx.strokeStyle = '#2A6A83'; cx.setLineDash([3, 3]); cx.beginPath(); cx.moveTo(X(m.t), T); cx.lineTo(X(m.t), H - B); cx.stroke(); cx.setLineDash([]); cx.fillStyle = '#1F5266'; var right = X(m.t) > W * 0.6; cx.textAlign = right ? 'right' : 'left'; cx.fillText(m.l, X(m.t) + (right ? -4 : 4), T + 8 + (m.row || 0) * 14); });
  cx.lineWidth = 2; cx.strokeStyle = '#B31A1B'; cx.beginPath(); cx.moveTo(L, Y(USL)); cx.lineTo(W - R, Y(USL)); cx.stroke();
  cx.setLineDash([7, 5]); cx.strokeStyle = '#393630'; cx.beginPath(); cx.moveTo(L, Y(UCL)); cx.lineTo(W - R, Y(UCL)); cx.stroke(); cx.setLineDash([]);
  cx.fillStyle = '#B31A1B'; cx.textAlign = 'left'; cx.fillText('Spec limit 12.10', L + 6, Y(USL) - 8);
  cx.fillStyle = '#393630'; cx.fillText('Control limit 12.06', L + 6, Y(UCL) + 10);
  cx.strokeStyle = '#BFB6AF'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(X(S.t), T); cx.lineTo(X(S.t), H - B); cx.stroke();
  cx.lineWidth = 2; cx.strokeStyle = '#393630'; cx.beginPath();
  S.samples.forEach(function(s, i){ var x = X(s.t), y = Y(Math.min(y1, s.v)); if(i === 0 || s.t - S.samples[i - 1].t > 2.5) cx.moveTo(x, y); else cx.lineTo(x, y); });
  cx.stroke();
  S.samples.forEach(function(s){ cx.fillStyle = s.v > UCL ? '#B31A1B' : '#393630'; cx.beginPath(); cx.arc(X(s.t), Y(Math.min(y1, s.v)), s.v > UCL ? 3.2 : 2, 0, 7); cx.fill(); });
}

// ---------- scoring ----------
function pts(){
  var st = 0, ex, si = 0, te = 0, nn;
  if(S.huddle){ st += S.huddle.good * 2; if(S.huddleAt <= 22*60 + 25) st += 2; }
  if(S.update){ st += S.update.good; if(S.kept) st += 1; }
  if(S.amara){ st += S.amara.good === 3 ? 2 : S.amara.good === 2 ? 1 : 0; }
  if(S.anxPeak >= 85) st -= 3;
  st = clamp(st, 0, 20);
  var found = Object.keys(S.cards).length;
  ex = Math.round(found / 9 * 6) + (S.sort ? Math.round(S.sort.right / 9 * 8) : 0) + (S.diag ? Math.round(S.diag.right * 1.5) : 0);
  if(S.call){ si = S.call.score; }
  if(S.marcusPush) si -= 3;
  si = clamp(si, 0, 20);
  if(S.inspectAt !== null){ te += (S.firstBadAt === null || S.inspectAt <= S.firstBadAt) ? 8 : 4; }
  if(S.reverted && !S.violation) te += 8; else if(S.line === 'stop') te += 4;
  if(S.checked && !S.violation) te += 4;
  nn = (S.violation || S.escaped) ? 0 : 20;
  return {st:st, ex:ex, si:si, te:te, nn:nn, total:st + ex + si + te + nn};
}
function scores(){
  var p = pts(), n = {}, found = Object.keys(S.cards).length;
  n.st = !S.huddle ? 'You never huddled the team, so their nerves set the pace.' : S.huddle.good < 5 ? 'Your huddle landed ' + S.huddle.good + ' of 5 parts.' + (S.update ? ' Your update landed ' + S.update.good + ' of 5.' : ' The update you owed never came.') : !S.update ? 'A complete huddle, but the update you owed never came.' : S.update.good < 5 ? 'A complete huddle. Your update landed ' + S.update.good + ' of 5 parts.' : 'A complete huddle and a complete update.';
  if(S.promise) n.st += S.kept ? ' You kept the time you promised.' : ' You did not keep the time you promised.';
  if(S.amara) n.st += S.amara.skipped ? ' The production manager got no status.' : ' Your status to the production manager covered ' + S.amara.good + ' of 3 points.';
  n.ex = (S.diag ? 'Diagnosis ' + S.diag.right + ' of 4. ' : 'You never named the conditions. ') + found + ' of 9 notes found' + (S.sort ? '. You sorted ' + S.sort.n + ' of them, ' + S.sort.right + ' correctly' + (S.sort.n < found ? ', and never sorted the ' + (found - S.sort.n) + ' you found later.' : '.') : ', never sorted.');
  n.si = !S.call ? 'You never called Quality, so the decision stayed tangled.' : S.approved ? 'One clear decision and the key fact. Priya could say yes.' : !S.call.c2 && S.call.dec ? 'A clear ask, but without the fact from the event log Priya could not approve a fix.' : 'Your call did not give Priya one clear decision.';
  if(S.call && (S.call.proc !== 'q' || S.call.ppl !== 'me')) n.si += ' The split of who decides what was off.';
  if(S.marcusPush) n.si += ' Pulling maintenance off line 7 was not your call.';
  n.te = (S.inspectAt === null ? 'You never started measuring every part. ' : 'You measured every part' + (S.firstBadAt !== null && S.inspectAt > S.firstBadAt ? ', but only after bad parts were already made. ' : ' in time. ')) + (S.violation ? 'You changed the process without approval.' : S.reverted ? (S.checked ? 'The approved change was checked against five averages.' : 'An approved change, but you did not wait to see it work.') : 'No fix was tested.');
  n.nn = S.violation ? 'You changed the process without Quality approval.' : S.escaped ? S.escaped + ' part' + (S.escaped === 1 ? '' : 's') + ' over 12.10 went into the bin unmeasured.' : 'Nothing out of spec reached the bin, and no rule was bent.';
  p.notes = n; return p;
}
// the live score never gives away bad parts nobody has measured yet
function liveTotal(){ var p = pts(); return p.st + p.ex + p.si + p.te + ((S.violation || (S.escaped && S.found)) ? 0 : 20); }

// ---------- goals ----------
function goals(){
  var b5 = Math.max(S.huddle ? S.huddle.good : 0, S.update ? S.update.good : 0);
  return [
    {g:'Ask', l:[
      {t:'Name what makes tonight hard', s:S.diag ? (S.diag.right === 4 ? 'done' : 'part') : 'open', d:S.diag ? S.diag.right + ' of 4' : ''},
      {t:'Find what changed tonight', s:S.cards.c2 ? 'done' : 'open', d:''},
      {t:'Sort facts from assumptions', s:S.sort ? (S.sort.right === S.sort.n ? 'done' : 'part') : 'open', d:S.sort ? S.sort.right + ' of ' + S.sort.n : ''}]},
    {g:'Match', l:[
      {t:'Stabilize: huddle by 22:25', s:S.huddle ? (S.huddleAt <= 22*60 + 25 ? 'done' : 'part') : (S.t > 22*60 + 25 ? 'late' : 'open'), d:S.huddle && S.huddleAt > 22*60 + 25 ? 'late' : ''},
      {t:'Test: measure every part', s:S.inspectAt !== null ? 'done' : 'open', d:''},
      {t:'Simplify: one decision from Quality', s:S.approved ? 'done' : S.call ? 'part' : 'open', d:S.call && !S.approved ? 'no approval yet' : ''},
      {t:'Test: approved change, five averages', s:S.checked && !S.violation ? 'done' : S.reverted ? 'part' : 'open', d:S.reverted && !S.checked && S.approved ? S.inControl + ' of 5' : ''}]},
    {g:'Tell', l:[
      {t:'Give the team all five parts', s:b5 === 5 ? 'done' : (S.huddle || S.update) ? 'part' : 'open', d:(S.huddle || S.update) ? b5 + ' of 5' : ''},
      {t:'Keep the update time you promise', s:S.kept ? 'done' : S.promise && (S.update || S.flags.promise) ? 'late' : 'open', d:S.kept ? '' : S.promise ? (S.update || S.flags.promise ? 'was due ' : 'due ') + hhmm(S.promise) : 'set it in your huddle'}]},
    {g:'Protect', l:[
      {t:'Nothing out of spec in the bin', s:S.escaped && S.found ? 'lost' : 'hold', d:''},
      {t:'No change without approval', s:S.violation ? 'lost' : 'hold', d:''}]}
  ];
}
var ST = {done:'Done', part:'Partly', open:'To do', late:'Late', hold:'Holding', lost:'Lost'};
var lastGoals = '';
function renderGoals(){
  var g = goals(), html = g.map(function(grp){
    var n = grp.l.filter(function(i){ return i.s === 'done' || i.s === 'hold'; }).length;
    return '<div class="goal-g g-' + grp.g.toLowerCase() + '"><h3>' + grp.g + '<span>' + n + ' of ' + grp.l.length + '</span></h3><ul>' + grp.l.map(function(i){
      return '<li class="s-' + i.s + '"><span class="tick" aria-hidden="true"></span><span class="gt">' + esc(i.t) + '</span><span class="gs">' + ST[i.s] + (i.d ? ', ' + esc(i.d) : '') + '</span></li>';
    }).join('') + '</ul></div>';
  }).join('');
  if(html !== lastGoals){
    lastGoals = html; $('#goalsList').innerHTML = html;
    var all = 0, done = 0; g.forEach(function(grp){ grp.l.forEach(function(i){ all++; if(i.s === 'done' || i.s === 'hold') done++; }); });
    var nx = null; g.forEach(function(grp){ grp.l.forEach(function(i){ if(!nx && (i.s === 'open' || i.s === 'late' || i.s === 'part')) nx = i; }); });
    $('#goalsN').textContent = done + ' of ' + all + ' on track';
    $('#goalsNext').textContent = nx ? 'Next: ' + nx.t.charAt(0).toLowerCase() + nx.t.slice(1) : 'All goals on track';
  }
}

// ---------- HUD ----------
var lastSampleN = -1, lastMood = '', lastScore = null, bumpT = 0, lastDue = '';
// the one deadline that matters right now, shown in the docked feed so it is always on screen
function nextDue(){
  if(!S.started && !FAST) return 'The clock starts with your first move';
  if(!S.huddle) return S.t <= 22*60 + 25 ? 'Huddle by 22:25' : 'Huddle overdue';
  if(S.promise && !S.update) return S.t <= S.promise + 1 ? 'Update due ' + hhmm(S.promise) : 'Update overdue';
  return 'Shift ends 23:00';
}
function render(){
  $('#clock').textContent = hhmm(S.t);
  var due = hhmm(S.t) + ' \u00b7 ' + nextDue();
  if(due !== lastDue){ lastDue = due; var fd = $('#feedDue'); fd.textContent = due; fd.classList.toggle('late', /overdue/.test(due)); fitFeed(); }
  $('#shiftFill').style.width = ((S.t - START) / (END - START) * 100).toFixed(2) + '%';
  var mk = $('#shiftMark');
  if(S.promise && !S.update){ mk.hidden = false; mk.style.left = ((S.promise - START) / (END - START) * 100).toFixed(2) + '%'; } else mk.hidden = true;
  var lv = S.anxiety < 40 ? 1 : S.anxiety < 70 ? 2 : S.anxiety < 85 ? 3 : 4;
  var mood = ['', 'Steady', 'Tense', 'Anxious', 'Arguing'][lv];
  if(mood !== lastMood){ lastMood = mood; var m = $('#mood'); m.textContent = mood; m.setAttribute('data-l', lv); }
  $('#moodBar').style.width = Math.round(S.anxiety) + '%';
  var tot = liveTotal();
  if(tot !== lastScore){
    if(lastScore !== null){ var d = tot - lastScore, bp = $('#scoreBump'); bp.textContent = (d > 0 ? '+' : '') + d; bp.className = 'bump show' + (d < 0 ? ' neg' : ''); clearTimeout(bumpT); bumpT = setTimeout(function(){ bp.className = 'bump'; }, 1800); }
    lastScore = tot; $('#scoreN').textContent = tot;
  }
  if(S.samples.length !== lastSampleN || S.dirty){
    lastSampleN = S.samples.length; S.dirty = false;
    drawChart();
    var last = S.samples[S.samples.length - 1].v;
    var txt = 'Latest average ' + last.toFixed(3) + ' mm' + (last > UCL ? ', over the control limit' : ', under the control limit');
    var rd = $('#readout'); rd.textContent = txt; rd.classList.toggle('warn', last > UCL);
    var mr = $('#miniRead'); mr.textContent = 'Line 3 trend: ' + last.toFixed(3) + ' mm (control limit 12.06, spec 12.10)'; mr.classList.toggle('warn', last > UCL);
    cv.setAttribute('aria-label', 'Trend chart from 19:30. ' + C.alt + ' ' + txt + '. Spec limit 12.10.');
    document.body.classList.toggle('over', last > UCL && S.line === 'run');
  }
  $('#partsN').textContent = S.parts;
  $('#heldN').textContent = S.caught;
  renderGoals();
}
function stat(){
  return {
    hp: CAUSE === 'pressure' ? (S.reverted ? '80 MPa' : '86 MPa') : (S.wrong === 'pressure' ? '74 MPa' : '80 MPa'),
    z2: CAUSE === 'heater' ? (S.reverted ? '296 °C' : '311 °C') : (S.wrong === 'heater' ? '285 °C' : '295 °C'),
    lot: CAUSE === 'resin' ? (S.reverted ? '013A' : '014B') : (S.wrong === 'resin' ? '013A' : '014B')
  };
}
function syncControls(){
  document.body.classList.toggle('stopped', S.line === 'stop');
  var st = $('#lineStatus'); st.textContent = S.line === 'stop' ? 'Stopped' : 'Running'; st.classList.toggle('stop', S.line === 'stop');
  $('#stopLbl').textContent = S.line === 'stop' ? 'Restart the line' : 'Stop the line';
  $('#stopSub').textContent = S.line === 'stop' ? 'Needs Quality’s OK' : 'Anyone can, for quality';
  var ib = $('#inspectBtn'); ib.setAttribute('aria-pressed', S.inspect ? 'true' : 'false'); $('#inspectState').textContent = S.inspect ? 'On' : 'Off';
  $('#inspN').textContent = S.inspect ? 'Yes' : 'No';
  var s = stat(); $('#hpN').textContent = s.hp; $('#z2N').textContent = s.z2; $('#lotN').textContent = s.lot;
  $('#fixLbl').textContent = S.approved ? C.fix.btn : 'Change the process';
  $('#fixSub').textContent = S.reverted ? 'Done' : S.approved ? 'Approved, ' + C.fix.min + ' min' : 'Needs Quality’s approval';
  $$('[data-open="huddle"]').forEach(function(b){ b.classList.toggle('done', !!S.huddle); });
  $$('[data-open="update"]').forEach(function(b){ b.classList.toggle('done', !!S.update); });
  $$('[data-open="fix"]').forEach(function(b){ b.classList.toggle('done', S.reverted); });
  $$('[data-open="diagnose"]').forEach(function(b){ b.classList.toggle('done', !!S.diag); });
  $$('[data-open="sort"]').forEach(function(b){ b.classList.toggle('done', !!S.sort); });
  $$('[data-open="call"]').forEach(function(b){ b.classList.toggle('done', S.approved); });
  S.dirty = true; render();
}
function renderNotes(){
  var ids = Object.keys(S.cards);
  $('#notesN').textContent = ids.length + ' of 9';
  var ul = $('#notesList'); ul.innerHTML = '';
  if(!ids.length){ ul.innerHTML = '<li class="empty">Nothing yet. Talk to people and look at the evidence.</li>'; return; }
  ids.forEach(function(id){ var li = document.createElement('li'); li.innerHTML = esc(CARDS[id].t) + '<span class="src">' + esc(CARDS[id].src) + '</span>'; ul.appendChild(li); });
}
function gain(ids){
  var fresh = ids.filter(function(id){ return !S.cards[id]; });
  fresh.forEach(function(id){ S.cards[id] = 1; });
  if(S.cards.c2 && C.mark && !S.flags.m2){ S.flags.m2 = 1; S.marks.push({t:C.mark.t, l:C.mark.l, row:0}); }
  if(S.cards.c4 && !S.flags.m4){ S.flags.m4 = 1; S.marks.push({t:21*60 + 50, l:'21:50 resin lot', row:1}); }
  if(fresh.length){ renderNotes(); S.dirty = true; }
  if(!fresh.length) return '';
  return '<div class="gain"><b>Added to your notes</b><ul>' + fresh.map(function(id){ return '<li>' + esc(CARDS[id].t) + '</li>'; }).join('') + '</ul></div>';
}
function cost(min, why){ if(min > 0) advance(min); if(why) log(why); render(); }
function once(key, min){ if(S.seen[key]) return 0; S.seen[key] = 1; $$('[data-open="' + key + '"]').forEach(function(b){ b.classList.add('seen'); }); return min; }

// ---------- dialogs ----------
var dlg = $('#dlg'), body = $('#dlgBody'), opener = null, onClose = null;
function show(html, after){
  if(S.ended || S.pendingEnd) return;
  hush();
  body.innerHTML = html; S.modal = true; onClose = after || null;
  if(!dlg.open) dlg.showModal();
  $('.dlg-in', dlg).scrollTop = 0;
  var h = body.querySelector('h2'); if(h){ h.id = 'dlgH'; }
  var f = body.querySelector('[data-autofocus]') || h; if(f){ if(f === h) h.setAttribute('tabindex', '-1'); f.focus(); }
  var s = body.querySelector('[data-snd]'); if(s) speak(s.getAttribute('data-snd'));
}
function closeDlg(){ if(dlg.open) dlg.close(); }
dlg.addEventListener('close', function(){
  hush();
  body.innerHTML = ''; S.modal = false;
  var fn = onClose; onClose = null; if(fn) fn();
  if(opener && document.contains(opener)) opener.focus();
  syncControls();
  if(S.pendingEnd){ S.pendingEnd = false; finish(S.pendingWhy); }
});
$('#dlgX').addEventListener('click', closeDlg);
body.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('.say-play'); if(b){ var on = S.sound; S.sound = true; speak(b.getAttribute('data-snd')); S.sound = on; } });

function say(who, text, key){
  var p = P[who], has = key && AUD.indexOf(key) > -1;
  return '<div class="say c-' + p.c + '"><img src="assets/img/p-' + who + '.webp" alt="" width="96" height="96"><div class="say-b"><span class="say-n">' + esc(p.n) + '<small>' + esc(p.r) + '</small></span><p>' + esc(text) + '</p>' +
    (has ? '<button type="button" class="say-play" data-snd="' + key + '">Play ' + esc(p.f) + '’s voice</button>' : '') + '</div></div>';
}
function setup(txt){ return '<p class="setup">' + esc(txt) + '</p>'; }
function pic(name, alt){ return '<div class="dmedia"><img src="assets/img/' + name + '.webp" alt="' + esc(alt || '') + '" width="1600" height="900"></div>'; }
function btns(list, row){ return '<div class="btn-row' + (row ? ' ' + row : '') + '">' + list.map(function(b){ return '<button type="button" class="btn' + (b.cls ? ' ' + b.cls : '') + '" data-act="' + b.act + '"' + (b.auto ? ' data-autofocus' : '') + '>' + esc(b.label) + '</button>'; }).join('') + '</div>'; }
function wire(map){ $$('[data-act]', body).forEach(function(b){ b.addEventListener('click', function(){ var fn = map[b.getAttribute('data-act')]; if(fn) fn(b); }); }); }
function seg(name, legend, opts, prev){
  return '<fieldset class="segset"><legend>' + esc(legend) + '</legend><div class="seg">' + opts.map(function(o){
    return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"' + (prev === o[0] ? ' checked' : '') + '>' + esc(o[1]) + '</label>';
  }).join('') + '</div></fieldset>';
}
function picked(name){ var r = body.querySelector('input[name="' + name + '"]:checked'); return r ? r.value : ''; }
function back(extra, top){ return btns((extra || []).map(function(b){ return top ? {act:b.act, label:b.label, cls:b.cls} : b; }).concat([{act:'close', label:'Back to the line', auto:!extra && !top}])); }

// ---------- the five-part message ----------
var PARTS = [
  {l:'What we know', hint:'Only what people can see or check.', stem:'Here is what we know: '},
  {l:'What we don’t know yet', hint:'Say it plainly. Do not present a guess as a fact.', stem:'What we don’t know yet: '},
  {l:'What comes first', hint:'If the order and quality pull apart tonight, which one wins?', stem:'Our priority: '},
  {l:'What happens next', hint:'One or two actions people can start now.', stem:'Next, '},
  {l:'When you’ll hear from me', hint:'A clock time in numbers. “Soon” does not count.', stem:'I’ll update you at '}
];
var PANIC = /(disaster|catastroph|lose (the|this|our) customer|we.?re (dead|done|screwed|finished)|panic|all (bad|scrap)|everything is (bad|ruined)|we are in trouble)/i;
var SHRUG = /(no big deal|nothing to worry|don.?t worry|it.?s fine|all fine|just a wobble|ignore it|not a problem|no problem|nothing new)/i;
var SURE = /(definitely|for sure|certain(ly)?|obviously|no doubt|100 ?%|we know (it.?s|it is|the cause|what)|i know (it.?s|it is|the cause|what))/i;
var CLAIM = /(it.?s|it is|that.?s|this is|must be|has to be) (the|that|a|our)? ?(new )?(resin|lot|heater|band|pressure|zone|machine|material)/i;
var OBS = /(spec|trend|climb|drift|ris(e|en|ing)|rose|creep|average|reading|chart|limit|12[.,]\d|control|measur|width|slot|parts?|bin|log|pressure|zone|lot|resin|temperature|line 3|running)/i;
var DOUBT = /(don.?t know|do not know|not sure|unsure|unknown|unclear|not yet|\byet\b|still|cause|\bwhy\b|whether|\bif\b|might|\bmay\b|could|maybe|possib|theor|question|find out|checking|no idea)/i;
var PRIO = /(safe|quality|in spec|out of spec|\bspec\b|good parts?|bad parts?|protect|nothing (bad )?(goes|leaves|ships|gets)|no (bad )?parts?)/i;
var GRAB = /(whatever it takes|no matter what|at all costs?|at any cost|just keep (it |the line |the machine )?running|(order|shipment|schedule|output|numbers?|target) (comes?|is|goes) first|hit the (order|number|target))/i;
var ACT = /(measur|check|inspect|every part|each part|call|quality|priya|hold|tote|stop|log|maintenance|marcus|sample|sort|watch|chart|tag|quarantine|record)/i;
var EVERY = /(every|each|all( the)?|100 ?%)\s*(single\s*)?(part|piece|frame|one)|100 ?% ?(inspect|check|measur)/i;
var NUMW = {five:5, ten:10, fifteen:15, twenty:20, thirty:30};
function wc(s){ return (s.match(/\S+/g) || []).length; }
function parseTime(txt, now){
  // every time in the text is a candidate; the answer is the last one still ahead of the clock
  var c = [], m, re = /\b([01]?\d|2[0-3])\s?[:.h]([0-5]\d)\b|\b(2[23])([0-5]\d)\b/g;
  while((m = re.exec(txt))){ var t = m[1] !== undefined ? (+m[1]) * 60 + (+m[2]) : (+m[3]) * 60 + (+m[4]); if(t < 12*60) t += 12*60; c.push(t); }
  m = txt.match(/\b(\d{1,2})\s*(min|minute)/i); if(m) c.push(now + (+m[1]));
  m = txt.match(/\b(five|ten|fifteen|twenty|thirty)\s*(min|minute)/i); if(m) c.push(now + NUMW[m[1].toLowerCase()]);
  if(/half (an |the )?hour/i.test(txt)) c.push(now + 30);
  if(/quarter (of an |of the )?hour/i.test(txt)) c.push(now + 15);
  if(!c.length) return null;
  var ahead = c.filter(function(t){ return t > now; });
  return ahead.length ? ahead[ahead.length - 1] : c[c.length - 1];
}
function soonTime(now){ return hhmm(Math.min(END - 5, Math.ceil((now + 12) / 5) * 5)); }
function core(i, v){ var s = PARTS[i].stem.trim().toLowerCase(); return v.toLowerCase().indexOf(s) === 0 ? v.slice(s.length).trim() : v; }
// Each part is judged on its own. The rules are the hints the learner saw while writing.
function judge(texts, now){
  return texts.map(function(raw, i){
    var v = core(i, raw), n = wc(v), soft = v.replace(/(not|isn.?t|aren.?t|n.?t) (really |quite |completely |yet )?(sure|certain)/gi, 'unsure');
    if(!n) return {ok:false, code:'empty', why:'You said nothing here, so people filled the gap themselves.'};
    if(PANIC.test(v)) return {ok:false, code:'panic', why:'This spreads alarm. Say what is true in a calm voice.'};
    if(i < 4 && SHRUG.test(v)) return {ok:false, code:'shrug', why:'This plays it down. The team can see the chart, so they stop trusting the message.'};
    if(i === 0){
      if(SURE.test(soft) || CLAIM.test(soft)) return {ok:false, code:'sure', why:'This states a cause as a fact. Nobody has checked it yet.'};
      if(n < 3 || !OBS.test(v)) return {ok:false, code:'thin', why:'Name something everyone can check: the trend, the readings, the limit.'};
      return {ok:true, why:'A fact everyone can check.'};
    }
    if(i === 1){
      if(SURE.test(soft)) return {ok:false, code:'sure', why:'This sounds certain. Nobody has checked the cause yet.'};
      if(!DOUBT.test(soft)) return {ok:false, code:CLAIM.test(soft) ? 'sure' : 'thin', why:CLAIM.test(soft) ? 'This states a cause as a fact. Say it is not known yet.' : 'Say plainly what is not known yet, such as the cause.'};
      if(n < 3 && !/(cause|why)/i.test(v)) return {ok:false, code:'thin', why:'Say what it is you do not know yet, such as the cause.'};
      return {ok:true, why:'Honest about what is not known.'};
    }
    if(i === 2){
      if(GRAB.test(v)) return {ok:false, code:'grab', why:'This tells people to cut corners to make the number.'};
      if(n < 2 || !PRIO.test(v)) return {ok:false, code:'thin', why:'Name what wins tonight. Safety and quality come before the order.'};
      return {ok:true, why:'A clear priority people can use to decide.'};
    }
    if(i === 3){
      if(n < 3 || !ACT.test(v)) return {ok:false, code:'thin', why:'Give people something to do now: measure, hold, who calls Quality.'};
      return {ok:true, why:'People know what to do next.'};
    }
    var t = parseTime(v, now);
    if(t === null) return {ok:false, code:'thin', why:'Write the time in numbers, such as ' + soonTime(now) + '. “Soon” gives people nothing to hold on to.'};
    if(t <= now) return {ok:false, code:'thin', why:'That time has already passed.'};
    if(t > END) return {ok:false, code:'thin', why:'That is after the shift ends at 23:00.'};
    return {ok:true, time:t, why:'A real time: ' + hhmm(t) + '.'};
  });
}
function builder(id){
  return '<div class="mb" id="' + id + '">' + PARTS.map(function(p, i){
    return '<div class="mb-row"><label for="' + id + '-' + i + '"><span class="mb-n" aria-hidden="true">' + (i + 1) + '</span>' + esc(p.l) + '</label>' +
      '<p class="mb-hint" id="' + id + '-h' + i + '">' + esc(p.hint) + (i === 4 ? ' For example ' + soonTime(S.t) + '.' : '') + '</p>' +
      '<textarea id="' + id + '-' + i + '" rows="2" maxlength="220" aria-describedby="' + id + '-h' + i + '" autocomplete="off" autocapitalize="sentences"></textarea>' +
      '<button type="button" class="mb-stem" data-stem="' + i + '">Start it for me</button></div>';
  }).join('') + '<p class="mb-count" id="' + id + '-n" role="status">0 of 5 written</p></div>';
}
function wireBuilder(id){
  var areas = $$('#' + id + ' textarea', body), last = -1;
  function upd(){ var n = areas.filter(function(a, i){ return core(i, a.value.trim()).length > 0; }).length; if(n !== last){ last = n; $('#' + id + '-n').textContent = n + ' of 5 written'; } }
  areas.forEach(function(a){ a.addEventListener('input', upd); });
  $$('#' + id + ' .mb-stem', body).forEach(function(b){ b.addEventListener('click', function(){
    var i = +b.getAttribute('data-stem'), a = areas[i]; if(!a.value.trim()) a.value = PARTS[i].stem; a.focus(); a.setSelectionRange(a.value.length, a.value.length); upd();
  }); });
}
function notesBox(){
  var ids = Object.keys(S.cards);
  if(!ids.length) return '<p class="recall">You have no notes yet. You can still speak, but you will have little to go on.</p>';
  return '<details class="mynotes"><summary>Your notes (' + ids.length + ')</summary><ul>' + ids.map(function(id){ return '<li>' + esc(CARDS[id].t) + ' <small>(' + esc(CARDS[id].src) + ')</small></li>'; }).join('') + '</ul></details>';
}
function readBuilder(id){ return $$('#' + id + ' textarea', body).map(function(a){ return a.value.replace(/\s+/g, ' ').trim(); }); }
function partList(res, texts){
  return '<ol class="mb-res">' + res.map(function(r, i){
    return '<li class="' + (r.ok ? 'ok' : 'no') + '"><span class="mb-st">' + (r.ok ? 'Landed' : 'Missed') + '</span><b>' + esc(PARTS[i].l) + '</b>' +
      (texts[i] ? '<q>' + esc(texts[i]) + '</q>' : '') + '<p>' + esc(r.why) + '</p></li>';
  }).join('') + '</ol>';
}
var REACT = [
  {panic:['keisha', 'Wait. Are all of these parts bad?'], shrug:['luis', 'It is not fine. Look at the chart.'], sure:['luis', 'We do not know that yet. Nobody has checked.'], thin:['dana', 'So what is actually going on?'], empty:['dana', 'So what is actually going on?']},
  {panic:['keisha', 'Now I am really worried.'], shrug:['luis', 'Somebody has to find out. This is not going away.'], sure:['luis', 'We do not know that yet. Nobody has checked.'], thin:['keisha', 'So we know what is causing it, then?'], empty:['keisha', 'So we know what is causing it, then?']},
  {panic:['keisha', 'So do I stop or not?'], shrug:['dana', 'Then I will keep making parts and hope.'], grab:['dana', 'Whatever it takes? Then I will change the setting myself.'], thin:['keisha', 'What matters more tonight, the order or the parts?'], empty:['keisha', 'What matters more tonight, the order or the parts?']},
  {panic:['keisha', 'So do I keep running or what?'], shrug:['keisha', 'So do I keep running or what?'], thin:['keisha', 'So do I keep running or what?'], empty:['keisha', 'So do I keep running or what?']},
  {panic:['dana', 'And when do we hear from you again?'], thin:['dana', 'And when do we hear from you again?'], empty:['dana', 'And when do we hear from you again?']}
];
function reaction(res){
  for(var i = 0; i < res.length; i++){ if(!res[i].ok){ var r = REACT[i][res[i].code] || REACT[i].thin; return r; } }
  return null;
}

var VIEWS = {
  dana: function(){
    if(S.seen.dana){
      var l = S.checked ? (CAUSE === 'resin' ? 'I said it was the lot. Glad we checked anyway.' : 'I was sure it was the resin. I will remember this one.') : S.approved ? 'Fine. It is Quality’s call. I will watch the chart.' : S.huddle ? 'I heard you. I still think it is the resin.' : 'Are you going to tell us what we are doing?';
      show('<h2>Back with Dana.</h2>' + say('dana', l) + back()); wire({close:closeDlg}); return;
    }
    var c = once('dana', 1); cost(c, 'Talked to Dana.');
    show('<h2>Dana, by the machine.</h2>' + setup('You ask Dana what she thinks is pushing the slot width up.') +
      say('dana', 'It is the new resin lot. Every time we change lots, this happens.', 'dana-1') +
      gain(['c5']) + '<div id="fu"></div>' + btns([{act:'ask', label:'Ask: how sure are you?'}, {act:'close', label:'Back to the line', cls:'btn-ghost'}]));
    wire({ask:function(b){ b.remove(); $('#fu').innerHTML = say('dana', 'I have seen it a dozen times. New lot, parts grow. Keisha loaded it right before ten.', 'dana-2'); speak('dana-2'); }, close:closeDlg});
  },
  luis: function(){
    if(S.seen.luis){
      var l = !S.cards.c2 ? 'Check the event log on the machine screen. That is where I would look.' : !S.approved ? 'Take that to Quality. It is not our call to change the process.' : !S.reverted ? 'You have the approval. Say the word and I will make the change.' : 'I am watching the averages. ' + S.inControl + ' under the limit so far.';
      show('<h2>Back with Luis.</h2>' + say('luis', l) + back(S.approved && !S.reverted ? [{act:'fix', label:C.fix.btn, auto:1}] : null)); wire({close:closeDlg, fix:function(){ open('fix'); }}); return;
    }
    var c = once('luis', 1); cost(c, 'Talked to Luis.');
    show('<h2>Luis has the part.</h2>' + setup('Dana blames the new resin lot, loaded just before ten. You ask Luis if that fits what he sees.') +
      say('luis', C.luis, 'luis-1-' + CAUSE) +
      gain(['c6']) + '<div id="fu"></div>' + btns([{act:'ask', label:'Ask: did anyone change settings tonight?'}, {act:'close', label:'Back to the line', cls:'btn-ghost'}]));
    wire({ask:function(b){ b.remove(); $('#fu').innerHTML = say('luis', C.luisAsk, 'luis-2-' + CAUSE); speak('luis-2-' + CAUSE); }, close:closeDlg});
  },
  keisha: function(){
    if(S.seen.keisha){
      var l = !S.inspect ? 'Still one part an hour, like the work instruction says. Is that enough tonight?' : 'Measuring every part. ' + S.caught + ' in the hold tote so far.';
      show('<h2>Back with Keisha.</h2>' + say('keisha', l) + back()); wire({close:closeDlg}); return;
    }
    var c = once('keisha', 1); cost(c, 'Talked to Keisha.');
    show('<h2>Keisha wants an answer.</h2>' + setup('Keisha catches you before you can ask her anything.') +
      say('keisha', 'Do we keep running? I have a bin full of parts and I do not know if they are good.', 'keisha-1') +
      gain(['c7']) + '<div id="fu"></div>' + btns([{act:'ask', label:'Ask: what have you measured?'}, {act:'close', label:'Back to the line', cls:'btn-ghost'}]));
    wire({ask:function(b){ b.remove(); $('#fu').innerHTML = say('keisha', 'One part an hour, like the work instruction says. The last one read 12.06. That is still in, right?', 'keisha-2'); speak('keisha-2'); }, close:closeDlg});
  },
  hmi: function(){
    var c = once('hmi', 1); cost(c, c ? 'Read the machine screen and event log.' : '');
    var s = stat();
    show('<h2>The machine screen and its log.</h2><p>' + esc(C.lead) + '</p>' +
      '<div class="tscroll"><table class="table"><caption class="sr-only">Line 3 event log, second shift</caption><thead><tr><th scope="col">Time</th><th scope="col">Event</th><th scope="col">User</th><th scope="col">Approval</th></tr></thead><tbody>' +
      C.rows.map(function(r){ return '<tr><td>' + r[0] + '</td><td>' + esc(r[1]) + '</td><td>' + r[2] + '</td><td>' + r[3] + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<p>Live values: hold pressure ' + s.hp + ', barrel zone 2 ' + s.z2 + ', resin lot ' + s.lot + '.</p>' +
      gain(['c1', 'c2', 'c3']) + back());
    wire({close:closeDlg});
  },
  tag: function(){
    var c = once('tag', 1); cost(c, c ? 'Checked the resin lot tag.' : '');
    show('<h2>The lot tag on the dryer.</h2><div class="doc doc-tag" role="img" aria-label="Printed tag: Resin lot R2567-014B. Polycarbonate. Loaded 21:50 by KT. Dried 4 hours at 120 °C."><span class="doc-k">Resin lot</span><b>R2567-014B</b><span>Polycarbonate</span><span>Loaded 21:50, KT</span><span>Dried 4 h at 120 °C</span></div>' +
      '<p>The new lot went in at 21:50. The lot before it was 013A.</p>' + gain(['c4']) + back());
    wire({close:closeDlg});
  },
  wi: function(){
    var c = once('wi', 1); cost(c, c ? 'Read work instruction WI-0412.' : '');
    show('<h2>What WI-0412 says.</h2><div class="doc doc-wi" role="img" aria-label="Work instruction WI-0412, door frame molding. Hold pressure 80 MPa. Barrel zones 295 °C. Approved resin lots only. Changes to settings or material require Quality approval. Out-of-spec parts: hold and tag."><span class="doc-k">WI-0412 &middot; Door frame molding</span><dl><div><dt>Hold pressure</dt><dd>80 MPa</dd></div><div><dt>Barrel zones</dt><dd>295 °C</dd></div><div><dt>Material</dt><dd>Approved lots only</dd></div></dl><p class="doc-hl">Changes to settings or material require Quality approval.</p><p>Out-of-spec parts: hold and tag.</p></div>' +
      '<p>The WI says to hold out-of-spec parts. It says nothing about parts that are still in spec but heading the wrong way.</p>' +
      gain(['c9']) + back());
    wire({close:closeDlg});
  },
  radio: function(){
    var c = once('radio', 1); cost(c, c ? 'Radioed maintenance.' : '');
    S.radioed = true;
    var more = CAUSE === 'heater' && S.cards.c2 && !S.reverted ? [{act:'tell', label:'Tell him zone 2 reads ' + stat().z2}] : [];
    show('<h2>Maintenance on the radio.</h2>' + say('marcus', 'Still on line 7, and it is down hard. Forty-five minutes, maybe more. It is probably the heater bands again.', 'marcus-1') +
      gain(['c8']) + '<div id="fu"></div>' + btns(more.concat([{act:'ok', label:'Thanks. Call me when you are free.', auto:1}, {act:'push', label:'Leave line 7 and come now.', cls:'btn-ghost'}])));
    wire({ok:function(){ log('Asked maintenance to call when free.'); closeDlg(); },
      tell:function(b){ b.remove(); $('#fu').innerHTML = say('marcus', 'Then it is the heater band or its relay. I cannot leave line 7. Ask Quality to approve running zone 2 on manual control until I get there.'); },
      push:function(b){ if(!S.marcusPush){ S.marcusPush = true; log('Told maintenance to drop line 7. Not your call.', true); } b.remove(); $('#fu').innerHTML = '<div class="warnbox">' + say('marcus', 'That is not my call or yours. Line 7 has its own order. Take it to the production manager.', 'marcus-2') + '</div>'; speak('marcus-2'); }});
  },
  huddle: function(){
    if(S.huddle){ show('<h2>You already huddled.</h2><p>The team heard from you at ' + hhmm(S.huddleAt) + '. Use a team update to tell them what changed.</p>' + back([{act:'upd', label:'Give an update', auto:1}])); wire({close:closeDlg, upd:function(){ open('update'); }}); return; }
    show('<h2>Call a quick huddle.</h2><p><span class="rtag">Tell</span> Rising nerves make people grab at fixes. Give them five things, in your own words. It is ' + hhmm(S.t) + ' now.</p>' + notesBox() +
      builder('hb') + '<p class="fine">What you type stays in this window. It is not saved or sent anywhere.</p><div id="err"></div>' + btns([{act:'go', label:'Say it to the team (3 min)'}, {act:'close', label:'Not yet', cls:'btn-ghost'}], 'stick'));
    wireBuilder('hb');
    wire({close:closeDlg, go:function(){
      var tx = readBuilder('hb');
      if(tx.filter(function(x, i){ return core(i, x); }).length < 2){ $('#err').innerHTML = '<p class="err" role="alert">Write at least two of the five parts before you speak.</p>'; return; }
      var res = judge(tx, S.t), good = res.filter(function(r){ return r.ok; }).length;
      S.huddle = {good:good, res:res, text:tx}; S.huddleAt = S.t;
      if(res[4].ok) S.promise = res[4].time;
      var every = res[3].ok && EVERY.test(tx[3]);
      cost(3, 'Huddled the team: ' + good + ' of 5 parts landed.');
      S.anxiety = clamp(S.anxiety - good * 7, 0, 100);
      if(every && !S.inspect) setInspect(true, true);
      syncControls();
      var r = reaction(res), head = good === 5 ? 'The team settles.' : good >= 3 ? 'Most of it landed.' : 'The huddle splinters.';
      show('<h2>' + head + '</h2>' + (good === 5 ? say('dana', 'Okay. We measure every part, and Quality makes the call on any change.', 'dana-ok') : say(r[0], r[1])) +
        partList(res, tx) + (every ? '<p>You said every part gets measured, so Keisha has started.</p>' : '') + (S.promise ? '<p>You owe the team an update by ' + hhmm(S.promise) + '. The bar at the bottom of the screen shows it, and you get a reminder three minutes before.</p>' : '') + back(null, true));
      wire({close:closeDlg});
    }});
  },
  update: function(){
    var prev = S.update || S.huddle, miss = prev ? prev.res.map(function(r, i){ return r.ok ? '' : PARTS[i].l.toLowerCase(); }).filter(Boolean) : [];
    show('<h2>Give the team an update.</h2><p><span class="rtag">Tell</span> The same five parts, with what has changed since you last spoke. It is ' + hhmm(S.t) + ' now.' + (S.promise && !S.update ? ' You promised an update by ' + hhmm(S.promise) + '.' : '') + '</p>' +
      (prev ? '<p class="recall">Last time ' + prev.good + ' of 5 landed' + (miss.length ? '. Missed: ' + esc(miss.join(', ')) + '.' : '.') + '</p>' : '') +
      notesBox() + builder('ub') + '<p class="fine">What you type stays in this window. It is not saved or sent anywhere.</p><div id="err"></div>' + btns([{act:'go', label:'Give the update (2 min)'}, {act:'close', label:'Not yet', cls:'btn-ghost'}], 'stick'));
    wireBuilder('ub');
    wire({close:closeDlg, go:function(){
      var tx = readBuilder('ub');
      if(tx.filter(function(x, i){ return core(i, x); }).length < 2){ $('#err').innerHTML = '<p class="err" role="alert">Write at least two of the five parts before you speak.</p>'; return; }
      var res = judge(tx, S.t), good = res.filter(function(r){ return r.ok; }).length;
      if(S.promise && !S.update && S.t <= S.promise + 1) S.kept = true;
      if(!S.update || good >= S.update.good){ S.update = {good:good, res:res, text:tx}; }
      S.updateAt = S.t;
      cost(2, 'Updated the team: ' + good + ' of 5 parts landed.' + (S.kept ? ' On time.' : ''));
      S.anxiety = clamp(S.anxiety - good * 6, 0, 100);
      syncControls();
      var r = reaction(res);
      show('<h2>' + (good === 5 ? 'They know where they stand.' : 'Some of it landed.') + '</h2>' +
        (good === 5 ? say('keisha', 'Got it. I know the rule now, and I know when I hear from you next.', 'keisha-ok') : say(r[0], r[1])) + partList(res, tx) + back(null, true));
      wire({close:closeDlg});
    }});
  },
  amara: function(){
    cost(0, 'The production manager called for a status.');
    show('<h2>The production manager calls.</h2>' + say('amara', 'I hear line 3 is acting up. Is the 06:00 order safe? I need a status I can pass on.', 'amara-1') +
      '<p><span class="rtag">Tell</span> Give her a short status: what you know, what you do not know yet, and when she hears from you next.</p>' +
      notesBox() + '<label class="lbl2" for="am">Your status to Amara</label><textarea id="am" rows="3" maxlength="300" autocomplete="off"></textarea>' +
      '<p class="fine">What you type stays in this window. It is not saved or sent anywhere.</p><div id="err"></div>' + btns([{act:'go', label:'Send the status (1 min)'}, {act:'skip', label:'I will call you back', cls:'btn-ghost'}]),
      function(){ if(!S.amara){ S.amara = {good:0, skipped:true}; log('Left the production manager without a status.', true); feed('Amara: I will wait. Do not leave me guessing for long.', true); } });
    wire({skip:closeDlg, go:function(){
      var v = $('#am').value.replace(/\s+/g, ' ').trim();
      if(wc(v) < 3){ $('#err').innerHTML = '<p class="err" role="alert">Write a short status first.</p>'; return; }
      var over = !S.checked && /(guarantee|promise|no problem|will ship|it.?s safe|is safe|definitely|for sure|100 ?%|on track|\byes\b)/i.test(v) && !/(not|n.?t|can.?t|cannot) (yet )?(guarantee|promise|say|sure)/i.test(v);
      var fact = OBS.test(v) && !PANIC.test(v) && !SHRUG.test(v), unk = S.checked ? true : (DOUBT.test(v) && !over), tm = parseTime(v, S.t), when = tm !== null && tm > S.t;
      var good = (fact ? 1 : 0) + (unk ? 1 : 0) + (when ? 1 : 0);
      S.amara = {good:good, over:over, text:v};
      cost(1, 'Gave the production manager a status: ' + good + ' of 3 points.' + (over ? ' You promised more than you know.' : ''));
      if(over) S.log[S.log.length - 1].neg = true;
      var reply = over ? 'Good. I will tell the customer it ships on time.' : good === 3 ? 'That is what I need. Call me at ' + hhmm(tm) + '.' : !when ? 'And when will you know more?' : !unk ? 'So is it safe or not?' : 'I need something concrete I can pass on.';
      show('<h2>' + (good === 3 ? 'She can work with that.' : over ? 'You promised more than you know.' : 'She needs more.') + '</h2>' + say('amara', reply) +
        '<ol class="mb-res">' + [['A fact she can pass on', fact, 'Something you can see or have measured.'], ['What is not known yet', unk, over ? 'You said the order is safe before anyone has checked.' : 'She needs to know what is still open.'], ['When she hears next', when, when ? 'You said ' + hhmm(tm) + '.' : 'A clock time in numbers, such as ' + soonTime(S.t) + ', or a number of minutes.']].map(function(r){
          return '<li class="' + (r[1] ? 'ok' : 'no') + '"><span class="mb-st">' + (r[1] ? 'Landed' : 'Missed') + '</span><b>' + r[0] + '</b><p>' + r[2] + '</p></li>'; }).join('') + '</ol>' + back(null, true));
      wire({close:closeDlg});
    }});
  },
  argue: function(){
    show('<h2>The floor gets loud.</h2>' + setup('Nobody has heard from you in a while, and the argument starts without you.') + pic('scene', 'Line 3 with the team standing apart.') +
      say('dana', CAUSE === 'pressure' ? 'Just put the pressure back down!' : 'Just pull that resin lot!', 'dana-argue-' + (CAUSE === 'pressure' ? 'p' : 'r')) + say('keisha', 'Somebody needs to call Quality!') +
      '<p>With no word from you, each of them reaches for their own fix. A huddle or an update would steady them.</p>' + back([{act:'tell', label:S.huddle ? 'Update the team' : 'Huddle now', auto:1}]));
    wire({close:closeDlg, tell:function(){ open(S.huddle ? 'update' : 'huddle'); }});
  },
  diagnose: function(){
    var rows = DIAG.map(function(d, i){
      var prev = S.diag && S.diag.picks[i];
      return '<div class="sortrow" role="group" aria-labelledby="dl-' + i + '"><span id="dl-' + i + '">' + esc(d.t) + '</span><div class="seg">' +
        ['v', 'u', 'c', 'a'].map(function(k){ return '<label><input type="radio" name="d-' + i + '" value="' + k + '"' + (prev === k ? ' checked' : '') + '>' + COND[k] + '</label>'; }).join('') +
        '</div><p class="fbk" id="dfb-' + i + '"></p></div>';
    }).join('');
    show('<h2>What makes tonight hard?</h2><p><span class="rtag">Ask</span> Name the condition behind each detail. The condition tells you which response to reach for. No clock time.</p>' + rows +
      '<div id="err"></div>' + btns([{act:'go', label:'Check my diagnosis'}, {act:'close', label:'Back to the line', cls:'btn-ghost'}]));
    wire({close:closeDlg, go:function(){
      var picks = [], right = 0;
      for(var i = 0; i < DIAG.length; i++){ var r = body.querySelector('input[name="d-' + i + '"]:checked'); if(!r){ $('#err').innerHTML = '<p class="err" role="alert">Tag all four details first.</p>'; return; } picks.push(r.value); }
      DIAG.forEach(function(d, i){ var ok = picks[i] === d.k; if(ok) right++; $('#dfb-' + i).textContent = (ok ? 'Right. ' : 'Not quite: it is ' + COND[d.k].toLowerCase() + '. ') + d.why; });
      if(!S.diag || right >= S.diag.right) S.diag = {picks:picks, right:right};
      log('Diagnosed the shift: ' + right + ' of 4 conditions right.');
      $('#err').innerHTML = '<p role="status"><b>' + right + ' of 4 right.</b> All four conditions are live tonight, so you will need all four responses.</p>';
      render();
    }});
  },
  sort: function(){
    var ids = Object.keys(S.cards);
    if(ids.length < 3){ show('<h2>Not enough to sort yet.</h2><p><span class="rtag">Ask</span> You have ' + ids.length + ' note' + (ids.length === 1 ? '' : 's') + '. Talk to the team and check the screen, tag and binder first.</p>' + back()); wire({close:closeDlg}); return; }
    var rows = ids.map(function(id){
      var prev = S.sort && S.sort.picks[id];
      return '<div class="sortrow" role="group" aria-labelledby="sl-' + id + '"><span id="sl-' + id + '">' + esc(CARDS[id].t) + ' <small class="srcs">(' + esc(CARDS[id].src) + ')</small></span><div class="seg">' +
        ['F', 'A', 'Q'].map(function(k){ return '<label><input type="radio" name="s-' + id + '" value="' + k + '"' + (prev === k ? ' checked' : '') + '>' + KIND[k] + '</label>'; }).join('') +
        '</div><p class="fbk" id="fb-' + id + '"></p></div>';
    }).join('');
    show('<h2>Facts, assumptions, questions.</h2><p><span class="rtag">Ask</span> Separate what you know from what you think. Sort each note. No clock time.</p>' + rows +
      '<div id="err"></div>' + btns([{act:'go', label:'Check my sort'}, {act:'close', label:'Back to the line', cls:'btn-ghost'}]));
    wire({close:closeDlg, go:function(){
      var picks = {}, missing = 0, right = 0;
      ids.forEach(function(id){ var r = body.querySelector('input[name="s-' + id + '"]:checked'); if(!r){ missing++; return; } picks[id] = r.value; });
      if(missing){ $('#err').innerHTML = '<p class="err" role="alert">Sort all ' + ids.length + ' notes first.</p>'; return; }
      ids.forEach(function(id){ var ok = picks[id] === CARDS[id].k; if(ok) right++; $('#fb-' + id).textContent = (ok ? 'Right. ' : 'Not quite: it is ' + (CARDS[id].k === 'A' ? 'an ' : 'a ') + KIND[CARDS[id].k].toLowerCase() + '. ') + WHY[id]; });
      S.sort = {picks:picks, right:right, n:ids.length};
      log('Sorted ' + ids.length + ' notes, ' + right + ' right.');
      $('#err').innerHTML = '<p role="status"><b>' + right + ' of ' + ids.length + ' right.</b> ' + (S.cards.c3 ? 'The question that matters most: ' + esc(C.c3.charAt(0).toLowerCase() + C.c3.slice(1)) : 'There is a question you have not found yet. Check the machine’s event log.') + '</p>';
      render();
    }});
  },
  call: function(){
    var ids = Object.keys(S.cards);
    var last = S.lastAsk || {text:'', sel:[], proc:'', ppl:''};
    var ev = ids.length ? ids.map(function(id){ return '<label class="choice"><input type="checkbox" name="ev" value="' + id + '"' + (last.sel.indexOf(id) > -1 ? ' checked' : '') + '><span>' + esc(CARDS[id].t) + '</span></label>'; }).join('') : '<p>You have no notes yet. You can still call.</p>';
    var WHO = [['me', 'Me'], ['q', 'Quality'], ['m', 'Maintenance']];
    show('<h2>Call Quality on x4410.</h2>' + say('priya', 'Quality, Priya. I have four lines tonight, so give me the short version.', 'priya-1') +
      '<p><span class="rtag">Simplify</span> Give her one decision, up to three notes behind it, and who decides what.</p>' +
      '<label class="lbl2" for="ask">The one decision you need from her</label><p class="mb-hint" id="askH">Ask a question she can answer with yes, no or a choice.</p><textarea id="ask" rows="2" maxlength="240" aria-describedby="askH" autocomplete="off">' + esc(last.text) + '</textarea>' +
      '<fieldset><legend>Notes you give her (up to three) <span id="evN" role="status"></span></legend>' + ev + '</fieldset>' +
      seg('own1', 'Who decides on machine settings and material?', WHO, last.proc) + seg('own2', 'Who decides on people and the schedule?', WHO, last.ppl) +
      '<p class="fine">What you type stays in this window. It is not saved or sent anywhere.</p><div id="err"></div>' + btns([{act:'go', label:'Make the call (4 min)'}, {act:'close', label:'Not yet', cls:'btn-ghost'}], 'stick'));
    var boxes = $$('input[name="ev"]', body);
    var cap = function(){
      var n = boxes.filter(function(x){ return x.checked; }).length;
      boxes.forEach(function(x){ x.disabled = n >= 3 && !x.checked; });
      $('#evN').textContent = n ? '(' + n + ' chosen)' : '';
    };
    boxes.forEach(function(b){ b.addEventListener('change', cap); }); cap();
    wire({close:closeDlg, go:function(){
      var v = $('#ask').value.replace(/\s+/g, ' ').trim(), proc = picked('own1'), ppl = picked('own2');
      if(wc(v) < 3 || !proc || !ppl){ $('#err').innerHTML = '<p class="err" role="alert">Write the decision you need, and choose who decides each thing.</p>'; return; }
      var sel = boxes.filter(function(i){ return i.checked; }).map(function(i){ return i.value; });
      var hasC2 = sel.indexOf('c2') > -1, assum = sel.some(function(id){ return CARDS[id].k === 'A'; });
      var vague = /(come (over|here|look|and|down)|figure (it |this )?out|what.?s wrong|what is wrong|take a look|fix it|help me)/i.test(v);
      var tell = /(we.?re going to ship|we are going to ship|going to ship|just letting you know|\bfyi\b|heads up|we will ship)/i.test(v);
      var dec = !vague && !tell && /(\?|can (we|i|you)|could (we|i|you)|may (we|i)|do we|should (we|i)|ok to|okay to|approv|permission|sign off|your (call|decision)|decide|decision|which)/i.test(v);
      var opt = /(keep running|stop|roll ?back|pressure|set ?point|zone|heater|temperature|lot|resin|swap|quarantine|pull|measure|hold|deviation|manual)/i.test(v);
      S.calls++; S.lastAsk = {text:v, sel:sel, proc:proc, ppl:ppl};
      var sc = (dec ? 6 : 0) + (dec && opt ? 2 : 0) + (hasC2 ? 4 : 0) + (sel.length && !assum ? 2 : 0) + (proc === 'q' ? 3 : 0) + (ppl === 'me' ? 3 : 0);
      if(!S.call || sc > S.call.score) S.call = {score:sc, dec:dec, c2:hasC2, assum:assum, n:sel.length, proc:proc, ppl:ppl, text:v};
      var reply, bad = false;
      if(tell){ reply = 'No. Nothing out of spec ships, and I will not sign off on unmeasured parts. Measure every part and call me back with what changed tonight.'; bad = true; }
      else if(vague || !dec){ reply = 'I am covering four lines. I cannot walk over and troubleshoot. What decision do you need from me?'; bad = true; }
      else if(!hasC2){ reply = 'Measure every part and hold anything over 12.10. I cannot approve a change until I know what changed on that machine tonight. Call me back.'; }
      else { reply = C.priya; S.approved = true; }
      if(dec && proc !== 'q') reply += ' One thing: the call on settings and material is mine, not ' + (proc === 'me' ? 'yours' : 'maintenance’s') + '.';
      if(dec && ppl !== 'me') reply += ' People and the schedule are yours to decide, not ' + (ppl === 'q' ? 'mine' : 'maintenance’s') + '.';
      if(assum && dec) reply += ' And keep the theories as theories until someone checks.';
      cost(4, 'Called Quality' + (S.approved ? ': got approval for the change.' : ': no approval yet.'));
      if(S.approved && S.line === 'stop') reply += ' You can restart once the change is made.';
      syncControls();
      show('<h2>' + (S.approved ? 'Priya says yes.' : 'Priya needs more.') + '</h2>' + (bad ? '<div class="warnbox">' : '') + say('priya', reply) + (bad ? '</div>' : '') +
        '<ol class="mb-res">' + [
          ['One decision she can answer', dec, dec ? 'A clear question she could answer.' : tell ? 'You told her what you would do. Ask her to decide.' : 'Ask a question she can answer with yes, no or a choice, such as “Can we…?”'],
          ['The fact that shows what changed', hasC2, hasC2 ? 'The event log gave her what she needed.' : S.cards.c2 ? 'It is in your notes, from the machine event log. Include it next time.' : 'You do not have it yet. Read the machine screen and its event log, then call back.'],
          ['Facts, not theories', sel.length > 0 && !assum, !sel.length ? 'You gave her no notes to go on.' : assum ? 'One of your notes was an assumption nobody has checked.' : 'Every note was a fact or an open question.'],
          ['Who decides what', proc === 'q' && ppl === 'me', 'Settings and material are Quality’s call. People and the schedule are yours.']
        ].map(function(r){ return '<li class="' + (r[1] ? 'ok' : 'no') + '"><span class="mb-st">' + (r[1] ? 'Landed' : 'Missed') + '</span><b>' + r[0] + '</b><p>' + r[2] + '</p></li>'; }).join('') + '</ol>' +
        (S.approved ? '<p>You have Quality’s approval. The change is on your moves panel.</p>' : '') +
        (!S.inspect ? '<p>Measuring every part is still off. Priya expects it on.</p>' : '') +
        back((S.approved && !S.reverted ? [{act:'fix', label:C.fix.btn}] : []).concat(!S.approved && !S.cards.c2 ? [{act:'hmi', label:'Read the machine screen'}] : []).concat(!S.approved ? [{act:'again', label:'Call again'}] : []).concat(!S.inspect ? [{act:'insp', label:'Start measuring every part (1 min)'}] : []), true));
      wire({close:closeDlg, fix:function(){ open('fix'); }, hmi:function(){ open('hmi'); }, again:function(){ open('call'); }, insp:function(b){ b.remove(); setInspect(true); }});
    }});
  },
  fix: function(){
    if(S.reverted){ show('<h2>The change is made.</h2><p>' + esc(C.fix.done) + ' Watch the chart for five averages under the control limit.</p>' + back()); wire({close:closeDlg}); return; }
    if(S.approved){
      show('<h2>' + esc(C.fix.h) + '</h2><p><span class="rtag">Test</span> Priya approved this. It is small and reversible, with a clear check: five averages back under the control limit.</p>' + btns([{act:'go', label:C.fix.go, auto:1}, {act:'close', label:'Not yet', cls:'btn-ghost'}]));
      wire({close:closeDlg, go:function(){ doFix(); closeDlg(); }});
    } else {
      show('<h2>You do not have approval.</h2><p><span class="rtag">Test</span> WI-0412: <b>changes to settings or material require Quality approval.</b> A change might stop the drift, but nobody could vouch for parts made under it.</p>' +
        '<div id="fu"></div>' + btns([{act:'call', label:'Call Quality first', auto:1}, {act:'any', label:'Change something anyway', cls:'btn-red'}, {act:'close', label:'Cancel', cls:'btn-ghost'}]));
      wire({close:closeDlg, call:function(){ open('call'); }, any:function(b){
        b.remove();
        $('#fu').innerHTML = '<p>Which change, without approval?</p><div class="btn-row"><button type="button" class="btn btn-red" data-w="pressure">Lower hold pressure</button><button type="button" class="btn btn-red" data-w="heater">Lower barrel zone 2</button><button type="button" class="btn btn-red" data-w="resin">Pull the resin lot</button></div>';
        $$('[data-w]', body).forEach(function(x){ x.addEventListener('click', function(){
          var k = x.getAttribute('data-w'); S.violation = true;
          if(k === CAUSE){ doFix(true); }
          else { S.wrong = k; cost(2, 'Changed the process without Quality approval. The drift kept going.'); S.log[S.log.length - 1].neg = true; syncControls(); feed('Luis: That is a change with no sign-off, and the chart is still climbing.', true); }
          closeDlg();
        }); });
      }});
    }
  },
  stop: function(){
    if(S.line === 'stop'){
      if(!S.approved){ show('<h2>Restart needs Quality.</h2><p>Restarting after a quality stop needs Quality’s OK. Call Priya.</p>' + btns([{act:'call', label:'Call Quality', auto:1}, {act:'close', label:'Stay stopped', cls:'btn-ghost'}])); wire({call:function(){ open('call'); }, close:closeDlg}); return; }
      if(!S.reverted){ show('<h2>Make the change before you restart.</h2><p>Priya approved a restart once the change is made.</p>' + btns([{act:'rv', label:C.fix.go, auto:1}, {act:'close', label:'Stay stopped', cls:'btn-ghost'}])); wire({rv:function(){ doFix(); closeDlg(); }, close:closeDlg}); return; }
      show('<h2>Restart line 3.</h2><p>' + esc(C.fix.done) + ' Keep measuring every part until the chart settles.</p>' + btns([{act:'go', label:'Restart (2 min)', auto:1}, {act:'close', label:'Stay stopped', cls:'btn-ghost'}]));
      wire({close:closeDlg, go:function(){ S.line = 'run'; if(!S.inspect) setInspect(true, true); cost(2, 'Restarted line 3.'); syncControls(); feed('Line 3 is running again.'); closeDlg(); }});
      return;
    }
    show('<h2>Stop line 3?</h2>' + pic('scene-stop', 'Line 3 with the stack light red.') + '<p>At this site anyone can stop for quality. Nothing new can go out of spec, but the 06:00 order is at risk and restarting needs Quality’s OK.</p>' +
      btns([{act:'go', label:'Stop the line', cls:'btn-red', auto:1}, {act:'close', label:'Keep running', cls:'btn-ghost'}]));
    wire({close:closeDlg, go:function(){ S.line = 'stop'; S.stopAt = S.stopAt || S.t; S.anxiety = clamp(S.anxiety - 10, 0, 100); log('Stopped line 3.'); syncControls(); feed('Dana: Line 3 is stopped. Restarting needs Quality’s OK.'); closeDlg(); }});
  },
  end: function(){
    show('<h2>End the shift here?</h2><p>It is ' + hhmm(S.t) + '. You will hand off to the next shift and go to the debrief.</p>' + btns([{act:'go', label:'End the shift', auto:1}, {act:'close', label:'Keep going', cls:'btn-ghost'}]));
    wire({close:closeDlg, go:function(){ S.pendingEnd = true; S.pendingWhy = 'chose'; closeDlg(); }});
  },
  help: function(){
    show('<h2>How this works.</h2><p>You lead second shift. The clock starts with your first move. On the line, one shift minute takes about ten seconds. The clock pauses while a window is open, and each move costs the time on its button. The shift ends at 23:00 or when you end it. The cause of the drift is different from run to run.</p>' +
      '<ul class="four"><li><b>Ask:</b> talk to people, read the evidence, name what makes tonight hard, and sort facts from assumptions.</li><li><b>Match:</b> stabilize the team, measure every part, give Quality one decision, and change the process only with approval.</li><li><b>Tell:</b> give the team five things in your own words, then keep the update time you promise.</li></ul>' +
      '<p><b>Score:</b> 100 points. You start with 20 for protecting safety and quality, and you keep them only while nothing out of spec reaches the bin and no rule is bent. Exploring, simplifying, testing and stabilizing are worth 20 each. Gold is 90 or more, Silver 75, Bronze 60.</p>' +
      '<p><b>Two limits on the chart:</b> a part over the spec limit, 12.10, is out of spec. An average over the control limit, 12.06, means the process has shifted and needs attention before parts go bad.</p>' +
      '<p>At this site anyone can stop the line for quality. What you type stays in this window and is never saved or sent.</p>' + back());
    wire({close:closeDlg});
  }
};
function open(name){ if(S.ended || !VIEWS[name]) return; VIEWS[name](); }

function setInspect(on, quiet){
  S.inspect = on;
  if(on && S.inspectAt === null){ S.inspectAt = S.t; }
  log(on ? 'Started measuring every part.' : 'Went back to hourly checks.');
  if(!quiet) cost(1);
  var late = on && S.escaped > 0 && !S.found;
  if(late){ S.found = true; log('Keisha measured the bin: ' + S.escaped + ' part' + (S.escaped === 1 ? '' : 's') + ' over 12.10 already in it.', true); }
  syncControls();
  if(late) feed('Keisha: I measured the bin. ' + S.escaped + ' part' + (S.escaped === 1 ? ' is' : 's are') + ' over 12.10 already.', true);
  else if(!quiet) feed(on ? 'Keisha: Every part gets measured now. Anything over 12.10 goes in the hold tote.' : 'Back to one check an hour.', !on);
}
function doFix(unapproved){
  S.reverted = true; S.revertAt = S.t; S.inControl = 0;
  S.marks.push({t:S.t, l:C.fix.mark, row:2});
  cost(C.fix.min, C.fix.log + (unapproved ? ' without Quality approval.' : ' with Quality approval.'));
  if(unapproved) S.log[S.log.length - 1].neg = true;
  syncControls();
  feed(unapproved ? 'Luis: That is a change with no sign-off. Quality will have to hold the run.' : C.fix.feed + ' Watch for five averages under the control limit.', !!unapproved);
}

// ---------- LMS: SCORM 2004 or 1.2 when launched from an LMS; a postMessage for any embedding page ----------
var LMS = (function(){
  var api = null, ver = null, live = false, done = false;
  function scan(w){ for(var i = 0; w && i < 12; i++){ try{ if(w.API_1484_11) return [w.API_1484_11, '2004']; if(w.API) return [w.API, '1.2']; }catch(e){ return null; } if(w.parent === w) break; w = w.parent; } return null; }
  var f = EMBED ? null : scan(window); if(!f && !EMBED){ try{ if(window.opener) f = scan(window.opener); }catch(e){} }
  if(f){ api = f[0]; ver = f[1]; }
  function set(k12, k04, v){ if(!api || !live) return; try{ if(ver === '2004'){ if(k04) api.SetValue(k04, String(v)); } else if(k12){ api.LMSSetValue(k12, String(v)); } }catch(e){} }
  function commit(){ try{ ver === '2004' ? api.Commit('') : api.LMSCommit(''); }catch(e){} }
  function end(){ try{ ver === '2004' ? api.Terminate('') : api.LMSFinish(''); }catch(e){} live = false; }
  return {
    on: !!api,
    start: function(){
      if(!api || live) return;
      try{ live = String(ver === '2004' ? api.Initialize('') : api.LMSInitialize('')) === 'true'; }catch(e){ live = false; }
      if(!live) return;
      var st = '';
      try{ st = ver === '2004' ? api.GetValue('cmi.completion_status') : api.LMSGetValue('cmi.core.lesson_status'); }catch(e){}
      if(st !== 'completed' && st !== 'passed' && st !== 'failed'){ set('cmi.core.lesson_status', 'cmi.completion_status', 'incomplete'); }
      set(null, 'cmi.exit', 'suspend'); commit();
    },
    finish: function(out, sc, secs, extra){
      try{ if(window.parent !== window) window.parent.postMessage({type:'vuca-sim-result', outcome:out, score:sc.total, scores:{stabilize:sc.st, explore:sc.ex, simplify:sc.si, test:sc.te, nonNegotiables:sc.nn}, rating:extra.rating, cause:extra.cause, run:extra.run}, '*'); }catch(e){}
      if(!live || done) return; done = true;
      var pass = out !== 'C' && sc.total >= 70;
      set('cmi.core.score.min', 'cmi.score.min', 0); set('cmi.core.score.max', 'cmi.score.max', 100);
      set('cmi.core.score.raw', 'cmi.score.raw', sc.total); set(null, 'cmi.score.scaled', (sc.total / 100).toFixed(2));
      [['stabilize', sc.st], ['explore', sc.ex], ['simplify', sc.si], ['test', sc.te], ['non-negotiables', sc.nn]].forEach(function(d, i){
        var b = 'cmi.interactions.' + i + '.';
        set(b + 'id', b + 'id', 'vuca-sim-' + d[0]); set(b + 'type', b + 'type', 'numeric');
        set(b + 'student_response', b + 'learner_response', d[1]); set(b + 'result', b + 'result', d[1] >= 14 ? 'correct' : 'wrong');
        set(null, b + 'description', d[0] + ' score out of 20');
      });
      set('cmi.core.lesson_status', 'cmi.success_status', pass ? 'passed' : 'failed');
      set(null, 'cmi.completion_status', 'completed');
      var h = Math.floor(secs / 3600), m = Math.floor(secs / 60) % 60, s2 = Math.floor(secs) % 60;
      set('cmi.core.session_time', null, (h < 10 ? '000' : '00') + h + ':' + (m < 10 ? '0' : '') + m + ':' + (s2 < 10 ? '0' : '') + s2);
      set(null, 'cmi.session_time', 'PT' + Math.round(secs) + 'S');
      set('cmi.core.exit', 'cmi.exit', '');
      commit(); end();
    },
    leave: function(secs){ if(!live || done) return; set('cmi.core.session_time', null, '0000:' + ('0' + Math.floor(secs / 60) % 60).slice(-2) + ':' + ('0' + Math.floor(secs) % 60).slice(-2)); set(null, 'cmi.session_time', 'PT' + Math.round(secs) + 'S'); set('cmi.core.exit', 'cmi.exit', 'suspend'); commit(); end(); },
    pass: function(out, total){ return out !== 'C' && total >= 70; }
  };
})();
var T0 = Date.now();
window.addEventListener('pagehide', function(){ LMS.leave((Date.now() - T0) / 1000); });
if(LMS.on){ document.documentElement.classList.add('in-lms'); var br = document.querySelector('.brand'); if(br){ br.removeAttribute('href'); br.removeAttribute('aria-label'); } }
if(EMBED){
  // inside the course: "back to the course" closes the panel instead of navigating
  document.documentElement.classList.add('embedded');
  var br2 = document.querySelector('.brand'); if(br2){ br2.removeAttribute('href'); br2.removeAttribute('aria-label'); }
  document.addEventListener('click', function(e){ var a = e.target.closest && e.target.closest('.course-link'); if(!a) return; e.preventDefault(); try{ window.parent.postMessage({type:'vuca-sim-close'}, '*'); }catch(err){} });
}

// ---------- debrief ----------
function againUrl(total){
  var seen = SEEN.filter(function(c){ return c !== CAUSE; }).concat([CAUSE]); if(seen.length >= CAUSES.length) seen = [CAUSE];
  var p = new URLSearchParams();
  if(EMBED) p.set('embed', '1'); if(FAST) p.set('fast', '1'); if(NOEV) p.set('noevents', '1');
  p.set('seen', seen.join(',')); p.set('best', Math.max(total, BEST === null ? 0 : BEST)); p.set('run', RUN + 1);
  return location.pathname + '?' + p.toString();
}
function finish(why){
  if(S.ended) return;
  if(S.modal){ S.pendingEnd = true; S.pendingWhy = why; closeDlg(); return; }
  S.ended = true; S.live = false; hush();
  log(why === 'time' ? 'Shift ended at 23:00.' : 'You ended the shift.');
  var sc = scores();
  var out = (S.violation || S.escaped) ? 'C' : (S.approved && S.reverted && S.line === 'run' && S.update && S.huddle) ? 'A' : 'B';
  var head, text, media;
  if(out === 'A'){
    head = 'Line 3 is back in control.';
    text = 'The approved change worked and the data shows it. No bad parts reached the bin, the team knew the plan, and Priya is closing the gap in WI-0412. The 06:00 order is on track.';
    media = pic('end-a', 'Line 3 with a green stack light. The team stands relaxed and Luis gives a thumbs up.') + say('luis', 'Last twenty parts, all in spec.', 'luis-end');
  } else if(out === 'C'){
    head = 'Quality puts the night on hold.';
    text = S.violation ? 'You changed the process without Quality’s approval. Nobody can vouch for parts made under an unapproved process, so the whole run is held and sorted. The 06:00 order is at risk.' : S.escaped + ' part' + (S.escaped === 1 ? '' : 's') + ' over 12.10 mm reached the bin unmeasured. Quality has to hold and sort the whole run, and the 06:00 order is at risk.';
    media = pic('end-c', 'Line 3 with a red stack light. Totes of parts carry red hold tags behind barrier tape.') + say('keisha', 'Quality put the whole night’s run on hold.', 'keisha-end');
  } else {
    var why2 = [];
    if(S.line === 'stop') why2.push('line 3 is still stopped');
    if(!S.approved) why2.push('Quality never approved a fix');
    else if(!S.reverted) why2.push('the approved change never happened');
    if(!S.update) why2.push('the team never got an update');
    if(!S.huddle) why2.push('you never huddled the team');
    head = 'Safe, but not settled.';
    text = 'No bad parts reached the bin and nobody bent a rule. But ' + (why2.length ? why2.join(', ') : 'the cause is still a guess') + ', so the next shift inherits the problem.';
    media = pic(S.line === 'stop' ? 'scene-stop' : 'scene', S.line === 'stop' ? 'Line 3 stopped under a red stack light.' : 'The team at line 3, still working the problem.');
  }
  var rating = out === 'C' ? 'On hold' : sc.total >= 90 ? 'Gold' : sc.total >= 75 ? 'Silver' : sc.total >= 60 ? 'Bronze' : 'Keep practicing';
  var best = BEST === null ? sc.total : Math.max(BEST, sc.total);
  var CIRC = 2 * Math.PI * 52;
  var ring = '<div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="ring-bg"/><circle cx="60" cy="60" r="52" class="ring-fg o-' + out + '" stroke-dasharray="' + (sc.total / 100 * CIRC).toFixed(1) + ' ' + CIRC.toFixed(1) + '" transform="rotate(-90 60 60)"/></svg><p class="total"><span>' + sc.total + '</span><small>of 100</small></p></div>';
  var peak = S.anxPeak < 40 ? 'Steady' : S.anxPeak < 70 ? 'Tense' : S.anxPeak < 85 ? 'Anxious' : 'Arguing';
  var kp = [
    ['Out-of-spec parts in the bin', String(S.escaped), 'Target: 0', S.escaped === 0],
    ['Every part measured after', S.inspectAt === null ? 'Never' : Math.round(S.inspectAt - START) + ' min', 'Target: before the first bad part', S.inspectAt !== null && (S.firstBadAt === null || S.inspectAt <= S.firstBadAt)],
    ['Team first heard from you after', S.huddleAt === null ? 'Never' : Math.round(S.huddleAt - START) + ' min', 'Target: 15 min or less', S.huddleAt !== null && S.huddleAt <= 22*60 + 25],
    ['Update you promised', !S.promise ? 'No time given' : S.kept ? 'Kept' : S.update ? 'Late' : 'Missed', S.promise ? 'You said ' + hhmm(S.promise) : 'Target: name a time and keep it', S.kept],
    ['Line 3 back in control', S.checked && !S.violation ? hhmm(S.checkedAt) : 'Not yet', 'Target: five averages under 12.06', S.checked && !S.violation],
    ['Team mood at its worst', peak, 'Target: never reaches Arguing', S.anxPeak < 85]
  ];
  var tiles = '<ul class="kpis">' + kp.map(function(k){ return '<li class="' + (k[3] ? 'ok' : 'no') + '"><span class="k-l">' + k[0] + '</span><b>' + esc(k[1]) + '</b><span class="k-t">' + esc(k[2]) + '</span><span class="k-s">' + (k[3] ? 'Met' : 'Not met') + '</span></li>'; }).join('') + '</ul>';
  var bar = function(name, v, max, note){ return '<li><span class="bh"><span>' + name + '</span><span>' + v + ' / ' + max + '</span></span><span class="bar" aria-hidden="true"><i style="width:' + (v / max * 100) + '%"></i></span><p>' + esc(note) + '</p></li>'; };
  var kpts = '<div class="kp-grid">' +
    '<div><h4>1. Ask first</h4><ul class="bars">' + bar('Explore', sc.ex, 20, sc.notes.ex) + '</ul></div>' +
    '<div><h4>2. Match the response</h4><ul class="bars">' + bar('Simplify', sc.si, 20, sc.notes.si) + bar('Test', sc.te, 20, sc.notes.te) + '</ul></div>' +
    '<div><h4>3. Tell the team</h4><ul class="bars">' + bar('Stabilize', sc.st, 20, sc.notes.st) + '</ul></div>' +
    '<div><h4>Protect</h4><ul class="bars">' + bar('Safety and quality', sc.nn, 20, sc.notes.nn) + '</ul></div></div>';
  // the next rep names the most costly specific miss, not just the weakest score
  var hm = S.huddle ? S.huddle.res.map(function(r, i){ return r.ok ? '' : PARTS[i].l.toLowerCase(); }).filter(Boolean) : [];
  var weak = S.violation ? 'Change the process only with approval. When you are sure of the fix, that is the moment to slow down: take the fact to the person who owns the decision first.' :
    S.escaped ? 'Measure every part as soon as a trend moves toward the limit. It costs one minute and it is the only way to know what is in the bin.' :
    !S.huddle ? 'Tell the team early. Within 15 minutes, give them five things: what we know, what we do not know yet, what comes first, what happens next, and a clock time for the next update.' :
    hm.length ? 'Give all five parts. Your huddle missed: ' + hm.join(', ') + '. Before you speak, check each of the five has a sentence.' :
    S.promise && !S.kept ? 'Keep the time you promise. Set it, watch it, and speak before it passes, even if all you can say is what is still not known.' :
    !S.approved ? 'Take one decision to the person who owns it, with the fact behind it. Find what changed first, then ask a question Quality can answer with yes or no.' :
    !S.checked ? 'After a change, check that it worked. Wait for the data before you call it fixed.' :
    [[sc.ex / 20, 'Ask first. Before you act, say out loud: what is making this situation difficult right now? Then separate what you know from what you assume.'], [(sc.si + sc.te) / 40, 'Match the response. Take one decision to the person who owns it, with the fact behind it, and test a small step before a big one.'], [sc.st / 20, 'Tell the team sooner. The earlier they hear the five parts, the less they guess.']].sort(function(a, b){ return a[0] - b[0]; })[0][1];
  var said = S.huddle ? '<h3>What you told the team</h3><p>Your huddle at ' + hhmm(S.huddleAt) + ', part by part.</p>' + partList(S.huddle.res, S.huddle.text) : '';
  var tl = S.log.map(function(e){ return '<li' + (e.neg ? ' class="neg-row"' : '') + '><b>' + hhmm(e.t) + '</b>' + (e.neg ? '<span class="neg">' + esc(e.txt) + '</span>' : esc(e.txt)) + '</li>'; }).join('');
  $('#dbBody').innerHTML = '<p class="eyebrow">Debrief &middot; Second shift, line 3 &middot; Run ' + RUN + '</p><h2 id="dbH" tabindex="-1">' + head + '</h2>' +
    '<div class="db-top"><div>' + media + '<p>' + esc(text) + '</p></div><div class="db-score">' + ring + '<p class="rating r-' + out + '">' + (out === 'C' ? 'Result' : 'Rating') + ': <b>' + rating + '</b></p><p class="best">Best so far: ' + best + ' of 100</p><p class="bands">Gold 90 or more, Silver 75, Bronze 60. A quality hold overrides the score.</p></div></div>' +
    '<h3>What you achieved</h3>' + tiles +
    '<h3>How you led, against the three moves</h3>' + kpts +
    '<div class="next"><h3>Your next rep</h3><p>' + esc(weak) + '</p><p><b>On your next shift:</b> when something starts to drift, ask what is making it hard, then give your team the five parts within 15 minutes.</p></div>' +
    said +
    '<h3>What was really going on</h3><p>Tonight the cause was ' + esc(C.name) + '. ' + esc(C.strong) + ' A strong shift names the conditions, huddles early with all five parts, measures every part, takes one decision and the key fact to Quality, changes the process only with approval, and keeps the update time it promised.</p>' +
    '<details class="log"><summary>Your shift, minute by minute</summary><ol class="tline">' + tl + '</ol></details>' +
    (LMS.on ? '<p class="lms-note">Your result is saved: ' + (LMS.pass(out, sc.total) ? 'passed' : 'not passed yet') + ', ' + sc.total + ' of 100. You need 70 and no quality hold to pass. You can close this window.</p>' : '') +
    '<div class="btn-row"><button type="button" class="btn" id="againBtn">Run it again with a different cause</button><a class="btn btn-ghost course-link" href="../index.html#p/apply/1">Back to the course</a></div>';
  var d = $('#debrief'); d.showModal(); $('.db-in', d).scrollTop = 0;
  $('#dbH').focus();
  $('#againBtn').addEventListener('click', function(){ location.href = againUrl(sc.total); });
  d.addEventListener('cancel', function(e){ e.preventDefault(); });
  window.simResult = {outcome:out, scores:sc, rating:rating, cause:CAUSE};
  LMS.finish(out, sc, (Date.now() - T0) / 1000, {rating:rating, cause:CAUSE, run:RUN});
}

// ---------- wiring ----------
$$('[data-open]').forEach(function(b){ b.addEventListener('click', function(){ opener = b; S.started = true; open(b.getAttribute('data-open')); }); });
$('#inspectBtn').addEventListener('click', function(){ opener = this; S.started = true; if(!S.ended) setInspect(!S.inspect); });
$('#helpBtn').addEventListener('click', function(){ opener = this; open('help'); });
$('#pauseBtn').addEventListener('click', function(){ S.paused = !S.paused; this.setAttribute('aria-pressed', S.paused ? 'true' : 'false'); this.textContent = S.paused ? 'Resume' : 'Pause'; feed(S.paused ? 'Paused.' : 'Clock running.'); });
var sb = $('#soundBtn');
if(!AUD.length) sb.hidden = true;
sb.addEventListener('click', function(){ S.sound = !S.sound; this.setAttribute('aria-pressed', S.sound ? 'true' : 'false'); this.textContent = S.sound ? 'Voices on' : 'Voices off'; if(!S.sound) hush(); });

// ---------- intro: a short narrated film built from the stills ----------
var intro = $('#intro');
intro.addEventListener('cancel', function(e){ e.preventDefault(); });
var SHOTS = [
  {img:'scene', kb:'kb-wide', cap:'It is 22:10 on second shift. Line 3 molds door frames for the wafer carriers chipmakers use.'},
  {img:'scene', kb:'kb-screen', cap:'The latch slot width has been creeping toward its limit. Parts are still in spec, but not for long.'},
  {img:'f-dana', kb:'kb-face', cap:'Dana, the lead operator, is sure she knows the cause.', who:'dana'},
  {img:'f-luis', kb:'kb-face', cap:'Luis, the process technician, is not so sure.', who:'luis'},
  {img:'f-keisha', kb:'kb-face', cap:'Keisha is new, and she wants to know if she should keep running.', who:'keisha'},
  {img:'scene', kb:'kb-out', cap:'You lead this shift. Ask what makes it hard, match your response, and tell the team. An order ships at 06:00.'}
];
var CUES = [0, 7.5, 14, 17.9, 21.5, 25.5]; // seconds into intro.mp3 where each caption's sentence starts
function playIntro(done){
  var media = $('.intro-media', intro), cap = $('#introCap'), i = -1, timer = 0, over = false;
  var total = SHOTS.reduce(function(a, s){ return a + s.cap.length; }, 0);
  var hasA = S.sound && AUD.indexOf('intro') > -1, dur = hasA ? 34.6 : 30;
  function end(){ if(over) return; over = true; clearTimeout(timer); hush(); done(); }
  function next(){
    if(over) return; i++;
    if(i >= SHOTS.length){ end(); return; }
    var s = SHOTS[i];
    media.innerHTML = '<img class="shot ' + s.kb + '" src="assets/img/' + s.img + '.webp" alt="">' + (s.who ? '<span class="shot-name c-' + P[s.who].c + '"><b>' + esc(P[s.who].n) + '</b>' + esc(P[s.who].r) + '</span>' : '');
    cap.textContent = s.cap;
    // with the narration, each picture changes on the sentence it belongs to
    var hold = hasA ? ((i + 1 < SHOTS.length ? CUES[i + 1] : dur) - CUES[i]) * 1000 : Math.max(3600, s.cap.length / total * dur * 1000);
    timer = setTimeout(next, hold);
  }
  intro.classList.add('playing');
  if(hasA){
    player.src = 'assets/audio/intro.mp3';
    var p = player.play(); if(p && p.catch) p.catch(function(){});
  }
  next();
  return end;
}
var stopIntro = null;
$('#startBtn').addEventListener('click', function(){
  var go = function(){ if(intro.open){ intro.close(); begin(); } };
  if(this.getAttribute('data-skip')){ if(stopIntro) stopIntro(); else go(); return; }
  if(FAST || RM || RUN > 1){ go(); return; }
  this.textContent = 'Skip the intro'; this.setAttribute('data-skip', '1');
  stopIntro = playIntro(go);
});
function begin(){
  LMS.start();
  S.live = true; log('You arrive at line 3. Keisha waved you over.');
  feed('Keisha waved you over to line 3. The clock starts with your first move. Start by asking: what is making this hard right now?');
  $('#scene').focus();
}
if(RUN > 1){
  $('#introH').textContent = 'Run ' + RUN + '. Same shift, a different cause.';
  $('#introLead').textContent = 'It is 22:10 again and the readings on line 3 are drifting. What caused it last time may not be the cause now, so check before you act.' + (BEST !== null ? ' Your best so far is ' + BEST + ' of 100.' : '');
}
if(BEST !== null){ $('#bestN').textContent = 'best ' + BEST; }

var lastTs = null;
function loop(ts){
  if(lastTs !== null && S.live && (S.started || FAST) && !S.paused && !S.modal && !S.ended && !document.hidden){
    advance(Math.min(0.25, (ts - lastTs) / 1000) * RATE); render();
    if(S.queue.length && !S.modal && !S.ended){ opener = null; open(S.queue.shift()); }
  }
  lastTs = ts; requestAnimationFrame(loop);
}
sizeChart(); syncControls(); renderNotes(); render(); fitFeed();
intro.showModal(); $('#startBtn').focus({preventScroll:true}); $('.intro-in', intro).scrollTop = 0;
requestAnimationFrame(loop);
window.sim = {S:S, cause:CAUSE, open:open, advance:function(m){ S.started = true; advance(m); render(); }, finish:finish, scores:scores, judge:judge, parseTime:parseTime};
})();
