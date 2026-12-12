(function () {
  'use strict';
  var root = document.documentElement;
  var now = new Date();
  var holidaySeason = now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 10);
  root.setAttribute('data-season', holidaySeason ? 'holiday' : 'winter');

  function make(tag, className, parent) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    (parent || document.body).appendChild(node);
    return node;
  }

  // Lightweight snow: a small number of GPU-friendly particles, no canvas or pointer effects.
  if (!document.querySelector('.winter-snow')) {
    var snow = make('div', 'winter-snow');
    snow.setAttribute('aria-hidden', 'true');
    var smallScreen = window.matchMedia('(max-width: 640px)').matches;
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var count = reducedMotion ? 0 : (smallScreen ? 38 : 82);
    for (var i = 0; i < count; i++) {
      var flake = make('i', 'winter-flake', snow);
      flake.style.setProperty('--x', (Math.random() * 100).toFixed(1) + '%');
      flake.style.setProperty('--size', (3.2 + Math.random() * 3.8).toFixed(1) + 'px');
      flake.style.setProperty('--opacity', (.62 + Math.random() * .36).toFixed(2));
      flake.style.setProperty('--duration', (15 + Math.random() * 10).toFixed(1) + 's');
      flake.style.setProperty('--delay', (-Math.random() * 35).toFixed(1) + 's');
      flake.style.setProperty('--drift', ((Math.random() - .5) * 55).toFixed(0) + 'px');
    }
  }

  // One visible garland: one sagging cable and a row of large warm bulbs.
  if (!document.querySelector('.winter-garland')) {
    var garlandHost = document.querySelector('.top') || document.body;
    var garland = make('div', 'winter-garland', garlandHost);
    garland.setAttribute('aria-hidden', 'true');
    var svgNS = 'http://www.w3.org/2000/svg';
    var wire = document.createElementNS(svgNS, 'svg');
    wire.setAttribute('viewBox', '0 0 1000 64');
    wire.setAttribute('preserveAspectRatio', 'none');
    wire.setAttribute('class', 'garland-wire');
    var path = document.createElementNS(svgNS, 'path');
    path.setAttribute('d', 'M0 7 C280 78 720 78 1000 7');
    path.setAttribute('class', 'garland-wire-line');
    wire.appendChild(path);
    garland.appendChild(wire);
    var colors = ['#ffd27a', '#a8e8ff', '#b9f2d6', '#d5c3ff', '#ffc2d2'];
    var bulbCount = smallScreen ? 11 : 15;
    // Place bulbs at equal distances along the curve, not equal x intervals.
    var samples = [], total = 0, prev = null;
    for (var k = 0; k <= 300; k++) {
      var u = k / 300, v = 1 - u;
      var px = 3 * 280 * v * v * u + 3 * 720 * v * u * u + 1000 * u * u * u;
      var py = 7 * v * v * v + 3 * 78 * v * v * u + 3 * 78 * v * u * u + 7 * u * u * u;
      if (prev) total += Math.hypot(px - prev.x, py - prev.y);
      samples.push({x:px, y:py, length:total}); prev = {x:px, y:py};
    }
    for (var j = 0; j < bulbCount; j++) {
      var target = total * ((j + .5) / bulbCount), point = samples[0];
      for (var q = 1; q < samples.length; q++) {
        if (samples[q].length >= target) {
          var a = samples[q - 1], b = samples[q];
          var f = (target - a.length) / Math.max(0.001, b.length - a.length);
          point = {x:a.x + (b.x-a.x)*f, y:a.y + (b.y-a.y)*f}; break;
        }
      }
      var bulb = make('i', 'garland-bulb', garland);
      bulb.style.setProperty('--x', (point.x / 10).toFixed(2) + '%');
      bulb.style.setProperty('--y', (point.y + 3).toFixed(1) + 'px');
      bulb.style.setProperty('--bulb', colors[j % colors.length]);
      bulb.style.setProperty('--twinkle', (3.4 + (j % 4) * .35).toFixed(2) + 's');
      bulb.style.animationDelay = (-j * .23).toFixed(2) + 's';
    }
  }

  // Reliable help-modal controls on every generated page.
  var guide = document.getElementById('guide');
  var help = document.getElementById('help');
  var close = document.getElementById('guide-x');
  var ok = document.getElementById('guide-ok');
  function openGuide() {
    if (!guide) return;
    guide.hidden = false;
    guide.style.display = 'flex';
    guide.setAttribute('role', 'dialog');
    guide.setAttribute('aria-modal', 'true');
    document.body.style.overflow = 'hidden';
    if (close) close.focus();
  }
  function closeGuide() {
    if (!guide) return;
    guide.hidden = true;
    guide.style.display = '';
    document.body.style.overflow = '';
    if (help) help.focus();
  }
  if (help) help.addEventListener('click', openGuide);
  if (close) close.addEventListener('click', closeGuide);
  if (ok) ok.addEventListener('click', closeGuide);
  if (guide) {
    guide.addEventListener('click', function (e) { if (e.target === guide) closeGuide(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !guide.hidden) closeGuide(); });
  }

  // Cover fallback in one place. Раньше каждый <img> нёс свой inline onerror
  // с четырьмя CDN-адресами: это давало ~25 КБ повторов на страницу.
  var coverSources = function (appid) {
    return [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/' + appid + '/header.jpg',
      'https://cdn.cloudflare.steamstatic.com/steam/apps/' + appid + '/header.jpg',
      'https://cdn.akamai.steamstatic.com/steam/apps/' + appid + '/header.jpg',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/' + appid + '/capsule_616x353.jpg'
    ];
  };
  document.addEventListener('error', function (event) {
    var img = event.target;
    if (!img || img.tagName !== 'IMG' || !img.classList.contains('cover')) return;
    var appid = img.getAttribute('data-appid');
    var state = img.getAttribute('data-fb');
    if (!appid || state === 'done') return;
    var urls = coverSources(appid);
    var next = parseInt(state || '0', 10);
    if (next < urls.length) {
      img.setAttribute('data-fb', String(next + 1));
      img.src = urls[next];
    } else {
      img.setAttribute('data-fb', 'done');
      img.src = 'assets/game-cover-fallback.svg';
    }
  }, true);

  document.querySelectorAll('a[href="https://t.me/GameDealsRuBot"]').forEach(function (link) {
    link.setAttribute('target', '_blank');
    link.setAttribute('rel', 'noopener noreferrer');
  });
})();

  // deals.json: тихое обновление цен без перезагрузки страницы.
  // Файл пересобирается вместе с сайтом, поэтому вкладка подхватывает новые цены
  // при возврате на неё, не дёргая перерисовку всей страницы.
  (function () {
    if (!document.querySelector('.catalog')) return;
    var rub = function (v) { return v > 0 ? v + ' ₽' : ''; };
    function apply(data) {
      if (!data || !data.items) return;
      var changed = 0;
      data.items.forEach(function (item) {
        var card = document.querySelector('article.card[data-appid="' + item.appid + '"]');
        if (!card) return;
        var now = card.querySelector('.price .now');
        var wasSteam = parseInt(card.getAttribute('data-steam-price') || '0', 10);
        if (now && item.steam && item.steam !== wasSteam) {
          now.textContent = rub(item.steam);
          card.setAttribute('data-steam-price', item.steam);
          changed += 1;
        }
        var buy = card.querySelector('.buywrap .buy');
        var wasGg = parseInt(card.getAttribute('data-gg-price') || '0', 10);
        if (buy && item.gg && item.gg !== wasGg) {
          buy.textContent = rub(item.gg);
          card.setAttribute('data-gg-price', item.gg);
          changed += 1;
        }
      });
      var stamp = document.querySelector('.subtitle .upd');
      if (changed && stamp && data.updated) stamp.textContent = 'данные на ' + data.updated;
    }
    function load() {
      fetch('deals.json?v=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(apply)
        .catch(function () {});
    }
    setTimeout(load, 4000);
    setInterval(load, 300000);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) load();
    });
  })();

  // Вишлист по ссылке: пользователь вставляет адрес, показываем его игры.
  // Steam не отдаёт CORS, поэтому сначала пробуем локальный /api/wishlist,
  // затем публичные прокси, затем подсказываем бота.
  (function () {
    var btn = document.getElementById('wish-load');
    if (!btn) return;
    var input = document.getElementById('wish-url');
    var status = document.getElementById('wish-status');
    var source = document.getElementById('deals');
    var host = document.getElementById('wish-result');
    var feed = null;

    function say(text) { if (status) status.textContent = text; }

    function parseId(value) {
      var v = (value || '').trim();
      if (!v) return null;
      var m = v.match(/profiles\/(\d{17})/);
      if (m) return m[1];
      m = v.match(/\b(\d{17})\b/);
      if (m) return m[1];
      return null;
    }

    function endpoints(id) {
      var raw = 'https://store.steampowered.com/wishlist/profiles/' + id + '/wishlistdata/?p=0';
      return [
        '/api/wishlist?steamid=' + id,
        'https://api.allorigins.win/raw?url=' + encodeURIComponent(raw),
        'https://api.codetabs.com/v1/proxy?quest=' + encodeURIComponent(raw)
      ];
    }

    function idsFrom(data) {
      var out = [];
      if (!data) return out;
      if (data.response && data.response.items) {
        data.response.items.forEach(function (it) { if (it.appid) out.push(String(it.appid)); });
        return out;
      }
      Object.keys(data).forEach(function (k) {
        if (/^\d+$/.test(k)) out.push(k);
      });
      return out;
    }

    function loadFeed() {
      if (feed) return Promise.resolve(feed);
      return fetch('deals.json?v=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) { feed = j; return j; });
    }

    function card(item) {
      var cover = item.cover || ('assets/covers/' + item.appid + '.jpg');
      var price = item.discount
        ? '<div class="now">' + item.steam + ' ₽</div><div class="oldt"><s>' + item.initial +
          ' ₽</s> <b class="off">−' + item.discount + '%</b></div>'
        : '<div class="now">' + (item.steam ? item.steam + ' ₽' : 'нет в продаже') + '</div>';
      var buy = item.gg
        ? '<div class="store-label ggsel-label">GGSEL</div><a class="buy" href="https://ggsel.net/catalog/product/' +
          item.gg_url + '" target="_blank" rel="noopener">' + item.gg + ' ₽</a>'
        : '';
      return '<article class="card" data-appid="' + item.appid + '" data-name="' +
        (item.name || '').toLowerCase().replace(/"/g, '') + '">' +
        '<img class="cover" src="' + cover + '" alt="" width="460" height="215" loading="lazy">' +
        '<div class="info"><div class="name">' + (item.name || '') + '</div>' +
        '<div class="meta">из вишлиста Steam</div></div>' +
        '<div class="price"><div class="store-label steam-label">STEAM</div>' + price +
        '<a class="steam-open" href="' + (item.steam_url || ('https://store.steampowered.com/app/' + item.appid + '/')) +
        '" target="_blank" rel="noopener noreferrer">Steam ↗</a></div>' +
        '<div class="buywrap">' + buy + '</div></article>';
    }

    function show(id, data) {
      var ids = idsFrom(data);
      if (!ids.length) { say('В вишлисте пусто или профиль закрыт.'); return; }
      loadFeed().then(function (json) {
        var map = {};
        json.items.forEach(function (it) { map[String(it.appid)] = it; });
        var mine = ids.filter(function (x) { return map[x]; }).map(function (x) { return map[x]; });
        mine.sort(function (a, b) { return (b.discount || 0) - (a.discount || 0); });
        if (!host) {
          host = document.createElement('main');
          host.className = 'catalog';
          host.id = 'wish-result';
          source.insertAdjacentElement('afterend', host);
        }
        host.innerHTML = mine.map(card).join('');
        if (source) source.style.display = 'none';
        var save = mine.reduce(function (acc, it) { return acc + (it.save || 0); }, 0);
        say('В вишлисте ' + ids.length + ' игр, со скидкой сейчас ' + mine.length +
            (save ? ' · экономия до ' + save + ' ₽' : '') + '. SteamID: ' + id);
      });
    }

    function timed(url, ms) {
      if (!window.AbortController) return fetch(url, { cache: 'no-store' });
      var ctrl = new AbortController();
      var timer = setTimeout(function () { ctrl.abort(); }, ms);
      return fetch(url, { cache: 'no-store', signal: ctrl.signal })
        .then(function (r) { clearTimeout(timer); return r; })
        .catch(function (e) { clearTimeout(timer); throw e; });
    }

    function fetchList(id) {
      var list = endpoints(id);
      var i = 0;
      function next() {
        if (i >= list.length) return Promise.reject(new Error('нет доступа'));
        var url = list[i++];
        // Прокси может ответить HTML-страницей Steam: такой ответ считаем провалом.
        return timed(url, 7000)
          .then(function (r) {
            if (!r.ok) throw new Error('bad');
            return r.text();
          })
          .then(function (text) {
            if (text.charAt(0) !== '{') throw new Error('not json');
            return JSON.parse(text);
          })
          .catch(next);
      }
      return next();
    }

    function run() {
      var id = parseId(input && input.value);
      if (!id) { say('Не нашёл ID: нужна ссылка вида /wishlist/profiles/7656119... или SteamID64.'); return; }
      say('Загружаю вишлист...');
      fetchList(id).then(function (data) {
        try { localStorage.setItem('gd_wish', id); } catch (e) {}
        show(id, data);
      }).catch(function () {
        say('Steam не отдаёт список напрямую в браузере. Открой локальное приложение ' +
            'или пришли боту команду /wish со ссылкой — вишлист сохранится.');
      });
    }

    btn.addEventListener('click', run);
    if (input) input.addEventListener('keydown', function (e) { if (e.key === 'Enter') run(); });
    try {
      var saved = localStorage.getItem('gd_wish');
      if (saved && input) { input.value = 'https://store.steampowered.com/wishlist/profiles/' + saved + '/'; }
    } catch (e) {}
  })();
