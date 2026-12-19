/* ==========================================================================
   DeepDistrict — test-player tools for SAT Math (no outside libraries, CSP-safe):
   * a scientific calculator panel (own small expression parser — never eval)
   * a reference sheet of formulas (DeepDistrict's own wording)
   * typed-answer (SPR) checks with a live "Answer preview", as in the real test
   * simple maths text: x^2, x^(n+1), 3/4 shown as a stacked fraction, sqrt( → √(
   Loaded by exam.html before exam-player.js. Exposes window.DDExamTools.
   ========================================================================== */
(function () {
  "use strict";
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  /* ---------------------------------------------------------------- maths text (input is already HTML-escaped) */
  function mathText(h) {
    return String(h)
      .replace(/sqrt\(/g, "√(")
      .replace(/\^\(([^()]{1,30})\)/g, "<sup>$1</sup>")
      .replace(/\^(-?[0-9a-zA-Z]{1,6})/g, "<sup>$1</sup>")
      .replace(/(^|[^0-9a-zA-Z.\/])(\d{1,4}|[a-z])\/(\d{1,4}|[a-z])(?![0-9a-zA-Z\/])/g, '$1<span class="ex-frac" role="math" aria-label="$2 over $3"><span>$2</span><span>$3</span></span>');
  }

  /* ---------------------------------------------------------------- SPR (student-produced response) */
  var WHY = {
    empty: ["", ""],
    mixed: ["No spaces or mixed numbers: write 3½ as 7/2 or 3.5.", "ห้ามเว้นวรรคหรือใช้จำนวนคละ: 3½ ให้ตอบ 7/2 หรือ 3.5"],
    chars: ["Use only digits, one decimal point, one fraction bar ( / ) and a minus sign at the start. No units, %, $ or commas.", "ใช้ได้เฉพาะตัวเลข จุดทศนิยม 1 จุด เครื่องหมาย / 1 ตัว และเครื่องหมายลบด้านหน้า ห้ามใส่หน่วย % $ หรือจุลภาค"],
    long: ["Too long: at most 5 characters (6 with a minus sign). Round or shorten a long decimal.", "ยาวเกินไป: ไม่เกิน 5 ตัวอักษร (6 ถ้ามีเครื่องหมายลบ) ปัดหรือตัดทศนิยมให้สั้นลง"],
    zero: ["A fraction cannot have 0 below the bar.", "เศษส่วนต้องไม่มีตัวส่วนเป็น 0"]
  };
  function sprCheck(s) {
    s = String(s == null ? "" : s).trim();
    if (!s) return "empty";
    if (/\s/.test(s)) return "mixed";
    if (!/^-?(?:\d+(?:\.\d*)?|\.\d+|\d+\/\d+)$/.test(s)) return "chars";
    if (s.length > (s.charAt(0) === "-" ? 6 : 5)) return "long";
    if (s.indexOf("/") !== -1 && +s.split("/")[1] === 0) return "zero";
    return null;
  }
  function sprPreview(s, L) {
    var why = sprCheck(s);
    if (why === "empty") return { ok: false, html: '<span class="ex-spr__empty">' + esc(L("Your answer will appear here.", "คำตอบของคุณจะแสดงที่นี่")) + "</span>" };
    if (why) return { ok: false, html: '<span class="ex-spr__bad">' + esc(L(WHY[why][0], WHY[why][1])) + "</span>" };
    s = s.trim();
    var neg = s.charAt(0) === "-", body = neg ? s.slice(1) : s, h;
    if (body.indexOf("/") !== -1) { var p = body.split("/"); h = (neg ? "−" : "") + '<span class="ex-frac ex-frac--lg"><span>' + esc(p[0]) + "</span><span>" + esc(p[1]) + "</span></span>"; }
    else h = (neg ? "−" : "") + esc(body);
    return { ok: true, html: h };
  }

  /* ---------------------------------------------------------------- calculator: tokenizer + recursive-descent parser */
  function tokens(src) {
    var out = [], i = 0, s = String(src).replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/π/g, "pi").replace(/√/g, "sqrt");
    while (i < s.length) {
      var c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      var m = /^(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+(?:e[+-]?\d+)?)/i.exec(s.slice(i));
      if (m) { out.push({ t: "n", v: parseFloat(m[1]) }); i += m[1].length; continue; }
      m = /^[a-z]+/i.exec(s.slice(i));
      if (m) { out.push({ t: "id", v: m[0].toLowerCase() }); i += m[0].length; continue; }
      if ("+-*/^()!%,".indexOf(c) !== -1) { out.push({ t: c }); i++; continue; }
      throw new Error("?");
    }
    return out;
  }
  function evaluate(src, deg, ans) {
    var tk = tokens(src), p = 0;
    var rad = function (x) { return deg ? x * Math.PI / 180 : x; }, back = function (x) { return deg ? x * 180 / Math.PI : x; };
    var F = { sqrt: Math.sqrt, abs: Math.abs, ln: Math.log, log: function (x) { return Math.log(x) / Math.LN10; }, exp: Math.exp,
      sin: function (x) { return Math.sin(rad(x)); }, cos: function (x) { return Math.cos(rad(x)); }, tan: function (x) { return Math.tan(rad(x)); },
      asin: function (x) { return back(Math.asin(x)); }, acos: function (x) { return back(Math.acos(x)); }, atan: function (x) { return back(Math.atan(x)); } };
    var C = { pi: Math.PI, e: Math.E, ans: ans || 0 };
    function peek(t) { return tk[p] && tk[p].t === t; }
    function expr() { var v = term(); while (peek("+") || peek("-")) { var o = tk[p++].t, r = term(); v = o === "+" ? v + r : v - r; } return v; }
    function term() {
      var v = unary();
      for (;;) {
        if (peek("*") || peek("/")) { var o = tk[p++].t, r = unary(); v = o === "*" ? v * r : v / r; }
        else if (tk[p] && (tk[p].t === "n" || tk[p].t === "id" || tk[p].t === "(")) v = v * unary();   // implicit: 2pi, 3(4)
        else return v;
      }
    }
    function unary() { if (peek("-")) { p++; return -unary(); } if (peek("+")) { p++; return unary(); } return power(); }
    function power() { var b = postfix(); if (peek("^")) { p++; return Math.pow(b, unary()); } return b; }
    function postfix() {
      var v = primary();
      for (;;) {
        if (peek("!")) { p++; if (v < 0 || v > 170 || v % 1) throw new Error("!"); var f = 1; for (var k = 2; k <= v; k++) f *= k; v = f; }
        else if (peek("%")) { p++; v = v / 100; }
        else return v;
      }
    }
    function primary() {
      var t = tk[p++];
      if (!t) throw new Error("end");
      if (t.t === "n") return t.v;
      if (t.t === "(") { var v = expr(); if (!peek(")")) throw new Error(")"); p++; return v; }
      if (t.t === "id") {
        if (F[t.v]) { if (peek("(")) { p++; var a = expr(); if (!peek(")")) throw new Error(")"); p++; return F[t.v](a); } return F[t.v](unary()); }
        if (t.t === "id" && t.v in C) return C[t.v];
      }
      throw new Error("?");
    }
    var v = expr();
    if (p !== tk.length) throw new Error("?");
    return v;
  }
  function fmt(v) {
    if (!isFinite(v)) return "Error";
    if (Math.abs(v) >= 1e12 || (v !== 0 && Math.abs(v) < 1e-9)) return v.toExponential(8).replace(/\.?0+e/, "e");
    return String(Math.round(v * 1e10) / 1e10);
  }

  function calculator(L) {
    var box = document.createElement("section");
    box.className = "ex-calc"; box.setAttribute("aria-label", L("Calculator", "เครื่องคิดเลข")); box.hidden = true;
    var keys = ["7", "8", "9", "÷", "sqrt(", "4", "5", "6", "×", "^", "1", "2", "3", "-", "(", "0", ".", "ans", "+", ")", "sin(", "cos(", "tan(", "π", "!", "log(", "ln(", "abs(", "e", "%"];
    box.innerHTML = '<header class="ex-calc__head"><b>' + esc(L("Calculator", "เครื่องคิดเลข")) + '</b><button type="button" class="ex-link" data-calc-mode aria-pressed="false">DEG</button>' +
      '<button type="button" class="ex-link" data-calc-close aria-label="' + esc(L("Close calculator", "ปิดเครื่องคิดเลข")) + '">✕</button></header>' +
      '<ol class="ex-calc__hist" aria-live="polite"></ol><input class="ex-calc__in" type="text" inputmode="text" autocomplete="off" spellcheck="false" aria-label="' + esc(L("Expression", "นิพจน์")) + '" placeholder="2(3+4)^2">' +
      '<div class="ex-calc__keys">' + keys.map(function (k) { return '<button type="button" data-k="' + esc(k) + '">' + esc(k === "(" ? k : k.replace("sqrt(", "√").replace(/\($/, "")) + "</button>"; }).join("") +
      '<button type="button" data-clear>AC</button><button type="button" data-del>⌫</button><button type="button" class="ex-calc__eq" data-eq>=</button></div>' +
      '<small class="ex-calc__hint">' + esc(L("Type or click, then Enter. Angles: DEG/RAD. Your own handheld calculator is also allowed in the real test.", "พิมพ์หรือกดปุ่ม แล้วกด Enter มุม: DEG/RAD ในการสอบจริงใช้เครื่องคิดเลขของตัวเองได้ด้วย")) + "</small>";
    var inp = box.querySelector(".ex-calc__in"), hist = box.querySelector(".ex-calc__hist"), deg = false, ans = 0;
    function run() {
      var src = inp.value.trim(); if (!src) return;
      var out;
      try { out = fmt(evaluate(src, deg, ans)); if (out !== "Error") ans = parseFloat(out); } catch (e) { out = L("Cannot read this expression", "อ่านนิพจน์นี้ไม่ได้"); }
      var li = document.createElement("li"); li.innerHTML = "<span>" + esc(src) + "</span><b>= " + esc(out) + "</b>"; hist.appendChild(li); hist.scrollTop = hist.scrollHeight;
      inp.value = "";
    }
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); run(); } if (e.key === "Escape") box.hidden = true; e.stopPropagation(); });
    box.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (b.hasAttribute("data-k")) { inp.value += b.getAttribute("data-k"); inp.focus(); }
      else if (b.hasAttribute("data-clear")) { inp.value = ""; hist.innerHTML = ""; inp.focus(); }
      else if (b.hasAttribute("data-del")) { inp.value = inp.value.slice(0, -1); inp.focus(); }
      else if (b.hasAttribute("data-eq")) { run(); inp.focus(); }
      else if (b.hasAttribute("data-calc-mode")) { deg = !deg; b.textContent = deg ? "DEG ✓" : "DEG"; b.setAttribute("aria-pressed", deg ? "true" : "false"); }
      else if (b.hasAttribute("data-calc-close")) box.hidden = true;
    });
    return box;
  }

  function reference(L) {
    var box = document.createElement("section");
    box.className = "ex-ref"; box.hidden = true; box.setAttribute("aria-label", L("Reference sheet", "แผ่นสูตร"));
    var row = function (name, f) { return "<tr><th>" + esc(name) + "</th><td>" + f + "</td></tr>"; };
    box.innerHTML = '<header class="ex-calc__head"><b>' + esc(L("Reference sheet", "แผ่นสูตร")) + '</b><button type="button" class="ex-link" data-ref-close aria-label="' + esc(L("Close", "ปิด")) + '">✕</button></header><table class="ex-ref__t">' +
      row(L("Circle", "วงกลม"), "A = πr<sup>2</sup> · C = 2πr") + row(L("Rectangle", "สี่เหลี่ยมผืนผ้า"), "A = ℓw") + row(L("Triangle", "สามเหลี่ยม"), "A = ½bh") +
      row(L("Right triangle", "สามเหลี่ยมมุมฉาก"), "c<sup>2</sup> = a<sup>2</sup> + b<sup>2</sup>") +
      row(L("30°–60°–90°", "30°–60°–90°"), L("sides x, x√3, 2x", "ด้าน x, x√3, 2x")) + row(L("45°–45°–90°", "45°–45°–90°"), L("sides s, s, s√2", "ด้าน s, s, s√2")) +
      row(L("Box", "กล่อง"), "V = ℓwh") + row(L("Cylinder", "ทรงกระบอก"), "V = πr<sup>2</sup>h") + row(L("Sphere", "ทรงกลม"), "V = (4/3)πr<sup>3</sup>") +
      row(L("Cone", "กรวย"), "V = (1/3)πr<sup>2</sup>h") + row(L("Pyramid", "พีระมิด"), "V = (1/3)ℓwh") + "</table><ul class=\"ex-ref__facts\"><li>" +
      esc(L("A circle has 360 degrees of arc, which is 2π radians.", "วงกลมมีมุมรอบจุดศูนย์กลาง 360 องศา หรือ 2π เรเดียน")) + "</li><li>" +
      esc(L("The angles inside any triangle add up to 180 degrees.", "มุมภายในสามเหลี่ยมรวมกันได้ 180 องศา")) + "</li></ul>";
    box.querySelector("[data-ref-close]").addEventListener("click", function () { box.hidden = true; });
    return box;
  }

  window.DDExamTools = { mathText: mathText, sprCheck: sprCheck, sprPreview: sprPreview, evaluate: evaluate, calculator: calculator, reference: reference };
})();
