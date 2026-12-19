/* DeepDistrict back office — Raw data & backups (admin).
   Everything on this page only READS the records: see where the data is, look at any raw record, run a health
   check, make an extra backup copy and download copies. Nothing here changes, moves or deletes a record. */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc;
  var COLS = [["users", "People", "บุคคล"], ["enrolments", "Enrolments", "การลงทะเบียน"], ["sessions", "Lessons", "คาบเรียน"], ["payments", "Payments", "การชำระเงิน"], ["requests", "Requests", "คำขอ"]];
  function kb(n) { return n > 1048576 ? A.num(n / 1048576, 1) + " MB" : A.num(n / 1024, 0) + " KB"; }

  function summary(col, r) {
    if (col === "users") return (r.name || "") + " · " + A.roleName(r.role) + (r.phone ? " · " + r.phone : "");
    if (col === "enrolments") return A.enrolmentLabel(r) + " · " + A.num(r.hours) + L(" h", " ชม.") + " · " + (A.enrStatusName ? A.enrStatusName(r.status) : r.status);
    if (col === "sessions") { var e = A.byId("enrolments", r.enrolmentId); return A.fmtDate(r.date) + " " + (r.start || "") + " · " + A.num(r.hours) + L(" h", " ชม.") + " · " + A.statusName(r.status) + " · " + (e ? A.enrolmentLabel(e) : "?"); }
    if (col === "payments") { var e2 = A.byId("enrolments", r.enrolmentId); return (r.ref || "") + " · " + A.fmtDate(r.date) + " · " + A.money(r.amount) + " · " + (e2 ? A.enrolmentLabel(e2) : "?"); }
    return (r.type || r.kind || "") + " · " + (r.status || "") + " · " + (r.createdAt || "").slice(0, 10);
  }

  /* health check: finds records that point to something missing — it only reports, it fixes nothing */
  A.dataHealth = function () {
    var out = [], has = function (c, id) { return !!A.byId(c, id); };
    var e1 = A.db.enrolments.filter(function (e) { return !has("users", e.studentId); });
    var s1 = A.db.sessions.filter(function (s) { return !has("enrolments", s.enrolmentId); });
    var p1 = A.db.payments.filter(function (p) { return !has("enrolments", p.enrolmentId); });
    var s2 = A.db.sessions.filter(function (s) { return s.status !== "cancelled" && s.status !== "rescheduled" && !s.date; });
    var over = A.db.enrolments.filter(function (e) { var st = A.stats(e); return (+e.hours || 0) > 0 && st.used - (+e.hours || 0) > 0.001; });
    var dup = {}, d1 = [];
    A.db.sessions.forEach(function (s) { if (s.status === "cancelled" || s.status === "rescheduled") return; var k = s.enrolmentId + "|" + s.date + "|" + s.start; if (dup[k]) d1.push(s); dup[k] = 1; });
    var noFee = A.db.enrolments.filter(function (e) { return e.status === "active" && !(+e.fee > 0) && !e.feeTBD; });
    out.push([!e1.length, L("Every enrolment belongs to a learner", "ทุกการลงทะเบียนมีนักเรียน"), e1.map(function (e) { return e.id; })]);
    out.push([!s1.length, L("Every lesson belongs to an enrolment", "ทุกคาบเรียนมีการลงทะเบียน"), s1.map(function (s) { return s.id + " " + s.date; })]);
    out.push([!p1.length, L("Every payment belongs to an enrolment", "ทุกการชำระเงินมีการลงทะเบียน"), p1.map(function (p) { return (p.ref || p.id); })]);
    out.push([!s2.length, L("Every lesson has a date", "ทุกคาบเรียนมีวันที่"), s2.map(function (s) { return s.id; })]);
    out.push([!d1.length, L("No lesson is entered twice (same course, date and time)", "ไม่มีคาบซ้ำ (คอร์ส วัน เวลาเดียวกัน)"), d1.map(function (s) { var e = A.byId("enrolments", s.enrolmentId); return (e ? A.enrolmentLabel(e) : s.enrolmentId) + " · " + s.date + " " + (s.start || ""); })]);
    out.push([!over.length, L("No course has taught more hours than it sold", "ไม่มีคอร์สที่สอนเกินชั่วโมงที่ซื้อ"), over.map(function (e) { return A.enrolmentLabel(e); })]);
    out.push([!noFee.length, L("Every active course has a fee", "ทุกคอร์สที่กำลังเรียนมีค่าเรียน"), noFee.map(function (e) { return A.enrolmentLabel(e); })]);
    return out;
  };

  A.pages.rawdata = function (q) {
    if (!A.isAdmin()) return A.pages.dashboard(new URLSearchParams());
    var view = q.get("v") || "overview", col = q.get("col") || "users", term = (q.get("q") || "").toLowerCase();
    if (!COLS.some(function (c) { return c[0] === col; })) col = "users";
    var VIEWS = [["overview", "Overview", "ภาพรวม"], ["backups", "Backups", "สำรองข้อมูล"], ["records", "Raw records", "ข้อมูลดิบ"]];
    var tabs = '<nav class="tabs rd-tabs">' + VIEWS.map(function (v) { return '<a class="tab' + (v[0] === view ? " is-on" : "") + '" href="#/rawdata?v=' + v[0] + '">' + esc(L(v[1], v[2])) + "</a>"; }).join("") + "</nav>";
    var html = tabs, health = A.dataHealth(), bad = health.filter(function (h) { return !h[0]; });

    if (view === "overview") {
      html += '<div class="rd-cards">' + COLS.slice(0, 4).map(function (c) { return '<div class="rd-card"><b>' + A.db[c[0]].length + "</b><span>" + esc(L(c[1], c[2])) + "</span></div>"; }).join("") +
        '<div class="rd-card ' + (bad.length ? "is-warn" : "is-ok") + '"><b>' + (bad.length ? "⚠ " + bad.length : "✓") + "</b><span>" + (bad.length ? L("to check", "ต้องตรวจ") : L("data healthy", "ข้อมูลปกติ")) + "</span></div></div>" +
        '<section class="box"><header><h2>' + L("Health check", "ตรวจสุขภาพข้อมูล") + '</h2></header><ul class="rd-health">' + health.map(function (h) {
          return '<li class="' + (h[0] ? "pos" : "warn") + '"><span>' + (h[0] ? "✓" : "⚠") + "</span><div>" + esc(h[1]) + (h[0] ? "" : "<small>" + h[2].length + " · " + h[2].slice(0, 2).map(esc).join(" · ") + (h[2].length > 2 ? " …" : "") + "</small>") + "</div></li>";
        }).join("") + "</ul>" + (bad.length ? '<p class="muted rd-hint">' + L("Report only — correct these on the normal pages.", "เป็นรายงานเท่านั้น — แก้ไขที่หน้าปกติ") + "</p>" : "") + "</section>" +
        '<section class="box"><header><h2>' + L("Where the data is", "ข้อมูลเก็บที่ไหน") + '</h2></header><div data-rd-info><p class="muted">' + L("Loading…", "กำลังโหลด…") + "</p></div></section>";
    } else if (view === "backups") {
      html += '<section class="box rd-backup"><div class="rd-backup__main"><div><h2>' + L("Make a backup copy", "สำรองข้อมูล") + "</h2><p class=\"muted\">" +
        L("A copy is made every day by itself. Press before big changes; download one to USB or cloud every week.", "ระบบสำรองให้ทุกวัน กดสำรองก่อนแก้ไขจำนวนมาก และดาวน์โหลดเก็บใน USB หรือคลาวด์ทุกสัปดาห์") + "</p></div>" +
        '<button class="btn btn--primary" data-rd="now">' + L("Back up now", "สำรองเดี๋ยวนี้") + "</button></div>" +
        '<div class="rd-dl"><span class="muted">' + L("Download:", "ดาวน์โหลด:") + '</span><a class="btn btn--sm" href="../api/rawdata/db" download>' + L("Database .db", "ฐานข้อมูล .db") + "</a>" +
        '<button class="btn btn--sm" data-act="backup">' + L("All data .json", "ข้อมูลทั้งหมด .json") + "</button>" +
        '<a class="btn btn--sm btn--primary" href="../api/rawdata/xlsx" download>📊 ' + L("Excel file .xlsx", "ไฟล์ Excel .xlsx") + "</a>" +
        '<button class="btn btn--sm" data-rd="csvall">' + L("Spreadsheets .csv", "ตาราง .csv") + "</button></div>" +
        '<p class="muted rd-auto">' + L("Automatic: a checked copy every 10 minutes when something changed, and every day a .db + Excel + .json copy (30 days, plus the 1st of every month).", "อัตโนมัติ: สำเนาที่ตรวจแล้วทุก 10 นาทีเมื่อมีการเปลี่ยนแปลง และทุกวันได้ไฟล์ .db + Excel + .json (เก็บ 30 วัน และวันที่ 1 ของทุกเดือน)") + "</p></section>" +
        '<section class="box rd-cloud"><header><h2>☁ ' + L("Upload automatically (Google Drive / OneDrive)", "อัปโหลดอัตโนมัติ (Google Drive / OneDrive)") + '</h2></header><div data-rd-cloud><p class="muted">' + L("Loading…", "กำลังโหลด…") + "</p></div></section>" +
        '<section class="box"><header><h2>' + L("Copies on this computer", "สำเนาในเครื่องนี้") + '</h2></header><div data-rd-backups><p class="muted">' + L("Loading…", "กำลังโหลด…") + "</p></div></section>";
    } else {
      var list = A.db[col].filter(function (r) { return !term || JSON.stringify(r).toLowerCase().indexOf(term) !== -1 || summary(col, r).toLowerCase().indexOf(term) !== -1; })
        .sort(function (a, b) { return String(b.updatedAt || b.createdAt || b.date || "").localeCompare(String(a.updatedAt || a.createdAt || a.date || "")); });
      html += '<section class="box"><div class="rd-bar"><div class="seg">' + COLS.map(function (c) { return '<a class="seg__b' + (c[0] === col ? " is-on" : "") + '" href="#/rawdata?v=records&col=' + c[0] + '">' + esc(L(c[1], c[2])) + " <small>" + A.db[c[0]].length + "</small></a>"; }).join("") + "</div>" +
        '<form class="rd-search" data-filters><input type="hidden" name="v" value="records"><input type="hidden" name="col" value="' + col + '"><input type="search" name="q" value="' + esc(q.get("q") || "") + '" placeholder="' + esc(L("Search any field…", "ค้นหาทุกช่อง…")) + '"><button type="button" class="btn btn--sm" data-rd="csv" data-col="' + col + '">CSV</button></form></div>' +
        '<p class="muted rd-hint">' + list.length + L(" records · newest first · tap to see all fields", " รายการ · ล่าสุดก่อน · แตะเพื่อดูทุกช่อง") + "</p>" +
        '<div class="rd-list">' + list.slice(0, 300).map(function (r) {
          return '<details class="rd-rec"><summary><span>' + esc(summary(col, r)) + "</span><code>" + esc(r.id) + "</code></summary><pre>" + esc(JSON.stringify(r, null, 2)) + "</pre></details>";
        }).join("") + (list.length > 300 ? '<p class="muted">' + L("First 300 shown — search to narrow down.", "แสดง 300 รายการแรก — ค้นหาเพื่อกรอง") + "</p>" : "") + "</div></section>";
    }
    html += '<p class="muted rd-foot">🔒 ' + L("View only — nothing on this page changes a record.", "ดูอย่างเดียว — หน้านี้ไม่แก้ไขข้อมูลใด ๆ") + ' · <a href="#/data">' + L("Remove & restore records", "นำออก / กู้คืนรายการ") + "</a></p>";
    return { title: L("Raw data & backups", "ข้อมูลดิบและการสำรอง"), html: html, after: after };
  };

  function flat(r) {
    var o = {};
    Object.keys(r).forEach(function (k) { var v = r[k]; o[k] = v != null && typeof v === "object" ? JSON.stringify(v) : v; });
    return o;
  }
  function csvOf(col) {
    var rows = A.db[col].map(flat), keys = [];
    rows.forEach(function (r) { Object.keys(r).forEach(function (k) { if (keys.indexOf(k) === -1) keys.push(k); }); });
    return A.csv([keys].concat(rows.map(function (r) { return keys.map(function (k) { return r[k]; }); })));
  }

  function loadInfo() {
    var box = document.querySelector("[data-rd-info]"), bk = document.querySelector("[data-rd-backups]");
    if (!box && !bk) return;
    A.api("GET", "rawdata/backups").then(function (d) {
      var i = d.info;
      if (box) box.innerHTML = '<dl class="rd-kv"><div><dt>' + L("Database file", "ไฟล์ฐานข้อมูล") + "</dt><dd><code>" + esc(i.db) + "</code> · " + kb(i.dbSize) + "</dd></div>" +
        "<div><dt>" + L("Together with", "คู่กับไฟล์") + "</dt><dd><code>deepdistrict.db-wal</code>, <code>deepdistrict.db-shm</code> " + L("(keep all three together; copy the whole data folder)", "(ต้องอยู่ด้วยกันทั้งสามไฟล์ ให้คัดลอกทั้งโฟลเดอร์ data)") + "</dd></div>" +
        "<div><dt>" + L("Daily copies", "สำเนารายวัน") + "</dt><dd><code>" + esc(i.backupDir) + "</code></dd></div>" +
        "<div><dt>" + L("Safe copies (outside the website folder)", "สำเนานอกโฟลเดอร์เว็บไซต์") + "</dt><dd><code>" + esc(i.safeDir) + "</code></dd></div>" +
        "<div><dt>" + L("Last change", "แก้ไขล่าสุด") + "</dt><dd>" + esc(String(i.lastChange).slice(0, 16).replace("T", " ")) + "</dd></div></dl>" +
        A.table([L("Kind", "ประเภท"), L("In use", "ใช้งาน"), L("Archived (kept)", "เก็บถาวร")], COLS.map(function (c) { return { cells: [esc(L(c[1], c[2])), String(i.counts[c[0]] || 0), String(i.archived[c[0]] || 0)] }; }));
      if (bk) bk.innerHTML = d.items.length ? A.table([L("File", "ไฟล์"), L("Folder", "โฟลเดอร์"), L("Made", "เวลา"), L("Size", "ขนาด"), ""], d.items.slice(0, 40).map(function (x) {
          return { cells: ["<code>" + esc(x.name) + "</code>", "<small>" + esc(x.where) + "</small>", esc(x.at.replace("T", " ")), kb(x.size), '<a class="btn btn--xs" href="../api/rawdata/backup-file?name=' + encodeURIComponent(x.name) + '" download>⬇</a>'] };
        })) : '<p class="muted">' + L("No copies yet.", "ยังไม่มีสำเนา") + "</p>";
    }).catch(function (e) { (box || bk).innerHTML = '<p class="neg">' + esc(e.message) + "</p>"; });
  }

  function loadCloud() {
    var box = document.querySelector("[data-rd-cloud]"); if (!box) return;
    A.api("GET", "rawdata/cloud").then(function (d) {
      var on = d.enabled && d.active;
      var html = on ? '<p class="rd-cloud__on">✓ ' + L("On — copies go to ", "เปิดอยู่ — สำเนาไปที่ ") + "<code>" + esc(d.active) + "</code><br><small>" +
          L("The Google Drive / OneDrive app on this computer uploads them by itself (keep it signed in).", "โปรแกรม Google Drive / OneDrive บนเครื่องนี้อัปโหลดให้เอง (ต้องลงชื่อเข้าใช้ไว้)") + "</small></p>" +
          '<button type="button" class="btn btn--sm" data-rd="cloud" data-path="">' + L("Turn off", "ปิด") + "</button>"
        : '<p class="muted">' + L("Choose your Google Drive or OneDrive folder: the newest copy (every 10 minutes) and the daily .db + Excel + .json go there, and the app uploads them to your cloud account.",
          "เลือกโฟลเดอร์ Google Drive หรือ OneDrive: สำเนาล่าสุด (ทุก 10 นาที) และไฟล์รายวัน .db + Excel + .json จะถูกคัดลอกไปที่นั่น แล้วโปรแกรมจะอัปโหลดขึ้นบัญชีคลาวด์ของคุณเอง") + "</p>";
      if (!on) html += d.candidates.length ? '<div class="rd-cloud__list">' + d.candidates.map(function (c) {
          return '<button type="button" class="btn" data-rd="cloud" data-path="' + esc(c.path) + '">' + (c.kind === "OneDrive" ? "☁ OneDrive" : "☁ Google Drive") + ' <small class="muted">' + esc(c.path) + "</small></button>";
        }).join("") + "</div>"
        : '<p class="warn-text">' + L("No Google Drive or OneDrive folder found on this computer. Install “Google Drive for desktop” (google.com/drive/download), sign in, then reload this page.",
          "ไม่พบโฟลเดอร์ Google Drive หรือ OneDrive ในเครื่องนี้ ติดตั้งโปรแกรม “Google Drive for desktop” (google.com/drive/download) ลงชื่อเข้าใช้ แล้วโหลดหน้านี้ใหม่") + "</p>";
      html += '<p class="muted"><small>🔒 ' + L("The Excel and .json copies leave out passwords and keys. The .db copy is the full database (for restoring).", "ไฟล์ Excel และ .json ไม่มีรหัสผ่านและกุญแจ ส่วนไฟล์ .db คือฐานข้อมูลเต็ม (ใช้กู้คืน)") + "</small></p>";
      box.innerHTML = html;
    }).catch(function (e) { box.innerHTML = '<p class="neg">' + esc(e.message) + "</p>"; });
  }

  function after() {
    loadInfo(); loadCloud();
    var root = document.querySelector(".rd-tabs"); root = root && root.closest("main, .page, body");
    if (!root || root._rd) return; root._rd = true;
    root.addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-rd]"); if (!b) return;
      var k = b.getAttribute("data-rd");
      if (k === "now") {
        b.disabled = true;
        A.api("POST", "rawdata/backup-now").then(function (d) { A.toast(L("Backup copy made: ", "สำรองแล้ว: ") + d.name); loadInfo(); })
          .catch(function (e) { A.toast(e.message, "err"); }).then(function () { b.disabled = false; });
      } else if (k === "cloud") {
        b.disabled = true;
        A.api("POST", "rawdata/cloud", { path: b.getAttribute("data-path") || "" }).then(function (d) {
          A.toast(d.folder ? L("Automatic upload on · " + d.copied + " file(s) copied", "เปิดอัปโหลดอัตโนมัติแล้ว · คัดลอก " + d.copied + " ไฟล์") : L("Automatic upload off", "ปิดอัปโหลดอัตโนมัติแล้ว"));
          loadCloud(); loadInfo();
        }).catch(function (e) { A.toast(e.message, "err"); b.disabled = false; });
      } else if (k === "csv") {
        var c = b.getAttribute("data-col"); A.download("deepdistrict-" + c + "-" + A.today() + ".csv", csvOf(c), "text/csv;charset=utf-8");
      } else if (k === "csvall") {
        COLS.forEach(function (c, i) { setTimeout(function () { A.download("deepdistrict-" + c[0] + "-" + A.today() + ".csv", csvOf(c[0]), "text/csv;charset=utf-8"); }, i * 400); });
      }
    });
  }
})();
