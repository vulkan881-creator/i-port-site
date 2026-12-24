/* ============================================================
   I'PORT — админка: SPA-роутер, экраны, формы
   ============================================================ */

(function () {
  "use strict";

  var IPORT = window.IPORT;
  var $ = IPORT.$, $$ = IPORT.$$, esc = IPORT.esc, money = IPORT.money, icon = IPORT.icon;
  var api = IPORT.api;

  var state = { user: null, meta: null, shop: null };

  var NAV = [
    { hash: "#/overview", label: "Панель", ic: "home" },
    { hash: "#/products", label: "Телефоны", ic: "box" },
    { hash: "#/leads", label: "Заявки", ic: "file" },
    { hash: "#/clients", label: "Клиенты", ic: "users" },
    { hash: "#/finance", label: "Финансы", ic: "wallet" },
    { hash: "#/analytics", label: "Аналитика", ic: "chart" },
    { hash: "#/tools", label: "Инструменты", ic: "sparkle" },
    { hash: "#/settings", label: "Настройки", ic: "settings" }
  ];

  var main = $("#adminMain");

  /* ---------- Утилиты ---------- */

  function h(html) { main.innerHTML = html; window.scrollTo({ top: 0, behavior: "instant" }); }
  function badge(text, cls) { return '<span class="badge ' + (cls || "badge--dim") + '">' + esc(text) + "</span>"; }
  function dt(s) {
    if (!s) return "—";
    try { return new Date(s).toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric" }); }
    catch (e) { return s; }
  }
  function dtt(s) {
    if (!s) return "—";
    try { return new Date(s).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }); }
    catch (e) { return s; }
  }
  var STATUS = { new: "Новая", work: "В работе", wait: "Ожидает ответа", meet: "Назначена встреча", deal: "Сделка состоялась", refused: "Отказ" };
  var STATUS_CLS = { new: "badge--accent", work: "badge--purple", wait: "badge--warn", meet: "badge--ok", deal: "badge--ok", refused: "badge--dim" };
  var PROD_STATUS = { in_stock: "В наличии", reserved: "В резерве", sold: "Продан", expected: "Ожидается", on_order: "Под заказ" };
  var TYPE = { vykup: "Выкуп", obmen: "Обмен", podbor: "Подбор", contact: "Обращение", restock: "Поступление" };

  /* ---------- Авторизация ---------- */

  function showLogin() {
    $("#loginScreen").hidden = false;
    $("#app").hidden = true;
  }
  function showApp() {
    $("#loginScreen").hidden = true;
    $("#app").hidden = false;
  }

  function bootAdmin() {
    return api("/api/admin/me").then(function (data) {
      state.user = data.user;
      showApp();
      $("#adminUser").textContent = data.user.email;
      return api("/api/shop");
    }).then(function (data) {
      state.meta = data;
      state.shop = data.shop;
      $("#adminShopName").textContent = data.shop.name;
      renderNav();
      route();
    }).catch(function () {
      showLogin();
    });
  }

  function renderNav() {
    var cur = (location.hash || "#/overview").split("/").slice(0, 2).join("/");
    $("#adminNav").innerHTML = NAV.map(function (n) {
      return '<a href="' + n.hash + '"' + (cur === n.hash ? ' class="is-current"' : "") + ">" + icon(n.ic, 20) + "<span>" + n.label + "</span></a>";
    }).join("");
  }

  /* ---------- Роутер ---------- */

  function route() {
    var hash = location.hash || "#/overview";
    var parts = hash.replace(/^#\/?/, "").split("/");
    var view = parts[0] || "overview";
    var arg = parts[1] || "";
    renderNav();

    if (view === "overview") return renderOverview();
    if (view === "products") {
      if (arg === "new") return renderProductForm(null);
      if (arg) return renderProductForm(arg);
      return renderProducts();
    }
    if (view === "leads") return arg ? renderLead(arg) : renderLeads();
    if (view === "clients") return renderClients();
    if (view === "finance") return renderFinance();
    if (view === "analytics") return renderAnalytics();
    if (view === "tools") return renderTools();
    if (view === "settings") return renderSettings();
    return renderOverview();
  }

  /* ---------- Панель ---------- */

  function renderOverview() {
    h('<div class="a-head"><div><div class="a-title">Панель</div><div class="a-sub">Коротко о магазине</div></div>' +
      '<a class="btn btn--primary btn--sm" href="#/products/new">+ Добавить телефон</a></div>' +
      '<div class="skeleton" style="height:120px"></div>');

    api("/api/admin/overview").then(function (d) {
      var st = d.stats, f = d.finance;
      h(
        '<div class="a-head"><div><div class="a-title">Панель</div><div class="a-sub">Коротко о магазине</div></div>' +
          '<a class="btn btn--primary btn--sm" href="#/products/new">+ Добавить телефон</a></div>' +

        '<div class="a-stats">' +
          '<div class="a-stat a-stat--accent"><div class="a-stat__k">В наличии</div><div class="a-stat__v">' + st.inStock + '</div><div class="a-stat__h">' + st.reserved + " в резерве</div></div>" +
          '<div class="a-stat"><div class="a-stat__k">Новые заявки</div><div class="a-stat__v">' + d.leads.new + '</div><div class="a-stat__h">' + d.leads.total30 + " за 30 дней</div></div>" +
          '<div class="a-stat"><div class="a-stat__k">Выручка</div><div class="a-stat__v">' + money(f.revenue) + '</div><div class="a-stat__h">' + f.soldCount + " продаж</div></div>" +
          '<div class="a-stat a-stat--ok"><div class="a-stat__k">Прибыль</div><div class="a-stat__v">' + money(f.profit) + '</div><div class="a-stat__h">склад: ' + money(f.stockCost) + "</div></div>" +
        "</div>" +

        (d.telegram.enabled ? "" : '<div class="a-note" style="margin-bottom:14px">Telegram не настроен: задайте TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID в .env, чтобы заявки приходили в чат.</div>') +

        '<div class="a-section-title">Последние заявки</div>' +
        (d.leads.recent.length ? '<div class="a-list">' + d.leads.recent.map(function (l) {
          return '<a class="a-row" href="#/leads/' + esc(l.code) + '">' +
            '<div class="a-row__main"><div class="a-row__title">' + esc((l.name || "Без имени") + " · " + (TYPE[l.type] || l.type)) + "</div>" +
            '<div class="a-row__sub">' + esc(l.model || l.contact) + " · " + dtt(l.createdAt) + "</div></div>" +
            badge(STATUS[l.status] || l.status, STATUS_CLS[l.status]) +
          "</a>";
        }).join("") + "</div>" : '<div class="a-empty">Заявок пока нет</div>') +

        '<div class="a-section-title">Быстрые действия</div>' +
        '<div class="a-list">' +
          '<a class="a-row" href="#/products/new"><div class="a-row__main"><div class="a-row__title">Добавить устройство</div><div class="a-row__sub">Форма с автозаполнением по модели</div></div>' + icon("plus", 18) + "</a>" +
          '<a class="a-row" href="#/tools"><div class="a-row__main"><div class="a-row__title">Объявление для Авито</div><div class="a-row__sub">Сгенерировать текст из карточки</div></div>' + icon("file", 18) + "</a>" +
        "</div>"
      );
    }).catch(function (e) { h('<div class="a-empty">' + esc(e.message) + "</div>"); });
  }

  /* ---------- Товары ---------- */

  function renderProducts() {
    h('<div class="a-head"><div><div class="a-title">Мои телефоны</div><div class="a-sub">Каталог и склад</div></div>' +
      '<a class="btn btn--primary btn--sm" href="#/products/new">+ Добавить</a></div>' +
      '<div class="a-toolbar"><input class="input" id="pSearch" placeholder="Поиск: модель, цвет, IMEI" inputmode="search">' +
      '<select class="select" id="pStatus"><option value="">Все статусы</option>' +
      Object.keys(PROD_STATUS).map(function (k) { return '<option value="' + k + '">' + PROD_STATUS[k] + "</option>"; }).join("") +
      "</select></div>" +
      '<div id="pList" class="a-list"><div class="skeleton" style="height:70px"></div></div>');

    var listEl = $("#pList");
    var params = "";

    function load() {
      listEl.innerHTML = '<div class="skeleton" style="height:70px"></div>';
      var q = [];
      if (params.q) q.push("q=" + encodeURIComponent(params.q));
      if (params.status) q.push("status=" + encodeURIComponent(params.status));
      api("/api/admin/products" + (q.length ? "?" + q.join("&") : "")).then(function (d) {
        if (!d.items.length) { listEl.innerHTML = '<div class="a-empty">Ничего не найдено</div>'; return; }
        listEl.innerHTML = d.items.map(function (p) {
          return '<div class="a-row" data-product="' + p.id + '">' +
            '<span class="a-thumb">' + (p.photos[0] ? '<img src="' + esc(p.photos[0].url) + '" alt="">' : "") + "</span>" +
            '<div class="a-row__main"><div class="a-row__title">' + esc(p.model + " " + p.storage + " ГБ") + "</div>" +
            '<div class="a-row__sub">' + esc(p.colorLabel) + " · " + esc(PROD_STATUS[p.status] || p.status) +
              (p.profit != null ? " · приб. " + money(p.profit) : "") + "</div></div>" +
            '<div style="text-align:right"><div class="a-row__price">' + money(p.price) + "</div>" +
            '<div class="row" style="gap:4px;justify-content:flex-end;margin-top:6px">' +
              '<button class="icon-btn" type="button" data-act="dup" data-id="' + p.id + '" aria-label="Дублировать" style="width:32px;height:32px">' + icon("copy", 15) + "</button>" +
              '<button class="icon-btn" type="button" data-act="del" data-id="' + p.id + '" aria-label="Удалить" style="width:32px;height:32px">' + icon("trash", 15) + "</button>" +
            "</div></div>" +
          "</div>";
        }).join("");
      }).catch(function (e) { listEl.innerHTML = '<div class="a-empty">' + esc(e.message) + "</div>"; });
    }

    $("#pSearch").addEventListener("input", IPORT.debounce(function (e) { params.q = e.target.value.trim(); load(); }, 300));
    $("#pStatus").addEventListener("change", function (e) { params.status = e.target.value; load(); });

    listEl.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-act]");
      if (btn) {
        e.preventDefault(); e.stopPropagation();
        var id = btn.getAttribute("data-id");
        if (btn.getAttribute("data-act") === "del") {
          if (!confirm("Удалить устройство и его фотографии?")) return;
          api("/api/admin/products/" + id, { method: "DELETE" }).then(function () { IPORT.toast("Удалено", "ok"); load(); })
            .catch(function (err) { IPORT.toast(err.message, "err"); });
        } else {
          api("/api/admin/products/" + id + "/duplicate", { method: "POST" }).then(function () { IPORT.toast("Карточка продублирована", "ok"); load(); })
            .catch(function (err) { IPORT.toast(err.message, "err"); });
        }
        return;
      }
      var row = e.target.closest("[data-product]");
      if (row) location.hash = "#/products/" + row.getAttribute("data-product");
    });

    load();
  }

  /* ---------- Форма товара ---------- */

  function renderProductForm(id) {
    var isEdit = Boolean(id);
    var product = null;

    function paint() {
      var models = state.meta.models;
      var model = product ? models.filter(function (m) { return m.id === product.modelId; })[0] : null;
      var storages = model ? model.storages : [64, 128, 256, 512, 1024];
      var colors = model ? model.colors : [];
      var p = product || {
        modelId: "", storage: 128, color: "", condition: "excellent", battery: 90, price: 0,
        status: "in_stock", simType: "nano", warrantyDays: 90, hasRepairs: false, repairsNote: "",
        imeiLast4: "", serialLast4: "", description: "", features: [], purchasePrice: 0, purchaseDate: "",
        source: "", repairCost: 0, deliveryCost: 0, feeCost: 0, otherCost: 0, salePrice: null,
        photos: [], checks: state.meta.passportKeys.map(function (k) { return { key: k.key, label: k.label, status: "unchecked", note: "" }; })
      };

      h(
        '<button class="a-back" type="button" id="backBtn">← К списку</button>' +
        '<div class="a-head"><div><div class="a-title">' + (isEdit ? "Редактировать" : "Новое устройство") + "</div>" +
          '<div class="a-sub">' + (isEdit ? esc(p.model + " " + p.storage + " ГБ") : "Заполните основные поля — остальное можно позже") + "</div></div></div>" +

        '<form class="a-form" id="productForm">' +
          '<div class="a-group">' +
            '<div class="a-group__title">Устройство</div>' +
            '<div class="field"><label for="fModel">Модель *</label><select class="select" id="fModel" required>' +
              '<option value="">— выберите —</option>' +
              models.map(function (m) { return '<option value="' + m.id + '"' + (p.modelId === m.id ? " selected" : "") + ">" + esc(m.name) + "</option>"; }).join("") +
            "</select></div>" +
            '<div class="a-grid2">' +
              '<div class="field"><label for="fStorage">Память</label><select class="select" id="fStorage">' +
                storages.map(function (s) { return '<option value="' + s + '"' + (String(p.storage) === String(s) ? " selected" : "") + ">" + s + " ГБ</option>"; }).join("") +
              "</select></div>" +
              '<div class="field"><label for="fColor">Цвет</label><select class="select" id="fColor">' +
                (colors.length ? colors : Object.keys(state.meta.colorLabels)).map(function (c) {
                  return '<option value="' + c + '"' + (p.color === c ? " selected" : "") + ">" + esc(state.meta.colorLabels[c] || c) + "</option>";
                }).join("") +
              "</select></div>" +
            "</div>" +
            '<div class="a-grid2">' +
              '<div class="field"><label for="fCondition">Состояние</label><select class="select" id="fCondition">' +
                Object.keys(state.meta.conditions).map(function (c) {
                  return '<option value="' + c + '"' + (p.condition === c ? " selected" : "") + ">" + esc(state.meta.conditions[c]) + "</option>";
                }).join("") +
              "</select></div>" +
              '<div class="field"><label for="fBattery">Аккумулятор, %</label><input class="input" id="fBattery" type="number" min="0" max="100" value="' + esc(p.battery || "") + '"></div>' +
            "</div>" +
            '<div class="a-grid2">' +
              '<div class="field"><label for="fPrice">Цена, ₽ *</label><input class="input" id="fPrice" type="number" inputmode="numeric" required value="' + esc(p.price || "") + '"></div>' +
              '<div class="field"><label for="fStatus">Статус</label><select class="select" id="fStatus">' +
                Object.keys(PROD_STATUS).map(function (s) {
                  return '<option value="' + s + '"' + (p.status === s ? " selected" : "") + ">" + PROD_STATUS[s] + "</option>";
                }).join("") +
              "</select></div>" +
            "</div>" +
            '<div class="a-grid2">' +
              '<div class="field"><label for="fSim">Тип SIM</label><select class="select" id="fSim">' +
                Object.keys(state.meta.simTypes).map(function (s) {
                  return '<option value="' + s + '"' + (p.simType === s ? " selected" : "") + ">" + esc(state.meta.simTypes[s]) + "</option>";
                }).join("") +
              "</select></div>" +
              '<div class="field"><label for="fWarranty">Гарантия, дней</label><input class="input" id="fWarranty" type="number" min="0" value="' + esc(p.warrantyDays || 0) + '"></div>' +
            "</div>" +
            '<div class="a-grid2">' +
              '<div class="field"><label for="fImei">IMEI (последние 4 цифры)</label><input class="input" id="fImei" maxlength="4" value="' + esc(p.imeiLast4 || "") + '"></div>' +
              '<div class="field"><label for="fSerial">Серийный № (последние 4)</label><input class="input" id="fSerial" maxlength="4" value="' + esc(p.serialLast4 || "") + '"></div>' +
            "</div>" +
            '<div class="field"><label for="fDesc">Описание</label><textarea class="textarea" id="fDesc">' + esc(p.description || "") + "</textarea></div>" +
            '<div class="field"><label for="fFeatures">Особенности (через запятую)</label><input class="input" id="fFeatures" value="' + esc((p.features || []).join(", ")) + '"></div>' +
          "</div>" +

          '<div class="a-group">' +
            '<div class="a-group__title">Фотографии</div>' +
            '<div class="a-photos" id="photoList">' +
              (p.photos || []).map(function (ph) {
                return '<div class="a-photo"><img src="' + esc(ph.url) + '" alt=""><button type="button" data-del-photo="' + ph.id + '" aria-label="Удалить фото">✕</button></div>';
              }).join("") +
            "</div>" +
            '<div class="field"><label for="fPhotos">Добавить фото (можно несколько)</label>' +
            '<input class="input" id="fPhotos" type="file" accept="image/*" multiple capture="environment"></div>' +
            '<p class="muted" style="font-size:12.5px">Фото сжимаются на устройстве до 1600 px перед загрузкой.</p>' +
          "</div>" +

          '<div class="a-group">' +
            '<div class="a-group__title">Паспорт проверки</div>' +
            '<div class="a-passport" id="passportEdit">' +
              p.checks.map(function (c) {
                return '<div class="a-passport__row" data-check="' + esc(c.key) + '">' +
                  "<span>" + esc(c.label) + "</span>" +
                  '<span class="row" style="gap:4px">' +
                    ["ok", "warn", "unchecked"].map(function (s) {
                      return '<button type="button" class="a-chip a-chip--' + (s === "ok" ? "ok" : s === "warn" ? "warn" : "dim") + (c.status === s ? " is-active" : "") +
                        '" data-check-key="' + esc(c.key) + '" data-check-val="' + s + '">' + (s === "ok" ? "✓" : s === "warn" ? "!" : "—") + "</button>";
                    }).join("") +
                  "</span></div>";
              }).join("") +
            "</div>" +
          "</div>" +

          '<div class="a-group">' +
            '<div class="a-group__title">Закупка и расходы (видно только вам)</div>' +
            '<div class="a-grid2">' +
              '<div class="field"><label for="fPurchase">Закупочная цена, ₽</label><input class="input" id="fPurchase" type="number" inputmode="numeric" value="' + esc(p.purchasePrice || 0) + '"></div>' +
              '<div class="field"><label for="fPurchaseDate">Дата закупки</label><input class="input" id="fPurchaseDate" type="date" value="' + esc((p.purchaseDate || "").slice(0, 10)) + '"></div>' +
            "</div>" +
            '<div class="field"><label for="fSource">Источник закупки</label><input class="input" id="fSource" value="' + esc(p.source || "") + '"></div>' +
            '<div class="a-grid2">' +
              '<div class="field"><label for="fRepairCost">Ремонт, ₽</label><input class="input" id="fRepairCost" type="number" value="' + esc(p.repairCost || 0) + '"></div>' +
              '<div class="field"><label for="fDeliveryCost">Доставка, ₽</label><input class="input" id="fDeliveryCost" type="number" value="' + esc(p.deliveryCost || 0) + '"></div>' +
            "</div>" +
            '<div class="a-grid2">' +
              '<div class="field"><label for="fFeeCost">Комиссии, ₽</label><input class="input" id="fFeeCost" type="number" value="' + esc(p.feeCost || 0) + '"></div>' +
              '<div class="field"><label for="fOtherCost">Другое, ₽</label><input class="input" id="fOtherCost" type="number" value="' + esc(p.otherCost || 0) + '"></div>' +
            "</div>" +
            '<div class="field"><label for="fSalePrice">Цена продажи (для проданных), ₽</label><input class="input" id="fSalePrice" type="number" value="' + esc(p.salePrice || "") + '"></div>' +
            '<p class="muted" style="font-size:12.5px">Прибыль = цена продажи − закупка − все расходы. Считается автоматически.</p>' +
          "</div>" +

          '<button class="btn btn--primary btn--lg btn--block" type="submit" id="saveBtn">' + (isEdit ? "Сохранить" : "Добавить устройство") + "</button>" +
          (isEdit ? '<a class="btn btn--ghost btn--block" href="/t/' + esc(p.slug) + '" target="_blank" rel="noopener">Открыть на сайте</a>' : "") +
        "</form>"
      );

      $("#backBtn").addEventListener("click", function () { location.hash = "#/products"; });

      // Автозаполнение при смене модели
      $("#fModel").addEventListener("change", function () {
        var m = models.filter(function (x) { return x.id === this.value; }.bind(this))[0];
        if (!m) return;
        var st = $("#fStorage");
        st.innerHTML = m.storages.map(function (s) { return '<option value="' + s + '">' + s + " ГБ</option>"; }).join("");
        var cl = $("#fColor");
        cl.innerHTML = m.colors.map(function (c) {
          return '<option value="' + c + '">' + esc(state.meta.colorLabels[c] || c) + "</option>";
        }).join("");
        if (!p.price) $("#fPrice").value = m.base;
        var desc = $("#fDesc");
        if (!desc.value) {
          desc.value = m.name + " " + m.storages[0] + " ГБ. Экран " + m.screen + ", чип " + m.chip + ", камера: " + m.camera + ".";
        }
      });

      // Паспорт
      $("#passportEdit").addEventListener("click", function (e) {
        var b = e.target.closest("[data-check-key]");
        if (!b) return;
        var key = b.getAttribute("data-check-key");
        var val = b.getAttribute("data-check-val");
        $$('[data-check-key="' + key + '"]').forEach(function (x) {
          x.classList.toggle("is-active", x.getAttribute("data-check-val") === val);
        });
        var row = b.closest("[data-check]");
        row.setAttribute("data-status", val);
      });
      $$("#passportEdit [data-check]").forEach(function (row) {
        var active = row.querySelector(".a-chip.is-active");
        row.setAttribute("data-status", active ? active.getAttribute("data-check-val") : "unchecked");
      });

      // Фото
      var pendingPhotos = [];
      $("#fPhotos").addEventListener("change", function (e) {
        var files = Array.prototype.slice.call(e.target.files || []).slice(0, 8);
        IPORT.toast("Обрабатываем фото…");
        Promise.all(files.map(function (f) { return IPORT.compressImage(f, 1600, 0.82).catch(function () { return null; }); }))
          .then(function (urls) {
            pendingPhotos = urls.filter(Boolean);
            if (isEdit && pendingPhotos.length) {
              api("/api/admin/products/" + id + "/photos", { method: "POST", body: { photos: pendingPhotos } }).then(function (res) {
                IPORT.toast("Добавлено фото: " + res.added, "ok");
                reloadProduct();
              }).catch(function (err) { IPORT.toast(err.message, "err"); });
            } else {
              var host = $("#photoList");
              pendingPhotos.forEach(function (u) {
                var div = document.createElement("div");
                div.className = "a-photo";
                div.innerHTML = '<img src="' + u + '" alt="">';
                host.appendChild(div);
              });
              IPORT.toast("Фото готовы к сохранению", "ok");
            }
          });
      });

      $("#photoList").addEventListener("click", function (e) {
        var b = e.target.closest("[data-del-photo]");
        if (!b) return;
        api("/api/admin/photos/" + b.getAttribute("data-del-photo"), { method: "DELETE" }).then(function () {
          IPORT.toast("Фото удалено", "ok");
          reloadProduct();
        }).catch(function (err) { IPORT.toast(err.message, "err"); });
      });

      // Сохранение
      $("#productForm").addEventListener("submit", function (e) {
        e.preventDefault();
        var btn = $("#saveBtn");
        var checks = $$("#passportEdit [data-check]").map(function (row) {
          return { key: row.getAttribute("data-check"), status: row.getAttribute("data-status") || "unchecked", note: "" };
        });
        var body = {
          modelId: $("#fModel").value,
          storage: parseInt($("#fStorage").value, 10),
          color: $("#fColor").value,
          condition: $("#fCondition").value,
          battery: parseInt($("#fBattery").value, 10) || 0,
          price: parseInt($("#fPrice").value, 10) || 0,
          status: $("#fStatus").value,
          simType: $("#fSim").value,
          warrantyDays: parseInt($("#fWarranty").value, 10) || 0,
          imeiLast4: $("#fImei").value,
          serialLast4: $("#fSerial").value,
          description: $("#fDesc").value,
          features: $("#fFeatures").value.split(",").map(function (s) { return s.trim(); }).filter(Boolean),
          hasRepairs: $("#passportEdit [data-check='repairs']").getAttribute("data-status") === "warn",
          purchasePrice: parseInt($("#fPurchase").value, 10) || 0,
          purchaseDate: $("#fPurchaseDate").value,
          source: $("#fSource").value,
          repairCost: parseInt($("#fRepairCost").value, 10) || 0,
          deliveryCost: parseInt($("#fDeliveryCost").value, 10) || 0,
          feeCost: parseInt($("#fFeeCost").value, 10) || 0,
          otherCost: parseInt($("#fOtherCost").value, 10) || 0,
          salePrice: $("#fSalePrice").value ? parseInt($("#fSalePrice").value, 10) : null,
          checks: checks
        };
        if (!body.modelId) { IPORT.toast("Выберите модель", "err"); return; }
        btn.disabled = true; btn.textContent = "Сохраняем…";

        var req = isEdit
          ? api("/api/admin/products/" + id, { method: "PATCH", body: body })
          : api("/api/admin/products", { method: "POST", body: Object.assign({}, body, { photos: pendingPhotos }) });

        req.then(function (res) {
          IPORT.toast(isEdit ? "Сохранено" : "Устройство добавлено", "ok");
          if (!isEdit) location.hash = "#/products/" + res.item.id;
          else reloadProduct();
        }).catch(function (err) {
          IPORT.toast(err.message, "err");
          btn.disabled = false; btn.textContent = isEdit ? "Сохранить" : "Добавить устройство";
        });
      });
    }

    function reloadProduct() {
      api("/api/admin/products/" + id).then(function (d) { product = d.item; paint(); })
        .catch(function (e) { h('<div class="a-empty">' + esc(e.message) + "</div>"); });
    }

    if (isEdit) {
      h('<div class="skeleton" style="height:400px"></div>');
      api("/api/admin/products/" + id).then(function (d) { product = d.item; paint(); })
        .catch(function (e) { h('<div class="a-empty">' + esc(e.message) + "</div>"); });
    } else {
      paint();
    }
  }

  /* ---------- Заявки ---------- */

  function renderLeads() {
    var curStatus = "";
    h('<div class="a-head"><div><div class="a-title">Заявки</div><div class="a-sub">CRM: выкуп, обмен, обращения</div></div></div>' +
      '<div class="a-toolbar"><input class="input" id="lSearch" placeholder="Поиск: имя, контакт, код" inputmode="search"></div>' +
      '<div class="a-chips" id="lStatus" style="margin-bottom:14px"></div>' +
      '<div id="lList" class="a-list"><div class="skeleton" style="height:70px"></div></div>');

    $("#lStatus").innerHTML = '<button class="a-chip is-active" data-status="">Все</button>' +
      Object.keys(STATUS).map(function (s) { return '<button class="a-chip" data-status="' + s + '">' + STATUS[s] + "</button>"; }).join("");

    var listEl = $("#lList");
    var q = "";

    function load() {
      listEl.innerHTML = '<div class="skeleton" style="height:70px"></div>';
      var parts = [];
      if (q) parts.push("q=" + encodeURIComponent(q));
      if (curStatus) parts.push("status=" + curStatus);
      api("/api/admin/leads" + (parts.length ? "?" + parts.join("&") : "")).then(function (d) {
        if (!d.items.length) { listEl.innerHTML = '<div class="a-empty">Заявок нет</div>'; return; }
        listEl.innerHTML = d.items.map(function (l) {
          return '<a class="a-row" href="#/leads/' + esc(l.code) + '">' +
            '<div class="a-row__main"><div class="a-row__title">' + esc((l.name || "Без имени") + " · " + (TYPE[l.type] || l.type)) + "</div>" +
            '<div class="a-row__sub">' + esc(l.model || l.contact) + " · " + dtt(l.created_at) +
              (l.estimate_min ? " · " + money(l.estimate_min) + "–" + money(l.estimate_max) : "") + "</div></div>" +
            badge(STATUS[l.status] || l.status, STATUS_CLS[l.status]) +
          "</a>";
        }).join("");
      }).catch(function (e) { listEl.innerHTML = '<div class="a-empty">' + esc(e.message) + "</div>"; });
    }

    $("#lSearch").addEventListener("input", IPORT.debounce(function (e) { q = e.target.value.trim(); load(); }, 300));
    $("#lStatus").addEventListener("click", function (e) {
      var b = e.target.closest("[data-status]");
      if (!b) return;
      curStatus = b.getAttribute("data-status");
      $$("#lStatus .a-chip").forEach(function (x) { x.classList.toggle("is-active", x === b); });
      load();
    });

    load();
  }

  function renderLead(code) {
    h('<div class="skeleton" style="height:300px"></div>');
    api("/api/admin/leads/" + encodeURIComponent(code)).then(function (d) {
      var l = d.item;
      h(
        '<button class="a-back" type="button" id="backBtn">← К заявкам</button>' +
        '<div class="a-head"><div><div class="a-title">' + esc(l.name || "Заявка") + "</div>" +
          '<div class="a-sub">' + esc((TYPE[l.type] || l.type) + " · " + l.code + " · " + dtt(l.created_at)) + "</div></div>" +
          badge(STATUS[l.status] || l.status, STATUS_CLS[l.status]) + "</div>" +

        '<div class="a-group" style="margin-bottom:14px">' +
          '<div class="a-group__title">Контакт</div>' +
          '<div class="a-kv">' +
            '<div class="a-kv__row"><span class="a-kv__k">Контакт</span><span class="a-kv__v">' + esc(l.contact) + "</span></div>" +
            (l.model ? '<div class="a-kv__row"><span class="a-kv__k">Модель</span><span class="a-kv__v">' + esc(l.model) + "</span></div>" : "") +
            (l.specs ? '<div class="a-kv__row"><span class="a-kv__k">Характеристики</span><span class="a-kv__v">' + esc(l.specs) + "</span></div>" : "") +
            (l.battery ? '<div class="a-kv__row"><span class="a-kv__k">Аккумулятор</span><span class="a-kv__v">' + l.battery + "%</span></div>" : "") +
            (l.estimate_min ? '<div class="a-kv__row"><span class="a-kv__k">Оценка</span><span class="a-kv__v">' + money(l.estimate_min) + " — " + money(l.estimate_max) + "</span></div>" : "") +
            (l.target_title ? '<div class="a-kv__row"><span class="a-kv__k">Желаемое устройство</span><span class="a-kv__v">' + esc(l.target_title) + "</span></div>" : "") +
            (l.extra_price != null ? '<div class="a-kv__row"><span class="a-kv__k">Доплата</span><span class="a-kv__v">' + money(l.extra_price) + "</span></div>" : "") +
          "</div>" +
        "</div>" +

        (l.comment ? '<div class="a-group" style="margin-bottom:14px"><div class="a-group__title">Комментарий</div><p style="font-size:14px">' + esc(l.comment) + "</p></div>" : "") +

        (d.photos.length ? '<div class="a-group" style="margin-bottom:14px"><div class="a-group__title">Фото клиента</div><div class="a-photos">' +
          d.photos.map(function (p) { return '<a class="a-photo" href="' + esc(p.url) + '" target="_blank" rel="noopener"><img src="' + esc(p.url) + '" alt=""></a>'; }).join("") + "</div></div>" : "") +

        '<div class="a-group" style="margin-bottom:14px">' +
          '<div class="a-group__title">Статус</div>' +
          '<div class="a-chips" id="statusChips">' +
            Object.keys(STATUS).map(function (s) {
              return '<button type="button" class="a-chip' + (l.status === s ? " is-active" : "") + '" data-set-status="' + s + '">' + STATUS[s] + "</button>";
            }).join("") +
          "</div>" +
        "</div>" +

        '<div class="a-group" style="margin-bottom:14px">' +
          '<div class="a-group__title">Заметки и история</div>' +
          '<div class="stack gap-sm">' +
            '<div class="field"><label class="sr-only" for="noteInput">Новая заметка</label><textarea class="textarea" id="noteInput" placeholder="Написать заметку…"></textarea></div>' +
            '<div class="row" style="gap:8px">' +
              '<button class="btn btn--primary btn--sm" type="button" id="addNote">Добавить заметку</button>' +
              '<button class="btn btn--ghost btn--sm" type="button" id="addReminder">Напоминание</button>' +
            "</div>" +
          "</div>" +
          '<div class="a-list" style="margin-top:14px">' +
            (d.events.length ? d.events.map(function (ev) {
              return '<div class="a-row" style="padding:10px 12px"><div class="a-row__main">' +
                '<div style="font-size:14px">' + esc(ev.text) + "</div>" +
                '<div class="a-row__sub">' + esc(ev.author || "") + " · " + dtt(ev.created_at) + "</div></div></div>";
            }).join("") : '<div class="a-empty">Пока нет событий</div>') +
          "</div>" +
        "</div>" +

        (d.reminders.length ? '<div class="a-group"><div class="a-group__title">Напоминания</div>' +
          d.reminders.map(function (r) { return '<div class="a-kv__row"><span>' + esc(r.text) + '</span><span class="a-kv__k">' + dt(r.due_at) + "</span></div>"; }).join("") + "</div>" : "")
      );

      $("#backBtn").addEventListener("click", function () { location.hash = "#/leads"; });

      $("#statusChips").addEventListener("click", function (e) {
        var b = e.target.closest("[data-set-status]");
        if (!b) return;
        var st = b.getAttribute("data-set-status");
        api("/api/admin/leads/" + l.id, { method: "PATCH", body: { status: st } }).then(function () {
          IPORT.toast("Статус обновлён", "ok");
          renderLead(code);
        }).catch(function (err) { IPORT.toast(err.message, "err"); });
      });

      $("#addNote").addEventListener("click", function () {
        var text = $("#noteInput").value.trim();
        if (!text) return;
        api("/api/admin/leads/" + l.id + "/events", { method: "POST", body: { text: text } }).then(function () {
          IPORT.toast("Заметка добавлена", "ok");
          renderLead(code);
        }).catch(function (err) { IPORT.toast(err.message, "err"); });
      });

      $("#addReminder").addEventListener("click", function () {
        var text = $("#noteInput").value.trim();
        if (!text) { IPORT.toast("Напишите текст напоминания в поле заметки", "err"); return; }
        var due = new Date(Date.now() + 86400000).toISOString();
        api("/api/admin/reminders", { method: "POST", body: { leadId: l.id, text: text, dueAt: due } }).then(function () {
          IPORT.toast("Напоминание создано на завтра", "ok");
          renderLead(code);
        }).catch(function (err) { IPORT.toast(err.message, "err"); });
      });
    }).catch(function (e) { h('<div class="a-empty">' + esc(e.message) + "</div>"); });
  }

  /* ---------- Клиенты ---------- */

  function renderClients() {
    h('<div class="a-head"><div><div class="a-title">Клиенты</div><div class="a-sub">Все, кто оставлял заявки</div></div></div>' +
      '<div class="a-toolbar"><input class="input" id="cSearch" placeholder="Поиск по имени или контакту" inputmode="search"></div>' +
      '<div id="cList" class="a-list"><div class="skeleton" style="height:70px"></div></div>');
    var listEl = $("#cList");
    var q = "";
    function load() {
      api("/api/admin/clients" + (q ? "?q=" + encodeURIComponent(q) : "")).then(function (d) {
        if (!d.items.length) { listEl.innerHTML = '<div class="a-empty">Клиентов пока нет</div>'; return; }
        listEl.innerHTML = d.items.map(function (c) {
          return '<div class="a-row"><div class="a-row__main"><div class="a-row__title">' + esc(c.name || "Без имени") + "</div>" +
            '<div class="a-row__sub">' + esc(c.contact) + " · заявок: " + (c.leads_count || 0) + "</div></div></div>";
        }).join("");
      }).catch(function (e) { listEl.innerHTML = '<div class="a-empty">' + esc(e.message) + "</div>"; });
    }
    $("#cSearch").addEventListener("input", IPORT.debounce(function (e) { q = e.target.value.trim(); load(); }, 300));
    load();
  }

  /* ---------- Финансы ---------- */

  function renderFinance() {
    h('<div class="a-head"><div><div class="a-title">Финансы</div><div class="a-sub">Закупка, продажи, прибыль</div></div></div>' +
      '<div class="skeleton" style="height:260px"></div>');

    api("/api/admin/finance").then(function (d) {
      var t = d.totals;
      var maxModel = Math.max.apply(null, d.byModel.map(function (m) { return m.profit; }).concat([1]));
      h(
        '<div class="a-head"><div><div class="a-title">Финансы</div><div class="a-sub">Период: ' + dt(d.period.from) + " — " + dt(d.period.to) + "</div></div></div>" +
        '<div class="a-stats">' +
          '<div class="a-stat"><div class="a-stat__k">Выручка</div><div class="a-stat__v">' + money(t.revenue) + '</div><div class="a-stat__h">' + t.sales + " продаж</div></div>" +
          '<div class="a-stat a-stat--ok"><div class="a-stat__k">Прибыль</div><div class="a-stat__v">' + money(t.profit) + '</div><div class="a-stat__h">маржа ' + t.margin + "%</div></div>" +
          '<div class="a-stat"><div class="a-stat__k">Средняя прибыль</div><div class="a-stat__v">' + money(t.avgProfit) + '</div><div class="a-stat__h">с устройства</div></div>' +
          '<div class="a-stat"><div class="a-stat__k">Склад</div><div class="a-stat__v">' + money(t.stockCost) + '</div><div class="a-stat__h">' + t.stockCount + " шт. · в рознице " + money(t.stockRetail) + "</div></div>" +
        "</div>" +

        '<div class="a-section-title">Самые прибыльные модели</div>' +
        (d.byModel.length ? '<div class="a-group">' + d.byModel.map(function (m) {
          var pct = Math.round((m.profit / maxModel) * 100);
          return '<div style="margin-bottom:10px"><div class="row between" style="font-size:13.5px"><span>' + esc(m.model) + "</span><b>" + money(m.profit) + "</b></div>" +
            '<div class="a-bar" style="margin-top:5px"><div class="a-bar__fill" style="width:' + pct + '%"></div></div></div>';
        }).join("") + "</div>" : '<div class="a-empty">Продаж пока нет</div>') +

        '<div class="a-section-title">Долго лежат на складе</div>' +
        (d.slow.length ? '<div class="a-list">' + d.slow.map(function (s) {
          return '<div class="a-row"><div class="a-row__main"><div class="a-row__title">' + esc(s.model + " " + s.storage + " ГБ") + "</div>" +
            '<div class="a-row__sub">' + s.days + " дн. на складе</div></div>" +
            '<div class="a-row__price">' + money(s.price) + "</div></div>";
        }).join("") + "</div>" : '<div class="a-empty">Склад пуст</div>')
      );
    }).catch(function (e) { h('<div class="a-empty">' + esc(e.message) + "</div>"); });
  }

  /* ---------- Аналитика ---------- */

  function renderAnalytics() {
    h('<div class="a-head"><div><div class="a-title">Аналитика</div><div class="a-sub">Продажи по месяцам</div></div></div>' +
      '<div class="skeleton" style="height:260px"></div>');

    api("/api/admin/analytics").then(function (d) {
      var maxRev = Math.max.apply(null, d.months.map(function (m) { return m.revenue; }).concat([1]));
      h(
        '<div class="a-head"><div><div class="a-title">Аналитика</div><div class="a-sub">Продажи по месяцам</div></div></div>' +
        '<div class="a-group"><div class="a-group__title">Выручка по месяцам</div>' +
          '<div style="display:flex;align-items:flex-end;gap:10px;height:160px;margin-top:10px">' +
            d.months.map(function (m) {
              var hgt = Math.max(4, Math.round((m.revenue / maxRev) * 140));
              return '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:6px">' +
                '<div style="width:100%;height:' + hgt + 'px;border-radius:8px 8px 0 0;background:linear-gradient(180deg,var(--accent),rgba(255,59,85,.25))" title="' + money(m.revenue) + '"></div>' +
                '<span class="muted" style="font-size:11px">' + esc(m.label) + "</span></div>";
            }).join("") +
          "</div>" +
        "</div>" +

        '<div class="a-section-title">Итоги за 6 месяцев</div>' +
        '<div class="a-list">' + d.months.slice().reverse().map(function (m) {
          return '<div class="a-row"><div class="a-row__main"><div class="a-row__title">' + esc(m.label) + "</div>" +
            '<div class="a-row__sub">продаж: ' + m.count + "</div></div>" +
            '<div style="text-align:right"><div class="a-row__price">' + money(m.revenue) + "</div>" +
            '<div class="a-row__sub">прибыль ' + money(m.profit) + "</div></div></div>";
        }).join("") + "</div>"
      );
    }).catch(function (e) { h('<div class="a-empty">' + esc(e.message) + "</div>"); });
  }

  /* ---------- Инструменты ---------- */

  function renderTools() {
    h(
      '<div class="a-head"><div><div class="a-title">Инструменты</div><div class="a-sub">Для продавца и перекупщика</div></div></div>' +

      '<div class="a-group" style="margin-bottom:14px">' +
        '<div class="a-group__title">Экспорт и импорт</div>' +
        '<div class="row" style="gap:8px">' +
          '<a class="btn btn--primary btn--sm" href="/api/admin/export.csv" download>Скачать CSV</a>' +
          '<label class="btn btn--ghost btn--sm" for="importFile">Импорт CSV</label>' +
          '<input type="file" id="importFile" accept=".csv,text/csv" hidden>' +
        "</div>" +
        '<p class="muted" style="font-size:12.5px">Колонки: model_id, model, storage, color, condition, battery, price, status, sim_type, warranty_days, has_repairs, repairs_note, description, purchase_price, purchase_date, source, repair_cost, delivery_cost, fee_cost, other_cost, sale_price, sold_at, imei_last4, serial_last4.</p>' +
      "</div>" +

      '<div class="a-group" style="margin-bottom:14px">' +
        '<div class="a-group__title">Генератор объявления для Авито</div>' +
        '<div class="field"><label for="adModel">Выберите устройство</label><select class="select" id="adModel"><option value="">— загружаем список —</option></select></div>' +
        '<div class="field"><label for="adText">Текст объявления</label><textarea class="textarea" id="adText" style="min-height:220px" placeholder="Появится после выбора устройства"></textarea></div>' +
        '<div class="row" style="gap:8px">' +
          '<button class="btn btn--primary btn--sm" type="button" id="adCopy">Копировать текст</button>' +
          '<button class="btn btn--ghost btn--sm" type="button" id="adRegen">Перегенерировать</button>' +
        "</div>" +
      "</div>" +

      '<div class="a-group" style="margin-bottom:14px">' +
        '<div class="a-group__title">QR-код магазина</div>' +
        '<p class="muted" style="font-size:13px">Ссылка: <span class="mono" id="qrUrl">' + esc(location.origin + "/") + "</span></p>" +
        '<div id="qrBox" style="display:grid;place-items:center;padding:16px;background:#fff;border-radius:16px"></div>' +
        '<p class="muted" style="font-size:12px">QR формируется внешним сервисом по ссылке на ваш магазин. Если сервис недоступен — скачайте ссылку и сгенерируйте код в любом приложении.</p>' +
      "</div>" +

      '<div class="a-group">' +
        '<div class="a-group__title">Калькулятор выгодной закупки</div>' +
        '<div class="a-grid2">' +
          '<div class="field"><label for="cbPrice">Цена продажи, ₽</label><input class="input" id="cbPrice" type="number" value="45000"></div>' +
          '<div class="field"><label for="cbMargin">Желаемая прибыль, ₽</label><input class="input" id="cbMargin" type="number" value="8000"></div>' +
        "</div>" +
        '<div class="a-grid2">' +
          '<div class="field"><label for="cbRepair">Ремонт, ₽</label><input class="input" id="cbRepair" type="number" value="0"></div>' +
          '<div class="field"><label for="cbFee">Комиссия, ₽</label><input class="input" id="cbFee" type="number" value="0"></div>' +
        "</div>" +
        '<div class="a-stat a-stat--accent" id="cbResult" style="margin-top:6px"><div class="a-stat__k">Максимальная закупочная цена</div><div class="a-stat__v">—</div></div>' +
      "</div>"
    );

    // QR
    var qr = document.createElement("img");
    qr.alt = "QR-код магазина";
    qr.width = 200; qr.height = 200;
    qr.src = "https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=" + encodeURIComponent(location.origin + "/");
    qr.onerror = function () { $("#qrBox").innerHTML = '<span style="color:#08090B;font-size:13px">Сервис QR недоступен</span>'; };
    $("#qrBox").appendChild(qr);

    // Импорт CSV
    $("#importFile").addEventListener("change", function (e) {
      var f = e.target.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        api("/api/admin/import.csv", { method: "POST", body: { csv: reader.result } }).then(function (r) {
          IPORT.toast("Импортировано: " + r.added + (r.skipped ? ", пропущено: " + r.skipped : ""), "ok");
        }).catch(function (err) { IPORT.toast(err.message, "err"); });
      };
      reader.readAsText(f);
    });

    // Генератор объявления
    var productsCache = [];
    api("/api/admin/products").then(function (d) {
      productsCache = d.items;
      var sel = $("#adModel");
      sel.innerHTML = '<option value="">— выберите устройство —</option>' + d.items.map(function (p) {
        return '<option value="' + p.id + '">' + esc(p.model + " " + p.storage + " ГБ, " + p.colorLabel) + "</option>";
      }).join("");

      function gen() {
        var p = productsCache.filter(function (x) { return String(x.id) === sel.value; })[0];
        if (!p) { $("#adText").value = ""; return; }
        $("#adText").value = buildAd(p);
      }
      sel.addEventListener("change", gen);
      $("#adRegen").addEventListener("click", gen);
      $("#adCopy").addEventListener("click", function () {
        var text = $("#adText").value;
        if (!text) { IPORT.toast("Сначала выберите устройство", "err"); return; }
        (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () {
          IPORT.toast("Объявление скопировано", "ok");
        }).catch(function () { IPORT.toast("Не удалось скопировать", "err"); });
      });
    }).catch(function () {});

    // Калькулятор закупки
    function calcBuy() {
      var sale = parseInt($("#cbPrice").value, 10) || 0;
      var margin = parseInt($("#cbMargin").value, 10) || 0;
      var repair = parseInt($("#cbRepair").value, 10) || 0;
      var fee = parseInt($("#cbFee").value, 10) || 0;
      var maxBuy = sale - margin - repair - fee;
      $("#cbResult").querySelector(".a-stat__v").textContent = maxBuy > 0 ? money(maxBuy) : "нет смысла";
    }
    ["#cbPrice", "#cbMargin", "#cbRepair", "#cbFee"].forEach(function (sel) {
      $(sel).addEventListener("input", calcBuy);
    });
    calcBuy();
  }

  function buildAd(p) {
    var lines = [];
    lines.push(p.model + " " + p.storage + " ГБ, " + p.colorLabel);
    lines.push("");
    lines.push("Состояние: " + (state.meta.conditions[p.condition] || p.condition));
    if (p.battery) lines.push("Аккумулятор: " + p.battery + "%");
    lines.push("Ремонты: " + (p.hasRepairs ? (p.repairsNote || "были") : "не было"));
    if (p.warrantyDays) lines.push("Гарантия: " + p.warrantyDays + " дней");
    lines.push("Тип SIM: " + (state.meta.simTypes[p.simType] || p.simType));
    if (p.imeiLast4) lines.push("IMEI (последние 4 цифры): " + p.imeiLast4);
    lines.push("");
    if (p.description) lines.push(p.description);
    if (p.features && p.features.length) {
      lines.push("");
      lines.push("Плюсы:");
      p.features.forEach(function (f) { lines.push("• " + f); });
    }
    lines.push("");
    lines.push("Проверка по 14 пунктам, паспорт устройства покажем при встрече.");
    lines.push("Цена: " + money(p.price) + ".");
    lines.push("");
    lines.push("Возможен обмен с вашей доплатой. Пишите в Telegram.");
    return lines.join("\n");
  }

  /* ---------- Настройки ---------- */

  function renderSettings() {
    h('<div class="skeleton" style="height:400px"></div>');
    api("/api/admin/settings").then(function (d) {
      var s = d.shop;
      h(
        '<div class="a-head"><div><div class="a-title">Настройки магазина</div><div class="a-sub">White label: бренд, контакты, тексты</div></div></div>' +
        '<form class="a-form" id="settingsForm">' +
          '<div class="a-group">' +
            '<div class="a-group__title">Бренд</div>' +
            '<div class="field"><label for="sName">Название магазина</label><input class="input" id="sName" value="' + esc(s.name || "") + '"></div>' +
            '<div class="field"><label for="sTagline">Подпись под логотипом</label><input class="input" id="sTagline" value="' + esc(s.tagline || "") + '"></div>' +
            '<div class="a-grid2">' +
              '<div class="field"><label for="sAccent">Акцент</label><input class="input" id="sAccent" type="color" value="' + esc(s.accent || "#FF3B55") + '" style="height:44px;padding:4px"></div>' +
              '<div class="field"><label for="sAccent2">Доп. акцент</label><input class="input" id="sAccent2" type="color" value="' + esc(s.accent2 || "#8957FF") + '" style="height:44px;padding:4px"></div>' +
            "</div>" +
            '<div class="field"><label for="sDomain">Домен (если привязан)</label><input class="input" id="sDomain" value="' + esc(s.domain || "") + '" placeholder="example.ru"></div>' +
          "</div>" +

          '<div class="a-group">' +
            '<div class="a-group__title">Контакты</div>' +
            '<div class="a-grid2">' +
              '<div class="field"><label for="sCity">Город</label><input class="input" id="sCity" value="' + esc(s.city || "") + '"></div>' +
              '<div class="field"><label for="sPhone">Телефон</label><input class="input" id="sPhone" value="' + esc(s.phone || "") + '"></div>' +
            "</div>" +
            '<div class="a-grid2">' +
              '<div class="field"><label for="sTelegram">Telegram (ник без @)</label><input class="input" id="sTelegram" value="' + esc(s.telegram || "") + '"></div>' +
              '<div class="field"><label for="sAvito">Ссылка на Авито</label><input class="input" id="sAvito" value="' + esc(s.avito_url || "") + '"></div>' +
            "</div>" +
            '<div class="field"><label for="sChat">Telegram chat_id для заявок</label><input class="input" id="sChat" value="' + esc(s.telegram_chat_id || "") + '" placeholder="например 123456789"></div>' +
            '<div class="field"><label for="sMeet">Место встречи</label><input class="input" id="sMeet" value="' + esc(s.meet_place || "") + '"></div>' +
          "</div>" +

          '<div class="a-group">' +
            '<div class="a-group__title">Тексты главной</div>' +
            '<div class="field"><label for="sHeroTitle">Заголовок (первая строка / вторая строка)</label><textarea class="textarea" id="sHeroTitle" style="min-height:70px">' + esc(s.hero_title || "") + "</textarea></div>" +
            '<div class="field"><label for="sHeroSub">Подзаголовок</label><textarea class="textarea" id="sHeroSub" style="min-height:60px">' + esc(s.hero_subtitle || "") + "</textarea></div>" +
          "</div>" +

          '<div class="a-group">' +
            '<div class="a-group__title">Продавец</div>' +
            '<div class="field"><label for="sSellerName">Имя</label><input class="input" id="sSellerName" value="' + esc(s.seller_name || "") + '"></div>' +
            '<div class="field"><label for="sSellerExp">Опыт работы</label><textarea class="textarea" id="sSellerExp">' + esc(s.seller_experience || "") + "</textarea></div>" +
            '<div class="field"><label for="sSellerVideo">Ссылка на видео (embed)</label><input class="input" id="sSellerVideo" value="' + esc(s.seller_video || "") + '" placeholder="https://www.youtube.com/embed/..."></div>' +
            '<div class="field"><label for="sSellerPhoto">Фото продавца</label><input class="input" id="sSellerPhoto" type="file" accept="image/*"></div>' +
            (s.seller_photo ? '<img src="' + esc(s.seller_photo) + '" alt="Фото продавца" class="avatar">' : "") +
          "</div>" +

          '<div class="a-group">' +
            '<div class="a-group__title">Условия</div>' +
            '<div class="field"><label for="sWarranty">Гарантия и возврат</label><textarea class="textarea" id="sWarranty">' + esc(s.warranty_terms || "") + "</textarea></div>" +
            '<div class="field"><label for="sBuyout">Условия выкупа</label><textarea class="textarea" id="sBuyout">' + esc(s.buyout_terms || "") + "</textarea></div>" +
          "</div>" +

          '<button class="btn btn--primary btn--lg btn--block" type="submit" id="saveSettings">Сохранить</button>' +
        "</form>"
      );

      var photoData = null;
      $("#sSellerPhoto").addEventListener("change", function (e) {
        var f = e.target.files[0];
        if (!f) return;
        IPORT.compressImage(f, 800, 0.85).then(function (u) { photoData = u; IPORT.toast("Фото готово", "ok"); })
          .catch(function () { IPORT.toast("Не удалось обработать фото", "err"); });
      });

      $("#settingsForm").addEventListener("submit", function (e) {
        e.preventDefault();
        var btn = $("#saveSettings");
        var body = {
          name: $("#sName").value, tagline: $("#sTagline").value,
          accent: $("#sAccent").value, accent2: $("#sAccent2").value,
          domain: $("#sDomain").value, city: $("#sCity").value, phone: $("#sPhone").value,
          telegram: $("#sTelegram").value, avitoUrl: $("#sAvito").value,
          telegramChatId: $("#sChat").value, meetPlace: $("#sMeet").value,
          heroTitle: $("#sHeroTitle").value, heroSubtitle: $("#sHeroSub").value,
          sellerName: $("#sSellerName").value, sellerExperience: $("#sSellerExp").value,
          sellerVideo: $("#sSellerVideo").value,
          warrantyTerms: $("#sWarranty").value, buyoutTerms: $("#sBuyout").value
        };
        if (photoData) body.sellerPhoto = photoData;
        btn.disabled = true; btn.textContent = "Сохраняем…";
        api("/api/admin/settings", { method: "PATCH", body: body }).then(function (res) {
          state.shop = res.shop;
          $("#adminShopName").textContent = res.shop.name;
          IPORT.toast("Настройки сохранены", "ok");
          btn.disabled = false; btn.textContent = "Сохранить";
        }).catch(function (err) {
          IPORT.toast(err.message, "err");
          btn.disabled = false; btn.textContent = "Сохранить";
        });
      });
    }).catch(function (e) { h('<div class="a-empty">' + esc(e.message) + "</div>"); });
  }

  /* ---------- Старт ---------- */

  document.addEventListener("DOMContentLoaded", function () {
    $("#loginForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var status = $("#lgStatus");
      status.textContent = "";
      api("/api/admin/login", {
        method: "POST",
        body: { email: $("#lgEmail").value.trim(), password: $("#lgPass").value }
      }).then(function () {
        bootAdmin();
      }).catch(function (err) {
        status.textContent = err.message;
      });
    });

    $("#logoutBtn").addEventListener("click", function () {
      api("/api/admin/logout", { method: "POST" }).then(function () {
        location.hash = "";
        showLogin();
      });
    });

    window.addEventListener("hashchange", function () {
      if (state.user) route();
    });

    bootAdmin();
  });
})();
