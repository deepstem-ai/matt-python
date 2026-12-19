/* ==========================================================================
   DeepDistrict — display settings for every page (website and back office):
   brightness, text size and font. One small "Aa" button next to the light/dark button opens a panel.
   The choice stays on this device only (website: kept across visits only if the visitor allowed
   "preferences"; otherwise for this tab). Nothing is sent to the server.
   ========================================================================== */
(function () {
  "use strict";
  var KEY = "dd-display", doc = document.documentElement;
  var FONTS = {
    std: null,                                                                       // the site's own fonts
    round: '"Anuphan", "IBM Plex Sans Thai", "Leelawadee UI", sans-serif',          // rounder, a little bolder
    sys: '"Leelawadee UI", "Tahoma", "Thonburi", system-ui, -apple-system, "Segoe UI", sans-serif'   // the device's own font
  };
  var DEF = { b: 100, s: 100, f: "std" };

  function persist() {
    if (!window.DD_PREFS) return true;                                               // back office: always on this device
    try { var c = JSON.parse(localStorage.getItem(window.DD_PREFS.CONSENT_KEY) || "null"); return !!(c && c.choices && c.choices.preferences && c.expires > Date.now()); } catch (e) { return false; }
  }
  function load() {
    var raw = null;
    try { raw = (persist() ? localStorage : sessionStorage).getItem(KEY); } catch (e) {}
    var v = {}; try { v = JSON.parse(raw || "{}") || {}; } catch (e) {}
    return { b: clamp(+v.b || 100, 50, 140), s: clamp(+v.s || 100, 85, 150), f: FONTS.hasOwnProperty(v.f) ? v.f : "std" };
  }
  function save(v) { try { (persist() ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(v)); } catch (e) {} }
  function clamp(n, a, b) { return Math.min(b, Math.max(a, n)); }
  var cur = load();

  var SITE = !!window.DD_PREFS;          // website pages are sized in rem; the back office has fixed pixel sizes, so it is zoomed
  function apply(v) {
    if (SITE) doc.style.fontSize = v.s === 100 ? "" : v.s + "%";
    else if (document.body) document.body.style.zoom = v.s === 100 ? "" : String(v.s / 100);
    ["--f-sans", "--f-sans-th", "--f-display-th"].forEach(function (p) { if (FONTS[v.f]) doc.style.setProperty(p, FONTS[v.f]); else doc.style.removeProperty(p); });
    var ov = document.getElementById("dd-dim");
    if (v.b === 100) { if (ov) ov.remove(); return; }
    if (!ov) { ov = document.createElement("div"); ov.id = "dd-dim"; ov.setAttribute("aria-hidden", "true"); (document.body || doc).appendChild(ov); }
    // r77.006: a see-through layer that really changes the brightness of what is under it (darker AND brighter)
    var k = (v.b / 100).toFixed(2), base = "position:fixed;inset:0;pointer-events:none;z-index:2147483000;";
    ov.style.cssText = BD ? base + BD + ":brightness(" + k + ")" + (v.b > 100 ? " contrast(" + (1 - (v.b - 100) / 400).toFixed(3) + ")" : "")
      : base + (v.b < 100 ? "background:#000;opacity:" + ((100 - v.b) / 100).toFixed(2) : "background:#fff;opacity:" + ((v.b - 100) / 100 * .6).toFixed(2));
  }
  var BD = window.CSS && CSS.supports ? (CSS.supports("backdrop-filter", "brightness(1)") ? "backdrop-filter" : CSS.supports("-webkit-backdrop-filter", "brightness(1)") ? "-webkit-backdrop-filter" : "") : "";
  var css = document.createElement("style");
  css.textContent = ".dd-disp{position:relative;display:inline-flex}" +
    ".dd-disp__btn{min-width:36px;height:36px;padding:0 8px;border-radius:10px;border:1px solid var(--line,rgba(127,127,127,.35));background:transparent;color:inherit;font-family:inherit;font-size:14px;font-weight:700;line-height:1;cursor:pointer;letter-spacing:-.02em}" +
    ".dd-disp__btn:hover,.dd-disp__btn[aria-expanded=true]{border-color:var(--accent,#2563eb);color:var(--accent,#2563eb)}" +
    ".dd-disp__p{position:absolute;right:0;top:calc(100% + 8px);z-index:2147483001;width:min(290px,calc(100vw - 32px));padding:14px;border-radius:14px;background:var(--surface,#fff);color:var(--text,#0f172a);border:1px solid var(--line,rgba(127,127,127,.3));box-shadow:0 18px 40px rgba(2,6,23,.22);display:grid;gap:12px;text-align:left;font-size:14px;line-height:1.4}" +
    ".dr-prefs .dd-disp__p{right:auto;left:0;top:auto;bottom:calc(100% + 8px)}" +
    ".dd-disp__r{display:grid;gap:6px;margin:0}.dd-disp__r>span:first-child{display:flex;justify-content:space-between;font-weight:600}.dd-disp__r b{font-weight:600;opacity:.7}" +
    ".dd-disp__r input[type=range]{width:100%;accent-color:var(--accent,#2563eb);margin:0;min-height:0;padding:0;border:0;background:none}" +
    ".dd-disp__sl{display:flex;align-items:center;gap:8px}.dd-disp__sl small{font-size:12px}.dd-disp__sl big{font-size:19px;font-weight:700}" +
    ".dd-disp__f{display:flex;gap:6px;flex-wrap:wrap}.dd-disp__f button{flex:1 1 0;padding:7px 8px;border-radius:9px;border:1px solid var(--line,rgba(127,127,127,.35));background:transparent;color:inherit;cursor:pointer;font-size:13px;white-space:nowrap}" +
    ".dd-disp__f button[aria-pressed=true]{background:var(--accent,#2563eb);border-color:var(--accent,#2563eb);color:#fff}" +
    ".dd-disp__reset{justify-self:start;padding:2px 0;border:0;background:none;color:var(--text-dim,#64748b);font-size:13px;cursor:pointer;text-decoration:underline;text-underline-offset:3px}";
  (document.head || doc).appendChild(css);
  apply(cur);
  if (!document.body) document.addEventListener("DOMContentLoaded", function () { apply(cur); });

  function th() { return (doc.lang || "en").slice(0, 2) === "th"; }
  function T(en, t) { return th() ? t : en; }

  function panel() {
    return '<div class="dd-disp__p" role="dialog" aria-label="' + T("Display", "การแสดงผล") + '">' +
      '<label class="dd-disp__r"><span>☀️ ' + T("Brightness", "ความสว่าง") + ' <b data-ddv="b"></b></span><input type="range" min="50" max="140" step="1" data-dd="b"></label>' +
      '<label class="dd-disp__r"><span>🔠 ' + T("Text size", "ขนาดตัวอักษร") + ' <b data-ddv="s"></b></span><span class="dd-disp__sl"><small>A</small><input type="range" min="85" max="150" step="1" data-dd="s"><big>A</big></span></label>' +
      '<div class="dd-disp__r"><span>🔤 ' + T("Font", "ฟอนต์") + '</span><div class="dd-disp__f">' +
        [["std", T("Standard", "มาตรฐาน")], ["round", T("Rounded", "ตัวกลม")], ["sys", T("Device", "ฟอนต์เครื่อง")]].map(function (x) {
          return '<button type="button" data-ddf="' + x[0] + '" style="' + (FONTS[x[0]] ? "font-family:" + FONTS[x[0]].replace(/"/g, "'") : "") + '">' + x[1] + "</button>"; }).join("") + "</div></div>" +
      '<button type="button" class="dd-disp__reset" data-ddreset>↺ ' + T("Back to normal", "กลับค่าเดิม") + "</button></div>";
  }
  function paint(root, live) {
    var p = root && root.querySelector(".dd-disp__p"); if (!p) return;
    ["b", "s"].forEach(function (k) {         // never touch the slider being dragged (that made it stick)
      var r = p.querySelector('[data-dd="' + k + '"]'); if (r !== live) r.value = cur[k];
      p.querySelector('[data-ddv="' + k + '"]').textContent = cur[k] + "%";
    });
    Array.prototype.forEach.call(p.querySelectorAll("[data-ddf]"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-ddf") === cur.f)); });
  }
  function button() {
    var w = document.createElement("div"); w.className = "dd-disp";
    w.innerHTML = '<button type="button" class="dd-disp__btn" aria-expanded="false" aria-label="' + T("Display: brightness, text size, font", "การแสดงผล: ความสว่าง ขนาดตัวอักษร ฟอนต์") + '" title="' + T("Brightness · text size · font", "ความสว่าง · ขนาดตัวอักษร · ฟอนต์") + '">Aa</button>';
    return w;
  }
  function close(except) {
    Array.prototype.forEach.call(document.querySelectorAll(".dd-disp"), function (w) {
      if (w === except) return; var p = w.querySelector(".dd-disp__p"); if (p) p.remove(); w.querySelector(".dd-disp__btn").setAttribute("aria-expanded", "false");
    });
  }
  document.addEventListener("click", function (e) {
    var w = e.target.closest && e.target.closest(".dd-disp");
    if (!w) { close(); return; }
    if (e.target.closest(".dd-disp__btn")) {
      var open = !!w.querySelector(".dd-disp__p"); close();
      if (!open) { w.insertAdjacentHTML("beforeend", panel()); w.querySelector(".dd-disp__btn").setAttribute("aria-expanded", "true"); paint(w); }
      return;
    }
    var f = e.target.closest("[data-ddf]"); if (f) { cur.f = f.getAttribute("data-ddf"); apply(cur); save(cur); paint(w); return; }
    if (e.target.closest("[data-ddreset]")) { cur = { b: DEF.b, s: DEF.s, f: DEF.f }; apply(cur); save(cur); paint(w); }
  });
  /* sliders: brightness changes at once; text size in the back office changes when the slider is let go
     (the back office is zoomed as a whole, which would move the slider under the finger) */
  var raf = 0;
  document.addEventListener("input", function (e) {
    var k = e.target.getAttribute && e.target.getAttribute("data-dd"); if (!k) return;
    cur[k] = +e.target.value; paint(e.target.closest(".dd-disp"), e.target);
    if (k === "s" && !SITE) return;
    cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { apply(cur); });
  });
  document.addEventListener("change", function (e) {
    var k = e.target.getAttribute && e.target.getAttribute("data-dd"); if (!k) return;
    cur[k] = +e.target.value; apply(cur); save(cur);
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });

  /* put the button next to the light/dark button wherever the page draws it (the headers are drawn by scripts) */
  var SPOTS = [[".header-actions", ".hdr-theme"], [".dr-prefs", null], [".top__tools", ".bell"]];      // back office: right after the look (◐) button, so the two settings sit together
  function place() {
    SPOTS.forEach(function (s) {
      Array.prototype.forEach.call(document.querySelectorAll(s[0]), function (host) {
        if (host.querySelector(".dd-disp")) return;
        var ref = s[1] && host.querySelector(s[1]); var b = button();
        if (ref) ref.parentNode.insertBefore(b, ref); else host.appendChild(b);
      });
    });
  }
  var t = null;
  function soon() { clearTimeout(t); t = setTimeout(place, 120); }
  function start() { place(); new MutationObserver(soon).observe(document.body, { childList: true, subtree: true }); }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
