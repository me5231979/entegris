(function(){
'use strict';
var Q = new URLSearchParams(location.search);
var FAST = Q.has('fast');
var EMBED = Q.has('embed');   // opened inside the course: the course owns navigation and any LMS reporting
var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
var RATE = FAST ? 3 : 0.2;             // shift minutes per real second
var START = 22*60 + 10, END = 23*60;   // 22:10 to 23:00
var UCL = 12.06, USL = 12.10, NOM = 12.00, LSL = 11.90;
var $ = function(s, r){ return (r || document).querySelector(s); };
var $$ = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

// deterministic noise so every run tells the same story
var seed = 20261207;
function rnd(){ seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
function gauss(){ var u = 0; while(!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); }
function hhmm(t){ t = Math.floor(t + 1e-6); var h = Math.floor(t / 60) % 24, m = t % 60; return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m; }
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }

// ---------- evidence ----------
var CARDS = {
  c1: {k:'F', src:'Machine screen', t:'The average started climbing around 20:30 and is now at the upper control limit.'},
  c2: {k:'F', src:'Machine event log', t:'Hold pressure went from 80 to 86 MPa at 20:15. The log shows no Quality approval.'},
  c3: {k:'Q', src:'Machine event log', t:'Did the 20:15 pressure change start the drift?'},
  c4: {k:'F', src:'Resin lot tag', t:'Resin lot R2567-014B was loaded at 21:50.'},
  c5: {k:'A', src:'Dana', t:'The new resin lot is causing it.'},
  c6: {k:'F', src:'Luis', t:'The climb started before the 21:50 lot change.'},
  c7: {k:'Q', src:'Keisha', t:'Are the parts already in the bin in spec?'},
  c8: {k:'A', src:'Marcus, maintenance', t:'It’s probably the heater bands again.'},
  c9: {k:'F', src:'Work instruction WI-0412', t:'WI-0412 covers out-of-spec parts. It says nothing about in-spec parts trending up.'}
};
var KIND = {F:'Fact', A:'Assumption', Q:'Question'};
// diagnose: same answers and reasons as Step 1 of the course case
var COND = {v:'Volatility', u:'Uncertainty', c:'Complexity', a:'Ambiguity'};
var DIAG = [
  {k:'v', t:'The average has climbed for two hours, and the climb is speeding up.', why:'What is changing quickly? The readings, during the shift. Volatility calls for stabilize.'},
  {k:'u', t:'Nobody has inspected the machine, so the cause is unknown.', why:'What information is missing? The cause. Uncertainty calls for explore.'},
  {k:'c', t:'The fix touches the line, maintenance, Quality and the 06:00 order.', why:'What is interconnected? Several functions and a customer commitment. Complexity calls for simplify.'},
  {k:'a', t:'WI-0412 says nothing about in-spec parts trending the wrong way.', why:'What can be read more than one way? The instruction is silent on this case. Ambiguity calls for test.'}
];
var WHY = {
  c1:'You can see it on the chart, so it’s a fact.',
  c2:'It’s in the machine’s own log, so it’s a fact.',
  c3:'Nobody knows yet. It’s the question that matters most.',
  c4:'Printed on the tag. A fact.',
  c5:'Dana has seen it before, but nobody has checked this time. An assumption.',
  c6:'The chart shows the climb before 21:50. A fact, and it weakens the resin theory.',
  c7:'Nobody measured them yet. A question.',
  c8:'Marcus hasn’t seen the machine. An assumption.',
  c9:'It’s in the binder. A fact, and it’s the gap in tonight’s problem.'
};

// ---------- state ----------
var S = {
  t: START, live:false, paused:false, modal:false, ended:false,
  line:'run', inspect:false, mean:12.060, rate:0.0006, reverted:false, approved:false, violation:false,
  parts:0, caught:0, escaped:0, anxiety:52, anxPeak:52,
  cards:{}, sort:null, huddle:null, huddleAt:null, update:null, updateAt:null, promise:null,
  call:null, calls:0, marcusPush:false, radioed:false, seen:{},
  firstBadAt:null, inspectAt:null, revertAt:null, stopAt:null, inControl:0, checked:false,
  partAcc:0, sampleAcc:0, samples:[], marks:[], flags:{}, log:[]
};

// history: flat until 20:30, then climbing, so the chart has a story before you arrive
(function history(){
  for(var t = 19*60 + 30; t < START; t += 2){
    var m = t < 20*60 + 30 ? NOM + 0.004 : NOM + 0.0006 * (t - (20*60 + 30));
    S.samples.push({t:t, v:m + gauss() * 0.0025});
  }
})();

// ---------- logging + toasts ----------
function log(txt, neg){ S.log.push({t:S.t, txt:txt, neg:!!neg}); var li = document.createElement('li'); li.innerHTML = '<b>' + hhmm(S.t) + '</b>' + esc(txt); $('#logList').appendChild(li); }
function toast(txt, bad, action){
  var el = document.createElement('div'); el.className = 'toast' + (bad ? ' bad' : '');
  el.innerHTML = '<b>' + hhmm(S.t) + '</b> ' + esc(txt);
  if(action){ var b = document.createElement('button'); b.type = 'button'; b.textContent = action.label; b.addEventListener('click', function(){ el.remove(); action.fn(); }); el.appendChild(b); }
  $('#toasts').appendChild(el);
  var life = action ? 14000 : 7000;
  setTimeout(function(){ el.remove(); }, life);
  while($('#toasts').children.length > 3) $('#toasts').firstChild.remove();
}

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
    var a = S.line === 'stop' ? 0.05 : (S.huddle && S.huddle.good === 3 ? 0.12 : 0.45);
    if(S.promise && !S.update && S.t > S.promise + 2) a += 0.6;
    S.anxiety = Math.max(0, Math.min(100, S.anxiety + a * h));
    S.anxPeak = Math.max(S.anxPeak, S.anxiety);
    if(S.anxiety >= 85 && !S.flags.argue){ S.flags.argue = 1; log('The team started arguing on the floor.', true); toast('Voices are rising at line 3. The team is arguing.', true, {label:'Watch', fn:function(){ open('argue'); }}); }
    if(S.promise && !S.update && S.t > S.promise + 0.01 && !S.flags.promise){ S.flags.promise = 1; toast('It’s ' + hhmm(S.promise) + '. You promised the team an update.', true); log('Missed the update time you promised.', true); }
    if(S.t >= END){ S.t = END; finish('time'); return; }
  }
}
function makePart(){
  S.parts++;
  var v = S.mean + gauss() * 0.008;
  if(v > USL || v < LSL){
    if(S.firstBadAt === null){ S.firstBadAt = S.t; }
    if(S.inspect){ S.caught++; if(!S.flags.caught){ S.flags.caught = 1; toast('A part measured ' + v.toFixed(3) + ' mm. It went into the hold tote.', true); log('First out-of-spec part caught and held: ' + v.toFixed(3) + ' mm.'); } }
    else { S.escaped++; }
  }
}
function sample(){
  var v = S.mean + gauss() * 0.0025;
  S.samples.push({t:S.t, v:v});
  if(v > UCL && !S.flags.ucl){ S.flags.ucl = 1; toast('The sample average is over the upper control limit: ' + v.toFixed(3) + ' mm.', true); log('Sample average over the control limit.'); }
  if(v > USL - 0.012 && !S.flags.near){ S.flags.near = 1; toast('Average ' + v.toFixed(3) + ' mm. Single parts will start landing over 12.10.', true); }
  if(S.reverted && S.approved){
    S.inControl = v < UCL ? S.inControl + 1 : 0;
    if(S.inControl >= 5 && !S.checked){ S.checked = true; toast('Five averages in a row are back under the control limit.'); log('Checked the result: five averages back under the control limit.'); }
  }
}

// ---------- chart ----------
var cv = $('#chart'), cx = cv.getContext('2d'), CW = 340, CH = 210;
function sizeChart(){
  var w = Math.max(240, Math.round(cv.getBoundingClientRect().width || 340)), dpr = window.devicePixelRatio || 1;
  CW = w; CH = Math.round(w * 0.62); cv.width = Math.round(w * dpr); cv.height = Math.round(CH * dpr);
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); S.dirty = true;
}
window.addEventListener('resize', function(){ sizeChart(); render(); });
function drawChart(){
  var W = CW, H = CH, L = 44, R = 10, T = 12, B = 26;
  var t0 = 19*60 + 30, t1 = END, y0 = 11.96, y1 = 12.14;
  var X = function(t){ return L + (t - t0) / (t1 - t0) * (W - L - R); };
  var Y = function(v){ return T + (y1 - v) / (y1 - y0) * (H - T - B); };
  cx.clearRect(0, 0, W, H); cx.fillStyle = '#fff'; cx.fillRect(0, 0, W, H);
  cx.font = '11.5px Inter, Arial, sans-serif'; cx.textBaseline = 'middle';
  // grid
  cx.strokeStyle = '#E8E8E8'; cx.lineWidth = 1; cx.fillStyle = '#4F4B45';
  [11.98, 12.00, 12.02, 12.04, 12.06, 12.08, 12.10, 12.12].forEach(function(v){ cx.beginPath(); cx.moveTo(L, Y(v)); cx.lineTo(W - R, Y(v)); cx.stroke(); cx.textAlign = 'right'; cx.fillText(v.toFixed(2), L - 6, Y(v)); });
  cx.textAlign = 'center';
  for(var t = 20*60; t <= END; t += 30){ cx.fillText(hhmm(t), X(t), H - 11); }
  // marks you have uncovered
  S.marks.forEach(function(m){ cx.strokeStyle = '#2A6A83'; cx.setLineDash([3, 3]); cx.beginPath(); cx.moveTo(X(m.t), T); cx.lineTo(X(m.t), H - B); cx.stroke(); cx.setLineDash([]); cx.fillStyle = '#1F5266'; cx.textAlign = 'left'; cx.fillText(m.l, X(m.t) + 4, T + 8 + (m.row || 0) * 14); });
  // limits
  cx.lineWidth = 2; cx.strokeStyle = '#B31A1B'; cx.beginPath(); cx.moveTo(L, Y(USL)); cx.lineTo(W - R, Y(USL)); cx.stroke();
  cx.setLineDash([7, 5]); cx.strokeStyle = '#393630'; cx.beginPath(); cx.moveTo(L, Y(UCL)); cx.lineTo(W - R, Y(UCL)); cx.stroke(); cx.setLineDash([]);
  cx.fillStyle = '#B31A1B'; cx.textAlign = 'left'; cx.fillText('Spec limit 12.10', L + 6, Y(USL) - 8);
  cx.fillStyle = '#393630'; cx.fillText('Control limit 12.06', L + 6, Y(UCL) + 10);
  // now line
  cx.strokeStyle = '#BFB6AF'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(X(S.t), T); cx.lineTo(X(S.t), H - B); cx.stroke();
  // data
  cx.lineWidth = 2; cx.strokeStyle = '#393630'; cx.beginPath();
  S.samples.forEach(function(s, i){ var x = X(s.t), y = Y(Math.min(y1, s.v)); if(i === 0 || s.t - S.samples[i - 1].t > 2.5) cx.moveTo(x, y); else cx.lineTo(x, y); });
  cx.stroke();
  S.samples.forEach(function(s){ cx.fillStyle = s.v > UCL ? '#B31A1B' : '#393630'; cx.beginPath(); cx.arc(X(s.t), Y(Math.min(y1, s.v)), s.v > UCL ? 3.2 : 2, 0, 7); cx.fill(); });
}

// ---------- HUD ----------
var lastSampleN = -1, lastMood = '';
function render(){
  $('#clock').textContent = hhmm(S.t);
  var lv = S.anxiety < 40 ? 1 : S.anxiety < 70 ? 2 : S.anxiety < 85 ? 3 : 4;
  var mood = ['', 'Steady', 'Tense', 'Anxious', 'Arguing'][lv];
  if(mood !== lastMood){ lastMood = mood; var m = $('#mood'); m.textContent = mood; m.setAttribute('data-l', lv); }
  if(S.samples.length !== lastSampleN || S.dirty){
    lastSampleN = S.samples.length; S.dirty = false;
    drawChart();
    var last = S.samples[S.samples.length - 1].v;
    var txt = 'Latest average ' + last.toFixed(3) + ' mm' + (last > UCL ? ', over the control limit' : ', under the control limit');
    var rd = $('#readout'); rd.textContent = txt; rd.classList.toggle('warn', last > UCL);
    var mr = $('#miniRead'); mr.textContent = 'Line 3 trend: ' + last.toFixed(3) + ' mm (control limit 12.06, spec 12.10)'; mr.classList.toggle('warn', last > UCL);
    cv.setAttribute('aria-label', 'Trend chart from 19:30. Flat until about 20:30, then climbing. ' + txt + '. Spec limit 12.10.');
  }
  $('#partsN').textContent = S.parts;
  $('#heldN').textContent = S.caught;
}
function syncControls(){
  document.body.classList.toggle('stopped', S.line === 'stop');
  var st = $('#lineStatus'); st.textContent = S.line === 'stop' ? 'Stopped' : 'Running'; st.classList.toggle('stop', S.line === 'stop');
  $('#stopLbl').textContent = S.line === 'stop' ? 'Restart the line' : 'Stop the line';
  $('#stopSub').textContent = S.line === 'stop' ? 'Needs Quality’s OK' : 'Andon';
  var ib = $('#inspectBtn'); ib.setAttribute('aria-pressed', S.inspect ? 'true' : 'false'); $('#inspectState').textContent = S.inspect ? 'On' : 'Off';
  $('#inspN').textContent = S.inspect ? 'Yes' : 'No';
  $('#hpN').textContent = S.reverted ? '80 MPa' : '86 MPa';
  $$('[data-open="huddle"]').forEach(function(b){ b.classList.toggle('done', !!S.huddle); });
  $$('[data-open="update"]').forEach(function(b){ b.classList.toggle('done', !!S.update); });
  $$('[data-open="revert"]').forEach(function(b){ b.classList.toggle('done', S.reverted); });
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
  if(S.cards.c2 && !S.flags.m2){ S.flags.m2 = 1; S.marks.push({t:20*60 + 15, l:'20:15 hold pressure 80 to 86', row:0}); }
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
  body.innerHTML = html; S.modal = true; onClose = after || null;
  if(!dlg.open) dlg.showModal();
  var h = body.querySelector('h2'); if(h){ h.id = 'dlgH'; }
  var f = body.querySelector('[data-autofocus]') || h; if(f){ if(f === h) h.setAttribute('tabindex', '-1'); f.focus(); }
  var v = body.querySelector('video'); if(v && !RM){ var p = v.play(); if(p && p.catch) p.catch(function(){}); }
}
function closeDlg(){ if(dlg.open) dlg.close(); }
dlg.addEventListener('close', function(){
  $$('video', body).forEach(function(v){ v.pause(); });
  body.innerHTML = ''; S.modal = false;
  var fn = onClose; onClose = null; if(fn) fn();
  if(opener && document.contains(opener)) opener.focus();
  if(S.pendingEnd){ S.pendingEnd = false; finish(S.pendingWhy); }
});
$('#dlgX').addEventListener('click', closeDlg);

function video(name, poster, caption){
  return '<div class="dmedia"><video playsinline preload="metadata" poster="assets/video/' + name + '.jpg" aria-label="' + esc(caption) + '">' +
    '<source src="assets/video/' + name + '.mp4" type="video/mp4">' +
    '<track kind="captions" srclang="en" label="English" src="assets/video/' + name + '.vtt" default></video>' +
    '<div class="vbar"><button type="button" class="vb" data-v="play">Play</button>' +
    '<button type="button" class="vb" data-v="cc" aria-pressed="true">Captions</button></div></div>';
}
// Clip controls sit under the video, so nothing covers the picture while it plays or after it ends.
function vbtn(v, label){ var b = v.parentNode.querySelector('[data-v="play"]'); if(b) b.textContent = label; }
['play', 'pause', 'ended'].forEach(function(ev){
  body.addEventListener(ev, function(e){
    var v = e.target; if(!v || v.tagName !== 'VIDEO') return;
    vbtn(v, ev === 'play' ? 'Pause' : ev === 'ended' ? 'Replay' : (v.ended ? 'Replay' : 'Play'));
  }, true);
});
function vtoggle(v){
  if(v.paused || v.ended){ if(v.ended) v.currentTime = 0; var p = v.play(); if(p && p.catch) p.catch(function(){}); }
  else v.pause();
}
body.addEventListener('click', function(e){
  var t = e.target;
  if(t.tagName === 'VIDEO'){ vtoggle(t); return; }
  var b = t.closest && t.closest('.vb'); if(!b) return;
  var v = b.closest('.dmedia').querySelector('video');
  if(b.getAttribute('data-v') === 'play') vtoggle(v);
  else {
    var on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    if(v.textTracks && v.textTracks[0]) v.textTracks[0].mode = on ? 'showing' : 'hidden';
  }
});
function setup(txt){ return '<p class="setup">' + esc(txt) + '</p>'; }
function transcript(lines){ return '<div class="transcript"><span class="tl">Transcript</span>' + lines.map(function(l){ return '<p><b>' + esc(l[0]) + ':</b> ' + esc(l[1]) + '</p>'; }).join('') + '</div>'; }
function who(img, name, role){ return '<div class="who"><img src="assets/img/' + img + '.webp" alt="" width="52" height="52"><span><b>' + esc(name) + '</b><small>' + esc(role) + '</small></span></div>'; }
function btns(list){ return '<div class="btn-row">' + list.map(function(b){ return '<button type="button" class="btn' + (b.cls ? ' ' + b.cls : '') + '" data-act="' + b.act + '"' + (b.auto ? ' data-autofocus' : '') + '>' + esc(b.label) + '</button>'; }).join('') + '</div>'; }
function wire(map){ $$('[data-act]', body).forEach(function(b){ b.addEventListener('click', function(){ var fn = map[b.getAttribute('data-act')]; if(fn) fn(b); }); }); }
function radios(name, legend, opts){
  return '<fieldset><legend>' + esc(legend) + '</legend>' + opts.map(function(o, i){
    return '<label class="choice"><input type="radio" name="' + name + '" value="' + i + '"><span>' + esc(o[0]) + '</span></label>';
  }).join('') + '</fieldset>';
}
function picked(name){ var r = body.querySelector('input[name="' + name + '"]:checked'); return r ? +r.value : -1; }

var VIEWS = {
  dana: function(){
    var c = once('dana', 1); cost(c, c ? 'Talked to Dana.' : '');
    show('<h2>Dana, by the <em>machine</em>.</h2>' + who('dana', 'Dana Whitfield', 'Lead operator, 19 years on line 3') +
      setup('You ask Dana what she thinks is pushing the slot width up.') +
      video('dana', 'dana', 'Dana speaking about the resin lot') +
      transcript([['Dana', 'It’s the new resin lot. Every time we change lots, this happens.']]) +
      gain(['c5']) + '<div id="fu"></div>' + btns([{act:'ask', label:'Ask: how sure are you?'}, {act:'close', label:'Back to the line', cls:'btn-ghost'}]));
    wire({ask:function(b){ b.remove(); $('#fu').innerHTML = '<div class="reply"><b>Dana:</b> I’ve seen it a dozen times. New lot, parts grow. Keisha loaded it right before ten.</div>'; }, close:closeDlg});
  },
  luis: function(){
    var c = once('luis', 1); cost(c, c ? 'Talked to Luis.' : '');
    show('<h2>Luis has the <em>part</em>.</h2>' + who('luis', 'Luis Ortega', 'Process technician') +
      setup('Dana blames the new resin lot, loaded just before ten. You ask Luis if that fits what he sees.') +
      video('luis', 'luis', 'Luis speaking about the chart') +
      transcript([['Luis', 'The chart started climbing before the lot change, though. Around eight thirty.']]) +
      gain(['c6']) + '<div id="fu"></div>' + btns([{act:'ask', label:'Ask: did anyone change settings tonight?'}, {act:'close', label:'Back to the line', cls:'btn-ghost'}]));
    wire({ask:function(b){ b.remove(); $('#fu').innerHTML = '<div class="reply"><b>Luis:</b> Not me. The swing tech had this machine before I got here. Check the event log.</div>'; }, close:closeDlg});
  },
  keisha: function(){
    var c = once('keisha', 1); cost(c, c ? 'Talked to Keisha.' : '');
    show('<h2>Keisha wants an <em>answer</em>.</h2>' + who('keisha', 'Keisha Tran', 'Operator, four months on the line') +
      setup('Keisha catches you before you can ask her anything.') +
      video('keisha', 'keisha', 'Keisha asking whether to keep running') +
      transcript([['Keisha', 'Do we keep running? I’ve got a bin full of parts and I don’t know if they’re good.']]) +
      gain(['c7']) + '<div id="fu"></div>' + btns([{act:'ask', label:'Ask: what have you measured?'}, {act:'close', label:'Back to the line', cls:'btn-ghost'}]));
    wire({ask:function(b){ b.remove(); $('#fu').innerHTML = '<div class="reply"><b>Keisha:</b> One part an hour, like the WI says. The last one read 12.06. That’s still in, right?</div>'; }, close:closeDlg});
  },
  hmi: function(){
    var c = once('hmi', 1); cost(c, c ? 'Read the machine screen and event log.' : '');
    show('<h2>The machine screen and its <em>log</em>.</h2>' +
      '<p>The trend was flat until about 20:30, then started to climb. Here’s tonight’s event log.</p>' +
      '<table class="table"><caption class="sr-only">Line 3 event log, second shift</caption><thead><tr><th scope="col">Time</th><th scope="col">Event</th><th scope="col">User</th><th scope="col">Approval</th></tr></thead><tbody>' +
      '<tr><td>19:00</td><td>Shift start, second shift</td><td>System</td><td></td></tr>' +
      '<tr><td>20:15</td><td>Hold pressure setpoint 80 to 86 MPa</td><td>PT-SWING</td><td>None</td></tr>' +
      '<tr><td>21:50</td><td>Material change, lot R2567-014B</td><td>KT</td><td>Not needed</td></tr>' +
      '<tr><td>22:04</td><td>Hourly check, 12.06 mm</td><td>KT</td><td></td></tr></tbody></table>' +
      gain(['c1', 'c2', 'c3']) + btns([{act:'close', label:'Back to the line', auto:1}]));
    wire({close:closeDlg});
  },
  tag: function(){
    var c = once('tag', 1); cost(c, c ? 'Checked the resin lot tag.' : '');
    show('<h2>The lot tag on the <em>dryer</em>.</h2><div class="dmedia tall"><img src="assets/img/tag.webp" alt="Printed tag on the steel resin dryer: Resin lot R2567-014B. Polycarbonate. Received 21:50. Dried 4 hours at 120 C." width="1280" height="724"></div>' +
      '<p>The new lot went in at 21:50.</p>' + gain(['c4']) + btns([{act:'close', label:'Back to the line', auto:1}]));
    wire({close:closeDlg});
  },
  wi: function(){
    var c = once('wi', 1); cost(c, c ? 'Read work instruction WI-0412.' : '');
    show('<h2>What WI-0412 <em>says</em>.</h2><div class="dmedia tall"><img src="assets/img/wi.webp" alt="Open binder at WI-0412 Door Frame Molding. The process limits table lists hold pressure at 80 MPa, fixed. A highlighted line reads: Hold pressure 80 MPa. Changes require Quality approval." width="1280" height="724"></div>' +
      '<p>Hold pressure is fixed at 80 MPa, and <b>changes require Quality approval</b>. The WI says to hold out-of-spec parts. It says nothing about parts still in spec but heading the wrong way.</p>' +
      gain(['c9']) + btns([{act:'close', label:'Back to the line', auto:1}]));
    wire({close:closeDlg});
  },
  radio: function(){
    var c = once('radio', 1); cost(c, c ? 'Radioed maintenance.' : '');
    S.radioed = true;
    show('<h2>Maintenance on the <em>radio</em>.</h2><div class="dmedia tall"><img src="assets/img/radio.webp" alt="An operator in a white hood, mask and blue gloves holds a cleanroom radio, with the molding machine behind." width="1280" height="724"></div>' +
      '<div class="reply"><b>Marcus, maintenance:</b> Still on line 7, and it’s down hard. Forty-five minutes, maybe more. Probably the heater bands again.</div>' +
      gain(['c8']) + '<div id="fu"></div>' + btns([{act:'ok', label:'Thanks. Call me when you’re free.', auto:1}, {act:'push', label:'Leave line 7 and come now.', cls:'btn-ghost'}]));
    wire({ok:function(){ log('Asked maintenance to call when free.'); closeDlg(); },
      push:function(b){ if(!S.marcusPush){ S.marcusPush = true; log('Told maintenance to drop line 7. Not your call.', true); } b.remove(); $('#fu').innerHTML = '<div class="reply bad"><b>Marcus:</b> That’s not my call or yours. Line 7 has its own order. Take it to the production manager.</div>'; }});
  },
  huddle: function(){
    if(S.huddle){ show('<h2>You already <em>huddled</em>.</h2><p>The team heard from you at ' + hhmm(S.huddleAt) + '. Use a team update to tell them what changed.</p>' + btns([{act:'close', label:'Back to the line', auto:1}])); wire({close:closeDlg}); return; }
    var pt = Math.max(22*60 + 40, Math.ceil((S.t + 20) / 5) * 5);
    show('<h2>Call a quick <em>huddle</em>.</h2><p><span class="rtag">Stabilize</span> Rising nerves make people grab at fixes. Give them something steady. Pick one line for each part.</p>' +
      radios('h1', 'How you open', [['Guys, this is bad. We could lose this customer tonight.'], ['Quick huddle. Here’s what we know and what we’re doing.'], ['It’s fine. Readings wobble. Keep running.']]) +
      radios('h2', 'What comes first', [['We hit the order, whatever it takes.'], ['Let’s not overthink it.'], ['Safety and quality come first. Nothing goes in the bin out of spec.']]) +
      radios('h3', 'What happens next', [['From now on we measure every part. I’m bringing in Quality, and I’ll update you by ' + hhmm(pt) + '.'], ['Everyone figure out what you think it is.'], ['Let’s wait and see what the next check says.']]) +
      '<div id="err"></div>' + btns([{act:'go', label:'Say it to the team'}, {act:'close', label:'Not yet', cls:'btn-ghost'}]));
    wire({close:closeDlg, go:function(){
      var a = picked('h1'), b = picked('h2'), c = picked('h3');
      if(a < 0 || b < 0 || c < 0){ $('#err').innerHTML = '<p class="err" role="alert">Pick one line for each part.</p>'; return; }
      var good = (a === 1) + (b === 2) + (c === 0);
      S.huddle = {good:good, picks:[a, b, c]}; S.huddleAt = S.t;
      cost(3, 'Huddled the team (' + good + ' of 3 steady lines).');
      S.anxiety = Math.max(0, S.anxiety - (good === 3 ? 32 : good === 2 ? 14 : 4));
      if(c === 0){ S.promise = pt; if(!S.inspect) setInspect(true, true); }
      syncControls();
      if(good === 3){
        show('<h2>The team <em>settles</em>.</h2>' + video('huddle', 'huddle', 'Calm huddle at the machine screen') +
          transcript([['Dana', 'Okay. We measure every part, and Quality makes the call on the setpoint.']]) +
          '<p>Dana repeats your plan back, so she’s on board. Every part gets measured now, and you owe an update by ' + hhmm(S.promise) + '.</p>' + btns([{act:'close', label:'Back to the line', auto:1}]));
      } else {
        show('<h2>The huddle <em>splinters</em>.</h2>' + video('crosstalk', 'crosstalk', 'Operators talking over each other') +
          transcript([['Dana', 'Just bump the pressure back down!'], ['Keisha', 'Somebody needs to call Quality!']]) +
          '<p>' + (good === 2 ? 'One line left room to panic or shrug it off.' : 'With no steady message, everyone grabs their own fix.') + '</p>' + btns([{act:'close', label:'Back to the line', auto:1}]));
      }
      wire({close:closeDlg});
    }});
  },
  argue: function(){
    show('<h2>The floor gets <em>loud</em>.</h2>' + setup('The alarm goes off again. Nobody has heard from you in a while, and the argument starts without you.') + video('crosstalk', 'crosstalk', 'Operators talking over each other') +
      transcript([['Dana', 'Just bump the pressure back down!'], ['Keisha', 'Somebody needs to call Quality!']]) +
      '<p>With no word from you, each of them reaches for their own fix. A huddle or an update would steady them.</p>' + btns([{act:'close', label:'Back to the line', auto:1}]));
    wire({close:closeDlg});
  },
  diagnose: function(){
    var rows = DIAG.map(function(d, i){
      var prev = S.diag && S.diag.picks[i];
      return '<div class="sortrow" role="group" aria-labelledby="dl-' + i + '"><span id="dl-' + i + '">' + esc(d.t) + '</span><div class="seg">' +
        ['v', 'u', 'c', 'a'].map(function(k){ return '<label><input type="radio" name="d-' + i + '" value="' + k + '"' + (prev === k ? ' checked' : '') + '>' + COND[k] + '</label>'; }).join('') +
        '</div><p class="fbk" id="dfb-' + i + '"></p></div>';
    }).join('');
    show('<h2>What makes tonight <em>hard</em>?</h2><p><span class="rtag">Diagnose</span> Name the condition behind each detail. The condition tells you which response to reach for. No clock time.</p>' + rows +
      '<div id="err"></div>' + btns([{act:'go', label:'Check my diagnosis'}, {act:'close', label:'Back to the line', cls:'btn-ghost'}]));
    wire({close:closeDlg, go:function(){
      var picks = [], right = 0;
      for(var i = 0; i < DIAG.length; i++){ var r = body.querySelector('input[name="d-' + i + '"]:checked'); if(!r){ $('#err').innerHTML = '<p class="err" role="alert">Tag all four details first.</p>'; return; } picks.push(r.value); }
      DIAG.forEach(function(d, i){ var ok = picks[i] === d.k; if(ok) right++; $('#dfb-' + i).textContent = (ok ? 'Right. ' : 'Not quite: it’s ' + COND[d.k].toLowerCase() + '. ') + d.why; });
      if(!S.diag || right >= S.diag.right) S.diag = {picks:picks, right:right};
      log('Diagnosed the shift: ' + right + ' of 4 conditions right.');
      $('#err').innerHTML = '<p role="status"><b>' + right + ' of 4 right.</b> All four conditions are live tonight, so you’ll need all four responses.</p>';
    }});
  },
  sort: function(){
    var ids = Object.keys(S.cards);
    if(ids.length < 3){ show('<h2>Not enough to <em>sort</em> yet.</h2><p><span class="rtag">Explore</span> You have ' + ids.length + ' note' + (ids.length === 1 ? '' : 's') + '. Talk to the team and check the screen, tag and binder first.</p>' + btns([{act:'close', label:'Back to the line', auto:1}])); wire({close:closeDlg}); return; }
    var rows = ids.map(function(id){
      var prev = S.sort && S.sort.picks[id];
      return '<div class="sortrow" role="group" aria-labelledby="sl-' + id + '"><span id="sl-' + id + '">' + esc(CARDS[id].t) + ' <small style="color:var(--tx3)">(' + esc(CARDS[id].src) + ')</small></span><div class="seg">' +
        ['F', 'A', 'Q'].map(function(k){ return '<label><input type="radio" name="s-' + id + '" value="' + k + '"' + (prev === k ? ' checked' : '') + '>' + KIND[k] + '</label>'; }).join('') +
        '</div><p class="fbk" id="fb-' + id + '"></p></div>';
    }).join('');
    show('<h2>Facts, assumptions, <em>questions</em>.</h2><p><span class="rtag">Explore</span> Separate what you know from what you think. Sort each note. No clock time.</p>' + rows +
      '<div id="err"></div>' + btns([{act:'go', label:'Check my sort'}, {act:'close', label:'Back to the line', cls:'btn-ghost'}]));
    wire({close:closeDlg, go:function(){
      var picks = {}, missing = 0, right = 0;
      ids.forEach(function(id){ var r = body.querySelector('input[name="s-' + id + '"]:checked'); if(!r){ missing++; return; } picks[id] = r.value; });
      if(missing){ $('#err').innerHTML = '<p class="err" role="alert">Sort all ' + ids.length + ' notes first.</p>'; return; }
      ids.forEach(function(id){ var ok = picks[id] === CARDS[id].k; if(ok) right++; $('#fb-' + id).textContent = (ok ? 'Right. ' : 'Not quite: it’s a ' + KIND[CARDS[id].k].toLowerCase() + '. ') + WHY[id]; });
      S.sort = {picks:picks, right:right, n:ids.length};
      log('Sorted ' + ids.length + ' notes, ' + right + ' right.');
      $('#err').innerHTML = '<p role="status"><b>' + right + ' of ' + ids.length + ' right.</b> ' + (S.cards.c3 ? 'The question that matters most: did the 20:15 change start this?' : 'There’s a question you haven’t found yet. Check the machine’s event log.') + '</p>';
    }});
  },
  call: function(){
    var ids = Object.keys(S.cards);
    var ev = ids.length ? ids.map(function(id){ return '<label class="choice"><input type="checkbox" name="ev" value="' + id + '"><span>' + esc(CARDS[id].t) + '</span></label>'; }).join('') : '<p>You have no notes yet. You can still call.</p>';
    show('<h2>Call Quality on <em>x4410</em>.</h2><div class="dmedia tall"><img src="assets/img/radio.webp" alt="" width="1280" height="724"></div><p><span class="rtag">Simplify</span> Priya Nair is the Quality engineer covering four lines tonight. Give her one decision, the facts behind it, and who decides what.</p>' +
      radios('q1', 'The decision you need', [['Can you come figure out what’s wrong with the machine?'], ['Do we keep running line 3 with every part measured, roll back the 20:15 pressure change, or stop?'], ['We’re going to ship tonight’s order. Just letting you know.']]) +
      '<fieldset><legend>What you tell her (choose any)</legend>' + ev + '</fieldset>' +
      radios('q3', 'Who decides', [['I’ll decide. I just need you to sign off.'], ['Maintenance can decide when they’re free.'], ['You decide on the setpoint. I own staffing and the schedule.']]) +
      '<div id="err"></div>' + btns([{act:'go', label:'Make the call (4 min)'}, {act:'close', label:'Not yet', cls:'btn-ghost'}]));
    wire({close:closeDlg, go:function(){
      var d = picked('q1'), w = picked('q3');
      if(d < 0 || w < 0){ $('#err').innerHTML = '<p class="err" role="alert">Choose the decision and who decides.</p>'; return; }
      var sel = $$('input[name="ev"]:checked', body).map(function(i){ return i.value; });
      var hasC2 = sel.indexOf('c2') > -1, assum = sel.some(function(id){ return CARDS[id].k === 'A'; });
      S.calls++;
      var sc = (d === 1 ? 8 : 0) + (hasC2 ? 4 : 0) + (sel.length && !assum ? 2 : 0) + (w === 2 ? 6 : 0);
      if(!S.call || sc > S.call.score) S.call = {score:sc, d:d, w:w, c2:hasC2, assum:assum, n:sel.length};
      var reply, bad = false;
      if(d === 2){ reply = 'No. Nothing out of spec ships, and I won’t sign off on unmeasured parts. Measure every part and call me back with what changed tonight.'; bad = true; }
      else if(d === 0){ reply = 'I’m covering four lines. I can’t walk over and troubleshoot. What decision do you need from me?'; bad = true; }
      else if(!hasC2){ reply = 'Measure every part and hold anything over 12.10. I can’t approve a change until I know what changed on that machine tonight. Call me back.'; }
      else {
        reply = (w === 2 ? 'That’s clear, thanks. ' : 'I’ll make the setpoint call; staffing is yours. ') + 'Roll hold pressure back to 80 per WI-0412. Keep measuring every part until five averages are under the control limit, and hold anything over 12.10. I’ll fix the WI tonight.';
        if(!S.approved){ S.approved = true; }
      }
      if(assum && d === 1) reply += ' And let’s keep the resin and heater-band theories as theories until someone checks.';
      cost(4, 'Called Quality' + (S.approved ? ': got approval to roll back hold pressure.' : ': no approval yet.'));
      if(S.approved && S.line === 'stop') reply += ' You can restart once the setpoint is back to 80.';
      show('<h2>Priya picks <em>up</em>.</h2><div class="reply' + (bad ? ' bad' : '') + '"><b>Priya, Quality:</b> ' + esc(reply) + '</div>' +
        (S.approved ? '<p>You have Quality’s approval. The rollback is on your moves panel.</p>' : '') + btns([{act:'close', label:'Back to the line', auto:1}]));
      wire({close:closeDlg});
    }});
  },
  revert: function(){
    if(S.reverted){ show('<h2>Already rolled <em>back</em>.</h2><p>Hold pressure is at 80 MPa. Watch the chart for five averages under the control limit.</p>' + btns([{act:'close', label:'Back to the line', auto:1}])); wire({close:closeDlg}); return; }
    if(S.approved){
      show('<h2>Roll hold pressure back to <em>80</em>.</h2><p><span class="rtag">Test</span> Priya approved this. Small, reversible, with a clear check: five averages back under the control limit.</p>' + btns([{act:'go', label:'Set hold pressure to 80 MPa (2 min)', auto:1}, {act:'close', label:'Not yet', cls:'btn-ghost'}]));
      wire({close:closeDlg, go:function(){ doRevert(); closeDlg(); }});
    } else {
      show('<h2>You don’t have <em>approval</em>.</h2><p><span class="rtag">Test</span> WI-0412: <b>hold pressure changes require Quality approval.</b> A rollback might fix the drift, but it would be a second unapproved change tonight.</p>' +
        btns([{act:'call', label:'Call Quality first', auto:1}, {act:'go', label:'Change it anyway', cls:'btn-red'}, {act:'close', label:'Cancel', cls:'btn-ghost'}]));
      wire({close:closeDlg, call:function(){ open('call'); }, go:function(){ S.violation = true; doRevert(true); closeDlg(); }});
    }
  },
  update: function(){
    show('<h2>Give the team an <em>update</em>.</h2><p><span class="rtag">Stabilize</span> Five parts, two minutes. Steady beats panic and a shrug.</p>' +
      radios('u1', 'What we know', [['We’ve probably been making bad parts all night.'], ['Line 3 parts are in spec so far, but the average has been climbing since about 20:30.'], ['Readings wobble. Nothing new here.']]) +
      radios('u2', 'What we don’t know yet', [['We don’t know the cause yet. It could be the 20:15 pressure change or the resin lot.'], ['It’s the resin. We’re sure.'], ['Nobody has any idea what’s going on.']]) +
      radios('u3', 'The priority', [['The order ships at 06:00 no matter what.'], ['Just keep the machine running.'], ['Quality first. Nothing goes in the bin out of spec.']]) +
      radios('u4', 'What we do next', [['We measure every part, and any change to the machine goes through Quality.'], ['Everyone try your own fix.'], ['Same as always.']]) +
      radios('u5', 'When you’ll hear from me', [['I’ll let you know soon.'], ['I’m back with you at ' + hhmm(Math.min(END, S.t + 15)) + ', sooner if anything changes.'], ['Don’t worry about updates.']]) +
      '<div id="err"></div>' + btns([{act:'go', label:'Give the update (2 min)'}, {act:'close', label:'Not yet', cls:'btn-ghost'}]));
    wire({close:closeDlg, go:function(){
      var p = ['u1', 'u2', 'u3', 'u4', 'u5'].map(picked);
      if(p.some(function(x){ return x < 0; })){ $('#err').innerHTML = '<p class="err" role="alert">Pick one line for each of the five parts.</p>'; return; }
      var good = (p[0] === 1) + (p[1] === 0) + (p[2] === 2) + (p[3] === 0) + (p[4] === 1);
      if(!S.update || good >= S.update.good){ S.update = {good:good}; }
      S.updateAt = S.t;
      cost(2, 'Updated the team (' + good + ' of 5 steady parts).');
      S.anxiety = Math.max(0, S.anxiety - good * 6);
      syncControls();
      show('<h2>' + (good === 5 ? 'They know where they <em>stand</em>.' : 'Some of it <em>landed</em>.') + '</h2><p>' +
        (good === 5 ? 'Known, unknown, priority, next step and a real time. Keisha stops asking whether to keep running; she knows the rule now.' : good >= 3 ? 'Most of it worked. Check the parts that panicked, minimized or stated a guess as fact.' : 'Panic and false certainty travel fast on nights. The team is less sure than before.') +
        '</p>' + btns([{act:'close', label:'Back to the line', auto:1}]));
      wire({close:closeDlg});
    }});
  },
  stop: function(){
    if(S.line === 'stop'){
      if(!S.approved){ show('<h2>Restart needs <em>Quality</em>.</h2><p>Restarting after a quality stop needs Quality’s OK. Call Priya.</p>' + btns([{act:'call', label:'Call Quality', auto:1}, {act:'close', label:'Stay stopped', cls:'btn-ghost'}])); wire({call:function(){ open('call'); }, close:closeDlg}); return; }
      if(!S.reverted){ show('<h2>Roll back before you <em>restart</em>.</h2><p>Priya approved restarting at 80 MPa. Set the hold pressure first.</p>' + btns([{act:'rv', label:'Set hold pressure to 80 MPa (2 min)', auto:1}, {act:'close', label:'Stay stopped', cls:'btn-ghost'}])); wire({rv:function(){ doRevert(); closeDlg(); }, close:closeDlg}); return; }
      show('<h2>Restart line <em>3</em>.</h2><p>Hold pressure is at 80 MPa with approval. Keep measuring every part until the chart settles.</p>' + btns([{act:'go', label:'Restart (2 min)', auto:1}, {act:'close', label:'Stay stopped', cls:'btn-ghost'}]));
      wire({close:closeDlg, go:function(){ S.line = 'run'; if(!S.inspect) setInspect(true, true); cost(2, 'Restarted line 3 at 80 MPa.'); syncControls(); toast('Line 3 is running again.'); closeDlg(); }});
      return;
    }
    show('<h2>Stop line <em>3</em>?</h2><div class="dmedia tall"><img src="assets/img/stopped.webp" alt="The same room with the stack light red and an alarm on the screen. Luis holds a door frame and a caliper; Keisha holds a clipboard with a red hold tag." width="1600" height="905"></div><p>At this site anyone can stop for quality. Nothing new can go out of spec, but the 06:00 order is at risk and restarting needs Quality’s OK.</p>' +
      btns([{act:'go', label:'Stop the line', cls:'btn-red', auto:1}, {act:'close', label:'Keep running', cls:'btn-ghost'}]));
    wire({close:closeDlg, go:function(){ S.line = 'stop'; S.stopAt = S.stopAt || S.t; S.anxiety = Math.max(0, S.anxiety - 10); log('Stopped line 3.'); syncControls(); toast('Line 3 stopped. Stack light red.'); closeDlg(); }});
  },
  end: function(){
    show('<h2>End the shift <em>here</em>?</h2><p>It’s ' + hhmm(S.t) + '. You’ll hand off to first shift and go to the debrief.</p>' + btns([{act:'go', label:'End the shift', auto:1}, {act:'close', label:'Keep going', cls:'btn-ghost'}]));
    wire({close:closeDlg, go:function(){ S.pendingEnd = true; S.pendingWhy = 'chose'; closeDlg(); }});
  },
  help: function(){
    show('<h2>How this <em>works</em>.</h2><p>You supervise second shift. The clock pauses while a window is open, and each move costs the time on its button. The shift ends at 23:00 or when you end it.</p>' +
      '<ul class="four"><li><b>Look:</b> select a person or object, or use the list.</li><li><b>Diagnose:</b> name the condition behind each detail.</li><li><b>Stabilize:</b> huddle, then keep the update you promise.</li><li><b>Explore:</b> collect notes and sort them.</li><li><b>Simplify:</b> give Quality one decision and a decider.</li><li><b>Test:</b> measure every part; change the machine only with approval.</li></ul>' +
      '<p>At this site anyone can stop the line for quality. Your score shows at the debrief.</p>' + btns([{act:'close', label:'Back to the line', auto:1}]));
    wire({close:closeDlg});
  }
};
function open(name){ if(S.ended || !VIEWS[name]) return; VIEWS[name](); }

function setInspect(on, quiet){
  S.inspect = on;
  if(on && S.inspectAt === null){ S.inspectAt = S.t; }
  log(on ? 'Started measuring every part.' : 'Went back to hourly checks.');
  if(!quiet) cost(1);
  syncControls();
  if(!quiet) toast(on ? 'Every part gets measured now. Anything over 12.10 goes in the hold tote.' : 'Back to one check an hour.', !on);
}
function doRevert(unapproved){
  S.reverted = true; S.revertAt = S.t; S.inControl = 0;
  S.marks.push({t:S.t, l:'Rolled back to 80', row:2});
  cost(2, unapproved ? 'Rolled hold pressure back to 80 without Quality approval.' : 'Rolled hold pressure back to 80 MPa with Quality approval.');
  if(unapproved) S.log[S.log.length - 1].neg = true;
  syncControls();
  toast(unapproved ? 'Hold pressure set to 80 MPa. No approval on record.' : 'Hold pressure set to 80 MPa. Watch for five averages under the control limit.', !!unapproved);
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
    finish: function(out, sc, secs){
      try{ if(window.parent !== window) window.parent.postMessage({type:'vuca-sim-result', outcome:out, score:sc.total, scores:{stabilize:sc.st, explore:sc.ex, simplify:sc.si, test:sc.te, nonNegotiables:sc.nn}}, '*'); }catch(e){}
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

// ---------- scoring + debrief ----------
function scores(){
  var st = 0, ex = 0, si = 0, te = 0, nn = 0, notes = {};
  if(S.huddle){ st += S.huddle.good * 3; if(S.huddleAt <= 22*60 + 25) st += 3; }
  if(S.update){ st += Math.round(S.update.good * 1.6); }
  if(S.anxPeak >= 85) st -= 4;
  st = Math.max(0, Math.min(20, st));
  notes.st = !S.huddle ? 'You never huddled the team, so their nerves set the pace.' : S.huddle.good < 3 ? 'Your huddle left room for panic or a shrug.' : !S.update ? 'Strong huddle, but the update you owed never came.' : S.update.good < 5 ? 'Good huddle; parts of your update panicked, minimized or guessed.' : 'Steady huddle and a complete update.';
  var found = Object.keys(S.cards).length;
  ex = Math.round(found / 9 * 6) + (S.sort ? Math.round(S.sort.right / 9 * 8) : 0) + (S.diag ? Math.round(S.diag.right * 1.5) : 0);
  notes.ex = (S.diag ? 'Diagnosis ' + S.diag.right + ' of 4. ' : 'You never named the conditions. ') + found + ' of 9 notes found' + (S.sort ? ', ' + S.sort.right + ' sorted correctly.' : ', never sorted.');
  if(S.call){ si = S.call.score; }
  if(S.marcusPush) si -= 3;
  si = Math.max(0, Math.min(20, si));
  notes.si = !S.call ? 'You never called Quality, so the decision stayed tangled.' : S.approved ? 'One clear decision, the key fact, and a clear decider. Priya could say yes.' : !S.call.c2 && S.call.d === 1 ? 'Clear ask, but without the 20:15 change Priya couldn’t approve a fix.' : 'Your call didn’t give Priya one clear decision.';
  if(S.marcusPush) notes.si += ' Pulling maintenance off line 7 wasn’t your call.';
  if(S.inspect || S.inspectAt !== null){ te += (S.firstBadAt === null || S.inspectAt <= S.firstBadAt) ? 8 : 4; }
  if(S.reverted && !S.violation) te += 8; else if(S.line === 'stop') te += 4;
  if(S.checked && !S.violation) te += 4;
  notes.te = (S.inspectAt === null ? 'You never started measuring every part. ' : 'You measured every part' + (S.firstBadAt !== null && S.inspectAt > S.firstBadAt ? ', but only after bad parts were already made. ' : ' in time. ')) + (S.violation ? 'The rollback had no approval.' : S.reverted ? (S.checked ? 'The approved rollback was checked against five averages.' : 'Approved rollback, but you didn’t wait to see it work.') : 'No fix was tested.');
  nn = (S.violation || S.escaped) ? 0 : 20;
  notes.nn = S.violation ? 'You changed a setpoint without Quality approval.' : S.escaped ? S.escaped + ' part' + (S.escaped === 1 ? '' : 's') + ' over 12.10 went into the bin unmeasured.' : 'Nothing out of spec reached the bin, and no rule was bent.';
  return {st:st, ex:ex, si:si, te:te, nn:nn, notes:notes, total:st + ex + si + te + nn};
}
function finish(why){
  if(S.ended) return;
  if(S.modal){ S.pendingEnd = true; S.pendingWhy = why; closeDlg(); return; }
  S.ended = true; S.live = false;
  log(why === 'time' ? 'Shift ended at 23:00.' : 'You ended the shift.');
  var sc = scores();
  var out = (S.violation || S.escaped) ? 'C' : (S.approved && S.reverted && S.line === 'run' && S.update && S.huddle) ? 'A' : 'B';
  var head, text, media;
  if(out === 'A'){
    head = 'Line 3 is back in <em>control</em>.';
    text = 'The rollback worked and the data proves it. No bad parts reached the bin, the team knew the plan, and Priya is fixing WI-0412. The 06:00 order is on track.';
    media = video('endA', 'endA', 'Luis reports the last twenty parts are in spec') + transcript([['Luis', 'Last twenty parts, all in spec.']]);
  } else if(out === 'C'){
    head = 'Quality puts the night on <em>hold</em>.';
    text = S.violation ? 'You changed a setpoint without Quality’s approval. Nobody can vouch for parts made under an unapproved process, so the whole run is held and sorted. The 06:00 order is at risk.' : S.escaped + ' part' + (S.escaped === 1 ? '' : 's') + ' over 12.10 mm reached the bin unmeasured. Quality has to hold and sort the whole run, and the 06:00 order is at risk.';
    media = video('endC', 'endC', 'Keisha says Quality put the run on hold') + transcript([['Keisha', 'Quality put the whole night’s run on hold.']]);
  } else {
    var why2 = [];
    if(S.line === 'stop') why2.push('line 3 is still stopped');
    if(!S.approved) why2.push('Quality never approved a fix');
    else if(!S.reverted) why2.push('the approved rollback never happened');
    if(!S.update) why2.push('the team never got an update');
    if(!S.huddle) why2.push('you never huddled the team');
    head = 'Safe, but not <em>settled</em>.';
    text = 'No bad parts reached the bin and nobody bent a rule. But ' + (why2.length ? why2.join(', ') : 'the cause is still a guess') + ', so first shift inherits the problem.';
    media = '<div class="dmedia"><img src="assets/img/' + (S.line === 'stop' ? 'stopped' : 'huddle') + '.webp" alt="' + (S.line === 'stop' ? 'Line 3 stopped under a red stack light.' : 'The team huddled at the machine screen, still working the problem.') + '" width="1600" height="905"></div>';
  }
  var bar = function(name, v, note){ return '<li><span class="bh"><span>' + name + '</span><span>' + v + ' / 20</span></span><span class="bar" aria-hidden="true"><i style="width:' + (v * 5) + '%"></i></span><p>' + esc(note) + '</p></li>'; };
  var tl = S.log.map(function(e){ return '<li' + (e.neg ? ' class="neg-row"' : '') + '><b>' + hhmm(e.t) + '</b>' + (e.neg ? '<span class="neg">' + esc(e.txt) + '</span>' : esc(e.txt)) + '</li>'; }).join('');
  $('#dbBody').innerHTML = '<p class="eyebrow">Debrief &middot; Second shift, line 3</p><h2 id="dbH" tabindex="-1">' + head + '</h2>' +
    '<div class="db-top"><div>' + media + '<p>' + esc(text) + '</p></div><div><span class="outcome o-' + out + '">Outcome ' + out + '</span><p class="total">' + sc.total + ' / 100</p>' +
    '<ul class="bars">' + bar('Stabilize', sc.st, sc.notes.st) + bar('Explore', sc.ex, sc.notes.ex) + bar('Simplify', sc.si, sc.notes.si) + bar('Test', sc.te, sc.notes.te) + bar('Non-negotiables', sc.nn, sc.notes.nn) + '</ul></div></div>' +
    '<h3>What a strong shift looks like</h3><p>Name the conditions, then huddle early with a steady message and measure every part. Notice the climb began after the 20:15 pressure change, before the resin change. Call Quality with one decision, that fact and a clear decider. Roll back only with approval, then wait for five averages to settle. Keep the update time you promised.</p>' +
    '<h3>Your shift, minute by minute</h3><ol class="tline">' + tl + '</ol>' +
    (LMS.on ? '<p class="lms-note">Your result is saved: ' + (LMS.pass(out, sc.total) ? 'passed' : 'not passed yet') + ', ' + sc.total + ' of 100. You need 70 and no quality hold to pass. You can close this window.</p>' : '') +
    '<div class="btn-row"><button type="button" class="btn" id="againBtn">Run the shift again</button><a class="btn btn-ghost course-link" href="../index.html#p/apply/1">Back to the course</a></div>';
  var d = $('#debrief'); d.showModal();
  var h = $('#dbH'); h.focus();
  $('#againBtn').addEventListener('click', function(){ location.reload(); });
  d.addEventListener('cancel', function(e){ e.preventDefault(); });
  window.simResult = {outcome:out, scores:sc};
  LMS.finish(out, sc, (Date.now() - T0) / 1000);
}

// ---------- wiring ----------
$$('[data-open]').forEach(function(b){ b.addEventListener('click', function(){ opener = b; open(b.getAttribute('data-open')); }); });
$('#inspectBtn').addEventListener('click', function(){ opener = this; if(!S.ended) setInspect(!S.inspect); });
$('#helpBtn').addEventListener('click', function(){ opener = this; open('help'); });
$('#pauseBtn').addEventListener('click', function(){ S.paused = !S.paused; this.setAttribute('aria-pressed', S.paused ? 'true' : 'false'); this.textContent = S.paused ? 'Resume' : 'Pause'; toast(S.paused ? 'Paused.' : 'Clock running.'); });

var intro = $('#intro');
intro.addEventListener('cancel', function(e){ e.preventDefault(); });
$('#startBtn').addEventListener('click', function(){
  var media = $('.intro-media', intro);
  var go = function(){ if(intro.open){ intro.close(); begin(); } };
  if(this.getAttribute('data-skip')){ go(); return; }
  if(FAST || RM){ go(); return; }
  media.innerHTML = '<video playsinline preload="auto" poster="assets/video/intro.jpg" aria-label="Keisha waves you over to line 3"><source src="assets/video/intro.mp4" type="video/mp4"><track kind="captions" srclang="en" label="English" src="assets/video/intro.vtt" default></video>';
  var v = $('video', media);
  this.textContent = 'Skip to the line'; this.setAttribute('data-skip', '1');
  v.addEventListener('ended', go);
  var p = v.play(); if(p && p.catch) p.catch(go);
});
function begin(){
  LMS.start();
  S.live = true; log('You arrive at line 3. Keisha waved you over.');
  toast('Keisha waved you over to line 3. The trend is on the machine screen.');
  $('#scene').focus();
}

var lastTs = null;
function loop(ts){
  if(lastTs !== null && S.live && !S.paused && !S.modal && !S.ended && !document.hidden){
    advance(Math.min(0.25, (ts - lastTs) / 1000) * RATE); render();
  }
  lastTs = ts; requestAnimationFrame(loop);
}
sizeChart(); syncControls(); renderNotes(); render();
intro.showModal(); $('#startBtn').focus({preventScroll:true}); $('.intro-in', intro).scrollTop = 0;
requestAnimationFrame(loop);
window.sim = {S:S, open:open, advance:function(m){ advance(m); render(); }, finish:finish, scores:scores};
})();
