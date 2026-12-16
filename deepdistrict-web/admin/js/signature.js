/* DeepDistrict back office — the signature printed on documents (r62).
   An admin makes it once: from the signer's name in a handwriting style, drawn by hand on the screen, or from a
   photo of a real signature (the white paper is made transparent). It is kept as a small transparent PNG in the
   settings and appears on the signature line of every report, receipt and schedule. */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc, $ = A.$, $$ = A.$$;
  var STYLES = [
    { id: "gv", font: "DDSigGV", th: "DDSigCM", size: 1, slant: -4, label: "Great Vibes" },
    { id: "al", font: "DDSigAL", th: "DDSigSR", size: 1.05, slant: -2, label: "Allura" },
    { id: "gvu", font: "DDSigGV", th: "DDSigCM", size: .95, slant: -6, under: true, label: "Great Vibes +" },
    { id: "cm", font: "DDSigCM", size: .8, slant: -3, label: "Charmonman (ไทย)" },
    { id: "sr", font: "DDSigSR", size: .72, slant: -6, label: "Sriracha (ไทย)" },
    { id: "alu", font: "DDSigAL", th: "DDSigSR", size: 1, slant: -8, under: true, label: "Allura +" }
  ];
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
  function typed(text, st, ink) {
    var c = document.createElement("canvas"); c.width = 1400; c.height = 420;
    var g = c.getContext("2d"), px = Math.round(150 * st.size);
    g.font = px + 'px "' + st.font + '"' + (st.th ? ', "' + st.th + '"' : '');
    while (g.measureText(text).width > 1180 && px > 40) { px -= 6; g.font = px + 'px "' + st.font + '"' + (st.th ? ', "' + st.th + '"' : ''); }
    var w = g.measureText(text).width;
    g.save(); g.translate(700, 230); g.rotate(st.slant * Math.PI / 180); g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "alphabetic";
    g.fillText(text, 0, 0);
    if (st.under) {             // a flowing stroke under the name
      g.strokeStyle = ink; g.lineCap = "round"; g.lineWidth = Math.max(3, px / 26);
      g.beginPath(); g.moveTo(-w / 2 - 10, px * .28); g.bezierCurveTo(-w / 6, px * .46, w / 5, px * .12, w / 2 + 40, px * .2); g.stroke();
    }
    g.restore();
    return c;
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
    var cur = A.db.signature || {}, mode = "type", style = cur.style || "gv", ink = INKS[0][0], drawn = null, photo = null, strokes = [];
    var dlg = document.createElement("dialog"); dlg.className = "modal sigd";
    dlg.innerHTML = '<div class="modal__box"><header><h2>✍️ ' + L("Signature on documents", "ลายเซ็นบนเอกสาร") + '</h2><button type="button" class="ibtn" data-x aria-label="Close">✕</button></header><div class="sigd__body">' +
      '<div class="grid2"><label class="field"><span>' + L("Signer's name (printed under the line)", "ชื่อผู้ลงนาม (พิมพ์ใต้เส้น)") + '</span><input data-s-name maxlength="80" value="' + esc(cur.name || A.me.name || "") + '"></label>' +
      '<label class="field"><span>' + L("Position", "ตำแหน่ง") + '</span><input data-s-title maxlength="80" placeholder="' + esc(L("e.g. Director", "เช่น ผู้อำนวยการ")) + '" value="' + esc(cur.title || "") + '"></label></div>' +
      '<nav class="tabs sigd__tabs"><button type="button" class="tab is-on" data-s-mode="type">✨ ' + L("From the name", "สร้างจากชื่อ") + '</button><button type="button" class="tab" data-s-mode="draw">✍️ ' + L("Sign on screen", "เซ็นบนหน้าจอ") + '</button><button type="button" class="tab" data-s-mode="photo">🖼 ' + L("Photo of a signature", "รูปถ่ายลายเซ็น") + "</button></nav>" +
      '<div data-s-pane="type"><label class="field"><span>' + L("Words to sign (your name as you sign it)", "คำที่ใช้เซ็น (ชื่อตามที่เซ็นจริง)") + '</span><input data-s-text maxlength="40" value="' + esc(cur.text || (cur.name || A.me.name || "").split(" ")[0]) + '"></label>' +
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
      if (mode === "type") { var st = STYLES.filter(function (x) { return x.id === style; })[0], t = $("[data-s-text]", dlg).value.trim(); return t ? trim(typed(t, st, ink), 14) : null; }
      if (mode === "draw") { paint(); return strokes.length ? trim(pad, 14) : null; }
      return photo ? trim(recolor(photo, ink), 10) : null;
    }
    function preview() {
      var c = result(), name = $("[data-s-name]", dlg).value.trim(), title = $("[data-s-title]", dlg).value.trim();
      $("[data-s-preview]", dlg).innerHTML = (c ? '<span class="doc-sign__sig"><img src="' + c.toDataURL("image/png") + '" alt=""></span>' : "<span></span>") +
        L("Authorised by", "ผู้มีอำนาจลงนาม") + (name ? "<br>(" + esc(name) + ")" : "") + (title ? "<br>" + esc(title) : "") + "<br><b>" + esc(A.db.org.name) + "</b><br>Date " + esc(A.fmtDateEn(A.today()));
    }
    function styles() {
      var t = $("[data-s-text]", dlg).value.trim() || "Signature";
      $("[data-s-styles]", dlg).innerHTML = STYLES.map(function (st) {
        var c = trim(typed(t, st, ink), 8);
        return '<button type="button" class="sigd__style' + (st.id === style ? " is-on" : "") + '" data-s-style="' + st.id + '">' + (c ? '<img src="' + c.toDataURL() + '" alt="">' : "") + "<small>" + esc(st.label) + "</small></button>";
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
      var t = e.target.closest("[data-s-mode],[data-s-style],[data-s-ink]");
      if (!t) return;
      if (t.hasAttribute("data-s-mode")) {
        mode = t.getAttribute("data-s-mode");
        $$("[data-s-mode]", dlg).forEach(function (b) { b.classList.toggle("is-on", b === t); });
        $$("[data-s-pane]", dlg).forEach(function (p) { p.hidden = p.getAttribute("data-s-pane") !== mode; });
        preview();
      } else if (t.hasAttribute("data-s-style")) { style = t.getAttribute("data-s-style"); styles(); }
      else { ink = t.getAttribute("data-s-ink"); $$("[data-s-ink]", dlg).forEach(function (b) { b.classList.toggle("is-on", b === t); }); paint(); styles(); }
    });
    var textEdited = false;
    $("[data-s-text]", dlg).addEventListener("input", function () { textEdited = true; styles(); });
    $("[data-s-name]", dlg).addEventListener("input", function () {
      if (!textEdited) { $("[data-s-text]", dlg).value = ($("[data-s-name]", dlg).value.trim().split(/\s+/)[0] || "").slice(0, 40); styles(); }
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
    Promise.all(STYLES.map(function (s) { return document.fonts.load("60px \"" + s.font + "\"", "Aaกข"); })).then(styles, styles);
  };
})();
