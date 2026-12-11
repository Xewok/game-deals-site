
(function () {
  var btn = document.getElementById('refresh');
  var busy = false;
  function label(text, off) {
    btn.textContent = text;
    btn.classList.toggle('busy', !!off);
  }
  function poll() {
    fetch('/api/status').then(function (r) { return r.json(); }).then(function (s) {
      if (s.running) {
        label('Обновляю…', true);
        setTimeout(poll, 2000);
      } else if (busy) {
        busy = false;
        label('Обновить', false);
        setTimeout(function () { location.href = location.pathname + '?t=' + Date.now(); }, 250);
      }
    }).catch(function () {});
  }
  fetch('/api/status').then(function (r) { return r.json(); }).then(function (s) {
    btn.hidden = false;
    busy = !!s.running;
    if (s.running) { label('Обновляю…', true); poll(); }
  }).catch(function () {});
  btn.addEventListener('click', function () {
    if (busy) return;
    busy = true;
    label('Обновляю…', true);
    fetch('/api/update', { method: 'POST' }).then(function () { poll(); });
  });
  var cards = document.querySelectorAll('.card');
  for (var i = 0; i < cards.length; i++) {
    cards[i].style.animationDelay = Math.min(i * 22, 500) + 'ms';
  }
  var guide = document.getElementById('guide');
  var helpBtn = document.getElementById('help');
  function openGuide() {
    if (guide) guide.hidden = false;
  }
  function closeGuide() {
    if (guide) guide.hidden = true;
    try { localStorage.setItem('gd_guide_seen', '1'); } catch (e) {}
  }
  if (guide) {
    var seen = false;
    try { seen = localStorage.getItem('gd_guide_seen') === '1'; } catch (e) {}
    if (!seen) openGuide();
    var okBtn = document.getElementById('guide-ok');
    var xBtn = document.getElementById('guide-x');
    if (okBtn) okBtn.addEventListener('click', closeGuide);
    if (xBtn) xBtn.addEventListener('click', closeGuide);
    guide.addEventListener('click', function (e) {
      if (e.target === guide) closeGuide();
    });
  }
  if (helpBtn) helpBtn.addEventListener('click', openGuide);
  var allCards = Array.prototype.slice.call(document.querySelectorAll('.card'));
  var qEl = document.getElementById('q');
  var sortEl = document.getElementById('sort');
  var onlyEl = document.getElementById('only-deals');
  var foundEl = document.getElementById('found');
  var host = document.querySelector('.wrap');
  var splits = Array.prototype.slice.call(document.querySelectorAll('.split'));
  var originalOrder = Array.prototype.slice.call(host.children);

  function applyFilters() {
    var term = (qEl && qEl.value ? qEl.value : '').trim().toLowerCase();
    var only = onlyEl && onlyEl.classList.contains('on');
    var shown = 0;
    for (var i = 0; i < allCards.length; i++) {
      var c = allCards[i];
      var ok = (!term || (c.getAttribute('data-name') || '').indexOf(term) !== -1)
        && (!only || c.getAttribute('data-gg') === '1');
      c.style.display = ok ? '' : 'none';
      if (ok) shown++;
    }
    var hideSplits = !!term || only || (sortEl && sortEl.value !== 'default');
    for (var s2 = 0; s2 < splits.length; s2++) {
      splits[s2].style.display = hideSplits ? 'none' : '';
    }
    if (foundEl) foundEl.textContent = shown;
  }

  function applySort() {
    var mode = sortEl ? sortEl.value : 'default';
    var arr = allCards.slice();
    if (mode === 'discount') {
      arr.sort(function (a, b) { return (+b.dataset.discount) - (+a.dataset.discount); });
    } else if (mode === 'save') {
      arr.sort(function (a, b) { return (+b.dataset.save) - (+a.dataset.save); });
    } else if (mode === 'price') {
      arr.sort(function (a, b) {
        var pa = +a.dataset.price || 1e9, pb = +b.dataset.price || 1e9;
        return pa - pb;
      });
    } else {
      for (var o = 0; o < originalOrder.length; o++) host.appendChild(originalOrder[o]);
      applyFilters();
      return;
    }
    for (var i = 0; i < arr.length; i++) host.appendChild(arr[i]);
    applyFilters();
  }

  if (qEl) qEl.addEventListener('input', applyFilters);
  if (onlyEl) onlyEl.addEventListener('click', function () {
    onlyEl.classList.toggle('on');
    applyFilters();
  });
  if (sortEl) sortEl.addEventListener('change', applySort);
  applyFilters();
  var cardsTilt = document.querySelectorAll('.card');
  for (var t = 0; t < cardsTilt.length; t++) {
    (function (card) {
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = 'perspective(800px) rotateY(' + (px * 5).toFixed(2) +
          'deg) rotateX(' + (-py * 3.5).toFixed(2) + 'deg) translateY(-2px)';
      });
      card.addEventListener('mouseleave', function () { card.style.transform = ''; });
    })(cardsTilt[t]);
  }
  var glow = document.getElementById('glow');
  if (glow) {
    var top = document.getElementById('glowtop');
    var tops = top ? [top.querySelector('.g1'), top.querySelector('.g2'), top.querySelector('.g3')] : [];
    var layers = [
      { el: glow.querySelector('.g1'), k: 0.64, lag: 0.14, x: innerWidth / 2, y: innerHeight / 2 },
      { el: glow.querySelector('.g2'), k: 0.50, lag: 0.09, x: innerWidth / 2, y: innerHeight / 2 },
      { el: glow.querySelector('.g3'), k: 0.34, lag: 0.055, x: innerWidth / 2, y: innerHeight / 2 }
    ];
    var tx = innerWidth / 2, ty = innerHeight / 2;
    document.addEventListener('mousemove', function (e) {
      tx = e.clientX; ty = e.clientY;
    }, { passive: true });
    (function loop() {
      var base = Math.max(innerWidth, innerHeight);
      for (var i = 0; i < layers.length; i++) {
        var L = layers[i];
        L.x += (tx - L.x) * L.lag;
        L.y += (ty - L.y) * L.lag;
        var tr = 'translate3d(' + (L.x - base * L.k / 2).toFixed(1) +
          'px,' + (L.y - base * L.k / 2).toFixed(1) + 'px,0)';
        if (L.el) L.el.style.transform = tr;
        if (tops[i]) tops[i].style.transform = tr;
      }
      requestAnimationFrame(loop);
    })();
  }
  var snow = document.getElementById('snow');
  if (snow) {
    for (var k = 0; k < 70; k++) {
      var f = document.createElement('i');
      f.className = 'flake';
      f.style.left = (Math.random() * 100) + 'vw';
      f.style.animationDuration = (7 + Math.random() * 11) + 's';
      f.style.animationDelay = (-Math.random() * 15) + 's';
      var sz = 2 + Math.random() * 4;
      f.style.width = sz + 'px';
      f.style.height = sz + 'px';
      f.style.opacity = (0.25 + Math.random() * 0.45).toFixed(2);
      snow.appendChild(f);
    }
  }
  var lights = document.getElementById('lights');
  if (lights) {
    var palette = ['#ff4d5e', '#ffcf4d', '#3ddc84', '#54a0ff', '#ff9ecb'];
    var total = 30;
    for (var j = 0; j < total; j++) {
      var bulb = document.createElement('span');
      bulb.className = 'bulb';
      var pos = j / (total - 1);
      bulb.style.left = (pos * 100) + '%';
      bulb.style.top = (2 + Math.sin(pos * Math.PI) * 11).toFixed(1) + 'px';
      bulb.style.color = palette[j % palette.length];
      bulb.style.background = palette[j % palette.length];
      bulb.style.animationDelay = (-j * 0.14).toFixed(2) + 's';
      bulb.style.animationDuration = (2.2 + (j % 3) * 0.35) + 's';
      lights.appendChild(bulb);
    }
  }
})();
