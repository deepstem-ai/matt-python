/* ==========================================================================
   Update log (admin): every release with its full version number, the date and time it was made (Bangkok time)
   and what changed — read from CHANGELOG.md on the server. Versions: "6.5 r55" = a release with new features;
   "6.5 r55.1", "6.5 r55.2" … = small fixes on top of it.
   Since r71: release-notes layout — a summary card, filters, a timeline grouped by month, and each release
   folded to its headlines with "show all changes".
   ========================================================================== */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc;
  var MON = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
  var MON_TH = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
  var MON_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var SHOW = 3;                                   // headlines shown before "show all"

  function md(t) {   // the few marks the changelog uses: **bold**, `code`
    return esc(t).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "<code>$1</code>").replace(/(^|[\s(])\*([^*\s][^*]*?)\*(?=[\s).,;:]|$)/g, "$1<i>$2</i>");
  }
  function when(r) {  // "16 Dec 2026, 09:02 (Bangkok)" → {y, m, d, time}
    var m = /(\d{1,2}) (\w{3}) (\d{4})(?:, (\d{1,2}:\d{2}))?/.exec(r.when || "");
    return m ? { y: +m[3], m: MON[m[2]] != null ? MON[m[2]] : 0, d: +m[1], time: m[4] || "" } : null;
  }
  function day(w) { return w ? (A.lang === "th" ? w.d + " " + MON_TH[w.m].slice(0, 3) + ". " + (w.y + 543) : w.d + " " + MON_EN[w.m].slice(0, 3) + " " + w.y) : "–"; }
  function month(w) { return w ? (A.lang === "th" ? MON_TH[w.m] + " " + (w.y + 543) : MON_EN[w.m] + " " + w.y) : L("Earlier", "ก่อนหน้านี้"); }
  function num(v) { return (/r([\d.]+)/.exec(v || "") || [, v])[1]; }
  function isMinor(v) { return /r\d+\.\d+/.test(v || ""); }
  // "**Course menu in LINE.** The festival …" → headline "Course menu in LINE" + the rest
  function split(t) {
    var m = /^\*\*([^*]+?)\*\*[.:]?\s*(.*)$/.exec(t);
    return m ? { h: m[1].replace(/[.:]$/, ""), rest: m[2] } : { h: "", rest: t };
  }
  function item(t) {
    var p = split(t);
    return '<li class="rl__item">' + (p.h ? '<span class="rl__lead">' + md(p.h) + "</span>" : "") + (p.rest ? '<span class="rl__text">' + md(p.rest) + "</span>" : "") + "</li>";
  }
  function release(r, installed, open) {
    var w = when(r), minor = isMinor(r.version), more = r.items.length > SHOW;
    return '<article class="rl' + (minor ? " rl--minor" : "") + (r.version === installed ? " rl--now" : "") + '" id="rel-' + esc(num(r.version)) + '">' +
      '<div class="rl__rail"><span class="rl__dot"></span></div>' +
      '<div class="rl__card"><header class="rl__head">' +
        '<div class="rl__title"><span class="rl__ver">' + esc(num(r.version)) + "</span>" +
          "<div><h3>" + (minor ? L("Fix release ", "อัปเดตย่อย ") : L("Release ", "รุ่นที่ ")) + esc(num(r.version)) + "</h3>" +
          '<p class="rl__meta">v' + esc(r.version) + " · " + esc(day(w)) + (w && w.time ? " · " + esc(w.time) + L(" (Bangkok)", " น.") : "") + (r.note ? " · " + esc(r.note) : "") + "</p></div></div>" +
        '<div class="rl__tags">' + (r.version === installed ? '<span class="rl__tag rl__tag--now">● ' + L("Installed", "ใช้อยู่") + "</span>" : "") +
          '<span class="rl__tag">' + (minor ? L("Minor", "ย่อย") : L("Features", "ความสามารถใหม่")) + "</span>" +
          '<span class="rl__tag rl__tag--n">' + r.items.length + L(" changes", " รายการ") + "</span></div></header>" +
        (r.items.length ? '<ul class="rl__list">' + r.items.slice(0, SHOW).map(item).join("") + "</ul>" +
          (more ? '<details class="rl__more"' + (open ? " open" : "") + '><summary>' + L("Show all " + r.items.length + " changes", "ดูทั้งหมด " + r.items.length + " รายการ") + '</summary><ul class="rl__list">' + r.items.slice(SHOW).map(item).join("") + "</ul></details>" : "")
          : '<p class="muted small">' + L("No details.", "ไม่มีรายละเอียด") + "</p>") +
      "</div></article>";
  }
  function fill(d, term, kind) {
    var el = document.querySelector("[data-updates]"); if (!el) return;
    term = (term || "").toLowerCase();
    var list = (d.releases || []).filter(function (r) {
      if (kind === "major" && isMinor(r.version)) return false;
      if (kind === "minor" && !isMinor(r.version)) return false;
      return !term || (r.version + " " + r.when + " " + r.items.join(" ")).toLowerCase().indexOf(term) !== -1;
    });
    if (!list.length) { el.innerHTML = A.empty("Nothing matches.", "ไม่พบรายการ"); return; }
    var html = "", last = null;
    list.forEach(function (r, i) {
      var mk = month(when(r));
      if (mk !== last) { html += (last === null ? "" : "</div></section>") + '<section class="rl-month"><h2 class="rl-month__h">' + esc(mk) + '</h2><div class="rl-month__list">'; last = mk; }
      html += release(r, d.version, !!term || (i === 0 && !kind));
    });
    el.innerHTML = html + "</div></section>";
  }
  A.pages.updates = function () {
    if (!A.isAdmin()) return A.pages.dashboard(new URLSearchParams());
    var cache = null, kind = "";
    A.api("GET", "changelog").then(function (d) {
      cache = d;
      var rel = d.releases || [], latest = rel[0], w = latest && when(latest), now = new Date();
      var thisMonth = rel.filter(function (r) { var x = when(r); return x && x.y === now.getFullYear() && x.m === now.getMonth(); }).length;
      var set = function (k, v) { var e = document.querySelector("[data-upd-" + k + "]"); if (e) e.textContent = v; };
      set("ver", L("Release ", "รุ่นที่ ") + num(d.version)); set("full", "v" + d.version);
      set("date", latest ? day(w) + (w && w.time ? " · " + w.time : "") : "–");
      set("n", rel.length); set("month", thisMonth); set("minor", rel.filter(function (r) { return isMinor(r.version); }).length);
      fill(d, "", kind);
    }).catch(function (e) { var el = document.querySelector("[data-updates]"); if (el) el.innerHTML = '<p class="alert">' + esc(e.message) + "</p>"; });
    setTimeout(function () {
      var s = document.querySelector("[data-upd-search]");
      if (s) s.addEventListener("input", function () { if (cache) fill(cache, s.value, kind); });
      var f = document.querySelector("[data-upd-filter]");
      if (f) f.addEventListener("click", function (e) {
        var b = e.target.closest("[data-k]"); if (!b) return; kind = b.getAttribute("data-k");
        Array.prototype.forEach.call(f.querySelectorAll("[data-k]"), function (x) { x.classList.toggle("is-on", x === b); });
        if (cache) fill(cache, s ? s.value : "", kind);
      });
    }, 0);
    return {
      title: L("Update log", "บันทึกการอัปเดต"),
      html: '<section class="rl-hero"><div class="rl-hero__main"><p class="rl-hero__eyebrow">' + L("Installed version", "เวอร์ชันที่ใช้อยู่") + "</p>" +
          '<h2 class="rl-hero__ver" data-upd-ver>' + esc(A.appVersion ? L("Release ", "รุ่นที่ ") + num(A.appVersion) : "…") + "</h2>" +
          '<p class="rl-hero__sub"><span data-upd-full>' + esc(A.appVersion ? "v" + A.appVersion : "") + "</span> · " + L("released ", "ออกเมื่อ ") + '<span data-upd-date>…</span></p></div>' +
        '<dl class="rl-hero__stats"><div><dt>' + L("Releases", "การอัปเดตทั้งหมด") + "</dt><dd data-upd-n>…</dd></div><div><dt>" + L("This month", "เดือนนี้") + "</dt><dd data-upd-month>…</dd></div><div><dt>" + L("Minor fixes", "อัปเดตย่อย") + "</dt><dd data-upd-minor>…</dd></div></dl></section>" +
        '<div class="rl-tools"><div class="rl-filter" data-upd-filter role="group" aria-label="' + esc(L("Show", "แสดง")) + '">' +
          '<button type="button" class="is-on" data-k="">' + L("All", "ทั้งหมด") + '</button><button type="button" data-k="major">' + L("New features", "ความสามารถใหม่") + '</button><button type="button" data-k="minor">' + L("Minor fixes", "อัปเดตย่อย") + "</button></div>" +
          '<input type="search" data-upd-search placeholder="' + esc(L("Search the updates…", "ค้นหาในบันทึกการอัปเดต…")) + '" aria-label="' + esc(L("Search", "ค้นหา")) + '"></div>' +
        '<p class="muted small rl-legend">' + L("Release 55 = an update with new features · 55.1, 55.2 … = minor updates on top of it · times are Bangkok time.",
          "รุ่นที่ 55 = อัปเดตที่มีความสามารถใหม่ · 55.1, 55.2 … = อัปเดตย่อยต่อจากนั้น · เวลาเป็นเวลาไทย") + "</p>" +
        '<div data-updates class="rl-wrap"><p class="muted">' + L("Loading…", "กำลังโหลด…") + "</p></div>"
    };
  };
})();
