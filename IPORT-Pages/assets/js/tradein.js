/* ============================================================
   I'PORT — конструктор обмена (trade-in)
   ============================================================ */

(function () {
  "use strict";

  var IPORT = window.IPORT;
  var $ = IPORT.$, esc = IPORT.esc, money = IPORT.money, icon = IPORT.icon;

  var meta = null;
  var products = [];
  var target = null;
  var calc = null;

  function fillModels() {
    var sel = $("#tiModel");
    sel.innerHTML = meta.models.map(function (m) {
      return '<option value="' + esc(m.id) + '">' + esc(m.name) + "</option>";
    }).join("");
    fillStorage();
  }

  function fillStorage() {
    var model = meta.models.filter(function (m) { return m.id === $("#tiModel").value; })[0];
    var sel = $("#tiStorage");
    sel.innerHTML = (model ? model.storages : [128]).map(function (s) {
      return '<option value="' + s + '">' + s + " ГБ</option>";
    }).join("");
  }

  function fillTargets() {
    var sel = $("#tiTarget");
    var list = products.filter(function (p) { return p.status === "in_stock" || p.status === "reserved"; });
    sel.innerHTML = '<option value="">— выберите устройство —</option>' + list.map(function (p) {
      return '<option value="' + p.id + '">' + esc(p.model + " " + p.storage + " ГБ, " + p.colorLabel + " — " + money(p.price)) + "</option>";
    }).join("");
    var to = IPORT.qs("to");
    if (to) {
      var found = list.filter(function (p) { return p.slug === to; })[0];
      if (found) { sel.value = String(found.id); }
    }
  }

  function params() {
    return {
      model: $("#tiModel").value,
      storage: parseInt($("#tiStorage").value, 10),
      battery: parseInt($("#tiBattery").value, 10),
      screen: $("#tiScreen").value,
      body: $("#tiBody").value,
      repairs: $("#tiRepairs").value,
      functions: "all",
      kit: "none"
    };
  }

  var pending = null;
  function recalc() {
    clearTimeout(pending);
    pending = setTimeout(doCalc, 220);
  }

  function doCalc() {
    var targetId = $("#tiTarget").value;
    target = products.filter(function (p) { return String(p.id) === String(targetId); })[0] || null;
    renderTarget();

    var body = { current: params(), targetProductId: target ? target.id : null };
    IPORT.api("/api/tradein", { method: "POST", body: body }).then(function (data) {
      calc = data;
      renderResult();
    }).catch(function () {
      calc = null;
      renderResult();
    });
  }

  function renderTarget() {
    var host = $("#targetPreview");
    if (!target) {
      host.innerHTML = '<p class="muted" style="font-size:14px">Выберите устройство из списка.</p>';
      return;
    }
    host.innerHTML =
      '<div class="row" style="gap:14px;align-items:center">' +
        (target.photo ? '<img src="' + esc(target.photo) + '" alt="" style="width:64px;height:auto">' : "") +
        "<div><div style=\"font-weight:700\">" + esc(target.model + " " + target.storage + " ГБ") + "</div>" +
        '<div class="muted" style="font-size:13px">' + esc(target.colorLabel + " · " + target.conditionLabel) + "</div>" +
        '<div style="font-weight:800;margin-top:4px">' + money(target.price) + "</div></div>" +
      "</div>";
  }

  function renderResult() {
    var extraEl = $("#tiExtra");
    var hintEl = $("#tiHint");
    var submit = $("#tiSubmit");

    if (!calc || !target) {
      extraEl.textContent = "—";
      hintEl.textContent = target ? "Заполните параметры слева" : "Выберите устройство справа";
      submit.disabled = true;
      return;
    }

    extraEl.textContent = money(calc.extra);
    hintEl.textContent = "Ваш телефон: " + money(calc.current.min) + " — " + money(calc.current.max) +
      ". Доплата от " + money(calc.extraMin) + " до " + money(calc.extraMax) + ".";
    submit.disabled = false;
  }

  function bind() {
    $("#tiModel").addEventListener("change", function () { fillStorage(); recalc(); });
    ["#tiStorage", "#tiBattery", "#tiScreen", "#tiBody", "#tiRepairs", "#tiTarget"].forEach(function (sel) {
      $(sel).addEventListener("change", recalc);
    });

    $("#tiSubmit").addEventListener("click", function () {
      if (!calc || !target) return;
      $("#leadSection").hidden = false;
      $("#leadSummary").textContent = target.model + " " + target.storage + " ГБ — доплата " + money(calc.extra) + ".";
      $("#leadSection").scrollIntoView({ behavior: "smooth" });
    });

    var ts = Date.now();
    $("#leadForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var status = $("#lfStatus");
      var submit = $("#lfSubmit");
      var form = $("#leadForm");
      var contact = form.contact.value.trim();
      if (!target) { status.textContent = "Выберите устройство."; return; }
      if (contact.length < 3) { status.textContent = "Укажите контакт для связи."; return; }
      if (!$("#lfConsent").checked) { status.textContent = "Нужно согласие на обработку данных."; return; }

      var model = meta.models.filter(function (m) { return m.id === $("#tiModel").value; })[0];
      submit.disabled = true;
      submit.textContent = "Отправляем…";

      IPORT.api("/api/leads", {
        method: "POST",
        body: {
          type: "obmen",
          name: form.name.value.trim(),
          contact: contact,
          comment: form.comment.value.trim(),
          model: model ? model.name : "",
          storage: parseInt($("#tiStorage").value, 10),
          battery: parseInt($("#tiBattery").value, 10),
          condition: $("#tiScreen").value + " / " + $("#tiBody").value,
          specs: (model ? model.name : "") + " " + $("#tiStorage").value + " ГБ",
          screen: $("#tiScreen").value, body: $("#tiBody").value, repairs: $("#tiRepairs").value,
          targetProductId: target.id,
          targetTitle: target.model + " " + target.storage + " ГБ, " + target.colorLabel,
          extraPrice: calc ? calc.extra : null,
          page: "./tradein.html",
          website: form.website.value,
          ts: ts,
          consent: true
        }
      }).then(function (res) {
        status.textContent = "Заявка отправлена. Номер: " + res.code;
        submit.textContent = "Отправлено";
        IPORT.toast("Заявка на обмен отправлена", "ok");
      }).catch(function (err) {
        status.textContent = err.message;
        submit.disabled = false;
        submit.textContent = "Отправить заявку";
      });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    $("#swapIcon").innerHTML = icon("swap", 26);
    IPORT.boot().then(function (data) {
      if (!data) return;
      meta = data;
      fillModels();
      var qm = IPORT.qs("model");
      if (qm && meta.models.some(function (m) { return m.id === qm; })) {
        $("#tiModel").value = qm;
        fillStorage();
      }
      var qs = IPORT.qs("storage");
      if (qs) $("#tiStorage").value = String(qs);

      return IPORT.api("/api/products?perPage=48&sort=price_asc&status=in_stock,reserved");
    }).then(function (data) {
      if (!data) return;
      products = data.items;
      fillTargets();
      bind();
      doCalc();
    });
  });
})();
