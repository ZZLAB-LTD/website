/* zzlab — preserve reading position across the EN<->AR language switch.
   Homepages share section IDs (#build/#how/#work/#faq/#manifesto) so we carry the
   current section as a hash; other pages fall back to a scroll ratio (?y=). */
(function () {
  // Back/forward scroll restoration must be INSTANT. The global html{scroll-behavior:smooth}
  // otherwise animates the browser restoring your position ("scrolling all the way down").
  // Force auto now, re-enable smooth shortly after load (so in-page anchor clicks stay smooth).
  if ('scrollRestoration' in history) history.scrollRestoration = 'auto';
  document.documentElement.style.scrollBehavior = 'auto';
  window.addEventListener('load', function () { setTimeout(function () { document.documentElement.style.scrollBehavior = ''; }, 250); });

  // 0b) Back/forward: return to the exact section you left from (e.g. click a build card
  //     to a service page, then Back -> land back on #build). Section-based so it survives
  //     late font/image layout shifts; bfcache-independent. Skips lang-switch (?y/#hash) nav.
  (function () {
    var K = 'zzback:' + location.pathname;
    window.addEventListener('pagehide', function () {
      var secs = document.querySelectorAll('section[id]'), id = '', best = -1e9, line = window.innerHeight * 0.35;
      for (var i = 0; i < secs.length; i++) { var t = secs[i].getBoundingClientRect().top; if (t <= line && t > best) { best = t; id = secs[i].id; } }
      try { sessionStorage.setItem(K, id + '|' + Math.round(window.scrollY)); } catch (e) {}
    });
    function doRestore() {
      if (location.hash || location.search.indexOf('y=') >= 0) return;
      var v = null; try { v = sessionStorage.getItem(K); } catch (e) {}
      if (!v) return;
      var parts = v.split('|'), id = parts[0], y = parseInt(parts[1], 10), stop = false;
      ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (ev) { window.addEventListener(ev, function () { stop = true; }, { once: true, passive: true }); });
      function put() { var el = id && document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'auto', block: 'start' }); else if (!isNaN(y)) window.scrollTo(0, y); }
      var t0 = null;
      function loop(ts) { if (stop) return; put(); if (t0 == null) t0 = ts; if (ts - t0 < 700) requestAnimationFrame(loop); }
      requestAnimationFrame(loop);
    }
    // bfcache restore (real browsers): `load` never refires and the navigation type stays
    // the stale 'navigate', so the block below wouldn't run. `pageshow.persisted` is the
    // reliable bfcache-back signal — without this, Back lands at the top of the page.
    window.addEventListener('pageshow', function (e) { if (e.persisted) doRestore(); });
    // bfcache miss: a genuine full reload on back/forward.
    var nav = performance.getEntriesByType('navigation')[0];
    if (nav && nav.type === 'back_forward') window.addEventListener('load', doRestore);
  })();

  // 0) Re-align to a hash target as layout settles — the tall dynamic sections
  //    (360vh #work pin, late fonts/images) keep shifting the target, so hold it
  //    for ~900ms with a rAF loop that yields the instant the user interacts.
  if (location.hash && location.hash.length > 1) {
    var hid = location.hash.slice(1), t0 = null, stop = false;
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (ev) {
      window.addEventListener(ev, function () { stop = true; }, { once: true, passive: true });
    });
    var align = function (ts) {
      if (stop) return;
      var el = document.getElementById(hid);
      if (el) el.scrollIntoView({ behavior: 'auto', block: 'start' });
      if (t0 === null) t0 = ts || 0;
      if (!ts || ts - t0 < 900) requestAnimationFrame(align);
    };
    window.addEventListener('load', function () { requestAnimationFrame(align); });
  }

  // 1) Restore scroll ratio on arrival (pages without matching section IDs)
  var m = location.search.match(/[?&]y=([0-9.]+)/);
  if (m) {
    var y = parseFloat(m[1]);
    var restore = function () {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      if (h > 0) window.scrollTo(0, Math.round(y * h));
      try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
    };
    if (document.readyState === 'complete') setTimeout(restore, 50);
    else window.addEventListener('load', function () { setTimeout(restore, 50); });
  }

  // 2) On language switch, append the current section (or scroll ratio) to the target
  var links = document.querySelectorAll('.lang-switch');
  if (!links.length) return;
  function currentSectionId() {
    var secs = document.querySelectorAll('section[id]'), best = '', bestTop = -1e9,
        line = window.innerHeight * 0.35;
    for (var i = 0; i < secs.length; i++) {
      var t = secs[i].getBoundingClientRect().top;
      if (t <= line && t > bestTop) { bestTop = t; best = secs[i].id; }
    }
    return best;
  }
  links.forEach(function (a) {
    a.addEventListener('click', function (e) {
      var base = a.getAttribute('href').split('#')[0].split('?')[0];
      var id = currentSectionId();
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var frac = h > 0 ? window.scrollY / h : 0;
      var url = id ? (base + '#' + id) : (frac > 0.03 ? (base + '?y=' + frac.toFixed(3)) : base);
      e.preventDefault();
      location.href = url;
    });
  });
})();
