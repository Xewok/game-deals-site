(function () {
  'use strict';
  var root = document.documentElement;
  var now = new Date();
  var holidaySeason = now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 10);
  root.setAttribute('data-season', holidaySeason ? 'holiday' : 'winter');

  function comparisonFresh(item) {
    return Number(item.comparison_until || 0) * 1000 > Date.now();
  }

  function savings(item) {
    return comparisonFresh(item) ? Math.max(0, Number(item.comparison_delta_kopecks || 0)) / 100 : 0;
  }

  function ggHref(value) {
    try {
      var url = new URL(value, 'https://ggsel.net/catalog/product/');
      if (url.origin === 'https://ggsel.net' && /^\/catalog\/product\/[\w-]+\/?$/.test(url.pathname)) {
        return url.href;
      }
    } catch (e) {}
    return '';
  }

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
    var count = reducedMotion ? 0 : (smallScreen ? 10 : 18);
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
    function apply(data) {
      var stamp = document.querySelector('.subtitle .upd');
      var snapshot = Number(root.getAttribute('data-snapshot-at') || 0);
      if (!data || !snapshot || !(data.snapshot_at > snapshot) || !stamp ||
          document.getElementById('gd-new-snapshot')) return;
      var refresh = document.createElement('button');
      refresh.type = 'button';
      refresh.id = 'gd-new-snapshot';
      refresh.textContent = 'Открыть обновлённый каталог';
      refresh.addEventListener('click', function () { location.reload(); });
      stamp.insertAdjacentElement('afterend', refresh);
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

  // Импорт публичного Steam Wishlist: одинаково принимает URL профиля и URL вишлиста.
  // На GitHub Pages используется CORS-proxy; в локальном приложении — /api/wishlist.
  (function () {
    var btn = document.getElementById('wish-load');
    if (!btn) return;
    var input = document.getElementById('wish-url');
    var status = document.getElementById('wish-status');
    var source = document.getElementById('deals');
    var host = document.getElementById('wish-result');
    var feed = null;
    var busy = false;

    function say(text) { if (status) status.textContent = text; }
    function esc(value) {
      return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }
    function steamUrl(value) {
      var v = String(value || '').trim().replace(/^<|>$/g, '').replace(/[.,;:!?)}\]]+$/, '');
      if (!v) throw new Error('Вставь ссылку на публичный вишлист Steam или SteamID64.');
      if (/^\d{17}$/.test(v)) return { kind: 'id', value: v };
      if (/^(?:[A-Za-z0-9_.-]{2,64})$/.test(v)) {
        return { kind: 'vanity', value: v };
      }
      if (v.indexOf('//') === 0) v = 'https:' + v;
      else if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
      var u;
      try { u = new URL(v); } catch (e) { throw new Error('Не удалось разобрать ссылку. Проверь адрес Steam.'); }
      var hostName = u.hostname.toLowerCase().replace(/^www\./, '');
      if (hostName !== 'steamcommunity.com' && hostName !== 'store.steampowered.com') {
        throw new Error('Это не ссылка Steam. Нужен steamcommunity.com или store.steampowered.com.');
      }
      var parts = u.pathname.split('/').filter(Boolean).map(function (p) {
        try { return decodeURIComponent(p); } catch (e) { return p; }
      });
      var qid = u.searchParams.get('steamid');
      if (qid && /^\d{17}$/.test(qid)) return { kind: 'id', value: qid };
      for (var i = 0; i < parts.length - 1; i++) {
        if (parts[i].toLowerCase() === 'profiles' && /^\d{17}$/.test(parts[i + 1])) {
          return { kind: 'id', value: parts[i + 1] };
        }
        if (parts[i].toLowerCase() === 'id' && /^[A-Za-z0-9_.-]{2,64}$/.test(parts[i + 1])) {
          return { kind: 'vanity', value: parts[i + 1] };
        }
      }
      if (parts.length >= 2 && parts[0].toLowerCase() === 'wishlist') {
        if (/^\d{17}$/.test(parts[1])) return { kind: 'id', value: parts[1] };
        if (/^[A-Za-z0-9_.-]{2,64}$/.test(parts[1])) return { kind: 'vanity', value: parts[1] };
      }
      throw new Error('В ссылке не найден SteamID64 или имя профиля.');
    }

    function idsFrom(data) {
      if (!data || !data.response || !Array.isArray(data.response.items)) {
        // Поддержка старого формата wishlistdata на случай, если прокси вернул его.
        if (data && typeof data === 'object' && !Array.isArray(data)) {
          var legacyIds = Object.keys(data).filter(function (k) { return /^\d+$/.test(k); });
          if (legacyIds.length) return legacyIds;
        }
        throw new Error('Steam вернул неожиданный ответ.');
      }
      var seen = {};
      return data.response.items.map(function (it) { return String(it && it.appid || ''); })
        .filter(function (id) {
          if (!/^\d+$/.test(id) || seen[id]) return false;
          seen[id] = true;
          return true;
        });
    }

    var feedLoadError = false;

    function loadFeed() {
      if (feed) return Promise.resolve(feed);
      // Каталог — необязательное дополнение к Steam-вишлисту. Если deals.json
      // не загрузился (например, временная ошибка GitHub Pages/сети), всё равно
      // показываем полный список Steam, а игры считаем не сопоставленными с каталогом.
      return timed('deals.json?v=' + Date.now(), 10000)
        .then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status + ' при загрузке deals.json');
          return r.json();
        })
        .then(function (j) {
          if (!j || !Array.isArray(j.items)) throw new Error('Некорректный deals.json');
          feed = j;
          return feed;
        })
        .catch(function (err) {
          feedLoadError = true;
          feed = { items: [] };
          return feed;
        });
    }

    function extraItem(appid, details) {
      details = details && typeof details === 'object' ? details : null;
      var price = details && details.price_overview || {};
      var discount = Math.max(0, Number(price.discount_percent || 0));
      var coming = !!(details && details.release_date && details.release_date.coming_soon);
      var isFree = !!(details && details.is_free);
      var finalText = '';
      var initialText = '';
      if (isFree) {
        finalText = 'Бесплатно';
      } else if (price.final_formatted) {
        finalText = price.final_formatted;
        initialText = price.initial_formatted || '';
      } else if (price.final != null && price.currency === 'RUB') {
        finalText = Math.round(Number(price.final) / 100) + ' ₽';
        if (price.initial != null) initialText = Math.round(Number(price.initial) / 100) + ' ₽';
      }
      return {
        appid: String(appid),
        name: details && details.name || ('Игра Steam #' + appid),
        cover: details && (details.header_image || details.capsule_image) ||
          ('https://cdn.akamai.steamstatic.com/steam/apps/' + encodeURIComponent(appid) + '/header.jpg'),
        catalog: false,
        detailsLoaded: !!(details && details.name),
        discount: coming ? 0 : discount,
        priceText: coming ? 'Ещё не вышла' : finalText || 'Цена не указана',
        initialText: initialText,
        isFree: isFree,
        gg: null
      };
    }

    function cachedExtra(appid) {
      try {
        var raw = localStorage.getItem('gd_wish_item_v2_' + appid);
        if (!raw) return null;
        var saved = JSON.parse(raw);
        if (!saved || !saved.item || !saved.item.detailsLoaded ||
            !saved.ts || Date.now() - saved.ts > 30 * 60 * 1000) return null;
        return saved.item;
      } catch (e) { return null; }
    }

    function cacheExtra(appid, item) {
      if (!item || !item.detailsLoaded) return;
      try {
        localStorage.setItem('gd_wish_item_v2_' + appid,
          JSON.stringify({ ts: Date.now(), item: item }));
      } catch (e) {}
    }

    function fetchExtraDetails(appids) {
      var result = {};
      var pending = [];
      appids.forEach(function (appid) {
        var cached = cachedExtra(appid);
        if (cached) result[String(appid)] = cached;
        else pending.push(String(appid));
      });
      var cursor = 0;
      var workers = Math.min(3, pending.length);
      if (!workers) return Promise.resolve(result);

      function worker() {
        if (cursor >= pending.length) return Promise.resolve();
        var appid = pending[cursor++];
        var url = 'https://store.steampowered.com/api/appdetails/?appids=' +
          encodeURIComponent(appid) + '&cc=ru&l=russian';
        var parsed = null;
        if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
          return fetch('/api/wishlist-details?ids=' + encodeURIComponent(appid), {signal: AbortSignal.timeout(8000)})
            .then(function (response) { if (!response.ok) throw new Error('Steam unavailable'); return response.json(); })
            .then(function (data) {
              var meta = data.items[0];
              if (!meta) return;
              var details = {name: meta.name, header_image: meta.cover, release_date: {coming_soon: meta.coming}};
              if (meta.price != null) details.price_overview = {currency:'RUB',final:Math.round(meta.price*100),
                initial:Math.round(meta.old*100),discount_percent:meta.discount};
              result[appid] = extraItem(appid,details);
              cacheExtra(appid,result[appid]);
            }).catch(function () {}).finally(function () {
              if (!result[appid]) result[appid] = extraItem(appid,null);
            }).then(worker);
        }
        return proxyText(url, function (body) {
          try { parsed = JSON.parse(body); }
          catch (e) { throw new Error('Steam appdetails вернул не JSON для AppID ' + appid); }
          var entry = parsed && parsed[String(appid)];
          if (!entry || entry.success !== true || !entry.data || typeof entry.data !== 'object') {
            throw new Error('Steam appdetails не вернул данные для AppID ' + appid);
          }
        }).then(function () {
          var entry = parsed[String(appid)];
          var item = extraItem(appid, entry.data);
          result[String(appid)] = item;
          cacheExtra(appid, item);
        }).catch(function () {
          // Даже если Steam не отдал метаданные, AppID останется отдельной карточкой,
          // чтобы игра не потерялась из списка пользователя. Не кэшируем ошибку:
          // при следующей загрузке попробуем получить название и обложку повторно.
          result[String(appid)] = extraItem(appid, null);
        }).then(worker);
      }

      var tasks = [];
      for (var i = 0; i < workers; i++) tasks.push(worker());
      return Promise.all(tasks).then(function () { return result; });
    }

    function pluralRu(value, one, few, many) {
      var n = Math.abs(Number(value)) % 100;
      var last = n % 10;
      if (n > 10 && n < 20) return many;
      if (last > 1 && last < 5) return few;
      if (last === 1) return one;
      return many;
    }

    function card(item) {
      var appid = String(item.appid || '');
      var extra = item.catalog === false;
      var cover = item.cover || ('assets/covers/' + encodeURIComponent(appid) + '.jpg');
      var price;
      if (extra) {
        price = '<div class="now">' + esc(item.priceText || 'Цена не указана') + '</div>';
        if (Number(item.discount || 0) > 0 && item.initialText) {
          price += '<div class="oldt"><s>' + esc(item.initialText) +
            '</s> <b class="off">−' + esc(item.discount) + '%</b></div>';
        }
      } else {
        price = item.discount
          ? '<div class="now">' + esc(item.steam) + ' ₽</div><div class="oldt"><s>' + esc(item.initial) +
            ' ₽</s> <b class="off">−' + esc(item.discount) + '%</b></div>'
          : '<div class="now">' + (item.steam ? esc(item.steam) + ' ₽' : 'нет в продаже') + '</div>';
      }
      var url = ggHref(item.gg_url || '');
      var buy = !extra && item.gg && url
        ? '<div class="store-label ggsel-label">GGSEL</div><a class="buy over" href="' +
          esc(url) + '" target="_blank" rel="noopener">' + esc(item.gg) + ' ₽</a>' +
          '<div class="hint">' + esc(item.kind || '') + '</div>'
        : '';
      var meta = extra
        ? (item.detailsLoaded ? 'игра из Steam · вне каталога Game Deals' : 'игра из Steam · данные временно недоступны')
        : 'из вишлиста Steam';
      return '<article class="card' + (extra ? ' wish-extra-card' : '') + '" data-appid="' + esc(appid) + '" data-name="' +
        esc(String(item.name || '').toLowerCase()) + '">' +
        '<img class="cover" data-appid="' + esc(appid) + '" src="' + esc(cover) + '" alt="' + esc(item.name || '') + '" width="460" height="215" loading="lazy">' +
        '<div class="info"><div class="name">' + esc(item.name || 'Неизвестная игра') + '</div>' +
        '<div class="meta">' + meta + '</div></div>' +
        '<div class="price"><div class="store-label steam-label">STEAM</div>' + price +
        '<a class="steam-open" href="https://store.steampowered.com/app/' + encodeURIComponent(appid) +
        '/" target="_blank" rel="noopener noreferrer">Steam ↗</a></div>' +
        '<div class="buywrap">' + buy + '</div></article>';
    }

    var summaryTimer;
    function show(id, data) {
      clearTimeout(summaryTimer);
      var ids = idsFrom(data);
      if (!ids.length) {
        if (host) host.innerHTML = '';
        if (source) source.style.display = '';
        say('В публичном вишлисте нет игр.');
        return Promise.resolve();
      }
      return loadFeed().then(function (json) {
        var map = {};
        (json.items || []).forEach(function (it) { map[String(it.appid)] = it; });
        var mine = ids.filter(function (x) { return map[x]; }).map(function (x) { return map[x]; });
        var missing = ids.filter(function (x) { return !map[x]; });
        mine.sort(function (a, b) { return (b.discount || 0) - (a.discount || 0); });
        return fetchExtraDetails(missing).then(function (extrasById) {
          var extras = missing.map(function (appid) { return extrasById[String(appid)]; }).filter(Boolean);
          var all = mine.concat(extras);
          if (!host) {
            host = document.createElement('main');
            host.className = 'catalog';
            host.id = 'wish-result';
            if (source) source.insertAdjacentElement('afterend', host);
          }
          host.innerHTML = all.map(card).join('') ||
            '<section class="empty-state"><div class="empty-emoji">🎮</div>' +
            '<h3>В публичном вишлисте нет игр</h3>' +
            '<p>Steam не вернул ни одной игры.</p></section>';
          if (source) source.style.display = 'none';
          var discounted = mine.filter(function (it) { return Number(it.discount || 0) > 0; }).length;
          var metadataFailed = extras.filter(function (it) { return !it.detailsLoaded; }).length;
          function updateSummary() {
            var save = mine.reduce(function (acc, it) { return acc + savings(it); }, 0);
            say('Steam: ' + ids.length + ' ' + pluralRu(ids.length, 'игра', 'игры', 'игр') + '. В каталоге Game Deals найдено ' + mine.length +
            ', из них со скидкой ' + discounted + '. Вне каталога показано ' + extras.length +
            ' ' + pluralRu(extras.length, 'игра', 'игры', 'игр') +
            '. Показаны все игры из вишлиста.' +
            (save ? ' Экономия по проверенным предложениям — до ' + save.toLocaleString('ru-RU') + ' ₽.' : '') +
            (feedLoadError ? ' Каталог Game Deals временно не загрузился — цены каталога пока не показаны.' : '') +
            (metadataFailed ? ' Для ' + metadataFailed + ' ' +
              pluralRu(metadataFailed, 'игры', 'игр', 'игр') +
              ' Steam временно не отдал название и обложку.' : ''));
            var now = Date.now();
            var next = Math.min.apply(null, mine.filter(comparisonFresh).map(function (item) {
              return item.comparison_until * 1000;
            }));
            if (isFinite(next)) summaryTimer = setTimeout(updateSummary, Math.max(0, next - now));
          }
          updateSummary();
        });
      });
    }

    function timed(url, ms) {
      var options = { cache: 'no-store', credentials: 'omit' };
      if (!window.AbortController) return fetch(url, options);
      var ctrl = new AbortController();
      var timer = setTimeout(function () { ctrl.abort(); }, ms);
      options.signal = ctrl.signal;
      return fetch(url, options)
        .then(function (r) { clearTimeout(timer); return r; })
        .catch(function (e) { clearTimeout(timer); throw e; });
    }

    function parseJsonResponse(response) {
      if (!response.ok) throw new Error('Источник недоступен');
      return response.text().then(function (body) {
        var text = body.replace(/^\uFEFF/, '').trim();
        var parsed;
        try { parsed = JSON.parse(text); } catch (e) { throw new Error('Источник вернул не JSON'); }
        idsFrom(parsed); // Проверяем форму ответа до передачи дальше.
        return parsed;
      });
    }

    function proxyText(targetUrl, validateBody) {
      // CodeTabs CORS proxy был отключён в 2026 году. Используем активный
      // proxy.cors.dev и оставляем AllOrigins как резервный источник.
      var proxies = [
        {
          name: 'cors.dev',
          url: 'https://proxy.cors.dev/' + targetUrl,
          timeout: 28000
        },
        {
          name: 'AllOrigins',
          url: 'https://api.allorigins.win/raw?url=' + encodeURIComponent(targetUrl),
          timeout: 12000
        }
      ];
      var errors = [];
      function next(index) {
        if (index >= proxies.length) {
          throw new Error('Не удалось получить ответ Steam через прокси. ' + errors.join('; '));
        }
        var proxy = proxies[index];
        return timed(proxy.url, proxy.timeout).then(function (r) {
          if (!r.ok) {
            var code = r.headers && r.headers.get ? r.headers.get('X-Cors-Error') : '';
            throw new Error(proxy.name + ': HTTP ' + r.status + (code ? ' (' + code + ')' : ''));
          }
          return r.text();
        }).then(function (body) {
          var value = String(body || '').replace(/^\uFEFF/, '').trim();
          if (!value) throw new Error(proxy.name + ': пустой ответ');
          if (validateBody) validateBody(value);
          return value;
        }).catch(function (err) {
          errors.push(err && err.message ? err.message : (proxy.name + ': ошибка сети/CORS'));
          return next(index + 1);
        });
      }
      return next(0);
    }
    function resolveVanity(vanity) {
      var xmlUrl = 'https://steamcommunity.com/id/' + encodeURIComponent(vanity) + '/?xml=1';
      var match = null;
      return proxyText(xmlUrl, function (xml) {
        match = xml.match(/<steamID64>\s*(\d{17})\s*<\/steamID64>/i);
        if (!match) throw new Error('Steam не вернул SteamID64 для этого ника.');
      }).then(function () {
        return match[1];
      });
    }

    function fetchWishlistApi(id) {
      var apiUrl = 'https://api.steampowered.com/IWishlistService/GetWishlist/v1/?steamid=' + encodeURIComponent(id);
      var parsed = null;
      return proxyText(apiUrl, function (body) {
        try { parsed = JSON.parse(body); }
        catch (e) { throw new Error('Steam вернул не JSON.'); }
        idsFrom(parsed); // Валидный пустой массив items тоже принимается.
      }).then(function () {
        return parsed;
      });
    }

    function fetchPublicList(target) {
      var resolved = target.kind === 'id' ? Promise.resolve(target.value) : resolveVanity(target.value);
      return resolved.then(function (steamId) {
        return fetchWishlistApi(steamId).then(function (result) {
          return { id: steamId, data: result };
        });
      });
    }

    function fetchList(target, original) {
      // Локальный API нужен только при запуске Game Deals на этом компьютере.
      // На GitHub Pages /api/wishlist заведомо отсутствует — не ждём бесполезные 8 секунд.
      var hostname = window.location && window.location.hostname || '';
      var isLocal = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
      if (!isLocal) return fetchPublicList(target);

      var localUrl = '/api/wishlist?link=' + encodeURIComponent(original);
      return timed(localUrl, 8000).then(parseJsonResponse).then(function (data) {
        return { id: data._steamid || (target.kind === 'id' ? target.value : null), data: data };
      }).catch(function () {
        return fetchPublicList(target);
      });
    }

    function run() {
      if (busy) return;
      var raw = (input && input.value || '').trim();
      var target;
      try { target = steamUrl(raw); }
      catch (err) { say(err.message); return; }
      busy = true;
      btn.disabled = true;
      say('Проверяю ссылку и загружаю публичный вишлист Steam...');
      fetchList(target, raw).then(function (result) {
        var id = result.id || target.value;
        if (!/^\d{17}$/.test(id)) id = target.value;
        if (result.data) return show(id, result.data).then(function () {
          if (id && /^\d{17}$/.test(id)) {
            try {
              localStorage.setItem('gd_wish', id);
              if (input) input.value = 'https://store.steampowered.com/wishlist/profiles/' + id + '/';
            } catch (e) {}
          }
        });
        return show(id, result);
      }).catch(function (err) {
        if (source) source.style.display = '';
        var detail = err && err.message ? err.message : 'неизвестная ошибка';
        say('Не удалось загрузить Steam-вишлист: ' + detail + '. Проверь публичность списка и попробуй ещё раз чуть позже.');
      }).finally(function () {
        busy = false;
        btn.disabled = false;
      });
    }

    btn.addEventListener('click', run);
    if (input) input.addEventListener('keydown', function (e) { if (e.key === 'Enter') run(); });
    try {
      var saved = localStorage.getItem('gd_wish');
      if (saved && /^\d{17}$/.test(saved) && input) {
        input.value = 'https://store.steampowered.com/wishlist/profiles/' + saved + '/';
      }
    } catch (e) {}
  })();

  // Лента: в HTML только первые 24 карточки. Остальное берём из deals.json
  // и рендерим порциями, чтобы страница не тормозила на 340 карточках.
  (function () {
    var host = document.querySelector('.catalog[data-total]');
    if (!host || host.getAttribute('data-virtualized') === '1') return;
    var total = parseInt(host.getAttribute('data-total') || '0', 10);
    if (!total) return;
    var page = host.getAttribute('data-page') || 'index';
    var PAGE = 24;
    var items = null;
    var base = null;
    var shown = 0;
    var view = [];
    var term = '';
    var only = false;
    var sortMode = 'default';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'more-btn';
    btn.textContent = 'Показать ещё';
    host.insertAdjacentElement('afterend', btn);

    function esc(v) {
      return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
      });
    }

    function cardHTML(it) {
      var price = it.steam
        ? '<div class="now">' + it.steam + ' ₽</div>' +
          (it.initial && it.discount
            ? '<div class="oldt"><s>' + it.initial + ' ₽</s> <b class="off">−' + it.discount + '%</b></div>'
            : '')
        : '<div class="now muted">' + (it.gg ? 'только ggsel' : 'нет в продаже') + '</div>';
      var buy = '';
      var url = ggHref(it.gg_url || '');
      if (it.gg && url) {
        var cheaper = savings(it) > 0;
        buy = '<div class="store-label ggsel-label">GGSEL</div>' +
          '<a class="buy' + (cheaper ? '' : ' over') + '" href="' +
          esc(url) + '" target="_blank" rel="noopener">' + it.gg + ' ₽</a>' +
          (it.kind ? '<div class="hint">' + esc(it.kind) + '</div>' : '');
      }
      var meta = it.ends ? '<span class="ends">' + esc(it.ends) + '</span>' : '';
      return '<article class="card" data-appid="' + esc(it.appid) + '" data-name="' +
        esc((it.name || '').toLowerCase()) + '" data-discount="' + (it.discount || 0) +
        '" data-save="' + savings(it) + '" data-gg="' + (savings(it) > 0 ? 1 : 0) +
        '" data-has-gg="' + (it.gg ? 1 : 0) + '" data-steam-price="' + (it.steam || 0) +
        '" data-gg-price="' + (it.gg || 0) + '" data-best-price="' + ((comparisonFresh(it) ? it.best : it.steam) || 0) + '">' +
        '<img class="cover" src="' + esc(it.cover) + '" alt="' + esc(it.name) +
        '" width="460" height="215" loading="lazy" decoding="async">' +
        '<div class="info"><div class="name">' + esc(it.name) + '</div>' +
        '<div class="meta">' + meta + '</div></div>' +
        '<div class="price"><div class="store-label steam-label">STEAM</div>' + price +
        '<a class="steam-open" href="' + esc(it.steam_url) + '" target="_blank" ' +
        'rel="noopener noreferrer">Steam ↗</a></div>' +
        '<div class="buywrap">' + buy + '</div></article>';
    }

    function load() {
      if (items) return Promise.resolve(items);
      return fetch('deals.json?v=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (json) {
          base = json.items.slice();
          if (page === 'deals') {
            base = base.filter(function (i) { return i.discount >= 80; })
                       .sort(function (a, b) { return b.discount - a.discount; });
          } else if (page === 'ggsel') {
            base.sort(function (a, b) { return savings(b) - savings(a); });
          }
          items = base;
          return items;
        });
    }

    function rebuild() {
      var arr = base.slice();
      if (term) {
        arr = arr.filter(function (i) { return (i.name || '').toLowerCase().indexOf(term) !== -1; });
      }
      if (only || page === 'ggsel') arr = arr.filter(function (i) { return savings(i) > 0; });
      if (sortMode === 'discount') arr.sort(function (a, b) { return b.discount - a.discount; });
      else if (sortMode === 'save' || page === 'ggsel') arr.sort(function (a, b) { return savings(b) - savings(a); });
      else if (sortMode === 'best') arr.sort(function (a, b) {
        return ((comparisonFresh(a) ? a.best : a.steam) || 1e9) -
          ((comparisonFresh(b) ? b.best : b.steam) || 1e9);
      });
      view = arr;
      shown = 0;
      host.innerHTML = '';
      append(PAGE);
      var found = document.getElementById('found');
      if (found) found.textContent = String(view.length);
    }

    function append(n) {
      var chunk = view.slice(shown, shown + n);
      if (chunk.length) host.insertAdjacentHTML('beforeend', chunk.map(cardHTML).join(''));
      shown += chunk.length;
      label();
    }

    function label() {
      var left = view.length - shown;
      btn.disabled = left <= 0;
      btn.textContent = left > 0 ? 'Показать ещё ' + Math.min(PAGE, left) + ' · осталось ' + left
                                 : 'Все игры показаны';
    }

    btn.addEventListener('click', function () { append(PAGE); });
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (e) {
        if (e[0].isIntersecting && view.length - shown > 0) append(PAGE);
      }, { rootMargin: '800px' }).observe(btn);
    }

    var q = document.getElementById('q');
    var sort = document.getElementById('sort');
    var onlyBtn = document.getElementById('only-deals');
    var timer = null;
    if (q) q.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        term = q.value.trim().toLowerCase();
        if (!items) load().then(rebuild); else rebuild();
      }, 180);
    });
    if (sort) sort.addEventListener('change', function () {
      sortMode = sort.value;
      if (!items) load().then(rebuild); else rebuild();
    });
    if (onlyBtn) onlyBtn.addEventListener('click', function () {
      only = onlyBtn.classList.contains('on');
      if (!items) load().then(rebuild); else rebuild();
    });

    load().then(rebuild);
  })();

/* Game Deals: back-to-top button */
(function () {
  'use strict';
  if (!document.querySelector('.catalog') || document.getElementById('gd-back-to-top')) return;

  var style = document.createElement('style');
  style.id = 'gd-back-to-top-style';
  style.textContent = [
    '.gd-back-to-top{position:fixed;right:24px;bottom:24px;z-index:9999;display:inline-flex;'
      + 'align-items:center;justify-content:center;gap:9px;padding:7px 16px 7px 8px;border-radius:999px;'
      + 'border:1px solid rgba(143,211,255,.58);background:linear-gradient(145deg,rgba(28,73,112,.98),rgba(12,27,51,.98));'
      + 'color:#f1f8ff;font:700 13px/1.15 \'Segoe UI\',system-ui,sans-serif;letter-spacing:.02em;'
      + 'box-shadow:0 10px 26px rgba(0,0,0,.32),inset 0 1px 0 rgba(255,255,255,.14);cursor:pointer;'
      + 'opacity:0;visibility:hidden;pointer-events:none;transform:translateY(8px);'
      + 'transition:opacity .18s ease,transform .18s ease,visibility .18s ease,border-color .18s ease,box-shadow .18s ease}',
    '.gd-back-to-top__arrow{display:grid;place-items:center;width:31px;height:31px;border-radius:50%;'
      + 'background:linear-gradient(145deg,#9ae8ff,#63dfc0);color:#082238;font:900 23px/1 Arial,sans-serif;'
      + 'box-shadow:inset 0 1px 0 rgba(255,255,255,.55)}',
    '.gd-back-to-top.is-visible{opacity:1;visibility:visible;pointer-events:auto;transform:translateY(0)}',
    '.gd-back-to-top:hover{transform:translateY(-2px);border-color:rgba(173,233,255,.9);'
      + 'box-shadow:0 14px 30px rgba(0,0,0,.38),0 0 18px rgba(89,199,255,.16),inset 0 1px 0 rgba(255,255,255,.18)}',
    '.gd-back-to-top:active{transform:translateY(0) scale(.97)}',
    '.gd-back-to-top:focus-visible{outline:2px solid #9ae8ff;outline-offset:3px}',
    '@media(max-width:640px){.gd-back-to-top{right:14px;bottom:14px;padding:6px 13px 6px 7px;font-size:12px}.gd-back-to-top__arrow{width:29px;height:29px}}',
    '@media(prefers-reduced-motion:reduce){.gd-back-to-top{transition:none}}'
  ].join('');
  (document.head || document.documentElement).appendChild(style);

  var button = document.createElement('button');
  button.id = 'gd-back-to-top';
  button.className = 'gd-back-to-top';
  button.type = 'button';
  button.innerHTML = '<span class="gd-back-to-top__arrow" aria-hidden="true">↑</span>' +
    '<span class="gd-back-to-top__label">Наверх</span>';
  button.setAttribute('aria-label', 'Мгновенно вернуться к началу каталога');
  document.body.appendChild(button);

  var pending = false;
  function updateVisibility() {
    pending = false;
    button.classList.toggle('is-visible', (window.pageYOffset || 0) > 520);
  }
  window.addEventListener('scroll', function () {
    if (pending) return;
    pending = true;
    window.requestAnimationFrame(updateVisibility);
  }, { passive: true });
  button.addEventListener('click', function () {
    if (typeof window.__gdScrollToTop === 'function') {
      window.__gdScrollToTop();
      return;
    }
    var root = document.documentElement;
    var previousBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    window.requestAnimationFrame(function () { root.style.scrollBehavior = previousBehavior; });
  });
  updateVisibility();
})();

/* Game Deals: BFCache decorative suspension v1 */
(function () {
  'use strict';

  var root = document.documentElement;
  if (window.__gdBfcacheSuspensionInstalled) return;
  window.__gdBfcacheSuspensionInstalled = true;

  window.addEventListener('pagehide', function (event) {
    if (!event.persisted) return;
    root.classList.add('gd-bfcache-suspended');
    void root.offsetHeight;
  }, true);

  window.addEventListener('pageshow', function (event) {
    if (!event.persisted) return;
    root.classList.remove('gd-bfcache-suspended');
  }, true);
})();
