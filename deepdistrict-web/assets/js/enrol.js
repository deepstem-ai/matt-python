/* DeepDistrict — the short enrolment form opened from LINE course cards (since 6.5 r72).
   Sends ONE request to /api/enrol; staff see it in the back office (LINE → Menu & course cards → Enrolment forms). */
(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); };
  var q = new URLSearchParams(location.search), code = (q.get("c") || "").toUpperCase(), src = q.get("src") === "line" ? "line" : "web", tok = (q.get("u") || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40), linked = false;
  var D = window.DD_CONTENT || {}, courses = (D.courses || []).slice();
  var th = function (x) { return x && typeof x === "object" ? (x.th || x.en || "") : String(x || ""); };
  var form = $("#enrol"), sel = $("#course"), err = $("#err");
  var info = { open: true, cards: [], grades: ["ป.1", "ป.2", "ป.3", "ป.4", "ป.5", "ป.6", "ม.1", "ม.2", "ม.3", "ม.4", "ม.5", "ม.6", "มหาวิทยาลัย", "ทำงานแล้ว", "อื่น ๆ"] };

  function opt(v, t) { var o = document.createElement("option"); o.value = v; o.textContent = t; return o; }
  function fill() {
    while (sel.options.length > 1) sel.remove(1);
    var seen = {};
    if (info.cards.length) {
      var g = document.createElement("optgroup"); g.label = "⭐ คอร์สแนะนำ";
      info.cards.forEach(function (c) { seen[c.code] = 1; g.appendChild(opt(c.code, c.emoji + " " + c.title)); }); sel.appendChild(g);
    }
    var g2 = document.createElement("optgroup"); g2.label = "คอร์สทั้งหมด · All courses";
    courses.forEach(function (c) { if (!seen[c.code]) { seen[c.code] = 1; g2.appendChild(opt(c.code, c.code + " · " + th(c.title))); } });
    sel.appendChild(g2);
    sel.appendChild(opt("OTHER", "อื่น ๆ / ยังไม่แน่ใจ · Not sure yet"));
    if (code && !seen[code]) sel.appendChild(opt(code, code));
    if (code) sel.value = code;
    var gs = $("#grade"); info.grades.forEach(function (x) { gs.appendChild(opt(x, x)); });
    show();
  }
  function show() {
    var c = sel.value, card = info.cards.filter(function (x) { return x.code === c; })[0], sc = courses.filter(function (x) { return x.code === c; })[0];
    $("#picked").hidden = !(card || sc);
    if (card || sc) { $("#pe").textContent = card ? card.emoji : "📘"; $("#pt").textContent = card ? card.title : th(sc.title); $("#pc").textContent = c + (sc && sc.hours ? " · " + sc.hours + " ชั่วโมง" : ""); }
  }
  sel.addEventListener("change", show);
  document.querySelectorAll(".chips").forEach(function (box) {
    box.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var on = b.getAttribute("aria-pressed") !== "true";
      if (!box.hasAttribute("data-multi")) box.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  });
  function picked(group) { return Array.prototype.map.call(document.querySelectorAll('[data-group="' + group + '"] [aria-pressed="true"]'), function (b) { return b.getAttribute("data-v"); }); }

  var MSG = { course: "กรุณาเลือกคอร์ส · Choose a course", learner: "กรุณาใส่ชื่อผู้เรียน · Learner's name", phone: "ใส่เบอร์โทรหรือ LINE ID อย่างน้อยหนึ่งอย่าง · Phone or LINE ID",
    email: "อีเมลไม่ถูกต้อง · Check the email", agree: "กรุณาติ๊กยินยอม · Please tick to agree", closed: "ตอนนี้ปิดรับใบสมัครออนไลน์ · Closed for now", grade: "กรุณาเลือกชั้นเรียน · Choose the grade" };
  form.addEventListener("submit", function (e) {
    e.preventDefault(); err.textContent = "";
    form.querySelectorAll(".bad").forEach(function (x) { x.classList.remove("bad"); });
    var f = form.elements, c = sel.value, sc = courses.filter(function (x) { return x.code === c; })[0], card = info.cards.filter(function (x) { return x.code === c; })[0];
    if (!f.grade.value) { err.textContent = MSG.grade; f.grade.classList.add("bad"); f.grade.focus(); return; }
    var days = picked("days").join(" ") + (picked("times").length ? " · " + picked("times").join("/") : "");
    var body = { courseCode: c === "OTHER" ? "" : c, course: c === "OTHER" ? "ยังไม่แน่ใจ / อื่น ๆ" : (card ? card.title : sc ? th(sc.title) : ""), learner: f.learner.value, nick: f.nick.value,
      grade: f.grade.value, school: f.school.value, parent: f.parent.value, phone: f.phone.value, line: f.line.value, email: f.email.value,
      mode: picked("mode")[0] || "", days: days.trim(), note: f.note.value, website: f.website.value, agree: f.agree.checked, src: src };
    if (linked) body.u = tok;
    var btn = $("#go"); btn.disabled = true; btn.textContent = "กำลังส่ง…";
    fetch("../api/enrol", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", "X-DD": "1" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, status: r.status, d: d }; }); })
      .then(function (x) {
        btn.disabled = false; btn.textContent = "ส่งใบสมัคร · Send";
        if (x.ok) {
          form.hidden = true; $("#done").hidden = false; window.scrollTo(0, 0);
          if (x.d.updated) { $("#done h2").textContent = "แก้ไขใบสมัครเดิมให้แล้ว ขอบคุณค่ะ"; }
          if (x.d.linked) $("#done-line").hidden = false;
          return;
        }
        var k = x.d.field || (x.d.error === "closed" ? "closed" : "");
        err.textContent = MSG[k] || (x.status === 429 ? "ส่งบ่อยเกินไป ลองใหม่ใน 15 นาที · Try again later" : "ส่งไม่สำเร็จ ลองใหม่อีกครั้ง · Please try again");
        var el = { course: sel, learner: f.learner, phone: f.phone, email: f.email, agree: f.agree }[k]; if (el) { el.classList.add("bad"); el.focus(); }
      })
      .catch(function () { btn.disabled = false; btn.textContent = "ส่งใบสมัคร · Send"; err.textContent = "ไม่มีการเชื่อมต่อ ลองใหม่อีกครั้ง · No connection, try again"; });
  });

  fetch("../api/enrol" + (tok ? "?u=" + encodeURIComponent(tok) : ""), { credentials: "same-origin" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (d) { info.open = d.open; info.cards = d.cards || []; if (d.grades && d.grades.length) info.grades = d.grades; }
    if (!info.open) { form.hidden = true; $("#closed").hidden = false; return; }
    if (d && d.linked) {
      linked = true; $("#linked").hidden = false;
      $("#ph-star").textContent = ""; $("#hint").textContent = "* ต้องกรอก · ไม่ต้องใส่เบอร์หรือ LINE ID ก็ได้ เราจะตอบในแชท LINE ของคุณ";
    }
    fill();
  }).catch(fill);
})();
