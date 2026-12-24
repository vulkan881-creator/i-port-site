/* ============================================================
   I'PORT — главная страница
   ============================================================ */

(function () {
  "use strict";

  var IPORT = window.IPORT;
  var $ = IPORT.$, $$ = IPORT.$$, esc = IPORT.esc, money = IPORT.money;

  var COLORS = [
    { key: "midnight", label: "Тёмная ночь", hex: "#2B2F36", img: "/i-port-site/assets/img/demo/14-midnight.webp" },
    { key: "starlight", label: "Сияющая звезда", hex: "#EDE6DA", img: "/i-port-site/assets/img/demo/14-starlight.webp" },
    { key: "blue", label: "Синий", hex: "#276C8C", img: "/i-port-site/assets/img/demo/14-blue.webp" },
    { key: "purple", label: "Фиолетовый", hex: "#7B6BA8", img: "/i-port-site/assets/img/demo/14-purple.webp" },
    { key: "red", label: "Красный", hex: "#B7272F", img: "/i-port-site/assets/img/demo/14-red.webp" }
  ];

  function initHero(shop) {
    var titleEl = $("#heroTitle");
    var subEl = $("#heroSubtitle");
    if (shop && shop.heroTitle) {
      var parts = shop.heroTitle.split("\n");
      titleEl.innerHTML = esc(parts[0] || "") + (parts[1] ? '<br><span class="accent-line">' + esc(parts[1]) + "</span>" : "");
    }
    if (shop && shop.heroSubtitle) subEl.textContent = shop.heroSubtitle;

    var wrap = $("#heroColors");
    var img = $("#heroPhoneImg");
    var nameEl = $("#heroColorName");
    var phone = $("#heroPhone");
    var glow = $("#heroGlow");
    if (!wrap) return;

    wrap.innerHTML = COLORS.map(function (c, i) {
      return '<button class="swatch' + (i === 0 ? " is-active" : "") + '" type="button" style="background:' + c.hex + '" ' +
        'data-color="' + c.key + '" aria-label="' + esc(c.label) + '" aria-pressed="' + (i === 0) + '"></button>';
    }).join("");

    function setColor(key) {
      var c = COLORS.filter(function (x) { return x.key === key; })[0];
      if (!c) return;
      phone.classList.add("is-switching");
      setTimeout(function () {
        img.src = c.img;
        img.alt = "iPhone 14, цвет " + c.label;
        phone.classList.remove("is-switching");
      }, 180);
      nameEl.textContent = c.label;
      $$(".swatch", wrap).forEach(function (b) {
        var on = b.getAttribute("data-color") === key;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      if (glow) {
        glow.style.background = "radial-gradient(circle, " + hexToRgba(c.hex, 0.3) + ", transparent 68%)";
      }
    }

    function hexToRgba(hex, a) {
      var h = hex.replace("#", "");
      var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
      return "rgba(" + r + "," + g + "," + b + "," + a + ")";
    }

    wrap.addEventListener("click", function (e) {
      var btn = e.target.closest(".swatch");
      if (btn) setColor(btn.getAttribute("data-color"));
    });

    // Параллакс + наклон устройства
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var fine = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!reduced && fine) {
      var frame = null, tx = 0, ty = 0;
      function apply() {
        frame = null;
        phone.style.transform = "translate3d(" + (tx * 10).toFixed(1) + "px," + (ty * 8).toFixed(1) + "px,0) " +
          "rotateY(" + (tx * 4).toFixed(2) + "deg) rotateX(" + (-ty * 3).toFixed(2) + "deg)";
      }
      window.addEventListener("pointermove", function (e) {
        var r = phone.getBoundingClientRect();
        var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        tx = Math.max(-1, Math.min(1, (e.clientX - cx) / (window.innerWidth * 0.6)));
        ty = Math.max(-1, Math.min(1, (e.clientY - cy) / (window.innerHeight * 0.6)));
        if (!frame) frame = requestAnimationFrame(apply);
      }, { passive: true });
    }
  }

  function initCounts(stats) {
    if (!stats) return;
    var map = { inStock: stats.inStock, models: stats.models, minPrice: stats.minPrice };
    $$("[data-count]").forEach(function (el) {
      var k = el.getAttribute("data-count");
      var v = map[k];
      if (v == null) { el.textContent = "—"; return; }
      el.textContent = k === "minPrice" ? money(v) : IPORT.num(v);
    });
  }

  function initProducts() {
    var host = $("#homeProducts");
    if (!host) return;
    host.innerHTML = '<div class="skeleton" style="height:320px"></div><div class="skeleton" style="height:320px"></div><div class="skeleton" style="height:320px"></div><div class="skeleton" style="height:320px"></div>';
    IPORT.api("/api/products?perPage=4&sort=new&status=in_stock,reserved").then(function (data) {
      if (!data.items.length) {
        host.innerHTML = '<div class="empty-state"><p>Пока нет устройств в наличии.</p><a class="btn btn--ghost" href="/catalog">Открыть каталог</a></div>';
        return;
      }
      host.innerHTML = data.items.map(function (it) { return IPORT.productCard(it); }).join("");
      IPORT.initReveal();
    }).catch(function () {
      host.innerHTML = '<div class="empty-state"><p>Не удалось загрузить каталог.</p></div>';
    });
  }

  function initSeller(shop) {
    var host = $("#sellerPreview");
    if (!host || !shop) return;
    host.innerHTML =
      '<article class="card card--light">' +
        '<div class="row" style="gap:16px;align-items:center">' +
          (shop.sellerPhoto
            ? '<img class="avatar" src="' + esc(shop.sellerPhoto) + '" alt="Фото продавца">'
            : '<span class="avatar" style="display:grid;place-items:center;font-weight:800">' + esc((shop.sellerName || "П").slice(0, 1)) + "</span>") +
          "<div>" +
            '<h3 class="h3">' + esc(shop.sellerName || "Продавец") + "</h3>" +
            '<p class="muted" style="font-size:14px">' + esc(shop.city || "") + "</p>" +
          "</div>" +
        "</div>" +
        '<p class="muted" style="margin-top:14px">' + esc(shop.sellerExperience || "Проверяю каждое устройство лично перед продажей.") + "</p>" +
        '<div class="row" style="margin-top:16px">' +
          '<a class="btn btn--primary btn--sm" href="/seller">Подробнее</a>' +
          (shop.telegram ? '<a class="btn btn--light btn--sm" href="https://t.me/' + esc(shop.telegram) + '" target="_blank" rel="noopener">Telegram</a>' : "") +
        "</div>" +
      "</article>" +
      '<article class="card card--light">' +
        "<h3 class=\"h3\">Условия</h3>" +
        '<dl style="margin:14px 0 0;display:grid;gap:10px">' +
          "<div><dt class=\"muted\" style=\"font-size:12.5px;text-transform:uppercase;letter-spacing:.06em\">Гарантия</dt><dd style=\"margin:2px 0 0\">" + esc(shop.warrantyTerms || "Гарантия обсуждается при покупке.") + "</dd></div>" +
          "<div><dt class=\"muted\" style=\"font-size:12.5px;text-transform:uppercase;letter-spacing:.06em\">Выкуп</dt><dd style=\"margin:2px 0 0\">" + esc(shop.buyoutTerms || "Оценка предварительная, финальная — после осмотра.") + "</dd></div>" +
        "</dl>" +
      "</article>";
  }

  var FAQ = [
    ["Почему цена на сайте отличается от финальной?",
     "Цена в карточке — актуальная на момент публикации. Финальная стоимость фиксируется в переписке или на встрече, если вы обсуждаете торг."],
    ["Что такое паспорт проверки?",
     "Это список из 14 пунктов: Face ID, True Tone, камеры, микрофон, динамики, дисплей, аккумулятор, кнопки, зарядка, Wi-Fi, Bluetooth, корпус, история ремонтов и отсутствие блокировки активации. Продавец отмечает статус по каждому пункту."],
    ["Вы показываете IMEI?",
     "Нет. В карточке видны только последние 4 цифры IMEI и серийного номера — этого достаточно, чтобы сверить устройство на встрече, но недостаточно, чтобы им воспользоваться удалённо."],
    ["Как работает выкуп?",
     "Вы заполняете калькулятор, прикладываете фото и оставляете контакт. Продавец связывается, подтверждает оценку после осмотра и вы получаете деньги."],
    ["Можно обменять свой телефон на другой?",
     "Да. В разделе «Обмен» вы выбираете устройство из каталога, а калькулятор считает разницу — сколько доплатить."]
  ];

  function initFaq() {
    var host = $("#faq");
    if (!host) return;
    host.innerHTML = FAQ.map(function (item, i) {
      return '<details class="card" style="padding:18px 20px">' +
        '<summary style="cursor:pointer;font-weight:700;font-size:16px;list-style:none;display:flex;justify-content:space-between;gap:14px;align-items:center">' +
          esc(item[0]) + '<span class="muted" aria-hidden="true">+</span></summary>' +
        '<p class="muted" style="margin-top:10px">' + esc(item[1]) + "</p></details>";
    }).join("");
  }

  document.addEventListener("DOMContentLoaded", function () {
    initFaq();
    IPORT.boot().then(function (data) {
      if (!data) return;
      initHero(data.shop);
      initCounts(data.stats);
      initSeller(data.shop);
      initProducts();
    });
  });
})();
