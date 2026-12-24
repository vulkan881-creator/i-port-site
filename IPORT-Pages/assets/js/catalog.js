/* ============================================================
   I'PORT — каталог: фильтры, сортировка, пагинация
   ============================================================ */

(function () {
  "use strict";

  var IPORT = window.IPORT;
  var $ = IPORT.$, $$ = IPORT.$$, esc = IPORT.esc;

  var state = {
    model: [], storage: [], color: [], condition: [], sim: [],
    priceMin: "", priceMax: "", batteryMin: "", noRepairs: false, warranty: false,
    sort: "new", page: 1, favOnly: false
  };
  var meta = null;
  var grid = $("#grid"), countEl = $("#count"), pager = $("#pager");

  /* ---------- Чтение/запись URL ---------- */

  function readUrl() {
    var p = new URLSearchParams(location.search);
    ["model", "storage", "color", "condition", "sim"].forEach(function (k) {
      var v = p.get(k);
      state[k] = v ? v.split(",").filter(Boolean) : [];
    });
    state.priceMin = p.get("priceMin") || "";
    state.priceMax = p.get("priceMax") || "";
    state.batteryMin = p.get("batteryMin") || "";
    state.noRepairs = p.get("noRepairs") === "1";
    state.warranty = p.get("warranty") === "1";
    state.sort = p.get("sort") || "new";
    state.page = Math.max(1, parseInt(p.get("page") || "1", 10));
    state.favOnly = p.get("fav") === "1";
  }

  function writeUrl() {
    var p = new URLSearchParams();
    ["model", "storage", "color", "condition", "sim"].forEach(function (k) {
      if (state[k].length) p.set(k, state[k].join(","));
    });
    if (state.priceMin) p.set("priceMin", state.priceMin);
    if (state.priceMax) p.set("priceMax", state.priceMax);
    if (state.batteryMin) p.set("batteryMin", state.batteryMin);
    if (state.noRepairs) p.set("noRepairs", "1");
    if (state.warranty) p.set("warranty", "1");
    if (state.sort !== "new") p.set("sort", state.sort);
    if (state.page > 1) p.set("page", String(state.page));
    if (state.favOnly) p.set("fav", "1");
    var qs = p.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : ""));
  }

  /* ---------- Построение фильтров ---------- */

  function group(title, key, items, isMulti) {
    return '<div class="filters__group"><div class="filters__title">' + esc(title) + '</div>' +
      '<div class="filter-list">' + items.map(function (it) {
        var active = isMulti ? state[key].indexOf(it.value) >= 0 : state[key] === it.value;
        return '<button type="button" class="chip' + (active ? " is-active" : "") + '" data-filter="' + key + '" data-value="' + esc(it.value) + '" aria-pressed="' + active + '">' + esc(it.label) + "</button>";
      }).join("") + "</div></div>";
  }

  function renderFilters(host) {
    if (!host || !meta) return;
    var models = meta.models.map(function (m) { return { value: m.id, label: m.name }; });
    var storages = [];
    meta.models.forEach(function (m) { (m.storages || []).forEach(function (s) { if (storages.indexOf(s) < 0) storages.push(s); }); });
    storages.sort(function (a, b) { return a - b; });
    var colors = Object.keys(meta.colorLabels).map(function (k) { return { value: k, label: meta.colorLabels[k] }; });
    var conditions = Object.keys(meta.conditions).map(function (k) { return { value: k, label: meta.conditions[k] }; });
    var sims = Object.keys(meta.simTypes).map(function (k) { return { value: k, label: meta.simTypes[k] }; });

    host.innerHTML =
      group("Модель", "model", models, true) +
      group("Память", "storage", storages.map(function (s) { return { value: String(s), label: s + " ГБ" }; }), true) +
      '<div class="filters__group"><div class="filters__title">Цена, ₽</div>' +
        '<div class="range-row">' +
          '<div class="field"><label class="sr-only" for="pmin-' + host.id + '">Цена от</label><input class="input" id="pmin-' + host.id + '" type="number" inputmode="numeric" placeholder="от" value="' + esc(state.priceMin) + '" data-range="priceMin" min="0" step="500"></div>' +
          '<div class="field"><label class="sr-only" for="pmax-' + host.id + '">Цена до</label><input class="input" id="pmax-' + host.id + '" type="number" inputmode="numeric" placeholder="до" value="' + esc(state.priceMax) + '" data-range="priceMax" min="0" step="500"></div>' +
        "</div></div>" +
      group("Состояние", "condition", conditions, true) +
      '<div class="filters__group"><div class="filters__title">Аккумулятор</div>' +
        '<select class="select" data-range="batteryMin" aria-label="Минимальная ёмкость аккумулятора">' +
          '<option value="">Любой</option>' +
          [80, 85, 90, 95].map(function (v) {
            return '<option value="' + v + '"' + (String(state.batteryMin) === String(v) ? " selected" : "") + ">от " + v + "%</option>";
          }).join("") +
        "</select></div>" +
      group("Тип SIM", "sim", sims, true) +
      group("Цвет", "color", colors, true) +
      '<div class="filters__group"><div class="filters__title">Дополнительно</div><div class="filter-list">' +
        '<button type="button" class="chip' + (state.noRepairs ? " is-active" : "") + '" data-toggle="noRepairs" aria-pressed="' + state.noRepairs + '">Без ремонтов</button>' +
        '<button type="button" class="chip' + (state.warranty ? " is-active" : "") + '" data-toggle="warranty" aria-pressed="' + state.warranty + '">С гарантией</button>' +
      "</div></div>" +
      '<div class="filters__group"><button class="btn btn--ghost btn--sm btn--block" type="button" data-reset>Сбросить фильтры</button></div>';
  }

  /* ---------- Загрузка ---------- */

  function params() {
    var p = new URLSearchParams();
    ["model", "storage", "color", "condition", "sim"].forEach(function (k) {
      if (state[k].length) p.set(k, state[k].join(","));
    });
    if (state.priceMin) p.set("priceMin", state.priceMin);
    if (state.priceMax) p.set("priceMax", state.priceMax);
    if (state.batteryMin) p.set("batteryMin", state.batteryMin);
    if (state.noRepairs) p.set("noRepairs", "1");
    if (state.warranty) p.set("warranty", "1");
    p.set("sort", state.sort);
    p.set("page", String(state.page));
    p.set("perPage", "12");
    return p.toString();
  }

  function load() {
    writeUrl();
    renderFilters($("#filtersDesktop"));
    renderFilters($("#filtersMobile"));
    grid.innerHTML = '<div class="skeleton" style="height:340px"></div><div class="skeleton" style="height:340px"></div><div class="skeleton" style="height:340px"></div>';
    IPORT.api("/api/products?" + params()).then(function (data) {
      var items = data.items;
      if (state.favOnly) {
        var favs = IPORT.readList("iport:favs");
        items = items.filter(function (i) { return favs.indexOf(i.slug) >= 0; });
      }
      countEl.innerHTML = state.favOnly
        ? "Избранное: <b>" + items.length + "</b>"
        : "Найдено устройств: <b>" + data.total + "</b>";

      if (!items.length) {
        grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1">' +
          '<p>' + (state.favOnly ? "В избранном пока пусто." : "По этим фильтрам ничего нет.") + "</p>" +
          '<button class="btn btn--ghost" type="button" data-reset>Сбросить фильтры</button></div>';
        pager.innerHTML = "";
        return;
      }
      grid.innerHTML = items.map(function (it) { return IPORT.productCard(it); }).join("");
      IPORT.initReveal();
      renderPager(data);
    }).catch(function (e) {
      grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><p>Не удалось загрузить каталог: ' + esc(e.message) + "</p></div>";
    });
  }

  function renderPager(data) {
    if (data.pages <= 1) { pager.innerHTML = ""; return; }
    var html = "";
    if (data.page > 1) html += '<button class="btn btn--ghost btn--sm" data-page="' + (data.page - 1) + '">← Назад</button>';
    html += '<span class="muted" style="font-size:14px">Страница ' + data.page + " из " + data.pages + "</span>";
    if (data.page < data.pages) html += '<button class="btn btn--ghost btn--sm" data-page="' + (data.page + 1) + '">Далее →</button>';
    pager.innerHTML = html;
  }

  /* ---------- Обработчики ---------- */

  function toggle(arr, value) {
    var i = arr.indexOf(value);
    if (i >= 0) arr.splice(i, 1); else arr.push(value);
  }

  function bind() {
    document.addEventListener("click", function (e) {
      var chip = e.target.closest("[data-filter]");
      if (chip) {
        var key = chip.getAttribute("data-filter");
        toggle(state[key], chip.getAttribute("data-value"));
        state.page = 1;
        load();
        return;
      }
      var tog = e.target.closest("[data-toggle]");
      if (tog) {
        var k = tog.getAttribute("data-toggle");
        state[k] = !state[k];
        state.page = 1;
        load();
        return;
      }
      if (e.target.closest("[data-reset]")) {
        state.model = []; state.storage = []; state.color = []; state.condition = []; state.sim = [];
        state.priceMin = ""; state.priceMax = ""; state.batteryMin = "";
        state.noRepairs = false; state.warranty = false; state.page = 1; state.favOnly = false;
        load();
        return;
      }
      var pageBtn = e.target.closest("[data-page]");
      if (pageBtn) {
        state.page = parseInt(pageBtn.getAttribute("data-page"), 10);
        load();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });

    document.addEventListener("input", function (e) {
      var r = e.target.closest("[data-range]");
      if (!r) return;
      state[r.getAttribute("data-range")] = r.value;
      state.page = 1;
      debounced();
    });

    document.addEventListener("change", function (e) {
      var r = e.target.closest("[data-range]");
      if (r && r.tagName === "SELECT") {
        state[r.getAttribute("data-range")] = r.value;
        state.page = 1;
        load();
      }
    });

    var sortSel = $("#sortSelect");
    sortSel.value = state.sort;
    sortSel.addEventListener("change", function () {
      state.sort = sortSel.value;
      state.page = 1;
      load();
    });

    // Мобильная панель
    var sheet = $("#filtersSheet"), backdrop = $("#sheetBackdrop");
    function openSheet() {
      renderFilters($("#filtersMobile"));
      sheet.classList.add("is-open");
      backdrop.classList.add("is-open");
      document.body.style.overflow = "hidden";
    }
    function closeSheet() {
      sheet.classList.remove("is-open");
      backdrop.classList.remove("is-open");
      document.body.style.overflow = "";
    }
    $("#openFilters").addEventListener("click", openSheet);
    $("#closeFilters").addEventListener("click", closeSheet);
    backdrop.addEventListener("click", closeSheet);
    $("#applyFiltersMobile").addEventListener("click", function () { closeSheet(); load(); });
    $("#resetFiltersMobile").addEventListener("click", function () {
      state.model = []; state.storage = []; state.color = []; state.condition = []; state.sim = [];
      state.priceMin = ""; state.priceMax = ""; state.batteryMin = "";
      state.noRepairs = false; state.warranty = false; state.page = 1;
      load();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && sheet.classList.contains("is-open")) closeSheet();
    });
  }

  var debounced = IPORT.debounce(function () { load(); }, 420);

  document.addEventListener("DOMContentLoaded", function () {
    readUrl();
    IPORT.boot().then(function (data) {
      if (!data) return;
      meta = data;
      bind();
      load();
      IPORT.bindCardEvents(document);
    });
    document.addEventListener("iport:store", function () {
      if (state.favOnly) load();
    });
  });
})();
