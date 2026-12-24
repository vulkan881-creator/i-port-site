/* ============================================================
   I'PORT — страница продавца
   ============================================================ */

(function () {
  "use strict";

  var IPORT = window.IPORT;
  var $ = IPORT.$, esc = IPORT.esc, icon = IPORT.icon;

  function renderSeller(shop) {
    var host = $("#sellerCard");
    host.innerHTML =
      '<div class="row" style="gap:18px;align-items:center;flex-wrap:wrap">' +
        (shop.sellerPhoto
          ? '<img class="avatar" style="width:96px;height:96px" src="' + esc(shop.sellerPhoto) + '" alt="Фото продавца">'
          : '<span class="avatar" style="width:96px;height:96px;display:grid;place-items:center;font-size:32px;font-weight:800">' + esc((shop.sellerName || "П").slice(0, 1)) + "</span>") +
        "<div style=\"flex:1;min-width:220px\">" +
          '<h1 class="h2" style="font-size:clamp(1.5rem,3vw,2.1rem)">' + esc(shop.sellerName || shop.name) + "</h1>" +
          '<p class="muted" style="margin-top:6px">' + esc(shop.city || "") + (shop.tagline ? " · " + esc(shop.tagline) : "") + "</p>" +
        "</div>" +
        '<div class="row" style="gap:8px">' +
          (shop.telegram ? '<a class="btn btn--primary" href="https://t.me/' + esc(shop.telegram) + '" target="_blank" rel="noopener">' + icon("telegram", 18) + " Telegram</a>" : "") +
          (shop.avitoUrl ? '<a class="btn btn--ghost" href="' + esc(shop.avitoUrl) + '" target="_blank" rel="noopener">Профиль на Авито</a>' : "") +
        "</div>" +
      "</div>" +
      '<p style="font-size:15.5px;line-height:1.6">' + esc(shop.sellerExperience || "Проверяю каждое устройство лично перед продажей.") + "</p>" +
      (shop.sellerVideo ? '<div class="card" style="padding:0;overflow:hidden"><iframe src="' + esc(shop.sellerVideo) + '" title="Видео о продавце" style="width:100%;aspect-ratio:16/9;border:0" loading="lazy" allowfullscreen></iframe></div>' : "");
  }

  function renderTerms(shop) {
    var host = $("#terms");
    var items = [
      { t: "Как проходит проверка", d: "Face ID, True Tone, камеры, микрофон, динамики, дисплей, аккумулятор, кнопки, зарядка, Wi-Fi, Bluetooth, корпус, история ремонтов и отсутствие блокировки активации. Результат виден в паспорте устройства до покупки." },
      { t: "Гарантия и возврат", d: shop.warrantyTerms || "Гарантия обсуждается при покупке." },
      { t: "Условия выкупа", d: shop.buyoutTerms || "Оценка предварительная, финальная — после осмотра." }
    ];
    host.innerHTML = items.map(function (i) {
      return '<article class="card card--light fade-up"><h3 class="h3">' + esc(i.t) + '</h3><p class="muted" style="margin-top:10px">' + esc(i.d) + "</p></article>";
    }).join("");
    IPORT.initReveal();
  }

  function renderReviews(items) {
    var host = $("#reviewList");
    if (!items.length) {
      host.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><p>Отзывов пока нет.</p></div>';
      return;
    }
    host.innerHTML = items.map(function (r) {
      return '<article class="card fade-up">' +
        '<div class="row between" style="margin-bottom:10px">' +
          "<b>" + esc(r.author) + "</b>" +
          '<span class="badge badge--dim">' + esc(r.source || "Отзыв") + (r.isDemo ? " · демо" : "") + "</span>" +
        "</div>" +
        '<p class="muted">' + esc(r.text) + "</p>" +
        (r.date ? '<p class="dim" style="font-size:12.5px;margin-top:10px">' + esc(r.date) + "</p>" : "") +
      "</article>";
    }).join("");
    IPORT.initReveal();
  }

  function renderContacts(shop) {
    $("#meetPlace").textContent = shop.meetPlace || "Место встречи уточняется в переписке.";
    var btns = [];
    if (shop.telegram) btns.push('<a class="btn btn--primary" href="https://t.me/' + esc(shop.telegram) + '" target="_blank" rel="noopener">Написать в Telegram</a>');
    if (shop.phone) btns.push('<a class="btn btn--ghost" href="tel:' + esc(shop.phone.replace(/[^\d+]/g, "")) + '">' + esc(shop.phone) + "</a>");
    if (shop.avitoUrl) btns.push('<a class="btn btn--ghost" href="' + esc(shop.avitoUrl) + '" target="_blank" rel="noopener">Объявления на Авито</a>');
    $("#contactButtons").innerHTML = btns.join("");
  }

  document.addEventListener("DOMContentLoaded", function () {
    IPORT.boot().then(function (data) {
      if (!data) return;
      renderSeller(data.shop);
      renderTerms(data.shop);
      renderContacts(data.shop);
      return IPORT.api("/api/reviews");
    }).then(function (data) {
      if (data) renderReviews(data.items);
    }).catch(function () {});
  });
})();
