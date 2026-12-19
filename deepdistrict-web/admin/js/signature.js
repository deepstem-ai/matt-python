/* DeepDistrict back office — the signature printed on documents (r62).
   An admin makes it once: from the signer's name in a handwriting style, drawn by hand on the screen, or from a
   photo of a real signature (the white paper is made transparent). It is kept as a small transparent PNG in the
   settings and appears on the signature line of every report, receipt and schedule. */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc, $ = A.$, $$ = A.$$;
  /* Handwriting fonts (self-hosted, free licences). s = size, k = how much extra slant suits it (0 = already slanted),
     t = the Thai font used when the words are Thai. */
  var LATIN = [
    { f: "HV", n: "Herr Von Muellerhoff", s: 1.2, k: .2 }, { f: "MS", n: "Mrs Saint Delafield", s: 1.1, k: .3 },
    { f: "ML", n: "Monsieur La Doulaise", s: 1, k: .2 }, { f: "MD", n: "Mr Dafoe", s: .95, k: .2 },
    { f: "KR", n: "Kristi", s: 1.15, k: .5 }, { f: "LB", n: "La Belle Aurore", s: .85, k: .6 },
    { f: "CC", n: "Cedarville", s: .85, k: .8 }, { f: "HA", n: "Homemade Apple", s: .7, k: .4 },
    { f: "MW", n: "Meow Script", s: 1, k: .3 }, { f: "WH", n: "Whisper", s: 1, k: .3 },
    { f: "YT", n: "Yellowtail", s: .9, k: .2 }, { f: "QW", n: "Qwigley", s: 1.2, k: .4 },
    { f: "SC", n: "Sacramento", s: 1.05, k: .4 }, { f: "ZY", n: "Zeyada", s: 1, k: .7 },
    { f: "GV", n: "Great Vibes", s: .95, k: .3 }, { f: "AL", n: "Allura", s: 1, k: .4 }
  ];
  var THAI = [{ f: "CM", n: "Charmonman", s: .8, k: .7 }, { f: "CH", n: "Charm", s: .9, k: .8 }, { f: "SK", n: "Srisakdi", s: .85, k: .7 }, { f: "SR", n: "Sriracha", s: .72, k: .8 }];
  var THAI_FOR = { HV: "CM", MS: "CH", ML: "SK", MD: "SR", KR: "CM", LB: "CH", CC: "SK", HA: "SR", MW: "CM", WH: "CH", YT: "SR", QW: "SK", SC: "CM", ZY: "CH", GV: "CM", AL: "SR" };
  var DEFAULT = "Admin";        // documents go out from the admin (e.g. a course summary sent to LINE), so sign as Admin by default
  var QUICK = ["ครูหนุ่ม", "KruNuum", "แอดมิน", "Admin"];   // ready-made words to sign, one tap
  var INKS = [["#1b2d84", L("Dark blue", "น้ำเงินเข้ม")], ["#14171f", L("Black", "ดำ")], ["#1d4ed8", L("Blue", "น้ำเงิน")]];

  /* ---------- on documents */
  A.sigBlock = function () {
    var s = A.db.signature;
    return s && s.img ? '<span class="doc-sign__sig"><img src="' + esc(s.img) + '" alt="' + esc(L("Signature", "ลายเซ็น")) + '"></span>' : "<span></span>";
  };
  A.sigName = function () {
    var s = A.db.signature;
    return s && s.name ? "<br>(" + esc(s.name) + ")" + (s.title ? "<br>" + esc(s.title) : "") : "";
  };

  /* ---------- drawing helpers */
  function trim(c, pad) {        // crop a canvas to what is drawn, keep a little space, at most 640 px wide
    var g = c.getContext("2d"), d = g.getImageData(0, 0, c.width, c.height).data, x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for (var y = 0; y < c.height; y++) for (var x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 16) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null;
    pad = pad || 10; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(c.width - 1, x1 + pad); y1 = Math.min(c.height - 1, y1 + pad);
    var w = x1 - x0 + 1, h = y1 - y0 + 1, k = Math.min(1, 640 / w, 220 / h), o = document.createElement("canvas");
    o.width = Math.round(w * k); o.height = Math.round(h * k);
    o.getContext("2d").drawImage(c, x0, y0, w, h, 0, 0, o.width, o.height);
    return o;
  }
  /* ---------- a signature from words: handwriting font + the way people really sign
     (slanted, rising, squeezed, a bigger first letter, an uneven baseline, a pen flourish thick in the middle) */
  function rng(a) { return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function clusters(t) {
    if (window.Intl && Intl.Segmenter) return Array.from(new Intl.Segmenter("th", { granularity: "grapheme" }).segment(t), function (x) { return x.segment; });
    return t.match(/.[ัิ-ฺ็-๎]*/g) || [];
  }
  function bez(a, b, c, d, n) {
    var o = [];
    for (var i = 0; i <= n; i++) { var t = i / n, u = 1 - t; o.push([u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]); }
    return o;
  }
  function pen(g, pts, w) {      // thin at the ends, full in the middle — like a real pen stroke
    for (var i = 1; i < pts.length; i++) {
      var t = i / (pts.length - 1);
      g.lineWidth = Math.max(.8, w * (.18 + Math.sin(Math.PI * Math.min(1, t * 1.1)) * .95));
      g.beginPath(); g.moveTo(pts[i - 1][0], pts[i - 1][1]); g.lineTo(pts[i][0], pts[i][1]); g.stroke();
    }
  }
  function flourish(g, R, tw, px) {
    var w = px / 20, j = function (v) { return v * (1 + (R() - .5) * .25); }, k = R();
    g.lineCap = "round";
    if (k < .24) return;                                     // none: the name alone
    if (k < .48) pen(g, bez([-.04 * tw, j(.3 * px)], [.3 * tw, j(.52 * px)], [.7 * tw, j(.1 * px)], [1.1 * tw, j(.14 * px)], 60), w);          // underline swoosh
    else if (k < .7) pen(g, bez([tw + .02 * px, .04 * px], [tw + j(.4 * px), j(.6 * px)], [.5 * tw, j(.66 * px)], [-.08 * tw, j(.32 * px)], 70), w);   // loop back under the name
    else if (k < .85) pen(g, bez([tw - .02 * px, 0], [tw + .2 * px, j(.12 * px)], [tw + j(.32 * px), -j(.18 * px)], [tw + j(.55 * px), -j(.55 * px)], 40), w); // tail up and away
    else {                                                   // two quick lines
      pen(g, bez([.02 * tw, j(.26 * px)], [.3 * tw, j(.3 * px)], [.6 * tw, j(.22 * px)], [.95 * tw, j(.2 * px)], 40), w * .9);
      pen(g, bez([.18 * tw, j(.4 * px)], [.4 * tw, j(.42 * px)], [.6 * tw, j(.36 * px)], [.8 * tw, j(.35 * px)], 30), w * .7);
    }
  }
  function wobble(c, R, z) {        // a hand never keeps a straight baseline
    var o = document.createElement("canvas"); o.width = c.width; o.height = c.height;
    var g = o.getContext("2d"), a = (1.5 + R() * 3.5) * z, f = (.004 + R() * .006) / z, ph = R() * 6;
    for (var x = 0; x < c.width; x += 2) g.drawImage(c, x, 0, 2, c.height, x, a * Math.sin(x * f + ph) + a * .4 * Math.sin(x * f * 2.7 + ph * 1.3), 2, c.height);
    return o;
  }
  function typed(text, ft, ink, seed, z) {   // z < 1 draws a smaller copy (the choice cards)
    z = z || 1;
    var R = rng(seed), W = 1700, H = 680, c = document.createElement("canvas"); c.width = Math.round(W * z); c.height = Math.round(H * z);
    var g = c.getContext("2d"); g.scale(z, z);
    var px = Math.round(150 * ft.s), th = /[\u0E00-\u0E7F]/.test(text);
    var fam = function (p) { return Math.round(p) + 'px "DDSig' + ft.f + '", "DDSig' + (THAI_FOR[ft.f] || ft.f) + '"'; };
    var cl = clusters(text), big = cl.length > 2 && R() < (th ? .4 : .6) ? 1.18 + R() * .32 : 1;
    var first = big > 1 ? cl[0] : "", rest = big > 1 ? cl.slice(1).join("") : text;
    function measure() { g.font = fam(px * big); var a = first ? g.measureText(first).width : 0; g.font = fam(px); return [a, g.measureText(rest).width]; }
    var ws = measure();
    while (ws[0] + ws[1] > 1100 && px > 40) { px -= 6; ws = measure(); }
    var gap = first ? -px * .02 : 0, tw = ws[0] + gap + ws[1];
    var skew = ft.k * (.1 + R() * .25), tilt = -(1.5 + R() * 6) * Math.PI / 180, sx = .8 + R() * .2;
    g.save(); g.translate(W / 2 - tw * sx / 2, H * .6); g.rotate(tilt); g.transform(sx, 0, -skew, 1, 0, 0);
    g.fillStyle = g.strokeStyle = ink; g.textBaseline = "alphabetic"; g.shadowColor = ink; g.shadowBlur = .7;
    if (first) { g.font = fam(px * big); g.fillText(first, 0, 0); }
    g.font = fam(px); g.fillText(rest, ws[0] + gap, 0);
    flourish(g, R, tw, px);
    g.restore();
    return wobble(c, R, z);
  }
  function recolor(c, ink) {     // a photo of a signature: paper → transparent, strokes → the chosen ink
    var g = c.getContext("2d"), im = g.getImageData(0, 0, c.width, c.height), d = im.data;
    var r = parseInt(ink.slice(1, 3), 16), gg = parseInt(ink.slice(3, 5), 16), b = parseInt(ink.slice(5, 7), 16);
    for (var i = 0; i < d.length; i += 4) {
      var lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2], a = Math.max(0, Math.min(255, (205 - lum) * 2.4)) * d[i + 3] / 255;
      d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = a;
    }
    g.putImageData(im, 0, 0); return c;
  }

  /* ---------- the dialog */
  A.signatureDialog = function () {
    var cur = A.db.signature || {}, mode = "type", plan = [], sel = 0, roll = 1 + Math.floor(Math.random() * 1000), lastTh = null, timer = 0, ink = INKS[0][0], drawn = null, photo = null, strokes = [];
    var dlg = document.createElement("dialog"); dlg.className = "modal sigd";
    dlg.innerHTML = '<div class="modal__box"><header><h2>✍️ ' + L("Signature on documents", "ลายเซ็นบนเอกสาร") + '</h2><button type="button" class="ibtn" data-x aria-label="Close">✕</button></header><div class="sigd__body">' +
      '<div class="grid2"><label class="field"><span>' + L("Signer's name (printed under the line)", "ชื่อผู้ลงนาม (พิมพ์ใต้เส้น)") + '</span><input data-s-name maxlength="80" value="' + esc(cur.name || DEFAULT) + '"></label>' +
      '<label class="field"><span>' + L("Position", "ตำแหน่ง") + '</span><input data-s-title maxlength="80" placeholder="' + esc(L("e.g. Director", "เช่น ผู้อำนวยการ")) + '" value="' + esc(cur.title || "") + '"></label></div>' +
      '<nav class="tabs sigd__tabs"><button type="button" class="tab is-on" data-s-mode="type">✨ ' + L("From the name", "สร้างจากชื่อ") + '</button><button type="button" class="tab" data-s-mode="draw">✍️ ' + L("Sign on screen", "เซ็นบนหน้าจอ") + '</button><button type="button" class="tab" data-s-mode="photo">🖼 ' + L("Photo of a signature", "รูปถ่ายลายเซ็น") + "</button></nav>" +
      '<div data-s-pane="type"><label class="field"><span>' + L("Words to sign (your name as you sign it)", "คำที่ใช้เซ็น (ชื่อตามที่เซ็นจริง)") + '</span><input data-s-text maxlength="40" value="' + esc(cur.text || DEFAULT) + '"></label>' +
      '<div class="sigd__quick"><span class="muted small">' + L("Quick pick:", "เลือกเร็ว:") + "</span>" + QUICK.map(function (q) { return '<button type="button" class="chip' + (q === (cur.text || DEFAULT) ? " is-on" : "") + '" data-s-quick="' + esc(q) + '">' + esc(q) + "</button>"; }).join("") + "</div>" +
      '<div class="sigd__bar"><span class="muted small">' + L("Pick the one you like · press 🎲 for new ones, as many times as you want", "เลือกแบบที่ชอบ · กด 🎲 เพื่อดูแบบใหม่ได้เรื่อย ๆ (แบบที่เลือกไว้จะอยู่ช่องแรก)") + '</span><button type="button" class="btn btn--xs" data-s-roll>🎲 ' + L("New styles", "สุ่มแบบใหม่") + "</button></div>" +
      '<div class="sigd__styles" data-s-styles></div></div>' +
      '<div data-s-pane="draw" hidden><p class="muted small">' + L("Sign with a finger, pen or mouse inside the box.", "เซ็นด้วยนิ้ว ปากกา หรือเมาส์ในกรอบ") + '</p><canvas class="sigd__pad" width="1200" height="400" data-s-pad></canvas><button type="button" class="btn btn--xs" data-s-clear>↺ ' + L("Clear", "ล้าง") + "</button></div>" +
      '<div data-s-pane="photo" hidden><p class="muted small">' + L("Sign on white paper, take a clear photo, choose it here. The paper becomes transparent.", "เซ็นบนกระดาษขาว ถ่ายรูปให้ชัด แล้วเลือกที่นี่ ระบบจะทำพื้นกระดาษให้โปร่งใส") + '</p><label class="btn">🖼 ' + L("Choose a photo…", "เลือกรูป…") + '<input type="file" accept="image/*" hidden data-s-file></label></div>' +
      '<div class="sigd__inks"><span>' + L("Ink", "สีหมึก") + "</span>" + INKS.map(function (k, i) { return '<button type="button" class="sigd__ink' + (i ? "" : " is-on") + '" data-s-ink="' + k[0] + '" style="--ink:' + k[0] + '" title="' + esc(k[1]) + '"></button>'; }).join("") + "</div>" +
      '<h3 class="sigd__h">' + L("How it looks on a document", "ตัวอย่างบนเอกสาร") + '</h3><div class="sigd__paper"><div class="doc-sign__line" data-s-preview></div></div></div>' +
      '<footer class="btnrow" style="padding:12px 20px 18px">' + (cur.img ? '<button type="button" class="btn btn--ghost" data-s-remove>' + L("Remove signature", "ลบลายเซ็น") + "</button>" : "") +
      '<span class="spacer"></span><button type="button" class="btn" data-x>' + L("Cancel", "ยกเลิก") + '</button><button type="button" class="btn btn--primary" data-s-save>' + L("Save signature", "บันทึกลายเซ็น") + "</button></footer></div>";
    document.body.appendChild(dlg);
    var pad = $("[data-s-pad]", dlg);

    function result() {
      if (mode === "type") { var t = $("[data-s-text]", dlg).value.trim(), p = plan[sel]; return t && p ? trim(typed(t, p.ft, ink, p.seed), 14) : null; }
      if (mode === "draw") { paint(); return strokes.length ? trim(pad, 14) : null; }
      return photo ? trim(recolor(photo, ink), 10) : null;
    }
    function preview() {
      var c = result(), name = $("[data-s-name]", dlg).value.trim(), title = $("[data-s-title]", dlg).value.trim();
      $("[data-s-preview]", dlg).innerHTML = (c ? '<span class="doc-sign__sig"><img src="' + c.toDataURL("image/png") + '" alt=""></span>' : "<span></span>") +
        L("Authorised by", "ผู้มีอำนาจลงนาม") + (name ? "<br>(" + esc(name) + ")" : "") + (title ? "<br>" + esc(title) : "") + "<br><b>" + esc(A.db.org.name) + "</b><br>Date " + esc(A.fmtDateEn(A.today()));
    }
    function newPlan(keep) {     // 16 cards: every handwriting font (Thai words: each Thai font four ways)
      var fonts = lastTh ? THAI.concat(THAI, THAI, THAI) : LATIN, k = keep ? plan[sel] : null;
      plan = fonts.map(function (ft, i) { return { ft: ft, seed: (roll * 7919 + i * 104729) | 0 }; });
      if (k) { plan.pop(); plan.unshift(k); }
      sel = 0;
    }
    function later() { clearTimeout(timer); timer = setTimeout(styles, 180); }
    function styles() {
      var t = $("[data-s-text]", dlg).value.trim() || "Signature", th = /[\u0E00-\u0E7F]/.test(t);
      if (th !== lastTh) { lastTh = th; newPlan(false); }
      $("[data-s-styles]", dlg).innerHTML = plan.map(function (p, i) {
        var c = trim(typed(t, p.ft, ink, p.seed, .5), 5);
        return '<button type="button" class="sigd__style' + (i === sel ? " is-on" : "") + '" data-s-style="' + i + '">' + (c ? '<img src="' + c.toDataURL() + '" alt="">' : "") + "<small>" + esc(p.ft.n) + "</small></button>";
      }).join("");
      preview();
    }
    function paint() {
      var g = pad.getContext("2d"); g.clearRect(0, 0, pad.width, pad.height); g.strokeStyle = ink; g.lineCap = g.lineJoin = "round";
      strokes.forEach(function (s) {
        for (var i = 1; i < s.length; i++) {
          var a = s[i - 1], b = s[i], v = Math.hypot(b.x - a.x, b.y - a.y) / Math.max(1, b.t - a.t);
          g.lineWidth = Math.max(3, Math.min(9, 9 - v * 2.2));
          g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
        }
      });
    }
    function at(e) { var r = pad.getBoundingClientRect(); return { x: (e.clientX - r.left) * pad.width / r.width, y: (e.clientY - r.top) * pad.height / r.height, t: e.timeStamp }; }
    var down = false;
    pad.addEventListener("pointerdown", function (e) { down = true; pad.setPointerCapture(e.pointerId); strokes.push([at(e)]); e.preventDefault(); });
    pad.addEventListener("pointermove", function (e) { if (!down) return; strokes[strokes.length - 1].push(at(e)); paint(); });
    pad.addEventListener("pointerup", function () { down = false; preview(); });
    pad.addEventListener("pointercancel", function () { down = false; });
    $("[data-s-clear]", dlg).addEventListener("click", function () { strokes = []; paint(); preview(); });

    dlg.addEventListener("click", function (e) {
      var t = e.target.closest("[data-s-mode],[data-s-style],[data-s-ink],[data-s-roll],[data-s-quick]");
      if (!t) return;
      if (t.hasAttribute("data-s-mode")) {
        mode = t.getAttribute("data-s-mode");
        $$("[data-s-mode]", dlg).forEach(function (b) { b.classList.toggle("is-on", b === t); });
        $$("[data-s-pane]", dlg).forEach(function (p) { p.hidden = p.getAttribute("data-s-pane") !== mode; });
        preview();
      } else if (t.hasAttribute("data-s-quick")) {
        var q = t.getAttribute("data-s-quick"), nm = $("[data-s-name]", dlg);
        $("[data-s-text]", dlg).value = q; textEdited = true;
        if (!nm.value.trim() || QUICK.indexOf(nm.value.trim()) >= 0) nm.value = q;   // a quick pick also replaces a quick-pick name
        $$("[data-s-quick]", dlg).forEach(function (x) { x.classList.toggle("is-on", x === t); });
        styles();
      } else if (t.hasAttribute("data-s-roll")) { roll++; newPlan(true); styles(); }
      else if (t.hasAttribute("data-s-style")) { sel = +t.getAttribute("data-s-style"); $$("[data-s-style]", dlg).forEach(function (b) { b.classList.toggle("is-on", b === t); }); preview(); }
      else { ink = t.getAttribute("data-s-ink"); $$("[data-s-ink]", dlg).forEach(function (b) { b.classList.toggle("is-on", b === t); }); paint(); styles(); }
    });
    var textEdited = true;        // starts on "Admin" on purpose; typing a name does not replace it
    $("[data-s-text]", dlg).addEventListener("input", function () { textEdited = true; later(); });
    $("[data-s-name]", dlg).addEventListener("input", function () {
      if (!textEdited) { $("[data-s-text]", dlg).value = ($("[data-s-name]", dlg).value.trim().split(/\s+/)[0] || "").slice(0, 40); later(); }
      preview();
    });
    $("[data-s-title]", dlg).addEventListener("input", preview);
    $("[data-s-file]", dlg).addEventListener("change", function (e) {
      var f = e.target.files[0]; if (!f) return;
      var img = new Image(), url = URL.createObjectURL(f);
      img.onload = function () {
        var k = Math.min(1, 1400 / img.width, 600 / img.height), c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        photo = c; URL.revokeObjectURL(url); preview();
      };
      img.src = url;
    });
    function close() { dlg.close(); dlg.remove(); }
    $$("[data-x]", dlg).forEach(function (b) { b.addEventListener("click", close); });
    var rm = $("[data-s-remove]", dlg);
    if (rm) rm.addEventListener("click", function () {
      if (!confirm(L("Remove the signature from documents?", "ลบลายเซ็นออกจากเอกสาร?"))) return;
      A.api("POST", "signature", { remove: true }).then(function () { A.db.signature = null; close(); A.toast(L("Signature removed", "ลบลายเซ็นแล้ว")); A.route(); }).catch(function (e) { A.toast(e.message, "err"); });
    });
    $("[data-s-save]", dlg).addEventListener("click", function () {
      var c = result();
      if (!c) { A.toast(L("Make the signature first", "สร้างหรือเซ็นลายเซ็นก่อน"), "err"); return; }
      A.api("POST", "signature", { img: c.toDataURL("image/png"), name: $("[data-s-name]", dlg).value, title: $("[data-s-title]", dlg).value, how: mode })
        .then(function (r) { A.db.signature = r.signature; close(); A.toast("✅ " + L("Signature saved — it is on every document now", "บันทึกลายเซ็นแล้ว — แสดงบนเอกสารทุกฉบับ")); A.route(); })
        .catch(function (e) { A.toast(e.message, "err"); });
    });
    dlg.showModal();
    Promise.all(LATIN.concat(THAI).map(function (s) { return document.fonts.load('60px "DDSig' + s.f + '"', "Aaกข"); })).then(styles, styles);
    return dlg;
  };
})();
