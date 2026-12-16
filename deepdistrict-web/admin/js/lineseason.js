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
    { id: "courses", e: "📚", th: "คอร์สแนะนำ", en: "Recommended courses", h: "คอร์สแนะนำ เปิดรับสมัครแล้ว", s: "Recommended courses · enrol now", bg: ["#071a3d", "#0e5a8a"], ac: "#ffd166", deco: "stars", pick: true },
    { id: "promo", e: "🎁", th: "โปรโมชัน", en: "Promotion", h: "โปรพิเศษ สมัครวันนี้", s: "Special offer", bg: ["#3d0f5c", "#c2185b"], ac: "#ffd166", deco: "confetti" },
    { id: "custom", e: "✨", th: "กำหนดเอง", en: "Your own", h: "", s: "", bg: ["#0d2463", "#1c3fae"], ac: "#a8d2ff", deco: "stars" }
  ];
  var TILES = [["📅", "ตารางเรียน", "Schedule"], ["⏳", "ชั่วโมงคงเหลือ", "Hours left"], ["📘", "สรุปการเรียน", "Lesson summary"],
    ["📝", "แบบทดสอบฟรี", "Free tests"], ["🌐", "เว็บไซต์", "Website"], ["💬", "ติดต่อเจ้าหน้าที่", "Talk to staff"]];
  var GROUP_E = { programming: "💻", software: "📱", ai: "🧠", hardware: "🤖", research: "🔬", tests: "🎯", custom: "📘" };
  var TESTS = [["", "แบบทดสอบฟรีทั้งหมด", "All free tests"], ["sk1", "สอบเข้า ม.1 สวนกุหลาบ", "Suankularb M.1"], ["sp1", "สอบเข้า ม.1 สาธิตประสานมิตร", "Satit Prasarnmit M.1"],
    ["sk4", "สอบเข้า ม.4 สวนกุหลาบ", "Suankularb M.4"], ["tu4", "สอบเข้า ม.4 เตรียมอุดม", "Triam Udom M.4"], ["sp4", "สอบเข้า ม.4 สาธิตประสานมิตร", "Satit Prasarnmit M.4"],
    ["sat", "SAT", "SAT"], ["ielts", "IELTS", "IELTS"], ["alevel", "A-Level อังกฤษ", "A-Level English"]];
  var ROLE = { parent: ["Parent", "ผู้ปกครอง"], student: ["Learner", "นักเรียน"], teacher: ["Teacher", "ครู"], admin: ["Admin", "แอดมิน"], friend: ["LINE friend (not linked)", "เพื่อน LINE (ยังไม่เชื่อม)"] };

  /* ---------- the picture */
  function rng(a) { return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function fit(g, text, weight, px, max, fam) { g.font = weight + " " + px + "px " + fam; while (g.measureText(text).width > max && px > 20) { px -= 4; g.font = weight + " " + px + "px " + fam; } return px; }
  // break a line of Thai or English into at most n lines that fit (Thai has no spaces: use word segments)
  function wrap(g, text, max, n) {
    var parts = [];
    if (window.Intl && Intl.Segmenter) { var it = new Intl.Segmenter("th", { granularity: "word" }).segment(text); for (var p of it) parts.push(p.segment); }
    else parts = text.split(/(\s+)/);
    var lines = [""];
    parts.forEach(function (w) {
      var cur = lines[lines.length - 1];
      if (!cur || g.measureText(cur + w).width <= max) lines[lines.length - 1] = cur + w;
      else lines.push(w.replace(/^\s+/, ""));
    });
    lines = lines.map(function (l) { return l.trim(); }).filter(Boolean);
    return lines.length <= n ? lines : null;
  }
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
    if (st.style && st.style !== "classic") return drawStyled(c, st);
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
    if (st.mode === "pick") { drawPicked(g, st, rows, cols, TH, EM); return c; }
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
  // the six chosen buttons (courses, tests, a message to staff …): icon, name on up to two lines, a small line, a 🔥 badge
  function drawPicked(g, st, rows, cols, TH, EM) {
    var t = st.theme;
    st.slots.forEach(function (b, i) {
      var x = cols[i % 3] + 26, y = rows[i < 3 ? 0 : 1] + 26, w = cols[i % 3 + 1] - cols[i % 3] - 52, h = rows[i < 3 ? 1 : 2] - rows[i < 3 ? 0 : 1] - 52;
      rr(g, x, y, w, h, 46); g.fillStyle = b.hot ? "rgba(255,255,255,.2)" : "rgba(255,255,255,.12)"; g.fill();
      g.lineWidth = b.hot ? 8 : 4; g.strokeStyle = b.hot ? t.ac : "rgba(255,255,255,.28)"; g.stroke();
      var cx = x + w / 2, iy = y + 150;
      g.beginPath(); g.arc(cx, iy, 100, 0, Math.PI * 2); g.fillStyle = "rgba(255,255,255,.16)"; g.fill();
      g.textAlign = "center"; g.textBaseline = "middle"; g.font = "110px " + EM; g.fillStyle = "#fff"; g.fillText(b.e || "⭐", cx, iy + 6);
      if (b.hot) {
        var tag = "🔥 " + (b.tag || "ยอดนิยม"); g.font = "700 40px " + TH; var tw = g.measureText(tag).width + 44;
        rr(g, x + w - tw - 18, y + 18, tw, 62, 31); g.fillStyle = t.ac; g.fill(); g.fillStyle = t.bg[0]; g.fillText(tag, x + w - tw / 2 - 18, y + 51);
      }
      g.textBaseline = "alphabetic"; g.fillStyle = "#ffffff";
      var name = (b.t || "").trim(), px = 84, lines = null, sep = name.split(/\s+·\s+/);
      for (; px >= 66 && !lines; px -= 6) { g.font = "700 " + px + "px " + TH; if (g.measureText(name).width <= w - 70) lines = [name]; }   // one line when it fits
      if (lines) px += 6;
      else if (sep.length === 2) {                                   // "A · B" breaks at the dot
        for (px = 84; px >= 48 && !lines; px -= 6) { g.font = "700 " + px + "px " + TH; if (Math.max(g.measureText(sep[0]).width, g.measureText(sep[1]).width) <= w - 70) lines = sep; }
        if (lines) px += 6;
      }
      if (!lines) for (px = 84; px >= 48; px -= 6) { g.font = "700 " + px + "px " + TH; lines = wrap(g, name, w - 70, 2); if (lines) break; }
      g.font = "700 " + px + "px " + TH;
      if (!lines) { g.font = "700 48px " + TH; lines = [name]; fit(g, name, "700", 48, w - 70, TH); }
      var ty = lines.length > 1 ? y + 345 : y + 395;
      lines.forEach(function (l, k) { g.fillText(l, cx, ty + k * px * 1.12); });
      if (b.s) { fit(g, b.s, "500", 50, w - 70, TH); g.fillStyle = t.ac; g.fillText(b.s, cx, y + h - 52); }
    });
  }
  /* ---------- Gen Z styles (since r70): bold Kanit type, bento tiles, stickers.
     pop = neo-brutalist bento on cream · neon = dark glass with colour blobs · pastel = soft Y2K gradients */
  var KN = '"Kanit", "Anuphan", sans-serif';
  var STYLES = [["pop", "🔥 Pop", "Pop"], ["neon", "🌌 Neon", "Neon"], ["pastel", "🍬 Pastel", "Pastel"], ["classic", "คลาสสิก", "Classic"]];
  var POP = ["#C8F55A", "#B8A4FF", "#FF8AD8", "#7FD8FF", "#FFB14E", "#FFE45C"];
  function titleFit(g, name, maxW, font, big, small) {           // one line if it can, else "A · B", else two lines
    var px, lines = null, sep = name.split(/\s+·\s+/);
    for (px = big; px >= Math.max(small, big * .78) && !lines; px -= 4) { g.font = font(px); if (g.measureText(name).width <= maxW) lines = [name]; }
    if (!lines && sep.length === 2) for (px = big; px >= small && !lines; px -= 4) { g.font = font(px); if (Math.max(g.measureText(sep[0]).width, g.measureText(sep[1]).width) <= maxW) lines = sep; }
    if (!lines) for (px = big; px >= small && !lines; px -= 4) { g.font = font(px); lines = wrap(g, name, maxW, 2); }
    if (lines) px += 4; else { px = small; lines = [name]; }
    g.font = font(px); return { lines: lines, px: px };
  }
  function grain(g, R, a) { g.save(); for (var i = 0; i < 9000; i++) { g.globalAlpha = a * R(); g.fillStyle = R() > .5 ? "#fff" : "#000"; g.fillRect(R() * W, R() * H, 2, 2); } g.restore(); }
  function sticker(g, text, x, y, rot, bg, fg, border) {
    g.save(); g.translate(x, y); g.rotate(rot); g.font = "800 44px " + KN; var tw = g.measureText(text).width + 52;
    if (border) { rr(g, -tw + 8, 8, tw, 74, 37); g.fillStyle = border; g.fill(); }
    rr(g, -tw, 0, tw, 74, 37); g.fillStyle = bg; g.fill(); if (border) { g.lineWidth = 5; g.strokeStyle = border; g.stroke(); }
    g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, -tw / 2, 40); g.restore();
  }
  function blob(g, x, y, r, col, a) { var gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)"); g.save(); g.globalAlpha = a; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }
  function slotsOf(st) { return st.mode === "pick" && st.slots ? st.slots : TILES.map(function (t, i) { return { k: "std", i: i, e: t[0], t: t[1], s: t[2] }; }); }
  function drawStyled(c, st) {
    var g = c.getContext("2d"), R = rng(st.seed || 7), sty = st.style, t = st.theme, EM = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
    var dark = sty === "neon", ink = sty === "pop" ? "#111111" : sty === "pastel" ? "#2A1B5C" : "#ffffff";
    // background
    if (sty === "pop") {
      g.fillStyle = "#F6F1E7"; g.fillRect(0, 0, W, H); g.fillStyle = "rgba(17,17,17,.09)";
      for (var gx = 30; gx < W; gx += 60) for (var gy = 30; gy < H; gy += 60) { g.beginPath(); g.arc(gx, gy, 3.2, 0, Math.PI * 2); g.fill(); }
    } else if (sty === "neon") {
      g.fillStyle = "#08070F"; g.fillRect(0, 0, W, H);
      [["#7C3AED", .2, .25], ["#EC4899", .85, .2], ["#06B6D4", .15, .9], ["#84CC16", .7, .95], ["#F59E0B", .5, .55]].forEach(function (b, i) { blob(g, b[1] * W + (R() - .5) * 300, b[2] * H + (R() - .5) * 200, 700 + R() * 300, b[0], i === 4 ? .35 : .75); });
      grain(g, R, .06);
    } else {
      var bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, "#FFE3F1"); bg.addColorStop(.5, "#E9E0FF"); bg.addColorStop(1, "#D6F0FF"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      [["#FFB8DC", .1, .2], ["#C9B8FF", .9, .1], ["#B8F2D8", .8, .9], ["#BFE3FF", .2, .95]].forEach(function (b) { blob(g, b[1] * W, b[2] * H, 800, b[0], .9); });
      g.fillStyle = "#ffffff"; for (var k = 0; k < 26; k++) { g.globalAlpha = .5 + R() * .4; g.font = (24 + R() * 40) + "px " + KN; g.fillText("✦", R() * W, R() * H); } g.globalAlpha = 1;
    }
    // header
    var right = W - 80, pill = st.promoLabel || "";
    if (pill) {
      g.font = "800 60px " + KN; var pw = g.measureText(pill + " →").width + 96;
      g.save(); g.translate(right - pw / 2, TOP / 2 - 6); g.rotate(sty === "pop" ? -.04 : 0);
      if (sty === "pop") { rr(g, -pw / 2 + 12, -60 + 12, pw, 120, 60); g.fillStyle = "#111"; g.fill(); }
      rr(g, -pw / 2, -60, pw, 120, 60);
      if (sty === "pop") g.fillStyle = "#FF5FCB";
      else { var pg = g.createLinearGradient(-pw / 2, 0, pw / 2, 0); pg.addColorStop(0, dark ? "#7CF7FF" : "#FF7EB6"); pg.addColorStop(1, dark ? "#C8F55A" : "#9B7BFF"); g.fillStyle = pg; }
      g.fill(); if (sty === "pop") { g.lineWidth = 6; g.strokeStyle = "#111"; g.stroke(); }
      g.fillStyle = dark ? "#08070F" : sty === "pop" ? "#111" : "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(pill + " →", 0, 6); g.restore();
      right -= pw + 60;
    }
    g.textAlign = "center"; g.textBaseline = "middle";
    g.beginPath(); g.arc(160, 160, 96, 0, Math.PI * 2);
    g.fillStyle = sty === "pop" ? "#C8F55A" : dark ? "rgba(255,255,255,.1)" : "rgba(255,255,255,.75)"; g.fill();
    if (sty === "pop") { g.lineWidth = 6; g.strokeStyle = "#111"; g.stroke(); }
    g.font = "112px " + EM; g.fillStyle = "#fff"; g.fillText(t.e, 160, 168);
    g.textAlign = "left"; g.textBaseline = "alphabetic";
    var x0 = 300, head = st.headline || t.th, hp = fit(g, head, "italic 900", 132, right - x0, KN);
    if (dark) { var hg = g.createLinearGradient(x0, 0, x0 + g.measureText(head).width, 0); hg.addColorStop(0, "#7CF7FF"); hg.addColorStop(.5, "#FF8AD8"); hg.addColorStop(1, "#C8F55A"); g.fillStyle = hg; }
    else g.fillStyle = ink;
    g.fillText(head, x0, 172 + (132 - hp) * .3);
    var sub = (st.sub || "") + (st.sub ? "  ·  " : "") + "DeepDistrict";
    var sp = fit(g, sub, "600", 44, Math.min(right - x0, 1500) - 60, KN), sw = g.measureText(sub).width + 56;
    rr(g, x0, 212, sw, 72, 36); g.fillStyle = sty === "pop" ? "#111" : dark ? "rgba(255,255,255,.12)" : "rgba(255,255,255,.85)"; g.fill();
    g.fillStyle = sty === "pop" ? "#F6F1E7" : dark ? "#E8E6FF" : "#6B4FD8"; g.fillText(sub, x0 + 28, 262 - (44 - sp) * .3);
    if (sty === "pop") { g.fillStyle = "#111"; g.fillRect(0, TOP - 7, W, 7); }
    // six tiles
    var rows = [TOP, TOP + (H - TOP) / 2, H], cols = [0, 833, 1666, 2500];
    slotsOf(st).forEach(function (b, i) {
      var x = cols[i % 3] + 30, y = rows[i < 3 ? 0 : 1] + 30, w = cols[i % 3 + 1] - cols[i % 3] - 74, h = rows[i < 3 ? 1 : 2] - rows[i < 3 ? 0 : 1] - 74;
      var staff = b.k === "std" && b.i === 5, fill, tcol = ink, scol;
      if (sty === "pop") {
        fill = staff ? "#111111" : POP[i % POP.length]; tcol = staff ? "#F6F1E7" : "#111"; scol = staff ? "#C8F55A" : "rgba(17,17,17,.72)";
        rr(g, x + 16, y + 16, w, h, 42); g.fillStyle = "#111"; g.fill();
        rr(g, x, y, w, h, 42); g.fillStyle = fill; g.fill(); g.lineWidth = 7; g.strokeStyle = "#111"; g.stroke();
      } else if (dark) {
        rr(g, x, y, w, h, 48); g.fillStyle = b.hot ? "rgba(255,255,255,.11)" : "rgba(255,255,255,.065)"; g.fill();
        var bd = g.createLinearGradient(x, y, x + w, y + h); bd.addColorStop(0, b.hot ? "#FF8AD8" : "rgba(124,247,255,.55)"); bd.addColorStop(1, b.hot ? "#C8F55A" : "rgba(184,164,255,.35)");
        g.lineWidth = b.hot ? 6 : 3; g.strokeStyle = bd; g.stroke(); scol = "#9FF3FF"; tcol = "#ffffff";
      } else {
        g.save(); g.shadowColor = "rgba(107,79,216,.25)"; g.shadowBlur = 40; g.shadowOffsetY = 14;
        rr(g, x, y, w, h, 60); g.fillStyle = staff ? "#2A1B5C" : "rgba(255,255,255,.88)"; g.fill(); g.restore();
        tcol = staff ? "#ffffff" : "#2A1B5C"; scol = staff ? "#FFC2E2" : "#8B6CF0";
      }
      // icon
      var ix = x + 70 + 52, iy = y + 70 + 52;
      if (sty === "pastel") { var ig = g.createLinearGradient(ix - 90, iy - 90, ix + 90, iy + 90); ig.addColorStop(0, "#FFC2E2"); ig.addColorStop(1, "#C9B8FF"); g.beginPath(); g.arc(ix, iy, 92, 0, Math.PI * 2); g.fillStyle = ig; g.fill(); }
      else if (dark) { g.beginPath(); g.arc(ix, iy, 92, 0, Math.PI * 2); g.fillStyle = "rgba(255,255,255,.08)"; g.fill(); }
      else { g.beginPath(); g.arc(ix, iy, 92, 0, Math.PI * 2); g.fillStyle = staff ? "#2A2A2A" : "rgba(255,255,255,.55)"; g.fill(); g.lineWidth = 5; g.strokeStyle = staff ? "#F6F1E7" : "#111"; g.stroke(); }
      g.textAlign = "center"; g.textBaseline = "middle"; g.font = "112px " + EM; g.fillStyle = "#fff"; g.fillText(b.e || "⭐", ix, iy + 6);
      if (b.hot) {
        if (sty === "pop") sticker(g, "HOT 🔥", x + w - 26, y + 34, .07, "#111", "#C8F55A");
        else if (dark) sticker(g, "🔥 HOT", x + w - 26, y + 34, 0, "#FF5FCB", "#ffffff");
        else sticker(g, "🔥 ยอดนิยม", x + w - 26, y + 34, .05, "#FF7EB6", "#ffffff");
      }
      // name + small line, left-aligned
      g.textAlign = "left"; g.textBaseline = "alphabetic";
      var tx = x + 56, tw2 = w - 112, f = titleFit(g, (b.t || "").trim(), tw2, function (px) { return "800 " + px + "px " + KN; }, 96, 54);
      var by = y + h - (b.s ? 118 : 70);
      g.fillStyle = tcol;
      f.lines.forEach(function (l, k) { g.fillText(l, tx, by - (f.lines.length - 1 - k) * f.px * 1.08); });
      if (b.s) { fit(g, b.s, "600", 46, tw2, KN); g.fillStyle = scol; g.fillText(b.s, tx, y + h - 52); }
    });
    return c;
  }
  function jpeg(c) { var q = .9, d = c.toDataURL("image/jpeg", q); while (d.length * .75 > 1000000 && q > .4) { q -= .08; d = c.toDataURL("image/jpeg", q); } return d; }
  function prompt(st) {
    var t = st.theme;
    if (st.mode === "pick") return "Design a LINE Official Account rich menu image, exactly 2500 × 1686 pixels, for \"DeepDistrict\", a learning lab in Bangkok (" + t.en + "). " +
      "Top band 2500 × 330 px: the headline \"" + (st.headline || t.h) + "\"" + (st.promoLabel ? " and a button-like label \"" + st.promoLabel + "\" on the right" : "") + ". " +
      "Below it, a 3 × 2 grid of six equal buttons (each about 833 × 678 px), keep each icon and words inside its cell: " +
      st.slots.map(function (b, i) { return (i + 1) + ") \"" + b.t + "\"" + (b.s ? " with the small line \"" + b.s + "\"" : "") + (b.hot ? " and a small \"popular\" badge" : ""); }).join("; ") +
      ". Style: " + ({ pop: "Gen Z neo-brutalist bento grid, cream background with dot grid, bright lime / lilac / pink / sky tiles with thick black outlines and hard offset shadows, sticker badges, chunky italic Thai display type (like Kanit Black)",
        neon: "Gen Z dark mode, glowing colour blobs (violet, pink, cyan, lime) with film grain, frosted-glass tiles with gradient borders, gradient headline text",
        pastel: "soft Y2K pastel gradient (pink, lilac, sky), white rounded tiles with soft shadows, sparkles, chunky Thai display type" }[st.style] || "modern and clean") +
      ". Large bold Thai words, high contrast, easy to read on a phone. No other text, no other brands' logos, no people. JPEG under 1 MB.";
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
    var fonts = document.fonts ? Promise.all(["700 60px Anuphan", "500 60px Anuphan", "600 60px Kanit", "800 60px Kanit", "italic 900 60px Kanit"].map(function (f) { return document.fonts.load(f, "กขAa"); })).catch(function () {}) : Promise.resolve();
    Promise.all([A.api("GET", "line/season"), fonts]).then(function (x) { render(box, x[0]); }).catch(function (e) {
      box.innerHTML = '<header><h2>🎉 ' + L("Festival & special menus", "เมนูตามเทศกาล / วาระพิเศษ") + '</h2></header><p class="muted">' + esc(e.message) + "</p>";
    });
  };
  function render(box, d) {
    var cur = d.season;
    state = { theme: THEMES[0], headline: THEMES[0].h, sub: THEMES[0].s, promoLabel: "", promoUrl: "", seed: 7, own: null, to: "all", picked: {}, people: d.people || [], until: "", mode: "std", slots: null, style: "classic" };
    var thm = THEMES.map(function (t, i) { return '<button type="button" class="chip' + (i ? "" : " is-on") + '" data-sea-theme="' + t.id + '">' + t.e + " " + esc(L(t.en, t.th)) + "</button>"; }).join("");
    box.innerHTML = '<header><h2>🎉 ' + L("Festival & special menus", "เมนูตามเทศกาล / วาระพิเศษ") + '</h2><button type="button" class="btn btn--sm" data-sea-check>🔍 ' + L("Check with LINE: who sees which menu", "ตรวจกับ LINE: ใครเห็นเมนูไหน") + "</button></header>" +
      '<div data-sea-checkout hidden></div>' +
      (cur ? '<div class="note sea__now"><b>🎉 ' + L("Now in LINE: ", "ตอนนี้ใช้เมนูพิเศษ: ") + esc(cur.title) + "</b> · " +
        (cur.mode === "all" ? L("everyone", "ทุกคน") : L(cur.count + " people", cur.count + " คน")) +
        (cur.buttons && cur.buttons.length ? '<br><span class="small">' + L("Buttons: ", "ปุ่ม: ") + esc(cur.buttons.join(" · ")) + "</span>" : "") +
        (cur.until ? " · " + L("back to the normal menu after ", "กลับเป็นเมนูปกติหลัง ") + esc(A.fmtDate(cur.until)) : "") +
        ' <button type="button" class="btn btn--sm" data-sea-end>↩️ ' + L("Back to the normal menu now", "กลับเป็นเมนูปกติตอนนี้") + "</button></div>" : "") +
      '<p class="muted small">' + L("A second menu for a festival or occasion: a headline at the top (tap = your promotion link or the website) above the same six buttons. Everyone else keeps the normal menu.",
        "เมนูชุดพิเศษสำหรับเทศกาลหรือวาระต่าง ๆ: มีหัวข้อด้านบน (แตะแล้วเปิดลิงก์โปรโมชันหรือเว็บไซต์) และ 6 ปุ่มเดิมด้านล่าง คนที่ไม่ได้เลือกยังเห็นเมนูปกติ") + "</p>" +
      '<div class="sea__grid"><div class="sea__form">' +
      '<div class="sea__h">1 · ' + L("Occasion", "เทศกาล / วาระ") + '</div><div class="sea__themes">' + thm + "</div>" +
      '<div class="sea__styles"><span class="muted small">' + L("Picture style:", "สไตล์รูป:") + "</span>" + STYLES.map(function (x) { return '<button type="button" class="chip' + (x[0] === state.style ? " is-on" : "") + '" data-sea-style="' + x[0] + '">' + esc(L(x[2], x[1])) + "</button>"; }).join("") + "</div>" +
      '<label class="field"><span>' + L("Headline on the picture", "หัวข้อบนรูป") + '</span><input data-sea-head maxlength="40" value="' + esc(state.headline) + '"></label>' +
      '<label class="field"><span>' + L("Small line under it", "ข้อความเล็กด้านล่าง") + '</span><input data-sea-sub maxlength="50" value="' + esc(state.sub) + '"></label>' +
      '<div class="grid2"><label class="field"><span>' + L("Promotion button (optional)", "ปุ่มโปรโมชัน (ไม่ใส่ก็ได้)") + '</span><input data-sea-plabel maxlength="20" placeholder="' + esc(L("e.g. 10% off", "เช่น ลด 10%")) + '"></label>' +
      '<label class="field"><span>' + L("Link (https://… or /page of our website)", "ลิงก์ (https://… หรือ /หน้าในเว็บไซต์)") + '</span><input data-sea-purl placeholder="https://deepdistrict.si/…"></label></div>' +
      '<div class="btnrow"><button type="button" class="btn btn--sm" data-sea-shuffle>🎲 ' + L("Other decoration", "ลายตกแต่งแบบอื่น") + '</button><label class="btn btn--sm">🖼 ' + L("Use my own picture…", "ใช้รูปของฉันเอง…") + '<input type="file" accept="image/png,image/jpeg" hidden data-sea-file></label>' +
      '<button type="button" class="btn btn--sm btn--ghost" data-sea-drawn hidden>' + L("Back to the drawn picture", "กลับไปใช้รูปที่ระบบวาด") + "</button></div>" +
      '<details class="rmx__prompt"><summary>' + L("Make the picture with an AI image tool (ready prompt)", "ทำรูปด้วย AI วาดรูป (มี prompt ให้พร้อม)") + '</summary><textarea readonly rows="6" class="rmx__text" data-sea-prompt></textarea><button type="button" class="btn btn--xs" data-sea-copy>📋 ' + L("Copy", "คัดลอก") + "</button></details>" +
      '<div class="sea__h">2 · ' + L("The six buttons", "ปุ่ม 6 ช่องในเมนู") + "</div>" +
      '<div class="sea__to"><label><input type="radio" name="sea-mode" value="std" checked> ' + L("Normal buttons (schedule, hours …)", "ปุ่มปกติ (ตารางเรียน ชั่วโมง …)") + '</label><label><input type="radio" name="sea-mode" value="pick"> ' + L("📚 Courses on the menu (choose which)", "📚 ใส่คอร์สในเมนู (เลือกได้ว่าคอร์สไหน)") + "</label></div>" +
      '<div class="sea__slots" data-sea-slots hidden></div>' +
      '<div class="sea__h">3 · ' + L("Who gets it", "ส่งให้ใคร") + "</div>" +
      '<div class="sea__to"><label><input type="radio" name="sea-to" value="all" checked> ' + L("Everyone on LINE", "ทุกคนที่เป็นเพื่อน LINE") + '</label><label><input type="radio" name="sea-to" value="some"> ' + L("Chosen people", "เลือกบางคน") + "</label></div>" +
      '<div class="sea__pick" data-sea-pick hidden><div class="btnrow"><input type="search" data-sea-q placeholder="' + esc(L("Search a name…", "ค้นหาชื่อ…")) + '">' +
      '<button type="button" class="btn btn--xs" data-sea-grp="parent">' + L("All parents", "ผู้ปกครองทั้งหมด") + '</button><button type="button" class="btn btn--xs" data-sea-grp="student">' + L("All learners", "นักเรียนทั้งหมด") + '</button><button type="button" class="btn btn--xs" data-sea-grp="friend">' + L("Friends not linked", "เพื่อนที่ยังไม่เชื่อม") + '</button><button type="button" class="btn btn--xs btn--ghost" data-sea-grp="">' + L("Clear", "ล้าง") + "</button></div>" +
      '<div class="sea__list" data-sea-list></div><p class="muted small" data-sea-count></p></div>' +
      '<div class="sea__h">4 · ' + L("Until", "ใช้ถึงวันที่") + '</div><label class="field"><span>' + L("Last day (optional) — after it, everyone has the normal menu again by itself", "วันสุดท้าย (ไม่ใส่ก็ได้) — หลังวันนี้ระบบกลับเป็นเมนูปกติให้เอง") + '</span><input type="date" data-sea-until min="' + A.today() + '"></label>' +
      '<div class="sea__h">5 · ' + L("Tell them in the chat (optional)", "แจ้งในแชทด้วย (ไม่บังคับ)") + "</div>" +
      '<label class="sea__ann"><input type="checkbox" data-sea-ann> ' + L("Also send a chat message, so people open the chat and see the new menu", "ส่งข้อความในแชทด้วย ลูกค้าจะเปิดแชทแล้วเห็นเมนูใหม่ทันที") + "</label>" +
      '<textarea data-sea-anntext rows="3" maxlength="500" hidden>' + esc("🎉 เมนูใหม่มาแล้ว! แตะแถบ \"เมนู\" ด้านล่างแชทเพื่อดูคอร์สและบริการทั้งหมดค่ะ\n\nOur new menu is here — tap \"Menu\" at the bottom of this chat.") + "</textarea>" +
      '<p class="muted small" data-sea-annnote hidden>' + L("Each person who gets it counts as one message in your LINE plan (the free plan has 300 a month). Changing the menu alone costs nothing.", "ข้อความนี้นับโควตาข้อความของ LINE คนละ 1 ข้อความ (แพ็กเกจฟรีได้ 300 ข้อความต่อเดือน) การเปลี่ยนเมนูอย่างเดียวไม่เสียโควตา") + "</p>" +
      '<p class="note small">📱 ' + L("Menus show only in the LINE app on a phone or tablet — not in LINE on a computer. People see the change when they open the chat again (it can take a minute).", "เมนูแสดงเฉพาะในแอป LINE บนมือถือหรือแท็บเล็ต — LINE บนคอมพิวเตอร์ไม่แสดงเมนู ลูกค้าจะเห็นเมื่อปิดแล้วเปิดแชทใหม่ (อาจใช้เวลาประมาณ 1 นาที)") + "</p>" +
      '<div class="btnrow"><button type="button" class="btn btn--primary" data-sea-send>🚀 ' + L("Send this menu to LINE", "ส่งเมนูนี้เข้า LINE") + "</button></div></div>" +
      '<figure class="sea__pic"><img alt="" data-sea-img><figcaption class="muted small">' + L("Preview · the top band and each of the six boxes is a button", "ตัวอย่าง · แถบด้านบนและ 6 ช่องคือปุ่มที่แตะได้") + "</figcaption></figure></div>";
    paint(box); list(box);
    if (!box._wired) wire(box);
  }

  /* ---------- the six buttons chosen here: courses from the back office, free tests, a message to staff */
  function shortTitle(c) { return String(A.tx(c.title) || c.code).split(" · ")[0].split(": ")[0].replace(/\s*\(.*\)\s*$/, "").trim(); }
  function courseList() {
    return A.coursesByGroup(A.courses().filter(function (c) { return c.status === "open" && c.visible !== false; }));
  }
  function slotFor(v, old) {           // a fresh button for a choice in the list
    var k = v.split(":"), sl;
    if (k[0] === "std") { var tl = TILES[+k[1]]; sl = { k: "std", i: +k[1], e: tl[0], t: tl[1], s: tl[2] }; }
    else if (k[0] === "c") {
      var c = A.course(k.slice(1).join(":")) || { code: k[1], title: { th: k[1], en: k[1] } };
      sl = { k: "c", code: c.code, e: GROUP_E[c.group] || "📘", t: shortTitle(c), s: c.code + (c.hours ? " · " + c.hours + L(" h", " ชม.") : "") };
      if (c.source !== "site") sl.text = "สนใจคอร์ส " + shortTitle(c) + " (" + c.code + ")";
    } else if (k[0] === "test") { var x = TESTS.filter(function (z) { return z[0] === k[1]; })[0] || TESTS[0]; sl = { k: "test", exam: x[0], e: "📝", t: x[0] ? "ลองข้อสอบฟรี" : "แบบทดสอบฟรี", s: x[0] ? x[1] : "Free tests" }; }
    else sl = { k: "msg", e: "💬", t: "", s: "", text: "" };
    sl.hot = old ? !!old.hot : false;
    return sl;
  }
  function slotValue(b) { return b.k === "std" ? "std:" + b.i : b.k === "c" ? "c:" + b.code : b.k === "test" ? "test:" + (b.exam || "") : "msg"; }
  /* ready-made menus: [id, chip, headline, small line, six buttons]; a button = [what, icon, name, small line, popular]
     what = a course code, "test:<exam>", "std:<0-5>". A course that is not open falls back to a message to staff. */
  var PRESETS = [
    ["rec", "✨ คอร์สแนะนำ", "คอร์สแนะนำ เปิดรับสมัครแล้ว", "Recommended courses · enrol now", [
      ["ENG130", "📗", "อังกฤษ ม.1 · ม.ต้น", "English M.1–M.3"], ["SKT140", "🏫", "อังกฤษสอบเข้า ม.4", "สวนกุหลาบ · เตรียมอุดม", 1],
      ["INNO", "💡", "AI Innovation", "วิจัย · นวัตกรรม · ตีพิมพ์", 1], ["EDG220", "🤖", "STEM AI", "สร้าง AI จริงบน Raspberry Pi 5", 1],
      ["test:", "📝", "ลองข้อสอบ ม.4 ฟรี", "สวนกุหลาบ · เตรียมอุดม"], ["std:5", "💬", "สอบถาม · สมัครเรียน", "คุยกับเจ้าหน้าที่"]]],
    ["eng", "🇬🇧 ภาษาอังกฤษ", "คอร์สภาษาอังกฤษ ทุกระดับ", "English · M.1 to university", [
      ["ENG130", "📗", "อังกฤษ ม.ต้น", "ม.1–ม.3 · พื้นฐานแน่น"], ["SKT140", "🏫", "อังกฤษสอบเข้า ม.4", "สวนกุหลาบ · เตรียมอุดม", 1],
      ["ENG230", "📘", "อังกฤษ ม.ปลาย", "TGAT1 · A-Level"], ["IEL200", "🌏", "IELTS", "Band 6.5 → 7.5+", 1],
      ["SAT220", "✍️", "SAT EBRW", "Reading & Writing"], ["std:5", "💬", "สอบถาม · สมัครเรียน", "คุยกับเจ้าหน้าที่"]]],
    ["abroad", "🎓 IELTS · SAT", "เตรียมสอบ IELTS · SAT", "International programmes & study abroad", [
      ["IEL200", "🌏", "IELTS Academic", "Band 6.5 → 7.5+", 1], ["SAT210", "📐", "SAT Math", "Digital SAT · Desmos", 1],
      ["SAT220", "✍️", "SAT EBRW", "Reading & Writing"], ["AAT210", "🧮", "CU-AAT Math", "จุฬาฯ นานาชาติ"],
      ["test:sat", "📝", "ลองข้อสอบ SAT ฟรี", "Reading & Writing"], ["std:5", "💬", "สอบถาม · สมัครเรียน", "คุยกับเจ้าหน้าที่"]]],
    ["sci", "🔬 ฟิสิกส์ · คณิต", "ฟิสิกส์ · คณิต ม.ต้น ม.ปลาย", "Physics & Maths · M.1–M.6", [
      ["PHY130", "🧲", "ฟิสิกส์ ม.ต้น", "เข้าใจจริงก่อนขึ้น ม.4"], ["PHY230", "⚛️", "ฟิสิกส์ ม.ปลาย", "A-Level · TPAT3 · TBAT", 1],
      ["MTH130", "➗", "คณิต ม.ต้น", "เข้มข้น ม.1–ม.3"], ["MTH230", "📈", "คณิต ม.ปลาย", "A-Level · SAT · CU-AAT", 1],
      ["SAT210", "📐", "SAT Math", "Digital SAT"], ["std:5", "💬", "สอบถาม · สมัครเรียน", "คุยกับเจ้าหน้าที่"]]],
    ["ai", "🤖 AI · STEM", "AI · STEM · นวัตกรรม", "Build real AI projects", [
      ["INNO", "💡", "AI Innovation", "วิจัย · นวัตกรรม · ตีพิมพ์", 1], ["EDG220", "🤖", "STEM AI", "สร้าง AI จริงบน Raspberry Pi 5", 1],
      ["ACE110", "⚡", "Vibe Coding", "สร้างแอปจริงด้วย AI"], ["GEN120", "🎨", "Generative AI", "สำหรับนักเรียน"],
      ["RES330", "🏆", "เตรียมแข่งขัน", "โปสเตอร์ · Pitch · งานประกวด"], ["std:5", "💬", "สอบถาม · สมัครเรียน", "คุยกับเจ้าหน้าที่"]]],
    ["entry", "🏫 สอบเข้า ม.1 · ม.4", "ติวสอบเข้า ม.1 · ม.4", "Entrance English · Suankularb · Triam Udom", [
      ["SKB110", "🎒", "สอบเข้า ม.1", "สวนกุหลาบ GATE / EPLUS+"], ["SKT140", "🏫", "สอบเข้า ม.4", "สวนกุหลาบ · เตรียมอุดม", 1],
      ["test:sk1", "📝", "ข้อสอบ ม.1 ฟรี", "สวนกุหลาบ"], ["test:sk4", "📝", "ข้อสอบ ม.4 ฟรี", "สวนกุหลาบ"],
      ["test:tu4", "📝", "ข้อสอบ ม.4 ฟรี", "เตรียมอุดม"], ["std:5", "💬", "สอบถาม · สมัครเรียน", "คุยกับเจ้าหน้าที่"]]]
  ];
  function preset(id) {
    var P = PRESETS.filter(function (x) { return x[0] === id; })[0] || PRESETS[0];
    var open = {}; courseList().forEach(function (c) { open[c.code] = true; });
    state.preset = P[0];
    state.slots = P[4].map(function (b) {
      var what = b[0], sl;
      if (/^(test|std):/.test(what)) sl = slotFor(what);
      else if (open[what]) sl = slotFor("c:" + what);
      else { sl = slotFor("msg"); sl.text = "สนใจคอร์ส " + b[2]; }
      sl.e = b[1]; sl.t = b[2]; sl.s = b[3]; sl.hot = !!b[4];
      if (what === "std:5") sl.t = b[2];
      return sl;
    });
    return P;
  }
  function setStyle(box, id) {
    state.style = id; state.own = null; var d = $("[data-sea-drawn]", box); if (d) d.hidden = true;
    $$("[data-sea-style]", box).forEach(function (b) { b.classList.toggle("is-on", b.getAttribute("data-sea-style") === id); });
  }
  function usePreset(box, id) {
    var P = preset(id);
    state.headline = P[2]; state.sub = P[3]; $("[data-sea-head]", box).value = state.headline; $("[data-sea-sub]", box).value = state.sub;
  }
  function tapNote(b) {
    if (b.k === "std") return L("Same as the normal button", "ทำงานเหมือนปุ่มปกติ");
    if (b.k === "test") return L("Opens the free tests on the website", "แตะแล้วเปิดแบบทดสอบฟรีบนเว็บไซต์");
    if (b.k === "c" && !b.text) return L("Opens the course page on the website", "แตะแล้วเปิดหน้าคอร์สบนเว็บไซต์");
    return L("Sends this message in the chat — our staff answer: ", "แตะแล้วส่งข้อความนี้ในแชท เจ้าหน้าที่ตอบต่อ: ");
  }
  function renderSlots(box) {
    var el = $("[data-sea-slots]", box); el.hidden = state.mode !== "pick";
    if (state.mode !== "pick") return;
    var groups = {}, order = [];
    courseList().forEach(function (c) { var g = A.groupName(c.group); if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(c); });
    function opts(b) {
      var v = slotValue(b), o = function (val, txt) { return '<option value="' + esc(val) + '"' + (val === v ? " selected" : "") + ">" + esc(txt) + "</option>"; };
      var html = '<optgroup label="' + esc(L("Courses in the back office", "คอร์สในระบบหลังบ้าน")) + ' ↓"></optgroup>';
      if (b.k === "c" && !courseList().some(function (c) { return c.code === b.code; })) html += o(v, b.code + " (" + L("not open", "ไม่ได้เปิดรับ") + ")");
      order.forEach(function (g) { html += '<optgroup label="' + esc(g) + '">' + groups[g].map(function (c) { return o("c:" + c.code, c.code + " · " + A.tx(c.title)); }).join("") + "</optgroup>"; });
      html += '<optgroup label="' + esc(L("Free tests", "แบบทดสอบฟรี")) + '">' + TESTS.map(function (x) { return o("test:" + x[0], "📝 " + L(x[2], x[1])); }).join("") + "</optgroup>";
      html += '<optgroup label="' + esc(L("Normal buttons", "ปุ่มปกติ")) + '">' + TILES.map(function (x, i) { return o("std:" + i, x[0] + " " + L(x[2], x[1])); }).join("") + "</optgroup>";
      return html + '<optgroup label="' + esc(L("Other", "อื่น ๆ")) + '">' + o("msg", "💬 " + L("My own message to staff…", "ข้อความถึงเจ้าหน้าที่ (พิมพ์เอง)…")) + "</optgroup>";
    }
    el.innerHTML = '<div class="sea__presets"><span class="muted small">' + L("Ready-made menus:", "เมนูสำเร็จรูป:") + "</span>" +
      PRESETS.map(function (P) { return '<button type="button" class="chip' + (state.preset === P[0] ? " is-on" : "") + '" data-sea-preset="' + P[0] + '">' + esc(P[1]) + "</button>"; }).join("") + "</div>" +
      '<details class="sea__cpick"' + (state.cpickOpen ? " open" : "") + '><summary>📚 ' + L("Choose courses for the menu (tick up to 5)", "เลือกคอร์สลงเมนู (ติ๊กได้สูงสุด 5 คอร์ส)") + ' <span class="muted small">· ' +
        L("on the menu now: ", "อยู่บนเมนูตอนนี้: ") + state.slots.filter(function (b) { return b.k === "c"; }).length + "</span></summary>" +
        order.map(function (g) { return '<div class="sea__cgrp"><b>' + esc(g) + "</b>" + groups[g].map(function (c) {
          var on = state.slots.some(function (b) { return b.k === "c" && b.code === c.code; });
          return '<label class="sea__cc' + (on ? " is-on" : "") + '"><input type="checkbox" data-sea-pickc value="' + esc(c.code) + '"' + (on ? " checked" : "") + "> <span>" + esc(c.code) + "</span> " + esc(A.tx(c.title)) + "</label>";
        }).join("") + "</div>"; }).join("") + "</details>" +
      state.slots.map(function (b, i) {
        var msg = b.k === "msg" || (b.k === "c" && b.text);
        return '<div class="sea__slot" data-slot="' + i + '"><div class="sea__slotTop"><span class="sea__n">' + (i + 1) + '</span><select data-sl="pick" aria-label="' + esc(L("Button ", "ปุ่มที่ ") + (i + 1)) + '">' + opts(b) + "</select>" +
          '<label class="sea__hot"><input type="checkbox" data-sl="hot"' + (b.hot ? " checked" : "") + "> 🔥 " + L("Popular", "ยอดนิยม") + "</label></div>" +
          '<div class="sea__slotRow"><input data-sl="e" class="sea__emo" maxlength="4" value="' + esc(b.e || "") + '" aria-label="icon"><input data-sl="t" maxlength="40" value="' + esc(b.t || "") + '" placeholder="' + esc(L("Name on the button", "ชื่อบนปุ่ม")) + '">' +
          '<input data-sl="s" maxlength="40" value="' + esc(b.s || "") + '" placeholder="' + esc(L("Small line", "บรรทัดเล็ก")) + '"></div>' +
          '<p class="muted small">' + esc(tapNote(b)) + "</p>" +
          (msg ? '<input data-sl="text" maxlength="300" class="sea__msg" value="' + esc(b.text || "") + '" placeholder="' + esc(L("e.g. Interested in the M.4 entrance English course", "เช่น สนใจคอร์สอังกฤษสอบเข้า ม.4")) + '">' : "") + "</div>";
      }).join("");
  }
  function toTiles() {
    return state.slots.map(function (b) {
      var label = (b.t || "DeepDistrict").slice(0, 20);
      if (b.k === "std") return { std: b.i, label: label };
      if (b.k === "test") return { label: label, path: "/pages/tests.html" + (b.exam ? "?exam=" + b.exam : "") };
      if (b.k === "c" && !b.text) return { label: label, path: "/pages/programs.html#course-" + b.code };
      return { label: label, text: (b.text || ("สนใจ " + (b.t || ""))).trim() };
    });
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
      var t = e.target.closest("[data-sea-theme],[data-sea-shuffle],[data-sea-grp],[data-sea-send],[data-sea-end],[data-sea-copy],[data-sea-drawn],[data-sea-preset],[data-sea-style],[data-sea-check]");
      if (!t) return;
      if (t.hasAttribute("data-sea-check")) { check(box, t); return; }
      if (t.hasAttribute("data-sea-style")) { setStyle(box, t.getAttribute("data-sea-style")); paint(box); return; }
      if (t.hasAttribute("data-sea-preset")) { usePreset(box, t.getAttribute("data-sea-preset")); renderSlots(box); paint(box); return; }
      if (t.hasAttribute("data-sea-theme")) {
        state.theme = THEMES.filter(function (x) { return x.id === t.getAttribute("data-sea-theme"); })[0];
        $$("[data-sea-theme]", box).forEach(function (b) { b.classList.toggle("is-on", b === t); });
        if (state.theme.pick && state.style === "classic") setStyle(box, "pop");
        if (state.theme.pick && !state.slots) { usePreset(box, "rec"); }
        else if (state.theme.id !== "custom") { state.headline = state.theme.h; state.sub = state.theme.s; $("[data-sea-head]", box).value = state.headline; $("[data-sea-sub]", box).value = state.sub; }
        if (state.theme.pick) {
          state.mode = "pick";
          $$("[name=sea-mode]", box).forEach(function (r) { r.checked = r.value === "pick"; });
          if (!state.promoLabel && !state.promoUrl) {
            state.promoLabel = "ดูคอร์สทั้งหมด"; state.promoUrl = "/pages/programs.html#catalog";
            $("[data-sea-plabel]", box).value = state.promoLabel; $("[data-sea-purl]", box).value = state.promoUrl;
          }
          renderSlots(box);
        }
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
    box.addEventListener("toggle", function (e) { if (e.target.matches && e.target.matches(".sea__cpick")) state.cpickOpen = e.target.open; }, true);
    box.addEventListener("input", function (e) {
      var sl = e.target.closest("[data-slot]");
      if (sl && e.target.matches("input[data-sl]:not([type=checkbox])")) {
        state.slots[+sl.getAttribute("data-slot")][e.target.getAttribute("data-sl")] = e.target.value;
        clearTimeout(later); later = setTimeout(function () { paint(box); }, 250); return;
      }
      if (e.target.matches("[data-sea-head]")) state.headline = e.target.value;
      else if (e.target.matches("[data-sea-sub]")) state.sub = e.target.value;
      else if (e.target.matches("[data-sea-plabel]")) state.promoLabel = e.target.value.trim();
      else if (e.target.matches("[data-sea-purl]")) { state.promoUrl = e.target.value.trim(); return; }
      else if (e.target.matches("[data-sea-q]")) { list(box); return; }
      else return;
      clearTimeout(later); later = setTimeout(function () { paint(box); }, 250);
    });
    box.addEventListener("change", function (e) {
      var sl = e.target.closest("[data-slot]");
      if (sl) {
        var i = +sl.getAttribute("data-slot"), w = e.target.getAttribute("data-sl");
        if (w === "pick") { state.slots[i] = slotFor(e.target.value, state.slots[i]); renderSlots(box); paint(box); }
        else if (w === "hot") { state.slots[i].hot = e.target.checked; paint(box); }
        return;
      }
      if (e.target.matches("[data-sea-ann]")) { $("[data-sea-anntext]", box).hidden = $("[data-sea-annnote]", box).hidden = !e.target.checked; return; }
      if (e.target.matches("[data-sea-pickc]")) { pickCourse(box, e.target.value, e.target.checked); return; }
      if (e.target.name === "sea-mode") { state.mode = e.target.value; if (state.mode === "pick" && !state.slots) preset("rec"); renderSlots(box); paint(box); return; }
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
  /* what LINE really has: the menu for everyone and the menu each linked person sees */
  function check(box, btn) {
    var out = $("[data-sea-checkout]", box); out.hidden = false; out.innerHTML = '<p class="muted">' + L("Asking LINE…", "กำลังถาม LINE…") + "</p>"; btn.disabled = true;
    var K = { festival: ["🎉 special menu", "🎉 เมนูพิเศษ"], normal: ["📋 normal menu", "📋 เมนูปกติ"], other: ["another menu (made in LINE OA Manager)", "เมนูอื่น (ตั้งใน LINE OA Manager)"], none: ["no menu", "ไม่มีเมนู"] };
    var k = function (x) { var v = K[x] || K.none; return L(v[0], v[1]); };
    A.api("GET", "line/season?check=1").then(function (d) {
      btn.disabled = false;
      if (!d.ok) { out.innerHTML = '<p class="alert">' + esc(d.info || "LINE") + "</p>"; return; }
      var warn = d.default === "none" ? '<p class="alert">' + L("LINE has no menu for everyone. Set up the normal menu first (LINE menu section above → Make the menu), or send a special menu to everyone.", "LINE ยังไม่มีเมนูสำหรับทุกคน ให้ตั้งเมนูปกติก่อน (ส่วน \"เมนูใน LINE\" ด้านบน → สร้างเมนู) หรือส่งเมนูพิเศษแบบทุกคน") + "</p>" : "";
      out.innerHTML = '<div class="sea__check"><p><b>' + L("Everyone (default): ", "ทุกคน (ค่าเริ่มต้น): ") + "</b>" + k(d.default) + "</p>" + warn +
        (d.people.length ? '<table class="tbl tbl--sm"><thead><tr><th>' + L("Linked person", "คนที่เชื่อม LINE") + "</th><th>" + L("Sees now", "เห็นตอนนี้") + "</th></tr></thead><tbody>" +
          d.people.map(function (p) { return "<tr><td>" + esc(p.name) + "</td><td>" + k(p.sees) + (p.own ? ' <span class="muted small">(' + L("set for this person", "ตั้งเฉพาะคนนี้") + ")</span>" : "") + "</td></tr>"; }).join("") + "</tbody></table>"
          : '<p class="muted small">' + L("No one has linked their LINE yet — the default above is what every friend sees.", "ยังไม่มีใครเชื่อม LINE — ทุกคนที่เป็นเพื่อนเห็นตามค่าเริ่มต้นด้านบน") + "</p>") +
        '<p class="muted small">' + L("If LINE says the special menu but the phone shows nothing: open LINE on the phone (not the computer), close the DeepDistrict chat and open it again; make sure the person has not blocked the account.",
          "ถ้า LINE บอกว่าเป็นเมนูพิเศษแล้วแต่มือถือยังไม่เห็น: เปิดแอป LINE บนมือถือ (ไม่ใช่คอมพิวเตอร์) ปิดแชท DeepDistrict แล้วเปิดใหม่ และตรวจว่าไม่ได้บล็อกบัญชี") + "</p></div>";
    }).catch(function (e) { btn.disabled = false; out.innerHTML = '<p class="alert">' + esc(e.message) + "</p>"; });
  }
  /* tick courses to put them on the menu: they fill buttons 1–5 in the order ticked; button 6 stays */
  function pickCourse(box, code, on) {
    var cur = state.slots.slice(0, 5), keep = state.slots[5];
    var courses = cur.filter(function (b) { return b.k === "c" && b.code !== code; });
    if (on) {
      if (courses.length >= 5) { A.toast(L("Up to 5 courses — button 6 is for questions", "เลือกได้สูงสุด 5 คอร์ส — ปุ่มที่ 6 ไว้สำหรับสอบถาม"), "err"); renderSlots(box); return; }
      courses.push(slotFor("c:" + code));
    }
    var others = cur.filter(function (b) { return b.k !== "c"; });
    var fill = [slotFor("test:"), slotFor("std:4"), slotFor("std:0"), slotFor("std:1"), slotFor("std:2")];
    var next = courses.concat(others).slice(0, 5);
    while (next.length < 5) next.push(fill.shift());
    state.slots = next.concat([keep]); state.preset = null;
    renderSlots(box); paint(box);
  }
  function send(box, btn) {
    var keys = Object.keys(state.picked);
    if (state.to === "some" && !keys.length) { A.toast(L("Choose at least one person", "เลือกผู้รับอย่างน้อย 1 คน"), "err"); return; }
    if (state.promoUrl && !/^(https:\/\/|\/)/.test(state.promoUrl)) { A.toast(L("The link must start with https://", "ลิงก์ต้องขึ้นต้นด้วย https://"), "err"); return; }
    if (state.mode === "pick" && state.slots.some(function (b) { return !String(b.t || "").trim(); })) { A.toast(L("Give every button a name", "ใส่ชื่อให้ทุกปุ่ม"), "err"); return; }
    if (state.promoLabel && !state.promoUrl) { A.toast(L("Add the link for the promotion button", "ใส่ลิงก์ของปุ่มโปรโมชันด้วย"), "err"); return; }
    var who = state.to === "all" ? L("everyone on LINE", "ทุกคนที่เป็นเพื่อน LINE") : L(keys.length + " people", keys.length + " คน");
    if (!confirm(L("Send this menu to " + who + "?", "ส่งเมนูนี้ให้ " + who + " ไหม?") + (state.until ? "\n" + L("Back to the normal menu after ", "กลับเป็นเมนูปกติหลัง ") + A.fmtDate(state.until) : ""))) return;
    var t = state.theme, title = (state.headline || t.th).trim();
    btn.disabled = true; btn.textContent = L("Sending…", "กำลังส่ง…");
    A.api("POST", "line/season", { action: "start", image: state.own || jpeg(draw(state)), title: title, bar: (t.e + " " + (t.id === "custom" ? title : t.th)).slice(0, 14), theme: t.id,
      promo: state.promoUrl ? { label: state.promoLabel || L("Open", "เปิดดู"), url: state.promoUrl } : null, to: state.to === "all" ? "all" : keys, until: state.until, tiles: state.mode === "pick" ? toTiles() : null,
      announce: $("[data-sea-ann]", box).checked ? $("[data-sea-anntext]", box).value : "" })
      .then(function (r) {
        var an = r.steps.filter(function (x) { return x.step === "announce"; })[0];
        if (an && !an.ok) A.toast(L("The menu is in LINE, but the chat message failed: ", "ส่งเมนูแล้ว แต่ส่งข้อความแจ้งไม่สำเร็จ: ") + an.info, "err");
        if (r.ok) { A.toast("✅ " + L("The menu is in LINE for ", "ส่งเมนูเข้า LINE ให้ ") + who + L(" — on a phone, close and open the chat again to see it", " แล้ว — บนมือถือ ปิดแล้วเปิดแชทใหม่เพื่อดู")); A.seasonMount(box); return; }
        var N = { site: L("web address (https)", "ที่อยู่เว็บไซต์ (https)"), promo: L("promotion link", "ลิงก์โปรโมชัน"), image: L("picture", "รูป"), create: L("create the menu", "สร้างเมนู"), picture: L("upload the picture", "อัปโหลดรูป"), "default": L("show it to everyone", "ตั้งให้ทุกคน"), link: L("give it to the chosen people", "ส่งให้คนที่เลือก") };
        alert(L("The menu was not sent:", "ส่งเมนูไม่สำเร็จ:") + "\n" + r.steps.map(function (x) { return (x.ok ? "✅ " : "❌ ") + (N[x.step] || x.step) + (x.info ? " — " + x.info : ""); }).join("\n"));
        btn.disabled = false; btn.textContent = "🚀 " + L("Send this menu to LINE", "ส่งเมนูนี้เข้า LINE");
      }).catch(function (e) { A.toast(e.message, "err"); btn.disabled = false; btn.textContent = "🚀 " + L("Send this menu to LINE", "ส่งเมนูนี้เข้า LINE"); });
  }
})();
