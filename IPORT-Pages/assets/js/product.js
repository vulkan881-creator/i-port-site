/* ============================================================
   I'PORT — страница устройства
   ============================================================ */

(function () {
  "use strict";

  var IPORT = window.IPORT;
  var $ = IPORT.$, $$ = IPORT.$$, esc = IPORT.esc, money = IPORT.money, icon = IPORT.icon;

  var STATUS_BADGE = {
    in_stock: '<span class="badge badge--ok">В наличии</span>',
    reserved: '<span class="badge badge--warn">В резерве</span>',
    expected: '<span class="badge badge--dim">Ожидается</span>',
    on_order: '<span class="badge badge--purple">Под заказ</span>',
    sold: '<span class="badge badge--dim">Продан</span>'
  };

  var CHECK_LABEL = { ok: "Проверено", warn: "Есть замечания", unchecked: "Не проверено" };

  function slugFromUrl() {
    var m = /^\/t\/([a-z0-9\-]+)$/i.exec(location.pathname);
    if (m) return m[1];
    return IPORT.qs("slug") || "";
  }

  function render(item, shop) {
    var page = $("#productPage");
    var crumb = $("#crumb");
    crumb.textContent = item.model + " " + item.storage + " ГБ";

    var photos = item.photos.length ? item.photos : [{ url: "", alt: item.model }];
    var mainPhoto = photos[0].url
      ? '<img id="mainPhoto" src="' + esc(photos[0].url) + '" alt="' + esc(item.model + " " + item.storage + " ГБ, " + item.colorLabel) + '">'
      : '<div class="placeholder">нет фото</div>';

    var thumbs = photos.length > 1
      ? '<div class="gallery__thumbs" id="thumbs">' + photos.map(function (p, i) {
          return '<button class="gallery__thumb' + (i === 0 ? " is-active" : "") + '" type="button" data-idx="' + i + '" aria-label="Фото ' + (i + 1) + '"><img src="' + esc(p.url) + '" alt=""></button>';
        }).join("") + "</div>"
      : "";

    var specs = [
      ["Модель", item.model],
      ["Память", item.storage + " ГБ"],
      ["Цвет", item.colorLabel],
      ["Состояние", item.conditionLabel],
      ["Аккумулятор", item.battery ? item.battery + "%" : "—"],
      ["Тип SIM", item.simLabel || "—"],
      ["Гарантия", item.warrantyDays ? item.warrantyDays + " дн." : "—"],
      ["Ремонты", item.hasRepairs ? "Были" : "Не было"]
    ];
    if (item.modelInfo) {
      specs.push(["Год", item.modelInfo.year]);
      specs.push(["Экран", item.modelInfo.screen]);
      specs.push(["Чип", item.modelInfo.chip]);
      specs.push(["Камера", item.modelInfo.camera]);
    }

    var tgShare = "https://t.me/share/url?url=" + encodeURIComponent(new URL("./product.html?slug=", location.href).href + item.slug) +
      "&text=" + encodeURIComponent(item.model + " " + item.storage + " ГБ, " + item.colorLabel + " — " + money(item.price));

    page.innerHTML =
      "<div>" +
        '<div class="gallery">' +
          '<div class="gallery__main" id="galleryMain">' + mainPhoto + "</div>" +
          thumbs +
        "</div>" +
      "</div>" +

      '<div class="buy-box">' +
        '<div class="row" style="gap:8px">' + (STATUS_BADGE[item.status] || "") +
          (item.isDemo ? '<span class="badge badge--dim">Демо-данные</span>' : "") +
          (item.warrantyDays ? '<span class="badge badge--dim">Гарантия ' + item.warrantyDays + " дн.</span>" : "") +
        "</div>" +
        '<h1 class="h2" style="font-size:clamp(1.6rem,3.2vw,2.2rem)">' + esc(item.model) + " " + item.storage + " ГБ</h1>" +
        '<p class="muted">' + esc(item.colorLabel) + " · " + esc(item.conditionLabel) + (item.battery ? " · АКБ " + item.battery + "%" : "") + "</p>" +
        '<div class="price-row"><span class="price-now">' + money(item.price) + "</span></div>" +

        '<div class="row" style="gap:10px">' +
          (item.status === "in_stock" || item.status === "reserved"
            ? '<button class="btn btn--primary btn--lg" type="button" id="buyBtn" style="flex:1">Купить</button>'
            : '<button class="btn btn--primary btn--lg" type="button" id="buyBtn" style="flex:1">Уточнить наличие</button>') +
          '<a class="btn btn--accent2 btn--lg" href="./tradein.html?to=' + esc(item.slug) + '">Обменять</a>' +
        "</div>" +
        '<div class="row" style="gap:8px">' +
          '<button class="icon-btn js-fav" type="button" data-fav="' + esc(item.slug) + '" aria-label="В избранное">' + icon(IPORT.isFav(item.slug) ? "heartFill" : "heart", 18) + "</button>" +
          '<a class="btn btn--ghost btn--sm" href="' + esc(tgShare) + '" target="_blank" rel="noopener">' + icon("telegram", 16) + " Поделиться в Telegram</a>" +
          '<button class="btn btn--ghost btn--sm" type="button" id="copyLink">' + icon("copy", 16) + " Копировать ссылку</button>" +
        "</div>" +

        '<div class="specs-grid">' + specs.map(function (s) {
          return '<div class="spec"><div class="spec__k">' + esc(s[0]) + '</div><div class="spec__v">' + esc(String(s[1])) + "</div></div>";
        }).join("") + "</div>" +

        (item.description ? '<div class="card"><h2 class="h3" style="font-size:1.05rem;margin-bottom:8px">Описание</h2><p class="muted" style="font-size:14.5px;white-space:pre-line">' + esc(item.description) + "</p></div>" : "") +
        (item.features && item.features.length
          ? '<div class="row" style="gap:8px">' + item.features.map(function (f) { return '<span class="badge">' + esc(f) + "</span>"; }).join("") + "</div>"
          : "") +
        (shop && shop.telegram
          ? '<a class="btn btn--ghost btn--block" href="https://t.me/' + esc(shop.telegram) + '" target="_blank" rel="noopener">Написать продавцу в Telegram</a>'
          : "") +
      "</div>";

    // Галерея
    var thumbsEl = $("#thumbs");
    if (thumbsEl) {
      thumbsEl.addEventListener("click", function (e) {
        var b = e.target.closest("[data-idx]");
        if (!b) return;
        var idx = parseInt(b.getAttribute("data-idx"), 10);
        var img = $("#mainPhoto");
        if (img) img.src = photos[idx].url;
        $$(".gallery__thumb").forEach(function (t, i) { t.classList.toggle("is-active", i === idx); });
      });
    }

    // Свайп фото на мобильных
    var main = $("#galleryMain");
    var startX = null;
    main.addEventListener("touchstart", function (e) { startX = e.touches[0].clientX; }, { passive: true });
    main.addEventListener("touchend", function (e) {
      if (startX == null || photos.length < 2) return;
      var dx = e.changedTouches[0].clientX - startX;
      startX = null;
      if (Math.abs(dx) < 50) return;
      var current = $$(".gallery__thumb").findIndex(function (t) { return t.classList.contains("is-active"); });
      var next = dx < 0 ? Math.min(photos.length - 1, current + 1) : Math.max(0, current - 1);
      var img = $("#mainPhoto");
      if (img) img.src = photos[next].url;
      $$(".gallery__thumb").forEach(function (t, i) { t.classList.toggle("is-active", i === next); });
    }, { passive: true });

    // Копировать ссылку
    var copyBtn = $("#copyLink");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        var url = new URL("./product.html?slug=", location.href).href + item.slug;
        (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () {
          IPORT.toast("Ссылка скопирована", "ok");
        }).catch(function () { IPORT.toast("Не удалось скопировать", "err"); });
      });
    }

    // Кнопка покупки → заявка
    var buyBtn = $("#buyBtn");
    if (buyBtn) {
      buyBtn.addEventListener("click", function () {
        openLeadModal(item, shop);
      });
    }

    // Паспорт
    var pp = $("#passport");
    $("#passportSection").hidden = false;
    pp.innerHTML = item.checks.map(function (c) {
      return '<div class="passport__item">' +
        '<span class="passport__dot passport__dot--' + esc(c.status) + '" aria-hidden="true"></span>' +
        "<div><div class=\"passport__label\">" + esc(c.label) + "</div>" +
        '<div class="passport__status">' + esc(CHECK_LABEL[c.status] || c.status) + "</div>" +
        (c.note ? '<div class="passport__note">' + esc(c.note) + "</div>" : "") +
        "</div></div>";
    }).join("");

    loadRelated(item);
  }

  function openLeadModal(item, shop) {
    var existing = document.getElementById("leadModal");
    if (existing) existing.remove();

    var wrap = document.createElement("div");
    wrap.className = "modal-backdrop";
    wrap.id = "leadModal";
    wrap.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true" aria-label="Заявка на устройство">' +
        '<div class="modal__head">' +
          '<div><h2 class="h3">Оставить заявку</h2>' +
          '<p class="muted" style="font-size:13.5px;margin-top:4px">' + esc(item.model + " " + item.storage + " ГБ, " + item.colorLabel) + " — " + money(item.price) + "</p></div>" +
          '<button class="icon-btn" type="button" data-close aria-label="Закрыть">✕</button>' +
        "</div>" +
        '<form class="stack gap-sm" id="leadForm" novalidate>' +
          '<div class="field"><label for="lfName">Имя</label><input class="input" id="lfName" name="name" autocomplete="name" placeholder="Как к вам обращаться"></div>' +
          '<div class="field"><label for="lfContact">Телефон, @username или e-mail *</label><input class="input" id="lfContact" name="contact" required autocomplete="tel" placeholder="+7 999 000-00-00"></div>' +
          '<div class="field"><label for="lfComment">Комментарий</label><textarea class="textarea" id="lfComment" name="comment" placeholder="Когда удобно встретиться, вопросы по устройству"></textarea></div>' +
          '<input type="hidden" name="website" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true">' +
          '<label class="row" style="gap:8px;font-size:13px;align-items:flex-start">' +
            '<input type="checkbox" id="lfConsent" required style="margin-top:3px">' +
            '<span class="muted">Согласен на обработку персональных данных для ответа на заявку. <a href="./privacy.html" style="text-decoration:underline">Политика</a></span>' +
          "</label>" +
          '<button class="btn btn--primary btn--block" type="submit" id="lfSubmit">Отправить заявку</button>' +
          '<p class="muted" id="lfStatus" style="font-size:13px" role="status"></p>' +
        "</form>" +
      "</div>";
    document.body.appendChild(wrap);
    requestAnimationFrame(function () { wrap.classList.add("is-open"); });

    function close() {
      wrap.classList.remove("is-open");
      setTimeout(function () { wrap.remove(); }, 220);
    }
    wrap.addEventListener("click", function (e) {
      if (e.target === wrap || e.target.closest("[data-close]")) close();
    });
    document.addEventListener("keydown", function onEsc(e) {
      if (e.key === "Escape") { close(); document.removeEventListener("keydown", onEsc); }
    });

    var form = $("#leadForm");
    var status = $("#lfStatus");
    var submit = $("#lfSubmit");
    var ts = Date.now();

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      status.textContent = "";
      var contact = form.contact.value.trim();
      if (contact.length < 3) { status.textContent = "Укажите контакт для связи."; return; }
      if (!$("#lfConsent").checked) { status.textContent = "Нужно согласие на обработку данных."; return; }
      submit.disabled = true;
      submit.textContent = "Отправляем…";
      IPORT.api("/api/leads", {
        method: "POST",
        body: {
          type: "contact",
          name: form.name.value.trim(),
          contact: contact,
          comment: form.comment.value.trim(),
          targetProductId: item.id,
          targetTitle: item.model + " " + item.storage + " ГБ, " + item.colorLabel,
          page: location.pathname,
          website: form.website.value,
          ts: ts,
          consent: true
        }
      }).then(function (res) {
        status.textContent = "Заявка принята. Номер: " + res.code;
        submit.textContent = "Отправлено";
        IPORT.toast("Заявка отправлена — продавец свяжется с вами", "ok");
        setTimeout(close, 1600);
      }).catch(function (err) {
        status.textContent = err.message;
        submit.disabled = false;
        submit.textContent = "Отправить заявку";
      });
    });
  }

  function loadRelated(item) {
    var host = $("#related");
    IPORT.api("/api/products?perPage=8&sort=price_asc&status=in_stock,reserved").then(function (data) {
      var items = data.items.filter(function (i) { return i.slug !== item.slug; }).slice(0, 4);
      if (!items.length) return;
      $("#relatedSection").hidden = false;
      host.innerHTML = items.map(function (i) { return IPORT.productCard(i, { reveal: false }); }).join("");
    }).catch(function () {});
  }

  document.addEventListener("DOMContentLoaded", function () {
    var slug = slugFromUrl();
    if (!slug) {
      $("#productPage").innerHTML = '<div class="empty-state"><p>Устройство не найдено.</p><a class="btn btn--ghost" href="./catalog.html">В каталог</a></div>';
      return;
    }
    IPORT.boot().then(function () {
      IPORT.api("/api/products/" + encodeURIComponent(slug)).then(function (data) {
        render(data.item, data.shop);
        IPORT.bindCardEvents(document);
      }).catch(function (e) {
        $("#productPage").innerHTML = '<div class="empty-state"><p>' + esc(e.message || "Устройство не найдено") + '</p><a class="btn btn--ghost" href="./catalog.html">В каталог</a></div>';
      });
    });
  });
})();
