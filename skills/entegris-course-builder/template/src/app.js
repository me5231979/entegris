/* Course engine: interactions, progress, print summary.
   Storage contract: only per-section done flags and the last page, under COURSE_STORE_PREFIX.
   Nothing typed is stored; nothing is ever sent. Learner text is written with textContent only. */
(function(){
'use strict';
var PFX = window.COURSE_STORE_PREFIX, TRACKED = window.COURSE_TRACKED;
var COURSE_NAME = (document.title || 'Entegris course').split(' | ')[0];   // the printed summary and copied feedback use it
var $ = function(s, r){ return (r || document).querySelector(s); };
var $$ = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var store = (function(){ try{ var t = PFX + 't'; localStorage.setItem(t,'1'); localStorage.removeItem(t); return localStorage; }catch(e){ return null; } })();
var mem = {};
function sget(k){ if(store){ try{ return store.getItem(PFX + k); }catch(e){} } return mem[k] || null; }
function sset(k, v){ if(store){ try{ if(v === null) store.removeItem(PFX + k); else store.setItem(PFX + k, v); return; }catch(e){} } if(v === null) delete mem[k]; else mem[k] = v; }
function esc(t){ var d = document.createElement('div'); d.textContent = t; return d.innerHTML; }
/* sub narration: tell the narration which card or feedback the learner just opened (data-nar on it or an ancestor).
   With no clip for it, or with el missing, the narration just stops talking over the learner. */
function narSub(el){
  var n = el && el.closest ? el.closest('[data-nar]') : null;
  document.dispatchEvent(new CustomEvent('course:sub', { detail:{ id: n ? n.getAttribute('data-nar') : '', label: n ? (n.getAttribute('data-nar-label') || '') : '' } }));
}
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
  b.addEventListener('click', function(){ var f = !b.classList.contains('flipped'); b.classList.toggle('flipped', f); b.setAttribute('aria-expanded', f ? 'true' : 'false'); narSub(f ? b : null); });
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
        narSub(it);
        d.dispatchEvent(new CustomEvent('drill:change', { bubbles:true }));
      });
      box.appendChild(b);
    });
  });
  score();
  /* data-step="Event": show one item at a time. Next unlocks once the item is answered, so the learner commits before the reveal. */
  if(d.hasAttribute('data-step') && items.length > 1){
    var word = d.getAttribute('data-step') || 'Item', cur = 0;
    var nav = document.createElement('div'); nav.className = 'drill-nav';
    nav.innerHTML = '<button type="button" class="btn btn-ghost btn-sm" data-prev>Back</button><span class="drill-pos"></span><button type="button" class="btn btn-primary btn-sm" data-next>Next</button>';
    d.appendChild(nav);
    var prev = $('[data-prev]', nav), nxt = $('[data-next]', nav), pos = $('.drill-pos', nav);
    function gate(){
      var last = cur === items.length - 1, done = !!items[cur].getAttribute('data-chosen');
      prev.disabled = cur === 0; nxt.hidden = last; nxt.disabled = !done;
      nxt.textContent = 'Next ' + word.toLowerCase();
      pos.textContent = word + ' ' + (cur + 1) + ' of ' + items.length + (last && done ? '. That was the last one.' : '');
    }
    function show(i, focus){
      cur = i;
      items.forEach(function(it, k){ it.hidden = k !== i; });
      $$('video', d).forEach(function(v){ v.pause(); });
      gate();
      if(focus){ var q = $('.drill-q', items[i]); q.setAttribute('tabindex', '-1'); q.focus(); }
    }
    prev.addEventListener('click', function(){ if(cur > 0) show(cur - 1, true); });
    nxt.addEventListener('click', function(){ if(cur < items.length - 1) show(cur + 1, true); });
    d.addEventListener('drill:change', gate);
    d.classList.add('is-stepped');
    show(0, false);
  }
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
      narSub(b);
    });
  });
});

/* ═══════ SEQUENCER (move up / move down) ═══════ */
/* Ranked list: drag an item by its handle, or pick its number. Each number is used once:
   picking a number another item holds swaps the two. */
var GRIP = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><circle cx="9" cy="6" r="1.7"/><circle cx="15" cy="6" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="18" r="1.7"/><circle cx="15" cy="18" r="1.7"/></svg>';
function makeSeq(ol, live, onMove){
  var N = $$('li', ol).length, locked = false;
  function items(){ return $$('li', ol); }
  function name(li){ return $('.st', li).textContent; }
  function refresh(){
    items().forEach(function(li, i){ var s = $('select.rk', li); s.value = String(i + 1); });
  }
  function mark(lis){ items().forEach(function(x){ x.classList.remove('just-moved'); }); lis.forEach(function(x){ x.classList.add('just-moved'); }); }
  function done(msg){ refresh(); if(live) live.textContent = msg; if(onMove) onMove(); }
  items().forEach(function(li){
    var g = document.createElement('span'); g.className = 'grip'; g.setAttribute('aria-hidden', 'true'); g.title = 'Drag to reorder'; g.innerHTML = GRIP;
    var sel = document.createElement('select'); sel.className = 'rk';
    sel.setAttribute('aria-label', 'Rank for ' + name(li));
    for(var k = 1; k <= N; k++){ var o = document.createElement('option'); o.value = o.textContent = String(k); sel.appendChild(o); }
    li.insertBefore(sel, li.firstChild); li.insertBefore(g, li.firstChild);
    sel.addEventListener('change', function(){
      var want = +sel.value - 1, all = items(), cur = all.indexOf(li), other = all[want];
      if(want === cur || !other) return;
      var tmp = document.createComment('');
      ol.replaceChild(tmp, li); ol.replaceChild(li, other); ol.replaceChild(other, tmp);
      mark([li, other]);
      done(name(li) + ' is now number ' + (want + 1) + '. ' + name(other) + ' moved to number ' + (cur + 1) + '.');
      sel.focus();
    });
    g.addEventListener('pointerdown', function(e){
      if(locked || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault();
      var start = items().indexOf(li), scroller = li.closest('.page') || document.scrollingElement;
      li.classList.add('dragging'); ol.classList.add('is-dragging');
      function move(ev){
        if(ev.pointerId !== e.pointerId) return; ev.preventDefault();
        var y = ev.clientY, sr = scroller.getBoundingClientRect ? scroller.getBoundingClientRect() : { top:0, bottom:innerHeight };
        if(y < sr.top + 70) scroller.scrollTop -= 14; else if(y > sr.bottom - 70) scroller.scrollTop += 14;
        var before = null;
        items().some(function(o){ if(o === li) return false; var r = o.getBoundingClientRect(); if(y < r.top + r.height / 2){ before = o; return true; } return false; });
        if(before !== li.nextElementSibling || (!before && li.nextElementSibling)) ol.insertBefore(li, before);
        refresh();
      }
      function up(){
        document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
        li.classList.remove('dragging'); ol.classList.remove('is-dragging');
        var end = items().indexOf(li);
        if(end !== start){ mark([li]); done(name(li) + ' moved to number ' + (end + 1) + ' of ' + N + '.'); }
      }
      document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    });
  });
  refresh();
  return {
    refresh: refresh,
    lock: function(){ locked = true; ol.classList.add('locked'); $$('select.rk', ol).forEach(function(s){ s.disabled = true; }); }
  };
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
    { r:'Round 2 of 5 · change 1', t:'Storm clouds', film:'storm', alert:'You&rsquo;ve just spotted dark storm clouds approaching. Heavy rain is expected within the next few hours, and the weather may stay cloudy for several days. Reconsider your ranking.' },
    { r:'Round 3 of 5 · change 2', t:'Planes overhead', film:'plane', alert:'One of your group spots a small aircraft in the distance. A few minutes later another plane flies overhead, but neither seems to notice you. Rescuers may be searching the area, but you don&rsquo;t know when they&rsquo;ll be back. Which items just became more valuable? Which became less important?' },
    { r:'Round 4 of 5 · change 3', t:'An unknown fruit', film:'fruit', alert:'Someone finds an unfamiliar fruit growing on the island. It might be edible. Nobody can identify it.' },
    { r:'Round 5 of 5 · change 4', t:'Too many jobs, too few things', film:'rig', alert:'You realize your limited supplies must serve competing purposes at once: shelter, drinking water, signaling, and warmth. Every item you assign to one job is taken from another.' }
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
  var seq = makeSeq(ol, live, deltas);
  function moved(a, b){ return a.filter(function(k, i){ return b[i] !== k; }).length; }
  function paint(){
    var R = ROUNDS[round];
    $('#isleRound').textContent = R.r.replace(/\\u00b7/g, '·');
    $('#isleTitle').textContent = R.t;
    var al = $('#isleAlert');
    if(R.alert){ al.hidden = false; $('#isleAlertText').innerHTML = R.alert; $('#isleText').textContent = 'New information just arrived. Re-rank if it changes your thinking, then lock in.'; }
    $$('.steps-dots span', root).forEach(function(s, i){ s.classList.toggle('on', i <= round); });
    if(R.film && window.courseFilm) window.courseFilm.show($('#isleFilm'), R.film);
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
      seq.lock();
      summarize();
      msg = 'Game complete. Turn the page to debrief.';
    }
    live.textContent = msg;
  });
  var next2 = $('#isleNext2'), foot = next2 && next2.parentNode;
  function sync(){ if(!next2) return; next2.innerHTML = next.innerHTML; next2.disabled = next.disabled; if(next.disabled && foot) foot.hidden = true; }
  next.addEventListener('click', sync);
  if(next2) next2.addEventListener('click', function(){
    next.click();
    var brief = $('.isle-brief', root), t = $('#isleTitle');
    try{ brief.scrollIntoView({ block:'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }catch(e){ brief.scrollIntoView(); }
    t.focus({ preventScroll:true });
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
  /* The quiz sizes itself: a fieldset's data-revisit overrides REVISIT, and #quizForm's data-pass sets the pass mark (default 80%). */
  var N = sets.length, WORD = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'][N] || String(N);
  var qf = $('#quizForm'), PASS = (qf && parseInt(qf.getAttribute('data-pass'), 10)) || Math.ceil(N * 0.8);
  var PASSW = ['Zero','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve'][PASS] || String(PASS);
  sets.forEach(function(fs, i){ if(fs.hasAttribute('data-revisit')) REVISIT[i] = fs.getAttribute('data-revisit'); });
  window.COURSE_QUIZ_N = N; window.COURSE_QUIZ_PASS = PASS;
  var hint = $('#quizHint'), out = $('#quizScore');
  $('#quizSubmit').addEventListener('click', function(){
    var missing = sets.filter(function(fs){ return !$('input:checked', fs); });
    if(missing.length){ hint.textContent = 'Answer all ' + WORD + ' first: ' + missing.length + ' left.'; var i = $('input', missing[0]); if(i){ if(window.coursePager && window.coursePager.goToEl) window.coursePager.goToEl(i); i.focus(); } return; }
    hint.textContent = '';
    var right = 0, miss = [];
    sets.forEach(function(fs, i){
      var v = $('input:checked', fs).value, ok = v === fs.getAttribute('data-ok'), fb = $('.fb', fs);
      if(ok) right++; else miss.push(i);
      fb.innerHTML = (ok ? '<span class="ok-t">Correct</span>' : '<span class="no-t">Not quite</span>') + esc(fs.getAttribute('data-why').replace(/&rsquo;/g, '’'));
    });
    var pass = right >= PASS;
    out.innerHTML = '<span class="big">' + right + '/' + N + '</span><div><p><b>' + (pass ? 'You met the course objectives.' : 'Close. ' + PASSW + ' correct meets the objectives.') + '</b></p>' +
      (miss.length ? '<p>To review: ' + esc(miss.map(function(i){ return 'Q' + (i+1) + ' (' + REVISIT[i] + ')'; }).join('; ')) + '. Feedback is under each question; select Clear and retry to try again.</p>' : '<p>A perfect score. Your action plan is next.</p>') + '</div>';
    window.VUCA_QUIZ = right;
    if(window.coursePager && window.coursePager.goToEl) window.coursePager.goToEl(out);
    out.setAttribute('tabindex', '-1'); out.focus();
  });
  $('#quizReset').addEventListener('click', function(){
    sets.forEach(function(fs){ $$('input', fs).forEach(function(i){ i.checked = false; }); $('.fb', fs).innerHTML = ''; });
    out.innerHTML = '<p>Answer all ' + WORD + ' questions and select Check my answers. Your score appears here.</p>';
    hint.textContent = 'Cleared. Start again from question 1.';
    if(window.coursePager && window.coursePager.goToEl) window.coursePager.goToEl(sets[0]);
    $('input', sets[0]).focus();
  });
  var rt = $('#rating');
  if(rt){ rt.innerHTML = [1,2,3,4,5].map(function(n){ return '<label><input type="radio" name="l1" value="' + n + '" />' + n + '<span class="sr"> of 5</span></label>'; }).join(''); }
  var cp = $('#fbCopy');
  if(cp) cp.addEventListener('click', function(){
    var r = $('input[name=l1]:checked'), txt = COURSE_NAME + ' feedback\nUsefulness: ' + (r ? r.value + ' of 5' : 'not rated') + '\nComment: ' + ($('#fbText').value.trim() || '(none)') + (window.VUCA_QUIZ != null ? '\nKnowledge check: ' + window.VUCA_QUIZ + '/' + N : '');
    var h = $('#fbHint');
    var done = function(){ h.textContent = 'Copied. Paste it into your post-course survey.'; };
    if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function(){ h.textContent = 'Copy blocked by the browser. Select the comment box text and copy it yourself.'; });
    else h.textContent = 'Copy isn’t available in this browser. Select the comment box text and copy it yourself.';
  });
})();

/* ═══════ PRINT SUMMARY ═══════ */
/* A course with a <template id="printTpl"> prints that designed sheet: the engine clones it once and fills its
   [data-ps] slots from what the learner typed. A course without one prints the plain list below. */
function fillSheet(P){
  function slot(k){ return $('[data-ps="' + k + '"]', P); }
  function el(tag, cls, t){ var e = document.createElement(tag); if(cls) e.className = cls; if(t != null) e.textContent = t; return e; }
  function lab(t){ var l = t.closest('label'), sp = l && l.querySelector('span'); return sp ? sp.textContent.trim() : ''; }
  var today = new Date().toLocaleDateString(undefined, { day:'numeric', month:'long', year:'numeric' });
  $$('[data-ps="date"]', P).forEach(function(e){ e.textContent = today; });
  $$('[data-ps-day]', P).forEach(function(e){
    var d = new Date(); d.setDate(d.getDate() + (+e.getAttribute('data-ps-day')));
    e.textContent = d.toLocaleDateString(undefined, { weekday:'short', day:'numeric', month:'short' });
  });
  var pm = slot('partner'), wm = window.COURSE_WM;
  if(pm && wm && !pm.firstChild){ var im = document.createElement('img'); im.src = wm.light; im.alt = wm.name || ''; pm.appendChild(im); }
  var plan = slot('plan');
  if(plan){
    plan.innerHTML = '';
    $$('[data-plan]').forEach(function(t){
      var v = t.value.trim(), box = el('div', 'ps-q' + (v ? '' : ' is-blank'));
      box.appendChild(el('p', 'ps-ql', lab(t) || 'My plan')); box.appendChild(el('p', 'ps-qa', v)); plan.appendChild(box);
    });
  }
  var upd = slot('update'), parts = $$('#msg [data-msg]');
  if(upd){
    upd.innerHTML = '';
    var typed = parts.some(function(t){ return t.value.trim(); }), src = $('#msg');
    if(typed){
      var tt = slot('update-title'), tl = slot('update-lead');
      if(tt) tt.textContent = (src && src.getAttribute('data-print')) || 'My team update';
      if(tl) tl.textContent = 'The update you wrote in the course. Use the same five parts in your next huddle.';
    }
    (parts.length ? parts.map(function(t){ return [lab(t), typed ? t.value.trim() : '']; })
                  : ['1. What we know', '2. What we do not know yet', '3. The priority right now', '4. What happens next', '5. When the next update is'].map(function(x){ return [x, '']; }))
      .forEach(function(r){
        var box = el('div', 'ps-u' + (typed ? '' : ' is-blank'));
        box.appendChild(el('p', 'ps-ul', r[0])); box.appendChild(el('p', 'ps-ua', r[1])); upd.appendChild(box);
      });
  }
  var res = slot('results');
  if(res){
    res.innerHTML = '';
    var bits = [], sim = window.courseSimResult;
    if(window.VUCA_QUIZ != null) bits.push([window.VUCA_QUIZ + ' of ' + (window.COURSE_QUIZ_N || 10), 'Knowledge check' + (window.VUCA_QUIZ >= (window.COURSE_QUIZ_PASS || 8) ? ': objectives met' : '')]);
    if(sim && sim.score != null) bits.push([Number(sim.score) + ' of 100', 'Live shift simulation']);
    bits.forEach(function(b){ var d = el('div'); d.appendChild(el('b', '', b[0])); d.appendChild(el('span', '', b[1])); res.appendChild(d); });
    res.hidden = !bits.length;
  }
}
function buildPrint(){
  var P = $('#printSummary'), tpl = document.getElementById('printTpl');
  if(tpl && tpl.content){
    if(!$('.ps', P)){ P.innerHTML = ''; P.appendChild(tpl.content.cloneNode(true)); }   // cloned once, so its pictures stay loaded
    fillSheet(P); return;
  }
  P.innerHTML = '';
  function h(tag, t, cls){ var e = document.createElement(tag); e.textContent = t; if(cls) e.className = cls; P.appendChild(e); return e; }
  function qa(q, a){ if(!a) return; h('p', q, 'pq'); h('p', a, 'pa'); }
  var logo = document.createElement('img'); logo.src = $('header.nav .logo img').src; logo.alt = 'Entegris'; P.appendChild(logo);
  h('h1', COURSE_NAME + ': my course summary');
  h('p', 'Printed ' + new Date().toLocaleDateString() + '. Nothing on this page was stored or sent; it was built from this browser tab.');
  h('h2', 'My one-week action plan');
  var any = false;   // each plan prompt is read from its own label, so a course can change the plan's questions
  $$('[data-plan]').forEach(function(t){ var v = t.value.trim(), l = t.closest('label'), sp = l && l.querySelector('span'); if(v){ any = true; qa(sp ? sp.textContent.trim() : 'Plan', v); } });
  if(!any) h('p', 'Not filled in yet. Complete your action plan, then print again.');
  var msg = $('#msgPreview') ? $('#msgPreview').textContent.trim() : '';
  if(msg){ h('h2', $('#msg').getAttribute('data-print') || 'My team update (the challenge, step 4)'); h('p', msg, 'pa'); }
  if(window.VUCA_SA){ h('h2', 'My self-assessment'); var N = { v:'Volatility', u:'Uncertainty', c:'Complexity', a:'Ambiguity' }; Object.keys(N).forEach(function(k){ h('p', N[k] + ': ' + window.VUCA_SA[k] + ' of 5'); }); }
  var refl = [['sa-strength','One strength I bring'],['sa-hard','The condition that is hardest for me'],['sa-improve','One behavior to improve'],['open1','A day that went sideways: what changed'],['open2','Root cause'],['open3','How I led through it'],['isle-notes','Island game notes']];
  var rf = refl.filter(function(r){ var t = $('[data-keep="' + r[0] + '"]'); return t && t.value.trim(); });
  if(rf.length){ h('h2', 'My reflections'); rf.forEach(function(r){ qa(r[1] + ':', $('[data-keep="' + r[0] + '"]').value.trim()); }); }
  if(window.VUCA_QUIZ != null){ h('h2', 'Knowledge check'); h('p', window.VUCA_QUIZ + ' of ' + (window.COURSE_QUIZ_N || 10) + ' correct' + (window.VUCA_QUIZ >= (window.COURSE_QUIZ_PASS || 8) ? ' (objectives met).' : '.')); }
  h('h2', 'The model on one line');
  ['Volatile: stabilize. Pause, confirm what changed and what didn’t, name the priority, set a checkpoint.','Uncertain: explore. Facts, assumptions, questions. Say what you know, what you don’t, and what’s next.','Complex: simplify. Outcome, factors, people, ownership.','Ambiguous: test. Small, safe, measured, reviewed, inside safety and quality requirements.','Before any of it, ask: what is making this situation difficult right now?','Then tell your team: what we know, what we do not know yet, the priority right now, what happens next, and when the next update is.'].forEach(function(l){ h('p', l); });
}
/* Print after the sheet's pictures have loaded (or 2.5 seconds, whichever comes first). */
function printNow(){
  buildPrint();
  var wait = $$('#printSummary img').filter(function(i){ return !i.complete; }), left = wait.length, done = false;
  function go(){ if(done) return; done = true; window.print(); }
  if(!left){ go(); return; }
  wait.forEach(function(i){ var t = function(){ if(--left <= 0) go(); }; i.addEventListener('load', t); i.addEventListener('error', t); });
  setTimeout(go, 2500);
}
$$('.print-btn').forEach(function(b){ b.addEventListener('click', printNow); });
/* load the sheet's pictures ahead of time, when the learner reaches a page that has a print button */
document.addEventListener('course:page', function(){
  if(document.getElementById('printTpl') && $('.page.cur .print-btn')) buildPrint();
});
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
  if(!btn) return;
  var coverEl = btn.closest('.cover');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var userPaused = reduce.matches;
  /* A build clip (data-build) plays once per visit to the cover, then the finished picture under it takes over.
     If the clip cannot play, the finished picture shows straight away. A looping clip (no data-build) just loops. */
  var build = !!v && v.hasAttribute('data-build'), dead = false, wasOn = false, guard = 0;
  function finish(){ clearTimeout(guard); coverEl.classList.add('built'); }
  function fail(){ dead = true; finish(); v.pause(); }
  if(build){
    v.addEventListener('ended', finish);
    v.addEventListener('playing', function(){ clearTimeout(guard); });
    v.addEventListener('error', fail, true);
    if(!userPaused) coverEl.classList.add('has-build');
  }
  function onCover(){ var pg = coverEl.closest('.page'); return !pg || pg.classList.contains('cur'); }
  function sync(){
    btn.setAttribute('aria-pressed', userPaused ? 'true' : 'false'); coverEl.classList.toggle('still', userPaused);
    $('.cp-t', btn).textContent = userPaused ? 'Play motion' : 'Pause motion';
    if(!v) return;
    var on = onCover();
    if(build){
      if(dead) return;
      if(on && !wasOn && !userPaused){ coverEl.classList.remove('built'); try{ v.currentTime = 0; }catch(e){} }
      wasOn = on;
      if(coverEl.classList.contains('built')) return;
    }
    if(!userPaused && on){
      var pr = v.play();
      if(pr && pr.catch) pr.catch(function(e){ if(build && (!e || e.name !== 'AbortError')) fail(); });
      if(build){ clearTimeout(guard); guard = setTimeout(function(){ if(v.readyState < 3) fail(); }, 8000); }
    } else { clearTimeout(guard); v.pause(); }
  }
  btn.addEventListener('click', function(){
    userPaused = !userPaused;
    if(build && !dead && !userPaused) coverEl.classList.add('has-build');
    sync();
  });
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
/* facilitator narration: one recorded clip per page (voice: Bella), with its transcript one select away (Show text).
   Off until the learner selects Listen; then each page turn plays that page's clip. Nothing is stored. */
(function(){
  var N = window.COURSE_NARR, btn = document.getElementById('narBtn'), panel = document.getElementById('narPanel');
  if(!N || !btn || !panel || !window.coursePager || typeof Audio === 'undefined') return;
  var body = document.getElementById('narBody'), label = document.getElementById('narLabel'), prog = document.getElementById('narProg'),
      bPlay = document.getElementById('narPlay'), bReplay = document.getElementById('narReplay'),
      bText = document.getElementById('narText'), bStop = document.getElementById('narStop');
  var root = document.documentElement, a = new Audio(), on = false, curId = '', mode = 'page';
  a.preload = 'auto';
  btn.hidden = false;
  function pageId(){ var c = window.coursePager.current(); return c.key + '-' + c.n; }
  function fit(){ root.style.setProperty('--nar-h', on ? panel.offsetHeight + 'px' : '0px'); }
  function state(){
    var playing = !a.paused && !a.ended;
    panel.classList.toggle('playing', playing);
    bPlay.textContent = playing ? 'Pause' : 'Play';
  }
  function load(play){
    var id = pageId(), c = window.coursePager.current();
    curId = id; mode = 'page';
    label.textContent = 'Narration · ' + (c.label || '');
    if(!N[id]){ body.textContent = 'No narration for this page.'; a.removeAttribute('src'); try{ a.load(); }catch(e){} state(); fit(); return; }
    body.textContent = N[id];
    body.scrollTop = 0;
    prog.style.width = '0';
    a.src = 'assets/audio/narr/' + id + '.mp3';
    if(play){ var pr = a.play(); if(pr && pr.catch) pr.catch(function(){ state(); }); }
    state(); fit();
  }
  var cl = document.getElementById('coverListen'), clT = cl && cl.querySelector('.cl-t');
  function sync(){ if(!cl) return; cl.setAttribute('aria-pressed', on ? 'true' : 'false'); if(clT) clT.textContent = on ? 'Narration on' : 'Listen with narration'; }
  if(cl){ cl.hidden = false; cl.addEventListener('click', function(){ if(on) stop(); else start(); }); }
  function start(){
    on = true; btn.setAttribute('aria-pressed', 'true'); sync();
    panel.hidden = false; root.classList.add('nar-on');
    load(true);
  }
  function stop(){
    on = false; btn.setAttribute('aria-pressed', 'false'); sync();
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
  a.addEventListener('error', function(){ if(a.getAttribute('src')){ label.textContent += ' (audio unavailable, text below)'; if(body.hidden) bText.click(); } state(); });
  document.addEventListener('course:page', function(){ if(on && pageId() !== curId){ a.pause(); load(true); } });
  /* sub narration: when the learner opens a card or gets feedback, the page clip stops and that item's own clip plays.
     Any other move on an activity (a click, typing, a drag) stops the voice so it never talks over the learner. */
  function playSub(id, lab){
    if(!on) return;
    a.pause();
    if(!id || !N[id]) return;
    mode = 'sub';
    label.textContent = 'Narration · ' + (lab || 'Feedback');
    body.textContent = N[id]; body.scrollTop = 0; prog.style.width = '0';
    a.src = 'assets/audio/narr/' + id + '.mp3';
    var pr = a.play(); if(pr && pr.catch) pr.catch(function(){ state(); });
    state(); fit();
  }
  document.addEventListener('course:sub', function(e){ playSub(e.detail && e.detail.id, e.detail && e.detail.label); });
  var mainEl = document.getElementById('main');
  function touched(e){
    if(!on || a.paused) return;
    var t = e.target; if(!t || !t.closest || !mainEl || !mainEl.contains(t) || t.closest('.cover')) return;
    if(t.closest('button, input, select, textarea, summary, video, [draggable="true"], [role="button"]')) a.pause();
  }
  ['click','input','dragstart'].forEach(function(ev){ document.addEventListener(ev, touched, true); });
  window.addEventListener('resize', fit);
  var so = document.getElementById('simOpen');
  if(so) so.addEventListener('click', function(){ a.pause(); });
  window.courseNarration = { audio: a, isOn: function(){ return on; }, start: start, stop: stop };
})();
/* Ask the course: a chat helper that answers only from this course. No AI service and no network:
   it matches the question to answers written from the course (COURSE_QA) and to the course's own page text,
   then links to the page. Questions and answers live in memory only and clear on reload. */
(function(){
  var QA = window.COURSE_QA, btn = document.getElementById('askBtn'), dlg = document.getElementById('askDlg');
  if(!QA || !btn || !dlg || typeof dlg.showModal !== 'function' || !window.coursePager) return;
  var log = document.getElementById('askLog'), form = document.getElementById('askForm'), inp = document.getElementById('askIn');
  btn.hidden = false;

  /* ── text matching ── */
  var STOP = {};
  ('a an the and or but if of to in on at by for with from as is are was were be been being am do does did doing have has had ' +
   'i me my we our you your he she it its they them their what which who whom how when where why can could should would will shall ' +
   'may might must about into than then there these those so too very just also not no yes any some all each one get got ' +
   'please tell explain say mean means meaning define definition describe give show course anything something thing things ' +
   'im ive id dont doesnt isnt arent cant wont whats hows thats theres lets ok okay really someone anyone everyone everything look like practice kind many much whole lot actually basically now went go goes going want wants').split(' ').forEach(function(w){ STOP[w] = 1; });
  var SYN = { volatile:'volatility', uncertain:'uncertainty', ambiguous:'ambiguity', complex:'complexity', complicated:'complexity',
    stabilise:'stabilize', standardise:'standardize', quiz:'knowledgecheck', exam:'knowledgecheck', sim:'simulation',
    faq:'facts', huddle:'update', hot:'rush', urgent:'rush', expedite:'rush', expedited:'rush', reshuffled:'changed', reshuffle:'changed', rearranged:'changed',
    reprioritized:'changed', shuffled:'changed', job:'task', jobs:'task', try:'test', trying:'test', tried:'test', trial:'test', experiment:'test', experiments:'test',
    pilot:'test', sop:'procedure', sops:'procedure', unexpectedly:'sudden', unexpected:'sudden', adjust:'change', adjusting:'change', remember:'reminder',
    controlled:'disciplined', words:'meaning', boss:'leadership', manager:'leadership', management:'leadership', supervisor:'leadership', callout:'called', callouts:'called', broke:'down', broken:'down', unsafe:'safety', hazard:'safety', injury:'hurt' };
  var NUM = { '1':'one', '2':'two', '3':'three', '4':'four', '5':'five', '6':'six', '7':'seven', '8':'eight', '9':'nine', '10':'ten', '12':'twelve' };
  var SUF = ['izations','ization','ations','ation','ities','ions','ion','ness','ments','ment','ings','ing','ity','ties','ies','ied','ized','izes','ize',
    'ised','ises','ise','ous','ers','er','ed','es','ty','is','ly','al','e','s','y'];
  function stem(w){
    if(w.length <= 4) return w;
    for(var i = 0; i < SUF.length; i++){
      var f = SUF[i];
      if(w.length - f.length >= 3 && w.slice(-f.length) === f) return w.slice(0, -f.length);
    }
    return w;
  }
  function words(s){
    return String(s).toLowerCase().replace(/[‘’]/g, "'").replace(/knowledge check/g, 'knowledgecheck')
      .replace(/'s\b/g, '').replace(/'/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/);
  }
  function toks(s){
    var out = [];
    words(s).forEach(function(w){ w = NUM[w] || w; w = SYN[w] || w; if(!w || STOP[w] || (w.length < 2 && !/\d/.test(w))) return; out.push(stem(w)); });
    return out;
  }
  function lev(a, b, max){
    if(Math.abs(a.length - b.length) > max) return max + 1;
    var prev = [], i, j;
    for(j = 0; j <= b.length; j++) prev[j] = j;
    for(i = 1; i <= a.length; i++){
      var cur = [i], best = i;
      for(j = 1; j <= b.length; j++){
        cur[j] = Math.min(prev[j] + 1, cur[j-1] + 1, prev[j-1] + (a.charAt(i-1) === b.charAt(j-1) ? 0 : 1));
        if(cur[j] < best) best = cur[j];
      }
      if(best > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }
  /* a small BM25 index */
  function Index(docs){
    var df = {}, len = 0, self = this;
    this.docs = docs.map(function(toks){
      var tf = {}; toks.forEach(function(t){ tf[t] = (tf[t] || 0) + 1; });
      Object.keys(tf).forEach(function(t){ df[t] = (df[t] || 0) + 1; });
      len += toks.length;
      return { tf:tf, n:toks.length };
    });
    this.N = docs.length; this.avg = len / Math.max(1, docs.length); this.idf = {}; this.mean = 0;
    var keys = Object.keys(df);
    keys.forEach(function(t){ var v = Math.log(1 + (self.N - df[t] + .5) / (df[t] + .5)); self.idf[t] = v; self.mean += v; });
    this.mean = keys.length ? this.mean / keys.length : 1;
  }
  Index.prototype.rank = function(q){
    var self = this, uniq = [], seen = {};
    q.forEach(function(t){ if(!seen[t]){ seen[t] = 1; uniq.push(t); } });
    var total = 0;
    uniq.forEach(function(t){ total += (t in self.idf) ? self.idf[t] : self.mean; });   /* a word the course never uses still counts against the match */
    return this.docs.map(function(d, i){
      var s = 0, hit = 0, n = 0;
      uniq.forEach(function(t){
        var f = d.tf[t]; if(!f) return;
        var idf = self.idf[t];
        s += idf * f * 2.2 / (f + 1.2 * (.25 + .75 * d.n / self.avg));
        hit += idf; n++;
      });
      return { i:i, score:s, cov: total ? hit / total : 0, n:n, of:uniq.length };
    }).sort(function(a, b){ return b.score * (.5 + b.cov) - a.score * (.5 + a.cov); });
  };

  /* pages: id, label, element */
  var arts = Array.prototype.slice.call(document.querySelectorAll('#main > article.page')), per = {}, PAGES = [], BYID = {};
  arts.forEach(function(a, i){
    var k = a.getAttribute('data-sec'); per[k] = (per[k] || 0) + 1;
    var p = { id:k + '-' + per[k], i:i, el:a, label:(a.getAttribute('aria-label') || k).replace(/\s*\(page \d+ of \d+\)$/, '') };
    PAGES.push(p); BYID[p.id] = p;
  });
  var QIDX = new Index(QA.map(function(x){ return toks(x.q.join(' ') + ' ' + (x.k || '')); }));
  var BYQ = {}, REQ = {}; QA.forEach(function(x){ BYQ[x.id] = x; if(x.req) REQ[x.id] = toks(x.req.join(' ')); });
  function allowed(x, q){ var r = REQ[x.id]; return !r || r.some(function(t){ return q.indexOf(t) >= 0; }); }

  /* passages from the course pages, built on first use. Quiz pages, answer options, feedback and hidden copies are skipped. */
  var PASS = null, PIDX = null, VOCAB = null;
  var SKIPSEC = { cover:1, quiz:1 };
  function buildPassages(){
    PASS = []; var seen = {};
    function segs(root){
      var out = [];
      root.querySelectorAll('h4,.def,.tag,p,li').forEach(function(e){
        var hid = e.closest('.sr,[aria-hidden="true"]');
        if((hid && root.contains(hid)) || e.querySelector('p,li')) return;
        var t = e.textContent.replace(/\s+/g, ' ').trim(); if(t) out.push(t);
      });
      return out.reduce(function(a, t){ return !a ? t : a + (/[:.?!]$/.test(a) ? ' ' : '. ') + t; }, '');
    }
    PAGES.forEach(function(p){
      if(SKIPSEC[p.el.getAttribute('data-sec')]) return;
      p.el.querySelectorAll('.fcard').forEach(function(card){
        var t = segs(card); if(t && !seen[t]){ seen[t] = 1; PASS.push({ page:p, text:t }); }
      });
      p.el.querySelectorAll('p,li,h2,h3,h4,dt,dd,blockquote,figcaption,td').forEach(function(el){
        var h = el.closest('[aria-hidden="true"]');
        if(h && h !== p.el) return;
        if(el.closest('.fcard,button,.opts,.fb,.sr,label,.drill-item,.pick,[data-k],[data-c],[data-pick],.lframe,[data-chat-skip],#printSummary')) return;   /* practice items are questions, not answers */
        if(el.querySelector('p,li,h2,h3,h4,dt,dd,blockquote')) return;
        var c = el.cloneNode(true);
        Array.prototype.forEach.call(c.querySelectorAll('sup,button,.sr,.opts'), function(x){ x.parentNode.removeChild(x); });
        var t = c.textContent.replace(/\s+/g, ' ').trim();
        if(t.split(' ').length < 5 || seen[t]) return;
        seen[t] = 1;
        PASS.push({ page:p, text:t });
      });
    });
    PIDX = new Index(PASS.map(function(x){ return toks(x.text); }));
    VOCAB = Object.keys(QIDX.idf).concat(Object.keys(PIDX.idf).filter(function(t){ return !(t in QIDX.idf); }));
  }
  function fix(q){
    return q.map(function(t){
      if(t in QIDX.idf || t in PIDX.idf || t.length < 7 || /\d/.test(t)) return t;   /* only longer words, so real short words are left alone */
      var max = t.length >= 9 ? 2 : 1, best = null, bd = max + 1;
      for(var i = 0; i < VOCAB.length; i++){ var d = lev(t, VOCAB[i], max); if(d < bd){ bd = d; best = VOCAB[i]; if(d === 1 && max === 1) break; } }
      return best || t;
    });
  }
  function curPage(){ var c = window.coursePager.current(); return BYID[c.key + '-' + c.n] || PAGES[c.index] || null; }

  /* the answer: a curated answer, the closest course passages, or an honest "not here" */
  function answer(raw){
    if(!PASS) buildPassages();
    var q = fix(toks(raw)), here = curPage();
    if(!q.length) return { type:'qa', item:BYQ['help'] };
    var ri = QIDX.rank(q).filter(function(r){ return allowed(QA[r.i], q); }), top = ri[0], item = QA[top.i];
    if(here){ /* gentle tie-break toward the page the learner is on */
      for(var k = 1; k < Math.min(ri.length, 4); k++){
        var r = ri[k];
        if(QA[r.i].p === here.id && r.cov >= top.cov && r.score >= top.score * .9){ top = r; item = QA[r.i]; break; }
      }
    }
    var rp = PIDX.rank(q), p0 = rp[0];
    var sure = top.score >= 1.2 && (top.cov >= .6 || (top.cov >= .5 && top.n >= 2 && top.cov >= p0.cov - .3));
    if(sure) return { type:'qa', item:item, score:top.score, cov:top.cov };
    if(p0 && p0.cov >= .6 && p0.score >= 1.5 && (p0.n >= 2 || p0.of === 1)){
      var list = [PASS[p0.i]];
      for(var j = 1; j < Math.min(rp.length, 4) && list.length < 2; j++){
        if(rp[j].cov >= .6 && rp[j].score >= p0.score * .75 && PASS[rp[j].i].page !== PASS[p0.i].page) list.push(PASS[rp[j].i]);
      }
      return { type:'passage', list:list, score:p0.score, cov:p0.cov };
    }
    /* not sure: offer the closest questions instead of guessing */
    var maybe = ri.filter(function(r){ return r.cov >= .3 && r.score >= 1 && !/^(hello|thanks|bye)$/.test(QA[r.i].id); }).slice(0, 3).map(function(r){ return QA[r.i].id; });
    if(maybe.length) return { type:'maybe', ids:maybe, score:top.score, cov:top.cov };
    return { type:'none' };
  }

  /* ── rendering (text only, no HTML from data) ── */
  var PRETTY = { vuca:'VUCA', glp:'GLP', spc:'SPC', entegris:'Entegris', i:'I', 'i’m':'I’m', 'i’ve':'I’ve', 'don’t':'don’t', kolb:'Kolb', 'kolb’s':'Kolb’s',
    snowden:'Snowden', boone:'Boone', kirkpatrick:'Kirkpatrick' };
  function chipLabel(x){
    var s = x.q[0].split(' ').map(function(w){ return PRETTY[w] || w; }).join(' ');
    return s.charAt(0).toUpperCase() + s.slice(1) + (/[?.!]$/.test(s) ? '' : '?');
  }
  function el(tag, cls, text){ var e = document.createElement(tag); if(cls) e.className = cls; if(text != null) e.textContent = text; return e; }
  function addText(box, text){
    var ul = null;
    text.split('\n').forEach(function(line){
      line = line.trim(); if(!line) return;
      if(line.indexOf('- ') === 0){ if(!ul){ ul = el('ul'); box.appendChild(ul); } ul.appendChild(el('li', null, line.slice(2))); }
      else { ul = null; box.appendChild(el('p', null, line)); }
    });
  }
  function scrollEnd(){ log.scrollTop = log.scrollHeight; }
  function you(text){
    var m = el('div', 'ask-msg you'); m.appendChild(el('span', 'sr', 'You asked: ')); m.appendChild(document.createTextNode(text));
    log.appendChild(m);
  }
  function srcRow(box, page, lead){
    if(!page) return;
    var r = el('p', 'ask-src');
    r.appendChild(document.createTextNode((lead || 'From') + ': '));
    r.appendChild(el('b', null, page.label));
    var g = el('button', 'ask-go', 'Go to this page'); g.type = 'button'; g.setAttribute('data-go', page.i);
    g.setAttribute('aria-label', 'Go to this page: ' + page.label);
    r.appendChild(g); box.appendChild(r);
  }
  function chips(box, ids, head){
    ids = (ids || []).filter(function(id){ return BYQ[id]; });
    if(!ids.length) return;
    var w = el('div', 'ask-next'); w.appendChild(el('p', 'ask-next-h', head || 'You could also ask'));
    var ul = el('ul'); w.appendChild(ul);
    ids.slice(0, 3).forEach(function(id){
      var b = el('button', 'ask-chip', chipLabel(BYQ[id])); b.type = 'button'; b.setAttribute('data-q', chipLabel(BYQ[id]));
      var li = el('li'); li.appendChild(b); ul.appendChild(li);
    });
    box.appendChild(w);
  }
  function bot(res){
    var m = el('div', 'ask-msg bot'); m.appendChild(el('span', 'sr', 'Course helper: '));
    if(res.type === 'qa' && res.item.id === 'this-page'){
      var hp = curPage(), N = window.COURSE_NARR || {};
      if(hp && N[hp.id]){ addText(m, 'Here’s the setup for this page, ' + hp.label + '.'); addText(m, N[hp.id]); }
      else addText(m, 'You’re on ' + (hp ? hp.label : 'the course') + '.');
      chips(m, ['help', 'model']);
    } else if(res.type === 'qa'){
      addText(m, res.item.a);
      srcRow(m, BYID[res.item.p]);
      chips(m, res.item.next);
    } else if(res.type === 'maybe'){
      addText(m, 'I’m not sure I understood. Did you mean one of these?');
      chips(m, res.ids, 'Pick a question');
    } else if(res.type === 'passage'){
      addText(m, 'I don’t have a written answer for that, but here’s what the course says:');
      res.list.forEach(function(x){
        var bq = el('blockquote', 'ask-quote', x.text); m.appendChild(bq); srcRow(m, x.page);
      });
    } else {
      addText(m, 'I couldn’t find that in this course. I can only answer from what the course covers: the four VUCA conditions, the four responses and their tools, the second-shift challenge, and how the course works.');
      chips(m, ['vuca', 'unc-vs-amb', 'update']);
    }
    log.appendChild(m);
  }
  function ask(text){
    text = String(text || '').trim().slice(0, 200);
    if(!text) return;
    you(text); bot(answer(text)); scrollEnd();
  }

  /* ── open, close, navigate ── */
  var greeted = false, jumping = false;
  function open(){
    var N = window.courseNarration; if(N && N.isOn()) N.audio.pause();
    if(!greeted){
      greeted = true;
      var m = el('div', 'ask-msg bot'); m.appendChild(el('span', 'sr', 'Course helper: '));
      addText(m, 'Hi. I answer questions about this course, using only what the course says. Ask in your own words, or pick a question.');
      chips(m, ['vuca', 'unc-vs-amb', 'this-page']);
      log.appendChild(m);
    }
    dlg.showModal(); btn.setAttribute('aria-expanded', 'true');
    scrollEnd(); inp.focus();
  }
  btn.setAttribute('aria-expanded', 'false');
  btn.addEventListener('click', open);
  document.getElementById('askClose').addEventListener('click', function(){ dlg.close(); });
  dlg.addEventListener('close', function(){ btn.setAttribute('aria-expanded', 'false'); if(!jumping) btn.focus(); jumping = false; });
  dlg.addEventListener('click', function(e){ if(e.target === dlg) dlg.close(); });   /* backdrop */
  form.addEventListener('submit', function(e){ e.preventDefault(); var v = inp.value; inp.value = ''; ask(v); inp.focus(); });
  log.addEventListener('click', function(e){
    var t = e.target.closest ? e.target.closest('button') : null; if(!t) return;
    if(t.hasAttribute('data-q')){ ask(t.getAttribute('data-q')); inp.focus(); }
    else if(t.hasAttribute('data-go')){ jumping = true; dlg.close(); window.coursePager.go(+t.getAttribute('data-go'), { focus:true }); }
  });
  window.courseAsk = { answer:answer, ask:ask, open:open, pages:PAGES, passages:function(){ if(!PASS) buildPassages(); return PASS; }, toks:toks };
})();
/* ═══════ FILMS: short clips with their controls under the picture ═══════
   A manual Play has sound. A clip the course starts itself (the island game) stays muted
   until the learner turns sound on, or has already turned narration on. */
(function(){
  var films = $$('.film'); if(!films.length) return;
  var sound = null;
  var CAPS = window.COURSE_FILMS || {};
  function wire(f){
    var v = $('video', f), play = $('.film-play', f), snd = $('.film-sound', f);
    if(!v || !play) return;
    var silent = f.hasAttribute('data-silent');   // a clip with no soundtrack: never interrupts the narration
    var pt = $('span', play), st = snd && $('span', snd);
    function sync(){
      pt.textContent = v.ended ? 'Replay' : v.paused ? 'Play' : 'Pause';
      if(st) st.textContent = v.muted ? 'Sound is off' : 'Sound is on';
    }
    function go(auto){
      $$('.film video').forEach(function(o){ if(o !== v) o.pause(); });
      var N = window.courseNarration, narr = !!(N && N.isOn());
      v.muted = silent ? true : auto ? !(sound === true || (sound === null && narr)) : sound === false;
      if(!v.muted && narr) N.audio.pause();
      if(v.ended) v.currentTime = 0;
      var p = v.play(); if(p && p.catch) p.catch(function(){ sync(); });
    }
    play.addEventListener('click', function(){ if(v.paused || v.ended){ go(false); if(silent) narSub(f); } else v.pause(); });
    v.addEventListener('click', function(){ play.click(); });
    if(snd) snd.addEventListener('click', function(){ sound = v.muted; v.muted = !sound; sync(); });
    ['play','pause','ended','volumechange','emptied'].forEach(function(e){ v.addEventListener(e, sync); });
    /* optional parts of the bar: a progress line, a clock, and captions shown under the picture */
    var bar = $('.film-prog span', f), clock = $('.film-time', f), dur = parseFloat(f.getAttribute('data-dur')) || 0;
    function mmss(x){ x = Math.max(0, Math.round(x || 0)); return Math.floor(x / 60) + ':' + (x % 60 < 10 ? '0' : '') + (x % 60); }
    function tick(){
      var d = isFinite(v.duration) && v.duration ? v.duration : dur; if(!d) return;
      if(bar) bar.style.width = Math.min(100, 100 * v.currentTime / d) + '%';
      if(clock) clock.textContent = mmss(v.currentTime) + ' / ' + mmss(d);
    }
    if(bar || clock){ ['timeupdate','loadedmetadata','seeked','ended'].forEach(function(e){ v.addEventListener(e, tick); }); }
    var cap = $('.film-cap', f), cc = $('.film-cc', f);
    if(cap){
      var tr = v.textTracks && v.textTracks[0], capOn = true;
      var draw = function(){
        var t = '';
        if(capOn && tr && tr.activeCues) for(var i = 0; i < tr.activeCues.length; i++) t += (t ? ' ' : '') + tr.activeCues[i].text;
        cap.textContent = t;
      };
      if(tr){ tr.mode = 'hidden'; tr.addEventListener('cuechange', draw); }
      if(cc) cc.addEventListener('click', function(){
        capOn = !capOn; cc.setAttribute('aria-pressed', capOn ? 'true' : 'false'); cap.hidden = !capOn; draw();
      });
    }
    f.filmGo = go; sync();
  }
  films.forEach(wire);
  window.addEventListener('hashchange', function(){ $$('.film video').forEach(function(v){ v.pause(); }); });
  /* Next and Back change the address with replaceState, which fires no hashchange: stop any
     video left behind on a page the learner has turned away from. */
  document.addEventListener('course:page', function(){
    $$('.film video').forEach(function(v){ var pg = v.closest('.page'); if(pg && !pg.classList.contains('cur')) v.pause(); });
  });
  window.courseFilm = {
    /* swap a film to another clip and start it (used by the island game when news arrives) */
    show: function(f, key){
      if(!f || !f.filmGo) return;
      var v = $('video', f), base = f.getAttribute('data-base') || 'assets/video/isle-';
      v.pause(); v.src = base + key + '.mp4';
      var cap = $('figcaption', f); if(cap && CAPS[key]) cap.textContent = CAPS[key];
      f.classList.add('has-clip');
      f.filmGo(true);
    }
  };
})();

/* ═══════ CALENDAR: the learner's action, and three short refreshers ═══════
   [data-cal] opens Outlook on the web in a new tab with one entry filled in; the learner checks it and saves.
   [data-ics] builds a calendar file in this tab and saves it to the learner's device, for any other calendar. */
(function(){
  var btns = $$('[data-ics]'), obtns = $$('[data-cal]'); if(!btns.length && !obtns.length) return;
  function pad(n){ return (n < 10 ? '0' : '') + n; }
  function ymd(d){ return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()); }
  function plus(n){ var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; }
  function txt(s){ return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function fold(line){ var out = []; while(line.length > 73){ out.push(line.slice(0, 73)); line = ' ' + line.slice(73); } out.push(line); return out.join('\r\n'); }
  function stamp(){ var d = new Date(); return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + 'T' + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + pad(d.getUTCSeconds()) + 'Z'; }
  function ev(days, title, body){
    var a = plus(days), b = plus(days + 1);
    return ['BEGIN:VEVENT', 'UID:' + Date.now().toString(36) + '-' + days + '-' + Math.random().toString(36).slice(2, 8) + '@vuca-course', 'DTSTAMP:' + stamp(),
      'DTSTART;VALUE=DATE:' + ymd(a), 'DTEND;VALUE=DATE:' + ymd(b), 'SUMMARY:' + txt(title), 'DESCRIPTION:' + txt(body), 'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + txt(title), 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT'].map(fold).join('\r\n');
  }
  function save(name, events){
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Entegris//VUCA for Team Leaders//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'].concat(events, ['END:VCALENDAR']).join('\r\n') + '\r\n';
    var url = URL.createObjectURL(new Blob([ics], { type:'text/calendar;charset=utf-8' }));
    var a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); }, 4000);
  }
  var here = location.href.split('#')[0];
  /* a course can set its own refreshers in calendar/cues.json; these are the full course's island cues */
  var CUES = window.COURSE_CUES || [
    [2,  'VUCA refresher 1 of 3 (2 minutes)', 'Picture the island. Dark storm clouds roll in and the plan that looked right five minutes ago has to change.\n\nBefore you scroll: which VUCA condition is that, and what does a team leader do first?\n\n\n\n\nAnswer: volatility. Stabilize: pause, confirm what changed and what did not, name the immediate priority, and set the next checkpoint.'],
    [14, 'VUCA refresher 2 of 3 (2 minutes)', 'Picture the island. A plane passes and nobody knows if it will come back. Then someone finds a fruit nobody can identify.\n\nBefore you scroll: name the two conditions and the response for each.\n\n\n\n\nAnswer: the plane is uncertainty, so explore: separate facts, assumptions, and unanswered questions. The fruit is ambiguity, so test: a small, safe test that stays inside safety, quality, and process requirements.'],
    [30, 'VUCA refresher 3 of 3 (2 minutes)', 'Picture the island. One shower curtain has to be shelter, water collector, and cover for the supplies, all at once.\n\nBefore you scroll: which condition is that, and what four things does a team leader identify?\n\n\n\n\nAnswer: complexity. Simplify: the outcome, the factors, the people, and the ownership (who will do what by when).\n\nThink of one situation from the last month. Which condition was strongest, and did your response fit?']
  ];
  function plan(){ var f = $$('[data-plan]'); return { act: f.length ? f[f.length - 1].value.trim() : '', sit: f.length ? f[0].value.trim() : '', last: f.length ? f[f.length - 1] : null }; }
  function checkIn(p){ return ['VUCA action: did I do it?', 'My action: ' + (p.act || '(see my printed plan)') + (p.sit ? '\n\nThe situation: ' + p.sit : '') + '\n\nAsk yourself: Did I take it? What happened? What will I do next?\n\nThe course: ' + here]; }
  function say(st, cls, t){ if(st){ st.className = 'save-st ' + cls; st.textContent = t; } }
  function need(p, st){ if(p.act) return false; say(st, 'warn', 'Type your one action first, so the calendar entry can carry it.'); if(p.last) p.last.focus(); return true; }
  function refreshers(){ return CUES.map(function(c){ return ev(c[0], c[1], c[2] + '\n\nPractice again: ' + here); }); }
  btns.forEach(function(b){
    var kind = b.getAttribute('data-ics'), st = document.getElementById(b.getAttribute('aria-describedby') || '') || b.parentNode.nextElementSibling;
    b.addEventListener('click', function(){
      var p = plan(), c = checkIn(p);
      if(kind === 'action'){
        if(need(p, st)) return;
        save('vuca-action-check-in.ics', [ev(7, c[0], c[1])]);
        say(st, 'ok', 'Calendar file downloaded: an all-day check-in 7 days from today, with your action in it. Open the file to add it to your calendar. It was made in this tab and nothing was sent.');
      } else if(kind === 'all'){
        save('vuca-calendar.ics', [ev(7, c[0], c[1])].concat(refreshers()));
        say(st, 'ok', 'Calendar file downloaded with all four entries: the day 7 check-in and three 2-minute refreshers. Open the file to add them. In Outlook, if only one appears, use Add calendar, then Upload from file.');
      } else {
        save('vuca-refreshers.ics', refreshers());
        say(st, 'ok', 'Calendar file downloaded: three 2-minute refreshers, 2, 14, and 30 days from today. Open the file to add them. In Outlook, if only one appears, use Add calendar, then Upload from file.');
      }
    });
  });
  /* Add to Outlook. Microsoft publishes no reference for this address; this is the form calendar tools use:
     action/compose on a computer, deeplink/compose on a phone, an all-day entry whose end date is the next day. */
  function day(d){ return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function asHtml(t){ return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r?\n/g, '<br>'); }
  function outlook(days, title, body){
    var phone = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/i.test(navigator.platform || ''));
    var q = [['path', '/calendar/action/compose'], ['rru', 'addevent'], ['allday', 'true'], ['startdt', day(plus(days))], ['enddt', day(plus(days + 1))], ['subject', title], ['body', asHtml(body)]];
    return 'https://outlook.office.com/calendar/0/' + (phone ? 'deeplink' : 'action') + '/compose?' + q.map(function(x){ return x[0] + '=' + encodeURIComponent(x[1]); }).join('&');
  }
  window.courseCalendar = { outlook: outlook };
  obtns.forEach(function(b){
    var kind = b.getAttribute('data-cal'), st = document.getElementById(b.getAttribute('aria-describedby') || '');
    b.addEventListener('click', function(){
      var url, what;
      if(kind === 'action'){
        var p = plan(); if(need(p, st)) return;
        var c = checkIn(p); url = outlook(7, c[0], c[1]); what = 'day 7 check-in, with your action in it';
      } else {
        var cue = CUES[+kind]; if(!cue) return;
        url = outlook(cue[0], cue[1], cue[2] + '\n\nPractice again: ' + here); what = 'day ' + cue[0] + ' refresher';
      }
      window.open(url, '_blank', 'noopener');
      b.classList.add('is-sent');
      var lab = $('.cal-lab', b); if(lab) lab.textContent = 'Open again';
      say(st, 'ok', 'Outlook opened in a new tab with the ' + what + '. Check it there, then select Save. If Outlook asks you to sign in, use your work account.');
    });
  });
})();

/* Partner mark: the build sets window.COURSE_WM when assets/partner-logo.png and partner-logo-white.png exist.
   One small logo sits at the lower right of every page, inside the page's own bottom margin, so it never covers content. */
(function(){
  var WM = window.COURSE_WM;
  if(!WM || !WM.light || !WM.dark) return;
  function isDark(el){
    var m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(getComputedStyle(el).color);
    return !!m && (0.299 * m[1] + 0.587 * m[2] + 0.114 * m[3]) > 150;
  }
  function mark(host, named){
    var d = document.createElement('div'), i = document.createElement('img'), dark = isDark(host);
    d.className = 'wm' + (dark ? ' wm-dark' : '');
    i.src = dark ? WM.dark : WM.light;
    i.alt = named ? (WM.name || '') : '';
    i.width = 92; i.height = 17; i.decoding = 'async';
    if(!named) d.setAttribute('aria-hidden', 'true');
    d.appendChild(i);
    return d;
  }
  $$('.page').forEach(function(pg, n){
    var secs = $$('section', pg).filter(function(x){ return x.parentNode === pg; });
    var last = secs[secs.length - 1];
    if(!last) return;
    var cover = last.querySelector('.cover-body');
    if(last.classList.contains('cover') && cover){ var c = mark(last, true); c.classList.add('wm-cover'); cover.appendChild(c); return; }
    pg.insertBefore(mark(last, n === 0), last.nextSibling);
  });
})();

/* Save my answers: confirms the learner's answers are in their course summary.
   The summary reads the fields live from this tab, so nothing is written to storage or sent. */
(function(){
  $$('.save-ans').forEach(function(b){
    var row = b.parentNode, isPlan = row.classList.contains('btn-row');
    var wrap = isPlan ? row.parentNode : row.parentNode;
    var st = isPlan ? row.nextElementSibling : row.querySelector('.save-st');
    var label = b.getAttribute('data-label'), t = b.querySelector('span');
    var fields = $$('textarea', wrap);
    b.addEventListener('click', function(){
      var n = fields.filter(function(f){ return f.value.trim(); }).length;
      if(!n){ st.className = 'save-st warn'; st.textContent = 'Type at least one answer first.'; fields[0].focus(); return; }
      b.classList.add('is-saved'); t.textContent = 'Saved'; setTimeout(function(){ try{ st.scrollIntoView({block:'nearest', behavior:'smooth'}); }catch(e){} }, 30);
      st.className = 'save-st ok';
      st.textContent = isPlan
        ? 'Saved to your course summary. It stays in this tab only, so print it or save it as a PDF before you close the tab.'
        : 'Saved to your course summary (' + n + ' of ' + fields.length + ' answered). Select Next when you are ready. Answers stay in this tab only, so download your summary before you close it.';
    });
    fields.forEach(function(f){ f.addEventListener('input', function(){
      if(!b.classList.contains('is-saved')) return;
      b.classList.remove('is-saved'); t.textContent = label;
      st.className = 'save-st'; st.textContent = 'You changed an answer. Select ' + label + ' again.';
    }); });
  });
})();
})();
