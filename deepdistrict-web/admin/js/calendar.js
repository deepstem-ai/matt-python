/* ==========================================================================
   DeepDistrict back office — calendar (month / week / list) and .ics export,
   plus demo data for trying the system.
   ========================================================================== */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc;

  function visibleSessions(q) {
    var ids = A.visibleEnrolments().map(function (e) { return e.id; });
    var teacher = q.get("teacher") || "", student = q.get("student") || "";
    return A.db.sessions.filter(function (s) {
      if (ids.indexOf(s.enrolmentId) === -1) return false;
      var e = A.byId("enrolments", s.enrolmentId);
      if (teacher && (s.teacherId || e.teacherId) !== teacher) return false;
      if (student && e.studentId !== student) return false;
      return true;
    });
  }
  function teacherOf(s) { var e = s.enrolmentId && A.byId("enrolments", s.enrolmentId); return s.teacherId || (e && e.teacherId) || ""; }
  function clashIds(list) {
    var bad = {};
    var live = list.filter(function (s) { return s.status === "scheduled" || s.status === "done"; });
    live.forEach(function (a, i) { live.slice(i + 1).forEach(function (b) {
      if (a.date !== b.date || !a.start || !b.start || !teacherOf(a) || teacherOf(a) !== teacherOf(b)) return;
      var a1 = A.toMin(a.start), b1 = A.toMin(b.start);
      if (a1 < b1 + b.hours * 60 && b1 < a1 + a.hours * 60) { bad[a.id] = bad[b.id] = 1; }
    }); });
    return bad;
  }
  function chip(s, bad) {
    var e = A.byId("enrolments", s.enrolmentId), u = A.byId("users", e.studentId) || {};
    return '<button type="button" class="ev ev--' + s.status + A.markClass(s) + (bad && bad[s.id] ? " is-clash" : "") + (s.example ? " is-example" : "") + '" style="--tc:' + A.teacherColor(teacherOf(s)) + '" data-session="' + s.id + '" title="' + esc(A.describe(s) + " · " + A.statusName(s.status) + (A.markText(s) ? " · " + A.markText(s) : "")) + '">' +
      (bad && bad[s.id] ? "⚠ " : "") + (A.markIcons(s) ? '<i class="ev-mk">' + esc(A.markIcons(s)) + "</i>" : "") + "<b>" + esc(A.span(s)) + "</b> " + esc(u.nick || (u.name || "").split(" ")[0]) + ' <span>' + esc(e.courseCode) + "</span></button>";
  }

  A.pages.calendar = function (q) {
    var view = q.get("view") || (window.innerWidth < 760 ? "list" : "month");
    var cur = q.get("d") ? A.parse(q.get("d")) : new Date();
    var all = visibleSessions(q), byDate = {};
    var busy = A.isStaff() && !q.get("student") ? (A.db.busy || []).filter(function (b) { return !q.get("teacher") || b.teacherId === q.get("teacher"); }) : [];
    var bad = clashIds(all.concat(busy));
    all.forEach(function (s) { (byDate[s.date] = byDate[s.date] || []).push(s); });
    Object.keys(byDate).forEach(function (k) { byDate[k].sort(function (a, b) { return (a.start || "").localeCompare(b.start || ""); }); });
    var payDates = {};
    if (A.isAdmin()) A.db.payments.forEach(function (p) { payDates[p.date] = (payDates[p.date] || 0) + (+p.amount || 0); });
    var today = A.today(), html = "", label = "", prev, next;
    var loc = A.lang === "th" ? "th-TH" : "en-GB";

    if (view === "month") {
      var first = new Date(cur.getFullYear(), cur.getMonth(), 1);
      var start = new Date(first); start.setDate(1 - first.getDay()); // weeks start Sunday
      label = first.toLocaleDateString(loc, { month: "long", year: "numeric" });
      prev = A.iso(new Date(cur.getFullYear(), cur.getMonth() - 1, 1)); next = A.iso(new Date(cur.getFullYear(), cur.getMonth() + 1, 1));
      html += '<div class="cal"><div class="cal__head">' + [0, 1, 2, 3, 4, 5, 6].map(function (d) { return "<span>" + esc(A.dayName(d)) + "</span>"; }).join("") + "</div><div class=\"cal__grid\">";
      for (var i = 0; i < 42; i++) {
        var d = new Date(start); d.setDate(start.getDate() + i);
        var ds = A.iso(d), list = byDate[ds] || [], out = d.getMonth() !== cur.getMonth();
        html += '<div class="cal__day' + (out ? " is-out" : "") + (ds === today ? " is-today" : "") + '" data-day="' + ds + '"><span class="cal__n">' + d.getDate() + "</span>" +
          (payDates[ds] ? '<span class="cal__pay" title="' + esc(L("Payments", "การชำระเงิน")) + '">฿ ' + A.num(payDates[ds], 0) + "</span>" : "") +
          list.slice(0, 4).map(function (x) { return chip(x, bad); }).join("") + (list.length > 4 ? '<a class="cal__more" href="#/calendar?view=list&d=' + ds + '">+' + (list.length - 4) + "</a>" : "") + "</div>";
        if (i === 34 && new Date(start.getTime() + 35 * 864e5).getMonth() !== cur.getMonth()) break;
      }
      html += "</div></div>";
    } else if (view === "week") {
      var ws = new Date(cur); ws.setDate(cur.getDate() - cur.getDay());   // weeks start Sunday
      var we = new Date(ws); we.setDate(ws.getDate() + 6);
      label = ws.toLocaleDateString(loc, { day: "numeric", month: "short" }) + " – " + we.toLocaleDateString(loc, { day: "numeric", month: "short", year: "numeric" });
      prev = A.addDays(A.iso(ws), -7); next = A.addDays(A.iso(ws), 7);
      var days = [], lo = 8 * 60, hi = 20 * 60;
      for (var j = 0; j < 7; j++) { var dd = new Date(ws); dd.setDate(ws.getDate() + j); days.push(A.iso(dd)); }
      var weekItems = all.concat(busy.map(function (x) { return Object.assign({ busy: true }, x); })).filter(function (x) { return days.indexOf(x.date) !== -1 && x.status !== "rescheduled" && x.start; });   // "time TBC" lessons show in month and list views
      weekItems.forEach(function (x) { lo = Math.min(lo, Math.floor(A.toMin(x.start) / 60) * 60); hi = Math.max(hi, Math.ceil((A.toMin(x.start) + x.hours * 60) / 60) * 60); });
      var PX = 0.9; // pixels per minute
      html += '<div class="tgrid" data-lo="' + lo + '" data-px="' + PX + '" style="--h:' + Math.round((hi - lo) * PX) + 'px"><div class="tgrid__hours">';
      for (var m = lo; m < hi; m += 60) html += '<span style="top:' + Math.round((m - lo) * PX) + 'px">' + A.fromMin(m) + "</span>";
      html += "</div>";
      days.forEach(function (dk) {
        var items = weekItems.filter(function (x) { return x.date === dk; }).sort(function (a, b) { return A.toMin(a.start) - A.toMin(b.start); });
        // side-by-side lanes, only within each group of lessons that actually overlap
        var cluster = [], clusterEnd = -1;
        function flush() {
          var lanes = [];
          cluster.forEach(function (x) {
            var st = A.toMin(x.start), placed = false;
            for (var li = 0; li < lanes.length && !placed; li++) { if (lanes[li] <= st) { x._lane = li; lanes[li] = st + x.hours * 60; placed = true; } }
            if (!placed) { x._lane = lanes.length; lanes.push(st + x.hours * 60); }
          });
          cluster.forEach(function (x) { x._n = Math.max(1, lanes.length); });
          cluster = []; clusterEnd = -1;
        }
        items.forEach(function (x) {
          var st = A.toMin(x.start);
          if (cluster.length && st >= clusterEnd) flush();
          cluster.push(x); clusterEnd = Math.max(clusterEnd, st + x.hours * 60);
        });
        flush();
        html += '<div class="tgrid__col' + (dk === today ? " is-today" : "") + '" data-day="' + dk + '"><h3>' + esc(A.parse(dk).toLocaleDateString(loc, { weekday: "short", day: "numeric" })) + '</h3><div class="tgrid__body">';
        items.forEach(function (x) {
          var top = Math.round((A.toMin(x.start) - lo) * PX), h = Math.max(22, Math.round(x.hours * 60 * PX) - 2);
          var style = "top:" + top + "px;height:" + h + "px;left:calc(" + (x._lane * 100 / x._n) + "% + 2px);width:calc(" + (100 / x._n) + "% - 4px);--tc:" + A.teacherColor(teacherOf(x));
          var e = x.enrolmentId && A.byId("enrolments", x.enrolmentId), stu = e && A.byId("users", e.studentId);
          var where = A.modeName(x.mode) + (x.location ? " · " + x.location : "");
          html += (x.busy ? '<div class="tev tev--busy' : '<button type="button" class="tev tev--' + x.status + A.markClass(x)) + (bad[x.id] ? " is-clash" : "") + '" style="' + style + '"' + (x.busy ? "" : ' data-session="' + x.id + '"') + ' title="' + esc(A.describe(x) + (x.busy || !A.markText(x) ? "" : " · " + A.markText(x))) + '">' +
            "<b>" + (bad[x.id] ? "⚠ " : "") + (x.busy || !A.markIcons(x) ? "" : '<i class="ev-mk">' + esc(A.markIcons(x)) + "</i>") + esc(A.span(x)) + "</b><span>" + esc((x.courseCode || (e && e.courseCode) || "") + (stu ? " · " + (stu.nick || stu.name) : "")) + "</span><span>" + esc(A.userName(teacherOf(x))) + "</span><small>" + esc(where) + "</small>" + (x.busy ? "</div>" : "</button>");
        });
        html += "</div></div>";
      });
      html += "</div>";
    } else {
      var from = q.get("d") || today, to = A.addDays(from, 30);
      label = A.fmtDate(from) + " – " + A.fmtDate(to);
      prev = A.addDays(from, -30); next = A.addDays(from, 30);
      var days = Object.keys(byDate).filter(function (k) { return k >= from && k <= to; }).sort();
      html += days.length ? '<div class="agenda">' + days.map(function (k) {
        return '<section><h3' + (k === today ? ' class="is-today"' : "") + ">" + esc(A.fmtDate(k, { weekday: "long", day: "numeric", month: "long" })) + "</h3>" + byDate[k].map(function (s) {
          var e = A.byId("enrolments", s.enrolmentId);
          return '<button type="button" class="aev' + A.markClass(s) + '" data-session="' + s.id + '"><span class="aev__t">' + esc(s.start || "") + "<small>" + A.hrs(s.hours) + "</small></span><span><b>" + esc(A.userName(e.studentId)) + "</b> · " + esc(A.courseName(e.courseCode)) + (s.topic ? "<br><span class=muted>" + esc(s.topic) + "</span>" : "") + (A.markHtml(s) ? '<br><span class="lm-list">' + A.markHtml(s, true) + "</span>" : "") + "</span>" + A.badge(s.status) + "</button>";
        }).join("") + "</section>";
      }).join("") + "</div>" : A.empty("No lessons in this period.", "ไม่มีคาบเรียนในช่วงนี้");
    }

    function link(params) {
      var p = new URLSearchParams(q.toString());
      Object.keys(params).forEach(function (k) { if (params[k] == null) p.delete(k); else p.set(k, params[k]); });
      return "#/calendar?" + p.toString();
    }
    var bar = '<div class="calbar"><div class="btnrow"><a class="btn btn--sm" href="' + link({ d: prev }) + '" aria-label="Previous">‹</a><a class="btn btn--sm" href="' + link({ d: null }) + '">' + L("Today", "วันนี้") + '</a><a class="btn btn--sm" href="' + link({ d: next }) + '" aria-label="Next">›</a><strong class="calbar__label">' + esc(label) + "</strong></div>" +
      '<div class="seg">' + [["month", L("Month", "เดือน")], ["week", L("Week", "สัปดาห์")], ["list", L("List", "รายการ")]].map(function (v) { return '<a href="' + link({ view: v[0] }) + '"' + (v[0] === view ? ' aria-pressed="true"' : "") + ">" + v[1] + "</a>"; }).join("") + "</div>" +
      '<form class="filters" data-filters><input type="hidden" name="view" value="' + view + '">' + (q.get("d") ? '<input type="hidden" name="d" value="' + esc(q.get("d")) + '">' : "") +
      (A.isAdmin() ? '<select name="teacher" aria-label="Teacher">' + A.opts(A.peopleOpts("staff"), q.get("teacher"), L("All teachers", "ครูทุกคน")) + "</select>" : "") +
      '<select name="student" aria-label="Student">' + A.opts(A.peopleOpts("student"), q.get("student"), L("All students", "นักเรียนทุกคน")) + "</select></form></div>" +
      '<div class="legend">' + A.people("staff").filter(function (t) { return all.concat(busy).some(function (x) { return teacherOf(x) === t.id; }); }).map(function (t) { return '<span class="lg-t" style="--tc:' + A.teacherColor(t.id) + '"><i></i>' + esc(t.nick || t.name) + "</span>"; }).join("") +
      '<span class="lg-s">✓ ' + A.statusName("done") + '</span><span class="lg-mk mk--cancelled">✕ ' + L("cancelled", "ยกเลิก") + '</span><span class="lg-mk mk--moved">↪ ' + L("moved away", "ย้ายออก") + '</span><span class="lg-mk mk--makeup">↺ ' + L("make-up / moved in", "คาบทดแทน") + '</span><span class="lg-mk mk--changed">✎ ' + L("time changed", "เปลี่ยนเวลา") + '</span><span class="lg-s is-clash-lg">⚠ ' + L("same teacher, same time", "ครูคนเดียวกันเวลาชน") + "</span>" + (A.db.sessions.some(function (x) { return x.example; }) ? '<span class="lg-s"><span class="tag-ex">' + L("Example", "ตัวอย่าง") + "</span> " + L("example data", "ข้อมูลตัวอย่าง") + "</span>" : "") + (A.isAdmin() ? '<span class="lg-pay"><i></i>' + L("Payment received", "รับชำระเงิน") + "</span>" : "") + '<span class="muted">' + (A.isStaff() ? L("Click a day to add a lesson, or a lesson to update or move it.", "คลิกวันที่เพื่อเพิ่มคาบ หรือคลิกคาบเพื่ออัปเดตหรือเลื่อน") : L("Click a lesson for details or to request a change.", "คลิกคาบเพื่อดูรายละเอียดหรือขอเปลี่ยนแปลง")) + "</span></div>";
    A._calSessions = all;
    return {
      title: L("Calendar", "ปฏิทิน"),
      actions: (A.isAdmin() ? '<button class="btn btn--primary" data-act="cal-links">🔗 ' + L("Google Calendar (auto-update)", "Google Calendar (อัปเดตอัตโนมัติ)") + "</button>" : "") +
        '<button class="btn" data-act="ics">' + L("Export .ics", "ส่งออก .ics") + "</button>" + (A.isStaff() ? '<button class="btn btn--primary" data-act="new-session">+ ' + L("Add lesson", "เพิ่มคาบเรียน") + "</button>" : '<button class="btn btn--primary" data-act="req-new">' + L("Request a change", "ขอเปลี่ยนแปลง") + "</button>"),
      html: bar + html
    };
  };

  /* day click -> new lesson on that date; .ics export */
  var prevAct = A.onAct;
  A.onAct = function (act, b, ev) {
    if (act === "ics") return exportICS();
    if (act === "cal-links") return A.calLinks(b.getAttribute("data-scope") || "");
    if (prevAct) prevAct(act, b, ev);
  };
  document.addEventListener("click", function (ev) {
    if (!A.me) return;
    var day = ev.target.closest("[data-day]");
    if (!day || !A.isStaff() || ev.target.closest("[data-session], a, button")) return;
    var pre = { date: day.getAttribute("data-day") }, body = ev.target.closest(".tgrid__body"), grid = ev.target.closest(".tgrid");
    if (body && grid) {
      var y = ev.clientY - body.getBoundingClientRect().top, mins = +grid.getAttribute("data-lo") + y / +grid.getAttribute("data-px");
      pre.start = A.fromMin(Math.floor(mins / 30) * 30);
    }
    A.editSession(null, pre);
  });

  function icsEsc(s) { return String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n"); }
  function stamp(date, time, addH) {
    var p = date.split("-"), t = (time || "09:00").split(":");
    var d = new Date(+p[0], +p[1] - 1, +p[2], +t[0], +t[1]);
    if (addH) d = new Date(d.getTime() + addH * 3600000);
    return d.getFullYear() + A.pad(d.getMonth() + 1) + A.pad(d.getDate()) + "T" + A.pad(d.getHours()) + A.pad(d.getMinutes()) + "00";
  }
  function exportICS() {
    var list = (A._calSessions || []).filter(function (s) { return s.status !== "cancelled" && s.status !== "rescheduled" && s.start; });
    var lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//DeepDistrict.si//Back office//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:DeepDistrict lessons", "X-WR-TIMEZONE:Asia/Bangkok"];
    list.forEach(function (s) {
      var e = A.byId("enrolments", s.enrolmentId);
      lines.push("BEGIN:VEVENT", "UID:" + s.id + "@deepdistrict.si", "DTSTAMP:" + stamp(A.today(), "00:00"),
        "DTSTART;TZID=Asia/Bangkok:" + stamp(s.date, s.start), "DTEND;TZID=Asia/Bangkok:" + stamp(s.date, s.start, +s.hours || 1),
        "SUMMARY:" + icsEsc(e.courseCode + " · " + A.userName(e.studentId)),
        "DESCRIPTION:" + icsEsc(A.statusName(s.status) + (A.markText(s) ? "\n" + A.markText(s) : "") + (s.topic ? "\n" + s.topic : "")),
        "LOCATION:" + icsEsc(s.mode === "online" ? "Zoom" : A.db.org.name), "END:VEVENT");
    });
    lines.push("END:VCALENDAR");
    A.download("deepdistrict-lessons.ics", lines.join("\r\n"), "text/calendar;charset=utf-8");
    A.toast(L(list.length + " lessons exported — open the file to add them to Google, Apple or Outlook Calendar.", "ส่งออก " + list.length + " คาบแล้ว เปิดไฟล์เพื่อเพิ่มลง Google, Apple หรือ Outlook Calendar"));
  }

})();

/* ==========================================================================
   Calendar links that update by themselves (Google / Apple / Outlook "subscribe from URL").
   One secret link for all lessons, one per teacher, one per learner (for parents). Admin only.
   ========================================================================== */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc;
  function feedUrl(f) { return location.origin + "/api/cal/" + f.token + ".ics"; }
  function googleUrl(f) { return "https://calendar.google.com/calendar/render?cid=" + encodeURIComponent(feedUrl(f).replace(/^https?:/, "webcal:")); }
  function scopeName(sc) {
    var k = sc.split(":")[0], id = sc.split(":")[1];
    if (k === "all") return L("All lessons (every learner)", "ทุกคาบเรียน (นักเรียนทุกคน)");
    if (k === "course") return L("Course: ", "คอร์ส: ") + A.courseName(id);
    var u = A.byId("users", id) || {};
    return (k === "teacher" ? L("Teacher: ", "ครู: ") : L("Learner: ", "นักเรียน: ")) + (u.nick ? u.nick + " · " : "") + (u.name || id);
  }
  var local = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname) || location.protocol === "file:";
  function row(f) {
    return '<div class="cal-feed" data-token="' + esc(f.token) + '"><div class="cal-feed__h"><b>' + esc(scopeName(f.scope)) + "</b>" +
      '<span class="muted">' + L("since ", "สร้างเมื่อ ") + esc(A.fmtDate((f.createdAt || "").slice(0, 10))) + "</span></div>" +
      '<input readonly value="' + esc(feedUrl(f)) + '" aria-label="link">' +
      '<div class="btnrow"><a class="btn btn--primary btn--sm" target="_blank" rel="noopener" href="' + esc(googleUrl(f)) + '">+ ' + L("Add to Google Calendar", "เพิ่มใน Google Calendar") + "</a>" +
      '<button type="button" class="btn btn--sm" data-cf="copy">' + L("Copy link", "คัดลอกลิงก์") + "</button>" +
      '<button type="button" class="btn btn--sm" data-cf="new" data-scope="' + esc(f.scope) + '">' + L("New link (old one stops)", "สร้างลิงก์ใหม่ (ลิงก์เดิมใช้ไม่ได้)") + "</button>" +
      '<button type="button" class="btn btn--sm" data-cf="stop">' + L("Stop", "หยุดใช้ลิงก์") + "</button></div></div>";
  }
  A.calLinks = function (scope) {
    var dlg = document.createElement("dialog"); dlg.className = "modal cal-links";
    document.body.appendChild(dlg);
    function draw(feeds, focus) {
      var opts = [["all", L("All lessons", "ทุกคาบเรียน")]]
        .concat(A.people("staff").map(function (t) { return ["teacher:" + t.id, L("Teacher: ", "ครู: ") + t.name]; }))
        .concat(A.people("student").filter(function (u) { return !u.example; }).map(function (u) { return ["student:" + u.id, L("Learner: ", "นักเรียน: ") + (u.nick ? u.nick + " · " : "") + u.name]; }))
        .concat(Object.keys((A.db.enrolments || []).reduce(function (m, e) { if (e.courseCode && !e.example) m[e.courseCode] = 1; return m; }, {})).sort()
          .map(function (c) { return ["course:" + c, L("Course: ", "คอร์ส: ") + A.courseName(c)]; }));
      dlg.innerHTML = '<div class="modal__box"><h2>🔗 ' + L("Calendar links that update by themselves", "ลิงก์ปฏิทินที่อัปเดตอัตโนมัติ") + "</h2>" +
        '<p class="muted">' + L("Add a link to Google Calendar once; new and changed lessons then appear by themselves, each lesson only once, and cancelled or moved-away lessons disappear (Google checks every few hours). Parents can add their child's link on their phone. Anyone with a link can see those lessons — share it only with the right person; make a new link to stop the old one.",
          "เพิ่มลิงก์ใน Google Calendar ครั้งเดียว แล้วคาบใหม่และคาบที่เปลี่ยนจะขึ้นเองอัตโนมัติ ไม่ซ้ำ คาบที่ยกเลิกหรือย้ายออกจะหายไปเอง (Google ตรวจทุก ๆ ไม่กี่ชั่วโมง) ส่งลิงก์ของนักเรียนให้ผู้ปกครองเพิ่มในมือถือได้ ผู้ที่มีลิงก์จะเห็นตารางนั้น จึงส่งให้เฉพาะคนที่เกี่ยวข้อง และสร้างลิงก์ใหม่เมื่อต้องการยกเลิกลิงก์เดิม") + "</p>" +
        '<p class="note">' + L("Every lesson shows the teacher's name, and each course has its own coloured mark (🔵 🟢 🟠 🟣 …) at the start of the title. Google Calendar gives one colour per calendar: for a full colour per course, make one link per course (Course: …) and pick a colour for each in Google (⋮ next to the calendar → colour).",
          "ทุกคาบแสดงชื่อครู และแต่ละคอร์สมีสัญลักษณ์สีของตัวเอง (🔵 🟢 🟠 🟣 …) ที่หน้าชื่อ Google Calendar ใช้สีเดียวต่อปฏิทิน ถ้าต้องการสีเต็มทั้งคาบแยกตามคอร์ส ให้สร้างลิงก์ทีละคอร์ส (คอร์ส: …) แล้วเลือกสีให้แต่ละปฏิทินใน Google (กด ⋮ ข้างชื่อปฏิทิน → เลือกสี)") + "</p>" +
        (local ? '<p class="note note--warn">' + L("This back office is running on this computer only, so Google cannot reach the link yet. It works once the site is online (e.g. PythonAnywhere) — open the back office there and make the links.", "ตอนนี้ระบบหลังบ้านเปิดอยู่บนเครื่องนี้เท่านั้น Google จึงยังเข้าถึงลิงก์ไม่ได้ ลิงก์จะใช้ได้เมื่อเว็บออนไลน์แล้ว (เช่น PythonAnywhere) — ให้เปิดระบบหลังบ้านบนเว็บแล้วสร้างลิงก์จากที่นั่น") + "</p>" : "") +
        '<div class="cal-make"><select data-cf-scope>' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === focus ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("") + "</select>" +
        '<button type="button" class="btn btn--primary" data-cf="make">' + L("Make link", "สร้างลิงก์") + "</button></div>" +
        (feeds.length ? feeds.slice().sort(function (a, b) { return a.scope === focus ? -1 : b.scope === focus ? 1 : 0; }).map(row).join("") : '<p class="muted">' + L("No links yet.", "ยังไม่มีลิงก์") + "</p>") +
        '<div class="btnrow modal__foot"><button type="button" class="btn" data-cf="close">' + L("Close", "ปิด") + "</button></div></div>";
    }
    function post(body, focus) {
      return A.api("POST", "calfeeds", body).then(function (r) { draw(r.feeds, focus); return r; }).catch(function (e) { A.toast(e.message, "err"); });
    }
    dlg.addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-cf]"); if (!b) return;
      var k = b.getAttribute("data-cf"), box = b.closest(".cal-feed"), tok = box && box.getAttribute("data-token");
      if (k === "close") { dlg.close(); dlg.remove(); return; }
      if (k === "make") { var sc = dlg.querySelector("[data-cf-scope]").value; return post({ scope: sc }, sc); }
      if (k === "new") { if (!confirm(L("Make a new link? Calendars using the old link stop updating.", "สร้างลิงก์ใหม่? ปฏิทินที่ใช้ลิงก์เดิมจะไม่อัปเดตอีก"))) return; return post({ scope: b.getAttribute("data-scope"), "new": true }, b.getAttribute("data-scope")); }
      if (k === "stop") { if (!confirm(L("Stop this link?", "หยุดใช้ลิงก์นี้?"))) return; return post({ token: tok, revoke: true }, ""); }
      if (k === "copy") {
        var inp = box.querySelector("input"); inp.select();
        var done = function () { A.toast(L("Link copied", "คัดลอกลิงก์แล้ว")); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(inp.value).then(done, function () { document.execCommand("copy"); done(); }); else { document.execCommand("copy"); done(); }
      }
    });
    dlg.addEventListener("cancel", function () { dlg.remove(); });
    A.api("GET", "calfeeds").then(function (r) {
      draw(r.feeds || [], scope);
      dlg.showModal();
      if (scope && !(r.feeds || []).some(function (f) { return f.scope === scope; })) post({ scope: scope }, scope);
    }).catch(function (e) { A.toast(e.message, "err"); dlg.remove(); });
  };
})();
