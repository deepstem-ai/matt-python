/* DeepDistrict back office — a LINE menu for a festival or a special occasion (since 6.5 r67).
   Next to the normal menu, the admin makes a second menu with its own picture: a headline band at the top
   (tapping it opens a promotion link or the website) above the same six buttons. Choose a theme (New Year,
   Songkran, exams …) and the picture is drawn here, or upload your own. Send it to everyone, or to chosen people
   only; everyone else keeps the normal menu. On the chosen last day it goes back to the normal menu by itself.
   Only LINE settings change — no records of learners, lessons or payments. */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc, $ = A.$, $$ = A.$$;
  var W = 2500, H = 1686, TOP = 330, TABH = 150;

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
    ["📝", "แบบทดสอบฟรี", "Free tests"], ["☰", "เมนูทั้งหมด", "All menus"], ["💬", "ติดต่อเจ้าหน้าที่", "Talk to staff"]];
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
  function draw(st) {              // every menu picture carries a tiny version mark in the bottom corner
    var c = drawBase(st), g = c.getContext("2d"), v = A.verLabel || "";
    if (v) { g.save(); g.font = "500 30px sans-serif"; g.textAlign = "right"; g.textBaseline = "bottom"; g.globalAlpha = .55; g.fillStyle = "#000"; g.fillText(v, W - 22, H - 12); g.fillStyle = "#fff"; g.fillText(v, W - 24, H - 14); g.restore(); }
    return c;
  }
  function drawBase(st) {
    var t = st.theme, c = document.createElement("canvas"); c.width = W; c.height = H;
    if (st.style && st.style !== "classic") return drawStyled(c, st);
    var g = c.getContext("2d"), R = rng(st.seed || 7), FF = fontOf(st), TH = FF[2], B = FF[3], SM = FF[4], EM = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
    var pal = palOf(st); if (pal) t = Object.assign({}, t, { bg: pal.bg, ac: pal.ac });
    var bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, t.bg[0]); bg.addColorStop(1, t.bg[1]); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    deco(g, t.deco, t.ac, R);
    // the headline band
    g.fillStyle = "rgba(0,0,0,.22)"; g.fillRect(0, 0, W, TOP);
    g.fillStyle = t.ac; g.globalAlpha = .9; g.fillRect(0, TOP - 8, W, 8); g.globalAlpha = 1;
    var right = W - 90, pill = st.promoLabel ? st.promoLabel : "";
    if (pill) {
      g.font = B + " 64px " + TH; var pw = g.measureText(pill + "  ›").width + 90;
      rr(g, right - pw, TOP / 2 - 60, pw, 120, 60); g.fillStyle = t.ac; g.fill();
      g.fillStyle = t.bg[0]; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(pill + "  ›", right - pw / 2, TOP / 2 + 4); right -= pw + 50;
    }
    g.textAlign = "left"; g.textBaseline = "alphabetic";
    g.font = "120px " + EM; g.fillText(t.e, 90, 200);
    var x0 = 275, hp = fit(g, st.headline || t.th, B, 132, right - x0, TH);
    g.fillStyle = "#ffffff"; g.shadowColor = "rgba(0,0,0,.35)"; g.shadowBlur = 18; g.fillText(st.headline || t.th, x0, 175 + (132 - hp) * .3); g.shadowBlur = 0;
    var sub = /DeepDistrict/i.test(st.sub || "") ? st.sub : (st.sub || "") + (st.sub ? "  ·  " : "") + "DeepDistrict";
    fit(g, sub, SM, 58, right - x0, TH); g.fillStyle = t.ac; g.fillText(sub, x0, 268);
    var top = TOP + (st.tabs ? TABH : 0);
    drawTabs(g, st, TH);
    if (st.mode === "pick" && st.slots) { drawPicked(g, st, t, top, FF, EM); return c; }
    slotsOf(st).forEach(function (b, k) {
      var r = cell(st, k, top, 26), x = r[0], y = r[1], w = r[2], h = r[3];
      rr(g, x, y, w, h, 46); g.fillStyle = "rgba(255,255,255,.12)"; g.fill(); g.lineWidth = 4; g.strokeStyle = "rgba(255,255,255,.28)"; g.stroke();
      var cx = x + w / 2, iy = y + Math.min(h * .33, 230);
      g.beginPath(); g.arc(cx, iy, 118, 0, Math.PI * 2); g.fillStyle = "rgba(255,255,255,.16)"; g.fill();
      g.textAlign = "center"; g.textBaseline = "middle"; g.font = "130px " + EM; g.fillStyle = "#fff"; g.fillText(b.e, cx, iy + 8);
      var ty = Math.min(y + h * .72, iy + 260);
      g.textBaseline = "alphabetic"; fit(g, b.t, B, 92, w - 60, TH); g.fillStyle = "#ffffff"; g.fillText(b.t, cx, ty);
      fit(g, b.s, SM, 54, w - 60, TH); g.fillStyle = t.ac; g.fillText(b.s, cx, ty + 92);
    });
    return c;
  }
  // two tabs under the headline (since r72): the tab of this picture is lit, tapping the other switches menus in LINE
  function drawTabs(g, st, font) {
    if (!st.tabs) return;
    var sty = st.style || "classic", t = st.theme, half = W / 2, y = TOP + 16, h = TABH - 32;
    [0, 1].forEach(function (k) {
      var on = (st.tabOn || 0) === k, x = k * half + 36, w = half - 72, bg, fg, line = null;
      if (sty === "pop") { bg = on ? "#111111" : "#FFFFFF"; fg = on ? "#C8F55A" : "#111111"; line = "#111111"; }
      else if (sty === "neon") { bg = on ? "#7CF7FF" : "rgba(255,255,255,.08)"; fg = on ? "#08070F" : "#E8E6FF"; line = on ? null : "rgba(124,247,255,.45)"; }
      else if (sty === "pastel") { bg = on ? "#2A1B5C" : "rgba(255,255,255,.75)"; fg = on ? "#FFFFFF" : "#6B4FD8"; }
      else if (sty === "minimal") { bg = on ? "#111827" : "#FFFFFF"; fg = on ? "#FFFFFF" : "#111827"; line = on ? null : "#E5E7EB"; }
      else if (sty === "block") { var pb = palOf(st); bg = on ? (pb ? pb.ac : "#FFE45C") : "rgba(255,255,255,.12)"; fg = on ? (lum(bg) > .6 ? "#111" : "#fff") : "#FFFFFF"; }
      else { bg = on ? t.ac : "rgba(0,0,0,.28)"; fg = on ? t.bg[0] : "rgba(255,255,255,.85)"; line = on ? null : "rgba(255,255,255,.3)"; }
      if (sty === "pop" && on) { rr(g, x + 10, y + 10, w, h, h / 2); g.fillStyle = "#FF5FCB"; g.fill(); }
      rr(g, x, y, w, h, h / 2); g.fillStyle = bg; g.fill();
      if (line) { g.lineWidth = sty === "pop" ? 6 : 4; g.strokeStyle = line; g.stroke(); }
      var label = (st.tabLabels && st.tabLabels[k]) || (k ? "Tab B" : "Tab A");
      fit(g, label, "800", 72, w - 80, font); g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(label + (on ? "" : "  ›"), x + w / 2, y + h / 2 + 4);
    });
    g.textAlign = "left"; g.textBaseline = "alphabetic";
  }
  // the chosen buttons (courses, tests, a message to staff …): icon, name on up to two lines, a small line, a 🔥 badge
  function drawPicked(g, st, t, top, FF, EM) {
    var TH = FF[2], B = FF[3], SM = FF[4];
    slotsOf(st).forEach(function (b, k) {
      var r = cell(st, k, top, 26), x = r[0], y = r[1], w = r[2], h = r[3];
      rr(g, x, y, w, h, 46); g.fillStyle = b.hot ? "rgba(255,255,255,.2)" : "rgba(255,255,255,.12)"; g.fill();
      g.lineWidth = b.hot ? 8 : 4; g.strokeStyle = b.hot ? t.ac : "rgba(255,255,255,.28)"; g.stroke();
      var cx = x + w / 2, iy = y + Math.max(150, h * .3);
      g.beginPath(); g.arc(cx, iy, 100, 0, Math.PI * 2); g.fillStyle = "rgba(255,255,255,.16)"; g.fill();
      g.textAlign = "center"; g.textBaseline = "middle"; g.font = "110px " + EM; g.fillStyle = "#fff"; g.fillText(b.e || "⭐", cx, iy + 6);
      if (b.hot) {
        var tag = "🔥 " + (b.tag || "ยอดนิยม"); g.font = B + " 40px " + TH; var tw = g.measureText(tag).width + 44;
        rr(g, x + w - tw - 18, y + 18, tw, 62, 31); g.fillStyle = t.ac; g.fill(); g.fillStyle = t.bg[0]; g.fillText(tag, x + w - tw / 2 - 18, y + 51);
      }
      g.textBaseline = "alphabetic"; g.fillStyle = "#ffffff";
      var f = titleFit(g, (b.t || "").trim(), w - 70, function (px) { return B + " " + px + "px " + TH; }, 84, 48);
      var ty = iy + (f.lines.length > 1 ? 195 : 245);
      f.lines.forEach(function (l, j) { g.fillText(l, cx, ty + j * f.px * 1.12); });
      if (b.s) { fit(g, b.s, SM, 50, w - 70, TH); g.fillStyle = t.ac; g.fillText(b.s, cx, Math.min(y + h - 52, ty + f.lines.length * f.px * 1.12 + 40)); }
    });
  }
  /* ---------- Gen Z styles (since r70): bold Kanit type, bento tiles, stickers.
     pop = neo-brutalist bento on cream · neon = dark glass with colour blobs · pastel = soft Y2K gradients */
  var KN = '"Kanit", "Anuphan", sans-serif';
  var STYLES = [["pop", "🔥 Pop", "Pop"], ["neon", "🌌 Neon", "Neon"], ["pastel", "🍬 Pastel", "Pastel"], ["block", "🟥 บล็อกสีสด", "Bold blocks"], ["minimal", "⚪ มินิมอล", "Minimal"], ["classic", "🎨 คลาสสิก", "Classic"]];
  // fonts for the picture (all bundled with the site, OFL): family, weight for big words, weight for small words
  var FONTS = [["kanit", "Kanit", '"Kanit", "Anuphan", sans-serif', "800", "600", "Bold & modern"], ["anuphan", "Anuphan", '"Anuphan", "IBM Plex Sans Thai", sans-serif', "700", "500", "Clean"],
    ["plex", "IBM Plex", '"IBM Plex Sans Thai", "Anuphan", sans-serif', "600", "500", "Formal"], ["sriracha", "Sriracha", '"DDSigSR", "Anuphan", sans-serif', "400", "400", "Hand-written"],
    ["charm", "Charmonman", '"DDSigCM", "Anuphan", sans-serif', "400", "400", "Elegant"]];
  // colour themes: two background colours, an accent and six tile colours
  var PALETTES = [["auto", "อัตโนมัติ", "Auto", null],
    ["ocean", "ทะเล", "Ocean", { bg: ["#06244F", "#0E7490"], ac: "#67E8F9", tiles: ["#38BDF8", "#22D3EE", "#A5F3FC", "#60A5FA", "#2DD4BF", "#E0F2FE"] }],
    ["sunset", "พระอาทิตย์ตก", "Sunset", { bg: ["#4C0519", "#C2410C"], ac: "#FDBA74", tiles: ["#FB923C", "#F472B6", "#FDE68A", "#FCA5A5", "#FDBA74", "#FECDD3"] }],
    ["mint", "มิ้นต์", "Mint", { bg: ["#052E2B", "#047857"], ac: "#A7F3D0", tiles: ["#6EE7B7", "#BEF264", "#99F6E4", "#A7F3D0", "#D9F99D", "#CCFBF1"] }],
    ["grape", "องุ่น", "Grape", { bg: ["#2E1065", "#6D28D9"], ac: "#F0ABFC", tiles: ["#C4B5FD", "#F0ABFC", "#A5B4FC", "#DDD6FE", "#F5D0FE", "#E0E7FF"] }],
    ["candy", "แคนดี้", "Candy", { bg: ["#831843", "#DB2777"], ac: "#FDE047", tiles: ["#F9A8D4", "#FDE047", "#93C5FD", "#86EFAC", "#FDBA74", "#C4B5FD"] }],
    ["gold", "ทองหรู", "Luxe gold", { bg: ["#0C0A09", "#292524"], ac: "#FACC15", tiles: ["#FDE68A", "#FACC15", "#E7E5E4", "#FCD34D", "#D6D3D1", "#FEF3C7"] }],
    ["mono", "ขาวดำ", "Mono", { bg: ["#0A0A0A", "#262626"], ac: "#FFFFFF", tiles: ["#F5F5F5", "#D4D4D4", "#E5E5E5", "#A3A3A3", "#FAFAFA", "#D4D4D4"] }],
    ["brand", "สี DeepDistrict", "DeepDistrict", { bg: ["#0D2463", "#1C3FAE"], ac: "#A8D2FF", tiles: ["#A8D2FF", "#C7D2FE", "#93C5FD", "#BFDBFE", "#DBEAFE", "#E0E7FF"] }]];
  // button layouts: cells as fractions of the area under the headline (x, y, w, h)
  var LAYOUTS = [["g6", "6 ปุ่ม (3×2)", "6 buttons", [[0, 0, 1 / 3, .5], [1 / 3, 0, 1 / 3, .5], [2 / 3, 0, 1 / 3, .5], [0, .5, 1 / 3, .5], [1 / 3, .5, 1 / 3, .5], [2 / 3, .5, 1 / 3, .5]]],
    ["w1g3", "1 ใหญ่ + 3", "1 wide + 3", [[0, 0, 1, .5], [0, .5, 1 / 3, .5], [1 / 3, .5, 1 / 3, .5], [2 / 3, .5, 1 / 3, .5]]],
    ["w2g3", "5 ปุ่ม (2 + 3)", "5 buttons", [[0, 0, .5, .5], [.5, 0, .5, .5], [0, .5, 1 / 3, .5], [1 / 3, .5, 1 / 3, .5], [2 / 3, .5, 1 / 3, .5]]],
    ["g4", "4 ปุ่ม (2×2)", "4 buttons", [[0, 0, .5, .5], [.5, 0, .5, .5], [0, .5, .5, .5], [.5, .5, .5, .5]]],
    ["g3", "3 ปุ่มแนวตั้ง", "3 tall", [[0, 0, 1 / 3, 1], [1 / 3, 0, 1 / 3, 1], [2 / 3, 0, 1 / 3, 1]]],
    ["g2", "2 ปุ่มใหญ่", "2 big", [[0, 0, .5, 1], [.5, 0, .5, 1]]]];
  var SHOW = { 6: [0, 1, 2, 3, 4, 5], 5: [0, 1, 2, 3, 5], 4: [0, 1, 2, 5], 3: [0, 1, 5], 2: [0, 5] };          // which of the six buttons each layout keeps
  var SHOW_STD = { 6: [0, 1, 2, 3, 4, 5], 5: [0, 1, 2, 3, 5], 4: [0, 1, 3, 5], 3: [0, 1, 5], 2: [0, 5] };
  function layoutOf(st) { return (LAYOUTS.filter(function (l) { return l[0] === st.layout; })[0] || LAYOUTS[0]); }
  function shown(st) { var n = layoutOf(st)[3].length; return (st.mode === "pick" && st.slots ? SHOW : SHOW_STD)[n]; }
  function cell(st, k, top, pad) {
    var f = layoutOf(st)[3][k], ah = H - top;
    var x0 = Math.round(f[0] * W), x1 = Math.round((f[0] + f[2]) * W), y0 = top + Math.round(f[1] * ah), y1 = top + Math.round((f[1] + f[3]) * ah);
    return [x0 + pad, y0 + pad, x1 - x0 - 2 * pad, y1 - y0 - 2 * pad];
  }
  function fontOf(st) { var d = st.style === "classic" ? "anuphan" : "kanit"; return FONTS.filter(function (f) { return f[0] === (st.font || d); })[0] || FONTS[0]; }
  function palOf(st) { if (st.pal === "custom" && st.custom) return st.custom; var p = PALETTES.filter(function (x) { return x[0] === st.pal; })[0]; return p ? p[3] : null; }
  function customPal(c) {           // three colours chosen by the admin → a whole theme
    var mix = function (h, w) { var n = parseInt(h.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return "#" + [r, g, b].map(function (v) { return ("0" + Math.round(v + (255 - v) * w).toString(16)).slice(-2); }).join(""); };
    return { bg: [c[0], c[1]], ac: c[2], tiles: [mix(c[0], .55), mix(c[1], .55), mix(c[2], .35), mix(c[0], .75), mix(c[1], .75), mix(c[2], .6)] };
  }
  function lum(h) { var n = parseInt(String(h).slice(1), 16); return ((n >> 16) * .299 + ((n >> 8) & 255) * .587 + (n & 255) * .114) / 255; }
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
  function slotsOf(st) {          // the buttons that show in the chosen layout
    var all = st.mode === "pick" && st.slots ? st.slots : TILES.map(function (t, i) { return { k: "std", i: i, e: t[0], t: st.isEn ? t[2] : t[1], s: st.isEn ? "" : t[2] }; });
    return shown(st).map(function (i) { return all[i]; });
  }
  function drawStyled(c, st) {
    var g = c.getContext("2d"), R = rng(st.seed || 7), sty = st.style, t = st.theme, EM = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
    var FF = fontOf(st), KN = FF[2], BW = FF[3], SW = FF[4], HW = FF[0] === "kanit" ? "italic 900" : FF[3];
    var pal = palOf(st), TC = pal ? pal.tiles : POP;
    var dark = sty === "neon", ink = sty === "pop" || sty === "minimal" ? "#111111" : sty === "pastel" ? "#2A1B5C" : "#ffffff";
    var blockBg = pal ? pal.bg[0] : "#111111";
    // background
    if (sty === "pop") {
      g.fillStyle = "#F6F1E7"; g.fillRect(0, 0, W, H); g.fillStyle = "rgba(17,17,17,.09)";
      for (var gx = 30; gx < W; gx += 60) for (var gy = 30; gy < H; gy += 60) { g.beginPath(); g.arc(gx, gy, 3.2, 0, Math.PI * 2); g.fill(); }
    } else if (sty === "neon") {
      g.fillStyle = pal ? pal.bg[0] : "#08070F"; g.fillRect(0, 0, W, H);
      (pal ? [[TC[0], .2, .25], [TC[1], .85, .2], [TC[2], .15, .9], [TC[3], .7, .95], [pal.ac, .5, .55]] : [["#7C3AED", .2, .25], ["#EC4899", .85, .2], ["#06B6D4", .15, .9], ["#84CC16", .7, .95], ["#F59E0B", .5, .55]])
        .forEach(function (b, i) { blob(g, b[1] * W + (R() - .5) * 300, b[2] * H + (R() - .5) * 200, 700 + R() * 300, b[0], i === 4 ? .35 : .75); });
      grain(g, R, .06);
    } else if (sty === "pastel") {
      var bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, pal ? TC[0] : "#FFE3F1"); bg.addColorStop(.5, pal ? TC[4] : "#E9E0FF"); bg.addColorStop(1, pal ? TC[5] : "#D6F0FF"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      (pal ? [[TC[1], .1, .2], [TC[2], .9, .1], [TC[3], .8, .9], [TC[0], .2, .95]] : [["#FFB8DC", .1, .2], ["#C9B8FF", .9, .1], ["#B8F2D8", .8, .9], ["#BFE3FF", .2, .95]]).forEach(function (b) { blob(g, b[1] * W, b[2] * H, 800, b[0], .9); });
      g.fillStyle = "#ffffff"; for (var k = 0; k < 26; k++) { g.globalAlpha = .5 + R() * .4; g.font = (24 + R() * 40) + "px " + KN; g.fillText("✦", R() * W, R() * H); } g.globalAlpha = 1;
    } else if (sty === "block") {
      g.fillStyle = blockBg; g.fillRect(0, 0, W, H);
    } else {                                              // minimal
      g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, W, H); g.fillStyle = "#F3F4F6"; g.fillRect(0, TOP, W, H - TOP);
    }
    var acc = pal ? pal.ac : sty === "block" ? "#FFE45C" : sty === "minimal" ? (t.bg[1] || "#1C3FAE") : "#FF5FCB";
    if (sty === "minimal" && pal) acc = lum(pal.ac) > .75 ? pal.bg[1] : pal.ac;
    // header
    var right = W - 80, pill = st.promoLabel || "";
    if (pill) {
      g.font = BW + " 60px " + KN; var pw = g.measureText(pill + " →").width + 96;
      g.save(); g.translate(right - pw / 2, TOP / 2 - 6); g.rotate(sty === "pop" ? -.04 : 0);
      if (sty === "pop") { rr(g, -pw / 2 + 12, -60 + 12, pw, 120, 60); g.fillStyle = "#111"; g.fill(); }
      rr(g, -pw / 2, -60, pw, 120, 60);
      if (sty === "pop") g.fillStyle = pal ? pal.tiles[0] : "#FF5FCB";
      else if (sty === "block" || sty === "minimal") g.fillStyle = acc;
      else { var pg = g.createLinearGradient(-pw / 2, 0, pw / 2, 0); pg.addColorStop(0, pal ? TC[0] : dark ? "#7CF7FF" : "#FF7EB6"); pg.addColorStop(1, pal ? pal.ac : dark ? "#C8F55A" : "#9B7BFF"); g.fillStyle = pg; }
      g.fill(); if (sty === "pop") { g.lineWidth = 6; g.strokeStyle = "#111"; g.stroke(); }
      g.fillStyle = (sty === "block" || sty === "minimal") ? (lum(acc) > .6 ? "#111" : "#fff") : dark ? "#08070F" : sty === "pop" ? "#111" : "#fff";
      g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(pill + " →", 0, 6); g.restore();
      right -= pw + 60;
    }
    g.textAlign = "center"; g.textBaseline = "middle";
    g.beginPath(); g.arc(160, 160, 96, 0, Math.PI * 2);
    g.fillStyle = sty === "pop" ? (pal ? TC[0] : "#C8F55A") : sty === "block" ? acc : sty === "minimal" ? "#F3F4F6" : dark ? "rgba(255,255,255,.1)" : "rgba(255,255,255,.75)"; g.fill();
    if (sty === "pop") { g.lineWidth = 6; g.strokeStyle = "#111"; g.stroke(); }
    g.font = "112px " + EM; g.fillStyle = "#fff"; g.fillText(t.e, 160, 168);
    g.textAlign = "left"; g.textBaseline = "alphabetic";
    var x0 = 300, head = st.headline || t.th, hp = fit(g, head, HW, 132, right - x0, KN);
    if (dark) { var hg = g.createLinearGradient(x0, 0, x0 + g.measureText(head).width, 0); hg.addColorStop(0, pal ? TC[0] : "#7CF7FF"); hg.addColorStop(.5, pal ? pal.ac : "#FF8AD8"); hg.addColorStop(1, pal ? TC[1] : "#C8F55A"); g.fillStyle = hg; }
    else g.fillStyle = sty === "block" ? (lum(blockBg) > .6 ? "#111" : "#fff") : ink;
    g.fillText(head, x0, 172 + (132 - hp) * .3);
    var sub = /DeepDistrict/i.test(st.sub || "") ? st.sub : (st.sub || "") + (st.sub ? "  ·  " : "") + "DeepDistrict";
    var sp = fit(g, sub, SW, 44, Math.min(right - x0, 1500) - 60, KN), sw = g.measureText(sub).width + 56;
    rr(g, x0, 212, sw, 72, 36);
    g.fillStyle = sty === "pop" ? "#111" : sty === "block" ? acc : sty === "minimal" ? acc : dark ? "rgba(255,255,255,.12)" : "rgba(255,255,255,.85)"; g.fill();
    g.fillStyle = sty === "pop" ? "#F6F1E7" : (sty === "block" || sty === "minimal") ? (lum(acc) > .6 ? "#111" : "#fff") : dark ? "#E8E6FF" : (pal ? pal.bg[1] : "#6B4FD8"); g.fillText(sub, x0 + 28, 262 - (44 - sp) * .3);
    if (sty === "pop") { g.fillStyle = "#111"; g.fillRect(0, TOP - 7, W, 7); }
    if (sty === "minimal") { g.fillStyle = acc; g.fillRect(0, TOP - 10, W, 10); }
    // the tiles
    var top = TOP + (st.tabs ? TABH : 0);
    drawTabs(g, st, KN);
    slotsOf(st).forEach(function (b, i) {
      var r = cell(st, i, top, 30), x = r[0], y = r[1], w = r[2] - 14, h = r[3] - 14;
      var staff = b.k === "std" && b.i === 5, fill, tcol = ink, scol;
      if (sty === "pop") {
        fill = staff ? "#111111" : TC[i % TC.length]; tcol = staff ? "#F6F1E7" : "#111"; scol = staff ? (pal ? pal.ac : "#C8F55A") : "rgba(17,17,17,.72)";
        rr(g, x + 16, y + 16, w, h, 42); g.fillStyle = "#111"; g.fill();
        rr(g, x, y, w, h, 42); g.fillStyle = fill; g.fill(); g.lineWidth = 7; g.strokeStyle = "#111"; g.stroke();
      } else if (sty === "block") {
        fill = staff ? acc : TC[i % TC.length]; rr(g, x, y, w + 14, h + 14, 20); g.fillStyle = fill; g.fill();
        tcol = lum(fill) > .6 ? "#111111" : "#FFFFFF"; scol = lum(fill) > .6 ? "rgba(17,17,17,.7)" : "rgba(255,255,255,.8)";
      } else if (sty === "minimal") {
        g.save(); g.shadowColor = "rgba(15,23,42,.10)"; g.shadowBlur = 30; g.shadowOffsetY = 10;
        rr(g, x, y, w, h, 36); g.fillStyle = staff ? "#111827" : "#FFFFFF"; g.fill(); g.restore();
        if (b.hot) { rr(g, x, y, w, h, 36); g.lineWidth = 6; g.strokeStyle = acc; g.stroke(); }
        tcol = staff ? "#FFFFFF" : "#111827"; scol = staff ? "#D1D5DB" : "#6B7280";
      } else if (dark) {
        rr(g, x, y, w, h, 48); g.fillStyle = b.hot ? "rgba(255,255,255,.11)" : "rgba(255,255,255,.065)"; g.fill();
        var bd = g.createLinearGradient(x, y, x + w, y + h); bd.addColorStop(0, b.hot ? (pal ? pal.ac : "#FF8AD8") : "rgba(124,247,255,.55)"); bd.addColorStop(1, b.hot ? (pal ? TC[1] : "#C8F55A") : "rgba(184,164,255,.35)");
        g.lineWidth = b.hot ? 6 : 3; g.strokeStyle = bd; g.stroke(); scol = pal ? pal.ac : "#9FF3FF"; tcol = "#ffffff";
      } else {
        g.save(); g.shadowColor = "rgba(107,79,216,.25)"; g.shadowBlur = 40; g.shadowOffsetY = 14;
        rr(g, x, y, w, h, 60); g.fillStyle = staff ? (pal ? pal.bg[0] : "#2A1B5C") : "rgba(255,255,255,.88)"; g.fill(); g.restore();
        tcol = staff ? "#ffffff" : (pal ? pal.bg[0] : "#2A1B5C"); scol = staff ? (pal ? pal.ac : "#FFC2E2") : (pal ? pal.bg[1] : "#8B6CF0");
      }
      // icon
      var ix = x + 70 + 52, iy = y + 70 + 52;
      g.beginPath(); g.arc(ix, iy, 92, 0, Math.PI * 2);
      if (sty === "pastel") { var ig = g.createLinearGradient(ix - 90, iy - 90, ix + 90, iy + 90); ig.addColorStop(0, pal ? TC[0] : "#FFC2E2"); ig.addColorStop(1, pal ? TC[2] : "#C9B8FF"); g.fillStyle = ig; g.fill(); }
      else if (dark) { g.fillStyle = "rgba(255,255,255,.08)"; g.fill(); }
      else if (sty === "block") { g.fillStyle = lum(fill) > .6 ? "rgba(0,0,0,.08)" : "rgba(255,255,255,.18)"; g.fill(); }
      else if (sty === "minimal") { g.fillStyle = staff ? "#374151" : TC[i % TC.length]; g.fill(); }
      else { g.fillStyle = staff ? "#2A2A2A" : "rgba(255,255,255,.55)"; g.fill(); g.lineWidth = 5; g.strokeStyle = staff ? "#F6F1E7" : "#111"; g.stroke(); }
      g.textAlign = "center"; g.textBaseline = "middle"; g.font = "112px " + EM; g.fillStyle = "#fff"; g.fillText(b.e || "⭐", ix, iy + 6);
      if (b.hot) {
        if (sty === "pop") sticker(g, "HOT 🔥", x + w - 26, y + 34, .07, "#111", pal ? pal.ac : "#C8F55A");
        else if (dark) sticker(g, "🔥 HOT", x + w - 26, y + 34, 0, pal ? pal.ac : "#FF5FCB", lum(pal ? pal.ac : "#FF5FCB") > .6 ? "#111" : "#ffffff");
        else if (sty === "block") sticker(g, "🔥 HOT", x + w - 26, y + 34, .05, "#111111", "#ffffff");
        else sticker(g, "🔥 ยอดนิยม", x + w - 26, y + 34, .05, sty === "minimal" ? acc : (pal ? pal.bg[1] : "#FF7EB6"), "#ffffff");
      }
      // name + small line, left-aligned
      g.textAlign = "left"; g.textBaseline = "alphabetic";
      var tx = x + 56, tw2 = w - 112, f = titleFit(g, (b.t || "").trim(), tw2, function (px) { return BW + " " + px + "px " + KN; }, 96, 54);
      var by = y + h - (b.s ? 118 : 70);
      g.fillStyle = tcol;
      f.lines.forEach(function (l, k) { g.fillText(l, tx, by - (f.lines.length - 1 - k) * f.px * 1.08); });
      if (b.s) { fit(g, b.s, SW, 46, tw2, KN); g.fillStyle = scol; g.fillText(b.s, tx, y + h - 52); }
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
      "bottom row 4) \"แบบทดสอบฟรี\" checklist, 5) \"เมนูทั้งหมด\" four-squares menu icon, 6) \"ติดต่อเจ้าหน้าที่\" chat bubble. Large bold Thai words with small English underneath, high contrast, easy to read on a phone. " +
      "No other text, no other brands' logos, no people. JPEG under 1 MB.";
  }

  /* ---------- the section on the Notifications page */
  var state = null;
  A.seasonMount = function (box, opts) {
    if (!box) return;
    if (opts) box._opts = opts;
    box.innerHTML = '<p class="muted">' + L("Loading…", "กำลังโหลด…") + "</p>";
    var fonts = document.fonts ? Promise.all(["700 60px Anuphan", "500 60px Anuphan", "600 60px Kanit", "800 60px Kanit", "italic 900 60px Kanit"].map(function (f) { return document.fonts.load(f, "กขAa"); })).catch(function () {}) : Promise.resolve();
    Promise.all([A.api("GET", "line/season"), fonts]).then(function (x) { render(box, x[0]); }).catch(function (e) {
      box.innerHTML = '<header><h2>🎉 ' + L("Festival & special menus", "เมนูตามเทศกาล / วาระพิเศษ") + '</h2></header><p class="muted">' + esc(e.message) + "</p>";
    });
  };
  function render(box, d) {
    var cur = d.season;
    state = { theme: THEMES[0], headline: THEMES[0].h, sub: THEMES[0].s, promoLabel: "", promoUrl: "", seed: 7, own: null, to: "all", picked: {}, people: d.people || [], until: "", mode: "std", slots: null, style: "classic", tabs: false, tabLabels: ["📚 คอร์สแนะนำ", "🏠 บริการของเรา"], step: 1 };
    var chip = function (t) { return '<button type="button" class="chip' + (t.id === state.theme.id ? " is-on" : "") + '" data-sea-theme="' + t.id + '">' + t.e + " " + esc(L(t.en, t.th)) + "</button>"; };
    var sell = THEMES.filter(function (t) { return t.id === "courses" || t.id === "promo"; }), fest = THEMES.filter(function (t) { return t.id !== "courses" && t.id !== "promo" && t.id !== "custom"; });
    var STEPS = [L("Kind of menu", "แบบเมนู"), L("Buttons", "ปุ่มในเมนู"), L("Words & picture", "ข้อความและรูป"), L("Send", "ส่งให้ลูกค้า")];
    var nav = function (n) {
      return '<div class="wz__nav">' + (n > 1 ? '<button type="button" class="btn" data-sea-go="' + (n - 1) + '">‹ ' + L("Back", "ย้อนกลับ") + "</button>" : "<span></span>") +
        (n < 4 ? '<button type="button" class="btn btn--primary" data-sea-go="' + (n + 1) + '">' + L("Next", "ถัดไป") + " · " + esc(STEPS[n]) + " ›</button>"
          : '<button type="button" class="btn btn--primary btn--lg" data-sea-send>🚀 ' + L("Send this menu to LINE", "ส่งเมนูนี้เข้า LINE") + "</button>") + "</div>";
    };
    var O = box._opts, it = O && O.item;
    box.innerHTML = (O ? '<div class="lk-ed"><label class="field lk-ed__name"><span>' + L("Name of this menu (only staff see it)", "ชื่อเมนูนี้ (เห็นเฉพาะเจ้าหน้าที่)") + '</span><input data-sea-name maxlength="60" value="' + esc(it && it.name || "") + '" placeholder="' + esc(L("e.g. New-term promotion", "เช่น เมนูโปรเปิดเทอม")) + '"></label>' +
      '<label class="field lk-ed__kw"><span>' + L("Word customers type to get it (optional)", "คำที่ลูกค้าพิมพ์เพื่อเรียกเมนูนี้ (ไม่ใส่ก็ได้)") + '</span><input data-sea-kw maxlength="30" value="' + esc(it && it.keyword || "") + '" placeholder="' + esc(L("e.g. promo", "เช่น โปร")) + '"></label>' +
      '<button type="button" class="btn btn--primary" data-sea-save>💾 ' + L("Save to my library", "บันทึกลงคลัง") + '</button>' + ('<button type="button" class="btn" data-sea-saveas' + (it && it.id ? "" : " hidden") + ' title="' + esc(L("Keeps this menu as it is and saves your changes as a new menu", "เก็บเมนูเดิมไว้เหมือนเดิม แล้วบันทึกที่แก้เป็นเมนูใหม่")) + '">⧉ ' + L("Save as a new menu", "บันทึกเป็นเมนูใหม่") + "</button>") + '<span class="muted small" data-sea-saved>' + (it && it.id ? "✓ " + L("Saved", "บันทึกแล้ว") : L("Not saved yet", "ยังไม่ได้บันทึก")) + "</span></div>" : "") +
      '<header><h2>📲 ' + L("Menu at the bottom of the LINE chat", "เมนูด้านล่างแชท LINE") + '</h2><button type="button" class="btn btn--sm" data-sea-check>🔍 ' + L("Who sees which menu?", "ใครเห็นเมนูไหน?") + "</button></header>" +
      '<div data-sea-checkout hidden></div>' +
      (cur ? '<div class="note sea__now"><span><b>✅ ' + L("In LINE now: ", "ตอนนี้ใน LINE: ") + esc(cur.title) + "</b> · " +
        (cur.mode === "all" ? L("everyone", "ทุกคน") : L(cur.count + " people", cur.count + " คน")) +
        (cur.tabs && cur.tabs.length ? " · 🗂 " + esc(cur.tabs.join(" | ")) : "") +
        (cur.until ? " · " + L("until ", "ถึง ") + esc(A.fmtDate(cur.until)) : "") +
        (cur.buttons && cur.buttons.length ? '<br><span class="small muted">' + esc(cur.buttons.join(" · ")) + "</span>" : "") + "</span>" +
        ' <button type="button" class="btn btn--sm" data-sea-end>↩️ ' + L("Back to the normal menu", "กลับเป็นเมนูปกติ") + "</button></div>" : "") +
      '<ol class="wz">' + STEPS.map(function (x, i) { return '<li><button type="button" data-sea-go="' + (i + 1) + '"' + (i ? "" : ' class="is-on"') + "><b>" + (i + 1) + "</b><span>" + esc(x) + "</span></button></li>"; }).join("") + "</ol>" +
      '<div class="sea__grid"><div class="sea__form">' +
      // 1 · kind of menu
      '<div class="wz__step" data-st="1"><p class="wz__lead">' + L("What is this menu for?", "เมนูนี้ใช้ทำอะไร?") + "</p>" +
      '<div class="wz__group"><span>' + L("Sell courses", "ขายคอร์ส / โปรโมชัน") + '</span><div class="sea__themes">' + sell.map(chip).join("") + "</div></div>" +
      '<div class="wz__group"><span>' + L("Festival or occasion", "เทศกาล / วาระพิเศษ") + '</span><div class="sea__themes">' + fest.map(chip).join("") + chip(THEMES[THEMES.length - 1]) + "</div></div>" +
      '<div class="wz__group"><span>' + L("Picture style", "สไตล์รูป") + '</span><div class="sea__styles">' + STYLES.map(function (x) { return '<button type="button" class="chip' + (x[0] === state.style ? " is-on" : "") + '" data-sea-style="' + x[0] + '">' + esc(L(x[2], x[1])) + "</button>"; }).join("") + "</div></div>" +
      '<div class="wz__group"><span>' + L("Colour theme", "ชุดสี") + '</span><div class="sea__pals">' + PALETTES.map(function (p) {
        var sw = p[3] ? '<i style="background:linear-gradient(135deg,' + p[3].bg[0] + "," + p[3].bg[1] + ')"></i><i style="background:' + p[3].ac + '"></i><i style="background:' + p[3].tiles[0] + '"></i>' : "<i class=\"sea__auto\">✨</i>";
        return '<button type="button" class="sea__pal' + ((state.pal || "auto") === p[0] ? " is-on" : "") + '" data-sea-pal="' + p[0] + '"><span>' + sw + "</span>" + esc(L(p[2], p[1])) + "</button>";
      }).join("") + '<label class="sea__pal sea__own" title="' + esc(L("Your own colours", "เลือกสีเอง")) + '"><span><input type="color" data-sea-cc="0" value="#0D2463"><input type="color" data-sea-cc="1" value="#7C3AED"><input type="color" data-sea-cc="2" value="#FDE047"></span>' + L("My colours", "สีของฉัน") + "</label></div></div>" +
      '<div class="wz__group"><span>' + L("Font", "ฟอนต์") + '</span><div class="sea__fonts">' + FONTS.map(function (f) { return '<button type="button" class="sea__font' + (fontOf(state)[0] === f[0] ? " is-on" : "") + '" data-sea-font="' + f[0] + '"><b style="font-family:' + esc(f[2]) + ";font-weight:" + f[3] + '">กขค Aa</b><small>' + esc(f[1]) + " · " + esc(L(f[5], { "Bold & modern": "ตัวหนา ทันสมัย", Clean: "อ่านง่าย", Formal: "ทางการ", "Hand-written": "ลายมือ", Elegant: "หรูหรา" }[f[5]])) + "</small></button>"; }).join("") + "</div></div>" +
      nav(1) + "</div>" +
      // 2 · buttons
      '<div class="wz__step" data-st="2" hidden><p class="wz__lead">' + L("How many buttons, and what do they do?", "กี่ปุ่ม และแต่ละปุ่มทำอะไร?") + "</p>" +
      '<div class="sea__layouts">' + LAYOUTS.map(function (l) { return '<button type="button" class="sea__lay' + ((state.layout || "g6") === l[0] ? " is-on" : "") + '" data-sea-layout="' + l[0] + '"><span class="sea__mini">' + l[3].map(function (f) { return '<i style="left:' + f[0] * 100 + "%;top:" + f[1] * 100 + "%;width:" + f[2] * 100 + "%;height:" + f[3] * 100 + '%"></i>'; }).join("") + "</span>" + esc(L(l[2], l[1])) + "</button>"; }).join("") + "</div>" +
      '<div class="wz__opts"><label class="wz__opt"><input type="radio" name="sea-mode" value="std" checked><span><b>🏠 ' + L("Normal buttons", "ปุ่มบริการปกติ") + "</b><small>" + L("Schedule, hours left, summary, tests, all menus, staff", "ตารางเรียน ชั่วโมงคงเหลือ สรุปการเรียน แบบทดสอบ เมนูทั้งหมด ติดต่อเจ้าหน้าที่") + "</small></span></label>" +
      '<label class="wz__opt"><input type="radio" name="sea-mode" value="pick"><span><b>📚 ' + L("Courses I choose", "คอร์สที่ฉันเลือก") + "</b><small>" + L("Tap a course = its page; the 6th button asks staff", "แตะคอร์ส = เปิดหน้าคอร์ส ปุ่มที่ 6 = สอบถามเจ้าหน้าที่") + "</small></span></label></div>" +
      '<div class="sea__tabsbox" data-sea-tabsbox hidden><label class="sea__ann"><input type="checkbox" data-sea-tabs> <span><b>🗂 ' + L("Two tabs", "แบ่งเป็น 2 แท็บ") + "</b> — " + L("tab A = these courses, tab B = the normal buttons. People tap the tab to switch.", "แท็บ A = คอร์สเหล่านี้ แท็บ B = ปุ่มบริการปกติ ลูกค้าแตะแท็บเพื่อสลับ") + "</span></label>" +
        '<div class="grid2" data-sea-tabnames hidden><label class="field"><span>' + L("Tab A name", "ชื่อแท็บ A") + '</span><input data-sea-tl="0" maxlength="20" value="' + esc(state.tabLabels[0]) + '"></label>' +
        '<label class="field"><span>' + L("Tab B name", "ชื่อแท็บ B") + '</span><input data-sea-tl="1" maxlength="20" value="' + esc(state.tabLabels[1]) + '"></label></div></div>' +
      '<div class="sea__slots" data-sea-slots hidden></div>' + nav(2) + "</div>" +
      // 3 · words & picture
      '<div class="wz__step" data-st="3" hidden><p class="wz__lead">' + L("The words at the top of the picture", "ข้อความด้านบนของรูป") + "</p>" +
      '<label class="field"><span>' + L("Headline", "หัวข้อ") + '</span><input data-sea-head maxlength="40" value="' + esc(state.headline) + '"></label>' +
      '<label class="field"><span>' + L("Small line under it", "ข้อความเล็กด้านล่าง") + '</span><input data-sea-sub maxlength="50" value="' + esc(state.sub) + '"></label>' +
      '<div class="grid2"><label class="field"><span>' + L("Button on the headline (optional)", "ปุ่มบนแถบหัวข้อ (ไม่ใส่ก็ได้)") + '</span><input data-sea-plabel maxlength="20" placeholder="' + esc(L("e.g. 10% off", "เช่น ลด 10%")) + '"></label>' +
      '<label class="field"><span>' + L("It opens (https://… or /page)", "แตะแล้วเปิด (https://… หรือ /หน้าในเว็บ)") + '</span><input data-sea-purl placeholder="/pages/programs.html"></label></div>' +
      '<div class="btnrow"><button type="button" class="btn btn--sm" data-sea-shuffle>🎲 ' + L("Other decoration", "ลายตกแต่งแบบอื่น") + '</button><label class="btn btn--sm">🖼 ' + L("Use my own picture…", "ใช้รูปของฉันเอง…") + '<input type="file" accept="image/png,image/jpeg" hidden data-sea-file></label>' +
      '<button type="button" class="btn btn--sm btn--ghost" data-sea-drawn hidden>' + L("Back to the drawn picture", "กลับไปใช้รูปที่ระบบวาด") + "</button></div>" +
      '<details class="sea__en" data-sea-endet><summary><b>🌐 ' + L("English version", "เวอร์ชันภาษาอังกฤษ") + '</b> <span class="muted small">' + L("made for you — for customers who choose English", "ระบบทำให้อัตโนมัติ — สำหรับลูกค้าที่เลือกภาษาอังกฤษ") + '</span></summary><div data-sea-enbox></div></details>' +
      '<details class="rmx__prompt"><summary>' + L("Make the picture with an AI image tool (ready prompt)", "ทำรูปด้วย AI วาดรูป (มี prompt ให้พร้อม)") + '</summary><textarea readonly rows="6" class="rmx__text" data-sea-prompt></textarea><button type="button" class="btn btn--xs" data-sea-copy>📋 ' + L("Copy", "คัดลอก") + "</button></details>" +
      nav(3) + "</div>" +
      // 4 · send
      '<div class="wz__step" data-st="4" hidden><p class="wz__lead">' + L("Who gets it, and until when?", "ส่งให้ใคร ใช้ถึงเมื่อไร?") + "</p>" +
      '<div class="wz__opts"><label class="wz__opt"><input type="radio" name="sea-to" value="all" checked><span><b>👥 ' + L("Everyone on LINE", "ทุกคนที่เป็นเพื่อน LINE") + "</b><small>" + L("Replaces the menu everyone sees", "แทนเมนูที่ทุกคนเห็น") + '</small></span></label><label class="wz__opt"><input type="radio" name="sea-to" value="some"><span><b>🎯 ' + L("Chosen people", "เลือกบางคน") + "</b><small>" + L("Everyone else keeps the normal menu", "คนอื่นยังเห็นเมนูปกติ") + "</small></span></label></div>" +
      '<div class="sea__pick" data-sea-pick hidden><div class="btnrow"><input type="search" data-sea-q placeholder="' + esc(L("Search a name…", "ค้นหาชื่อ…")) + '">' +
      '<button type="button" class="btn btn--xs" data-sea-grp="parent">' + L("All parents", "ผู้ปกครองทั้งหมด") + '</button><button type="button" class="btn btn--xs" data-sea-grp="student">' + L("All learners", "นักเรียนทั้งหมด") + '</button><button type="button" class="btn btn--xs" data-sea-grp="friend">' + L("Friends not linked", "เพื่อนที่ยังไม่เชื่อม") + '</button><button type="button" class="btn btn--xs btn--ghost" data-sea-grp="">' + L("Clear", "ล้าง") + "</button></div>" +
      '<div class="sea__list" data-sea-list></div><p class="muted small" data-sea-count></p></div>' +
      '<label class="field"><span>' + L("Last day (optional) — then the normal menu comes back by itself", "วันสุดท้าย (ไม่ใส่ก็ได้) — หลังจากนั้นกลับเป็นเมนูปกติเอง") + '</span><input type="date" data-sea-until min="' + A.today() + '"></label>' +
      '<label class="sea__ann"><input type="checkbox" data-sea-ann> <span>' + L("Also send a chat message so people open the chat and see it", "ส่งข้อความในแชทด้วย ลูกค้าจะเปิดแชทแล้วเห็นเมนูใหม่") + "</span></label>" +
      '<textarea data-sea-anntext rows="3" maxlength="500" hidden>' + esc("🎉 เมนูใหม่มาแล้ว! แตะแถบ \"เมนู\" ด้านล่างแชทเพื่อดูคอร์สและบริการทั้งหมดค่ะ\n\nOur new menu is here — tap \"Menu\" at the bottom of this chat.") + "</textarea>" +
      '<p class="muted small" data-sea-annnote hidden>' + L("Counts one message per person in your LINE plan (free plan: 300 a month). The menu itself costs nothing.", "ข้อความนี้นับโควตาคนละ 1 ข้อความ (แพ็กเกจฟรี 300 ข้อความ/เดือน) การเปลี่ยนเมนูอย่างเดียวไม่เสียโควตา") + "</p>" +
      '<p class="note small">📱 ' + L("Menus show only in the LINE app on a phone or tablet. People see it after they close and open the chat (about a minute).", "เมนูแสดงเฉพาะแอป LINE บนมือถือ/แท็บเล็ต ลูกค้าจะเห็นเมื่อปิดแล้วเปิดแชทใหม่ (ประมาณ 1 นาที)") + "</p>" +
      nav(4) + "</div></div>" +
      // preview in a phone
      '<figure class="sea__pic"><div class="phone"><div class="phone__top">‹ DeepDistrict</div><div class="phone__chat"><p class="phone__msg">' + L("Hello! How can we help? 😊", "สวัสดีค่ะ มีอะไรให้ช่วยไหมคะ 😊") + "</p></div>" +
      '<img alt="" data-sea-img><div data-sea-pic2 hidden><p class="phone__lbl">' + L("after tapping tab B", "เมื่อแตะแท็บ B") + '</p><img alt="" data-sea-img2></div><div class="phone__bar" data-sea-bar>เมนู ▾</div></div>' +
      '<figcaption class="muted small">' + L("Live preview · every box in the picture is a button", "ตัวอย่างจริง · ทุกช่องในรูปคือปุ่มที่แตะได้") + "</figcaption></figure></div>";
    paint(box); list(box);
    if (!box._wired) wire(box);
    var ct = $('[data-sea-theme="courses"]', box); if (ct) ct.click();        // most menus sell courses: start there
    if (it && it.data && it.data.headline !== undefined) applySaved(box, it);
    if (O && O.preset && !(it && it.id)) {        // opened from "ready-made card sets": the category menu, ready to send
      usePreset(box, O.preset); renderSlots(box); paint(box);
      var nm = $("[data-sea-name]", box); if (nm && !nm.value) nm.value = "เมนูหมวดคอร์ส";
      O.preset = ""; goStep(box, 2);
    }
    if (O && O.go) { goStep(box, O.go); O.go = 0; }
  }

  /* ---------- my library: a saved menu comes back exactly as it was (since r74) */
  var KEEP = ["headlineEn", "subEn", "headline", "sub", "promoLabel", "promoUrl", "seed", "mode", "slots", "style", "tabs", "tabLabels", "pal", "custom", "font", "layout", "preset", "until"];
  function snapshot() {
    var o = { themeId: state.theme.id, ownSaved: !!state.own };
    KEEP.forEach(function (k) { if (state[k] !== undefined) o[k] = state[k]; });
    return JSON.parse(JSON.stringify(o));
  }
  function applySaved(box, it) {
    var d = it.data;
    KEEP.forEach(function (k) { if (d[k] !== undefined) state[k] = JSON.parse(JSON.stringify(d[k])); });
    state.theme = THEMES.filter(function (x) { return x.id === d.themeId; })[0] || state.theme;
    var on = function (attr, v) { $$("[" + attr + "]", box).forEach(function (b) { b.classList.toggle("is-on", b.getAttribute(attr) === v); }); };
    on("data-sea-theme", state.theme.id); on("data-sea-style", state.style); on("data-sea-font", fontOf(state)[0]); on("data-sea-layout", state.layout || "g6");
    if (state.pal === "custom") { $$("[data-sea-pal]", box).forEach(function (b) { b.classList.remove("is-on"); }); var ow = $(".sea__own", box); if (ow) ow.classList.add("is-on"); } else on("data-sea-pal", state.pal || "auto");
    var val = function (sel, v) { var x = $(sel, box); if (x) x.value = v || ""; };
    val("[data-sea-head]", state.headline); val("[data-sea-sub]", state.sub); val("[data-sea-plabel]", state.promoLabel); val("[data-sea-purl]", state.promoUrl); val("[data-sea-until]", state.until);
    $$("[name=sea-mode]", box).forEach(function (r) { r.checked = r.value === state.mode; });
    var tb = $("[data-sea-tabs]", box); if (tb) { tb.checked = !!state.tabs; $("[data-sea-tabnames]", box).hidden = !state.tabs; }
    $$("[data-sea-tl]", box).forEach(function (x) { x.value = (state.tabLabels || [])[+x.getAttribute("data-sea-tl")] || ""; });
    renderSlots(box); paint(box);
    if (d.ownSaved && it.full) {             // the admin's own picture: fetch it back so it can be sent again
      fetch(it.full).then(function (r) { return r.blob(); }).then(function (b) {
        var fr = new FileReader(); fr.onload = function () { state.own = fr.result; var dr = $("[data-sea-drawn]", box); if (dr) dr.hidden = false; paint(box); }; fr.readAsDataURL(b);
      }).catch(function () {});
    }
  }
  function scaled(src, w, h) {
    return new Promise(function (ok) {
      var c = document.createElement("canvas"); c.width = w; c.height = h;
      if (src.tagName === "CANVAS") { c.getContext("2d").drawImage(src, 0, 0, w, h); ok(c.toDataURL("image/jpeg", .82)); return; }
      var img = new Image(); img.onload = function () { c.getContext("2d").drawImage(img, 0, 0, w, h); ok(c.toDataURL("image/jpeg", .82)); }; img.onerror = function () { ok(""); }; img.src = src;
    });
  }
  function saveLib(box, quiet, asNew) {
    var O = box._opts; if (!O) return Promise.resolve(null);
    var name = ($("[data-sea-name]", box).value || "").trim(), kw = ($("[data-sea-kw]", box).value || "").trim();
    if (!name) { name = (state.headline || L("New menu", "เมนูใหม่")).trim().slice(0, 60); $("[data-sea-name]", box).value = name; }
    var full = state.own || jpeg(draw(tabState(0))), src = state.own || draw(tabState(0)), tabs = state.tabs && state.mode === "pick";
    var btn = $("[data-sea-save]", box); btn.disabled = true;
    return Promise.all([scaled(src, 1040, 701), scaled(src, 360, 243)]).then(function (x) {
      return A.api("POST", "line/lib/save", { id: !asNew && O.item && O.item.id || "", kind: "menu", name: name, keyword: kw, data: snapshot(), image: full, im1040: x[0], thumb: x[1],
        menu: { layout: state.layout || "g6", tiles: state.mode === "pick" || (state.layout || "g6") !== "g6" ? toTiles() : null, promo: state.promoUrl ? { label: state.promoLabel || "เปิดดู", url: state.promoUrl } : null }, tabs: tabs });
    }).then(function (r) {
      btn.disabled = false; O.item = r.item; var sa = $("[data-sea-saveas]", box); if (sa) sa.hidden = false; $("[data-sea-saved]", box).textContent = "✓ " + L("Saved", "บันทึกแล้ว");
      if (!quiet) A.toast("✅ " + L("Saved in my library", "บันทึกลงคลังแล้ว"));
      if (O.onSaved) O.onSaved(r.item);
      return r.item;
    }).catch(function (e) {
      btn.disabled = false;
      var M = { "word used": L("Another item already uses this word — choose another word", "คำนี้มีรายการอื่นใช้แล้ว — เปลี่ยนเป็นคำอื่น"), "word reserved": L("This word is used by the system (e.g. stop, schedule) — choose another", "คำนี้ระบบใช้อยู่แล้ว (เช่น หยุด ตาราง) — เปลี่ยนเป็นคำอื่น") };
      A.toast(M[e.message] || e.message, "err"); throw e;
    });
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
    else if (k[0] === "say") { var gw = GUIDE_SAY.filter(function (z) { return z[0] === k.slice(1).join(":"); })[0] || GUIDE_SAY[0]; sl = { k: "msg", e: gw[1], t: gw[2], s: gw[3], text: gw[0] }; }
    else sl = { k: "msg", e: "💬", t: "", s: "", text: "" };
    sl.hot = old ? !!old.hot : false;
    return sl;
  }
  /* r77.024: the 🧭 แนะนำ words — the chat answers each with its own card (paths, tests, recommended articles) */
  var GUIDE_SAY = [["แนะนำ", "🧭", "แนะนำ", "เส้นทาง · สอบ · บทความ", "Guide", "Paths · tests · articles"], ["แนะนำ ม.ต้น", "📗", "ม.ต้น", "ม.1–ม.3 · สอบเข้า ม.4", "Lower secondary", "M.1–M.3"],
    ["แนะนำ ม.ปลาย", "📘", "ม.ปลาย", "ม.4–ม.6 · TCAS", "Upper secondary", "M.4–M.6 · TCAS"], ["แนะนำ สายหมอ", "🩺", "สายหมอ", "แพทย์ ทันตะ เภสัช", "Medicine path", "Medicine · health"],
    ["แนะนำ สายวิศวะ", "⚙️", "สายวิศวะ", "วิศวะ คอม AI", "Engineering path", "Engineering · computing · AI"], ["แนะนำ สอบ", "📝", "มีสอบอะไรบ้าง", "ม.1 ม.4 · TCAS · SAT · IELTS", "Which tests", "Entrance · TCAS · SAT · IELTS"],
    ["แนะนำ บทความ", "📖", "บทความแนะนำ", "คู่มือที่ทีมคัดไว้", "Articles", "Guides we picked"],
    /* r77.025: แนะนำโรงเรียน — the list, then one card set per school */
    ["แนะนำ โรงเรียน", "🏫", "แนะนำโรงเรียน", "สวนกุหลาบ เตรียมอุดม สาธิต MWIT KVIS", "School guides", "Suankularb · Triam Udom · Satit · MWIT · KVIS"],
    ["แนะนำ โรงเรียน skb", "🌸", "สวนกุหลาบ", "ม.1 · ม.4 · GATE EPLUS+ Robotic", "Suankularb", "M.1 · M.4 · GATE · EPLUS+ · Robotic"],
    ["แนะนำ โรงเรียน tu", "🎓", "เตรียมอุดม", "ม.4 · สายวิทย์ สายภาษา", "Triam Udom", "M.4 · science & language plans"],
    ["แนะนำ โรงเรียน spw", "🔷", "สาธิตปทุมวัน", "ม.1 · ม.4 · EPTS", "Satit Pathumwan", "M.1 · M.4 · EPTS"],
    ["แนะนำ โรงเรียน spm", "🔶", "สาธิตประสานมิตร", "ม.1 · ม.4 · วิชาเอก", "Satit Prasarnmit", "M.1 · M.4 · majors"],
    ["แนะนำ โรงเรียน mwit", "🔬", "มหิดลวิทยานุสรณ์", "ม.4 · โรงเรียนประจำ", "MWIT", "M.4 · boarding"],
    ["แนะนำ โรงเรียน kvis", "🧪", "กำเนิดวิทย์", "ม.4 · ทุนเต็ม · ระยอง", "KVIS", "M.4 · full scholarship · Rayong"]];
  function slotValue(b) {
    if (b.k === "msg" && GUIDE_SAY.some(function (z) { return z[0] === b.text; })) return "say:" + b.text;
    return b.k === "std" ? "std:" + b.i : b.k === "c" ? "c:" + b.code : b.k === "test" ? "test:" + (b.exam || "") : "msg";
  }
  /* ready-made menus: [id, chip, headline, small line, six buttons]; a button = [what, icon, name, small line, popular]
     what = a course code, "test:<exam>", "std:<0-5>", "say:<word>" (a message: the word of a card set). A course that is not open falls back to a message to staff. */
  var PRESETS = [
    ["guide", "🧭 แนะนำ", "แนะนำเส้นทางการเรียน", "Learning paths · tests · articles", [
      ["say:แนะนำ ม.ต้น", "📗", "ม.ต้น", "ม.1–ม.3 · สอบเข้า ม.4"], ["say:แนะนำ ม.ปลาย", "📘", "ม.ปลาย", "ม.4–ม.6 · TCAS"],
      ["say:แนะนำ สายหมอ", "🩺", "สายหมอ", "แพทย์ ทันตะ เภสัช", 1], ["say:แนะนำ สายวิศวะ", "⚙️", "สายวิศวะ", "วิศวะ คอม AI", 1],
      ["say:แนะนำ สอบ", "📝", "มีสอบอะไรบ้าง", "ม.1 ม.4 · TCAS · SAT · IELTS"], ["say:แนะนำ บทความ", "📖", "บทความแนะนำ", "คู่มือที่ทีมคัดไว้"]]],
    ["schools", "🏫 โรงเรียน", "แนะนำโรงเรียนดัง", "School guides · tap a school", [
      ["say:แนะนำ โรงเรียน skb", "🌸", "สวนกุหลาบ", "ม.1 · ม.4 · GATE EPLUS+ Robotic", 1], ["say:แนะนำ โรงเรียน tu", "🎓", "เตรียมอุดม", "ม.4 · สายวิทย์ สายภาษา", 1],
      ["say:แนะนำ โรงเรียน spw", "🔷", "สาธิตปทุมวัน", "ม.1 · ม.4 · EPTS"], ["say:แนะนำ โรงเรียน spm", "🔶", "สาธิตประสานมิตร", "ม.1 · ม.4 · วิชาเอก"],
      ["say:แนะนำ โรงเรียน mwit", "🔬", "มหิดลวิทยานุสรณ์", "ม.4 · โรงเรียนประจำ"], ["say:แนะนำ โรงเรียน kvis", "🧪", "กำเนิดวิทย์", "ม.4 · ทุนเต็ม"]]],
    ["cats", "📚 หมวดคอร์ส", "เลือกคอร์สที่ใช่ แตะได้เลย", "Tap a category · DeepDistrict", [
      ["say:ช่วยเลือกคอร์ส", "🧭", "ช่วยเลือกคอร์ส", "ตอบ 1 ข้อ เห็นเฉพาะที่เหมาะ", 1], ["say:course", "📚", "ดูทุกหมวด", "ม.1–ม.6 · สอบเข้า · STEM AI"],
      ["say:top", "🔥", "คอร์สยอดนิยม", "ที่ผู้ปกครองถามบ่อย"], ["say:coach", "🎓", "Coaching เข้ามหาลัย", "ม.2–ม.6 · ไทยและต่างประเทศ", 1],
      ["say:test", "🌏", "IELTS · TOEFL · SAT", "A-Level · สอบอินเตอร์"], ["std:5", "💬", "ติดต่อเจ้าหน้าที่", "สอบถาม · สมัครเรียน"]]],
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
      if (/^say:/.test(what)) { sl = slotFor("msg"); sl.text = what.slice(4); }      // a word that opens a ready-made card set
      else if (/^(test|std):/.test(what)) sl = slotFor(what);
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
    $$("[data-sea-font]", box).forEach(function (b) { b.classList.toggle("is-on", b.getAttribute("data-sea-font") === fontOf(state)[0]); });
  }
  /* ---------- the English twin of the menu: for customers who choose English in the chat (filled in by itself; staff may change it) */
  var HEAD_EN = { guide: "Learning paths & tests", schools: "School guides — tap a school", cats: "Find your course — just tap", rec: "Recommended courses — enrolling now", eng: "English for every level", abroad: "IELTS · SAT preparation",
    sci: "Physics & maths · M.1–M.6", ai: "AI · STEM · innovation", entry: "M.1 · M.4 entrance prep" };
  var SAY_EN = { "ช่วยเลือกคอร์ส": ["Help me choose", "1 question · best fit"], course: ["All categories", "M.1–M.6 · entrance · STEM AI"], top: ["Most popular", "What parents ask most"],
    coach: ["University coaching", "M.2–M.6 · Thai & overseas"], test: ["IELTS · TOEFL · SAT", "A-Level · international tests"] };
  function latin(t) { return !!t && !/[\u0E00-\u0E7F]/.test(t); }
  function enAuto(b) {                       // [name, small line] in English for one button
    if (b.k === "std") return [TILES[b.i][2], ""];
    if (b.k === "test") { var x = TESTS.filter(function (z) { return z[0] === b.exam; })[0]; return [b.exam ? "Free practice test" : "Free tests", x ? x[2] : ""]; }
    if (b.k === "c") { var c = A.course(b.code), en = c && c.title && typeof c.title === "object" ? String(c.title.en || "") : ""; en = en.split(" · ")[0].split(": ")[0].replace(/\s*\(.*\)\s*$/, "").trim(); return [en || (latin(b.t) ? b.t : b.code), latin(b.s) ? b.s : b.code]; }
    var gs = GUIDE_SAY.filter(function (z) { return z[0] === String(b.text || "").trim(); })[0];
    if (gs) return [gs[4], gs[5]];
    var say = SAY_EN[String(b.text || "").trim()] || SAY_EN[String(b.text || "").trim().toLowerCase()];
    if (say) return say;
    return [latin(b.t) ? b.t : latin(b.s) ? b.s : (b.t || ""), latin(b.t) && latin(b.s) ? b.s : ""];
  }
  function enHead() { var P = PRESETS.filter(function (x) { return x[0] === state.preset; })[0]; return state.headlineEn || HEAD_EN[state.preset] || (latin(state.headline) ? state.headline : (P && latin(P[3]) ? P[3] : "DeepDistrict courses")); }
  function enSub() { var P = PRESETS.filter(function (x) { return x[0] === state.preset; })[0]; return state.subEn !== undefined && state.subEn !== null ? state.subEn : (P && latin(P[3]) && HEAD_EN[state.preset] ? P[3] : latin(state.sub) ? state.sub : ""); }
  function enState() {
    var s2 = Object.assign({}, state, { isEn: true, tabs: false, headline: enHead(), sub: enSub(), promoLabel: state.promoLabel ? (latin(state.promoLabel) ? state.promoLabel : "See all courses") : "" });
    if (state.slots) s2.slots = state.slots.map(function (b) { var a = enAuto(b); return Object.assign({}, b, { t: b.te || a[0], s: b.se !== undefined ? b.se : a[1] }); });
    return s2;
  }
  function canEn() { return !state.own && !(state.tabs && state.mode === "pick"); }
  function renderEn(box) {
    var el = $("[data-sea-enbox]", box); if (!el) return;
    if (!canEn()) { el.innerHTML = '<p class="muted small">' + (state.own ? L("You use your own picture, so customers who chose English see this same picture.", "ใช้รูปของคุณเอง ลูกค้าที่เลือกภาษาอังกฤษจะเห็นรูปเดียวกันนี้")
      : L("Menus with two tabs stay in Thai for everyone.", "เมนูแบบ 2 แท็บจะแสดงภาษาไทยสำหรับทุกคน")) + "</p>"; return; }
    var vis = shown(state);
    el.innerHTML = '<img class="sea__enimg" data-sea-enimg alt="">' +
      '<div class="grid2"><label class="field"><span>' + L("Headline in English", "หัวข้อภาษาอังกฤษ") + '</span><input data-sea-en="head" maxlength="40" value="' + esc(state.headlineEn || "") + '" placeholder="' + esc(enHead()) + '"></label>' +
      '<label class="field"><span>' + L("Small line in English", "ข้อความเล็กภาษาอังกฤษ") + '</span><input data-sea-en="sub" maxlength="50" value="' + esc(state.subEn || "") + '" placeholder="' + esc(enSub() || "—") + '"></label></div>' +
      (state.mode === "pick" && state.slots ? '<div class="sea__enlist">' + vis.map(function (i, n) {
        var b = state.slots[i], a = enAuto(b);
        return '<div class="sea__enrow" data-sea-enslot="' + i + '"><span class="sea__n">' + (n + 1) + '</span><span class="sea__ene">' + esc(b.e || "") + '</span>' +
          '<input data-sea-en="t" maxlength="40" value="' + esc(b.te || "") + '" placeholder="' + esc(a[0]) + '" aria-label="' + esc(L("Button name in English", "ชื่อปุ่มภาษาอังกฤษ")) + '">' +
          '<input data-sea-en="s" maxlength="40" value="' + esc(b.se || "") + '" placeholder="' + esc(a[1] || "—") + '" aria-label="' + esc(L("Small line in English", "บรรทัดเล็กภาษาอังกฤษ")) + '"></div>';
      }).join("") + "</div>" : "") +
      '<p class="muted small">' + L("Grey words are filled in for you — type only to change them.", "คำสีเทาระบบใส่ให้แล้ว — พิมพ์เฉพาะเมื่ออยากเปลี่ยน") + "</p>";
    paintEn(box);
  }
  function paintEn(box) { var im = $("[data-sea-enimg]", box), d = $("[data-sea-endet]", box); if (im && d && d.open && canEn()) im.src = draw(enState()).toDataURL("image/jpeg", .8); }
  function usePreset(box, id) {
    var P = preset(id);
    state.headline = P[2]; state.sub = P[3]; $("[data-sea-head]", box).value = state.headline; $("[data-sea-sub]", box).value = state.sub;
  }
  function tapNote(b) {
    if (b.k === "std") return L("Same as the normal button", "ทำงานเหมือนปุ่มปกติ");
    if (b.k === "test") return L("Opens the free tests on the website", "แตะแล้วเปิดแบบทดสอบฟรีบนเว็บไซต์");
    if (b.k === "c" && !b.text) return L("Opens the course page on the website", "แตะแล้วเปิดหน้าคอร์สบนเว็บไซต์");
    if (b.k === "msg" && GUIDE_SAY.some(function (z) { return z[0] === b.text; })) return L("Answers in the chat with its own guide card (paths, tests, schools, articles)", "แตะแล้วตอบในแชทเป็นการ์ดแนะนำทันที (เส้นทาง สอบ โรงเรียน บทความ)");
    return L("Sends this message in the chat — our staff answer: ", "แตะแล้วส่งข้อความนี้ในแชท เจ้าหน้าที่ตอบต่อ: ");
  }
  /* add / remove / move / copy a button: the visible buttons are a list; the layout follows how many there are */
  var BY_COUNT = { 6: "g6", 5: "w2g3", 4: "g4", 3: "g3", 2: "g2" };
  function slotOp(box, op, pos) {
    var vis = shown(state), list = vis.map(function (i) { return state.slots[i]; });
    var rest = state.slots.filter(function (b, i) { return vis.indexOf(i) < 0; });
    if (op === "up" && pos > 0) list.splice(pos - 1, 0, list.splice(pos, 1)[0]);
    else if (op === "down" && pos < list.length - 1) list.splice(pos + 1, 0, list.splice(pos, 1)[0]);
    else if (op === "dup" && list.length < 6) list.splice(pos + 1, 0, JSON.parse(JSON.stringify(list[pos])));
    else if (op === "del" && list.length > 2) rest.unshift(list.splice(pos, 1)[0]);
    else if (op === "add" && list.length < 6) list.push(slotFor("msg", {}));
    else return;
    if (layoutOf(state)[3].length !== list.length) state.layout = BY_COUNT[list.length];
    var keep = shown(state), out = [], k = 0;
    for (var i = 0; i < 6; i++) out.push(keep.indexOf(i) >= 0 ? list[k++] : (rest.shift() || slotFor("std:0", {})));
    state.slots = out;
    $$("[data-sea-layout]", box).forEach(function (b) { b.classList.toggle("is-on", b.getAttribute("data-sea-layout") === state.layout); });
    renderSlots(box); paint(box);
    if (op === "add") { var last = $$("[data-slot]:not([hidden])", box).pop(); if (last) { var sel = $("select", last); if (sel) sel.focus(); } }
  }
  function renderSlots(box) {
    var el = $("[data-sea-slots]", box); el.hidden = state.mode !== "pick";
    var tb = $("[data-sea-tabsbox]", box); if (tb) tb.hidden = state.mode !== "pick";
    if (state.mode !== "pick") return;
    var groups = {}, order = [];
    courseList().forEach(function (c) { var g = A.groupName(c.group); if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(c); });
    function opts(b) {
      var v = slotValue(b), o = function (val, txt) { return '<option value="' + esc(val) + '"' + (val === v ? " selected" : "") + ">" + esc(txt) + "</option>"; };
      var html = '<optgroup label="' + esc(L("Courses in the back office", "คอร์สในระบบหลังบ้าน")) + ' ↓"></optgroup>';
      if (b.k === "c" && !courseList().some(function (c) { return c.code === b.code; })) html += o(v, b.code + " (" + L("not open", "ไม่ได้เปิดรับ") + ")");
      order.forEach(function (g) { html += '<optgroup label="' + esc(g) + '">' + groups[g].map(function (c) { return o("c:" + c.code, c.code + " · " + A.tx(c.title)); }).join("") + "</optgroup>"; });
      html += '<optgroup label="' + esc(L("🧭 Guide in the chat (paths, tests, schools, articles)", "🧭 แนะนำในแชท (เส้นทาง สอบ โรงเรียน บทความ)")) + '">' + GUIDE_SAY.map(function (x) { return o("say:" + x[0], x[1] + " " + L(x[4], x[2])); }).join("") + "</optgroup>";
      html += '<optgroup label="' + esc(L("Free tests", "แบบทดสอบฟรี")) + '">' + TESTS.map(function (x) { return o("test:" + x[0], "📝 " + L(x[2], x[1])); }).join("") + "</optgroup>";
      html += '<optgroup label="' + esc(L("Normal buttons", "ปุ่มปกติ")) + '">' + TILES.map(function (x, i) { return o("std:" + i, x[0] + " " + L(x[2], x[1])); }).join("") + "</optgroup>";
      return html + '<optgroup label="' + esc(L("Other", "อื่น ๆ")) + '">' + o("msg", "💬 " + L("My own message to staff…", "ข้อความถึงเจ้าหน้าที่ (พิมพ์เอง)…")) + "</optgroup>";
    }
    el.innerHTML = '<div class="sea__presets"><span class="muted small">' + L("Ready-made menus:", "เมนูสำเร็จรูป:") + "</span>" +
      PRESETS.map(function (P) { return '<button type="button" class="chip' + (state.preset === P[0] ? " is-on" : "") + '" data-sea-preset="' + P[0] + '">' + esc(P[1]) + "</button>"; }).join("") + "</div>" +
      '<details class="sea__cpick"' + (state.cpickOpen ? " open" : "") + '><summary>📚 ' + L("Choose courses for the menu (tick up to " + (shown(state).length - 1) + ")", "เลือกคอร์สลงเมนู (ติ๊กได้สูงสุด " + (shown(state).length - 1) + " คอร์ส)") + ' <span class="muted small">· ' +
        L("on the menu now: ", "อยู่บนเมนูตอนนี้: ") + state.slots.filter(function (b) { return b.k === "c"; }).length + "</span></summary>" +
        order.map(function (g) { return '<div class="sea__cgrp"><b>' + esc(g) + "</b>" + groups[g].map(function (c) {
          var on = state.slots.some(function (b) { return b.k === "c" && b.code === c.code; });
          return '<label class="sea__cc' + (on ? " is-on" : "") + '"><input type="checkbox" data-sea-pickc value="' + esc(c.code) + '"' + (on ? " checked" : "") + "> <span>" + esc(c.code) + "</span> " + esc(A.tx(c.title)) + "</label>";
        }).join("") + "</div>"; }).join("") + "</details>" +
      state.slots.map(function (b, i) {
        var msg = b.k === "msg" || (b.k === "c" && b.text), pos = shown(state).indexOf(i), nv = shown(state).length;
        return '<div class="sea__slot" data-slot="' + i + '"' + (pos < 0 ? " hidden" : "") + '><div class="sea__slotTop"><span class="sea__n">' + (pos + 1) + '</span><select data-sl="pick" aria-label="' + esc(L("Button ", "ปุ่มที่ ") + (i + 1)) + '">' + opts(b) + "</select>" +
          '<label class="sea__hot"><input type="checkbox" data-sl="hot"' + (b.hot ? " checked" : "") + "> 🔥 " + L("Popular", "ยอดนิยม") + "</label>" +
          '<span class="sea__tools">' + [["up", "↑", L("Move up", "เลื่อนขึ้น"), pos === 0], ["down", "↓", L("Move down", "เลื่อนลง"), pos === nv - 1], ["dup", "⧉", L("Copy this button", "ทำสำเนาปุ่มนี้"), nv >= 6], ["del", "✕", L("Remove this button", "ลบปุ่มนี้"), nv <= 2]]
            .map(function (o) { return '<button type="button" data-sea-op="' + o[0] + '" title="' + esc(o[2]) + '" aria-label="' + esc(o[2]) + '"' + (o[3] ? " disabled" : "") + ">" + o[1] + "</button>"; }).join("") + "</span></div>" +
          '<div class="sea__slotRow"><input data-sl="e" class="sea__emo" maxlength="4" value="' + esc(b.e || "") + '" aria-label="icon"><input data-sl="t" maxlength="40" value="' + esc(b.t || "") + '" placeholder="' + esc(L("Name on the button", "ชื่อบนปุ่ม")) + '">' +
          '<input data-sl="s" maxlength="40" value="' + esc(b.s || "") + '" placeholder="' + esc(L("Small line", "บรรทัดเล็ก")) + '"></div>' +
          '<p class="muted small">' + esc(tapNote(b)) + "</p>" +
          (msg ? '<input data-sl="text" maxlength="300" class="sea__msg" value="' + esc(b.text || "") + '" placeholder="' + esc(L("e.g. Interested in the M.4 entrance English course", "เช่น สนใจคอร์สอังกฤษสอบเข้า ม.4")) + '">' : "") + "</div>";
      }).join("") +
      (shown(state).length < 6 ? '<button type="button" class="sea__add" data-sea-op="add">＋ ' + L("Add a button", "เพิ่มปุ่ม") + ' <span class="muted small">(' + shown(state).length + "/6)</span></button>" : "");
  }
  function toTiles() {
    return slotsOf(state).map(function (b) {
      var label = (b.t || "DeepDistrict").slice(0, 20);
      if (b.k === "std") return { std: b.i, label: label };
      if (b.k === "test") return { label: label, path: "/pages/tests.html" + (b.exam ? "?exam=" + b.exam : "") };
      if (b.k === "c" && !b.text) return { label: label, path: "/pages/programs.html#course-" + b.code };
      return { label: label, text: (b.text || ("สนใจ " + (b.t || ""))).trim() };
    });
  }
  function paint(box) {
    var img = $("[data-sea-img]", box);
    var tabs = state.tabs && state.mode === "pick";
    if (img) img.src = state.own || draw(tabState(0)).toDataURL("image/jpeg", .82);
    var bar = $("[data-sea-bar]", box); if (bar) bar.textContent = (state.theme.e + " " + (state.theme.id === "custom" ? (state.headline || "เมนู") : state.theme.th)).slice(0, 14) + " ▾";
    var p2 = $("[data-sea-pic2]", box);
    if (p2) { p2.hidden = !tabs; if (tabs) $("[data-sea-img2]", box).src = draw(tabState(1)).toDataURL("image/jpeg", .82); }
    var p = $("[data-sea-prompt]", box); if (p) p.value = prompt(state);
  }
  function goStep(box, n) {
    if (n === 2 && state.mode === "pick" && !state.slots) preset("rec");
    state.step = n;
    $$("[data-st]", box).forEach(function (el) { el.hidden = +el.getAttribute("data-st") !== n; });
    $$(".wz [data-sea-go]", box).forEach(function (b) { var k = +b.getAttribute("data-sea-go"); b.classList.toggle("is-on", k === n); b.classList.toggle("is-done", k < n); });
    renderSlots(box);
    if (n === 3 && $("[data-sea-endet]", box) && $("[data-sea-endet]", box).open) renderEn(box);
    var top = $(".wz", box); if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function tabState(k) {                 // the picture of tab A (k = 0: this menu) or tab B (k = 1: normal buttons)
    if (!(state.tabs && state.mode === "pick")) return state;
    var s2 = Object.assign({}, state, { tabOn: k });
    if (k) { s2.mode = "std"; s2.layout = "g6"; }
    return s2;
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
      var so = e.target.closest("[data-sea-op]");
      if (so) { var sw = so.closest("[data-slot]"); slotOp(box, so.getAttribute("data-sea-op"), sw ? shown(state).indexOf(+sw.getAttribute("data-slot")) : -1); return; }
      var gs = e.target.closest("[data-sea-go]");
      if (gs) { goStep(box, +gs.getAttribute("data-sea-go")); return; }
      var t = e.target.closest("[data-sea-pal],[data-sea-font],[data-sea-layout],[data-sea-theme],[data-sea-shuffle],[data-sea-grp],[data-sea-send],[data-sea-end],[data-sea-copy],[data-sea-drawn],[data-sea-preset],[data-sea-style],[data-sea-check],[data-sea-save],[data-sea-saveas]");
      if (!t) return;
      if (t.hasAttribute("data-sea-check")) { check(box, t); return; }
      if (t.hasAttribute("data-sea-save")) { saveLib(box).catch(function () {}); return; }
      if (t.hasAttribute("data-sea-saveas")) {
        var nm = $("[data-sea-name]", box), base = (nm.value || "").trim() || L("Menu", "เมนู");
        nm.value = (base.replace(/\s*\((copy|สำเนา)( \d+)?\)$/, "") + " (" + L("copy", "สำเนา") + ")").slice(0, 60); $("[data-sea-kw]", box).value = "";
        saveLib(box, true, true).then(function (it2) { if (it2) { A.toast("✅ " + L("Saved as a new menu — the old one is kept", "บันทึกเป็นเมนูใหม่แล้ว — เมนูเดิมยังอยู่ในคลัง")); } }).catch(function () {});
        return;
      }
      if (t.hasAttribute("data-sea-style")) { setStyle(box, t.getAttribute("data-sea-style")); paint(box); return; }
      if (t.hasAttribute("data-sea-pal")) { state.pal = t.getAttribute("data-sea-pal"); $$("[data-sea-pal],.sea__own", box).forEach(function (b) { b.classList.toggle("is-on", b === t); }); paint(box); return; }
      if (t.hasAttribute("data-sea-font")) { state.font = t.getAttribute("data-sea-font"); $$("[data-sea-font]", box).forEach(function (b) { b.classList.toggle("is-on", b === t); }); paint(box); return; }
      if (t.hasAttribute("data-sea-layout")) { state.layout = t.getAttribute("data-sea-layout"); $$("[data-sea-layout]", box).forEach(function (b) { b.classList.toggle("is-on", b === t); }); renderSlots(box); paint(box); return; }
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
    box.addEventListener("toggle", function (e) {
      if (e.target.matches && e.target.matches(".sea__cpick")) state.cpickOpen = e.target.open;
      if (e.target.matches && e.target.matches("[data-sea-endet]") && e.target.open) renderEn(box);
    }, true);
    box.addEventListener("input", function (e) {
      if (e.target.matches("[data-sea-en]")) {
        var w = e.target.getAttribute("data-sea-en"), v = e.target.value, row = e.target.closest("[data-sea-enslot]");
        if (w === "head") state.headlineEn = v.trim() || undefined;
        else if (w === "sub") state.subEn = v.trim() || undefined;
        else if (row) { var b = state.slots[+row.getAttribute("data-sea-enslot")]; if (w === "t") b.te = v.trim() || undefined; else b.se = v.trim() || undefined; }
        clearTimeout(later); later = setTimeout(function () { paintEn(box); }, 300); return;
      }
      var sl = e.target.closest("[data-slot]");
      if (sl && e.target.matches("input[data-sl]:not([type=checkbox])")) {
        state.slots[+sl.getAttribute("data-slot")][e.target.getAttribute("data-sl")] = e.target.value;
        clearTimeout(later); later = setTimeout(function () { paint(box); }, 250); return;
      }
      if (e.target.matches("[data-sea-cc]")) {
        state.custom = customPal($$("[data-sea-cc]", box).map(function (x) { return x.value; })); state.pal = "custom";
        $$("[data-sea-pal]", box).forEach(function (b) { b.classList.remove("is-on"); }); $(".sea__own", box).classList.add("is-on");
      } else if (e.target.matches("[data-sea-tl]")) state.tabLabels[+e.target.getAttribute("data-sea-tl")] = e.target.value;
      else if (e.target.matches("[data-sea-head]")) state.headline = e.target.value;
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
      if (e.target.matches("[data-sea-tabs]")) { state.tabs = e.target.checked; $("[data-sea-tabnames]", box).hidden = !state.tabs; paint(box); return; }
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
      var max = shown(state).length - 1;
      if (courses.length >= max) { A.toast(L("Up to " + max + " courses in this layout — the last button is for questions", "แบบนี้ใส่ได้ " + max + " คอร์ส — ปุ่มสุดท้ายไว้สำหรับสอบถาม"), "err"); renderSlots(box); return; }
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
    if (box._opts) { saveLib(box, true).then(function () { sendNow(box, btn); }, function () {}); return; }
    sendNow(box, btn);
  }
  function sendNow(box, btn) {
    var keys = Object.keys(state.picked);
    if (state.to === "some" && !keys.length) { A.toast(L("Choose at least one person", "เลือกผู้รับอย่างน้อย 1 คน"), "err"); return; }
    if (state.promoUrl && !/^(https:\/\/|\/)/.test(state.promoUrl)) { A.toast(L("The link must start with https://", "ลิงก์ต้องขึ้นต้นด้วย https://"), "err"); return; }
    if (state.mode === "pick") {        // r77.006: only the buttons that show count; a button with a message but no name takes the message as its name
      var miss = -1;
      shown(state).forEach(function (i, n) {
        var b = state.slots[i]; if (!b || String(b.t || "").trim()) return;
        if (String(b.text || "").trim()) b.t = String(b.text).trim().slice(0, 24); else if (miss < 0) miss = n;
      });
      if (miss >= 0) {
        A.toast(L("Button " + (miss + 1) + " has no name yet — type one (step 2)", "ปุ่มที่ " + (miss + 1) + " ยังไม่มีชื่อ — พิมพ์ชื่อปุ่มก่อน (ขั้นที่ 2)"), "err");
        var inp = $('[data-slot="' + shown(state)[miss] + '"] [data-sl="t"]', box); if (inp) { inp.focus(); inp.scrollIntoView({ block: "center" }); }
        return;
      }
      paint(box);
    }
    var tabs = state.tabs && state.mode === "pick";
    if (tabs && state.own) { A.toast(L("Two tabs work with the drawn pictures — press “Back to the drawn picture”", "แบบ 2 แท็บใช้กับรูปที่ระบบวาด — กด “กลับไปใช้รูปที่ระบบวาด” ก่อน"), "err"); return; }
    if (tabs && !(state.tabLabels[0].trim() && state.tabLabels[1].trim())) { A.toast(L("Give both tabs a name", "ใส่ชื่อทั้ง 2 แท็บ"), "err"); return; }
    if (state.promoLabel && !state.promoUrl) { A.toast(L("Add the link for the promotion button", "ใส่ลิงก์ของปุ่มโปรโมชันด้วย"), "err"); return; }
    var who = state.to === "all" ? L("everyone on LINE", "ทุกคนที่เป็นเพื่อน LINE") : L(keys.length + " people", keys.length + " คน");
    if (!confirm(L("Send this menu to " + who + "?", "ส่งเมนูนี้ให้ " + who + " ไหม?") + (state.until ? "\n" + L("Back to the normal menu after ", "กลับเป็นเมนูปกติหลัง ") + A.fmtDate(state.until) : ""))) return;
    var t = state.theme, title = (state.headline || t.th).trim();
    btn.disabled = true; btn.textContent = L("Sending…", "กำลังส่ง…");
    A.api("POST", "line/season", { action: "start", libId: box._opts && box._opts.item ? box._opts.item.id : "", image: state.own || jpeg(draw(tabState(0))),
      tabs: tabs ? { labels: state.tabLabels.map(function (x) { return x.trim(); }), image: jpeg(draw(tabState(1))), tiles: null } : null, title: title, bar: (t.e + " " + (t.id === "custom" ? title : t.th)).slice(0, 14), theme: t.id,
      promo: state.promoUrl ? { label: state.promoLabel || L("Open", "เปิดดู"), url: state.promoUrl } : null, to: state.to === "all" ? "all" : keys, until: state.until, tiles: state.mode === "pick" || (state.layout || "g6") !== "g6" ? toTiles() : null, layout: state.layout || "g6",
      announce: $("[data-sea-ann]", box).checked ? $("[data-sea-anntext]", box).value : "",
      imageEn: canEn() ? jpeg(draw(enState())) : "", barEn: (t.e + " " + "Menu").slice(0, 14) })
      .then(function (r) {
        var an = r.steps.filter(function (x) { return x.step === "announce"; })[0];
        if (an && !an.ok) A.toast(L("The menu is in LINE, but the chat message failed: ", "ส่งเมนูแล้ว แต่ส่งข้อความแจ้งไม่สำเร็จ: ") + an.info, "err");
        if (r.ok && box._opts && box._opts.item) A.api("POST", "line/lib/sent", { id: box._opts.item.id, to: state.to === "all" ? "all" : String(keys.length) }).catch(function () {});
        if (r.ok) { A.toast("✅ " + L("The menu is in LINE for ", "ส่งเมนูเข้า LINE ให้ ") + who + L(" — on a phone, close and open the chat again to see it", " แล้ว — บนมือถือ ปิดแล้วเปิดแชทใหม่เพื่อดู")); A.seasonMount(box); return; }
        var N = { english: L("the English version (Thai still sent)", "เวอร์ชันภาษาอังกฤษ (ภาษาไทยส่งแล้ว)"), site: L("web address (https)", "ที่อยู่เว็บไซต์ (https)"), promo: L("promotion link", "ลิงก์โปรโมชัน"), image: L("picture", "รูป"), create: L("create the menu", "สร้างเมนู"), picture: L("upload the picture", "อัปโหลดรูป"), "default": L("show it to everyone", "ตั้งให้ทุกคน"), link: L("give it to the chosen people", "ส่งให้คนที่เลือก") };
        alert(L("The menu was not sent:", "ส่งเมนูไม่สำเร็จ:") + "\n" + r.steps.map(function (x) { return (x.ok ? "✅ " : "❌ ") + (N[x.step] || x.step) + (x.info ? " — " + x.info : ""); }).join("\n"));
        btn.disabled = false; btn.textContent = "🚀 " + L("Send this menu to LINE", "ส่งเมนูนี้เข้า LINE");
      }).catch(function (e) { A.toast(e.message, "err"); btn.disabled = false; btn.textContent = "🚀 " + L("Send this menu to LINE", "ส่งเมนูนี้เข้า LINE"); });
  }
})();
