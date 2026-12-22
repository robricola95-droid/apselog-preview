/* apselog gallery. index.json lists every picture's key and size, so the whole wall is laid out at once and the
   scrollbar is honest; only tiles near the screen exist in the page. Addresses and captions come in chunks on demand. */
(function () {
  'use strict';
  var HOST = 'https://64.media.tumblr.com/', GAP = 6, CHUNK = 250;
  var $ = function (id) { return document.getElementById(id); };
  var wall = $('wall'), dlg = $('lb'), fig = $('fig'), big = $('big'), cap = $('cap'), src = $('src'), msg = $('msg');
  var items = [], pos = [], byKey = {}, live = {}, chunks = {}, fresh = 0, cur = -1, width = 0, pushed = false;
  function abs(u) { return /^https:/.test(u) ? u : HOST + u; }
  function get(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }); }

  // items[i] = {k, w, h, d}; d = [500px url, 1280px url, caption] once known
  function add(list) { list.forEach(function (it) { byKey[it.k] = items.length; items.push(it); }); }
  function detail(i) {
    var it = items[i]; if (it.d) return Promise.resolve(it);
    var c = Math.floor((i - fresh) / CHUNK);
    if (!chunks[c]) {
      chunks[c] = get('data/c' + c + '.json').then(function (rows) {
        rows.forEach(function (r, n) { items[fresh + c * CHUNK + n].d = r; });
      });
      chunks[c].catch(function () {                                      // try again in a moment
        setTimeout(function () {
          delete chunks[c];
          Object.keys(live).forEach(function (n) { if (!items[n].d) { live[n].remove(); delete live[n]; } });
          render();
        }, 4000);
      });
    }
    return chunks[c].then(function () { return it; });
  }

  function layout() {
    width = wall.clientWidth;
    var n = width < 700 ? 2 : Math.max(3, Math.floor(width / 300)), w = (width - GAP * (n - 1)) / n, col = [], i;
    for (i = 0; i < n; i++) col.push(i ? 0 : (innerWidth <= 600 ? 48 : 56));     // the first slot is the wordmark
    pos = items.map(function (it) {
      var c = 0, k, h = Math.max(60, Math.round(w * it.h / it.w));
      for (k = 1; k < n; k++) if (col[k] < col[c] - 0.5) c = k;
      var p = { x: c * (w + GAP), y: col[c], w: w, h: h };
      col[c] += h + GAP;
      return p;
    });
    wall.style.height = Math.max.apply(null, col) + 'px';
    Object.keys(live).forEach(function (i) { place(live[i], pos[i]); });
  }
  function place(a, p) { var s = a.style; s.left = p.x + 'px'; s.top = p.y + 'px'; s.width = p.w + 'px'; s.height = p.h + 'px'; }

  function tile(i) {
    var a = document.createElement('a'), im = document.createElement('img');
    a.className = 't'; a.href = '?p=' + items[i].k; a.dataset.i = i;
    a.setAttribute('aria-label', 'Picture ' + (i + 1));
    place(a, pos[i]);
    im.alt = ''; im.decoding = 'async'; im.referrerPolicy = 'no-referrer';
    im.onload = function () { im.classList.add('in'); if (live[i] === a) measure(i, im); };   // the wall may have been rebuilt since: then i is another picture
    a.appendChild(im);
    detail(i).then(function (it) {
      if (live[i] !== a) return;
      if (it.d[2]) a.setAttribute('aria-label', it.d[2].split('\n')[0].slice(0, 160));
      im.src = abs(it.d[0]);
    }, function () {});
    return a;
  }
  function measure(i, im) {                                              // Tumblr did not say how big it is: now we know
    var it = items[i]; if (it.w > 1 || !im.naturalWidth) return;
    it.w = im.naturalWidth; it.h = im.naturalHeight;
    var a = anchor(); layout(); back(a); queue(); if (i === cur) fit();
  }
  /* remember a place on the wall by picture, not by pixels, so it survives a reload, new posts and a resize */
  function anchor() {
    if (scrollY < 4) return null;
    var top = scrollY, i = pos.findIndex(function (p) { return p.y + p.h > top; });
    return i < 0 ? null : { k: items[i].k, off: top - pos[i].y };
  }
  function back(a) { var i = a ? byKey[a.k] : undefined; if (i !== undefined) scrollTo(0, pos[i].y + Math.min(a.off, pos[i].h)); }
  var raf = 0;
  function queue() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; render(); }); }
  function render() {
    var top = scrollY - innerHeight, end = scrollY + innerHeight * 2.5, i, p, a, next = null;
    for (i = items.length - 1; i >= 0; i--) {                            // backwards, so page order stays wall order
      p = pos[i]; a = live[i];
      if (p.y + p.h > top && p.y < end) {
        if (!a) { a = live[i] = tile(i); wall.insertBefore(a, next); }
        next = a;
      } else if (a) {
        if (a === document.activeElement || i === cur) next = a;
        else { a.firstChild.onload = null; a.remove(); delete live[i]; }
      }
    }
  }

  /* the picture view */
  function fit() {
    if (cur < 0) return;
    var it = items[cur], vw = dlg.clientWidth || innerWidth, vh = innerHeight, m = vw < 700 ? 12 : vw * 0.06;
    var s = Math.min((vw - 2 * m) / it.w, Math.max(160, vh - 176) / it.h, 1, 1280 / it.w, 1920 / it.h);   // never larger than the file
    big.style.width = Math.round(it.w * s) + 'px';
    big.style.height = Math.round(it.h * s) + 'px';
    fig.style.width = Math.max(Math.round(it.w * s), Math.min(280, vw - 24)) + 'px';
  }
  function quiet(im, u) { im.referrerPolicy = 'no-referrer'; im.src = u; }
  function show(i) {
    cur = i; fit();
    big.removeAttribute('src'); big.alt = ''; cap.textContent = '';
    src.href = 'https://r9bby.tumblr.com/post/' + items[i].k.split('.')[0];
    $('prev').disabled = !items[i - 1]; $('next').disabled = !items[i + 1];
    detail(i).then(function (it) {
      if (cur !== i) return;
      cap.textContent = it.d[2];
      big.alt = it.d[2].split('\n')[0] || 'Untitled picture';
      big.onload = function () { if (cur === i) measure(i, big); };
      quiet(big, abs(it.d[1]));
      [i + 1, i - 1].forEach(function (n) {                              // have the neighbours ready
        if (items[n]) detail(n).then(function (x) { if (cur === i) quiet(new Image(), abs(x.d[1])); }, function () {});
      });
    }, function () { if (cur === i) cap.textContent = 'This picture could not be loaded. Check the connection and try again.'; });
  }
  function addr(k) {
    var q = new URLSearchParams(location.search);
    if (k) q.set('p', k); else q.delete('p');
    q = q.toString();
    return location.pathname + (q ? '?' + q : '');
  }
  function open(i, push) {
    if (push) { history.pushState({ p: 1 }, '', addr(items[i].k)); pushed = true; }
    document.documentElement.classList.add('viewing');
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0; show(i);
    requestAnimationFrame(function () { dlg.classList.add('on'); });
    $('close').focus({ preventScroll: true });
  }
  function shut() {                                                      // the address is already right when this runs
    if (!dlg.open) return;
    var i = cur, p = pos[i];
    dlg.classList.remove('on'); dlg.close(); document.documentElement.classList.remove('viewing'); pushed = false;
    if (p && (p.y + p.h < scrollY || p.y > scrollY + innerHeight)) scrollTo(0, p.y - innerHeight / 4);
    render(); cur = -1;
    if (live[i]) live[i].focus({ preventScroll: true });
  }
  function close() { if (pushed) history.back(); else { history.replaceState(null, '', addr()); shut(); } }
  function go(d) {
    var n = cur + d; if (!items[n]) return;
    history.replaceState(history.state, '', addr(items[n].k));
    dlg.scrollTop = 0; show(n);
  }
  wall.addEventListener('click', function (e) {
    var a = e.target.closest('.t'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault(); open(+a.dataset.i, true);
  });
  $('prev').onclick = function () { go(-1); };
  $('next').onclick = function () { go(1); };
  $('close').onclick = close;
  dlg.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
  dlg.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft') { go(-1); e.preventDefault(); } else if (e.key === 'ArrowRight') { go(1); e.preventDefault(); }
  });
  var t0 = null;
  dlg.addEventListener('touchstart', function (e) { t0 = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
  dlg.addEventListener('touchend', function (e) {
    if (!t0 || (window.visualViewport && visualViewport.scale > 1.05)) return;
    var t = e.changedTouches[0], dx = t.clientX - t0.clientX, dy = t.clientY - t0.clientY; t0 = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) { if (e.cancelable) e.preventDefault(); go(dx < 0 ? 1 : -1); }
  });
  function route() {                                                     // make the page match its address
    var k = new URLSearchParams(location.search).get('p'), i = k ? byKey[k] : undefined;
    if (i === undefined) { shut(); return; }
    if (dlg.open) { if (i !== cur) show(i); return; }
    open(i, false); pushed = !!(history.state && history.state.p);
  }
  addEventListener('popstate', route);
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', function () {
    if (wall.clientWidth !== width) {                                    // keep the same picture in view when the columns change
      var a = anchor(); layout(); back(a);
    }
    fit(); queue();
  });

  addEventListener('pagehide', function () {
    try { if (pos.length) sessionStorage.setItem('apselog-at', JSON.stringify(anchor())); } catch (e) {}
  });
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  function saved() {                                                     // only for a reload or the Back button, not a fresh visit
    var n = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (!n || (n.type !== 'reload' && n.type !== 'back_forward')) return null;
    try { return JSON.parse(sessionStorage.getItem('apselog-at')); } catch (e) { return null; }
  }
  function start(idx, nw) {                                              // (re)build the wall; keeps the place if there is one
    var have = {}, a = items.length ? anchor() : saved();
    idx.forEach(function (x) { have[x[0]] = 1; });
    nw = nw.filter(function (x) { return !have[x[0]]; });
    Object.keys(live).forEach(function (i) { live[i].remove(); });
    items = []; byKey = {}; live = {}; chunks = {}; fresh = nw.length;
    add(nw.map(function (x) { return { k: x[0], w: x[1] || 1, h: x[2] || 1, d: x.slice(3) }; }));
    add(idx.map(function (x) { return { k: x[0], w: x[1], h: x[2] }; }));
    layout(); back(a); render(); route();
  }
  var news = get('../api/new').then(function (r) { return r.items || []; }).catch(function () { return []; });
  var wait = new Promise(function (ok) { setTimeout(function () { ok(null); }, 2500); });    // never hold the wall for the news
  Promise.all([get('data/index.json'), Promise.race([news, wait])]).then(function (r) {
    start(r[0], r[1] || []);
    if (!r[1]) news.then(function (nw) {                                 // the news came late: add it, but never under an open picture
      if (!nw.length) return;
      if (dlg.open) dlg.addEventListener('close', function () { setTimeout(function () { start(r[0], nw); }, 0); }, { once: true });
      else start(r[0], nw);
    });
  }).catch(function () { msg.innerHTML = 'The gallery could not load. <a href="">Try again</a>'; });
})();
