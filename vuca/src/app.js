/* Course engine: interactions, progress, print summary.
   Storage contract: only per-section done flags and the last page, under COURSE_STORE_PREFIX.
   Nothing typed is stored; nothing is ever sent. Learner text is written with textContent only. */
(function(){
'use strict';
var PFX = window.COURSE_STORE_PREFIX, TRACKED = window.COURSE_TRACKED;
var $ = function(s, r){ return (r || document).querySelector(s); };
var $$ = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var store = (function(){ try{ var t = PFX + 't'; localStorage.setItem(t,'1'); localStorage.removeItem(t); return localStorage; }catch(e){ return null; } })();
var mem = {};
function sget(k){ if(store){ try{ return store.getItem(PFX + k); }catch(e){} } return mem[k] || null; }
function sset(k, v){ if(store){ try{ if(v === null) store.removeItem(PFX + k); else store.setItem(PFX + k, v); return; }catch(e){} } if(v === null) delete mem[k]; else mem[k] = v; }
function esc(t){ var d = document.createElement('div'); d.textContent = t; return d.innerHTML; }
function say(msg){ var s = $('#progStatus'); if(!s) return; s.textContent = ''; setTimeout(function(){ s.textContent = msg; }, 30); }
if(!store){ var sn = $('#progStorageNote'); if(sn) sn.hidden = false; }

/* ═══════ PROGRESS ═══════ */
function isDone(k){ return sget('done-' + k) === '1'; }
function renderProgress(){
  var n = TRACKED.filter(function(t){ return isDone(t[0]); }).length, total = TRACKED.length;
  var c = $('#progCount'); if(c) c.textContent = n + '/' + total;
  var f = $('#progFill'); if(f) f.style.width = (n / total * 100) + '%';
  var sum = $('#progSum'); if(sum) sum.textContent = n + ' of ' + total + ' sections complete.';
  var ml = $('#mprogLine'); if(ml) ml.textContent = n + ' of ' + total + ' sections complete';
  var list = $('#progList');
  if(list){
    list.innerHTML = TRACKED.map(function(t){
      var d = isDone(t[0]);
      return '<li class="' + (d ? 'done' : '') + '"><a href="#' + t[0] + '"><span class="pl-n">' + t[1] + '</span><span class="pl-t">' + esc(t[2]) + '</span><span class="pl-s">' + (d ? 'Done' : 'Not yet') + '</span></a></li>';
    }).join('');
  }
  $$('.mlink[data-prog]').forEach(function(a){ a.classList.toggle('done', isDone(a.getAttribute('data-prog'))); });
  $$('.bb-dot').forEach(function(a){
    var k = a.getAttribute('data-rail'), d = isDone(k), t = TRACKED.filter(function(x){ return x[0] === k; })[0];
    a.classList.toggle('done', d);
    if(t) a.setAttribute('aria-label', t[1] + ' ' + t[2] + (d ? ', done' : ', not done'));
  });
  $$('.mark-done').forEach(function(b){
    var d = isDone(b.getAttribute('data-done'));
    b.setAttribute('aria-pressed', d ? 'true' : 'false');
    var label = b.getAttribute('data-label') || b.textContent.trim();
    if(!b.getAttribute('data-label')) b.setAttribute('data-label', label);
    var doneTxt = label.replace(/^Mark /, ''); doneTxt = doneTxt.charAt(0).toUpperCase() + doneTxt.slice(1);
    b.lastChild.textContent = d ? doneTxt : label;
  });
  syncBarDone();
}
function setDone(k, v){
  sset('done-' + k, v ? '1' : null);
  renderProgress();
  var t = TRACKED.filter(function(x){ return x[0] === k; })[0];
  if(t) say(t[2] + (v ? ' marked done. ' : ' marked not done. ') + TRACKED.filter(function(x){ return isDone(x[0]); }).length + ' of ' + TRACKED.length + ' sections complete.');
}
function syncBarDone(){
  var b = $('#bbDone'); if(!b || !window.coursePager) return;
  var k = window.coursePager.current().key;
  var tracked = TRACKED.some(function(t){ return t[0] === k; });
  b.hidden = !tracked;
  if(tracked){ var d = isDone(k); b.setAttribute('aria-pressed', d ? 'true' : 'false'); b.querySelector('.bb-done-t').textContent = d ? 'Done' : 'Mark done'; b.setAttribute('aria-label', d ? 'Done with this section. Select to undo.' : 'Mark done for this section'); }
}
$$('.mark-done').forEach(function(b){ b.addEventListener('click', function(){ var k = b.getAttribute('data-done'); setDone(k, !isDone(k)); }); });
var bbd = $('#bbDone');
if(bbd) bbd.addEventListener('click', function(){ var k = window.coursePager.current().key; setDone(k, !isDone(k)); });
document.addEventListener('course:page', syncBarDone);
var reset = $('#progReset');
if(reset) reset.addEventListener('click', function(){
  TRACKED.forEach(function(t){ sset('done-' + t[0], null); });
  sset('page', null);
  renderProgress();
  say('Progress reset. All sections are marked not done.');
});

/* progress panel + mobile menu */
var pb = $('#progBtn'), pp = $('#progPanel');
function closePanel(ret){ if(!pp || pp.hidden) return; pp.hidden = true; pb.setAttribute('aria-expanded','false'); if(ret) pb.focus(); }
if(pb && pp){
  pb.addEventListener('click', function(){ var open = pp.hidden; pp.hidden = !open; pb.setAttribute('aria-expanded', open ? 'true' : 'false'); if(open){ var a = pp.querySelector('a'); if(a) a.focus(); } });
  pp.addEventListener('click', function(e){ if(e.target.closest('a')) closePanel(false); });
  document.addEventListener('click', function(e){ if(!pp.hidden && !pp.contains(e.target) && !pb.contains(e.target)) closePanel(false); });
}
var mb = $('#menuBtn'), mm = $('#mobileMenu');
function setMenu(open){
  document.body.classList.toggle('menu-open', open);
  mb.setAttribute('aria-expanded', open ? 'true' : 'false');
  mb.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  if(open){ var a = mm.querySelector('a'); if(a) a.focus(); }
}
if(mb && mm){
  mm.setAttribute('aria-hidden', 'true');
  mb.addEventListener('click', function(){ var o = !document.body.classList.contains('menu-open'); setMenu(o); mm.setAttribute('aria-hidden', o ? 'false' : 'true'); });
  mm.addEventListener('click', function(e){ if(e.target.closest('a')){ setMenu(false); mm.setAttribute('aria-hidden','true'); } });
  mm.addEventListener('keydown', function(e){
    if(e.key !== 'Tab') return;
    var f = [mb].concat($$('a', mm)), i = f.indexOf(document.activeElement);
    if(e.shiftKey && i <= 0){ e.preventDefault(); f[f.length - 1].focus(); }
    else if(!e.shiftKey && i === f.length - 1){ e.preventDefault(); mb.focus(); }
  });
}
document.addEventListener('keydown', function(e){
  if(e.key !== 'Escape') return;
  if(document.body.classList.contains('menu-open')){ setMenu(false); mm.setAttribute('aria-hidden','true'); mb.focus(); }
  closePanel(true);
});

/* ═══════ FLIP CARDS ═══════ */
$$('.flip-btn').forEach(function(b){
  b.addEventListener('click', function(){ var f = !b.classList.contains('flipped'); b.classList.toggle('flipped', f); b.setAttribute('aria-expanded', f ? 'true' : 'false'); });
});

/* ═══════ DRILLS (classify) ═══════ */
$$('[data-drill]').forEach(function(d, di){
  var opts = d.getAttribute('data-opts').split('|').map(function(p){ var x = p.split(':'); return { v:x[0], label:x.slice(1).join(':') }; });
  var items = $$('.drill-item', d), target = parseInt(d.getAttribute('data-target'), 10) || 0;
  var scoreEl = $('.drill-score', d);
  function label(v){ for(var i = 0; i < opts.length; i++) if(opts[i].v === v) return opts[i].label; return v; }
  function score(){
    var answered = 0, right = 0;
    items.forEach(function(it){ var c = it.getAttribute('data-chosen'); if(c){ answered++; if(c === it.getAttribute('data-answer')) right++; } });
    var txt = answered < items.length ? answered + ' of ' + items.length + ' answered' : right + ' of ' + items.length + ' correct';
    if(answered === items.length && target) txt += right >= target ? ' · target met' : ' · target is ' + target + ', try again';
    if(scoreEl) scoreEl.textContent = txt;
  }
  items.forEach(function(it, ii){
    var q = $('.drill-q', it); var qid = 'dq-' + di + '-' + ii; q.id = qid;
    var box = $('.opts', it); box.setAttribute('role', 'group'); box.setAttribute('aria-labelledby', qid);
    opts.forEach(function(o){
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = o.label; b.setAttribute('data-v', o.v); b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function(){
        $$('button', box).forEach(function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); x.classList.remove('is-right'); });
        it.setAttribute('data-chosen', o.v);
        var ans = it.getAttribute('data-answer'), why = it.getAttribute('data-why') || '', fb = $('.fb', it);
        if(o.v === ans) fb.innerHTML = '<span class="ok-t">Correct</span>' + esc(why);
        else {
          fb.innerHTML = '<span class="no-t">Not quite</span>The better answer is <b>' + esc(label(ans)) + '</b>. ' + esc(why);
          var rb = box.querySelector('[data-v="' + ans + '"]'); if(rb) rb.classList.add('is-right');
        }
        score();
        d.dispatchEvent(new CustomEvent('drill:change', { bubbles:true }));
      });
      box.appendChild(b);
    });
  });
  score();
});
/* Facts, Assumptions, Questions columns mirror the learner's own sort */
var faq = $('#faqCols');
if(faq){
  var faqDrill = faq.previousElementSibling;
  var renderFaq = function(){
    $$('ul[data-col]', faq).forEach(function(u){ u.innerHTML = ''; });
    $$('.drill-item', faqDrill).forEach(function(it){
      var c = it.getAttribute('data-chosen'); if(!c) return;
      var u = faq.querySelector('ul[data-col="' + c + '"]'); if(!u) return;
      var li = document.createElement('li'); li.textContent = $('.drill-q', it).textContent.replace(/^\d+/, '').trim(); u.appendChild(li);
    });
  };
  faqDrill.addEventListener('drill:change', renderFaq);
}

/* ═══════ PICKS (single best answer; data-open = no right answer) ═══════ */
$$('[data-pick]').forEach(function(p){
  var open = p.hasAttribute('data-open'), fb = p.querySelector(':scope > .fb');
  $$('.opts button', p).forEach(function(b){
    b.addEventListener('click', function(){
      $$('.opts button', p).forEach(function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      var t = b.getAttribute('data-fb') || '';
      if(open) fb.innerHTML = esc(t);
      else if(b.getAttribute('data-ok')) fb.innerHTML = '<span class="ok-t">Best choice</span>' + esc(t);
      else fb.innerHTML = '<span class="no-t">Not the best choice</span>' + esc(t) + ' Try another option.';
    });
  });
});

/* ═══════ SEQUENCER (move up / move down) ═══════ */
var UP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 15l-6-6-6 6"/></svg>';
var DN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
function makeSeq(ol, live, onMove){
  function refresh(){
    var lis = $$('li', ol);
    lis.forEach(function(li, i){
      var t = $('.st', li).textContent;
      var u = $('.mv-up', li), d = $('.mv-dn', li);
      u.disabled = i === 0; d.disabled = i === lis.length - 1;
      u.setAttribute('aria-label', 'Move ' + t + ' up. Now ' + (i + 1) + ' of ' + lis.length);
      d.setAttribute('aria-label', 'Move ' + t + ' down. Now ' + (i + 1) + ' of ' + lis.length);
    });
  }
  function move(li, dir, btnClass){
    var sib = dir < 0 ? li.previousElementSibling : li.nextElementSibling;
    if(!sib) return;
    if(dir < 0) ol.insertBefore(li, sib); else ol.insertBefore(sib, li);
    $$('li', ol).forEach(function(x){ x.classList.remove('just-moved'); }); li.classList.add('just-moved');
    refresh();
    var b = $(btnClass, li); if(b.disabled) b = $(btnClass === '.mv-up' ? '.mv-dn' : '.mv-up', li); b.focus();
    var pos = $$('li', ol).indexOf(li) + 1;
    if(live){ live.textContent = $('.st', li).textContent + ' moved to position ' + pos + ' of ' + $$('li', ol).length + '.'; }
    if(onMove) onMove();
  }
  $$('li', ol).forEach(function(li){
    var mv = document.createElement('span'); mv.className = 'mv';
    mv.innerHTML = '<button type="button" class="mv-up">' + UP + '</button><button type="button" class="mv-dn">' + DN + '</button>';
    li.appendChild(mv);
    $('.mv-up', li).addEventListener('click', function(){ move(li, -1, '.mv-up'); });
    $('.mv-dn', li).addEventListener('click', function(){ move(li, 1, '.mv-dn'); });
  });
  refresh();
  return { refresh:refresh };
}
$$('[data-seq]').forEach(function(w){
  var ol = $('ol.seq', w), live = $('[data-seq-live]', w), fb = w.querySelector(':scope > .fb');
  var order = w.getAttribute('data-order').split(',');
  makeSeq(ol, live, function(){ fb.textContent = ''; });
  $('[data-seq-check]', w).addEventListener('click', function(){
    var cur = $$('li', ol).map(function(li){ return li.getAttribute('data-k'); });
    var right = cur.filter(function(k, i){ return k === order[i]; }).length;
    if(right === order.length) fb.innerHTML = '<span class="ok-t">Correct</span>All six in order. A question first, success measures before you run it, and a decision at the end.';
    else fb.innerHTML = '<span class="no-t">Not yet</span>' + right + ' of ' + order.length + ' are in the right spot. Hint: you can&rsquo;t judge a test without agreeing on success measures before you run it.';
  });
});

/* ═══════ STRANDED! island simulator ═══════ */
(function(){
  var root = $('#isle'); if(!root) return;
  var ITEMS = ['Battery-powered fan','Rubber duck','Umbrella','Marshmallows','Duct tape','Yoga mat','Stainless steel bowl','Shower curtain','Compact mirror','Inflatable flamingo','Magnifying glass','Aluminum foil'];
  var ROUNDS = [
    { r:'Round 1 of 5 · your first ranking', t:'Emergency landing', alert:null },
    { r:'Round 2 of 5 · change 1', t:'Storm clouds', alert:'You&rsquo;ve just spotted dark storm clouds approaching. Heavy rain is expected within the next few hours, and the weather may stay cloudy for several days. Reconsider your ranking.' },
    { r:'Round 3 of 5 · change 2', t:'Planes overhead', alert:'One of your group spots a small aircraft in the distance. A few minutes later another plane flies overhead, but neither seems to notice you. Rescuers may be searching the area, but you don&rsquo;t know when they&rsquo;ll be back. Which items just became more valuable? Which became less important?' },
    { r:'Round 4 of 5 · change 3', t:'An unknown fruit', alert:'Someone finds an unfamiliar fruit growing on the island. It might be edible. Nobody can identify it.' },
    { r:'Round 5 of 5 · change 4', t:'Too many jobs, too few things', alert:'You realize your limited supplies must serve competing purposes at once: shelter, drinking water, signaling, and warmth. Every item you assign to one job is taken from another.' }
  ];
  var ol = $('#isleList'), live = $('#isleLive'), next = $('#isleNext'), log = $('#isleLog');
  ol.innerHTML = ITEMS.map(function(n){ return '<li data-k="' + esc(n) + '"><span class="st">' + esc(n) + '</span><span class="delta" aria-hidden="true"></span></li>'; }).join('');
  var snaps = [], round = 0;
  function order(){ return $$('li', ol).map(function(li){ return li.getAttribute('data-k'); }); }
  function deltas(){
    var prev = snaps[snaps.length - 1];
    $$('li', ol).forEach(function(li, i){
      var el = $('.delta', li);
      if(!prev){ el.textContent = ''; return; }
      var d = prev.indexOf(li.getAttribute('data-k')) - i;
      el.textContent = d > 0 ? 'Up ' + d : d < 0 ? 'Down ' + (-d) : '';
    });
  }
  makeSeq(ol, live, deltas);
  function moved(a, b){ return a.filter(function(k, i){ return b[i] !== k; }).length; }
  function paint(){
    var R = ROUNDS[round];
    $('#isleRound').textContent = R.r.replace(/\\u00b7/g, '·');
    $('#isleTitle').textContent = R.t;
    var al = $('#isleAlert');
    if(R.alert){ al.hidden = false; $('#isleAlertText').innerHTML = R.alert; $('#isleText').textContent = 'New information just arrived. Re-rank if it changes your thinking, then lock in.'; }
    $$('.steps-dots span', root).forEach(function(s, i){ s.classList.toggle('on', i <= round); });
  }
  next.addEventListener('click', function(){
    if(round >= ROUNDS.length){ return; }
    var o = order(), msg;
    var m = snaps.length ? moved(o, snaps[snaps.length - 1]) : 0;
    snaps.push(o);
    var li = document.createElement('li');
    li.textContent = (round === 0 ? 'First ranking locked. Top three: ' : ROUNDS[round].t + ': moved ' + m + ' item' + (m === 1 ? '' : 's') + '. Top three: ') + o.slice(0,3).join(', ') + '.';
    log.appendChild(li);
    round++;
    if(round < ROUNDS.length){
      paint(); deltas();
      msg = 'Ranking locked. New information: ' + ROUNDS[round].t + '. ' + $('#isleAlertText').textContent;
      if(round === ROUNDS.length - 1) next.innerHTML = 'Lock in my final ranking ' + next.querySelector('svg').outerHTML;
    } else {
      $$('.steps-dots span', root).forEach(function(s){ s.classList.add('on'); });
      $('#isleRound').textContent = 'Finished';
      $('#isleTitle').textContent = 'You made it through four changes';
      $('#isleText').textContent = 'Turn the page to debrief what happened to your decisions.';
      $('#isleAlert').hidden = true;
      next.disabled = true; next.textContent = 'Game complete';
      $$('.mv button', ol).forEach(function(b){ b.disabled = true; });
      summarize();
      msg = 'Game complete. Turn the page to debrief.';
    }
    live.textContent = msg;
  });
  function summarize(){
    var s = $('#isleSummary'); if(!s) return;
    var first = snaps[0], last = snaps[snaps.length - 1], rows = [], total = 0;
    for(var i = 1; i < snaps.length; i++){ var m = moved(snaps[i], snaps[i-1]); total += m; rows.push('<li><b>' + esc(ROUNDS[i].t) + ':</b> you moved ' + m + ' item' + (m === 1 ? '' : 's') + '.</li>'); }
    var big = null, bigD = 0;
    first.forEach(function(k){ var d = first.indexOf(k) - last.indexOf(k); if(Math.abs(d) > Math.abs(bigD)){ bigD = d; big = k; } });
    s.innerHTML = '<p class="flabel">How your ranking moved</p><ul class="vlist">' + rows.join('') + '</ul>' +
      '<p style="margin-top:12px">Your top three went from <b>' + esc(first.slice(0,3).join(', ')) + '</b> to <b>' + esc(last.slice(0,3).join(', ')) + '</b>.' +
      (big ? ' The biggest mover was <b>' + esc(big) + '</b> (' + (bigD > 0 ? 'up ' : 'down ') + Math.abs(bigD) + ' places).' : ' Your ranking ended where it started. Did you hold firm on purpose, or did the changes not register?') + '</p>' +
      '<p class="hinttxt">' + total + ' moves in total across four changes. There is no correct ranking, so focus on how the changes affected your thinking.</p>';
    window.VUCA_ISLE = { first:first, last:last, total:total };
  }
})();

/* ═══════ SELF-ASSESSMENT ═══════ */
(function(){
  var root = $('#sa'); if(!root) return;
  var LAB = ['Rarely true','Sometimes true','Often true','Usually true','Consistently true'];
  var NAMES = { v:'Volatility', u:'Uncertainty', c:'Complexity', a:'Ambiguity' };
  var TIPS = { v:'Stabilize (section 05, Module B): pause, confirm what changed and what didn’t, name the priority, set a checkpoint.',
    u:'Explore (section 05, Module C): practice saying what you know, what you don’t know yet, and what happens next.',
    c:'Simplify (section 05, Module D): use the outcome, factors, people, and ownership map before acting.',
    a:'Test (section 05, Module E): design one small, safe test instead of waiting for certainty.' };
  var sets = $$('.rate', root), show = $('#saShow'), hint = $('#saHint'), out = $('#saOut');
  sets.forEach(function(fs){
    var k = fs.getAttribute('data-k'), sc = $('.scale', fs);
    sc.innerHTML = LAB.map(function(l, i){ return '<label><input type="radio" name="sa-' + k + '" value="' + (i+1) + '" /><b>' + (i+1) + '</b><small>' + l + '</small><span class="sr"> ' + l + '</span></label>'; }).join('');
    $$('input', sc).forEach(function(r){ r.addEventListener('change', check); });
  });
  function vals(){ var o = {}; sets.forEach(function(fs){ var c = $('input:checked', fs); if(c) o[fs.getAttribute('data-k')] = +c.value; }); return o; }
  function check(){ var n = Object.keys(vals()).length; show.disabled = n < 4; hint.textContent = n < 4 ? 'Rate all four to see your profile (' + n + ' of 4 done).' : 'Ready.'; }
  show.addEventListener('click', function(){
    var v = vals(), ks = Object.keys(NAMES);
    var hi = Math.max.apply(null, ks.map(function(k){ return v[k]; })), lo = Math.min.apply(null, ks.map(function(k){ return v[k]; }));
    var his = ks.filter(function(k){ return v[k] === hi; }), los = ks.filter(function(k){ return v[k] === lo; });
    var html = '<p class="flabel">Your profile</p>' + ks.map(function(k){
      var cls = (hi !== lo && v[k] === hi) ? 'hi' : (hi !== lo && v[k] === lo) ? 'lo' : '';
      return '<div class="pbar ' + cls + '"><span>' + NAMES[k] + '</span><span class="track"><span class="fill" style="width:' + (v[k] * 20) + '%"></span></span><b>' + v[k] + '/5</b></div>';
    }).join('');
    if(hi === lo) html += '<p style="margin-top:14px">You rated all four the same (' + hi + ' of 5). Ask a team member which condition they see you handle best and worst; an outside view often breaks the tie.</p>';
    else {
      html += '<p style="margin-top:14px"><b>Strongest:</b> ' + his.map(function(k){ return NAMES[k]; }).join(' and ') + '. What behaviors contribute to that? Keep doing them on purpose.</p>';
      html += '<p style="margin-top:8px"><b>Most room to grow:</b> ' + los.map(function(k){ return NAMES[k]; }).join(' and ') + '. What makes it challenging?</p>';
      html += '<ul class="vlist" style="margin-top:8px">' + los.map(function(k){ return '<li>' + esc(TIPS[k]) + '</li>'; }).join('') + '</ul>';
    }
    out.innerHTML = html;
    window.VUCA_SA = v;
  });
})();

/* ═══════ SCENARIO TABS + DIAGNOSIS ═══════ */
(function(){
  var root = $('#scen'); if(!root) return;
  var tabs = $$('[role=tab]', root), NAMES = { v:'Volatility', u:'Uncertainty', c:'Complexity', a:'Ambiguity' };
  function sel(t, focus){
    tabs.forEach(function(x){ var on = x === t; x.setAttribute('aria-selected', on ? 'true' : 'false'); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
    if(focus) t.focus();
  }
  tabs.forEach(function(t, i){
    t.addEventListener('click', function(){ sel(t); });
    t.addEventListener('keydown', function(e){
      var j = null;
      if(e.key === 'ArrowRight') j = (i + 1) % tabs.length; else if(e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
      else if(e.key === 'Home') j = 0; else if(e.key === 'End') j = tabs.length - 1;
      if(j !== null){ e.preventDefault(); e.stopPropagation(); sel(tabs[j], true); }
    });
  });
  $$('[role=tabpanel]', root).forEach(function(p){
    var prim = p.getAttribute('data-diag'), fs = $('.checks', p), fb = p.querySelector(':scope > .fb');
    Object.keys(NAMES).forEach(function(k){ var l = document.createElement('label'); l.innerHTML = '<input type="checkbox" value="' + k + '" /> ' + NAMES[k]; fs.appendChild(l); });
    $('[data-diag-check]', p).addEventListener('click', function(){
      var ch = $$('input:checked', fs).map(function(i){ return i.value; });
      if(!ch.length){ fb.innerHTML = 'Tick at least one condition first.'; return; }
      var others = ch.filter(function(k){ return k !== prim; }).map(function(k){ return NAMES[k]; });
      if(ch.indexOf(prim) > -1) fb.innerHTML = '<span class="ok-t">Good diagnosis</span>The main condition is <b>' + NAMES[prim] + '</b>.' + (others.length ? ' You also ticked ' + esc(others.join(' and ')) + '; that can be present too, but ' + NAMES[prim] + ' drives this one.' : '');
      else fb.innerHTML = '<span class="no-t">Not quite</span>The main condition here is <b>' + NAMES[prim] + '</b>. Reread the scenario: what is making it difficult right now?';
      $('.reveal-box', p).hidden = false;
    });
  });
})();

/* ═══════ MESSAGE BUILDER ═══════ */
(function(){
  var root = $('#msg'); if(!root) return;
  var list = $('#msgCheck'); list.removeAttribute('aria-live');
  var status = document.createElement('p'); status.className = 'sr'; status.setAttribute('aria-live', 'polite'); root.appendChild(status);
  var LEAD = { known:'Here’s where we are. ', unknown:'What we don’t know yet: ', priority:'Our priority right now: ', next:'Next: ', update:'I’ll update you ' };
  var last = -1;
  function upd(){
    var n = 0, parts = [];
    $$('[data-msg]', root).forEach(function(t){
      var k = t.getAttribute('data-msg'), v = t.value.trim(), ok = v.length >= 3, li = list.querySelector('[data-c="' + k + '"]');
      li.classList.toggle('ok', ok); $('.st', li).textContent = ok ? '✓ In place' : 'Missing';
      if(ok){ n++; parts.push(LEAD[k] + v + (/[.!?]$/.test(v) ? '' : '.')); }
    });
    $('#msgPreview').textContent = parts.join(' ');
    if(n !== last){ status.textContent = n + ' of 5 elements in place.' + (n === 5 ? ' Your message covers all five.' : ''); last = n; }
  }
  $$('[data-msg]', root).forEach(function(t){ t.addEventListener('input', upd); });
  var ex = $('#msgExample'), exBox = $('#msgEx');
  ex.setAttribute('aria-expanded', 'false'); ex.setAttribute('aria-controls', 'msgEx');
  ex.addEventListener('click', function(){ var o = exBox.hidden; exBox.hidden = !o; ex.setAttribute('aria-expanded', o ? 'true' : 'false'); ex.textContent = o ? 'Hide the example' : 'Show an example message'; });
  upd();
})();

/* ═══════ QUIZ + L1 RATING ═══════ */
(function(){
  var sets = $$('fieldset.qz'); if(!sets.length) return;
  var REVISIT = ['02 Name it','02 Name it','02 Name it','05 Respond','05 Respond, Module B','05 Respond, Module C','05 Respond, Module D','05 Respond, Module E','06 The challenge, Step 4','05 Respond, Module F'];
  var hint = $('#quizHint'), out = $('#quizScore');
  $('#quizSubmit').addEventListener('click', function(){
    var missing = sets.filter(function(fs){ return !$('input:checked', fs); });
    if(missing.length){ hint.textContent = 'Answer all ten first: ' + missing.length + ' left.'; var i = $('input', missing[0]); if(i){ if(window.coursePager && window.coursePager.goToEl) window.coursePager.goToEl(i); i.focus(); } return; }
    hint.textContent = '';
    var right = 0, miss = [];
    sets.forEach(function(fs, i){
      var v = $('input:checked', fs).value, ok = v === fs.getAttribute('data-ok'), fb = $('.fb', fs);
      if(ok) right++; else miss.push(i);
      fb.innerHTML = (ok ? '<span class="ok-t">Correct</span>' : '<span class="no-t">Not quite</span>') + esc(fs.getAttribute('data-why').replace(/&rsquo;/g, '’'));
    });
    var pass = right >= 8;
    out.innerHTML = '<span class="big">' + right + '/10</span><div><p><b>' + (pass ? 'You met the course objectives.' : 'Close. Eight correct meets the objectives.') + '</b></p>' +
      (miss.length ? '<p>To review: ' + esc(miss.map(function(i){ return 'Q' + (i+1) + ' (' + REVISIT[i] + ')'; }).join('; ')) + '. Feedback is under each question; select Clear and retry to try again.</p>' : '<p>A perfect score. Your action plan is next.</p>') + '</div>';
    window.VUCA_QUIZ = right;
    if(window.coursePager && window.coursePager.goToEl) window.coursePager.goToEl(out);
    out.setAttribute('tabindex', '-1'); out.focus();
  });
  $('#quizReset').addEventListener('click', function(){
    sets.forEach(function(fs){ $$('input', fs).forEach(function(i){ i.checked = false; }); $('.fb', fs).innerHTML = ''; });
    out.innerHTML = '<p>Answer all ten questions and select Check my answers. Your score appears here.</p>';
    hint.textContent = 'Cleared. Start again from question 1.';
    if(window.coursePager && window.coursePager.goToEl) window.coursePager.goToEl(sets[0]);
    $('input', sets[0]).focus();
  });
  var rt = $('#rating');
  if(rt){ rt.innerHTML = [1,2,3,4,5].map(function(n){ return '<label><input type="radio" name="l1" value="' + n + '" />' + n + '<span class="sr"> of 5</span></label>'; }).join(''); }
  var cp = $('#fbCopy');
  if(cp) cp.addEventListener('click', function(){
    var r = $('input[name=l1]:checked'), txt = 'VUCA for Team Leaders feedback\nUsefulness: ' + (r ? r.value + ' of 5' : 'not rated') + '\nComment: ' + ($('#fbText').value.trim() || '(none)') + (window.VUCA_QUIZ != null ? '\nKnowledge check: ' + window.VUCA_QUIZ + '/10' : '');
    var h = $('#fbHint');
    var done = function(){ h.textContent = 'Copied. Paste it into your post-course survey.'; };
    if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function(){ h.textContent = 'Copy blocked by the browser. Select the comment box text and copy it yourself.'; });
    else h.textContent = 'Copy isn’t available in this browser. Select the comment box text and copy it yourself.';
  });
})();

/* ═══════ PRINT SUMMARY ═══════ */
function buildPrint(){
  var P = $('#printSummary'); P.innerHTML = '';
  function h(tag, t, cls){ var e = document.createElement(tag); e.textContent = t; if(cls) e.className = cls; P.appendChild(e); return e; }
  function qa(q, a){ if(!a) return; h('p', q, 'pq'); h('p', a, 'pa'); }
  var logo = document.createElement('img'); logo.src = $('header.nav .logo img').src; logo.alt = 'Entegris'; P.appendChild(logo);
  h('h1', 'VUCA for Team Leaders: my course summary');
  h('p', 'Printed ' + new Date().toLocaleDateString() + '. Nothing on this page was stored or sent; it was built from this browser tab.');
  h('h2', 'My one-week action plan');
  var PQ = ['The situation I am facing is','The strongest VUCA condition is','The impact on my team is','My typical reaction is','A more effective response would be','One question I need to ask is','One conversation I need to have is','One action I will take within the next week is'];
  var any = false;
  $$('[data-plan]').forEach(function(t, i){ var v = t.value.trim(); if(v){ any = true; qa((i+1) + '. ' + PQ[i] + ':', v); } });
  if(!any) h('p', 'Not filled in yet. Complete section 08, then print again.');
  var msg = $('#msgPreview') ? $('#msgPreview').textContent.trim() : '';
  if(msg){ h('h2', 'My team update (the challenge, step 4)'); h('p', msg, 'pa'); }
  if(window.VUCA_SA){ h('h2', 'My self-assessment'); var N = { v:'Volatility', u:'Uncertainty', c:'Complexity', a:'Ambiguity' }; Object.keys(N).forEach(function(k){ h('p', N[k] + ': ' + window.VUCA_SA[k] + ' of 5'); }); }
  var refl = [['sa-strength','One strength I bring'],['sa-hard','The condition that is hardest for me'],['sa-improve','One behavior to improve'],['open1','A day that went sideways: what changed'],['open2','Root cause'],['open3','How I led through it']];
  var rf = refl.filter(function(r){ var t = $('[data-keep="' + r[0] + '"]'); return t && t.value.trim(); });
  if(rf.length){ h('h2', 'My reflections'); rf.forEach(function(r){ qa(r[1] + ':', $('[data-keep="' + r[0] + '"]').value.trim()); }); }
  if(window.VUCA_QUIZ != null){ h('h2', 'Knowledge check'); h('p', window.VUCA_QUIZ + ' of 10 correct' + (window.VUCA_QUIZ >= 8 ? ' (objectives met).' : '.')); }
  h('h2', 'The model on one line');
  ['Volatile: stabilize. Pause, confirm what changed and what didn’t, name the priority, set a checkpoint.','Uncertain: explore. Facts, assumptions, questions. Say what you know, what you don’t, and what’s next.','Complex: simplify. Outcome, factors, people, ownership.','Ambiguous: test. Small, safe, measured, reviewed, inside safety and quality requirements.','Before any of it, ask: what is making this situation difficult right now?'].forEach(function(l){ h('p', l); });
}
$$('.print-btn').forEach(function(b){ b.addEventListener('click', function(){ buildPrint(); window.print(); }); });
window.addEventListener('beforeprint', buildPrint);


/* ═══════ COVER: letter split, video play and pause ═══════ */
(function(){
  var ct = $('[data-split]');
  if(ct){
    var i = 0;
    var walk = function(node, out){
      Array.prototype.slice.call(node.childNodes).forEach(function(n){
        if(n.nodeType === 3){
          n.textContent.split(/(\s+)/).forEach(function(part){
            if(!part) return;
            if(/^\s+$/.test(part)){ out.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'w';
            part.split('').forEach(function(c){ var ch = document.createElement('span'); ch.className = 'ch'; ch.textContent = c; ch.style.setProperty('--i', i++); w.appendChild(ch); });
            out.appendChild(w);
          });
        } else if(n.nodeType === 1){
          var clone = n.cloneNode(false); out.appendChild(clone); walk(n, clone);
        }
      });
    };
    var holder = document.createElement('span'); walk(ct, holder);
    ct.replaceChildren.apply(ct, Array.prototype.slice.call(holder.childNodes));
    var cover = ct.closest('.cover'); cover.style.setProperty('--n', i);
    $$('.cover-vuca li', cover).forEach(function(li, k){ li.style.setProperty('--k', k); });
  }
  var v = $('#coverVideo'), btn = $('#coverPause');
  if(!v || !btn) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var userPaused = reduce.matches;
  function onCover(){ var pg = v.closest('.page'); return !pg || pg.classList.contains('cur'); }
  function sync(){
    btn.setAttribute('aria-pressed', userPaused ? 'true' : 'false'); v.closest('.cover').classList.toggle('still', userPaused);
    $('.cp-t', btn).textContent = userPaused ? 'Play motion' : 'Pause motion';
    if(!userPaused && onCover()){ var pr = v.play(); if(pr && pr.catch) pr.catch(function(){}); } else { v.pause(); }
  }
  btn.addEventListener('click', function(){ userPaused = !userPaused; sync(); });
  document.addEventListener('course:page', sync);
  sync();
})();

/* links out open in a new tab */
$$('a[href]').forEach(function(a){ var h = a.getAttribute('href'); if(h && h.charAt(0) !== '#' && !/^mailto:/.test(h)){ a.target = '_blank'; a.rel = 'noopener'; if(!a.querySelector('.sr')){ var s = document.createElement('span'); s.className = 'sr'; s.textContent = ' (opens in a new tab)'; a.appendChild(s); } } });

renderProgress();

/* Live simulation, opened inside the course. The sim runs in an iframe with ?embed=1, so it never talks to an LMS
   itself; it posts its result here. The result is shown for this visit only and is not stored. */
(function(){
  var open = document.getElementById('simOpen'), dlg = document.getElementById('simDlg');
  if(!open || !dlg || typeof dlg.showModal !== 'function') return;   // without dialog support the link opens the sim page
  var fr = document.getElementById('simFrame'), res = document.getElementById('simResult');
  var LABEL = {A:'line 3 back in control', B:'safe, but not settled', C:'Quality put the run on hold'};
  function shut(){ if(dlg.open) dlg.close(); }
  open.addEventListener('click', function(e){
    e.preventDefault();
    var extra = /[?&]fast\b/.test(location.search) ? '&fast=1' : '';
    fr.src = open.getAttribute('href') + '?embed=1' + extra;
    document.documentElement.classList.add('sim-open');
    dlg.showModal();
    fr.focus();
  });
  dlg.addEventListener('close', function(){ fr.src = 'about:blank'; document.documentElement.classList.remove('sim-open'); open.focus(); });
  document.getElementById('simClose').addEventListener('click', shut);
  window.addEventListener('message', function(e){
    if(e.source !== fr.contentWindow || !e.data || typeof e.data !== 'object') return;
    if(e.data.type === 'vuca-sim-close'){ shut(); }
    else if(e.data.type === 'vuca-sim-result'){
      res.hidden = false;
      res.innerHTML = '<b>Your run: ' + Number(e.data.score) + ' of 100</b>, ' + (LABEL[e.data.outcome] || 'finished') + '. Run it again anytime, or work through the steps below.';
      window.courseSimResult = {outcome:e.data.outcome, score:e.data.score, scores:e.data.scores};
    }
  });
})();
/* facilitator narration: one recorded clip per page (voice: Bella), with its transcript on screen.
   Off until the learner selects Listen; then each page turn plays that page's clip. Nothing is stored. */
(function(){
  var N = window.COURSE_NARR, btn = document.getElementById('narBtn'), panel = document.getElementById('narPanel');
  if(!N || !btn || !panel || !window.coursePager || typeof Audio === 'undefined') return;
  var body = document.getElementById('narBody'), label = document.getElementById('narLabel'), prog = document.getElementById('narProg'),
      bPlay = document.getElementById('narPlay'), bReplay = document.getElementById('narReplay'),
      bText = document.getElementById('narText'), bStop = document.getElementById('narStop');
  var root = document.documentElement, a = new Audio(), on = false, curId = '';
  a.preload = 'auto';
  btn.hidden = false;
  function pageId(){ var c = window.coursePager.current(); return c.key + '-' + c.n; }
  function fit(){ root.style.setProperty('--nar-h', on ? (panel.offsetHeight + 20) + 'px' : '0px'); }
  function state(){
    var playing = !a.paused && !a.ended;
    panel.classList.toggle('playing', playing);
    bPlay.textContent = playing ? 'Pause' : 'Play';
  }
  function load(play){
    var id = pageId(), c = window.coursePager.current();
    curId = id;
    label.textContent = 'Narration · ' + (c.label || '');
    if(!N[id]){ body.textContent = 'No narration for this page.'; a.removeAttribute('src'); try{ a.load(); }catch(e){} state(); fit(); return; }
    body.textContent = N[id];
    body.scrollTop = 0;
    prog.style.width = '0';
    a.src = 'assets/audio/narr/' + id + '.mp3';
    if(play){ var pr = a.play(); if(pr && pr.catch) pr.catch(function(){ state(); }); }
    state(); fit();
  }
  function start(){
    on = true; btn.setAttribute('aria-pressed', 'true');
    panel.hidden = false; root.classList.add('nar-on');
    load(true);
  }
  function stop(){
    on = false; btn.setAttribute('aria-pressed', 'false');
    a.pause(); panel.hidden = true; root.classList.remove('nar-on'); fit();
  }
  btn.addEventListener('click', function(){ if(on) stop(); else start(); });
  bStop.addEventListener('click', function(){ stop(); btn.focus(); });
  bPlay.addEventListener('click', function(){
    if(!a.getAttribute('src')) return;
    if(a.paused || a.ended){ if(a.ended) a.currentTime = 0; var pr = a.play(); if(pr && pr.catch) pr.catch(function(){}); } else a.pause();
  });
  bReplay.addEventListener('click', function(){ if(!a.getAttribute('src')) return; a.currentTime = 0; var pr = a.play(); if(pr && pr.catch) pr.catch(function(){}); });
  bText.addEventListener('click', function(){
    var show = body.hidden; body.hidden = !show;
    bText.setAttribute('aria-expanded', show ? 'true' : 'false'); bText.textContent = show ? 'Hide text' : 'Show text'; fit();
  });
  ['play','pause','ended'].forEach(function(ev){ a.addEventListener(ev, state); });
  a.addEventListener('timeupdate', function(){ if(a.duration) prog.style.width = Math.min(100, a.currentTime / a.duration * 100) + '%'; });
  a.addEventListener('error', function(){ if(a.getAttribute('src')) label.textContent += ' (audio unavailable, text below)'; state(); });
  document.addEventListener('course:page', function(){ if(on && pageId() !== curId){ a.pause(); load(true); } });
  window.addEventListener('resize', fit);
  var so = document.getElementById('simOpen');
  if(so) so.addEventListener('click', function(){ a.pause(); });
  window.courseNarration = { audio: a, isOn: function(){ return on; }, start: start, stop: stop };
})();
})();
