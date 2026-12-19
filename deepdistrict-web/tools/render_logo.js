#!/usr/bin/env node
/* Render every DeepDistrict logo PNG from the two master SVGs (r60.1).

   Masters (vector, transparent):
     assets/images/brand/logo-horizon-white.svg  "DEEP [D]ISTRICT" + glowing horizon, light letters (dark backgrounds)
     assets/images/brand/logo-horizon.svg        same, deep-blue letters (light backgrounds, paper, PDF)
   The letters were traced from the owner's logo file (source/logo-horizon-owner.png).

   Usage (needs Playwright):  node tools/render_logo.js                                                    */
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const BRAND = path.join(__dirname, "..", "assets", "images", "brand");
const TIGHT = "0 24 1400 166";            // logo without the empty space above the glow
const JOBS = [
  // [svg, png, width, height, viewBox]
  ["logo-horizon.svg", "logo-horizon.png", 1400, 191],
  ["logo-horizon-white.svg", "logo-horizon-white.png", 1400, 191],
  ["logo-horizon.svg", "logo-horizontal.png", 1400, 166, TIGHT],
  ["logo-horizon-white.svg", "logo-horizontal-white.png", 1400, 166, TIGHT],
  ["logo-horizon.svg", "logo-stacked.png", 1200, 142, TIGHT],
  ["logo-horizon-white.svg", "logo-stacked-white.png", 1200, 142, TIGHT]
];
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const [src, out, w, h, vb] of JOBS) {
    let svg = fs.readFileSync(path.join(BRAND, src), "utf8").replace(/width="\d+" height="\d+"/, `width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"`);
    if (vb) svg = svg.replace(/viewBox="[^"]*"/, `viewBox="${vb}"`);
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
    await p.screenshot({ path: path.join(BRAND, out), omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
    console.log("wrote", out);
  }
  // share image (link previews): the logo on the brand's deep-blue sky
  const svg = fs.readFileSync(path.join(BRAND, "logo-horizon-white.svg"), "utf8").replace(/width="\d+" height="\d+"/, 'width="1080" height="147"');
  await p.setViewportSize({ width: 1200, height: 630 });
  await p.setContent(`<html><body style="margin:0;width:1200px;height:630px;display:grid;place-items:center;background:radial-gradient(ellipse at 50% 38%,#1d3d86 0%,#0d1f4f 55%,#071434 100%)">${svg}</body></html>`);
  await p.screenshot({ path: path.join(BRAND, "og-image.png"), clip: { x: 0, y: 0, width: 1200, height: 630 } });
  console.log("wrote og-image.png");
  await b.close();
})();
