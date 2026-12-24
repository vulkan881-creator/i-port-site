/* ============================================================
   I'PORT — калькулятор выкупа (пошаговый)
   ============================================================ */

(function () {
  "use strict";

  var IPORT = window.IPORT;
  var $ = IPORT.$, $$ = IPORT.$$, esc = IPORT.esc, money = IPORT.money, icon = IPORT.icon;

  var meta = null;
  var state = {
    model: "", storage: "", battery: 88,
    screen: "perfect", body: "perfect", repairs: "none",
    functions: "all", kit: "none",
    photos: []
  };
  var stepIndex = 0;
  var estimate = null;

  var STEPS = [
    { key: "model", title: "Какая у вас модель?", hint: "Выберите модель из списка" },
    { key: "storage", title: "Объём памяти", hint: "Память влияет на итоговую стоимость" },
    { key: "battery", title: "Состояние аккумулятора", hint: "Настройки → Аккумулятор → Состояние" },
    { key: "screen", title: "Состояние экрана", hint: "Царапины, сколы, трещины", options: [
      { v: "perfect", l: "Идеальный", s: "Без царапин" },
      { v: "scratches", l: "Есть царапины", s: "Мелкие, не мешают" },
      { v: "cracked", l: "Трещины / сколы", s: "Нужна замена" }
    ] },
    { key: "body", title: "Состояние корпуса", hint: "Вмятины и потёртости", options: [
      { v: "perfect", l: "Как новый", s: "Без следов" },
      { v: "minor", l: "Мелкие потёртости", s: "Не видны в чехле" },
      { v: "dents", l: "Вмятины / сколы", s: "Заметные повреждения" },
      { v: "damaged", l: "Сильные повреждения", s: "Погнутый корпус" }
    ] },
    { key: "repairs", title: "Были ли ремонты?", hint: "Замена деталей, разборка", options: [
      { v: "none", l: "Не было", s: "Оригинальные детали" },
      { v: "minor", l: "Мелкий ремонт", s: "Например, замена камеры" },
      { v: "screen_replaced", l: "Меняли экран", s: "Оригинал или аналог" },
      { v: "major", l: "Серьёзный ремонт", s: "Плата, корпус" }
    ] },
    { key: "functions", title: "Работают ли все функции?", hint: "Face ID, камеры, связь", options: [
      { v: "all", l: "Всё работает", s: "Проверено вами" },
      { v: "minor", l: "Есть мелкие вопросы", s: "Например, слабый динамик" },
      { v: "serious", l: "Есть серьёзные проблемы", s: "Face ID, камера, связь" }
    ] },
    { key: "kit", title: "Что в комплекте?", hint: "Коробка и аксессуары", options: [
      { v: "box", l: "Коробка и кабель", s: "Полный комплект" },
      { v: "cable", l: "Только кабель", s: "Без коробки" },
      { v: "none", l: "Только телефон", s: "Ничего нет" }
    ] },
    { key: "photos", title: "Приложите фотографии", hint: "До 3 фото: экран, задняя панель, повреждения (необязательно)" }
  ];

  /* ---------- Рендер шага ---------- */

  function renderSteps() {
    var host = $("#steps");
    host.innerHTML = STEPS.map(function (s, i) {
      var cls = i < stepIndex ? "is-done" : (i === stepIndex ? "is-current" : "");
      return '<span class="wizard__step-dot ' + cls + '"></span>';
    }).join("");
  }

  function renderPanel() {
    var step = STEPS[stepIndex];
    var panel = $("#panel");
    var html = '<h2 class="wizard__q">' + esc(step.title) + "</h2>" +
      '<p class="muted" style="font-size:14px">' + esc(step.hint) + "</p>";

    if (step.key === "model") {
      html += '<div class="options">' + meta.models.map(function (m) {
        var active = state.model === m.id;
        return '<button class="option' + (active ? " is-active" : "") + '" type="button" data-opt="model" data-value="' + esc(m.id) + '">' +
          "<span>" + esc(m.name) + "</span><small>" + m.year + " · " + esc(m.chip) + "</small></button>";
      }).join("") + "</div>";
    } else if (step.key === "storage") {
      var model = meta.models.filter(function (m) { return m.id === state.model; })[0];
      var list = model ? model.storages : [64, 128, 256, 512, 1024];
      html += '<div class="options">' + list.map(function (s) {
        var active = String(state.storage) === String(s);
        return '<button class="option' + (active ? " is-active" : "") + '" type="button" data-opt="storage" data-value="' + s + '">' +
          "<span>" + s + " ГБ</span></button>";
      }).join("") + "</div>";
    } else if (step.key === "battery") {
      html += '<div class="field"><label for="batRange">Ёмкость: <b id="batVal">' + state.battery + "%</b></label>" +
        '<input type="range" id="batRange" min="60" max="100" step="1" value="' + state.battery + '" style="width:100%"></div>' +
        '<div class="row" style="gap:8px">' +
        [70, 80, 85, 90, 95, 100].map(function (v) {
          return '<button class="chip" type="button" data-bat="' + v + '">' + v + "%</button>";
        }).join("") + "</div>";
    } else if (step.key === "photos") {
      html += '<div class="field"><label for="photoInput">Фотографии (до 3)</label>' +
        '<input class="input" id="photoInput" type="file" accept="image/*" multiple capture="environment"></div>' +
        '<div class="row" id="photoPreview" style="gap:10px"></div>';
    } else {
      html += '<div class="options">' + step.options.map(function (o) {
        var active = state[step.key] === o.v;
        return '<button class="option' + (active ? " is-active" : "") + '" type="button" data-opt="' + step.key + '" data-value="' + esc(o.v) + '">' +
          "<span>" + esc(o.l) + "</span><small>" + esc(o.s) + "</small></button>";
      }).join("") + "</div>";
    }

    panel.innerHTML = html;

    if (step.key === "battery") {
      var range = $("#batRange");
      range.addEventListener("input", function () {
        state.battery = parseInt(range.value, 10);
        $("#batVal").textContent = state.battery + "%";
        scheduleEstimate();
      });
    }
    if (step.key === "photos") bindPhotos();

    renderSteps();
    $("#prevBtn").style.visibility = stepIndex === 0 ? "hidden" : "visible";
    $("#nextBtn").textContent = stepIndex === STEPS.length - 1 ? "К расчёту" : "Далее →";
  }

  function bindPhotos() {
    var input = $("#photoInput");
    var preview = $("#photoPreview");
    input.addEventListener("change", function () {
      var files = Array.prototype.slice.call(input.files || []).slice(0, 3 - state.photos.length);
      Promise.all(files.map(function (f) { return IPORT.compressImage(f, 1400, 0.8).catch(function () { return null; }); }))
        .then(function (urls) {
          urls.filter(Boolean).forEach(function (u) { state.photos.push(u); });
          renderPhotoPreview();
        });
    });

    function renderPhotoPreview() {
      preview.innerHTML = state.photos.map(function (p, i) {
        return '<div style="position:relative;width:88px;height:88px;border-radius:14px;overflow:hidden;border:1px solid var(--line)">' +
          '<img src="' + p + '" alt="Фото ' + (i + 1) + '" style="width:100%;height:100%;object-fit:cover">' +
          '<button type="button" class="icon-btn" data-remove-photo="' + i + '" aria-label="Удалить фото" style="position:absolute;top:4px;right:4px;width:24px;height:24px;border-radius:8px;background:rgba(0,0,0,.6)">✕</button></div>';
      }).join("");
    }
    renderPhotoPreview();
    preview.addEventListener("click", function (e) {
      var b = e.target.closest("[data-remove-photo]");
      if (!b) return;
      state.photos.splice(parseInt(b.getAttribute("data-remove-photo"), 10), 1);
      renderPhotoPreview();
    });
  }

  /* ---------- Оценка ---------- */

  var pending = null;
  function scheduleEstimate() {
    clearTimeout(pending);
    pending = setTimeout(requestEstimate, 260);
  }

  function requestEstimate() {
    if (!state.model) { setResult(null); return; }
    var priceEl = $("#resultPrice");
    priceEl.classList.add("is-updating");
    IPORT.api("/api/estimate", {
      method: "POST",
      body: {
        model: state.model, storage: state.storage || 128, battery: state.battery,
        screen: state.screen, body: state.body, repairs: state.repairs,
        functions: state.functions, kit: state.kit
      }
    }).then(function (data) {
      estimate = data.estimate;
      setResult(estimate);
    }).catch(function () {
      setResult(null);
    }).finally(function () {
      priceEl.classList.remove("is-updating");
    });
  }

  function setResult(est) {
    var priceEl = $("#resultPrice");
    var hintEl = $("#resultHint");
    var breakdown = $("#resultBreakdown");
    var actions = $("#resultActions");

    if (!est) {
      priceEl.textContent = "—";
      hintEl.textContent = "Выберите модель, чтобы увидеть оценку";
      breakdown.innerHTML = "";
      actions.style.display = "none";
      return;
    }

    priceEl.textContent = money(est.min) + " — " + money(est.max);
    hintEl.textContent = est.manual
      ? "Требуется ручная оценка: состояние устройства серьёзное, продавец посмотрит его лично."
      : "Диапазон предварительный. Финальная цена — после осмотра.";

    var rows = [];
    if (est.factors) {
      rows.push(["База модели", money(est.base)]);
      rows.push(["Аккумулятор", "×" + est.factors.battery.toFixed(2)]);
      rows.push(["Экран", "×" + est.factors.screen.toFixed(2)]);
      rows.push(["Корпус", "×" + est.factors.body.toFixed(2)]);
      rows.push(["Ремонты", "×" + est.factors.repairs.toFixed(2)]);
      rows.push(["Функции", "×" + est.factors.functions.toFixed(2)]);
      rows.push(["Комплект", "×" + est.factors.kit.toFixed(2)]);
    }
    breakdown.innerHTML = '<dl style="display:grid;gap:6px;font-size:13.5px;margin:0">' +
      rows.map(function (r) {
        return '<div style="display:flex;justify-content:space-between;gap:12px"><dt class="muted">' + esc(r[0]) + '</dt><dd style="margin:0">' + esc(r[1]) + "</dd></div>";
      }).join("") + "</dl>";

    actions.style.display = "flex";
    var tradeLink = $("#tradeLink");
    if (tradeLink) tradeLink.href = "./tradein.html?model=" + encodeURIComponent(state.model) + "&storage=" + (state.storage || 128);
    var tgLink = $("#tgLink");
    var shop = IPORT.getShop() && IPORT.getShop().shop;
    if (tgLink && shop && shop.telegram) tgLink.href = "https://t.me/" + shop.telegram;
  }

  /* ---------- Навигация ---------- */

  function next() {
    if (stepIndex < STEPS.length - 1) {
      stepIndex += 1;
      renderPanel();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      document.getElementById("leadSection").hidden = false;
      document.getElementById("leadSection").scrollIntoView({ behavior: "smooth" });
    }
  }
  function prev() {
    if (stepIndex > 0) {
      stepIndex -= 1;
      renderPanel();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function bind() {
    $("#nextBtn").addEventListener("click", next);
    $("#prevBtn").addEventListener("click", prev);

    $("#panel").addEventListener("click", function (e) {
      var opt = e.target.closest("[data-opt]");
      if (opt) {
        var key = opt.getAttribute("data-opt");
        var val = opt.getAttribute("data-value");
        state[key] = key === "storage" ? parseInt(val, 10) : val;
        renderPanel();
        scheduleEstimate();
        if (key === "model" || key === "storage") {
          setTimeout(function () { if (stepIndex < STEPS.length - 1) next(); }, 140);
        }
        return;
      }
      var bat = e.target.closest("[data-bat]");
      if (bat) {
        state.battery = parseInt(bat.getAttribute("data-bat"), 10);
        renderPanel();
        scheduleEstimate();
      }
    });

    $("#sellBtn").addEventListener("click", function () {
      document.getElementById("leadSection").hidden = false;
      document.getElementById("leadSection").scrollIntoView({ behavior: "smooth" });
    });

    // Отправка заявки
    var form = $("#leadForm");
    var ts = Date.now();
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var status = $("#lfStatus");
      var submit = $("#lfSubmit");
      var contact = form.contact.value.trim();
      if (!state.model) { status.textContent = "Сначала выберите модель устройства."; return; }
      if (contact.length < 3) { status.textContent = "Укажите контакт для связи."; return; }
      if (!$("#lfConsent").checked) { status.textContent = "Нужно согласие на обработку данных."; return; }

      var model = meta.models.filter(function (m) { return m.id === state.model; })[0];
      submit.disabled = true;
      submit.textContent = "Отправляем…";
      IPORT.api("/api/leads", {
        method: "POST",
        body: {
          type: "vykup",
          name: form.name.value.trim(),
          contact: contact,
          comment: form.comment.value.trim(),
          model: model ? model.name : state.model,
          storage: state.storage || 128,
          battery: state.battery,
          condition: state.screen + " / " + state.body,
          specs: (model ? model.name : "") + " " + (state.storage || 128) + " ГБ, экран: " + state.screen +
            ", корпус: " + state.body + ", ремонты: " + state.repairs +
            ", функции: " + state.functions + ", комплект: " + state.kit,
          screen: state.screen, body: state.body, repairs: state.repairs,
          functions: state.functions, kit: state.kit,
          photos: state.photos,
          page: "./sell.html",
          website: form.website.value,
          ts: ts,
          consent: true
        }
      }).then(function (res) {
        status.textContent = "Заявка отправлена. Номер: " + res.code + ". Продавец свяжется с вами.";
        submit.textContent = "Отправлено";
        IPORT.toast("Заявка на выкуп отправлена", "ok");
      }).catch(function (err) {
        status.textContent = err.message;
        submit.disabled = false;
        submit.textContent = "Отправить заявку";
      });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    IPORT.boot().then(function (data) {
      if (!data) return;
      meta = data;
      var qModel = IPORT.qs("model");
      if (qModel && meta.models.some(function (m) { return m.id === qModel; })) state.model = qModel;
      var qStorage = IPORT.qs("storage");
      if (qStorage) state.storage = parseInt(qStorage, 10);
      bind();
      renderPanel();
      if (state.model) requestEstimate();
    });
  });
})();
