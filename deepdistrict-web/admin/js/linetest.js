/* DeepDistrict back office — 🧪 LINE test (r77.013)
   Pick any learner or parent and see exactly what LINE would answer them (ตาราง / ชั่วโมง / สรุป / เมนู),
   the latest lesson summary, and who summaries go to. Nothing is sent and nothing is changed —
   it works on the live site, with no local copy of the app or the data. */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc, $ = A.$, $$ = A.$$;
  var S = { uid: "", word: "hours", lang: "th", q: "" };
  var WORDS = [["schedule", "📅", "ตาราง", "Schedule"], ["hours", "⏳", "ชั่วโมง", "Hours"], ["summary", "📝", "สรุป", "Summary"], ["menu", "☰", "เมนู", "Menu"], ["lesson", "📘", "สรุปคาบล่าสุด (อัตโนมัติ)", "Latest lesson summary (automatic)"]];

  function people() {
    return (A.db.users || []).filter(function (u) { return (u.role === "student" || u.role === "parent") && u.active !== false; })
      .sort(function (a, b) { var x = A.lineState ? A.lineState(a.id) : "", y = A.lineState ? A.lineState(b.id) : ""; return (y === "ok") - (x === "ok") || (a.nick || a.name || "").localeCompare(b.nick || b.name || ""); });
  }
  function listHtml() {
    var q = S.q.toLowerCase();
    return people().filter(function (u) { return !q || ((u.name || "") + " " + (u.nick || "")).toLowerCase().indexOf(q) >= 0; }).map(function (u) {
      var on = A.lineState && A.lineState(u.id) === "ok";
      return '<button type="button" class="ltp' + (u.id === S.uid ? " is-on" : "") + '" data-ltu="' + esc(u.id) + '"><b>' + esc(u.nick || u.name) + "</b>" +
        '<small class="muted">' + esc(u.role === "parent" ? L("parent", "ผู้ปกครอง") : L("learner", "นักเรียน")) + (on ? ' · <span class="ltp__ok">LINE ✓</span>' : "") + "</small></button>";
    }).join("") || '<p class="muted small">' + L("Nobody found", "ไม่พบรายชื่อ") + "</p>";
  }
  function lineHtml(text, first) {   // one card: first line bold, [buttons] as chips
    var out = "", chips = [], num = "";
    String(text || "").split("\n").forEach(function (ln, i) {
      var m = ln.match(/^\[(.+)\]$/);
      if (m) { chips.push('<span class="ltc__btn">' + esc(m[1]) + "</span>"); return; }
      if (!ln.trim()) return;
      if (i > 0 && /^[\d.,]+( ?(h|ชม\.?))?$/.test(ln.trim())) { num = ln.trim(); return; }   // a big number: shown with the label after it
      var t = num ? '<span class="ltc__n"><b>' + esc(num) + "</b> " + esc(ln) + "</span>" : esc(ln); num = "";
      out += i === 0 && first ? '<p class="ltc__alt">' + t + "</p>" : "<p>" + t + "</p>";
    });
    return out + (chips.length ? '<div class="ltc__btns">' + chips.join("") + "</div>" : "");
  }
  function draw(r) {
    var box = $("[data-lt-out]"); if (!box) return;
    if (!r) { box.innerHTML = '<p class="muted">' + L("Choose a person on the left.", "เลือกรายชื่อทางซ้าย") + "</p>"; return; }
    var w = WORDS.filter(function (x) { return x[0] === S.word; })[0];
    var typed = S.word === "lesson" ? "" : '<p class="phone__msg phone__msg--me">' + esc(S.lang === "en" ? w[3].toLowerCase() : w[2]) + "</p>";
    var msgs = (r.messages || []).map(function (m) {
      return m.kind === "card" ? '<div class="ltc">' + lineHtml(m.text, true) + "</div>" : '<p class="phone__msg">' + esc(m.text).replace(/\n/g, "<br>") + "</p>";
    }).join("");
    var stat = '<ul class="lt-facts">' +
      "<li>" + (r.lineOk ? "✅ " + L("Connected on LINE — this is what they get", "เชื่อม LINE แล้ว — นี่คือสิ่งที่เขาจะได้รับ") : "⚪ " + L("Not connected on LINE — in real LINE they would be asked to connect first; the preview shows what they would get once connected", "ยังไม่เชื่อม LINE — ใน LINE จริงจะถูกขอให้เชื่อมก่อน ตัวอย่างนี้คือสิ่งที่จะได้หลังเชื่อม")) + "</li>" +
      (r.family && r.family.length > 1 ? "<li>👪 " + L("Answers cover: ", "คำตอบรวมของ: ") + r.family.map(esc).join(", ") + "</li>" : "") +
      (r.summaryTo && r.summaryTo.length ? "<li>📘 " + L("Lesson summaries go to: ", "สรุปการเรียนส่งถึง: ") + r.summaryTo.map(function (t) { return esc(t.name) + (t.line ? " ✓ LINE" : L(" (no LINE: inbox / email)", " (ไม่มี LINE: ในระบบ / อีเมล)")); }).join(", ") + "</li>" : "") +
      (r.summaryOn === false ? "<li>⏸ " + L("Automatic lesson summaries are switched off (Lesson summaries & settings).", "ปิดการส่งสรุปการเรียนอัตโนมัติอยู่ (สรุปการเรียนและตั้งค่า)") + "</li>" : "") +
      (r.note ? "<li>ℹ️ " + esc(r.note) + "</li>" : "") + "</ul>";
    box.innerHTML = stat + '<figure class="lk__pv"><div class="phone"><div class="phone__top">‹ DEEP District</div><div class="phone__chat">' + typed + (msgs || '<p class="phone__msg phone__msg--off">' + L("(no answer)", "(ไม่มีคำตอบ)") + "</p>") +
      '</div><div class="phone__bar">☰ ' + L("Menu", "เมนู") + "</div></div><figcaption class=\"muted small\">🧪 " + L("Test only — nothing was sent, nothing was changed.", "ทดสอบเท่านั้น — ไม่ได้ส่งจริง ไม่ได้แก้ข้อมูล") + "</figcaption></figure>";
  }
  function run() {
    $$("[data-ltw]").forEach(function (b) { b.classList.toggle("is-on", b.getAttribute("data-ltw") === S.word); });
    $$("[data-ltl]").forEach(function (b) { b.classList.toggle("is-on", b.getAttribute("data-ltl") === S.lang); });
    if (!S.uid) return draw(null);
    var box = $("[data-lt-out]"); if (box) box.innerHTML = '<p class="muted">' + L("Loading…", "กำลังโหลด…") + "</p>";
    A.api("GET", "line/simulate?uid=" + encodeURIComponent(S.uid) + "&word=" + S.word + "&lang=" + S.lang).then(draw).catch(function (e) { if (box) box.innerHTML = '<p class="err">' + esc(e.message) + "</p>"; });
  }

  A.pages.linetest = function (q) {
    if (!A.isAdmin()) return A.pages.dashboard(new URLSearchParams());
    S.uid = (q && q.get && q.get("u")) || S.uid;
    return {
      title: L("Test LINE", "ทดสอบ LINE"),
      html: A.lineTabs("linetest") +
        '<p class="muted lt-intro">🧪 ' + L("See exactly what LINE answers a learner or parent — without sending anything. Works on the live site; nothing to install.", "ดูว่า LINE จะตอบนักเรียนหรือผู้ปกครองแต่ละคนว่าอะไร โดยไม่ส่งจริง ใช้บนเว็บจริงได้เลย ไม่ต้องติดตั้งอะไร") + "</p>" +
        '<div class="lt"><aside class="lt__side box"><input type="search" class="search" data-ltq placeholder="' + esc(L("Search a name…", "ค้นหาชื่อ…")) + '"><div class="lt__list" data-lt-list>' + listHtml() + "</div></aside>" +
        '<section class="lt__main"><div class="lt__bar"><span class="seg">' + WORDS.map(function (w) { return '<button type="button" data-ltw="' + w[0] + '">' + w[1] + " " + esc(L(w[3], w[2])) + "</button>"; }).join("") + "</span>" +
        '<span class="seg"><button type="button" data-ltl="th">ไทย</button><button type="button" data-ltl="en">EN</button></span></div><div data-lt-out></div></section></div>',
      after: run
    };
  };
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-ltu]");
    if (b) { S.uid = b.getAttribute("data-ltu"); $$("[data-ltu]").forEach(function (x) { x.classList.toggle("is-on", x === b); }); return run(); }
    if ((b = e.target.closest("[data-ltw]"))) { S.word = b.getAttribute("data-ltw"); return run(); }
    if ((b = e.target.closest("[data-ltl]"))) { S.lang = b.getAttribute("data-ltl"); return run(); }
  });
  document.addEventListener("input", function (e) {
    if (e.target.matches && e.target.matches("[data-ltq]")) { S.q = e.target.value; var l = $("[data-lt-list]"); if (l) l.innerHTML = listHtml(); }
  });
})();
