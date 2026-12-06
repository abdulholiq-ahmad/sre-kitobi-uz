(function () {
  var root = document.documentElement;

  // theme toggle
  var themeBtn = document.getElementById('themeBtn');
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var cur = root.getAttribute('data-theme');
    if (!cur) cur = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    var next = cur === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  // mobile menu
  var menuBtn = document.getElementById('menuBtn');
  if (menuBtn) menuBtn.addEventListener('click', function () {
    var open = document.body.classList.toggle('menu-open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  var sidebar = document.getElementById('sidebar');
  if (sidebar) sidebar.addEventListener('click', function (e) {
    if (e.target.closest('a')) document.body.classList.remove('menu-open');
  });
  var cur = document.querySelector('.side-nav li.current');
  if (cur && sidebar) sidebar.scrollTop = Math.max(0, cur.offsetTop - 120);

  // reading progress
  var bar = document.getElementById('progress');
  function onScroll() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    if (bar) bar.style.width = (max > 0 ? Math.min(100, (h.scrollTop / max) * 100) : 0) + '%';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // search (full text, loaded on first use so pages stay light)
  var q = document.getElementById('q');
  var box = document.getElementById('results');
  var loading = false, ready = false, queue = null;
  function norm(s) {
    return s.toLowerCase().replace(/[’ʻ`‘]/g, "'");
  }
  function esc(s) {
    return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  function load(cb) {
    if (ready) return cb();
    queue = cb;
    if (loading) return;
    loading = true;
    var s = document.createElement('script');
    s.src = 'search-index.js';
    s.onload = function () {
      ready = true;
      window.SEARCH_NORM = window.SEARCH_INDEX.map(function (e) { return norm(e[2] + ' ' + e[3]); });
      if (queue) queue();
    };
    document.head.appendChild(s);
  }
  function run() {
    var term = norm(q.value.trim());
    if (term.length < 2) { box.hidden = true; return; }
    var words = term.split(/\s+/).filter(Boolean);
    var hits = [];
    for (var i = 0; i < window.SEARCH_NORM.length; i++) {
      var t = window.SEARCH_NORM[i], ok = true, score = 0;
      for (var w = 0; w < words.length; w++) {
        var p = t.indexOf(words[w]);
        if (p < 0) { ok = false; break; }
        score += p;
      }
      if (ok) {
        var e = window.SEARCH_INDEX[i];
        var inHead = norm(e[2]).indexOf(words[0]) >= 0 ? -100000 : 0;
        hits.push({ i: i, s: score + inHead });
      }
    }
    hits.sort(function (a, b) { return a.s - b.s; });
    hits = hits.slice(0, 25);
    if (!hits.length) { box.innerHTML = '<div class="empty">Hech narsa topilmadi</div>'; box.hidden = false; return; }
    var re = new RegExp('(' + words.map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')', 'ig');
    box.innerHTML = hits.map(function (h) {
      var e = window.SEARCH_INDEX[h.i];
      var txt = e[3], pos = norm(txt).indexOf(words[0]);
      if (pos < 0) pos = 0;
      var from = Math.max(0, pos - 70);
      var snip = (from > 0 ? '…' : '') + txt.substr(from, 200) + (from + 200 < txt.length ? '…' : '');
      var href = String(e[0]).padStart(2, '0') + '.html' + (e[1] ? '#' + e[1] : '');
      return '<a href="' + href + '"><span class="r-t">' + e[0] + '-bob · ' + esc(e[2]) + '</span>' +
        esc(snip).replace(re, '<mark>$1</mark>') + '</a>';
    }).join('');
    box.hidden = false;
  }
  if (q) {
    var timer = null;
    q.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () { load(run); }, 150);
    });
    q.addEventListener('focus', function () { load(function () {}); });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.search-box')) box.hidden = true;
    });
    q.addEventListener('keydown', function (e) { if (e.key === 'Escape') { box.hidden = true; q.blur(); } });
    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); q.focus(); }
    });
  }
})();
