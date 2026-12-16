/* DeepDistrict back office — a LINE menu for a festival or a special occasion (since 6.5 r67).
   Next to the normal menu, the admin makes a second menu with its own picture: a headline band at the top
   (tapping it opens a promotion link or the website) above the same six buttons. Choose a theme (New Year,
   Songkran, exams …) and the picture is drawn here, or upload your own. Send it to everyone, or to chosen people
   only; everyone else keeps the normal menu. On the chosen last day it goes back to the normal menu by itself.
   Only LINE settings change — no records of learners, lessons or payments. */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc, $ = A.$, $$ = A.$$;
  var W = 2500, H = 1686, TOP = 330;

  var THEMES = [
    { id: "newyear", e: "🎆", th: "ปีใหม่", en: "New Year", h: "สวัสดีปีใหม่", s: "Happy New Year", bg: ["#0b1442", "#3b1d6e"], ac: "#ffd166", deco: "fire" },
    { id: "cny", e: "🧧", th: "ตรุษจีน", en: "Chinese New Year", h: "ตรุษจีนนี้ ขอให้ร่ำรวยความรู้", s: "Happy Chinese New Year", bg: ["#6e0a12", "#c1121f"], ac: "#ffd166", deco: "lantern" },
    { id: "songkran", e: "💦", th: "สงกรานต์", en: "Songkran", h: "สุขสันต์วันสงกรานต์", s: "Happy Songkran", bg: ["#0a4d8c", "#00a6c7"], ac: "#ffffff", deco: "drops" },
    { id: "school", e: "🎒", th: "เปิดเทอม", en: "Back to school", h: "เปิดเทอมใหม่ เริ่มต้นให้ดี", s: "Back to school", bg: ["#0d3b2e", "#1f7a5a"], ac: "#ffe066", deco: "stars" },
    { id: "exam", e: "✍️", th: "ช่วงสอบ", en: "Exam season", h: "สู้ ๆ นะ ช่วงสอบ!", s: "Good luck with your exams", bg: ["#1b1f4b", "#3a47a8"], ac: "#7cf0ff", deco: "stars" },
    { id: "mother", e: "💙", th: "วันแม่", en: "Mother's Day", h: "สุขสันต์วันแม่", s: "Happy Mother's Day", bg: ["#0a2a6b", "#3f6fd8"], ac: "#cfe6ff", deco: "lights" },
    { id: "father", e: "💛", th: "วันพ่อ", en: "Father's Day", h: "สุขสันต์วันพ่อ", s: "Happy Father's Day", bg: ["#4a3200", "#b88600"], ac: "#fff3c4", deco: "lights" },
    { id: "loy", e: "🪷", th: "ลอยกระทง", en: "Loy Krathong", h: "สุขสันต์วันลอยกระทง", s: "Happy Loy Krathong", bg: ["#081a3a", "#1d3f7a"], ac: "#ffcf70", deco: "lights" },
    { id: "xmas", e: "🎄", th: "คริสต์มาส", en: "Christmas", h: "Merry Christmas", s: "สุขสันต์วันคริสต์มาส", bg: ["#0f3d2a", "#8a1c22"], ac: "#ffffff", deco: "snow" },
    { id: "promo", e: "🎁", th: "โปรโมชัน", en: "Promotion", h: "โปรพิเศษ สมัครวันนี้", s: "Special offer", bg: ["#3d0f5c", "#c2185b"], ac: "#ffd166", deco: "confetti" },
    { id: "custom", e: "✨", th: "กำหนดเอง", en: "Your own", h: "", s: "", bg: ["#0d2463", "#1c3fae"], ac: "#a8d2ff", deco: "stars" }
  ];
  var TILES = [["📅", "ตารางเรียน", "Schedule"], ["⏳", "ชั่วโมงคงเหลือ", "Hours left"], ["📘", "สรุปการเรียน", "Lesson summary"],
    ["📝", "แบบทดสอบฟรี", "Free tests"], ["🌐", "เว็บไซต์", "Website"], ["💬", "ติดต่อเจ้าหน้าที่", "Talk to staff"]];
  var ROLE = { parent: ["Parent", "ผู้ปกครอง"], student: ["Learner", "นักเรียน"], teacher: ["Teacher", "ครู"], admin: ["Admin", "แอดมิน"], friend: ["LINE friend (not linked)", "เพื่อน LINE (ยังไม่เชื่อม)"] };

  /* ---------- the picture */
  function rng(a) { return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function fit(g, text, weight, px, max, fam) { g.font = weight + " " + px + "px " + fam; while (g.measureText(text).width > max && px > 20) { px -= 4; g.font = weight + " " + px + "px " + fam; } return px; }
  function deco(g, kind, ac, R) {
    g.save();
    var i, x, y, r;
    if (kind === "fire") {
      for (i = 0; i < 7; i++) {
        x = R() * W; y = R() * H; r = 60 + R() * 120; g.strokeStyle = i % 2 ? ac : "rgba(255,255,255,.8)"; g.globalAlpha = .22 + R() * .2; g.lineWidth = 5;
        for (var k = 0; k < 16; k++) { var a = k / 16 * Math.PI * 2; g.beginPath(); g.moveTo(x + Math.cos(a) * r * .35, y + Math.sin(a) * r * .35); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke(); }
      }
    } else if (kind === "lantern") {
      for (i = 0; i < 6; i++) {
        x = 120 + R() * (W - 240); y = 40 + R() * 220; r = 40 + R() * 40; g.globalAlpha = .28;
        g.fillStyle = "#ffcf3f"; g.beginPath(); g.ellipse(x, y, r, r * 1.2, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = ac; g.fillRect(x - r * .4, y - r * 1.35, r * .8, r * .2); g.fillRect(x - r * .4, y + r * 1.15, r * .8, r * .2);
      }
    } else if (kind === "drops") {
      g.fillStyle = "#ffffff";
      for (i = 0; i < 40; i++) {
        x = R() * W; y = R() * H; r = 8 + R() * 22; g.globalAlpha = .1 + R() * .2;
        g.beginPath(); g.moveTo(x, y - r * 2); g.quadraticCurveTo(x + r, y - r * .2, x, y + r); g.quadraticCurveTo(x - r, y - r * .2, x, y - r * 2); g.fill();
      }
    } else if (kind === "snow") {
      g.fillStyle = "#ffffff";
      for (i = 0; i < 90; i++) { g.globalAlpha = .15 + R() * .35; g.beginPath(); g.arc(R() * W, R() * H, 3 + R() * 9, 0, Math.PI * 2); g.fill(); }
    } else if (kind === "confetti") {
      var cs = [ac, "#4cc9f0", "#f72585", "#80ffdb", "#ffffff"];
      for (i = 0; i < 70; i++) { g.globalAlpha = .35; g.fillStyle = cs[i % cs.length]; g.save(); g.translate(R() * W, R() * H); g.rotate(R() * 3); g.fillRect(-14, -5, 28, 10); g.restore(); }
    } else {                                                 // stars / lights
      for (i = 0; i < (kind === "lights" ? 34 : 60); i++) {
        x = R() * W; y = R() * H;
        if (kind === "lights") { r = 20 + R() * 60; var gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, ac); gr.addColorStop(1, "rgba(0,0,0,0)"); g.globalAlpha = .18 + R() * .2; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
        else { r = 6 + R() * 16; g.globalAlpha = .25 + R() * .4; g.fillStyle = i % 3 ? "#ffffff" : ac; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * .25, y - r * .25); g.lineTo(x + r, y); g.lineTo(x + r * .25, y + r * .25); g.lineTo(x, y + r); g.lineTo(x - r * .25, y + r * .25); g.lineTo(x - r, y); g.lineTo(x - r * .25, y - r * .25); g.fill(); }
      }
    }
    g.restore();
  }
  function draw(st) {
    var t = st.theme, c = document.createElement("canvas"); c.width = W; c.height = H;
    var g = c.getContext("2d"), R = rng(st.seed || 7), TH = '"Anuphan", "IBM Plex Sans Thai", sans-serif', EM = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
    var bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, t.bg[0]); bg.addColorStop(1, t.bg[1]); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    deco(g, t.deco, t.ac, R);
    // the headline band
    g.fillStyle = "rgba(0,0,0,.22)"; g.fillRect(0, 0, W, TOP);
    g.fillStyle = t.ac; g.globalAlpha = .9; g.fillRect(0, TOP - 8, W, 8); g.globalAlpha = 1;
    var right = W - 90, pill = st.promoLabel ? st.promoLabel : "";
    if (pill) {
      g.font = "700 64px " + TH; var pw = g.measureText(pill + "  ›").width + 90;
      rr(g, right - pw, TOP / 2 - 60, pw, 120, 60); g.fillStyle = t.ac; g.fill();
      g.fillStyle = t.bg[0]; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(pill + "  ›", right - pw / 2, TOP / 2 + 4); right -= pw + 50;
    }
    g.textAlign = "left"; g.textBaseline = "alphabetic";
    g.font = "120px " + EM; g.fillText(t.e, 90, 200);
    var x0 = 275, hp = fit(g, st.headline || t.th, "700", 132, right - x0, TH);
    g.fillStyle = "#ffffff"; g.shadowColor = "rgba(0,0,0,.35)"; g.shadowBlur = 18; g.fillText(st.headline || t.th, x0, 175 + (132 - hp) * .3); g.shadowBlur = 0;
    var sub = (st.sub || "") + (st.sub ? "  ·  " : "") + "DeepDistrict";
    fit(g, sub, "500", 58, right - x0, TH); g.fillStyle = t.ac; g.fillText(sub, x0, 268);
    // six buttons
    var rows = [TOP, TOP + (H - TOP) / 2, H], cols = [0, 833, 1666, 2500];
    TILES.forEach(function (b, i) {
      var x = cols[i % 3] + 26, y = rows[i < 3 ? 0 : 1] + 26, w = cols[i % 3 + 1] - cols[i % 3] - 52, h = rows[i < 3 ? 1 : 2] - rows[i < 3 ? 0 : 1] - 52;
      rr(g, x, y, w, h, 46); g.fillStyle = "rgba(255,255,255,.12)"; g.fill(); g.lineWidth = 4; g.strokeStyle = "rgba(255,255,255,.28)"; g.stroke();
      var cx = x + w / 2;
      g.beginPath(); g.arc(cx, y + h * .33, 118, 0, Math.PI * 2); g.fillStyle = "rgba(255,255,255,.16)"; g.fill();
      g.textAlign = "center"; g.textBaseline = "middle"; g.font = "130px " + EM; g.fillStyle = "#fff"; g.fillText(b[0], cx, y + h * .33 + 8);
      g.textBaseline = "alphabetic"; fit(g, b[1], "700", 92, w - 60, TH); g.fillStyle = "#ffffff"; g.fillText(b[1], cx, y + h * .72);
      fit(g, b[2], "500", 54, w - 60, TH); g.fillStyle = t.ac; g.fillText(b[2], cx, y + h * .86);
    });
    return c;
  }
  function jpeg(c) { var q = .9, d = c.toDataURL("image/jpeg", q); while (d.length * .75 > 1000000 && q > .4) { q -= .08; d = c.toDataURL("image/jpeg", q); } return d; }
  function prompt(st) {
    var t = st.theme;
    return "Design a LINE Official Account rich menu image, exactly 2500 × 1686 pixels, for \"DeepDistrict\", a learning lab in Bangkok, for " + t.en + " (" + t.th + "). " +
      "Top band 2500 × 330 px: the headline \"" + (st.headline || t.h) + "\"" + (st.promoLabel ? " and a button-like label \"" + st.promoLabel + "\" on the right" : "") + ", festive " + t.en + " decorations. " +
      "Below it, a 3 × 2 grid of six equal buttons (each about 833 × 678 px), keep each icon and words inside its cell: top row 1) \"ตารางเรียน\" calendar, 2) \"ชั่วโมงคงเหลือ\" clock, 3) \"สรุปการเรียน\" open book; " +
      "bottom row 4) \"แบบทดสอบฟรี\" checklist, 5) \"เว็บไซต์\" globe, 6) \"ติดต่อเจ้าหน้าที่\" chat bubble. Large bold Thai words with small English underneath, high contrast, easy to read on a phone. " +
      "No other text, no other brands' logos, no people. JPEG under 1 MB.";
  }

  /* ---------- the section on the Notifications page */
  var state = null;
  A.seasonMount = function (box) {
    if (!box) return;
    box.innerHTML = '<p class="muted">' + L("Loading…", "กำลังโหลด…") + "</p>";
    var fonts = document.fonts ? Promise.all(["700 60px Anuphan", "500 60px Anuphan"].map(function (f) { return document.fonts.load(f, "กขAa"); })).catch(function () {}) : Promise.resolve();
    Promise.all([A.api("GET", "line/season"), fonts]).then(function (x) { render(box, x[0]); }).catch(function (e) {
      box.innerHTML = '<header><h2>🎉 ' + L("Festival & special menus", "เมนูตามเทศกาล / วาระพิเศษ") + '</h2></header><p class="muted">' + esc(e.message) + "</p>";
    });
  };
  function render(box, d) {
    var cur = d.season;
    state = { theme: THEMES[0], headline: THEMES[0].h, sub: THEMES[0].s, promoLabel: "", promoUrl: "", seed: 7, own: null, to: "all", picked: {}, people: d.people || [], until: "" };
    var thm = THEMES.map(function (t, i) { return '<button type="button" class="chip' + (i ? "" : " is-on") + '" data-sea-theme="' + t.id + '">' + t.e + " " + esc(L(t.en, t.th)) + "</button>"; }).join("");
    box.innerHTML = '<header><h2>🎉 ' + L("Festival & special menus", "เมนูตามเทศกาล / วาระพิเศษ") + "</h2></header>" +
      (cur ? '<div class="note sea__now"><b>🎉 ' + L("Now in LINE: ", "ตอนนี้ใช้เมนูพิเศษ: ") + esc(cur.title) + "</b> · " +
        (cur.mode === "all" ? L("everyone", "ทุกคน") : L(cur.count + " people", cur.count + " คน")) +
        (cur.until ? " · " + L("back to the normal menu after ", "กลับเป็นเมนูปกติหลัง ") + esc(A.fmtDate(cur.until)) : "") +
        ' <button type="button" class="btn btn--sm" data-sea-end>↩️ ' + L("Back to the normal menu now", "กลับเป็นเมนูปกติตอนนี้") + "</button></div>" : "") +
      '<p class="muted small">' + L("A second menu for a festival or occasion: a headline at the top (tap = your promotion link or the website) above the same six buttons. Everyone else keeps the normal menu.",
        "เมนูชุดพิเศษสำหรับเทศกาลหรือวาระต่าง ๆ: มีหัวข้อด้านบน (แตะแล้วเปิดลิงก์โปรโมชันหรือเว็บไซต์) และ 6 ปุ่มเดิมด้านล่าง คนที่ไม่ได้เลือกยังเห็นเมนูปกติ") + "</p>" +
      '<div class="sea__grid"><div class="sea__form">' +
      '<div class="sea__h">1 · ' + L("Occasion", "เทศกาล / วาระ") + '</div><div class="sea__themes">' + thm + "</div>" +
      '<label class="field"><span>' + L("Headline on the picture", "หัวข้อบนรูป") + '</span><input data-sea-head maxlength="40" value="' + esc(state.headline) + '"></label>' +
      '<label class="field"><span>' + L("Small line under it", "ข้อความเล็กด้านล่าง") + '</span><input data-sea-sub maxlength="50" value="' + esc(state.sub) + '"></label>' +
      '<div class="grid2"><label class="field"><span>' + L("Promotion button (optional)", "ปุ่มโปรโมชัน (ไม่ใส่ก็ได้)") + '</span><input data-sea-plabel maxlength="20" placeholder="' + esc(L("e.g. 10% off", "เช่น ลด 10%")) + '"></label>' +
      '<label class="field"><span>' + L("Link (https://…)", "ลิงก์ (https://…)") + '</span><input data-sea-purl type="url" placeholder="https://deepdistrict.si/…"></label></div>' +
      '<div class="btnrow"><button type="button" class="btn btn--sm" data-sea-shuffle>🎲 ' + L("Other decoration", "ลายตกแต่งแบบอื่น") + '</button><label class="btn btn--sm">🖼 ' + L("Use my own picture…", "ใช้รูปของฉันเอง…") + '<input type="file" accept="image/png,image/jpeg" hidden data-sea-file></label>' +
      '<button type="button" class="btn btn--sm btn--ghost" data-sea-drawn hidden>' + L("Back to the drawn picture", "กลับไปใช้รูปที่ระบบวาด") + "</button></div>" +
      '<details class="rmx__prompt"><summary>' + L("Make the picture with an AI image tool (ready prompt)", "ทำรูปด้วย AI วาดรูป (มี prompt ให้พร้อม)") + '</summary><textarea readonly rows="6" class="rmx__text" data-sea-prompt></textarea><button type="button" class="btn btn--xs" data-sea-copy>📋 ' + L("Copy", "คัดลอก") + "</button></details>" +
      '<div class="sea__h">2 · ' + L("Who gets it", "ส่งให้ใคร") + "</div>" +
      '<div class="sea__to"><label><input type="radio" name="sea-to" value="all" checked> ' + L("Everyone on LINE", "ทุกคนที่เป็นเพื่อน LINE") + '</label><label><input type="radio" name="sea-to" value="some"> ' + L("Chosen people", "เลือกบางคน") + "</label></div>" +
      '<div class="sea__pick" data-sea-pick hidden><div class="btnrow"><input type="search" data-sea-q placeholder="' + esc(L("Search a name…", "ค้นหาชื่อ…")) + '">' +
      '<button type="button" class="btn btn--xs" data-sea-grp="parent">' + L("All parents", "ผู้ปกครองทั้งหมด") + '</button><button type="button" class="btn btn--xs" data-sea-grp="student">' + L("All learners", "นักเรียนทั้งหมด") + '</button><button type="button" class="btn btn--xs" data-sea-grp="friend">' + L("Friends not linked", "เพื่อนที่ยังไม่เชื่อม") + '</button><button type="button" class="btn btn--xs btn--ghost" data-sea-grp="">' + L("Clear", "ล้าง") + "</button></div>" +
      '<div class="sea__list" data-sea-list></div><p class="muted small" data-sea-count></p></div>' +
      '<div class="sea__h">3 · ' + L("Until", "ใช้ถึงวันที่") + '</div><label class="field"><span>' + L("Last day (optional) — after it, everyone has the normal menu again by itself", "วันสุดท้าย (ไม่ใส่ก็ได้) — หลังวันนี้ระบบกลับเป็นเมนูปกติให้เอง") + '</span><input type="date" data-sea-until min="' + A.today() + '"></label>' +
      '<div class="btnrow"><button type="button" class="btn btn--primary" data-sea-send>🚀 ' + L("Send this menu to LINE", "ส่งเมนูนี้เข้า LINE") + "</button></div></div>" +
      '<figure class="sea__pic"><img alt="" data-sea-img><figcaption class="muted small">' + L("Preview · the top band and each of the six boxes is a button", "ตัวอย่าง · แถบด้านบนและ 6 ช่องคือปุ่มที่แตะได้") + "</figcaption></figure></div>";
    paint(box); list(box);
    if (!box._wired) wire(box);
  }
  function paint(box) {
    var img = $("[data-sea-img]", box);
    if (img) img.src = state.own || draw(state).toDataURL("image/jpeg", .82);
    var p = $("[data-sea-prompt]", box); if (p) p.value = prompt(state);
  }
  function list(box) {
    var q = ($("[data-sea-q]", box) || {}).value || "", ql = q.toLowerCase();
    var rows = state.people.filter(function (p) { return !ql || (p.name + " " + p.kids.join(" ")).toLowerCase().indexOf(ql) >= 0; });
    $("[data-sea-list]", box).innerHTML = rows.length ? rows.map(function (p) {
      var r = ROLE[p.role] || [p.role, p.role];
      return '<label class="sea__p"><input type="checkbox" value="' + esc(p.key) + '"' + (state.picked[p.key] ? " checked" : "") + "> <b>" + esc(p.name) + '</b> <span class="tag">' + esc(L(r[0], r[1])) + "</span>" +
        (p.kids.length ? ' <span class="muted small">' + L("of ", "ของ ") + esc(p.kids.join(", ")) + "</span>" : "") + "</label>";
    }).join("") : '<p class="muted small">' + L("Nobody on LINE yet.", "ยังไม่มีใครใน LINE") + "</p>";
    $("[data-sea-count]", box).textContent = L("Chosen: ", "เลือกแล้ว: ") + Object.keys(state.picked).length + L(" people", " คน");
  }
  function wire(box) {
    box._wired = true;
    var later = 0;
    box.addEventListener("click", function (e) {
      var t = e.target.closest("[data-sea-theme],[data-sea-shuffle],[data-sea-grp],[data-sea-send],[data-sea-end],[data-sea-copy],[data-sea-drawn]");
      if (!t) return;
      if (t.hasAttribute("data-sea-theme")) {
        state.theme = THEMES.filter(function (x) { return x.id === t.getAttribute("data-sea-theme"); })[0];
        $$("[data-sea-theme]", box).forEach(function (b) { b.classList.toggle("is-on", b === t); });
        if (state.theme.id !== "custom") { state.headline = state.theme.h; state.sub = state.theme.s; $("[data-sea-head]", box).value = state.headline; $("[data-sea-sub]", box).value = state.sub; }
        paint(box);
      } else if (t.hasAttribute("data-sea-shuffle")) { state.seed = Math.floor(Math.random() * 1e6); state.own = null; $("[data-sea-drawn]", box).hidden = true; paint(box); }
      else if (t.hasAttribute("data-sea-drawn")) { state.own = null; t.hidden = true; paint(box); }
      else if (t.hasAttribute("data-sea-grp")) {
        var grp = t.getAttribute("data-sea-grp");
        if (!grp) state.picked = {};
        else state.people.forEach(function (p) { if (p.role === grp) state.picked[p.key] = true; });
        list(box);
      } else if (t.hasAttribute("data-sea-copy")) {
        var ta = $("[data-sea-prompt]", box); ta.select();
        (navigator.clipboard ? navigator.clipboard.writeText(ta.value) : Promise.reject()).then(function () { A.toast(L("Copied", "คัดลอกแล้ว")); }, function () { document.execCommand("copy"); A.toast(L("Copied", "คัดลอกแล้ว")); });
      } else if (t.hasAttribute("data-sea-end")) {
        if (!confirm(L("Put the normal menu back for everyone now?", "เปลี่ยนกลับเป็นเมนูปกติให้ทุกคนตอนนี้?"))) return;
        A.api("POST", "line/season", { action: "end" }).then(function () { A.toast("✅ " + L("Back to the normal menu", "กลับเป็นเมนูปกติแล้ว")); A.seasonMount(box); }).catch(function (er) { A.toast(er.message, "err"); });
      } else send(box, t);
    });
    box.addEventListener("input", function (e) {
      if (e.target.matches("[data-sea-head]")) state.headline = e.target.value;
      else if (e.target.matches("[data-sea-sub]")) state.sub = e.target.value;
      else if (e.target.matches("[data-sea-plabel]")) state.promoLabel = e.target.value.trim();
      else if (e.target.matches("[data-sea-purl]")) { state.promoUrl = e.target.value.trim(); return; }
      else if (e.target.matches("[data-sea-q]")) { list(box); return; }
      else return;
      clearTimeout(later); later = setTimeout(function () { paint(box); }, 250);
    });
    box.addEventListener("change", function (e) {
      if (e.target.name === "sea-to") { state.to = e.target.value; $("[data-sea-pick]", box).hidden = state.to !== "some"; }
      else if (e.target.closest("[data-sea-list]")) { if (e.target.checked) state.picked[e.target.value] = true; else delete state.picked[e.target.value]; list(box); }
      else if (e.target.matches("[data-sea-until]")) state.until = e.target.value;
      else if (e.target.matches("[data-sea-file]")) { own(box, e.target.files[0]); e.target.value = ""; }
    });
  }
  function own(box, file) {
    if (!file) return;
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      if (Math.abs(img.width / img.height - W / H) > .08 && !confirm(L("This picture is not 2500 × 1686 (3:2). It will be cropped to fit — the buttons may not match. Continue?", "รูปนี้ไม่ใช่ขนาด 2500 × 1686 (3:2) ระบบจะครอปให้พอดี ปุ่มอาจไม่ตรง ทำต่อไหม?"))) { URL.revokeObjectURL(url); return; }
      var c = document.createElement("canvas"); c.width = W; c.height = H;
      var k = Math.max(W / img.width, H / img.height), w = img.width * k, h = img.height * k;
      c.getContext("2d").drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
      state.own = jpeg(c); $("[data-sea-drawn]", box).hidden = false; paint(box); URL.revokeObjectURL(url);
    };
    img.src = url;
  }
  function send(box, btn) {
    var keys = Object.keys(state.picked);
    if (state.to === "some" && !keys.length) { A.toast(L("Choose at least one person", "เลือกผู้รับอย่างน้อย 1 คน"), "err"); return; }
    if (state.promoUrl && !/^https:\/\//.test(state.promoUrl)) { A.toast(L("The link must start with https://", "ลิงก์ต้องขึ้นต้นด้วย https://"), "err"); return; }
    if (state.promoLabel && !state.promoUrl) { A.toast(L("Add the link for the promotion button", "ใส่ลิงก์ของปุ่มโปรโมชันด้วย"), "err"); return; }
    var who = state.to === "all" ? L("everyone on LINE", "ทุกคนที่เป็นเพื่อน LINE") : L(keys.length + " people", keys.length + " คน");
    if (!confirm(L("Send this menu to " + who + "?", "ส่งเมนูนี้ให้ " + who + " ไหม?") + (state.until ? "\n" + L("Back to the normal menu after ", "กลับเป็นเมนูปกติหลัง ") + A.fmtDate(state.until) : ""))) return;
    var t = state.theme, title = (state.headline || t.th).trim();
    btn.disabled = true; btn.textContent = L("Sending…", "กำลังส่ง…");
    A.api("POST", "line/season", { action: "start", image: state.own || jpeg(draw(state)), title: title, bar: (t.e + " " + (t.id === "custom" ? title : t.th)).slice(0, 14), theme: t.id,
      promo: state.promoUrl ? { label: state.promoLabel || L("Open", "เปิดดู"), url: state.promoUrl } : null, to: state.to === "all" ? "all" : keys, until: state.until })
      .then(function (r) {
        if (r.ok) { A.toast("✅ " + L("The menu is in LINE for ", "ส่งเมนูเข้า LINE ให้ ") + who + L(" (open the chat again to see it)", " แล้ว (ปิดแล้วเปิดแชทใหม่เพื่อดู)")); A.seasonMount(box); return; }
        var N = { site: L("web address (https)", "ที่อยู่เว็บไซต์ (https)"), promo: L("promotion link", "ลิงก์โปรโมชัน"), image: L("picture", "รูป"), create: L("create the menu", "สร้างเมนู"), picture: L("upload the picture", "อัปโหลดรูป"), "default": L("show it to everyone", "ตั้งให้ทุกคน"), link: L("give it to the chosen people", "ส่งให้คนที่เลือก") };
        alert(L("The menu was not sent:", "ส่งเมนูไม่สำเร็จ:") + "\n" + r.steps.map(function (x) { return (x.ok ? "✅ " : "❌ ") + (N[x.step] || x.step) + (x.info ? " — " + x.info : ""); }).join("\n"));
        btn.disabled = false; btn.textContent = "🚀 " + L("Send this menu to LINE", "ส่งเมนูนี้เข้า LINE");
      }).catch(function (e) { A.toast(e.message, "err"); btn.disabled = false; btn.textContent = "🚀 " + L("Send this menu to LINE", "ส่งเมนูนี้เข้า LINE"); });
  }
})();
