/* ============================================================
   I'PORT — умный подбор
   ============================================================ */

(function () {
  "use strict";

  var IPORT = window.IPORT;
  var $ = IPORT.$, esc = IPORT.esc, money = IPORT.money;

  var stepIndex = 0;
  var answers = { budget: "", storage: "", size: "any", camera: false, battery: false, gaming: false, condition: "any" };

  var STEPS = [
    { key: "budget", title: "Какой бюджет?", hint: "Ориентировочная сумма на устройство", options: [
      { v: "25000", l: "до 25 000 ₽" }, { v: "40000", l: "до 40 000 ₽" },
      { v: "60000", l: "до 60 000 ₽" }, { v: "80000", l: "до 80 000 ₽" },
      { v: "150000", l: "больше 80 000 ₽" }
    ] },
    { key: "storage", title: "Сколько памяти нужно?", hint: "Минимальный объём", options: [
      { v: "128", l: "128 ГБ" }, { v: "256", l: "256 ГБ" },
      { v: "512", l: "512 ГБ" }, { v: "1024", l: "1 ТБ" }
    ] },
    { key: "size", title: "Какой размер экрана?", hint: "Можно не выбирать", options: [
      { v: "any", l: "Не важно" }, { v: "compact", l: "Компактный", s: "Удобно одной рукой" },
      { v: "standard", l: "Стандартный", s: "6,1–6,3″" }, { v: "large", l: "Большой", s: "6,7″ и больше" }
    ] },
    { key: "camera", title: "Насколько важна камера?", hint: "Фото и видео", options: [
      { v: "false", l: "Обычные фото" }, { v: "true", l: "Важна", s: "Хочу хорошую камеру" }
    ] },
    { key: "battery", title: "Важна автономность?", hint: "Сколько держит телефон", options: [
      { v: "false", l: "Не критично" }, { v: "true", l: "Важна", s: "До конца дня" }
    ] },
    { key: "gaming", title: "Играете в игры?", hint: "Производительность", options: [
      { v: "false", l: "Нет" }, { v: "true", l: "Да", s: "Нужен мощный чип" }
    ] },
    { key: "condition", title: "Новый или подержанный?", hint: "Состояние устройства", options: [
      { v: "any", l: "Не важно" }, { v: "new", l: "Только как новый", s: "Свежие модели" }
    ] }
  ];

  function renderSteps() {
    $("#steps").innerHTML = STEPS.map(function (s, i) {
      var cls = i < stepIndex ? "is-done" : (i === stepIndex ? "is-current" : "");
      return '<span class="wizard__step-dot ' + cls + '"></span>';
    }).join("");
  }

  function renderPanel() {
    var step = STEPS[stepIndex];
    var panel = $("#panel");
    var current = answers[step.key];

    panel.innerHTML =
      '<h2 class="wizard__q">' + esc(step.title) + "</h2>" +
      '<p class="muted" style="font-size:14px">' + esc(step.hint) + "</p>" +
      '<div class="options">' + step.options.map(function (o) {
        var active = String(current) === o.v;
        return '<button class="option' + (active ? " is-active" : "") + '" type="button" data-opt="' + step.key + '" data-value="' + esc(o.v) + '">' +
          "<span>" + esc(o.l) + "</span>" + (o.s ? "<small>" + esc(o.s) + "</small>" : "") + "</button>";
      }).join("") + "</div>";

    renderSteps();
    $("#prevBtn").style.visibility = stepIndex === 0 ? "hidden" : "visible";
    $("#nextBtn").textContent = stepIndex === STEPS.length - 1 ? "Подобрать" : "Далее →";
    renderAnswers();
  }

  function renderAnswers() {
    var host = $("#answers");
    var rows = [];
    if (answers.budget) rows.push(["Бюджет", "до " + money(parseInt(answers.budget, 10))]);
    if (answers.storage) rows.push(["Память", "от " + answers.storage + " ГБ"]);
    rows.push(["Размер", answers.size === "any" ? "не важно" : answers.size === "compact" ? "компактный" : answers.size === "large" ? "большой" : "стандартный"]);
    rows.push(["Камера", answers.camera ? "важна" : "не критично"]);
    rows.push(["Автономность", answers.battery ? "важна" : "не критично"]);
    rows.push(["Игры", answers.gaming ? "да" : "нет"]);
    rows.push(["Состояние", answers.condition === "new" ? "как новый" : "не важно"]);

    host.innerHTML = rows.map(function (r) {
      return '<div style="display:flex;justify-content:space-between;gap:12px"><span class="muted">' + esc(r[0]) + "</span><b>" + esc(r[1]) + "</b></div>";
    }).join("");
  }

  function runPick() {
    var host = $("#results");
    host.innerHTML = '<div class="skeleton" style="height:260px"></div>';
    IPORT.api("/api/pick", {
      method: "POST",
      body: {
        budget: parseInt(answers.budget, 10) || 0,
        storage: parseInt(answers.storage, 10) || 128,
        size: answers.size,
        camera: answers.camera,
        battery: answers.battery,
        gaming: answers.gaming,
        condition: answers.condition
      }
    }).then(function (data) {
      if (!data.items.length) {
        host.innerHTML = '<div class="empty-state"><h2 class="h3">Подходящих устройств сейчас нет</h2>' +
          '<p class="muted">Оставьте заявку — сообщим, когда появится подходящий вариант.</p>' +
          '<button class="btn btn--primary" type="button" id="restockBtn">Оставить заявку на поступление</button></div>';
        $("#restockBtn").addEventListener("click", openRestock);
        return;
      }
      host.innerHTML = '<h2 class="h2" style="margin-bottom:18px">Мы подобрали</h2>' +
        data.items.map(function (it) {
          return '<article class="card" style="margin-bottom:16px;display:grid;gap:14px">' +
            '<div class="row between" style="align-items:flex-start">' +
              "<div><h3 class=\"h3\">" + esc(it.model.name) + "</h3>" +
              '<p class="muted" style="font-size:14px;margin-top:4px">' + esc(it.model.screen + " · " + it.model.chip + " · " + it.model.camera) + "</p></div>" +
              '<div class="stack" style="gap:8px;min-width:140px">' +
                it.reasons.map(function (r) { return '<span class="badge badge--dim">' + esc(r) + "</span>"; }).join("") +
              "</div>" +
            "</div>" +
            '<div class="grid grid--3">' + it.offers.map(function (o) { return IPORT.productCard(o, { reveal: false }); }).join("") + "</div>" +
          "</article>";
        }).join("");
      host.scrollIntoView({ behavior: "smooth" });
    }).catch(function (e) {
      host.innerHTML = '<div class="empty-state"><p>' + esc(e.message) + "</p></div>";
    });
  }

  function openRestock() {
    var wrap = document.createElement("div");
    wrap.className = "modal-backdrop";
    wrap.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true" aria-label="Заявка на поступление">' +
        '<div class="modal__head"><h2 class="h3">Заявка на поступление</h2>' +
        '<button class="icon-btn" type="button" data-close aria-label="Закрыть">✕</button></div>' +
        '<form class="stack gap-sm" id="restockForm">' +
          '<div class="field"><label for="rsName">Имя</label><input class="input" id="rsName" name="name"></div>' +
          '<div class="field"><label for="rsContact">Контакт *</label><input class="input" id="rsContact" name="contact" required></div>' +
          '<div class="field"><label for="rsComment">Что ищете</label><textarea class="textarea" id="rsComment" name="comment"></textarea></div>' +
          '<label class="row" style="gap:8px;font-size:13px;align-items:flex-start"><input type="checkbox" id="rsConsent" required style="margin-top:3px">' +
          "<span class=\"muted\">Согласен на обработку персональных данных</span></label>" +
          '<button class="btn btn--primary btn--block" type="submit">Отправить</button>' +
          '<p id="rsStatus" role="status" style="font-size:13px"></p>' +
        "</form></div>";
    document.body.appendChild(wrap);
    requestAnimationFrame(function () { wrap.classList.add("is-open"); });
    function close() { wrap.classList.remove("is-open"); setTimeout(function () { wrap.remove(); }, 220); }
    wrap.addEventListener("click", function (e) { if (e.target === wrap || e.target.closest("[data-close]")) close(); });

    var ts = Date.now();
    $("#restockForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var contact = $("#rsContact").value.trim();
      if (contact.length < 3) { $("#rsStatus").textContent = "Укажите контакт."; return; }
      IPORT.api("/api/leads", {
        method: "POST",
        body: {
          type: "restock", name: $("#rsName").value.trim(), contact: contact,
          comment: $("#rsComment").value.trim(),
          specs: "Бюджет до " + money(parseInt(answers.budget, 10) || 0) + ", от " + answers.storage + " ГБ",
          page: "./pick.html", ts: ts, consent: true
        }
      }).then(function (res) {
        $("#rsStatus").textContent = "Заявка принята: " + res.code;
        IPORT.toast("Сообщим, когда появится подходящий вариант", "ok");
        setTimeout(close, 1400);
      }).catch(function (err) { $("#rsStatus").textContent = err.message; });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    IPORT.boot().then(function (data) {
      if (!data) return;
      renderPanel();
      $("#nextBtn").addEventListener("click", function () {
        if (stepIndex < STEPS.length - 1) { stepIndex += 1; renderPanel(); }
        else runPick();
      });
      $("#prevBtn").addEventListener("click", function () {
        if (stepIndex > 0) { stepIndex -= 1; renderPanel(); }
      });
      $("#panel").addEventListener("click", function (e) {
        var opt = e.target.closest("[data-opt]");
        if (!opt) return;
        var key = opt.getAttribute("data-opt");
        var val = opt.getAttribute("data-value");
        answers[key] = (val === "true") ? true : (val === "false" ? false : val);
        renderPanel();
        if (stepIndex < STEPS.length - 1) setTimeout(function () { stepIndex += 1; renderPanel(); }, 140);
      });
      IPORT.bindCardEvents(document);
    });
  });
})();
