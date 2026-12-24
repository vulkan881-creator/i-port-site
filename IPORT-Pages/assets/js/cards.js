/* ============================================================
   I'PORT — карточка товара (общая для главной и каталога)
   ============================================================ */

(function () {
  "use strict";

  var IPORT = window.IPORT;
  var esc = IPORT.esc, money = IPORT.money, icon = IPORT.icon;

  function statusBadge(item) {
    if (item.status === "in_stock") return '<span class="badge badge--ok">В наличии</span>';
    if (item.status === "reserved") return '<span class="badge badge--warn">В резерве</span>';
    if (item.status === "expected") return '<span class="badge badge--dim">Ожидается</span>';
    if (item.status === "on_order") return '<span class="badge badge--purple">Под заказ</span>';
    if (item.status === "sold") return '<span class="badge badge--dim">Продан</span>';
    return "";
  }

  function card(item, opts) {
    opts = opts || {};
    var fav = IPORT.isFav(item.slug);
    var cmp = IPORT.isCmp(item.slug);
    var title = item.model + " " + item.storage + " ГБ";
    var sub = [item.colorLabel, item.conditionLabel, item.battery ? "АКБ " + item.battery + "%" : ""].filter(Boolean).join(" · ");
    var media = item.photo
      ? '<img src="' + esc(item.photo) + '" alt="' + esc(title + ", " + item.colorLabel) + '" loading="lazy" decoding="async">'
      : '<span class="placeholder">нет фото</span>';

    return (
      '<article class="product-card' + (opts.reveal === false ? "" : " fade-up") + '" data-slug="' + esc(item.slug) + '">' +
        '<a class="product-card__media" href="./product.html?slug=' + esc(item.slug) + '" aria-label="' + esc(title) + '">' +
          media +
          '<span class="product-card__badges">' + statusBadge(item) +
            (item.warrantyDays ? '<span class="badge badge--dim">Гарантия ' + item.warrantyDays + " дн.</span>" : "") +
            (item.isDemo ? '<span class="badge badge--dim">Демо</span>' : "") +
          "</span>" +
        "</a>" +
        '<span class="product-card__actions">' +
          '<button class="icon-btn js-fav' + (fav ? " is-active" : "") + '" type="button" aria-label="В избранное" aria-pressed="' + fav + '" data-fav="' + esc(item.slug) + '">' + icon(fav ? "heartFill" : "heart", 18) + "</button>" +
          '<button class="icon-btn js-cmp' + (cmp ? " is-active" : "") + '" type="button" aria-label="Сравнить" aria-pressed="' + cmp + '" data-cmp="' + esc(item.slug) + '">' + icon("chart", 18) + "</button>" +
        "</span>" +
        '<div class="product-card__body">' +
          '<a class="product-card__title" href="./product.html?slug=' + esc(item.slug) + '">' + esc(title) + "</a>" +
          '<span class="product-card__sub">' + esc(sub) + "</span>" +
          (item.hasRepairs ? '<span class="product-card__sub" style="color:var(--warn)">Есть ремонт</span>' : "") +
          '<span class="product-card__price">' + money(item.price) + "</span>" +
          '<div class="product-card__foot">' +
            '<a class="btn btn--primary btn--sm" href="./product.html?slug=' + esc(item.slug) + '">Подробнее</a>' +
            '<a class="btn btn--ghost btn--sm" href="./tradein.html?to=' + esc(item.slug) + '">Обмен</a>' +
          "</div>" +
        "</div>" +
      "</article>"
    );
  }

  function bindCardEvents(root) {
    (root || document).addEventListener("click", function (e) {
      var favBtn = e.target.closest("[data-fav]");
      if (favBtn) {
        e.preventDefault();
        var slug = favBtn.getAttribute("data-fav");
        var added = IPORT.toggleFav(slug);
        favBtn.classList.toggle("is-active", added);
        favBtn.setAttribute("aria-pressed", String(added));
        favBtn.innerHTML = icon(added ? "heartFill" : "heart", 18);
        IPORT.toast(added ? "Добавлено в избранное" : "Убрано из избранного", "ok");
        return;
      }
      var cmpBtn = e.target.closest("[data-cmp]");
      if (cmpBtn) {
        e.preventDefault();
        var s = cmpBtn.getAttribute("data-cmp");
        var on = IPORT.toggleCmp(s);
        cmpBtn.classList.toggle("is-active", on);
        cmpBtn.setAttribute("aria-pressed", String(on));
        IPORT.toast(on ? "Добавлено к сравнению" : "Убрано из сравнения", "ok");
      }
    });
  }

  IPORT.productCard = card;
  IPORT.bindCardEvents = bindCardEvents;

  /* Иконки в разметке: <span data-ico="shield"> */
  function hydrateIcons(root) {
    (root || document).querySelectorAll("[data-ico]").forEach(function (el) {
      if (el.dataset.icoDone) return;
      el.innerHTML = icon(el.getAttribute("data-ico"), 20);
      el.dataset.icoDone = "1";
    });
  }
  IPORT.hydrateIcons = hydrateIcons;

  document.addEventListener("DOMContentLoaded", function () { hydrateIcons(); });
  window.addEventListener("load", function () { hydrateIcons(); });
})();
