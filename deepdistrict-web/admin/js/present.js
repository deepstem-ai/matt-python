/* ==========================================================================
   DeepDistrict — present a question set over Zoom (staff only)
   present.html?set=ID            the shared screen: one question at a time, big type, NO answers. The data comes from
                                  /api/exam/present, which strips answers exactly as the learners' view does, so nothing
                                  in this page's DOM (or memory) knows the key until the teacher clicks "Reveal answer".
   present.html?set=ID&answers=1  the teacher's answer screen (a second window / monitor / phone): the answer, why each
                                  option is right or wrong, the theory, the Thai translation, the explanation, model
                                  answers and rubrics. It follows the presenter through a BroadcastChannel.
   ========================================================================== */
(function () {
  "use strict";
  var M = window.DDMedia, T = window.DDExamTools || { mathText: function (h) { return h; } };
  var esc = M.esc, root = document.getElementById("present");
  var lang = (function () { try { return localStorage.getItem("dd-admin-lang") || "en"; } catch (e) { return "en"; } })();
  var L = function (en, th) { return lang === "th" ? th : en; };
  var LET = ["A", "B", "C", "D", "E", "F", "G"];
  var q = new URLSearchParams(location.search), setId = q.get("set") || "", answerMode = q.get("answers") === "1";
  var D = null, idx = 0, key = null, revealed = false, follow = true, timer = null, left = null, mode = "off", perQ = 60, chan = null;
  function store(k, v) { try { if (v === undefined) return localStorage.getItem("dd-present-" + k); localStorage.setItem("dd-present-" + k, v); } catch (e) { return null; } }
  function theme(t) {
    if (t) store("theme", t);
    t = t || store("theme") || (function () { try { return localStorage.getItem("dd-admin-theme"); } catch (e) { return null; } })() || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", t === "dark" ? "dark" : "light");
  }
  function scale(d) { var s = Math.max(0.8, Math.min(2.2, (+store("scale") || 1.25) + (d || 0))); store("scale", String(s)); document.documentElement.style.setProperty("--pr-scale", s); }
  theme(); scale(0);
  document.documentElement.lang = lang;
  function api(path) {
    return fetch("../api/" + path, { credentials: "same-origin" }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || r.status); e.status = r.status; throw e; } return j; }); });
  }
  function getMedia(n) { return api("exam/media?f=" + encodeURIComponent(n)).then(function (d) { return d.data; }); }
  function uline(h) { return String(h).replace(/\[\[([^\]]+)\]\]/g, '<u class="ul-part">$1</u>'); }
  function mathy(it) { return it.kind === "sat-m" || it.subject === "math" || it.subject === "sci"; }
  function tx(it, s) { var h = uline(esc(s)); return mathy(it) ? T.mathText(h) : h; }
  function para(it, s) { return String(s || "").split(/\n+/).filter(Boolean).map(function (l) { return "<p>" + tx(it, l) + "</p>"; }).join(""); }
  function bi(x) { return x ? esc(lang === "th" ? x.th || x.en || "" : x.en || x.th || "") + (x.en && x.th ? '<span class="pr-alt">' + esc(lang === "th" ? x.en : x.th) + "</span>" : "") : ""; }
  function table(t) { return t && t.rows && t.rows.length ? M.html([{ type: "table", caption: t.title, header: t.rows[0], rows: t.rows.slice(1) }], { L: L }) : ""; }
  function media(it) { return M.html(it.media || [], { L: L }) + table(it.table) + (it.image ? '<figure class="ddm"><div class="ddm-paper"><img class="ddm-img" src="' + esc(it.image) + '" alt=""></div></figure>' : ""); }
  function secOf(i) { var id = (D.items[i] || {}).id; return (D.sections || []).filter(function (s) { return (s.ids || []).indexOf(id) !== -1; })[0] || null; }
  function secTitle(s) { return s ? (lang === "th" && s.titleTh ? s.titleTh : s.title) : ""; }

  /* ------------------------------------------------------------ one question, without answers */
  function question(it) {
    var k = it.kind;
    if (k === "toefl-r") {
      if (it.task === "ctw") return (it.title ? "<h2>" + esc(it.title) + "</h2>" : "") + '<p class="pr-ctw">' + (it.parts || []).map(function (p) { return p[0] === "t" ? esc(p[1]) : "<b>" + esc(p[1]) + '</b><span class="pr-gap">' + new Array(p[2] + 1).join("_") + "</span>"; }).join("") + "</p>" + media(it);
      return '<div class="pr-split"><section class="pr-passage">' + (it.title ? "<h2>" + esc(it.title) + "</h2>" : "") + para(it, it.text) + media(it) + '</section><section class="pr-qs">' +
        (it.questions || []).map(function (x, i) { return '<div class="pr-q"><p class="pr-stem"><b>' + (i + 1) + ".</b> " + esc(x.text) + "</p>" + opts(it, x.choices) + "</div>"; }).join("") + "</section></div>";
    }
    if (k === "ielts-r") {
      var n = 0;
      return '<div class="pr-split"><section class="pr-passage"><h2>' + esc(it.title) + "</h2>" + (it.paragraphs || []).map(function (p, i) { return "<p>" + (it.labelled ? "<b>" + LET[i] + "</b> " : "") + esc(p) + "</p>"; }).join("") + media(it) + '</section><section class="pr-qs">' +
        (it.groups || []).map(function (g) {
          return '<div class="pr-group"><p class="pr-instr">' + esc(g.instructions || "") + "</p>" + (g.context ? para(it, g.context) : "") +
            (g.options && g.options.length && !/^(tfng|ynng|mcq|mcq-multi|matching-info)$/.test(g.type) ? '<ul class="pr-box">' + g.options.map(function (o) { return "<li><b>" + esc(o.key) + "</b> " + esc(o.text) + "</li>"; }).join("") + "</ul>" : "") +
            g.questions.map(function (x) { n++; return '<div class="pr-q"><p class="pr-stem"><b>' + n + ".</b> " + esc(x.text) + "</p>" + (x.options ? opts(it, x.options.map(function (o) { return o.text; }), x.options.map(function (o) { return o.key; })) : "") + "</div>"; }).join("") + "</div>";
        }).join("") + "</section></div>";
    }
    if (k === "ielts-w") return para(it, it.prompt) + media(it);
    var hasP = it.passage || (it.media && it.media.length) || (it.table && it.table.rows) || it.image;
    return (hasP ? '<div class="pr-split"><section class="pr-passage">' + para(it, it.passage) + media(it) + '</section><section class="pr-qs">' : "") +
      '<p class="pr-stem">' + tx(it, it.stem) + "</p>" +
      (it.format === "fill" || it.format === "spr" ? '<p class="pr-blank">' + L("Answer: ", "คำตอบ: ") + "________" + (it.unit ? " " + esc(it.unit) : "") + "</p>" :
        it.format === "written" ? '<p class="pr-blank">' + L("Written answer", "เขียนตอบ") + (it.marks ? " · " + it.marks + L(" marks", " คะแนน") : "") + "</p>" : opts(it, it.choices)) + (hasP ? "</section></div>" : "");
  }
  function opts(it, cs, keys) { return '<ol class="pr-opts">' + (cs || []).map(function (c, i) { return '<li><b class="pr-let">' + esc(keys ? keys[i] : LET[i]) + "</b><span>" + tx(it, c) + "</span></li>"; }).join("") + "</ol>"; }

  /* ------------------------------------------------------------ the answer (answer screen, and "Reveal" on the shared screen) */
  function why(w) { return w && (w.en || w.th) ? '<span class="pr-why">' + bi(w) + "</span>" : ""; }
  function trans(tr) {
    if (!tr) return "";
    return '<div class="pr-a__blk"><h4>' + L("Thai translation", "คำแปลภาษาไทย") + "</h4>" + (tr.text ? "<p>" + esc(tr.text) + "</p>" : "") + (tr.passage ? "<p>" + esc(tr.passage) + "</p>" : "") + (tr.stem ? "<p><b>" + esc(tr.stem) + "</b></p>" : "") +
      (tr.choices ? "<ol class=\"pr-opts pr-opts--sm\">" + tr.choices.map(function (c, i) { return '<li><b class="pr-let">' + LET[i] + "</b><span>" + esc(c) + "</span></li>"; }).join("") + "</ol>" : "") + "</div>";
  }
  function teach(x) {
    return (x.explanation && (x.explanation.en || x.explanation.th) ? '<div class="pr-a__blk"><h4>' + L("Explanation", "คำอธิบาย") + "</h4><p>" + bi(x.explanation) + "</p></div>" : "") +
      (x.theory ? '<div class="pr-a__blk"><h4>' + L("Theory", "หลักการ") + "</h4><p>" + bi(x.theory) + "</p></div>" : "") + trans(x.translation);
  }
  function choiceAns(it, cs, a, ww) {
    return '<ol class="pr-opts pr-opts--ans">' + (cs || []).map(function (c, i) { var ok = i === a; return '<li class="' + (ok ? "is-ok" : "is-no") + '"><b class="pr-let">' + LET[i] + "</b><span>" + tx(it, c) + (ok ? ' <b class="pr-mark">✓ ' + L("correct", "ถูก") + "</b>" : "") + why((ww || [])[i]) + "</span></li>"; }).join("") + "</ol>";
  }
  function answer(it, short) {
    var k = it.kind;
    if (k === "toefl-r") {
      if (it.task === "ctw") return '<p class="pr-a__key">' + (it.parts || []).filter(function (p) { return p[0] === "g"; }).map(function (p) { return "<b>" + esc(p[1]) + "<u>" + esc(((it.answers || [])[p[3]] || [""])[0]) + "</u></b>"; }).join(" · ") + "</p>";
      return (it.questions || []).map(function (x, i) { return '<div class="pr-a__q"><p><b>' + (i + 1) + ".</b> " + esc(x.text) + "</p>" + choiceAns(it, x.choices, x.answer, x.wrongWhy) + (short ? "" : teach(x)) + "</div>"; }).join("");
    }
    if (k === "ielts-r") { var n = 0; return '<ol class="pr-a__list">' + (it.groups || []).map(function (g) { return g.questions.map(function (x) { n++; return '<li value="' + n + '"><b>' + esc((x.answer || []).join(" / ")) + "</b> <small>" + esc(x.text) + "</small></li>"; }).join(""); }).join("") + "</ol>" + (short ? "" : teach(it)); }
    if (it.format === "written") return '<div class="pr-a__blk"><h4>' + L("Model answer", "คำตอบตัวอย่าง") + "</h4><p>" + bi(it.model) + "</p></div>" + '<div class="pr-a__blk"><h4>' + L("Rubric", "เกณฑ์การให้คะแนน") + " · " + (it.marks || 1) + L(" marks", " คะแนน") + "</h4><p>" + bi(it.rubric) + "</p></div>" + (short ? "" : teach(it));
    if (it.format === "fill" || it.format === "spr") return '<p class="pr-a__key">' + esc((it.accept || []).join(" / ")) + (it.unit ? " " + esc(it.unit) : "") + "</p>" + (short ? teach({ explanation: it.explanation }) : teach(it));
    return choiceAns(it, it.choices, it.answer, short ? null : it.wrongWhy) + (short ? teach({ explanation: it.explanation }) : teach(it));
  }

  /* ------------------------------------------------------------ presenter */
  function fmt(s) { s = Math.max(0, s | 0); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
  function startTimer(reset) {
    clearInterval(timer); timer = null;
    var tEl = document.querySelector("[data-time]");
    if (mode === "off") { if (tEl) tEl.textContent = ""; return; }
    if (reset || left == null) { var s = secOf(idx); left = mode === "question" ? perQ : ((s && s.minutes) || (D.set.minutes || 0)) * 60; }
    function show() { if (tEl) { tEl.textContent = fmt(left); tEl.classList.toggle("is-low", left <= 30); tEl.classList.toggle("is-up", left <= 0); } }
    show();
    timer = setInterval(function () { left--; show(); if (left <= 0) { clearInterval(timer); timer = null; } }, 1000);
  }
  function go(i, from) {
    if (!D || i < 0 || i >= D.items.length) return;
    var prevSec = secOf(idx);
    idx = i; revealed = false;
    if (answerMode) drawAnswers(); else { drawStage(); if (mode === "question" || (mode === "section" && secOf(idx) !== prevSec)) startTimer(true); }
    if (!answerMode && chan && from !== "remote") chan.postMessage({ type: "go", i: idx });
  }
  function bar() {
    return '<header class="pr-top"><div class="pr-top__t"><b>' + esc(lang === "th" && D.set.titleTh ? D.set.titleTh : D.set.title) + '</b><small data-sec></small></div>' +
      '<div class="pr-top__c"><span class="pr-count" data-count></span><span class="pr-time" data-time aria-live="off"></span></div>' +
      '<div class="pr-top__r"><label class="pr-ctl">' + L("Timer", "จับเวลา") + ' <select data-timer><option value="off">' + L("off", "ปิด") + '</option><option value="question">' + L("per question", "ต่อข้อ") + '</option><option value="section">' + L("per section", "ต่อตอน") + "</option></select></label>" +
      '<input type="number" class="pr-sec" min="10" max="900" step="10" value="' + perQ + '" data-perq aria-label="' + esc(L("Seconds per question", "วินาทีต่อข้อ")) + '" hidden>' +
      '<button type="button" class="pr-btn" data-size="-0.1" aria-label="' + esc(L("Smaller text", "ตัวอักษรเล็กลง")) + '">A−</button><button type="button" class="pr-btn" data-size="0.1" aria-label="' + esc(L("Larger text", "ตัวอักษรใหญ่ขึ้น")) + '">A+</button>' +
      '<button type="button" class="pr-btn" data-themebtn aria-label="' + esc(L("Light / dark", "สว่าง / มืด")) + '">' + L("Light / dark", "สว่าง / มืด") + "</button>" +
      '<button type="button" class="pr-btn" data-grid aria-expanded="false">' + L("Questions", "ข้อ") + " ▾</button>" +
      '<button type="button" class="pr-btn" data-answers>' + L("Open answer screen", "เปิดหน้าจอเฉลย") + "</button>" +
      '<button type="button" class="pr-btn pr-btn--warn" data-reveal>' + L("Reveal answer to class", "เฉลยให้นักเรียนดู") + "</button>" +
      '<button type="button" class="pr-btn" data-full aria-label="' + esc(L("Full screen", "เต็มจอ")) + '">⛶</button></div></header><nav class="pr-grid" data-gridbox hidden></nav>';
  }
  function grid() {
    var last = null;
    return D.items.map(function (it, i) { var s = secOf(i), h = s && s !== last ? '<span class="pr-grid__sec">' + esc(secTitle(s)) + "</span>" : ""; last = s; return h + '<button type="button" data-go="' + i + '"' + (i === idx ? ' class="cur" aria-current="true"' : "") + ">" + (i + 1) + "</button>"; }).join("");
  }
  function drawStage() {
    var it = D.items[idx], s = secOf(idx);
    document.querySelector("[data-count]").textContent = L("Question ", "ข้อ ") + (idx + 1) + " / " + D.items.length;
    document.querySelector("[data-sec]").textContent = s ? secTitle(s) + (s.minutes ? " · " + s.minutes + L(" min", " นาที") : "") : "";
    document.querySelector("[data-gridbox]").innerHTML = grid();
    var st = document.querySelector("[data-stage]");
    st.innerHTML = '<article class="pr-card"><div class="pr-num">' + (idx + 1) + "</div>" + question(it) + "</article>" + '<div class="pr-reveal" data-revealbox hidden></div>';
    M.hydrate(st, getMedia);
    document.querySelector("[data-reveal]").textContent = L("Reveal answer to class", "เฉลยให้นักเรียนดู");
  }
  function reveal() {
    var box = document.querySelector("[data-revealbox]"), b = document.querySelector("[data-reveal]");
    if (revealed) { revealed = false; box.hidden = true; box.innerHTML = ""; b.textContent = L("Reveal answer to class", "เฉลยให้นักเรียนดู"); return; }
    (key ? Promise.resolve(key) : api("exam/present-key?set=" + encodeURIComponent(setId)).then(function (d) { key = {}; d.items.forEach(function (x) { key[x.id] = x; }); return key; })).then(function () {
      var it = key[D.items[idx].id]; if (!it) return;
      revealed = true; box.hidden = false; box.innerHTML = "<h3>" + L("Answer", "เฉลย") + "</h3>" + answer(it, true); M.hydrate(box, getMedia);
      b.textContent = L("Hide answer", "ซ่อนเฉลย"); if (box.scrollIntoView) box.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }).catch(function (e) { alert(e.message); });
  }
  function presenter() {
    root.innerHTML = bar() + '<main class="pr-stage" data-stage></main><footer class="pr-foot"><button type="button" class="pr-btn" data-prev>← ' + L("Previous", "ก่อนหน้า") + '</button><small class="pr-hint">' + L("← → keys · F full screen", "ปุ่ม ← → · F เต็มจอ") + '</small><button type="button" class="pr-btn pr-btn--primary" data-next>' + L("Next", "ถัดไป") + " →</button></footer>";
    var $ = function (s) { return document.querySelector(s); };
    $("[data-prev]").onclick = function () { go(idx - 1); };
    $("[data-next]").onclick = function () { go(idx + 1); };
    $("[data-reveal]").onclick = reveal;
    $("[data-answers]").onclick = function () { window.open("present.html?set=" + encodeURIComponent(setId) + "&answers=1", "dd-answers-" + setId, "width=760,height=900"); };
    $("[data-themebtn]").onclick = function () { theme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark"); drawStage(); };
    $("[data-full]").onclick = function () { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen(); };
    Array.prototype.forEach.call(document.querySelectorAll("[data-size]"), function (b) { b.onclick = function () { scale(+b.getAttribute("data-size")); }; });
    $("[data-grid]").onclick = function () { var g = $("[data-gridbox]"); g.hidden = !g.hidden; this.setAttribute("aria-expanded", !g.hidden); };
    $("[data-gridbox]").onclick = function (e) { var b = e.target.closest("[data-go]"); if (b) { go(+b.getAttribute("data-go")); $("[data-gridbox]").hidden = true; } };
    $("[data-timer]").onchange = function () { mode = this.value; $("[data-perq]").hidden = mode !== "question"; startTimer(true); };
    $("[data-perq]").onchange = function () { perQ = Math.max(10, +this.value || 60); if (mode === "question") startTimer(true); };
    document.addEventListener("keydown", function (e) {
      if (/INPUT|SELECT|TEXTAREA/.test((e.target || {}).tagName)) return;
      if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") { e.preventDefault(); go(idx + 1); }
      else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); go(idx - 1); }
      else if (e.key === "f" || e.key === "F") $("[data-full]").click();
    });
    if (chan) chan.onmessage = function (e) { if (e.data && e.data.type === "hello") chan.postMessage({ type: "go", i: idx }); };
    drawStage();
  }

  /* ------------------------------------------------------------ answer screen (second window) */
  function drawAnswers() {
    var it = key[D.items[idx].id] || D.items[idx], s = secOf(idx);
    root.innerHTML = '<header class="pr-top pr-top--ans"><div class="pr-top__t"><b>' + L("Answer screen", "หน้าจอเฉลย") + " · " + esc(D.set.title) + "</b><small>" + esc(s ? secTitle(s) : "") + "</small></div>" +
      '<div class="pr-top__c"><span class="pr-count">' + L("Question ", "ข้อ ") + (idx + 1) + " / " + D.items.length + "</span></div>" +
      '<div class="pr-top__r"><label class="pr-ctl"><input type="checkbox" data-follow' + (follow ? " checked" : "") + "> " + L("Follow the presenter", "ตามหน้าจอนำเสนอ") + "</label>" +
      '<button type="button" class="pr-btn" data-prev>←</button><button type="button" class="pr-btn" data-next>→</button><select class="pr-jump" data-jump aria-label="' + esc(L("Go to question", "ไปข้อ")) + '">' + D.items.map(function (x, i) { return '<option value="' + i + '"' + (i === idx ? " selected" : "") + ">" + (i + 1) + "</option>"; }).join("") + "</select>" +
      '<button type="button" class="pr-btn" data-themebtn aria-label="' + esc(L("Light / dark", "สว่าง / มืด")) + '">' + L("Light / dark", "สว่าง / มืด") + '</button></div></header>' +
      '<main class="pr-ans"><details class="pr-ans__q"><summary>' + L("The question", "โจทย์") + "</summary>" + question(D.items[idx]) + '</details><section class="pr-a">' + answer(it, false) + "</section></main>";
    M.hydrate(root, getMedia);
    var $ = function (s) { return document.querySelector(s); };
    $("[data-follow]").onchange = function () { follow = this.checked; if (follow && chan) chan.postMessage({ type: "hello" }); };
    $("[data-prev]").onclick = function () { follow = false; go(idx - 1); };
    $("[data-next]").onclick = function () { follow = false; go(idx + 1); };
    $("[data-jump]").onchange = function () { follow = false; go(+this.value); };
    $("[data-themebtn]").onclick = function () { theme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark"); drawAnswers(); };
  }

  /* ------------------------------------------------------------ start */
  if (!setId) { root.innerHTML = '<p class="pr-msg">' + L("No question set given.", "ไม่ได้ระบุชุดข้อสอบ") + "</p>"; return; }
  try { chan = "BroadcastChannel" in window ? new BroadcastChannel("dd-present-" + setId) : null; } catch (e) { chan = null; }
  api(answerMode ? "exam/present-key?set=" + encodeURIComponent(setId) : "exam/present?set=" + encodeURIComponent(setId)).then(function (d) {
    D = d;
    if (!d.items.length) { root.innerHTML = '<p class="pr-msg">' + L("This set has no questions.", "ชุดนี้ไม่มีข้อสอบ") + "</p>"; return; }
    document.title = (answerMode ? L("Answers · ", "เฉลย · ") : L("Present · ", "นำเสนอ · ")) + d.set.title;
    if (answerMode) {
      key = {}; d.items.forEach(function (x) { key[x.id] = x; });
      if (chan) { chan.onmessage = function (e) { if (follow && e.data && e.data.type === "go") go(e.data.i, "remote"); }; chan.postMessage({ type: "hello" }); }
      drawAnswers();
      document.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") { follow = false; go(idx + 1); } else if (e.key === "ArrowLeft") { follow = false; go(idx - 1); } });
    } else presenter();
  }).catch(function (e) {
    root.innerHTML = '<p class="pr-msg">' + (e.status === 401 ? L("Please sign in to the back office first, then open this page again.", "กรุณาเข้าสู่ระบบหลังบ้านก่อน แล้วเปิดหน้านี้อีกครั้ง") : esc(e.message)) + "</p>";
  });
})();
