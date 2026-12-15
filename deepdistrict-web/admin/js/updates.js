/* ==========================================================================
   Update log (admin): every release with its full version number, the date and time it was made (Bangkok time)
   and what changed — read from CHANGELOG.md on the server. Versions: "6.5 r55" = a release with new features;
   "6.5 r55.1", "6.5 r55.2" … = small fixes on top of it.
   ========================================================================== */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc;
  function md(t) {   // the few marks the changelog uses: **bold**, `code`
    return esc(t).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "<code>$1</code>");
  }
  function fill(d, term) {
    var el = document.querySelector("[data-updates]"); if (!el) return;
    term = (term || "").toLowerCase();
    var list = (d.releases || []).filter(function (r) { return !term || (r.version + " " + r.when + " " + r.items.join(" ")).toLowerCase().indexOf(term) !== -1; });
    el.innerHTML = list.length ? list.map(function (r, i) {
      var minor = /r\d+\.\d+/.test(r.version);
      return '<article class="box upd' + (minor ? " upd--minor" : "") + '"' + (i === 0 && !term ? ' data-open' : "") + '><header class="upd__head"><h2>' + L("Release ", "รุ่นที่ ") + esc((r.version.match(/r([\d.]+)/) || [, r.version])[1]) + ' <small class="muted">v' + esc(r.version) + "</small>" +
        (r.version === d.version ? ' <span class="badge badge--done">' + L("installed", "ใช้อยู่") + "</span>" : "") +
        (minor ? ' <span class="badge">' + L("minor update", "อัปเดตย่อย") + "</span>" : "") + "</h2>" +
        '<p class="muted">🕒 ' + esc(r.when || "–") + (r.note ? " · " + esc(r.note) : "") + "</p></header>" +
        (r.items.length ? "<ul>" + r.items.map(function (t) { return "<li>" + md(t) + "</li>"; }).join("") + "</ul>" : "") + "</article>";
    }).join("") : A.empty("Nothing matches.", "ไม่พบรายการ");
  }
  A.pages.updates = function () {
    if (!A.isAdmin()) return A.pages.dashboard(new URLSearchParams());
    var cache = null;
    /* "6.5 r55.2" → "Release 55.2 (v6.5 r55.2)" — always the full number */
    function relName(v) { var m = /r([\d.]+)$/.exec(v || ""); return v ? (m ? L("Release ", "รุ่นที่ ") + m[1] + " (v" + v + ")" : "v" + v) : ""; }
    A.api("GET", "changelog").then(function (d) {
      cache = d;
      var v = document.querySelector("[data-upd-ver]"); if (v) v.textContent = relName(d.version);
      var n = document.querySelector("[data-upd-n]"); if (n) n.textContent = (d.releases || []).length;
      fill(d, "");
      var s = document.querySelector("[data-upd-search]");
      if (s) s.addEventListener("input", function () { fill(cache, s.value); });
    }).catch(function (e) { var el = document.querySelector("[data-updates]"); if (el) el.innerHTML = '<p class="alert">' + esc(e.message) + "</p>"; });
    return {
      title: L("Update log", "บันทึกการอัปเดต"),
      html: '<section class="box upd-top"><p>' + L("Installed version: ", "เวอร์ชันที่ใช้อยู่: ") + '<b data-upd-ver>' + esc(relName(A.appVersion || "")) + "</b> · " +
        L("releases: ", "จำนวนการอัปเดต: ") + "<b data-upd-n>…</b></p>" +
        '<p class="muted">' + L("Release 55 = an update with new features · Release 55.1, 55.2 … = minor updates on top of it. Times are Bangkok time.",
          "รุ่นที่ 55 = อัปเดตที่มีความสามารถใหม่ · รุ่นที่ 55.1, 55.2 … = อัปเดตย่อยต่อจากนั้น · เวลาเป็นเวลาไทย") + "</p>" +
        '<input type="search" data-upd-search placeholder="' + esc(L("Search the updates…", "ค้นหาในบันทึกการอัปเดต…")) + '" aria-label="' + esc(L("Search", "ค้นหา")) + '"></section>' +
        '<div data-updates><p class="muted">' + L("Loading…", "กำลังโหลด…") + "</p></div>"
    };
  };
})();
