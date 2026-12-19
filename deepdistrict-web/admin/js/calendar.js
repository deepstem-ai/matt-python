/* ==========================================================================
   DeepDistrict back office — calendar (month / week / list) and .ics export,
   plus demo data for trying the system.
   ========================================================================== */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc;

  /* Each course has its own colour and mark, in the order courses first started — the same as in the calendar
     links and Google Calendar (🔵 royal blue, 🟢 green, 🟠 orange …). Teacher names are shown as text. */
  var MARKS = [["🔵", "#4169e1"], ["🟢", "#2e8b57"], ["🟠", "#ff8c00"], ["🟣", "#9370db"], ["🔴", "#dc143c"], ["🟡", "#daa520"],
    ["🟦", "#00ced1"], ["🟩", "#8fbc8f"], ["🌸", "#f08080"], ["🟪", "#dda0dd"], ["⚫", "#696969"]];
  var markCache = null, markKey = "";
  A.courseMark = function (code) {
    var es = A.db.enrolments || [], key = es.length + ":" + (es[es.length - 1] || {}).id;
    if (!markCache || key !== markKey) {
      var first = {};
      es.forEach(function (e) {
        var c = e.courseCode || "", k = String(e.startDate || e.start || e.createdAt || "9999");
        if (c && (!(c in first) || k < first[c])) first[c] = k;
      });
      var order = Object.keys(first).sort(function (a, b) { return first[a] < first[b] ? -1 : first[a] > first[b] ? 1 : a < b ? -1 : a > b ? 1 : 0; });
      markCache = {}; markKey = key;
      order.forEach(function (c, i) { markCache[c] = MARKS[i % MARKS.length]; });
    }
    return markCache[code] || ["•", "#64748b"];
  };
  /* Every learner's course has its own colour (student + course), the same as in Google Calendar: the colours are
     Google's own event colours, given in the order each learner's course first started (server: class_marks). */
  var GMARKS = [["🔵", "#3f51b5"], ["🟢", "#0b8043"], ["🟠", "#f4511e"], ["🟣", "#8e24aa"], ["🔴", "#d50000"], ["🟡", "#f6bf26"],
    ["🟦", "#039be5"], ["🟩", "#33b679"], ["🌸", "#e67c73"], ["🟪", "#7986cb"], ["⚫", "#616161"]];
  var clsCache = null, clsKey = "";
  A.classMark = function (e) {
    if (!e) return ["•", "#64748b"];
    var es = A.db.enrolments || [], key = es.map(function (x) { return x.id + (x.studentId || "") + (x.courseCode || "") + (x.startDate || x.start || ""); }).join(",");
    if (!clsCache || key !== clsKey) {
      var first = {};
      es.forEach(function (x) {
        if (!x.courseCode || x.example) return;
        var c = (x.studentId || "") + "|" + x.courseCode, k = String(x.startDate || x.start || x.createdAt || "9999");
        if (!(c in first) || k < first[c]) first[c] = k;
      });
      var order = Object.keys(first).sort(function (a, b) { return first[a] < first[b] ? -1 : first[a] > first[b] ? 1 : a < b ? -1 : a > b ? 1 : 0; });
      clsCache = {}; clsKey = key;
      order.forEach(function (c, i) { clsCache[c] = GMARKS[i % GMARKS.length]; });
    }
    return clsCache[(e.studentId || "") + "|" + e.courseCode] || ["•", "#64748b"];
  };
  function markOf(s) { return A.classMark(A.byId("enrolments", s.enrolmentId)); }
  function courseOf(s) { var e = A.byId("enrolments", s.enrolmentId) || {}; return s.courseCode || e.courseCode || ""; }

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
  function searchText(s) {
    var e = A.byId("enrolments", s.enrolmentId) || {}, u = A.byId("users", e.studentId) || {};
    return [u.name, u.nick, e.courseCode, A.courseName(e.courseCode), A.userName(teacherOf(s)), s.topic].join(" ").toLowerCase();
  }
  function chip(s, bad) {
    var e = A.byId("enrolments", s.enrolmentId), u = A.byId("users", e.studentId) || {};
    /* r77.014: calmer chips — start time + learner, course code after; one colour bar; the rest is in the tooltip */
    return '<button type="button" class="ev ev--' + s.status + A.markClass(s) + (bad && bad[s.id] ? " is-clash" : "") + (s.example ? " is-example" : "") + '" style="--tc:' + markOf(s)[1] + '" data-session="' + s.id + '" data-calq="' + esc(searchText(s)) + '" aria-label="' + esc(A.describe(s) + " · " + A.statusName(s.status) + (A.markText(s) ? " · " + A.markText(s) : "")) + '">' +
      (bad && bad[s.id] ? "⚠ " : "") + '<b class="ev__t">' + (A.markIcons(s) ? '<i class="ev-mk">' + esc(A.markIcons(s)) + "</i>" : "") + esc(s.start ? A.span(s) : L("time TBC", "รอระบุเวลา")) + '</b><span class="ev__w">' + esc(u.nick || (u.name || "").split(" ")[0]) + " · " + esc(e.courseCode) + "</span></button>";
  }

  /* r77.035: hover a lesson in the calendar -> the course's whole timeline (first to last lesson, same colours as the
     learning report) in a tooltip; no window opens. Mouse / pen only — a tap still opens the lesson. */
  var tip = null, tipFor = "", tipT = 0;
  function tipHide() { clearTimeout(tipT); tipFor = ""; if (tip) tip.hidden = true; }
  function tipHtml(s) {
    var e = A.byId("enrolments", s.enrolmentId); if (!e || !A.lessonSteps) return "";
    var u = A.byId("users", e.studentId) || {}, st = A.stats(e), mk = A.classMark(e);
    var pts = A.sessionsOf(e.id).filter(function (x) { return x.status !== "rescheduled"; }).map(function (x) {
      return { date: x.date, start: x.start, hours: x.hours, status: x.status, tag: x.id === s.id ? "here" : x.movedFrom || x.makeUpFor || x.changedFrom ? "moved" : "" }; });
    var first = pts.length ? pts[0].date : "", last = pts.length ? pts[pts.length - 1].date : "";
    return '<div class="ctip__hd" style="--tc:' + mk[1] + '"><b>' + esc(u.nick || u.name || "") + "</b> · <code>" + esc(e.courseCode || "") + "</code> " + esc(A.courseName(e.courseCode)) + "</div>" +
      '<div class="ctip__sub">' + L("This lesson: ", "คาบนี้: ") + "<b>" + esc(A.fmtDate(s.date, { weekday: "short", day: "numeric", month: "short" })) + " " + esc(s.start ? A.span(s) : "") + "</b> · " +
        L("learned ", "เรียนแล้ว ") + A.num(st.used) + " / " + A.num(st.total) + L(" h", " ชม.") + " · " + L("left ", "เหลือ ") + A.num(st.remaining) + L(" h", " ชม.") +
        (first ? " · " + esc(A.fmtDate(first, { day: "numeric", month: "short" })) + " → " + esc(A.fmtDate(last, { day: "numeric", month: "short", year: "numeric" })) : "") + "</div>" +
      '<div class="ctip__tl">' + A.lessonSteps(pts, { legend: false }) + "</div>" +
      '<div class="ctip__key"><span class="lsx lsx--done"><b></b></span>' + L("learned", "เรียนแล้ว") + '<span class="lsx lsx--scheduled"><b></b></span>' + L("coming", "ที่จะถึง") +
        '<span class="lsx lsx--scheduled lsx--moved"><b></b></span>' + L("date changed", "เปลี่ยนวัน") + '<span class="lsx lsx--overdue"><b></b></span>' + L("not updated", "ยังไม่อัปเดต") +
        '<span class="lsx lsx--scheduled lsx--here"><b></b></span>' + L("this lesson", "คาบนี้") + "</div>";
  }
  function tipPlace(x, y) {
    var w = tip.offsetWidth, h = tip.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
    var left = x + 16, top = y + 18;
    if (left + w > vw - 8) left = Math.max(8, x - w - 16);
    if (top + h > vh - 8) top = Math.max(8, y - h - 14);
    tip.style.left = left + "px"; tip.style.top = top + "px";
  }
  document.addEventListener("pointerover", function (ev) {
    if (ev.pointerType === "touch") return;
    var b = ev.target.closest && ev.target.closest("#view [data-session]");
    if (!b || !document.querySelector("#view .cal, #view .tgrid, #view .agenda")) return;
    var id = b.getAttribute("data-session"); if (id === tipFor) return;
    clearTimeout(tipT); tipFor = id;
    var x = ev.clientX, y = ev.clientY;
    tipT = setTimeout(function () {
      var s = A.byId("sessions", id); if (!s || tipFor !== id) return;
      if (!tip) { tip = document.createElement("div"); tip.className = "ctip"; tip.setAttribute("role", "tooltip"); document.body.appendChild(tip); }
      tip.innerHTML = tipHtml(s); if (!tip.innerHTML) return;
      tip.hidden = false; tip.style.zoom = "";
      var room = window.innerHeight - 16;                 // a long course: shrink the card so the whole timeline fits on the screen
      if (tip.scrollHeight > room) tip.style.zoom = Math.max(0.5, room / tip.scrollHeight).toFixed(3);
      tipPlace(x, y);
    }, 250);
  });
  document.addEventListener("pointermove", function (ev) { if (tip && !tip.hidden && tipFor) tipPlace(ev.clientX, ev.clientY); });
  document.addEventListener("pointerout", function (ev) {
    var b = ev.target.closest && ev.target.closest("#view [data-session]");
    if (b && !(ev.relatedTarget && b.contains(ev.relatedTarget))) tipHide();
  });
  ["scroll", "hashchange", "keydown", "pointerdown"].forEach(function (k) { window.addEventListener(k, tipHide, true); });
  function calTerm() { try { return sessionStorage.getItem("dd-calq") || ""; } catch (x) { return ""; } }
  function keyOpen() { try { return localStorage.getItem("dd-cal-key") === "1"; } catch (x) { return false; } }
  function applyCalSearch() {
    var t = calTerm().trim().toLowerCase(), view = document.getElementById("view"); if (!view) return;
    view.classList.toggle("cal-finding", !!t);
    view.querySelectorAll("[data-calq]").forEach(function (el) { el.classList.toggle("is-hit", !!t && el.getAttribute("data-calq").indexOf(t) !== -1); });
  }
  document.addEventListener("input", function (ev) {
    if (!ev.target.matches || !ev.target.matches("[data-calsearch]")) return;
    try { sessionStorage.setItem("dd-calq", ev.target.value); } catch (x) {}
    applyCalSearch();
  });
  document.addEventListener("toggle", function (ev) {
    if (ev.target.classList && ev.target.classList.contains("cal-key")) try { localStorage.setItem("dd-cal-key", ev.target.open ? "1" : "0"); } catch (x) {}
  }, true);
  A.pages.calendar = function (q) {
    var view = q.get("view") || (window.innerWidth < 760 ? "list" : "month");
    var cur = q.get("d") ? A.parse(q.get("d")) : new Date();
    var all = visibleSessions(q), byDate = {};
    var busy = A.isStaff() && !q.get("student") ? (A.db.busy || []).filter(function (b) { return !q.get("teacher") || b.teacherId === q.get("teacher"); }) : [];
    var bad = clashIds(all.concat(busy));
    all.forEach(function (s) { var k = String(s.date || "").slice(0, 10); (byDate[k] = byDate[k] || []).push(s); });
    var term = calTerm().trim().toLowerCase(), hit = function (s) { return term && searchText(s).indexOf(term) !== -1 ? 0 : 1; };
    Object.keys(byDate).forEach(function (k) { byDate[k].sort(function (a, b) { return hit(a) - hit(b) || (a.start || "").localeCompare(b.start || ""); }); });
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
          list.slice(0, 6).map(function (x) { return chip(x, bad); }).join("") + (list.length > 6 ? '<a class="cal__more" href="#/calendar?view=list&d=' + ds + '">+' + (list.length - 6) + " " + L("more", "คาบ — ดูทั้งหมด") + "</a>" : "") + "</div>";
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
          var style = "top:" + top + "px;height:" + h + "px;left:calc(" + (x._lane * 100 / x._n) + "% + 2px);width:calc(" + (100 / x._n) + "% - 4px);--tc:" + (x.busy ? A.teacherColor(teacherOf(x)) : markOf(x)[1]);
          var e = x.enrolmentId && A.byId("enrolments", x.enrolmentId), stu = e && A.byId("users", e.studentId);
          var where = A.modeName(x.mode) + (x.location ? " · " + x.location : "");
          html += (x.busy ? '<div class="tev tev--busy' : '<button type="button" class="tev tev--' + x.status + A.markClass(x)) + (bad[x.id] ? " is-clash" : "") + '" style="' + style + '"' + (x.busy ? "" : ' data-session="' + x.id + '" data-calq="' + esc(searchText(x)) + '"') + (x.busy ? ' title="' : ' aria-label="') + esc(A.describe(x) + (x.busy || !A.markText(x) ? "" : " · " + A.markText(x))) + '">' +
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
      days.forEach(function (k) { byDate[k].sort(function (a, b) { return (a.start || "").localeCompare(b.start || ""); }); });
      html += days.length ? '<div class="agenda">' + days.map(function (k) {
        return '<section><h3' + (k === today ? ' class="is-today"' : "") + ">" + esc(A.fmtDate(k, { weekday: "long", day: "numeric", month: "long" })) + "</h3>" + byDate[k].map(function (s) {
          var e = A.byId("enrolments", s.enrolmentId);
          return '<button type="button" class="aev' + A.markClass(s) + '" data-session="' + s.id + '" data-calq="' + esc(searchText(s)) + '"><span class="aev__t">' + esc(s.start ? A.span(s) : "") + "<small>" + A.hrs(s.hours) + "</small></span><span><b>" + esc(A.userName(e.studentId)) + "</b> · " + esc(A.courseName(e.courseCode)) + (s.topic ? "<br><span class=muted>" + esc(s.topic) + "</span>" : "") + (A.markHtml(s) ? '<br><span class="lm-list">' + A.markHtml(s, true) + "</span>" : "") + "</span>" + A.badge(s.status) + "</button>";
        }).join("") + "</section>";
      }).join("") + "</div>" : A.empty("No lessons in this period.", "ไม่มีคาบเรียนในช่วงนี้");
    }

    function link(params) {
      var p = new URLSearchParams(q.toString());
      Object.keys(params).forEach(function (k) { if (params[k] == null) p.delete(k); else p.set(k, params[k]); });
      return "#/calendar?" + p.toString();
    }
    var bar = '<div class="calbar"><div class="btnrow"><a class="btn btn--sm" href="' + link({ d: prev }) + '" aria-label="Previous">‹</a><a class="btn btn--sm" href="' + link({ d: null }) + '">' + L("Today", "วันนี้") + '</a><a class="btn btn--sm" href="' + link({ d: next }) + '" aria-label="Next">›</a><strong class="calbar__label">' + esc(label) + "</strong></div>" +
      '<input type="search" class="search calq" data-calsearch placeholder="' + esc(L("Find learner, course, teacher…", "ค้นหานักเรียน คอร์ส ครู…")) + '" value="' + esc(calTerm()) + '">' +
      '<div class="seg">' + [["month", L("Month", "เดือน")], ["week", L("Week", "สัปดาห์")], ["list", L("List", "รายการ")]].map(function (v) { return '<a href="' + link({ view: v[0] }) + '"' + (v[0] === view ? ' aria-pressed="true"' : "") + ">" + v[1] + "</a>"; }).join("") + "</div>" +
      '<form class="filters" data-filters><input type="hidden" name="view" value="' + view + '">' + (q.get("d") ? '<input type="hidden" name="d" value="' + esc(q.get("d")) + '">' : "") +
      (A.isAdmin() ? '<select name="teacher" aria-label="Teacher">' + A.opts(A.peopleOpts("staff"), q.get("teacher"), L("All teachers", "ครูทุกคน")) + "</select>" : "") +
      (A.me.role === "student" ? "" : '<select name="student" aria-label="Student">' + A.opts(A.peopleOpts("student"), q.get("student"), L(A.me.role === "parent" ? "All my children" : "All students", A.me.role === "parent" ? "ลูกทุกคน" : "นักเรียนทุกคน")) + "</select>") + "</form></div>" +
      '<details class="cal-key"' + (keyOpen() ? " open" : "") + '><summary>' + L("Colour & symbol key", "คำอธิบายสีและสัญลักษณ์") + '</summary><div class="legend">' + Object.keys(all.reduce(function (m, x) { if (x.enrolmentId) m[x.enrolmentId] = 1; return m; }, {})).map(function (id) { return A.byId("enrolments", id); }).filter(Boolean)
        .reduce(function (acc, e) { var k = e.studentId + "|" + e.courseCode; if (!acc.seen[k]) { acc.seen[k] = 1; acc.list.push(e); } return acc; }, { seen: {}, list: [] }).list
        .sort(function (a, b) { return GMARKS.indexOf(A.classMark(a)) - GMARKS.indexOf(A.classMark(b)); }).map(function (e) { var mk = A.classMark(e), u = A.byId("users", e.studentId) || {}; return '<span class="lg-t" style="--tc:' + mk[1] + '" title="' + esc((u.name || "") + " · " + A.courseName(e.courseCode)) + '"><i></i>' + mk[0] + " " + esc(u.nick || (u.name || "").split(" ")[0]) + " · " + esc(e.courseCode) + "</span>"; }).join("") +
      '<span class="lg-s">✓ ' + A.statusName("done") + '</span><span class="lg-mk mk--cancelled">✕ ' + L("cancelled", "ยกเลิก") + '</span><span class="lg-mk mk--moved">↪ ' + L("moved away", "ย้ายออก") + '</span><span class="lg-mk mk--makeup">↺ ' + L("make-up / moved in", "คาบทดแทน") + '</span><span class="lg-mk mk--changed">✎ ' + L("time changed", "เปลี่ยนเวลา") + '</span><span class="lg-s is-clash-lg">⚠ ' + L("same teacher, same time", "ครูคนเดียวกันเวลาชน") + "</span>" + (A.db.sessions.some(function (x) { return x.example; }) ? '<span class="lg-s"><span class="tag-ex">' + L("Example", "ตัวอย่าง") + "</span> " + L("example data", "ข้อมูลตัวอย่าง") + "</span>" : "") + (A.isAdmin() ? '<span class="lg-pay"><i></i>' + L("Payment received", "รับชำระเงิน") + "</span>" : "") + '<span class="muted">' + (A.isStaff() ? L("Click a day to add a lesson, or a lesson to update or move it.", "คลิกวันที่เพื่อเพิ่มคาบ หรือคลิกคาบเพื่ออัปเดตหรือเลื่อน") : L("Click a lesson for details or to request a change.", "คลิกคาบเพื่อดูรายละเอียดหรือขอเปลี่ยนแปลง")) + "</span></div></details>";
    A._calSessions = all;
    setTimeout(applyCalSearch, 0);
    if (A.isAdmin() && A.gcalBanner) setTimeout(A.gcalBanner, 0);
    return {
      title: L("Calendar", "ปฏิทิน"),
      actions: '<details class="menu-dd cal-sync"><summary class="btn">📅 ' + L("Sync & export ▾", "ซิงก์ / ส่งออก ▾") + "</summary><div>" +
        (A.isAdmin() ? '<button data-act="cal-links">📅 ' + L("Google Calendar — auto-updating link", "Google Calendar — ลิงก์อัปเดตอัตโนมัติ") + "</button>" +
          '<button data-act="gcal">⚡ ' + L("Google Calendar — instant update", "Google Calendar — อัปเดตทันที") + "</button>" : "") +
        '<button data-act="ics">⬇ ' + L("Download .ics file", "ดาวน์โหลดไฟล์ .ics") + "</button></div></details>" +
        (A.isAdmin() ? '<button class="btn" data-act="gcal-now" title="' + A.esc(L("Send every lesson change to Google Calendar now", "ส่งการเปลี่ยนแปลงคาบเรียนทั้งหมดไป Google Calendar ตอนนี้")) + '">🔄 ' + L("Update Google Calendar", "อัปเดต Google Calendar") + "</button>" : "") + (A.isStaff() ? '<button class="btn btn--primary" data-act="new-session">+ ' + L("Add lesson", "เพิ่มคาบเรียน") + "</button>" : '<button class="btn btn--primary" data-act="req-new">' + L("Request a change", "ขอเปลี่ยนแปลง") + "</button>"),
      html: (A.isAdmin() ? '<div data-gc-banner class="gc-banner"><span>📅 Google Calendar …</span></div>' : "") + (A.isStaff() ? mmList() : "") + bar + html
    };
  };

  function mmList() {
    var list = A.db.enrolments.filter(function (e) { return A.canEditEnrolment(e) && A.patternMismatch(e); });
    if (!list.length) return "";
    return '<section class="mm-list"><p>⚠ <b>' + A.esc(L("Days were changed but the lessons were not moved", "มีคอร์สที่แก้วันเรียนแล้ว แต่คาบในปฏิทินยังไม่ย้าย")) + "</b></p>" +
      list.map(function (e) { var u = A.byId("users", e.studentId) || {};
        return '<div class="mm-list__row"><span>' + A.esc(u.nick || u.name || "") + " · " + A.esc(e.courseCode) + ' <small class="muted">' + A.esc(L("set: ", "ตั้งไว้: ") + A.patternText(e.pattern)) + '</small></span><button class="btn btn--primary btn--sm" data-act="edit-timetable" data-enr="' + e.id + '">🗓 ' + A.esc(L("Move lessons to these days", "ย้ายคาบให้ตรงวันเรียน")) + "</button></div>"; }).join("") + "</section>";
  }
  /* day click -> new lesson on that date; .ics export */
  var prevAct = A.onAct;
  A.onAct = function (act, b, ev) {
    if (act === "ics") return exportICS();
    if (act === "cal-links") return A.calLinks(b.getAttribute("data-scope") || "");
    if (act === "gcal") return A.gcalPanel();
    if (act === "gcal-now") return A.gcalRunNow();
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
      if (!e) return;                                   // r77.042: a lesson of a course that is not loaded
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
  function feedUrl(f) { return A.SITE + "/api/cal/" + f.token + ".ics"; }
  function googleUrl(f) { return "https://calendar.google.com/calendar/render?cid=" + encodeURIComponent(feedUrl(f).replace(/^https?:/, "webcal:")); }
  A.feedUrl = feedUrl; A.feedGoogleUrl = googleUrl;
  function scopeName(sc) {
    var k = sc.split(":")[0], id = sc.split(":")[1];
    if (k === "all") return L("All lessons (every learner)", "ทุกคาบเรียน (นักเรียนทุกคน)");
    if (k === "course") return L("Course: ", "คอร์ส: ") + A.courseName(id);
    if (k === "enrolment") { var en = A.byId("enrolments", id) || {}, us = A.byId("users", en.studentId) || {}; return L("Learner's course: ", "คอร์สของนักเรียน: ") + (us.nick || us.name || "") + " · " + (en.courseCode || id); }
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
        '<p class="note note--warn">⚠ ' + L("Add each link to Google <b>only once</b>. Adding the same link twice — or using this link and the instant update (⚡ Google Calendar) together — shows every lesson twice. To fix duplicates: Google Calendar → Settings → under “Other calendars” click the extra “DeepDistrict” calendar → <b>Unsubscribe</b>. A stopped or replaced link now turns empty, so Google clears its old copy by itself.",
          "เพิ่มลิงก์แต่ละอันใน Google <b>เพียงครั้งเดียว</b> ถ้าเพิ่มลิงก์เดิมซ้ำ หรือใช้ลิงก์นี้พร้อมกับการอัปเดตทันที (⚡ Google Calendar) ทุกคาบจะขึ้นซ้ำสองชุด วิธีแก้ที่ซ้ำ: Google Calendar → การตั้งค่า → ใต้ “ปฏิทินอื่นๆ” คลิกปฏิทิน “DeepDistrict” ที่เกิน → <b>ยกเลิกการติดตาม</b> ลิงก์ที่หยุดหรือสร้างใหม่แทนจะกลายเป็นปฏิทินว่าง Google จะล้างชุดเก่าออกเอง") + "</p>" +
        '<ol class="cal-steps"><li>' + L("Choose <b>All lessons</b> (or a course / teacher / learner) and press <b>Make link</b>.", "เลือก <b>ทุกคาบเรียน</b> (หรือคอร์ส / ครู / นักเรียน) แล้วกด <b>สร้างลิงก์</b>") + "</li><li>" +
          L("Press <b>+ Add to Google Calendar</b> → Google opens → <b>Add</b>. (On a computer you can also: Google Calendar → Other calendars <b>+</b> → From URL → paste the copied link.)", "กด <b>+ เพิ่มใน Google Calendar</b> → Google เปิดขึ้นมา → กด <b>Add / เพิ่ม</b> (หรือบนคอมพิวเตอร์: Google Calendar → ปฏิทินอื่นๆ <b>+</b> → จาก URL → วางลิงก์ที่คัดลอก)") + "</li><li>" +
          L("Done. Changes made here appear in Google by themselves (Google refreshes every few hours) — no duplicates.", "เสร็จแล้ว การเปลี่ยนแปลงในระบบจะขึ้นใน Google เอง (Google ดึงข้อมูลใหม่ทุก ๆ ไม่กี่ชั่วโมง) และไม่มีนัดซ้ำ") + "</li></ol>" +
        '<p><button type="button" class="btn btn--sm" data-cf="courses">🎨 ' + L("Make one link per course (each course its own colour in Google)", "สร้างลิงก์แยกทุกคอร์ส (ให้แต่ละคอร์สมีสีของตัวเองใน Google)") + "</button></p>" +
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
      if (k === "courses") {
        var codes = Object.keys((A.db.enrolments || []).reduce(function (m, e) { if (e.courseCode && !e.example && e.status === "active") m[e.courseCode] = 1; return m; }, {})).sort();
        if (!codes.length) return A.toast(L("No courses yet.", "ยังไม่มีคอร์ส"));
        var chain = Promise.resolve();
        codes.forEach(function (c) { chain = chain.then(function () { return A.api("POST", "calfeeds", { scope: "course:" + c }); }); });
        return chain.then(function () { return A.api("GET", "calfeeds"); }).then(function (r) {
          draw(r.feeds || [], ""); A.toast(L("Links ready for " + codes.length + " courses — add each one, then pick a colour in Google (⋮ next to the calendar).", "สร้างลิงก์ครบ " + codes.length + " คอร์สแล้ว — เพิ่มทีละลิงก์ แล้วเลือกสีใน Google (กด ⋮ ข้างชื่อปฏิทิน)"));
        }).catch(function (e) { A.toast(e.message, "err"); });
      }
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

/* ==========================================================================
   Update Google Calendar now (direct): writes every lesson into one Google calendar shared with the centre's
   Google "service account". Each lesson = one event with a fixed id, so nothing is ever added twice; cancelled /
   moved-away lessons are removed; titles carry the course colour, lesson number and teacher. Admin only.
   ========================================================================== */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc;
  function when(iso) { try { return new Date(iso).toLocaleString(A.lang === "th" ? "th-TH" : "en-GB", { dateStyle: "medium", timeStyle: "short" }); } catch (e) { return iso || ""; } }
  function result(last) {
    if (!last) return '<p class="muted">' + L("Not updated yet.", "ยังไม่เคยอัปเดต") + "</p>";
    if (last.error) return '<p class="note note--warn">⚠ ' + esc(when(last.at)) + " — " + esc(A.gcalProblem ? A.gcalProblem(last.error) : last.error) + '<br><small class="muted">' + esc(last.error) + "</small></p>";
    var r = last.result || {};
    return '<p class="gc-last">✅ ' + esc(when(last.at)) + (last.by === "auto" ? L(" (automatic)", " (อัตโนมัติ)") : "") + "<br>" +
      L("Lessons: ", "คาบเรียน: ") + "<b>" + (r.lessons || 0) + "</b> · " + L("added ", "เพิ่ม ") + "<b>" + (r.added || 0) + "</b> · " +
      L("updated ", "แก้ไข ") + "<b>" + (r.updated || 0) + "</b> · " + L("unchanged ", "เหมือนเดิม ") + "<b>" + (r.same || 0) + "</b> · " +
      L("removed ", "ลบออก ") + "<b>" + (r.removed || 0) + "</b>" +
      ((r.errors || []).length ? '<br><span class="err-text">' + L("Problems: ", "มีปัญหา: ") + esc(r.errors.slice(0, 3).join(" | ")) + "</span>" : "") + "</p>";
  }
  A.gcalPanel = function () {
    var dlg = document.createElement("dialog"); dlg.className = "modal gc-panel"; document.body.appendChild(dlg);
    var poll = null;
    function close() { clearInterval(poll); dlg.close(); dlg.remove(); }
    function draw(g) {
      var steps = '<ol class="gc-steps">' +
        "<li>" + L("Google Cloud console (console.cloud.google.com) → new project → APIs & Services → enable <b>Google Calendar API</b>.", "เปิด Google Cloud console (console.cloud.google.com) → สร้างโปรเจกต์ → APIs & Services → เปิดใช้ <b>Google Calendar API</b>") + "</li>" +
        "<li>" + L("IAM & Admin → Service accounts → Create (any name) → Keys → Add key → JSON. A .json file downloads.", "IAM & Admin → Service accounts → Create (ตั้งชื่ออะไรก็ได้) → Keys → Add key → JSON จะได้ไฟล์ .json") + "</li>" +
        "<li>" + L("Google Calendar → create a calendar, e.g. “DeepDistrict lessons” → Settings and sharing → Share with specific people → add the service account's email → <b>Make changes to events</b>.", "Google Calendar → สร้างปฏิทินใหม่ เช่น “DeepDistrict ตารางเรียน” → Settings and sharing → Share with specific people → ใส่อีเมลของ service account → เลือก <b>Make changes to events</b>") + "</li>" +
        "<li>" + L("Same page → Integrate calendar → copy the <b>Calendar ID</b> and paste it below with the .json file.", "หน้าเดียวกัน → Integrate calendar → คัดลอก <b>Calendar ID</b> มาวางด้านล่าง พร้อมเลือกไฟล์ .json") + "</li></ol>";
      var form = '<form class="gc-form" data-gc-form><label>' + L("Key file (.json)", "ไฟล์กุญแจ (.json)") + (g.email ? ' <small class="muted">' + L("saved — choose a file only to replace it", "บันทึกไว้แล้ว — เลือกไฟล์เฉพาะเมื่อต้องการเปลี่ยน") + "</small>" : "") +
        '<input type="file" accept=".json,application/json" data-gc-key></label>' +
        "<label>" + L("Calendar ID", "Calendar ID") + '<input name="cal" value="' + esc(g.calendarId || "") + '" placeholder="xxxx@group.calendar.google.com" required></label>' +
        '<button class="btn btn--primary" type="submit">' + (g.connected ? L("Save & check", "บันทึกและตรวจสอบ") : L("Connect & check", "เชื่อมต่อและตรวจสอบ")) + "</button></form>";
      dlg.innerHTML = '<div class="modal__box"><header><h2>🔄 ' + L("Update Google Calendar", "อัปเดต Google Calendar") + '</h2><button type="button" class="ibtn" data-gc="close" aria-label="Close">✕</button></header>' +
        (g.connected ?
          '<p class="gc-ok">✅ ' + L("Connected to ", "เชื่อมต่อกับปฏิทิน ") + "<b>" + esc(g.calendarName || g.calendarId) + "</b> · " + L("robot account ", "บัญชีระบบ ") + "<code>" + esc(g.email || "") + "</code></p>" +
          '<p class="muted">' + L("Checks every current lesson and makes the Google calendar match: missing lessons are added, changed ones are updated in place (time, teacher, lesson number, colour, reason), cancelled or moved-away ones are removed. Each lesson has one fixed event, so nothing is ever duplicated. Events you added yourself in that calendar are not touched.",
            "ตรวจทุกคาบเรียนปัจจุบันแล้วทำให้ Google Calendar ตรงกัน: คาบที่ยังไม่มีจะถูกเพิ่ม คาบที่เปลี่ยนจะแก้ที่นัดเดิม (เวลา ครู ครั้งที่ สี เหตุผล) คาบที่ยกเลิกหรือย้ายออกจะถูกลบ แต่ละคาบมีนัดเดียวตายตัว จึงไม่มีทางซ้ำ และนัดที่คุณสร้างเองในปฏิทินนั้นจะไม่ถูกแตะ") + "</p>" +
          '<div class="btnrow"><button type="button" class="btn btn--primary" data-gc="run"' + (g.running ? " disabled" : "") + ">" + (g.running ? "⏳ " + L("Updating… ", "กำลังอัปเดต… ") + (g.total ? g.done + "/" + g.total : "") : "🔄 " + L("Update now", "อัปเดตตอนนี้")) + "</button>" +
          '<label class="gc-auto"><input type="checkbox" data-gc="auto"' + (g.auto ? " checked" : "") + "> " + L("Update automatically a few seconds after any lesson change (recommended)", "อัปเดตอัตโนมัติภายในไม่กี่วินาทีหลังมีการเปลี่ยนคาบเรียน (แนะนำ)") + "</label></div>" +
          result(g.last) +
          '<p class="note">' + L("Titles look like: 🔵 SKB110 · Nick · lesson 3/12 · teacher name. Each course has its own Google colour (11 colours). If you also added the old “calendar link” of all lessons to the same Google account, remove that one, or every lesson shows twice (once from each).",
            "ชื่อนัดจะเป็นแบบ: 🔵 SKB110 · ชื่อเล่น · ครั้งที่ 3/12 · ครูชื่อครู แต่ละคอร์สมีสีของ Google เป็นของตัวเอง (11 สี) ถ้าเคยเพิ่ม “ลิงก์ปฏิทิน” แบบทุกคาบไว้ในบัญชี Google เดียวกัน ให้ลบลิงก์นั้นออก ไม่อย่างนั้นจะเห็นคาบซ้ำจากสองปฏิทิน") + "</p>" +
          "<details><summary>" + L("Change the key or calendar", "เปลี่ยนไฟล์กุญแจหรือปฏิทิน") + "</summary>" + form + steps + "</details>" +
          '<div class="btnrow modal__foot"><button type="button" class="btn btn--danger btn--sm" data-gc="disconnect">' + L("Disconnect", "ยกเลิกการเชื่อมต่อ") + '</button><span class="spacer"></span><button type="button" class="btn" data-gc="close">' + L("Close", "ปิด") + "</button></div>"
        :
          '<p class="muted">' + L("Connect once, then one button writes every lesson into Google Calendar right away — with the course colour, lesson number and teacher — and keeps it right without duplicates.",
            "เชื่อมต่อครั้งเดียว แล้วกดปุ่มเดียวระบบจะเขียนทุกคาบเรียนลง Google Calendar ทันที พร้อมสีคอร์ส ครั้งที่ และชื่อครู และอัปเดตให้ถูกต้องโดยไม่ซ้ำ") + "</p>" + steps + form +
          '<div class="btnrow modal__foot"><span class="spacer"></span><button type="button" class="btn" data-gc="close">' + L("Close", "ปิด") + "</button></div>") + "</div>";
      if (!dlg.open) dlg.showModal();
      clearInterval(poll);
      if (g.running) poll = setInterval(refresh, 1500);
    }
    function refresh() { return A.api("GET", "gcal").then(draw).catch(function (e) { A.toast(e.message, "err"); }); }
    dlg.addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-gc]"); if (!b) return;
      var k = b.getAttribute("data-gc");
      if (k === "close") return close();
      if (k === "run") { b.disabled = true; return A.api("POST", "gcal", { run: true }).then(function () { setTimeout(refresh, 400); setTimeout(function () { if (A.gcalBanner) A.gcalBanner(); }, 6000); }).catch(function (e) { A.toast(e.message, "err"); b.disabled = false; }); }
      if (k === "disconnect") { if (!confirm(L("Disconnect Google Calendar? Events already in Google stay there.", "ยกเลิกการเชื่อมต่อ? นัดที่อยู่ใน Google แล้วจะยังอยู่"))) return; return A.api("POST", "gcal", { disconnect: true }).then(refresh); }
    });
    dlg.addEventListener("change", function (ev) {
      if (ev.target.matches('[data-gc="auto"]')) A.api("POST", "gcal", { auto: ev.target.checked }).then(function () { A.toast(L("Saved", "บันทึกแล้ว")); });
    });
    dlg.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var f = ev.target, file = f.querySelector("[data-gc-key]").files[0], btn = f.querySelector("[type=submit]");
      var send = function (key) {
        btn.disabled = true;
        A.api("POST", "gcal", { key: key || "", calendarId: f.elements.cal.value.trim() }).then(function (r) {
          A.toast(L("Connected: ", "เชื่อมต่อแล้ว: ") + r.calendarName); return refresh();
        }).catch(function (e) { A.toast(e.message, "err"); btn.disabled = false; });
      };
      if (!file) return send("");
      if (file.size > 20000) return A.toast(L("That file is too big to be a key file.", "ไฟล์ใหญ่เกินกว่าจะเป็นไฟล์กุญแจ"), "err");
      var rd = new FileReader(); rd.onload = function () { send(String(rd.result)); }; rd.readAsText(file);
    });
    dlg.addEventListener("cancel", function (ev) { ev.preventDefault(); close(); });
    refresh();
  };
})();

/* ==========================================================================
   Google Calendar status after a change: when lessons are saved, the server updates the connected Google calendar a
   few seconds later (or asks first when automatic updates are off). A small box shows "updating… / updated / failed"
   with Try again, so staff can see that Google now matches. Admin only (the server answers only admins).
   ========================================================================== */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc;
  var chip = null, poll = null, hideT = null;
  A.gcalProblem = function (err) {
    err = String(err || "");
    if (/invalid_grant|account not found|invalid_client|Invalid JWT|unauthorized_client/i.test(err))
      return L("The Google key file no longer works (the robot account was deleted or its key was removed). Make a new key and upload it: Google Calendar (instant) → Change the key.",
        "ไฟล์กุญแจ Google ใช้ไม่ได้แล้ว (บัญชีระบบถูกลบหรือกุญแจถูกยกเลิก) ให้สร้างกุญแจใหม่แล้วอัปโหลด: Google Calendar (ทันที) → เปลี่ยนไฟล์กุญแจ");
    if (/\b(403|404)\b|notFound|forbidden|requiredAccessLevel/i.test(err))
      return L("Google refused: share the calendar with the robot account's email and choose “Make changes to events”.",
        "Google ไม่อนุญาต: แชร์ปฏิทินให้อีเมลของบัญชีระบบ และเลือก “Make changes to events”");
    if (/not connected/i.test(err)) return L("Google Calendar is not connected.", "ยังไม่ได้เชื่อมต่อ Google Calendar");
    return L("Google Calendar was not updated: ", "อัปเดต Google Calendar ไม่สำเร็จ: ") + err;
  };
  function summary(r) {
    r = r || {};
    var n = (r.added || 0) + (r.updated || 0) + (r.removed || 0) + (r.cleaned || 0);
    return n ? L("added ", "เพิ่ม ") + (r.added || 0) + " · " + L("changed ", "แก้ ") + (r.updated || 0) + " · " + L("removed ", "ลบ ") + (r.removed || 0) + (r.cleaned ? " · " + L("old copies removed ", "ลบสำเนาเก่าที่ผิด ") + r.cleaned : "")
      : L("already up to date", "ตรงกันอยู่แล้ว");
  }
  function show(kind, html, keep) {
    clearTimeout(hideT);
    if (!chip) {
      chip = document.createElement("div"); chip.className = "gc-chip"; chip.setAttribute("role", "status"); chip.setAttribute("aria-live", "polite");
      A.stack().appendChild(chip);
      chip.addEventListener("click", function (ev) {
        var b = ev.target.closest("[data-gcchip]"); if (!b) return;
        var k = b.getAttribute("data-gcchip");
        if (k === "close") return hide();
        if (k === "run") return A.gcalRunNow();
        if (k === "auto") return A.api("POST", "gcal", { auto: true }).then(function () { A.toast("✅ " + L("Google Calendar now updates by itself after every change", "ต่อไปนี้ Google Calendar จะอัปเดตเองทุกครั้งที่แก้คาบเรียน")); return A.gcalRunNow(); });
        if (k === "open") { hide(); return A.gcalPanel(); }
      });
    }
    chip.setAttribute("data-kind", kind);
    chip.innerHTML = html + '<button type="button" class="gc-chip__x" data-gcchip="close" aria-label="' + esc(L("Close", "ปิด")) + '">✕</button>';
    chip.hidden = false;
    if (!keep) hideT = setTimeout(hide, 7000);
  }
  function hide() { clearTimeout(hideT); clearInterval(poll); poll = null; if (chip) chip.hidden = true; }
  function watch(prevAt) {
    var t0 = Date.now();
    show("busy", '<span class="gc-chip__spin" aria-hidden="true"></span>' + L("Updating Google Calendar…", "กำลังอัปเดต Google Calendar…"), true);
    clearInterval(poll);
    poll = setInterval(function () {
      A.api("GET", "gcal").then(function (g) {
        var last = g.last || {};
        if (g.running) {
          if (g.total) show("busy", '<span class="gc-chip__spin" aria-hidden="true"></span>' + L("Updating Google Calendar… ", "กำลังอัปเดต Google Calendar… ") + g.done + "/" + g.total, true);
          return;
        }
        if (last.at && last.at !== prevAt) {
          clearInterval(poll); poll = null; A._gcal = g;
          if (last.error) show("err", "⚠ " + esc(A.gcalProblem(last.error)) + ' <button type="button" class="btn btn--sm" data-gcchip="run">' + L("Try again", "ลองอีกครั้ง") + '</button> <button type="button" class="btn btn--sm" data-gcchip="open">' + L("Settings", "ตั้งค่า") + "</button>", true);
          else show("ok", "✅ " + L("Google Calendar updated", "อัปเดต Google Calendar แล้ว") + ((last.result || {}).course ? " · <b>" + esc(last.result.course.label) + "</b>" : "") + " · " + esc(summary(last.result)), !!(last.result || {}).course);
          A.gcalBanner();
        } else if (Date.now() - t0 > 120000) {
          clearInterval(poll); poll = null;
          show("err", "⚠ " + L("No answer from Google yet.", "ยังไม่ได้คำตอบจาก Google") + ' <button type="button" class="btn btn--sm" data-gcchip="run">' + L("Try again", "ลองอีกครั้ง") + "</button>", true);
        }
      }).catch(function () { clearInterval(poll); poll = null; hide(); });
    }, 1500);
  }
  /* after a save: "soon" = the server will update Google in a few seconds; "ask" = connected but automatic is off */
  A.gcalAfterSave = function (mode) {
    if (!A.isAdmin()) return;
    if (mode === "ask") {
      if (poll) return;
      return show("ask", "📅 " + L("Lessons changed. Update Google Calendar now?", "มีการเปลี่ยนคาบเรียน อัปเดต Google Calendar ตอนนี้เลยไหม?") +
        ' <button type="button" class="btn btn--primary btn--sm" data-gcchip="run">' + L("Update now", "อัปเดตเลย") + '</button> <button type="button" class="btn btn--sm" data-gcchip="auto">' + L("Always update by itself", "อัปเดตเองทุกครั้ง") + "</button>", true);
    }
    if (poll) return; // already watching; the server folds the new change into the same run
    A.api("GET", "gcal").then(function (g) { watch((g.last || {}).at || ""); }).catch(function () {});
  };
  A.gcalRunNow = function (enrolment) {
    return A.api("GET", "gcal").then(function (g) {
      var prev = (g.last || {}).at || "";
      if (!g.connected) { hide(); return A.gcalPanel(); }
      if (enrolment && g.running) return show("busy", "⏳ " + L("Google Calendar is being updated — press again in a moment.", "กำลังอัปเดต Google Calendar อยู่ — รอสักครู่แล้วกดอีกครั้ง"));
      return A.api("POST", "gcal", enrolment ? { run: true, enrolment: enrolment } : { run: true }).then(function () { watch(prev); });   // during a run: it goes round once more
    }).catch(function (e) { show("err", "⚠ " + esc(e.message), true); });
  };
  /* banner on the calendar page: connected / last update / a clear message when Google refused */
  A.gcalBanner = function () {
    var el = document.querySelector("[data-gc-banner]"); if (!el || !A.isAdmin()) return;
    A.api("GET", "gcal").then(function (g) {
      A._gcal = g;
      el = document.querySelector("[data-gc-banner]"); if (!el) return;
      if (!g.connected) { el.hidden = false; el.className = "gc-banner"; el.innerHTML = "📅 <b>Google Calendar</b> · " + L("not connected for instant updates. A calendar link is refreshed by Google only every 8–24 h and cannot remove old copies; connect once so every change (and every removal) goes to Google within seconds.", "ยังไม่ได้เชื่อมแบบอัปเดตทันที ถ้าใช้ลิงก์ Google จะดึงข้อมูลเองทุก 8–24 ชม. และลบนัดเก่าที่ผิดให้ไม่ได้ · เชื่อมครั้งเดียว แล้วทุกการแก้ไข (รวมการลบของเก่า) จะไปที่ Google ภายในไม่กี่วินาที") + ' <span class="gc-banner__btns"><button type="button" class="btn btn--primary btn--sm" data-gcbanner="open">⚡ ' + L("Connect for instant updates", "เชื่อมให้อัปเดตทันที") + "</button></span>"; return; }
      var last = g.last || {}, when = last.at ? new Date(last.at).toLocaleString(A.lang === "th" ? "th-TH" : "en-GB", { dateStyle: "medium", timeStyle: "short" }) : "";
      el.hidden = false;
      el.className = "gc-banner" + (last.error ? " gc-banner--err" : "");
      el.innerHTML = (last.error ? "⚠ <b>" + L("Google Calendar is not up to date.", "Google Calendar ยังไม่ตรงกับระบบ") + "</b> " + esc(A.gcalProblem(last.error))
          : "📅 " + L("Google Calendar", "Google Calendar") + " <b>" + esc(g.calendarName || "") + "</b> · " +
            (g.auto ? L("updates by itself a few seconds after each change", "อัปเดตเองภายในไม่กี่วินาทีหลังมีการเปลี่ยน") : L("updates when you press Update", "อัปเดตเมื่อกดปุ่มอัปเดต")) +
            (when ? " · " + L("last: ", "ล่าสุด: ") + esc(when) : "")) +
        ' <span class="gc-banner__btns"><button type="button" class="btn btn--primary btn--sm" data-gcbanner="run">🔄 ' + L("Update Google Calendar now", "อัปเดต Google Calendar ตอนนี้") + "</button>" +
        ' <button type="button" class="btn btn--sm" data-gcbanner="open">' + L("Settings", "ตั้งค่า") + "</button></span>";
    }).catch(function () {});
  };
  /* r77.039: one course in Google Calendar WITHOUT the Google API — a calendar link for this course only.
     Google keeps that calendar exactly like the link (changed, removed and new lessons). Google re-reads a link by itself
     every few hours; "Update now" makes a new link: Google reads a new link at once, and the old one turns empty. */
  A.gcalNoApi = function (enrId) {
    var e = A.byId("enrolments", enrId) || {}, who = (A.byId("users", e.studentId) || {}).nick || A.userName(e.studentId);
    var dlg = document.createElement("dialog"); dlg.className = "modal gc-noapi"; document.body.appendChild(dlg);
    dlg.addEventListener("close", function () { dlg.remove(); });   // r77.042: Esc leaves nothing behind
    function draw(f, fresh) {
      dlg.innerHTML = '<div class="modal__box"><h2>📅 ' + esc(who + " · " + (e.courseCode || "")) + " → Google Calendar</h2>" +
        '<p class="muted">' + L("Without the Google API: this course is a calendar of its own in Google, made from a link. Google shows exactly what the back office has — changed times, removed and new lessons.", "ไม่ต้องใช้ Google API: คอร์สนี้เป็นปฏิทินของตัวเองใน Google ที่สร้างจากลิงก์ Google แสดงตรงกับหลังบ้านทุกอย่าง ทั้งเวลาที่เปลี่ยน คาบที่ลบ และคาบใหม่") + "</p>" +
        (fresh ? '<p class="note">✅ ' + L("New link made. Press Add below; Google reads it at once. The old calendar of this course turns empty — remove it in Google (⋮ → Unsubscribe).", "สร้างลิงก์ใหม่แล้ว กด เพิ่ม ด้านล่าง Google จะดึงข้อมูลล่าสุดทันที ปฏิทินเก่าของคอร์สนี้จะว่างเปล่า ลบออกใน Google ได้ (⋮ → ยกเลิกการติดตาม)") + "</p>" : "") +
        '<ol class="cal-steps"><li>' + L("<b>First time:</b> press <b>Add to Google Calendar</b> → Google opens → <b>Add</b>.", "<b>ครั้งแรก:</b> กด <b>เพิ่มใน Google Calendar</b> → Google เปิดขึ้นมา → กด <b>เพิ่ม</b>") + "</li><li>" +
        L("<b>After that</b> Google updates it by itself (every few hours).", "<b>หลังจากนั้น</b> Google อัปเดตเองทุก ๆ ไม่กี่ชั่วโมง") + "</li><li>" +
        L("<b>Need it right now?</b> Press <b>Update now</b>, then Add again.", "<b>ต้องการให้ตรงทันที?</b> กด <b>อัปเดตทันที</b> แล้วกด เพิ่ม อีกครั้ง") + "</li></ol>" +
        '<input readonly value="' + esc(A.feedUrl(f)) + '" aria-label="link">' +
        '<div class="btnrow"><a class="btn btn--primary" target="_blank" rel="noopener" href="' + esc(A.feedGoogleUrl(f)) + '">+ ' + L("Add to Google Calendar", "เพิ่มใน Google Calendar") + "</a>" +
        '<button type="button" class="btn" data-gn="now">⚡ ' + L("Update now (new link)", "อัปเดตทันที (ลิงก์ใหม่)") + "</button>" +
        '<button type="button" class="btn" data-gn="copy">' + L("Copy link", "คัดลอกลิงก์") + "</button></div>" +
        '<div class="gc-noapi__send"><b>👪 ' + L("For the parent", "สำหรับผู้ปกครอง") + "</b><p class=\"muted small\">" +
          L("Sends the parent their child's own calendar link on LINE (all of the child's courses). It updates by itself, never doubles, and lessons that were wrong or removed disappear. Your “Update now” above does not change the parent's link.",
            "ส่งลิงก์ปฏิทินของลูกให้ผู้ปกครองทาง LINE (ทุกคอร์สของลูก) อัปเดตเอง ไม่ซ้ำ คาบที่ผิดหรือถูกลบจะหายไปเอง และการกด อัปเดตทันที ด้านบนไม่ทำให้ลิงก์ของผู้ปกครองเปลี่ยน") + "</p>" +
          '<button type="button" class="btn btn--primary btn--sm" data-gn="line">📲 ' + L("Send the calendar link to the parent on LINE", "ส่งลิงก์ปฏิทินให้ผู้ปกครองทาง LINE") + "</button></div>" +
        '<p class="muted small">' + L("Want every change in Google within seconds, for all courses? ", "อยากให้ทุกคอร์สอัปเดตใน Google ภายในไม่กี่วินาที? ") + '<a href="#" data-gn="api">' + L("Connect the Google API (optional)", "เชื่อม Google API (ไม่บังคับ)") + "</a></p>" +
        '<div class="btnrow modal__foot"><button type="button" class="btn" data-gn="close">' + L("Close", "ปิด") + "</button></div></div>";
      cur = f;
    }
    var cur;
    function get(fresh) {
      return A.api("POST", "calfeeds", fresh ? { scope: "enrolment:" + enrId, new: true } : { scope: "enrolment:" + enrId })
        .then(function (r) { draw(r.feed, fresh); if (!dlg.open) dlg.showModal(); }).catch(function (er) { A.toast(er.message, "err"); dlg.remove(); });
    }
    dlg.addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-gn]"); if (!b) return;
      var k = b.getAttribute("data-gn"); ev.preventDefault();
      if (k === "close") { dlg.close(); dlg.remove(); }
      else if (k === "copy") {
        var link = A.feedUrl(cur), okc = function () { A.toast("✅ " + L("Copied", "คัดลอกแล้ว")); };
        var fall = function () { var t = document.createElement("textarea"); t.value = link; dlg.appendChild(t); t.select(); try { document.execCommand("copy"); okc(); } catch (x) { A.toast(link); } t.remove(); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(okc, fall); else fall();
      }
      else if (k === "now") { if (confirm(L("Make a new link? The old link's calendar turns empty: unsubscribe it in Google Calendar (Other calendars → ⋮ → Unsubscribe).", "สร้างลิงก์ใหม่? ปฏิทินจากลิงก์เดิมจะว่างเปล่า ให้ยกเลิกการติดตามใน Google Calendar (ปฏิทินอื่นๆ → ⋮ → ยกเลิกการติดตาม)"))) get(true); }
      else if (k === "line") {
        var ids = A.lineIds ? A.lineIds(e) : [];
        if (!ids.length) return A.toast(L("This family is not on LINE yet.", "ครอบครัวนี้ยังไม่ได้เชื่อม LINE"), "err");
        if (!confirm(L("Send the calendar link to the parent on LINE now?", "ส่งลิงก์ปฏิทินให้ผู้ปกครองทาง LINE ตอนนี้เลยไหม?"))) return;
        b.disabled = true;
        A.api("POST", "calfeeds", { scope: "student:" + e.studentId }).then(function (r) {
          var text = "📅 ตารางเรียนของ " + who + " ใน Google Calendar\n" +
            "กดลิงก์นี้ แล้วกด “เพิ่ม” (ทำครั้งเดียว):\n" + A.feedGoogleUrl(r.feed) + "\n\n" +
            "• ตารางจะอัปเดตเองเมื่อมีการเปลี่ยนวันเวลา ไม่มีนัดซ้ำ คาบที่ยกเลิกจะหายไปเอง (Google ดึงข้อมูลใหม่ทุก ๆ ไม่กี่ชั่วโมง)\n" +
            "• ถ้าเคยนำไฟล์ตารางเรียนเข้าปฏิทินเองมาก่อน กรุณาลบชุดเก่านั้นออก เพื่อไม่ให้เห็นซ้ำ\n\n" +
            "📅 " + who + "'s timetable in Google Calendar — tap the link and press Add (once). It updates by itself, never doubles; cancelled lessons disappear.";
          return A.api("POST", "line/send", { ids: ids, text: text });
        }).then(function (r) {
          b.disabled = false;
          A.toast(r && r.queued ? "✅ " + L("Sent on LINE", "ส่งทาง LINE แล้ว") : L("Not sent — the parent is not on LINE.", "ยังไม่ได้ส่ง — ผู้ปกครองยังไม่ได้เชื่อม LINE"), r && r.queued ? "" : "err");
        }).catch(function (er) { b.disabled = false; A.toast(er.message, "err"); });
      }
      else if (k === "api") { dlg.close(); dlg.remove(); A.gcalPanel(); }
    });
    get(false);
  };
  document.addEventListener("click", function (ev) {      // r77.038: one course -> Google Calendar (API if connected, else the course link)
    var c = ev.target.closest("[data-gccourse]"); if (!c) return;
    ev.preventDefault(); ev.stopPropagation();
    var id = c.getAttribute("data-gccourse");
    A.api("GET", "gcal").then(function (g) { if (g.connected) A.gcalRunNow(id); else A.gcalNoApi(id); }).catch(function () { A.gcalNoApi(id); });
  }, true);
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-gcbanner]"); if (!b) return;
    if (b.getAttribute("data-gcbanner") === "run") A.gcalRunNow(); else A.gcalPanel();
  });
})();
