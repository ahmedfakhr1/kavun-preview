(function () {
  'use strict';
  var d = document, h = d.documentElement, KEY = 'kavun-basket', WA = '201040433168';
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return [].slice.call((c || d).querySelectorAll(s)); }
  function now() { return window.performance ? performance.now() : 0; }

  /* first screen: intro veil on the first visit, a plain cover on later visits (home) */
  var isReady = false;
  function ready() { if (isReady) return; isReady = true; h.classList.add('ready'); d.dispatchEvent(new CustomEvent('kavun:ready')); }
  function imgReady(i) {
    var p = i.complete ? Promise.resolve() : new Promise(function (r) { i.addEventListener('load', r); i.addEventListener('error', r); });
    return p.then(function () { return i.decode ? i.decode().catch(function () {}) : 0; });
  }
  var firsts = $$('img[data-first]');
  var fontsP = d.fonts && d.fonts.ready ? d.fonts.ready.catch(function () {}) : Promise.resolve();
  var veil = $('#veil'), cover = $('.cover');
  if (h.classList.contains('veiled') && veil) {
    var fill = $('.fill', veil), tasks = firsts.map(imgReady).concat([fontsP]), done = 0, lifted = false;
    tasks.forEach(function (p) { p.then(function () { done++; fill.style.transform = 'scaleX(' + (done / tasks.length) + ')'; }); });
    var lift = function () {
      if (lifted) return; lifted = true;
      try { localStorage.setItem('kavun-intro', '1'); } catch (e) {}
      fill.style.transform = 'scaleX(1)';
      var end = function () { h.classList.remove('veiled'); ready(); };
      if (RM) end(); else { veil.classList.add('out'); setTimeout(end, 800); }
    };
    Promise.all(tasks).then(function () { setTimeout(lift, Math.max(0, 1200 - now()) + 260); });
    setTimeout(lift, Math.max(0, 2500 - now()));
    veil.addEventListener('click', lift);
    d.addEventListener('keydown', lift, { once: true });
  } else if (h.classList.contains('hold') && cover) {
    var shown = false;
    var show = function () {
      if (shown) return; shown = true;
      var end = function () { h.classList.remove('hold'); ready(); };
      if (RM) end(); else { cover.classList.add('out'); setTimeout(end, 400); }
    };
    Promise.all(firsts.map(imgReady).concat([fontsP])).then(show);
    setTimeout(show, Math.max(0, 3000 - now()));
  } else {
    h.classList.remove('veiled', 'hold');
    ready();
  }

  /* the neon line: drawn once, when its section comes in */
  var lines = $$('.neon');
  function draw(el) { el.classList.add('on'); }
  if (RM || !('IntersectionObserver' in window)) lines.forEach(draw);
  else {
    var heroLine = $('.neon[data-hero]');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); draw(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px' });
    lines.forEach(function (l) { if (l !== heroLine) io.observe(l); });
    if (heroLine) { if (isReady) setTimeout(function () { draw(heroLine); }, 200); else d.addEventListener('kavun:ready', function () { setTimeout(function () { draw(heroLine); }, 200); }); }
  }

  /* header: clear over the hero photo, solid charcoal once scrolled */
  var hdr = $('.hdr'), over = hdr && hdr.hasAttribute('data-over');
  function hdrState() { if (over) hdr.classList.toggle('solid', window.scrollY > 40 || h.classList.contains('drawer-open')); }
  hdrState();

  /* phone bottom bar: hides while scrolling down and over the footer */
  var bar = $('.bbar'), lastY = window.scrollY, footIn = false;
  function barState() {
    if (!bar) return;
    var y = window.scrollY, dy = y - lastY;
    if (Math.abs(dy) > 6) { bar.classList.toggle('hide', footIn || (dy > 0 && y > 240)); lastY = y; }
    else if (footIn) bar.classList.add('hide');
  }
  var foot = $('.foot');
  if (bar && foot && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { footIn = es[0].isIntersecting; bar.classList.toggle('hide', footIn); }, { rootMargin: '0px 0px -40px 0px' }).observe(foot);
  }
  window.addEventListener('scroll', function () { hdrState(); barState(); }, { passive: true });

  /* drawer */
  var drawer = $('#drawer'), burger = $('.burger'), lastFocus = null;
  function openDrawer() {
    lastFocus = d.activeElement; drawer.hidden = false; h.classList.add('drawer-open'); burger.setAttribute('aria-expanded', 'true');
    d.body.style.overflow = 'hidden'; hdrState(); var x = $('.x', drawer); if (x) x.focus();
  }
  function closeDrawer() {
    drawer.hidden = true; h.classList.remove('drawer-open'); burger.setAttribute('aria-expanded', 'false');
    d.body.style.overflow = ''; hdrState(); if (lastFocus) lastFocus.focus();
  }
  if (drawer && burger) {
    burger.addEventListener('click', openDrawer);
    $$('[data-close]', drawer).forEach(function (b) { b.addEventListener('click', closeDrawer); });
    $$('a', drawer).forEach(function (a) { a.addEventListener('click', function () { if (!drawer.hidden) closeDrawer(); }); });
  }

  /* AR pop-up */
  var pop = $('#arpop'), popFrom = null;
  function openPop(e) { popFrom = e.currentTarget; pop.hidden = false; $('button', pop).focus(); }
  function closePop() { pop.hidden = true; if (popFrom) popFrom.focus(); }
  if (pop) {
    $$('.ar').forEach(function (b) { b.addEventListener('click', openPop); });
    $('button', pop).addEventListener('click', closePop);
    pop.addEventListener('click', function (e) { if (e.target === pop) closePop(); });
  }
  d.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (pop && !pop.hidden) closePop(); else if (drawer && !drawer.hidden) closeDrawer();
  });

  /* lazy photos: warmed a second after load so nothing waits on scroll */
  window.addEventListener('load', function () {
    setTimeout(function () { $$('img[loading="lazy"]').forEach(function (i) { i.loading = 'eager'; }); }, 1000);
  });

  /* pickup basket, shared by the menu and pickup pages */
  function get() { try { var b = JSON.parse(localStorage.getItem(KEY)); return b && typeof b === 'object' ? b : {}; } catch (e) { return {}; } }
  function count(b) { var n = 0; Object.keys(b).forEach(function (k) { n += b[k].q; }); return n; }
  function counts() { var n = count(get()); $$('.cnt').forEach(function (c) { c.textContent = n ? String(n) : ''; }); }
  function save(b) { try { localStorage.setItem(KEY, JSON.stringify(b)); } catch (e) {} counts(); }
  counts();
  window.addEventListener('storage', function (e) { if (e.key === KEY) { counts(); render(); } });
  var live = $('#live');

  $$('.add').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var b = get(), id = btn.dataset.id;
      if (!b[id]) b[id] = { n: btn.dataset.name, p: +btn.dataset.price, q: 0 };
      b[id].q += 1; save(b);
      btn.classList.add('done'); btn.textContent = 'Added';
      clearTimeout(btn._t);
      btn._t = setTimeout(function () { btn.classList.remove('done'); btn.textContent = 'Add'; }, 1400);
      if (live) live.textContent = btn.dataset.name + ' added. ' + count(b) + ' in your pickup basket.';
    });
  });

  /* menu chips: follow the scroll, keep the active chip in view */
  var chipsIn = $('.chips-in');
  if (chipsIn && 'IntersectionObserver' in window) {
    var chips = $$('.chip', chipsIn);
    var mark = function (id) {
      chips.forEach(function (c) {
        var on = c.getAttribute('href') === '#' + id;
        c.classList.toggle('on', on);
        if (on) { c.setAttribute('aria-current', 'true'); chipsIn.scrollLeft = c.offsetLeft - chipsIn.clientWidth / 2 + c.offsetWidth / 2; }
        else c.removeAttribute('aria-current');
      });
    };
    var cio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) mark(e.target.id); }); }, { rootMargin: '-35% 0px -60% 0px' });
    $$('.cat').forEach(function (s) { cio.observe(s); });
  }

  /* pickup page */
  var list = $('#blist');
  function money(n) { return n + ' EGP'; }
  function render() {
    if (!list) return;
    var b = get(), ids = Object.keys(b).filter(function (k) { return b[k].q > 0; }), tot = 0;
    $('.empty').hidden = ids.length > 0; $$('.full').forEach(function (f) { f.hidden = ids.length === 0; });
    list.textContent = '';
    ids.forEach(function (id) {
      var it = b[id], li = d.createElement('li'); li.className = 'bline';
      tot += it.p * it.q;
      var nm = d.createElement('span'); nm.className = 'nm'; nm.textContent = it.n;
      var st = d.createElement('span'); st.className = 'step';
      var minus = d.createElement('button'); minus.type = 'button'; minus.textContent = '−'; minus.setAttribute('aria-label', 'One less ' + it.n);
      var q = d.createElement('span'); q.textContent = it.q; q.setAttribute('aria-label', it.q + ' in basket');
      var plus = d.createElement('button'); plus.type = 'button'; plus.textContent = '+'; plus.setAttribute('aria-label', 'One more ' + it.n);
      minus.addEventListener('click', function () { var c = get(); if (!c[id]) return; c[id].q -= 1; if (c[id].q < 1) delete c[id]; save(c); render(); focusLine(id, 'minus'); });
      plus.addEventListener('click', function () { var c = get(); if (!c[id]) return; c[id].q += 1; save(c); render(); focusLine(id, 'plus'); });
      minus.dataset.id = id; minus.dataset.k = 'minus'; plus.dataset.id = id; plus.dataset.k = 'plus';
      st.appendChild(minus); st.appendChild(q); st.appendChild(plus);
      var lt = d.createElement('span'); lt.className = 'lt'; lt.textContent = money(it.p * it.q);
      li.appendChild(nm); li.appendChild(st); li.appendChild(lt); list.appendChild(li);
    });
    $('#tot').textContent = money(tot);
  }
  function focusLine(id, k) {
    var b = $('button[data-id="' + id + '"][data-k="' + k + '"]', list);
    if (b) b.focus(); else { var any = $('button', list); if (any) any.focus(); else { var m = $('.empty .btn'); if (m) m.focus(); } }
  }
  if (list) {
    render();
    $('#send').addEventListener('click', function () {
      var b = get(), ids = Object.keys(b), name = $('#who').value.trim(), msg = $('#formmsg');
      if (!ids.length) return;
      if (!name) { msg.textContent = 'Add your name so the bar knows whose order it is.'; $('#who').focus(); return; }
      var when = ($('input[name=when]:checked') || {}).value || 'ASAP', notes = $('#notes').value.trim(), tot = 0;
      var lines = ['Hello Kavun, a pickup order:', ''];
      ids.forEach(function (id) { var it = b[id]; tot += it.p * it.q; lines.push(it.q + ' x ' + it.n + ', ' + money(it.p * it.q)); });
      lines.push('', 'Total: ' + money(tot), 'Name: ' + name, 'Pickup: ' + when);
      if (notes) lines.push('Notes: ' + notes);
      msg.textContent = 'Your order is written out in WhatsApp. Send it there to place it.';
      window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
    });
  }
})();
