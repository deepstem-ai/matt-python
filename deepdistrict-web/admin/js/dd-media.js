/* ==========================================================================
   DeepDistrict — tables, charts, drawings and pictures inside test items (DDMedia)
   Used by the Import from AI preview, the test player, the paper PDF and the Notes PDF.
   * table   → an HTML table (plain text cells)
   * chart   → our own small SVG renderer (bar / line / pie / scatter), shown as <img src="data:image/svg+xml…">
               with a text summary as its alt text and the numbers in a "Data" table
   * diagram → SVG text the server has already sanitised; shown ONLY as <img src="data:…"> so it can never run code
   * image   → a picture staff attached; fetched by name from /api/exam/media (signed-in only) or given inline (PDF)
   Colours follow the light / dark theme; drawings sit on a white card so they read in both.
   ========================================================================== */
(function () {
  "use strict";
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var PAL = {
    light: { fg: "#1f2937", mute: "#4b5563", grid: "#d7dce5", axis: "#6b7280", bg: "#ffffff", s: ["#2457e6", "#d9480f", "#138a52", "#b4236b", "#6d3fd0", "#0b7d8f"] },
    dark: { fg: "#e8ebf2", mute: "#b6bdcc", grid: "#3a4252", axis: "#9aa3b5", bg: "#161b26", s: ["#7aa2ff", "#ffa25c", "#4fd08f", "#ff7eb6", "#b59cff", "#4fd1e3"] }
  };
  function theme() {
    var t = document.documentElement.getAttribute("data-theme");
    if (t === "dark" || t === "light") return t;
    return window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function b64(s) { return btoa(unescape(encodeURIComponent(s))); }
  function svgImg(svg, alt, cls) { return '<img class="' + (cls || "ddm-img") + '" src="data:image/svg+xml;base64,' + b64(svg) + '" alt="' + esc(alt) + '">'; }
  function fmt(v) { var a = Math.abs(v); return a >= 1e6 ? (v / 1e6).toFixed(a >= 1e7 ? 0 : 1) + "M" : a >= 1e4 ? (v / 1e3).toFixed(a >= 1e5 ? 0 : 1) + "k" : String(Math.round(v * 100) / 100); }
  function nice(lo, hi) {                                   // axis range and step with round numbers
    if (lo === hi) { hi = lo + 1; lo = lo > 0 ? 0 : lo - 1; }
    var span = hi - lo, raw = span / 5, mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), n = raw / mag;
    var step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
    return { lo: Math.floor(lo / step) * step, hi: Math.ceil(hi / step) * step, step: step };
  }
  function cut(s, n) { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  function T(x, y, s, o) {
    o = o || {};
    return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" fill="' + o.c + '" font-size="' + (o.size || 12) + '"' + (o.anchor ? ' text-anchor="' + o.anchor + '"' : "") +
      (o.bold ? ' font-weight="600"' : "") + (o.rot ? ' transform="rotate(' + o.rot + " " + x.toFixed(1) + " " + y.toFixed(1) + ')"' : "") + ">" + esc(s) + "</text>";
  }

  /* ------------------------------------------------------------ chart → SVG text */
  function chartSvg(m, th) {
    var P = PAL[th || theme()] || PAL.light, W = 600, H = 340, font = "Inter, 'IBM Plex Sans Thai', 'Segoe UI', Arial, sans-serif";
    var series = (m.series || []).filter(function (s) { return s && s.values && s.values.length; });
    var out = [], legend = m.chart === "pie" ? [] : series.length > 1 ? series.map(function (s, i) { return [s.name || "Series " + (i + 1), P.s[i % 6]]; }) : [];
    var top = 34 + (legend.length ? 20 : 0), left = 58, right = 18, bottom = 52;
    out.push('<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="' + P.bg + '"/>');
    if (m.title) out.push(T(W / 2, 22, cut(m.title, 70), { c: P.fg, size: 15, anchor: "middle", bold: true }));
    var lx = left;
    legend.forEach(function (l) { out.push('<rect x="' + lx + '" y="' + (top - 26) + '" width="12" height="12" rx="2" fill="' + l[1] + '"/>' + T(lx + 16, top - 16, cut(l[0], 22), { c: P.fg })); lx += 30 + Math.min(22, l[0].length) * 7; });
    if (m.chart === "pie") {
      var vals = (series[0] || { values: [] }).values, tot = vals.reduce(function (a, b) { return a + Math.max(0, b); }, 0) || 1;
      var cx = 190, cy = (H + top) / 2 - 4, r = Math.min(120, (H - top - 20) / 2), a0 = -Math.PI / 2;
      vals.forEach(function (v, i) {
        var a1 = a0 + Math.max(0, v) / tot * Math.PI * 2, big = a1 - a0 > Math.PI ? 1 : 0, col = P.s[i % 6];
        if (vals.length === 1 || Math.max(0, v) >= tot) out.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + col + '"/>');
        else if (v > 0) out.push('<path d="M' + cx + " " + cy + " L" + (cx + r * Math.cos(a0)).toFixed(2) + " " + (cy + r * Math.sin(a0)).toFixed(2) + " A" + r + " " + r + " 0 " + big + " 1 " + (cx + r * Math.cos(a1)).toFixed(2) + " " + (cy + r * Math.sin(a1)).toFixed(2) + ' Z" fill="' + col + '" stroke="' + P.bg + '" stroke-width="2"/>');
        a0 = a1;
        var ly = top + 6 + i * 22;
        out.push('<rect x="350" y="' + ly + '" width="13" height="13" rx="2" fill="' + col + '"/>' + T(370, ly + 11, cut((m.labels || [])[i], 24) + " — " + fmt(v) + (m.unit ? " " + m.unit : "") + " (" + Math.round(Math.max(0, v) / tot * 100) + "%)", { c: P.fg }));
      });
    } else {
      var all = [], xs = [];
      series.forEach(function (s) { s.values.forEach(function (v) { if (m.chart === "scatter") { xs.push(v[0]); all.push(v[1]); } else all.push(v); }); });
      var yr = nice(Math.min(0, Math.min.apply(null, all.concat([0]))), Math.max.apply(null, all.concat([0]))), labels = m.labels || [];
      var pw = W - left - right, ph = H - top - bottom, Y = function (v) { return top + ph - (v - yr.lo) / (yr.hi - yr.lo) * ph; };
      for (var t = yr.lo; t <= yr.hi + yr.step / 2; t += yr.step) {
        out.push('<line x1="' + left + '" x2="' + (W - right) + '" y1="' + Y(t).toFixed(1) + '" y2="' + Y(t).toFixed(1) + '" stroke="' + P.grid + '" stroke-width="1"/>' + T(left - 6, Y(t) + 4, fmt(t), { c: P.mute, size: 11, anchor: "end" }));
      }
      out.push('<line x1="' + left + '" x2="' + left + '" y1="' + top + '" y2="' + (top + ph) + '" stroke="' + P.axis + '"/><line x1="' + left + '" x2="' + (W - right) + '" y1="' + Y(Math.max(yr.lo, 0)).toFixed(1) + '" y2="' + Y(Math.max(yr.lo, 0)).toFixed(1) + '" stroke="' + P.axis + '"/>');
      if (m.chart === "scatter") {
        var xr = nice(Math.min.apply(null, xs), Math.max.apply(null, xs)), X = function (v) { return left + (v - xr.lo) / (xr.hi - xr.lo) * pw; };
        for (var u = xr.lo; u <= xr.hi + xr.step / 2; u += xr.step) out.push('<line x1="' + X(u).toFixed(1) + '" x2="' + X(u).toFixed(1) + '" y1="' + top + '" y2="' + (top + ph) + '" stroke="' + P.grid + '" stroke-dasharray="2 3"/>' + T(X(u), top + ph + 16, fmt(u), { c: P.mute, size: 11, anchor: "middle" }));
        series.forEach(function (s, si) { s.values.forEach(function (p) { out.push('<circle cx="' + X(p[0]).toFixed(1) + '" cy="' + Y(p[1]).toFixed(1) + '" r="4.5" fill="' + P.s[si % 6] + '" fill-opacity="0.85"/>'); }); });
      } else {
        var n = labels.length || 1, band = pw / n, rot = n > 8 || labels.some(function (l) { return String(l).length * 6.5 > band; });
        labels.forEach(function (l, i) { out.push(T(left + band * (i + 0.5), top + ph + 16, cut(l, rot ? 14 : 18), { c: P.mute, size: 11, anchor: rot ? "end" : "middle", rot: rot ? -30 : 0 })); });
        if (m.chart === "bar") {
          var k = series.length || 1, bw = Math.min(46, band * 0.8 / k);
          series.forEach(function (s, si) {
            s.values.forEach(function (v, i) {
              var x = left + band * i + (band - bw * k) / 2 + bw * si, y0 = Y(Math.max(yr.lo, 0)), y1 = Y(v);
              out.push('<rect x="' + x.toFixed(1) + '" y="' + Math.min(y0, y1).toFixed(1) + '" width="' + Math.max(1, bw - 2).toFixed(1) + '" height="' + Math.abs(y0 - y1).toFixed(1) + '" rx="2" fill="' + P.s[si % 6] + '"/>');
            });
          });
        } else {
          series.forEach(function (s, si) {
            var pts = s.values.map(function (v, i) { return (left + band * (i + 0.5)).toFixed(1) + "," + Y(v).toFixed(1); });
            out.push('<polyline points="' + pts.join(" ") + '" fill="none" stroke="' + P.s[si % 6] + '" stroke-width="2.5" stroke-linejoin="round"/>');
            pts.forEach(function (p) { var c = p.split(","); out.push('<circle cx="' + c[0] + '" cy="' + c[1] + '" r="3.5" fill="' + P.s[si % 6] + '"/>'); });
          });
        }
      }
      if (m.yAxis) out.push(T(14, top + ph / 2, cut(m.yAxis + (m.unit ? " (" + m.unit + ")" : ""), 40), { c: P.fg, size: 12, anchor: "middle", rot: -90 }));
      if (m.xAxis) out.push(T(left + pw / 2, H - 6, cut(m.xAxis, 60), { c: P.fg, size: 12, anchor: "middle" }));
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '" font-family="' + esc(font) + '" role="img">' + out.join("") + "</svg>";
  }
  function chartSummary(m) {
    var kind = { bar: "Bar chart", line: "Line graph", pie: "Pie chart", scatter: "Scatter plot" }[m.chart] || "Chart";
    var s = kind + (m.title ? ": " + m.title : "") + ". ";
    if (m.xAxis || m.yAxis) s += (m.xAxis ? "Horizontal axis: " + m.xAxis + ". " : "") + (m.yAxis ? "Vertical axis: " + m.yAxis + (m.unit ? " (" + m.unit + ")" : "") + ". " : "");
    (m.series || []).forEach(function (se) {
      s += (se.name ? se.name + ": " : "") + (m.chart === "scatter" ? se.values.map(function (p) { return "(" + p[0] + ", " + p[1] + ")"; }) : se.values.map(function (v, i) { return ((m.labels || [])[i] || "") + " " + v; })).join(", ") + ". ";
    });
    return s.length > 900 ? s.slice(0, 897) + "…" : s;
  }
  function chartData(m) {                                    // the numbers as a table (screen readers, copying, checking the AI)
    if (m.chart === "scatter") return { header: ["", "x", "y"], rows: [].concat.apply([], (m.series || []).map(function (s) { return s.values.map(function (p) { return [s.name || "", p[0], p[1]]; }); })) };
    return { header: [m.xAxis || ""].concat((m.series || []).map(function (s, i) { return s.name || (m.series.length > 1 ? "Series " + (i + 1) : m.yAxis || "Value"); })),
      rows: (m.labels || []).map(function (l, i) { return [l].concat((m.series || []).map(function (s) { return s.values[i]; })); }) };
  }
  function tableHtml(t, cls) {
    return '<div class="ddm-scroll"><table class="' + (cls || "ddm-tbl") + '">' + (t.header && t.header.length ? "<thead><tr>" + t.header.map(function (h) { return '<th scope="col">' + esc(h) + "</th>"; }).join("") + "</tr></thead>" : "") +
      "<tbody>" + (t.rows || []).map(function (r) { return "<tr>" + r.map(function (c, i) { return i === 0 && t.header && t.header.length ? '<th scope="row">' + esc(c) + "</th>" : "<td>" + esc(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
  }

  /* ------------------------------------------------------------ one list of media → HTML */
  function html(list, o) {
    o = o || {};
    var L = o.L || function (en) { return en; }, th = o.pdf ? "light" : o.theme || theme();
    return (list || []).map(function (m) {
      if (!m || !m.type) return "";
      var cap = m.caption ? '<figcaption>' + esc(m.caption) + "</figcaption>" : "";
      if (m.type === "table") return '<figure class="ddm ddm-table">' + (m.caption ? "<figcaption>" + esc(m.caption) + "</figcaption>" : "") + tableHtml(m, o.pdf ? "ap-tbl" : "ddm-tbl") + "</figure>";
      if (m.type === "chart") {
        var sum = chartSummary(m);
        return '<figure class="ddm ddm-chart">' + svgImg(chartSvg(m, th), sum) + cap +
          (o.pdf ? "" : '<details class="ddm-data"><summary>' + esc(L("Data", "ข้อมูล")) + "</summary>" + tableHtml(chartData(m)) + "</details>") + "</figure>";
      }
            var box = o.pdf ? "ddm-pbox" : "ddm-paper";                // html2canvas drops images inside rounded boxes: plain box in PDFs
      if (m.type === "diagram") return '<figure class="ddm ddm-diagram"><div class="' + box + '">'  + (m.svg ? svgImg(m.svg, m.alt || "") : "") + "</div>" + cap + "</figure>";
      if (m.type === "image") {
        var src = m.data || "";
        if (!src && !m.src) return '<figure class="ddm ddm-missing"><div class="ddm-ph"><b>' + esc(L("Picture not attached yet", "ยังไม่ได้แนบรูป")) + "</b> " + esc(m.file || "") +
          (o.staff && m.imagePrompt ? '<small><b>' + esc(L("Image prompt", "คำสั่งสร้างภาพ")) + ":</b> " + esc(m.imagePrompt) + "</small>" : "") + "<small>" + esc(m.alt || "") + "</small></div>" + cap + "</figure>";
        return '<figure class="ddm ddm-image"><div class="' + box + '"><img class="ddm-img"' + (src ? ' src="' + esc(src) + '"' : ' data-ddm-src="' + esc(m.src) + '"') + ' alt="' + esc(m.alt || "") + '"></div>' + cap +
          (o.staff && m.imagePrompt ? '<details class="ddm-data"><summary>' + esc(L("Image prompt", "คำสั่งสร้างภาพ")) + "</summary><p>" + esc(m.imagePrompt) + "</p></details>" : "") + "</figure>";
      }
      return "";
    }).join("");
  }
  var cache = {};
  function hydrate(root, fetcher) {                          // fill <img data-ddm-src> from the access-checked route
    Array.prototype.slice.call((root || document).querySelectorAll("img[data-ddm-src]")).forEach(function (im) {
      var n = im.getAttribute("data-ddm-src");
      im.removeAttribute("data-ddm-src");
      (cache[n] = cache[n] || fetcher(n)).then(function (d) { if (d) im.src = d; }).catch(function () { delete cache[n]; im.classList.add("ddm-broken"); });
    });
  }
  function fetcher(api) { return function (n) { return api("GET", "exam/media?f=" + encodeURIComponent(n)).then(function (d) { return d.data; }); }; }

  window.DDMedia = { html: html, chartSvg: chartSvg, chartSummary: chartSummary, hydrate: hydrate, fetcher: fetcher, theme: theme, svgImg: svgImg, esc: esc };
})();
