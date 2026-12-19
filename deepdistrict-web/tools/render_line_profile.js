#!/usr/bin/env node
/* LINE Official Account profile pictures (r77.006), for the name "DEEP District".
     assets/images/line/profile-navy.png   dark navy, glowing horizon, the D mark + name
     assets/images/line/profile-light.png  soft pastel (same look as the LINE menu), the D mark + name
     assets/images/line/profile-mark.png   the D mark only, navy (reads best when very small)
   1080 x 1080; LINE shows it as a circle, so everything stays inside the middle circle.
   Usage (needs Playwright): node tools/render_line_profile.js */
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs"), os = require("os");
const ROOT = path.join(__dirname, ".."), OUT = path.join(ROOT, "assets", "images", "line");
const font = (w) => `@font-face{font-family:A;font-weight:${w};src:url(file://${ROOT}/assets/fonts/anuphan-latin-${w}-normal.woff2)}`;
const mark = "file://" + path.join(ROOT, "assets", "images", "brand", "logo-mark.png");
const base = `${font(600)}${font(700)}*{box-sizing:border-box;margin:0}body{width:1080px;height:1080px;overflow:hidden;font-family:A,sans-serif;display:grid;place-items:center}
.in{display:flex;flex-direction:column;align-items:center;gap:34px;transform:translateY(-6px)}img{width:560px;filter:drop-shadow(0 26px 40px rgba(0,0,0,.35))}
.n{font-size:112px;font-weight:700;letter-spacing:3px;line-height:1}.n b{font-weight:700}.s{font-size:38px;font-weight:600;letter-spacing:10px;margin-top:-8px}`;
const DESIGNS = {
  "profile-navy": `<style>${base}
body{background:radial-gradient(ellipse 75% 40% at 50% 8%,rgba(90,160,255,.55),transparent 70%),radial-gradient(circle at 50% 120%,#3b1d8f 0,transparent 55%),linear-gradient(165deg,#10307a,#0a1a46 55%,#050d27);color:#fff}
.n b{color:#c6f432}.s{color:#9fb8ee}img{filter:drop-shadow(0 0 3px rgba(255,255,255,.9)) drop-shadow(0 0 46px rgba(150,200,255,.75))}
.in::before{content:"";position:absolute;width:760px;height:420px;top:210px;left:160px;background:radial-gradient(closest-side,rgba(170,205,255,.42),transparent);z-index:-1}</style><div class="in"><img src="${mark}"><p class="n">DEEP <b>District</b></p><p class="s">LEARN · BUILD · AI</p></div>`,
  "profile-light": `<style>${base}
body{background:radial-gradient(circle at 15% 15%,#ffd9ec 0,transparent 38%),radial-gradient(circle at 88% 88%,#d4f4ff 0,transparent 40%),radial-gradient(circle at 50% 50%,#efe9ff 0,transparent 70%),#f7f5ff;color:#101a3c}
img{filter:drop-shadow(0 22px 30px rgba(28,63,174,.28))}.n b{color:#1c3fae}.s{color:#7c3aed}</style><div class="in"><img src="${mark}"><p class="n">DEEP <b>District</b></p><p class="s">LEARN · BUILD · AI</p></div>`,
  "profile-mark": `<style>${base}
body{background:radial-gradient(ellipse 80% 45% at 50% 10%,rgba(90,160,255,.6),transparent 70%),linear-gradient(165deg,#10307a,#0a1a46 60%,#050d27)}
img{width:760px;transform:translateY(10px);filter:drop-shadow(0 0 4px rgba(255,255,255,.95)) drop-shadow(0 0 60px rgba(150,200,255,.8))}
body::before{content:"";position:absolute;inset:150px 80px;background:radial-gradient(closest-side,rgba(170,205,255,.45),transparent)}</style><img src="${mark}">`
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1080, height: 1080 } });
  for (const [name, html] of Object.entries(DESIGNS)) {
    const f = path.join(os.tmpdir(), "dd-profile.html"); fs.writeFileSync(f, "<html><head><meta charset=utf-8></head><body>" + html + "</body></html>");
    await p.goto("file://" + f); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(OUT, name + ".png") });
    console.log(name + ".png", Math.round(fs.statSync(path.join(OUT, name + ".png")).size / 1024) + " KB");
  }
  await b.close();
})();
