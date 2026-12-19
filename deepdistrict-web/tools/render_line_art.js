#!/usr/bin/env node
/* Pictures for LINE (r61):
     assets/images/line/richmenu.jpg       the menu at the bottom of the chat, 2500 x 1686, six buttons (3 x 2)
     assets/images/line/consent-hero.jpg   the picture at the top of the consent card, 2000 x 700
     assets/images/line/richmenu-en.jpg    the same menu in English (r77.002), for people who choose English in the chat
   The button layout must match notify.richmenu_def(). Usage (needs Playwright): node tools/render_line_art.js [en]
   ("en" makes only the English menu picture). */
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs"), os = require("os");
const ROOT = path.join(__dirname, ".."), OUT = path.join(ROOT, "assets", "images", "line");
const font = (w) => `@font-face{font-family:A;font-weight:${w};src:url(file://${ROOT}/assets/fonts/anuphan-thai-${w}-normal.woff2)}@font-face{font-family:A;font-weight:${w};src:url(file://${ROOT}/assets/fonts/anuphan-latin-${w}-normal.woff2);unicode-range:U+0000-00FF}`;
const logo = "file://" + path.join(ROOT, "assets", "images", "brand", "logo-horizon-white.png");
const I = {   // simple line icons (24 x 24)
  cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/><circle cx="8.5" cy="14.5" r=".6" fill="currentColor"/><circle cx="12" cy="14.5" r=".6" fill="currentColor"/><circle cx="15.5" cy="14.5" r=".6" fill="currentColor"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  book: '<path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5C4.7 20 4 19.3 4 18.5z"/><path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z"/><path d="M6.5 8h2.5M6.5 11h2.5M15 8h2.5M15 11h2.5"/>',
  test: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M9 3.5h6v2.5H9zM8.5 11l1.6 1.6L13 9.7M8.5 16.5h7"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.7 2.6 2.7 15.4 0 18M12 3c-2.7 2.6-2.7 15.4 0 18"/>',
  menu: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
  chat: '<path d="M4 6.5C4 5.1 5.1 4 6.5 4h11C18.9 4 20 5.1 20 6.5v7c0 1.4-1.1 2.5-2.5 2.5H11l-4.5 4v-4h0C5.1 16 4 14.9 4 13.5z"/><path d="M8.5 9.5h7M8.5 12.5h4.5"/>'
};
const CELLS = [["cal", "ตารางเรียน", "Schedule", "#2563eb", "#dcebff"], ["clock", "ชั่วโมงคงเหลือ", "Hours left", "#0d9488", "#d3f5ec"], ["book", "สรุปการเรียน", "Lesson summary", "#7c3aed", "#ebe3ff"],
               ["test", "แบบทดสอบฟรี", "Free practice tests", "#d97706", "#fff0c2"], ["menu", "เมนูทั้งหมด", "Courses · enrol · more", "#c6f432", "hub"], ["chat", "ติดต่อเจ้าหน้าที่", "Talk to our staff", "#db2777", "#ffe0ec"]];
const CELLS_EN = [["cal", "Schedule", "Your next lessons", "#2563eb", "#dcebff"], ["clock", "Hours left", "Hours in the course", "#0d9488", "#d3f5ec"], ["book", "Summary", "After each lesson", "#7c3aed", "#ebe3ff"],
                  ["test", "Free tests", "Practise for exams", "#d97706", "#fff0c2"], ["menu", "All menus", "Courses · enrol · more", "#c6f432", "hub"], ["chat", "Talk to staff", "Questions · enrol", "#db2777", "#ffe0ec"]];
// r77.005: a bright, friendly look (pastel cards, dark text, one dark "all menus" card in the middle that stands out)
const SPARK = '<path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8z"/>';
const cell = ([ic, th, en, c, bg]) => `<div class="c${bg === "hub" ? " hub" : ""}" style="--c:${c};--bg:${bg === "hub" ? "#14215a" : bg}">
<svg class="sp" viewBox="0 0 24 24" fill="currentColor">${SPARK}</svg><svg class="sp sp2" viewBox="0 0 24 24" fill="currentColor">${SPARK}</svg>
<div class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${I[ic]}</svg></div><b>${th}</b><span>${en}</span></div>`;
const menu = (cells) => `<html><head><style>${font(600)}${font(700)}
*{box-sizing:border-box;margin:0}body{width:2500px;height:1686px;font-family:A,sans-serif;color:#101a3c;overflow:hidden;
background:radial-gradient(circle at 8% 10%,#ffd9ec 0,transparent 32%),radial-gradient(circle at 92% 95%,#d8f7ff 0,transparent 34%),radial-gradient(circle at 55% 50%,#efe9ff 0,transparent 60%),#f7f5ff;
display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(2,1fr);padding:30px;gap:28px}
.c{position:relative;border-radius:64px;background:var(--bg);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;
box-shadow:0 10px 0 color-mix(in srgb,var(--c) 22%,var(--bg)),0 24px 50px rgba(40,30,110,.10);border:4px solid rgba(255,255,255,.75)}
.ic{width:250px;height:250px;border-radius:78px;display:grid;place-items:center;background:#fff;color:var(--c);transform:rotate(-4deg);
box-shadow:0 14px 0 color-mix(in srgb,var(--c) 28%,#fff),0 26px 44px color-mix(in srgb,var(--c) 26%,transparent)}
.ic svg{width:150px;height:150px}
b{font-size:108px;font-weight:700;line-height:1.15;margin-top:30px;text-align:center;white-space:nowrap;letter-spacing:-.5px}
span{font-size:50px;font-weight:600;padding:10px 34px;border-radius:999px;background:rgba(255,255,255,.7);color:color-mix(in srgb,var(--c) 75%,#101a3c)}
.sp{position:absolute;top:56px;right:64px;width:70px;height:70px;color:var(--c);opacity:.35}.sp2{top:134px;right:132px;width:38px;height:38px;opacity:.25}
.hub{color:#fff;border-color:rgba(198,244,50,.55);box-shadow:0 10px 0 #0a1238,0 24px 60px rgba(20,33,90,.35)}
.hub .ic{background:var(--c);color:#14215a;box-shadow:0 14px 0 #8fb21c,0 26px 50px rgba(198,244,50,.35)}
.hub span{background:rgba(198,244,50,.16);color:#e4ff8a}.hub .sp{opacity:.8}
</style></head><body>${cells.map(cell).join("")}</body></html>`;
const MENU = menu(CELLS);
const HERO = `<html><head><style>${font(600)}${font(700)}*{margin:0}body{width:2000px;height:700px;font-family:A,sans-serif;color:#fff;overflow:hidden;
background:radial-gradient(ellipse 60% 55% at 50% 20%,#24499e 0%,#102a6b 45%,#071434 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px}
img{width:1700px}p{font-size:76px;font-weight:700;letter-spacing:1px}small{display:block;font-size:44px;font-weight:600;color:#b9cdf5;text-align:center;margin-top:6px}
</style></head><body><img src="${logo}"></body></html>`;
async function show(p, html) {     // from a file, so the page may load the local fonts and logo
  const f = path.join(os.tmpdir(), "dd-line-art.html"); fs.writeFileSync(f, html); await p.goto("file://" + f); await p.evaluate(() => document.fonts.ready);
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(), p = await b.newPage();
  if (process.argv[2] === "en") {
    await p.setViewportSize({ width: 2500, height: 1686 }); await show(p, menu(CELLS_EN)); await p.waitForTimeout(400);
    await p.screenshot({ path: path.join(OUT, "richmenu-en.jpg"), type: "jpeg", quality: 86 });
    await b.close(); console.log("richmenu-en.jpg", Math.round(fs.statSync(path.join(OUT, "richmenu-en.jpg")).size / 1024) + " KB"); return;
  }
  await p.setViewportSize({ width: 2500, height: 1686 }); await show(p, MENU); await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(OUT, "richmenu.jpg"), type: "jpeg", quality: 86 });
  await p.setViewportSize({ width: 2000, height: 700 }); await show(p, HERO); await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(OUT, "consent-hero.jpg"), type: "jpeg", quality: 88 });
  await b.close();
  for (const f of ["richmenu.jpg", "consent-hero.jpg"]) console.log(f, Math.round(fs.statSync(path.join(OUT, f)).size / 1024) + " KB");
})();
