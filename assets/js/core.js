/* ============================================================
   I'PORT — клиентское ядро: API, иконки, состояние, UI-хелперы
   ============================================================ */

(function () {
  "use strict";

  var IPORT = window.IPORT = window.IPORT || {};

  /* ---------- Утилиты ---------- */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function money(n) {
    if (n == null || isNaN(n)) return "—";
    return Number(n).toLocaleString("ru-RU") + " ₽";
  }

  function num(n) { return Number(n).toLocaleString("ru-RU"); }

  function debounce(fn, ms) {
    var t;
    return function () {
      var args = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, ms || 250);
    };
  }

  function qs(name) {
    var p = new URLSearchParams(location.search);
    return p.get(name);
  }

  /* ---------- API ---------- */

  function api(path, opts) {
    opts = opts || {};
    var init = {
      method: opts.method || "GET",
      headers: Object.assign({ "X-Requested-With": "iport" }, opts.headers || {}),
      credentials: "same-origin"
    };
    if (opts.body != null) {
      init.headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(opts.body);
    }
    return fetch(path, init).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: "Некорректный ответ сервера" }; })
        .then(function (data) {
          if (!r.ok || data.ok === false) {
            var err = new Error(data.error || ("Ошибка " + r.status));
            err.status = r.status;
            err.data = data;
            throw err;
          }
          return data;
        });
    });
  }

  /* ---------- Иконки ---------- */

  var ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    heart: '<path d="M12 20s-7-4.5-7-9.5A4 4 0 0 1 12 7a4 4 0 0 1 7 3.5C19 15.5 12 20 12 20Z"/>',
    heartFill: '<path d="M12 20s-7-4.5-7-9.5A4 4 0 0 1 12 7a4 4 0 0 1 7 3.5C19 15.5 12 20 12 20Z" fill="currentColor"/>',
    phone: '<path d="M5 4h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
    arrowRight: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    arrowLeft: '<path d="M19 12H5"/><path d="m11 18-6-6 6-6"/>',
    swap: '<path d="M4 8h14l-3-3"/><path d="M20 16H6l3 3"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13.5" r="3.2"/>',
    battery: '<rect x="2" y="8" width="17" height="9" rx="3"/><path d="M22 11v3"/>',
    shield: '<path d="M12 3 5 6v5.5c0 4.4 3 8 7 9.5 4-1.5 7-5.1 7-9.5V6l-7-3Z"/><path d="m9 12 2 2 4-4"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    star: '<path d="m12 3.5 2.6 5.6 6.1.8-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.9l6.1-.8L12 3.5Z"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.6 6.8-4"/><path d="m8.6 13.4 6.8 4"/>',
    filter: '<path d="M4 6h16"/><path d="M7 12h10"/><path d="M10 18h4"/>',
    plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V5h6v2"/><path d="M6 7l1 13h10l1-13"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    chart: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>',
    wallet: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18"/><circle cx="17" cy="14.5" r="1.2"/>',
    box: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4 7.5 8 4.5 8-4.5"/><path d="M12 12v9"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M17 11a3 3 0 1 0 0-6"/><path d="M18 20a5.5 5.5 0 0 0-3-4.9"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3"/><path d="M12 19v3"/><path d="m4.9 4.9 2.1 2.1"/><path d="m17 17 2.1 2.1"/><path d="M2 12h3"/><path d="M19 12h3"/><path d="m4.9 19.1 2.1-2.1"/><path d="m17 7 2.1-2.1"/>',
    telegram: '<path d="m21 4-3 15-6-4-3 2 .5-4.5L18 7 8 12l-5-1.5L21 4Z"/>',
    close: '<path d="M6 6l12 12"/><path d="M18 6 6 18"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    chevronRight: '<path d="m9 6 6 6-6 6"/>',
    bolt: '<path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"/>',
    eye: '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"/><path d="M14 3v5h5"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3z"/><path d="M20 14v3"/><path d="M14 20h6"/>',
    download: '<path d="M12 4v11"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M4 20h16"/>',
    upload: '<path d="M12 16V5"/><path d="m7.5 9.5 4.5-4.5 4.5 4.5"/><path d="M4 20h16"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>',
    sparkle: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/>',
    play: '<circle cx="12" cy="12" r="9"/><path d="m10 8.5 6 3.5-6 3.5v-7Z"/>'
  };

  function icon(name, size) {
    var s = size || 20;
    return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || "") + "</svg>";
  }

  /* ---------- Тосты ---------- */

  function toast(text, kind) {
    var host = $(".toast-host");
    if (!host) {
      host = document.createElement("div");
      host.className = "toast-host";
      document.body.appendChild(host);
    }
    var node = document.createElement("div");
    node.className = "toast" + (kind ? " toast--" + kind : "");
    node.textContent = text;
    host.appendChild(node);
    setTimeout(function () {
      node.style.transition = "opacity .25s, transform .25s";
      node.style.opacity = "0";
      node.style.transform = "translateY(8px)";
      setTimeout(function () { node.remove(); }, 260);
    }, 3600);
  }

  /* ---------- Избранное / сравнение ---------- */

  function readList(key) {
    try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch (e) { return []; }
  }
  function writeList(key, arr) {
    try { localStorage.setItem(key, JSON.stringify(arr)); } catch (e) {}
    document.dispatchEvent(new CustomEvent("iport:store"));
  }
  var FAV = "iport:favs";
  var CMP = "iport:compare";

  function isFav(slug) { return readList(FAV).indexOf(slug) >= 0; }
  function toggleFav(slug) {
    var arr = readList(FAV);
    var i = arr.indexOf(slug);
    if (i >= 0) arr.splice(i, 1); else arr.push(slug);
    writeList(FAV, arr);
    return i < 0;
  }
  function isCmp(slug) { return readList(CMP).indexOf(slug) >= 0; }
  function toggleCmp(slug) {
    var arr = readList(CMP);
    var i = arr.indexOf(slug);
    if (i >= 0) arr.splice(i, 1); else arr.push(slug);
    writeList(CMP, arr);
    return i < 0;
  }

  /* ---------- Появление при скролле ---------- */

  function initReveal() {
    var items = $$(".fade-up");
    if (!items.length) return;
    if (!("IntersectionObserver" in window)) { items.forEach(function (n) { n.classList.add("is-in"); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    items.forEach(function (n) { io.observe(n); });
  }

  /* ---------- Шапка / таббар / футер ---------- */

  var NAV = [
    { href: "/catalog", label: "Каталог", key: "catalog" },
    { href: "/sell", label: "Выкуп", key: "sell" },
    { href: "/tradein", label: "Обмен", key: "tradein" },
    { href: "/pick", label: "Подбор", key: "pick" },
    { href: "/seller", label: "Продавец", key: "seller" }
  ];

  function currentKey() {
    var p = location.pathname;
    if (p === "/" || p === "/index.html") return "home";
    if (p.indexOf("/catalog") === 0) return "catalog";
    if (p.indexOf("/t/") === 0 || p.indexOf("/product") === 0) return "catalog";
    if (p.indexOf("/sell") === 0) return "sell";
    if (p.indexOf("/tradein") === 0) return "tradein";
    if (p.indexOf("/pick") === 0) return "pick";
    if (p.indexOf("/seller") === 0) return "seller";
    if (p.indexOf("/admin") === 0) return "admin";
    return "";
  }

  function renderHeader(shop) {
    var host = $("[data-header]");
    if (!host) return;
    var key = currentKey();
    var name = shop ? shop.name : "I'PORT";
    var logoMark = name.replace(/[^A-Za-zА-Яа-я]/g, "").slice(0, 1).toUpperCase() || "I";
    host.innerHTML =
      '<a class="skip-link" href="#main">К содержанию</a>' +
      '<header class="topbar"><div class="container">' +
        '<a class="logo" href="/" aria-label="' + esc(name) + ' — на главную">' +
          '<span class="logo-mark" aria-hidden="true">' + esc(logoMark) + "</span>" +
          "<span>" + esc(name) + "</span></a>" +
        '<nav class="nav" aria-label="Основная навигация">' +
          NAV.map(function (n) {
            return '<a href="' + n.href + '"' + (key === n.key ? ' class="is-current" aria-current="page"' : "") + ">" + n.label + "</a>";
          }).join("") +
        "</nav>" +
        '<div class="topbar-actions">' +
          '<a class="icon-btn" href="/catalog?fav=1" aria-label="Избранное">' + icon("heart", 19) + "</a>" +
          (shop && shop.telegram
            ? '<a class="btn btn--primary btn--sm hide-mobile" href="https://t.me/' + esc(shop.telegram) + '" target="_blank" rel="noopener">Написать</a>'
            : "") +
        "</div>" +
      "</div></header>";
  }

  function renderTabbar() {
    var host = $("[data-tabbar]");
    if (!host) return;
    var key = currentKey();
    var favs = readList(FAV).length;
    var tabs = [
      { href: "/", label: "Главная", ic: "home", key: "home" },
      { href: "/catalog", label: "Каталог", ic: "grid", key: "catalog" },
      { href: "/sell", label: "Оценить", ic: "bolt", key: "sell" },
      { href: "/catalog?fav=1", label: "Избранное", ic: "heart", key: "favs", badge: favs },
      { href: "/seller", label: "Контакты", ic: "phone", key: "seller" }
    ];
    host.innerHTML = '<nav class="tabbar" aria-label="Мобильная навигация">' +
      tabs.map(function (t) {
        var cur = key === t.key || (t.key === "favs" && key === "catalog" && location.search.indexOf("fav=1") >= 0);
        return '<a href="' + t.href + '"' + (cur ? ' class="is-current" aria-current="page"' : "") + ">" +
          icon(t.ic, 22) + "<span>" + t.label + "</span>" +
          (t.badge ? '<span class="tab-count">' + t.badge + "</span>" : "") +
          "</a>";
      }).join("") + "</nav>";
  }

  function renderFooter(shop) {
    var host = $("[data-footer]");
    if (!host) return;
    var name = shop ? shop.name : "I'PORT";
    var city = shop && shop.city ? shop.city : "";
    host.innerHTML =
      '<footer class="footer"><div class="container">' +
        '<div class="footer-grid">' +
          "<div>" +
            '<a class="logo" href="/"><span class="logo-mark" aria-hidden="true">' + esc(name.slice(0, 1)) + "</span><span>" + esc(name) + "</span></a>" +
            '<p class="muted" style="margin-top:12px;font-size:14px;max-width:280px">' + esc(shop && shop.tagline ? shop.tagline : "iPhone с проверкой и гарантией") + (city ? " · " + esc(city) : "") + "</p>" +
          "</div>" +
          "<div><h4>Покупателю</h4>" +
            '<a href="/catalog">Каталог</a><a href="/pick">Умный подбор</a><a href="/tradein">Обмен с доплатой</a></div>' +
          "<div><h4>Продать</h4>" +
            '<a href="/sell">Калькулятор выкупа</a><a href="/seller">Условия выкупа</a><a href="/seller#reviews">Отзывы</a></div>' +
          "<div><h4>Связь</h4>" +
            (shop && shop.telegram ? '<a href="https://t.me/' + esc(shop.telegram) + '" target="_blank" rel="noopener">Telegram</a>' : "") +
            (shop && shop.avitoUrl ? '<a href="' + esc(shop.avitoUrl) + '" target="_blank" rel="noopener">Авито</a>' : "") +
            (shop && shop.phone ? '<a href="tel:' + esc(shop.phone.replace(/[^\d+]/g, "")) + '">' + esc(shop.phone) + "</a>" : "") +
            '<a href="/privacy">Персональные данные</a>' +
          "</div>" +
        "</div>" +
        '<div class="footer-bottom">' +
          "<span>© " + new Date().getFullYear() + " " + esc(name) + ". Цены и наличие уточняйте в переписке.</span>" +
          "<span>Фотографии товаров могут быть демонстрационными. Не является публичной офертой.</span>" +
        "</div>" +
      "</div></footer>";
  }

  /* ---------- Брендирование ---------- */

  function applyBrand(shop) {
    if (!shop) return;
    var root = document.documentElement;
    if (shop.accent) root.style.setProperty("--accent", shop.accent);
    if (shop.accent2) root.style.setProperty("--accent-2", shop.accent2);
    if (shop.name) document.title = document.title.replace(/^I'PORT/, shop.name);
  }

  /* ---------- Загрузка фото с телефона (сжатие) ---------- */

  function compressImage(file, maxSide, quality) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) return reject(new Error("Это не изображение"));
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var scale = Math.min(1, (maxSide || 1600) / Math.max(img.width, img.height));
          var w = Math.round(img.width * scale);
          var h = Math.round(img.height * scale);
          var canvas = document.createElement("canvas");
          canvas.width = w; canvas.height = h;
          var ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL("image/jpeg", quality || 0.82));
        };
        img.onerror = function () { reject(new Error("Не удалось прочитать изображение")); };
        img.src = reader.result;
      };
      reader.onerror = function () { reject(new Error("Ошибка чтения файла")); };
      reader.readAsDataURL(file);
    });
  }

  /* ---------- Инициализация ---------- */

  var shopData = null;

  function boot() {
    return api("/api/shop").then(function (data) {
      shopData = data;
      applyBrand(data.shop);
      renderHeader(data.shop);
      renderTabbar();
      renderFooter(data.shop);
      initReveal();
      return data;
    }).catch(function (e) {
      console.error("[iport] boot", e);
      return null;
    });
  }

  IPORT.$ = $; IPORT.$$ = $$; IPORT.esc = esc; IPORT.money = money; IPORT.num = num;
  IPORT.api = api; IPORT.icon = icon; IPORT.toast = toast; IPORT.debounce = debounce; IPORT.qs = qs;
  IPORT.isFav = isFav; IPORT.toggleFav = toggleFav; IPORT.isCmp = isCmp; IPORT.toggleCmp = toggleCmp;
  IPORT.compressImage = compressImage; IPORT.boot = boot; IPORT.initReveal = initReveal;
  IPORT.getShop = function () { return shopData; };
  IPORT.readList = readList;

  if (document.readyState !== "loading") {
    if (document.body) boot();
  } else {
    document.addEventListener("DOMContentLoaded", boot);
  }

  /* ---------- PWA ---------- */

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("/sw.js").catch(function () {});
    });
  }
})();
