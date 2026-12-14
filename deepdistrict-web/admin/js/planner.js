/* ==========================================================================
   DeepDistrict back office — Timetable planner (one place to change a course's timetable)
   Left: four plain questions — start from when, which days & times, which days there is no class,
   how many hours in total. Right: the new timetable, lesson by lesson, old date → new date.
   Lessons already taught never change. Lessons still to come get new dates in order; extra ones are
   archived (restorable), missing ones are added. Single lessons can still be edited one by one.
   Also: A.lessonSteps — the simple numbered timeline used on course pages, reports and here.
   ========================================================================== */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc;
  var WEEK = [1, 2, 3, 4, 5, 6, 0], PER = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4];
  function r2(n) { return Math.round((+n || 0) * 100) / 100; }
  function sortL(a, b) { return (a.date + (a.start || "")).localeCompare(b.date + (b.start || "")); }
  function when(x, yr) { return A.fmtDate(x.date, { weekday: "short", day: "numeric", month: "short", year: yr ? "numeric" : undefined }) + (x.start ? " " + x.start : ""); }

  /* ------------------------------------------------------------ simple numbered timeline
     points: [{date, start, hours, status, tag}] — grouped by month, one numbered square per lesson,
     a "today" line between past and future. tag: "new" | "moved" | "off" (no class) */
  /* the boxes can show Thai or English whatever the page language (remembered on this computer) */
  A.stepsLang = function (v) {
    if (!v && A._docLang) return A._docLang;      // inside a document: the document's language
    try { if (v) localStorage.setItem("dd-steps-lang", v); return localStorage.getItem("dd-steps-lang") || A.lang; } catch (e) { return v || A.lang; }
  };
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest && ev.target.closest("[data-stepslang]"); if (!b) return;
    A.stepsLang(b.getAttribute("data-stepslang")); if (A.route) A.route();
  });
  A.lessonSteps = function (points, opts) {
    opts = opts || {};
    var th = A.stepsLang() === "th", loc = th ? "th-TH" : "en-GB";
    var today = opts.today || A.today(), n = 0, months = {}, order = [], todayPut = false;
    points.slice().sort(sortL).forEach(function (p) { var m = p.date.slice(0, 7); if (!months[m]) { months[m] = []; order.push(m); } months[m].push(p); });
    if (!order.length) return "";
    var html = order.map(function (m) {
      var items = months[m].map(function (p) {
        var off = p.status === "cancelled" || p.status === "rescheduled", num = off ? "–" : ++n, cut = "";
        if (!todayPut && opts.showToday !== false && p.date >= today) { todayPut = true; if (n > 1 || off) cut = '<i class="lsx__today" title="' + esc(L("today", "วันนี้")) + '"></i>'; }
        var st = p.status === "scheduled" && p.date < today ? "overdue" : p.status;
        var pick = p.pick ? ' data-pick="' + esc(p.date) + '" role="button" tabindex="0"' : "";
        var tip = p.pick ? (p.tag === "off" ? L("No class this day — tap to put the lesson back", "งดเรียนวันนี้ — แตะเพื่อเอาคาบกลับมา") : L("Tap: no class this day (the lessons move on by one)", "แตะ: งดเรียนวันนี้ (คาบถัดไปเลื่อนต่อกันไป)")) + " · " : "";
        return cut + '<span class="lsx lsx--' + esc(st) + (p.tag ? " lsx--" + esc(p.tag) : "") + (p.pick ? " lsx--pick" : "") + '"' + pick + ' title="' + esc(tip + when(p, true) + " · " + A.num(p.hours) + L(" h", " ชม.") + " · " + (A.STATUS[p.status] ? A.statusName(p.status) : p.status)) + '"><small class="lsx__n">' + (off ? (th ? "งด" : "no class") : (th ? "คาบที่ " : "Lesson ") + num) + "</small><b>" + esc(A.parse(p.date).toLocaleDateString(loc, { day: "numeric", month: "short" })) + " " + (A.parse(p.date).getFullYear() + (th ? 543 : 0)) + "</b>" + (p.start ? '<small class="lsx__y">' + esc(p.start) + (th ? " น." : "") + "</small>" : "") + "</span>";
      }).join("");
      return '<div class="lsx-m"><div class="lsx-m__h">' + esc(A.parse(m + "-01").toLocaleDateString(loc, { month: "long", year: "numeric" })) + '</div><div class="lsx-m__row">' + items + "</div></div>";
    }).join("");
    var leg = opts.legend === false ? "" : '<div class="lsx-leg"><span class="lsx-leg__how">' + L("Each box: lesson number · date · year · start time", "ในแต่ละกล่อง: คาบที่ · วันที่ · ปี · เวลาเริ่ม") +
      (opts.plan ? "" : '<span class="lsx-lang" role="group" aria-label="' + esc(L("Language of the boxes", "ภาษาในกล่อง")) + '"><button type="button" data-stepslang="th"' + (th ? ' class="is-on"' : "") + '>ไทย</button><button type="button" data-stepslang="en"' + (th ? "" : ' class="is-on"') + ">English</button></span>") + "</span>" + '<span class="lsx lsx--done"><b></b></span>' + L("learned", "เรียนแล้ว") +
      '<span class="lsx lsx--scheduled"><b></b></span>' + L("booked", "นัดแล้ว") + '<span class="lsx lsx--noshow"><b></b></span>' + L("no-show", "ขาด") +
      (opts.plan ? '<span class="lsx lsx--scheduled lsx--moved"><b></b></span>' + L("new date", "วันใหม่") + '<span class="lsx lsx--scheduled lsx--new"><b></b></span>' + L("added", "เพิ่ม") : '<span class="lsx lsx--overdue"><b></b></span>' + L("past, not updated", "ยังไม่อัปเดต")) +
      '<span class="lsx-leg__today"></span>' + L("today", "วันนี้") + "</div>";
    return '<div class="lsx-wrap">' + html + "</div>" + leg;
  };

  /* lesson dates from a weekly plan that can skip days. days: {weekday: {start, hours}} */
  A.planDates = function (from, days, hours, skip) {
    var out = [], d = A.parse(from), need = r2(hours), guard = 0, off = {};
    (skip || []).forEach(function (x) { off[x] = 1; });
    if (!Object.keys(days).length || need <= 0) return out;
    while (need > 0.001 && guard++ < 1200) {
      var iso = A.iso(d), slot = days[d.getDay()];
      if (slot && !off[iso] && +slot.hours > 0) { var h = Math.min(+slot.hours, need); out.push({ date: iso, start: slot.start, hours: r2(h) }); need = r2(need - h); }
      d.setDate(d.getDate() + 1);
    }
    return out;
  };

  /* ------------------------------------------------------------ plan maths (shared by the planner and "Fit all")
     Taught lessons stay. Lessons still to come are matched to the new dates: one already on a planned date+time
     stays (the oldest of any doubles), the others take the free dates in order, leftovers are removed. */
  function pkey(pt) { return pt.map(function (x) { return x.day + x.start + x.end; }).sort().join(); }
  function patternFrom(days) {
    return WEEK.filter(function (k) { return days[k]; }).map(function (k) { return { day: k, start: days[k].start, end: A.fromMin(A.toMin(days[k].start) + Math.round(days[k].hours * 60)) }; });
  }
  function computePlan(e, S, all, today) {
    var cut = S.from < today ? S.from : today, past = S.past || {};
    var coming = all.filter(function (s) { return s.status === "scheduled" && (s.date >= cut || past[s.id] === "replan"); });
    var keep = all.filter(function (s) { return coming.indexOf(s) === -1 && s.status !== "cancelled" && s.status !== "rescheduled" && past[s.id] !== "cancel"; });
    var fixedH = r2(keep.reduce(function (t, s) { return t + (+s.hours || 0); }, 0));
    var toPlan = Math.max(0, r2(S.total - fixedH));
    var gen = A.planDates(S.from, S.days, toPlan, S.skip);
    var rows = [], moved = 0, added = 0, removed = 0, dups = 0, used = {}, pairs = [];
    var byKey = function (a, b) { return a.date === b.date && (a.start || "") === b.start; };
    var older = coming.slice().sort(function (x, y) { return String(x.createdAt || "").localeCompare(String(y.createdAt || "")); });
    gen.forEach(function (b, i) { var a = older.filter(function (s) { return !used[s.id] && byKey(s, b); })[0]; if (a) { used[a.id] = 1; pairs[i] = a; } });
    var spare = coming.filter(function (s) { return !used[s.id]; });
    gen.forEach(function (b, i) { if (!pairs[i] && spare.length) { pairs[i] = spare.shift(); used[pairs[i].id] = 1; } });
    gen.forEach(function (b, i) {
      var a = pairs[i], k = !a ? "new" : (a.date !== b.date || (a.start || "") !== b.start || +a.hours !== +b.hours) ? "moved" : "same";
      if (k === "new") added++; else if (k === "moved") moved++;
      rows.push({ a: a, b: b, k: k });
    });
    spare.forEach(function (a) { removed++; var dup = coming.some(function (s) { return s !== a && used[s.id] && byKey(s, a); }); if (dup) dups++; rows.push({ a: a, b: null, k: "removed", dup: dup }); });
    return { coming: coming, keep: keep, fixedH: fixedH, toPlan: toPlan, gen: gen, rows: rows, moved: moved, added: added, removed: removed, dups: dups };
  }
  /* write a computed plan onto the records (in memory — the caller saves) */
  function applyPlan(e, p, opt) {
    var now = new Date().toISOString(), started = opt.started, reason = opt.reason || "";
    var past = opt.past || {};
    Object.keys(past).forEach(function (id) {               // lessons whose date has passed but were never updated
      var s = A.byId("sessions", id), v = past[id];
      if (!s || s.status !== "scheduled") return;
      if (v === "done" || v === "noshow") { s.status = v; s.updatedAt = now; s.updatedBy = A.me && A.me.id; }
      else if (v === "cancel") Object.assign(s, { status: "cancelled", reason: reason || L("Not held", "ไม่ได้เรียน"), cancelledAt: now, cancelledBy: A.me && A.me.id, autoDone: false });
    });
    p.rows.forEach(function (r) {
      if (r.k === "removed") { A.remove("sessions", r.a.id); return; }
      if (r.k === "new") {
        var ns = { id: A.uid("s"), enrolmentId: e.id, date: r.b.date, start: r.b.start, hours: r.b.hours, status: "scheduled", mode: e.mode, location: e.location || "", teacherId: e.teacherId, createdAt: now };
        if (started) ns.addedReason = reason || L("Timetable re-planned", "วางแผนตารางเรียนใหม่");
        A.db.sessions.push(ns); return;
      }
      if (r.k === "moved") {
        var s = r.a;
        if (started && !s.changedFrom) s.changedFrom = { date: s.date, start: s.start || "", hours: s.hours };
        if (started && reason) s.changeReason = reason;
        s.date = r.b.date; s.start = r.b.start; s.hours = r.b.hours; delete s.timeTBC; s.updatedAt = now;
      }
    });
  }
  function candsOf(e, p) { return p.gen.map(function (g) { return { id: "new", enrolmentId: e.id, date: g.date, start: g.start, hours: g.hours, teacherId: e.teacherId, mode: e.mode, location: e.location || "", _stu: e.studentId }; }); }

  /* the starting state of the planner for a course (fit: keep the package, start from the next lesson to come) */
  function startState(e, all, today, fit) {
    var taught = all.filter(A.counts), futureSched = all.filter(function (s) { return s.status === "scheduled" && s.date >= today; });
    var lastTaught = taught.length ? taught[taught.length - 1].date : "", days = {};
    (e.pattern || []).forEach(function (p) { if (p.start && !days[p.day]) days[p.day] = { start: p.start, hours: r2(A.slotHours(p)) || 1 }; });
    if (!Object.keys(days).length) futureSched.concat(all).forEach(function (s) { var k = A.parse(s.date).getDay(); if (s.start && !days[k]) days[k] = { start: s.start, hours: +s.hours || 1 }; });
    var S = { from: futureSched.length ? futureSched[0].date : (lastTaught && lastTaught >= today ? A.addDays(lastTaught, 1) : A.addDays(today, 1)),
              days: days, skip: (e.daysOff || []).slice(), total: r2(e.hours), reason: "", fee: false };
    if (fit) {
      var firstComing = all.filter(function (s) { return s.status === "scheduled"; })[0];
      if (firstComing) S.from = firstComing.date < today ? today : firstComing.date;
      S.reason = L("Package is " + A.num(e.hours) + " h — timetable fitted", "แพ็กเกจ " + A.num(e.hours) + " ชม. — ปรับตารางให้ตรง");
    }
    return S;
  }

  /* does this course's timetable not match its package? (booked + learned ≠ package, or a lesson entered twice) */
  A.fitIssue = function (e) {
    if (!e || e.status !== "active" || A.isFinished(e) || !(+e.hours > 0)) return null;
    var all = A.sessionsOf(e.id), seen = {}, dups = 0, sched = 0, used = 0;
    all.forEach(function (s) {
      if (s.status === "scheduled") { sched += +s.hours || 0; var k = s.date + "|" + (s.start || ""); if (seen[k]) dups++; seen[k] = 1; }
      else if (A.counts(s)) used += +s.hours || 0;
    });
    var booked = r2(used + sched), over = booked > +e.hours + 0.001, under = booked < +e.hours - 0.001 && sched > 0;
    if (!over && !under && !dups) return null;
    return { booked: booked, total: r2(e.hours), dups: dups, over: over, under: under };
  };
  /* the plan "Fit to the package" would make for a course, without any dialog */
  A.fitPlanFor = function (e) {
    var all = A.sessionsOf(e.id).slice().sort(sortL), today = A.today(), S = startState(e, all, today, true);
    if (!Object.keys(S.days).length) return null;
    return { e: e, S: S, all: all, today: today, p: computePlan(e, S, all, today), started: all.some(A.counts) };
  };
  /* hours the course would have if every booked lesson stays (doubles counted once) */
  function keepAllHours(all) {
    var seen = {}, h = 0;
    all.forEach(function (s) {
      if (s.status === "cancelled" || s.status === "rescheduled") return;
      if (s.status === "scheduled") { var k = s.date + "|" + (s.start || ""); if (seen[k]) return; seen[k] = 1; }
      h += +s.hours || 0;
    });
    return r2(h);
  }
  function changeText(p) {
    var t = [p.removed - p.dups ? "−" + (p.removed - p.dups) + L(" removed", " นำออก") : "", p.dups ? "−" + p.dups + L(" double", " คาบซ้ำ") : "", p.added ? "+" + p.added + L(" added", " เพิ่ม") : "", p.moved ? p.moved + L(" new date", " เปลี่ยนวัน") : ""].filter(Boolean).join(" · ");
    return t || L("no lesson changes", "คาบไม่เปลี่ยน");
  }
  /* fit many courses at once — one summary (each course: on/off, total hours − / +), one confirmation, one save */
  A.fitAll = function (list) {
    var plans = list.map(A.fitPlanFor).filter(function (x) { return x && x.p.rows.some(function (r) { return r.k !== "same"; }); });
    if (!plans.length) return A.toast(L("Nothing to fit — every timetable already matches its package.", "ไม่มีอะไรต้องปรับ — ตารางทุกคอร์สตรงกับแพ็กเกจแล้ว"));
    plans.forEach(function (x) { x.on = true; });
    var body = '<p>' + L("Each timetable is changed so the lessons add up to the total hours. Lessons already learned never change; removed lessons are archived (restorable). Change a total with − / + (it also changes the package), untick a course to leave it, or press 🗓 to change its days and times.", "ตารางจะถูกปรับให้ชั่วโมงรวมตรงกับจำนวนชั่วโมงทั้งหมด คาบที่เรียนแล้วไม่เปลี่ยน คาบที่นำออกเก็บถาวร (กู้คืนได้) ปรับชั่วโมงด้วย − / + (เปลี่ยนแพ็กเกจด้วย) เอาเครื่องหมายออกเพื่อข้ามคอร์สนั้น หรือกด 🗓 เพื่อเปลี่ยนวันและเวลา") +
      '</p><table class="tbl tbl--compact fit-tbl"><thead><tr><th></th><th>' + L("Course", "คอร์ส") + "</th><th>" + L("Booked", "นัดไว้") + "</th><th>" + L("Total hours", "ชั่วโมงทั้งหมด") + "</th><th>" + L("Change", "การเปลี่ยนแปลง") + "</th><th></th></tr></thead><tbody>" +
      plans.map(function (x, i) { var f = A.fitIssue(x.e) || {}, step = +(x.S.days[Object.keys(x.S.days)[0]] || {}).hours || 1;
        return '<tr data-fr="' + i + '"><td><input type="checkbox" data-fi="' + i + '" checked aria-label="include"></td><td>' + esc(A.enrolmentLabel(x.e)) + "</td><td>" + A.num(f.booked) + L(" h", " ชม.") + "</td>" +
          '<td class="fit-h"><button type="button" class="btn btn--xs" data-fs="' + i + '" data-d="-' + step + '">−</button><input type="number" min="0" step="0.5" data-fh="' + i + '" value="' + x.S.total + '"><button type="button" class="btn btn--xs" data-fs="' + i + '" data-d="' + step + '">+</button>' +
          '<small class="muted" data-fpk="' + i + '"></small></td><td data-fc="' + i + '">' + changeText(x.p) + '</td><td><button type="button" class="btn btn--xs btn--ghost" data-fo="' + i + '" title="' + esc(L("Days, times, start date…", "วัน เวลา วันเริ่ม…")) + '">🗓</button></td></tr>'; }).join("") + "</tbody></table>";
    function recalc(i, v) {
      var x = plans[i]; x.S.total = Math.max(0, r2(v)); x.p = computePlan(x.e, x.S, x.all, x.today);
      var row = document.querySelector('dialog.confirm-card [data-fr="' + i + '"]'); if (!row) return;
      row.querySelector("[data-fh]").value = x.S.total;
      row.querySelector("[data-fc]").textContent = changeText(x.p);
      row.querySelector("[data-fpk]").textContent = r2(x.S.total) !== r2(x.e.hours) ? L(" package " + A.num(x.e.hours) + " → " + A.num(x.S.total), " แพ็กเกจ " + A.num(x.e.hours) + " → " + A.num(x.S.total)) : "";
    }
    function onClick(ev) {
      var t = ev.target, b = t.closest && t.closest("dialog.confirm-card [data-fs]");
      if (b) { var i = +b.getAttribute("data-fs"); return recalc(i, plans[i].S.total + +b.getAttribute("data-d")); }
      var o = t.closest && t.closest("dialog.confirm-card [data-fo]");
      if (o) { var x = plans[+o.getAttribute("data-fo")], back = document.querySelector("dialog.confirm-card [data-cc=back]"); if (back) back.click(); A.planTimetable(x.e, { fit: true, total: x.S.total }); }
    }
    function onChange(ev) {
      var t = ev.target;
      if (t.matches && t.matches("dialog.confirm-card [data-fh]")) recalc(+t.getAttribute("data-fh"), t.value);
      if (t.matches && t.matches("dialog.confirm-card [data-fi]")) { var x = plans[+t.getAttribute("data-fi")]; x.on = t.checked; t.closest("tr").classList.toggle("is-off", !t.checked); }
    }
    document.addEventListener("click", onClick, true); document.addEventListener("change", onChange, true);
    A.confirmCard(L("Fit " + plans.length + " timetable(s)?", "ปรับตาราง " + plans.length + " คอร์ส?"), body, L("Fit them", "ปรับเลย"), L("Cancel", "ยกเลิก")).then(function (yes) {
      document.removeEventListener("click", onClick, true); document.removeEventListener("change", onChange, true);
      var go = plans.filter(function (x) { return x.on; });
      if (!yes || !go.length) return;
      var cands = [], ignore = [];
      go.forEach(function (x) { cands = cands.concat(candsOf(x.e, x.p)); ignore = ignore.concat(x.p.coming.map(function (s) { return s.id; })); });
      A.clashOK(cands, ignore).then(function (ok) {
        if (!ok) return;
        go.forEach(function (x) {
          var was = x.e.hours, reason = r2(x.S.total) !== r2(was) ? L("Total hours " + A.num(was) + " → " + A.num(x.S.total) + " — timetable fitted", "ชั่วโมงรวม " + A.num(was) + " → " + A.num(x.S.total) + " — ปรับตารางให้ตรง") : x.S.reason;
          applyPlan(x.e, x.p, { started: x.started, reason: reason });
          if (r2(x.S.total) !== r2(was)) x.e.hours = r2(x.S.total);
          A.logAct("Fitted the timetable of " + A.enrolmentLabel(x.e) + " to " + x.e.hours + " h" + (was !== x.e.hours ? " (package " + was + " → " + x.e.hours + ")" : "") + ": " + x.p.moved + " new date, " + x.p.added + " added, " + x.p.removed + " removed (" + x.p.dups + " double)");
        });
        A.save().then(function (saved) { if (saved) { A.toast(L(go.length + " timetable(s) fitted", "ปรับตารางแล้ว " + go.length + " คอร์ส")); A.route(); } });
      });
    });
  };


  /* ------------------------------------------------------------ course controls: everything about lessons & hours in one row,
     right on the course page (and the learner page). Each button does one thing and shows what will happen first. */
  A.courseControls = function (e) {
    if (!e || !A.isStaff() || !A.canEditEnrolment(e) || A.isFinished(e) || e.status === "cancelled") return "";
    var all = A.sessionsOf(e.id), today = A.today();
    var od = all.filter(function (s) { return s.status === "scheduled" && s.date < today; }).length, f = A.fitIssue(e);
    var b = function (act, ico, label, cls) { return '<button type="button" class="cc-btn' + (cls ? " " + cls : "") + '" data-act="' + act + '" data-enr="' + e.id + '"><i>' + ico + "</i>" + label + "</button>"; };
    return '<div class="cctl">' +
      '<div class="cctl__hours"><span>' + L("Total hours", "ชั่วโมงทั้งหมด") + "</span>" +
        '<button type="button" class="cctl__step" data-act="lesson-minus" data-enr="' + e.id + '" title="' + esc(L("Remove the last lesson", "ลดคาบสุดท้ายออก 1 คาบ")) + '">−</button>' +
        "<b>" + A.num(e.hours) + "<small>" + L(" h", " ชม.") + "</small></b>" +
        '<button type="button" class="cctl__step" data-act="lesson-plus" data-enr="' + e.id + '" title="' + esc(L("Add one lesson at the end", "เพิ่มคาบต่อท้าย 1 คาบ")) + '">+</button>' +
        '<small class="muted">' + L("− / + one lesson", "ลด / เพิ่ม ทีละคาบ") + "</small></div>" +
      '<div class="cctl__acts">' +
        (f ? b("fit-package", "⚖", L("Fit to " + A.num(e.hours) + " h", "ปรับให้ตรง " + A.num(e.hours) + " ชม."), "cc-btn--warn") : "") +
        (od ? b("plan-past", "⏰", L(od + " past lesson(s) to update", "คาบที่ผ่านแล้ว " + od + " คาบ ยังไม่อัปเดต"), "cc-btn--warn") : "") +
        b("plan-days", "📅", L("Days & times", "วันและเวลาเรียน")) +
        b("plan-off", "🚫", L("No class on…", "งดเรียนวันที่…")) +
        b("plan-from", "⏭", L("Start / restart date", "วันเริ่ม / เริ่มใหม่")) +
        b("plan-single", "✏️", L("Edit one lesson", "แก้ไขทีละคาบ")) +
      "</div></div>";
  };

  /* + / − one lesson: a short card says exactly which lesson and what happens to the package (and the fee, if wanted) */
  A.quickLesson = function (e, dir) {
    if (!e || !A.canEditEnrolment(e)) return;
    var all = A.sessionsOf(e.id).slice().sort(sortL), today = A.today(), S = startState(e, all, today, false), started = all.some(A.counts);
    var live = all.filter(function (s) { return s.status !== "cancelled" && s.status !== "rescheduled"; }), last = live[live.length - 1];
    var lesson, h;
    if (dir > 0) {
      if (!Object.keys(S.days).length) return A.toast(L("Set the days & times first.", "กรุณาตั้งวันและเวลาเรียนก่อน"), "err");
      var after = last && last.date >= today ? A.addDays(last.date, 1) : A.addDays(today, 1);
      var per = +S.days[Object.keys(S.days)[0]].hours || 1;
      lesson = A.planDates(after, S.days, 9999, S.skip)[0];
      if (!lesson) return;
      h = +lesson.hours || per;
    } else {
      lesson = all.filter(function (s) { return s.status === "scheduled" && s.date >= today; }).pop();
      if (!lesson) return A.toast(L("There is no lesson still to come to remove.", "ไม่มีคาบที่ยังไม่ได้เรียนให้ลดออก"), "err");
      h = +lesson.hours || 0;
    }
    var newH = Math.max(0, r2(+e.hours + dir * h)), rate = +e.rate || 0, newFee = Math.max(0, r2(newH * rate - (+e.discount || 0)));
    var body = '<div class="ql"><div class="ql__l ' + (dir > 0 ? "is-add" : "is-del") + '"><span>' + (dir > 0 ? L("New lesson", "คาบใหม่") : L("Lesson removed (archived, restorable)", "คาบที่นำออก (เก็บถาวร กู้คืนได้)")) + "</span><b>" + esc(when(lesson, true)) + "</b><small>" + A.num(h) + L(" h", " ชม.") + "</small></div>" +
      '<p class="ql__pk">' + L("Package", "แพ็กเกจ") + " <b>" + A.num(e.hours) + " → " + A.num(newH) + L(" h", " ชม.") + "</b></p>" +
      (A.isAdmin() && rate ? '<label class="ql__fee"><input type="checkbox" data-qlfee> ' + L("Also change the fee ", "ปรับค่าเรียนด้วย ") + A.money(e.fee) + " → <b>" + A.money(newFee) + "</b></label>" : "") +
      (started ? '<label class="ql__why">' + L("Reason (optional, shown on the lesson)", "เหตุผล (ไม่บังคับ แสดงที่คาบ)") + '<input type="text" data-qlwhy></label>' : "") + "</div>";
    var fee = false, why = "";
    function grab(ev) { var t = ev.target; if (t.matches && t.matches("[data-qlfee]")) fee = t.checked; if (t.matches && t.matches("[data-qlwhy]")) why = t.value; }
    document.addEventListener("change", grab, true); document.addEventListener("input", grab, true);
    A.confirmCard(dir > 0 ? L("Add one lesson?", "เพิ่ม 1 คาบ?") : L("Remove the last lesson?", "ลดคาบสุดท้าย 1 คาบ?"), body, dir > 0 ? L("Add lesson", "เพิ่มคาบ") : L("Remove lesson", "ลดคาบ"), L("Cancel", "ยกเลิก")).then(function (yes) {
      document.removeEventListener("change", grab, true); document.removeEventListener("input", grab, true);
      if (!yes) return;
      var go = function () {
        var hoursWas = e.hours, now = new Date().toISOString(), reason = String(why || "").trim();
        if (dir > 0) {
          var ns = { id: A.uid("s"), enrolmentId: e.id, date: lesson.date, start: lesson.start, hours: h, status: "scheduled", mode: e.mode, location: e.location || "", teacherId: e.teacherId, createdAt: now };
          if (started) ns.addedReason = reason || L("One lesson added", "เพิ่ม 1 คาบ");
          A.db.sessions.push(ns);
        } else A.remove("sessions", lesson.id);
        e.hours = newH;
        if (fee && A.isAdmin()) { e.fee = newFee; delete e.feeTBD; }
        A.logAct((dir > 0 ? "Added one lesson " + lesson.date + " to " : "Removed the last lesson " + lesson.date + " from ") + A.enrolmentLabel(e) + ", hours " + hoursWas + " → " + e.hours + (fee ? ", fee updated" : "") + (reason ? " · " + reason : ""));
        A.save().then(function (saved) { if (saved) { A.toast(dir > 0 ? L("Lesson added", "เพิ่มคาบแล้ว") : L("Lesson removed", "ลดคาบแล้ว")); A.route(); } });
      };
      if (dir > 0) A.clashOK([{ id: "new", enrolmentId: e.id, date: lesson.date, start: lesson.start, hours: h, teacherId: e.teacherId, mode: e.mode, location: e.location || "", _stu: e.studentId }], []).then(function (ok) { if (ok) go(); });
      else go();
    });
  };

  /* ------------------------------------------------------------ the planner */
  A.planTimetable = function (e, opts) {
    opts = opts || {};
    if (!e) return;
    if (!A.canEditEnrolment(e)) return A.toast(L("Only an admin or this learner's teacher can change the timetable.", "เฉพาะผู้ดูแลระบบหรือครูของนักเรียนคนนี้เท่านั้นที่เปลี่ยนตารางเรียนได้"), "err");
    var all = A.sessionsOf(e.id).slice().sort(sortL), today = A.today();
    var taught = all.filter(A.counts), started = taught.length > 0;
    var futureSched = all.filter(function (s) { return s.status === "scheduled" && s.date >= today; });
    var lastTaught = taught.length ? taught[taught.length - 1].date : "";
    var S = startState(e, all, today, opts.fit), keepH = keepAllHours(all);
    if (opts.total != null) S.total = r2(opts.total);
    var fitReason0 = S.reason;
    S.focus = opts.focus || "";
    S.past = {};
    function pastN() { return Object.keys(S.past).filter(function (k) { return S.past[k] !== "keep"; }).length; }
    function overdue() { var cut = S.from < today ? S.from : today; return all.filter(function (s) { return s.status === "scheduled" && s.date < cut; }); }

    function plan() {
      var p = computePlan(e, S, all, today);
      p.changed = p.moved + p.added + p.removed > 0 || r2(S.total) !== r2(e.hours) || pkey(patternOf()) !== pkey(e.pattern || []) || JSON.stringify(S.skip) !== JSON.stringify(e.daysOff || []) || pastN() > 0;
      return p;
    }
    function patternOf() { return patternFrom(S.days); }
    function perStep() { var ks = Object.keys(S.days); return ks.length ? +S.days[ks[0]].hours || 1 : 1; }

    var dlg = document.createElement("dialog"); dlg.className = "modal tt-modal pl-modal";
    var FT = { days: L("Days & times", "วันและเวลาเรียน"), off: L("No class on…", "งดเรียนวันที่…"), from: L("Start / restart date", "วันเริ่ม / เริ่มใหม่"), past: L("Past lessons to update", "คาบที่ผ่านแล้วยังไม่อัปเดต"), hours: L("Total hours", "ชั่วโมงทั้งหมด") };
    dlg.innerHTML = '<div class="modal__box"><header><h2>🗓 ' + (FT[S.focus] || L("Timetable", "ตารางเรียน")) + ' <small class="muted">' + esc(A.enrolmentLabel(e)) + '</small></h2><button type="button" class="ibtn" data-x aria-label="Close">✕</button></header>' +
      '<div class="tt-body">' + (opts.fit ? '<div class="pl-fit" data-fitbox></div>' : "") + '<div class="pl-strip" data-strip></div><div class="pl-grid"><div class="pl-left" data-left></div><div class="pl-right" data-right></div></div></div>' +
      '<footer><button type="button" class="btn btn--ghost" data-single>✏️ ' + L("Edit single lessons instead", "แก้ไขทีละคาบแทน") + '</button><span class="spacer"></span>' +
      '<button type="button" class="btn" data-x>' + L("Cancel", "ยกเลิก") + '</button><button type="button" class="btn btn--primary" data-save></button></footer></div>';
    document.body.appendChild(dlg);
    function close() { dlg.close(); dlg.remove(); }

    function drawStrip() {
      var cH = r2(all.filter(function (s) { return s.status === "scheduled"; }).reduce(function (t, s) { return t + (+s.hours || 0); }, 0)), tH = r2(taught.reduce(function (t, s) { return t + (+s.hours || 0); }, 0));
      dlg.querySelector("[data-strip]").innerHTML =
        '<div><span>' + L("Learned", "เรียนแล้ว") + "</span><b>" + taught.length + L(" lessons", " คาบ") + " · " + A.num(tH) + L(" h", " ชม.") + "</b><small>" + L("never change", "ไม่ถูกเปลี่ยน") + "</small></div>" +
        '<div><span>' + L("Booked", "นัดไว้") + "</span><b>" + all.filter(function (s) { return s.status === "scheduled"; }).length + L(" lessons", " คาบ") + " · " + A.num(cH) + L(" h", " ชม.") + "</b><small>" + L("can be re-planned", "วางแผนใหม่ได้") + "</small></div>" +
        '<div><span>' + L("Package", "แพ็กเกจ") + "</span><b>" + A.num(e.hours) + L(" h", " ชม.") + "</b><small>" + (A.isAdmin() && +e.fee ? A.money(e.fee) : "&nbsp;") + "</small></div>";
    }
    function drawFit() {
      var box = dlg.querySelector("[data-fitbox]"); if (!box) return;
      var chip = function (h, label) { return '<button type="button" class="btn btn--xs' + (r2(S.total) === r2(h) ? " btn--primary" : "") + '" data-tot="' + h + '">' + label + "</button>"; };
      box.innerHTML = "<p>✓ " + L("The timetable is fitted to <b>" + A.num(S.total) + " h</b>. Want a different total? Pick one or use − / + in step 4. Days, times, start date and no-class days can be changed on the left — the right side updates at once.", "ปรับตารางให้เป็น <b>" + A.num(S.total) + " ชม.</b> แล้ว ต้องการจำนวนอื่น เลือกด้านล่างหรือกด − / + ในข้อ 4 เปลี่ยนวัน เวลา วันเริ่ม และวันที่ไม่มีเรียนได้ทางซ้าย ทางขวาเปลี่ยนตามทันที") + "</p>" +
        '<div class="pl-fit__opts">' + chip(r2(e.hours), L("Package " + A.num(e.hours) + " h", "ตามแพ็กเกจ " + A.num(e.hours) + " ชม.")) +
        (r2(keepH) !== r2(e.hours) ? chip(keepH, L("Keep every booked lesson — " + A.num(keepH) + " h", "เก็บทุกคาบที่นัดไว้ — " + A.num(keepH) + " ชม.")) : "") + "</div>";
    }
    function drawLeft() {
      var p = plan(), od = overdue(), OPT = [["keep", L("leave as is", "คงไว้")], ["done", L("learned ✓", "เรียนแล้ว ✓")], ["noshow", L("no-show", "ขาดเรียน")], ["replan", L("move to a new date", "เลื่อนไปวันใหม่")], ["cancel", L("cancel (not counted)", "ยกเลิก (ไม่นับ)")]];
      var odHtml = od.length ? '<div class="pl-q pl-past" data-q="past"><h3><i>!</i>' + L("Past lessons not updated", "คาบที่ผ่านไปแล้วแต่ยังไม่อัปเดต") + " (" + od.length + ")</h3>" +
        '<div class="pl-past__all">' + L("All:", "ทั้งหมด:") + " " + OPT.map(function (o) { return '<button type="button" class="btn btn--xs" data-pastall="' + o[0] + '">' + o[1] + "</button>"; }).join("") + "</div>" +
        od.map(function (x) { var v = S.past[x.id] || "keep";
          return '<div class="pl-past__row"><span>' + esc(when(x, true)) + " · " + A.num(x.hours) + L(" h", " ชม.") + '</span><select data-past="' + x.id + '">' + OPT.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select></div>"; }).join("") +
        '<p class="pl-hint">' + L("“Move to a new date” puts the lesson into the new plan; “cancel” frees its hours for a new lesson.", "“เลื่อนไปวันใหม่” = นำคาบนี้ไปจัดในตารางใหม่ · “ยกเลิก” = คืนชั่วโมงให้ไปจัดคาบใหม่") + "</p></div>" : "";
      var n = 0, step = function () { return "<i>" + (++n) + "</i>"; };
      var offHtml = '<div class="pl-q" data-q="off"><h3>' + step() + L("No class on", "งดเรียนวันที่") + "</h3>" +
        '<p class="pl-hint pl-hint--top">👉 ' + L("Easiest: tap the lesson in “New timetable”. Or pick a date here:", "ง่ายที่สุด: แตะคาบใน “ตารางเรียนใหม่” หรือเลือกวันที่ตรงนี้:") + "</p>" +
        '<div class="pl-off"><input type="date" data-offdate min="' + esc(S.from) + '"><button type="button" class="btn btn--sm" data-offadd>+ ' + L("Add", "เพิ่ม") + "</button></div>" +
        (S.skip.length ? '<div class="pl-chips">' + S.skip.slice().sort().map(function (d) { return '<span class="pl-chip">' + esc(A.fmtDate(d, { weekday: "short", day: "numeric", month: "short" })) + '<button type="button" data-offdel="' + d + '" aria-label="' + esc(L("put the lesson back", "เอาคาบกลับมา")) + '">×</button></span>'; }).join("") + "</div>" : "") +
        '<p class="pl-hint">' + L("The lesson of that day moves to the next class day, so the total hours stay the same. No make-up wanted? Press “− 1 lesson” under the timetable.", "คาบของวันนั้นจะเลื่อนไปวันเรียนถัดไป ชั่วโมงรวมเท่าเดิม ถ้าไม่ต้องการชดเชย กด “− 1 คาบ” ใต้ตาราง") + "</p></div>";
      var reasonHtml = started ? '<div class="pl-q" data-q="reason"><h3>' + step() + L("Reason", "เหตุผล") + ' <small class="muted">' + L("shown on the moved lessons", "แสดงที่คาบที่เลื่อน") + '</small></h3><label class="tt-reason"><input type="text" name="reason" value="' + esc(S.reason) + '"></label></div>' : "";
      var moreOpen = S.focus === "days" || S.focus === "from" || S.focus === "hours" || opts.fit || !Object.keys(S.days).length;
      var moreHtml = '<details class="pl-more" data-more' + (moreOpen ? " open" : "") + '><summary>⚙ ' + L("Change days & times, start date", "เปลี่ยนวัน เวลาเรียน หรือวันเริ่ม") + "</summary>" +
        '<div class="pl-q" data-q="days"><h3>' + L("Days & times", "วันและเวลาเรียน") + '</h3><div class="pl-dayrow">' + WEEK.map(function (k) {
          return '<button type="button" data-day="' + k + '" aria-pressed="' + !!S.days[k] + '">' + esc(A.dayName(k)) + "</button>";
        }).join("") + "</div>" +
        (Object.keys(S.days).length ? '<div class="pl-times">' + WEEK.filter(function (k) { return S.days[k]; }).map(function (k) {
          var on = S.days[k];
          return '<div class="pl-time"><b>' + esc(A.dayName(k, true)) + '</b><input type="time" data-time="' + k + '" value="' + esc(on.start) + '"><select data-hrs="' + k + '">' + PER.concat(PER.indexOf(+on.hours) === -1 ? [+on.hours] : []).map(function (h) { return '<option value="' + h + '"' + (+on.hours === h ? " selected" : "") + ">" + A.num(h) + L(" h", " ชม.") + "</option>"; }).join("") + "</select></div>";
        }).join("") + "</div>" : '<p class="pl-hint">' + L("Tap the days the learner comes.", "แตะเลือกวันที่มาเรียน") + "</p>") + "</div>" +
        '<div class="pl-q" data-q="from"><h3>' + L("Start from", "เริ่มตั้งแต่วันที่") + '</h3><input type="date" data-f="from" value="' + esc(S.from) + '">' +
          '<p class="pl-hint">' + L("The first lesson of the new plan. Lessons already learned stay as they are.", "คาบแรกของแผนใหม่ คาบที่เรียนไปแล้วคงเดิม") + "</p></div>" +
        '<div class="pl-q" data-q="hours"><h3>' + L("Total hours of the course", "ชั่วโมงเรียนทั้งหมด") + '</h3><div class="pl-hours"><input type="number" min="0" step="0.5" data-f="total" value="' + S.total + '"><span>' + L("h", "ชม.") + "</span>" +
          (r2(S.total) !== r2(e.hours) ? '<button type="button" class="btn btn--xs btn--ghost" data-hreset>' + L("back to ", "กลับเป็น ") + A.num(e.hours) + "</button>" : "") + "</div>" +
          '<p class="pl-hint">' + L(A.num(p.fixedH) + " h learned / kept + " + A.num(p.toPlan) + " h to plan", "เรียนแล้ว/คงไว้ " + A.num(p.fixedH) + " ชม. + วางแผนใหม่ " + A.num(p.toPlan) + " ชม.") + "</p></div></details>";
      var left = dlg.querySelector("[data-left]");
      left.innerHTML = odHtml + offHtml + reasonHtml + moreHtml;
      if (started) A.reasonChips({ elements: { reason: dlg.querySelector("[name=reason]") } }, "reason");
      var more = left.querySelector("[data-more]");
      more.addEventListener("toggle", function () { S.moreOpen = more.open; });
      if (S.moreOpen != null) more.open = S.moreOpen || !Object.keys(S.days).length;
    }
    function drawRight() {
      var p = plan(), right = dlg.querySelector("[data-right]"), btn = dlg.querySelector("[data-save]");
      var lastGen = p.gen.length ? p.gen[p.gen.length - 1].date : S.from;
      var live = p.keep.map(function (k) { var v = S.past[k.id]; return v === "done" || v === "noshow" ? Object.assign({}, k, { status: v }) : k; })
        .concat(p.gen.map(function (g, i) { return { date: g.date, start: g.start, hours: g.hours, status: "scheduled", pick: true, tag: p.rows[i].k === "new" ? "new" : p.rows[i].k === "moved" ? "moved" : "" }; }))
        .concat(S.skip.filter(function (d) { return d >= S.from && d <= lastGen; }).map(function (d) {
          var slot = S.days[A.parse(d).getDay()] || {};
          return { date: d, start: slot.start || "", hours: slot.hours || 0, status: "cancelled", tag: "off", pick: true };
        }));
      var lastD = live.filter(function (x) { return x.tag !== "off"; }).sort(sortL).pop();
      var per = perStep(), rate = +e.rate || 0, newFee = Math.max(0, r2(S.total * rate - (+e.discount || 0)));
      var stepper = '<div class="pl-total"><span>' + L("Total hours", "ชั่วโมงทั้งหมด") + '</span><button type="button" class="btn" data-hstep="-' + per + '" title="' + esc(L("one lesson less", "ลด 1 คาบ")) + '">− ' + L("1 lesson", "1 คาบ") + "</button><b>" + A.num(S.total) + L(" h", " ชม.") + '</b><button type="button" class="btn" data-hstep="' + per + '" title="' + esc(L("one lesson more", "เพิ่ม 1 คาบ")) + '">+ ' + L("1 lesson", "1 คาบ") + "</button>" +
        (r2(S.total) !== r2(e.hours) ? '<small class="muted">' + L("package " + A.num(e.hours) + " → " + A.num(S.total) + " h", "แพ็กเกจ " + A.num(e.hours) + " → " + A.num(S.total) + " ชม.") + "</small>" +
          (A.isAdmin() && rate ? '<label class="pl-fee"><input type="checkbox" data-fee' + (S.fee ? " checked" : "") + "> " + L("Update the fee to ", "ปรับค่าเรียนเป็น ") + "<b>" + A.money(newFee) + "</b> <span class=muted>(" + L("now ", "ตอนนี้ ") + A.money(e.fee) + ")</span></label>" : "") : "") + "</div>";
      var tags = (p.moved ? '<span class="pl-tag pl-tag--moved">' + p.moved + L(" new date", " เปลี่ยนวัน") + "</span>" : "") + (p.added ? '<span class="pl-tag pl-tag--new">+' + p.added + L(" added", " เพิ่ม") + "</span>" : "") +
        (p.removed ? '<span class="pl-tag pl-tag--del">−' + p.removed + L(" removed", " นำออก") + (p.dups ? L(" (" + p.dups + " double)", " (ซ้ำ " + p.dups + ")") : "") + "</span>" : "");
      var head = !Object.keys(S.days).length ? '<p class="alert">' + L("Choose at least one day (⚙ Change days & times).", "เลือกวันเรียนอย่างน้อย 1 วัน (⚙ เปลี่ยนวัน เวลาเรียน)") + "</p>"
        : '<div class="pl-sum"><b>' + p.gen.length + "</b> " + L("lessons to come", "คาบที่จะเรียน") + " · <b>" + A.num(p.gen.reduce(function (t, g) { return t + g.hours; }, 0)) + "</b> " + L("h", "ชม.") +
          (p.gen.length ? " · " + esc(A.fmtDate(p.gen[0].date, { day: "numeric", month: "short" })) + " → <b>" + esc(A.fmtDate(p.gen[p.gen.length - 1].date, { day: "numeric", month: "short", year: "numeric" })) + "</b>" : "") + "</div>" +
          (tags ? '<div class="pl-tags">' + tags + "</div>" : "");
      var changedRows = p.rows.filter(function (r) { return r.k !== "same"; });
      right.innerHTML = '<h3 class="pl-rh">' + L("New timetable", "ตารางเรียนใหม่") + "</h3>" +
        '<p class="pl-tap" data-taphint>👆 ' + L("<b>Tap a lesson</b> to skip that day (no class) — the lessons after it move on by one. Tap again to put it back.", "<b>แตะที่คาบ</b> เพื่องดเรียนวันนั้น — คาบถัดไปจะเลื่อนต่อกันไป แตะอีกครั้งเพื่อเอากลับ") + "</p>" +
        head + A.lessonSteps(live, { plan: true }) + stepper +
        (changedRows.length ? '<div class="pl-list"><h4>' + L("What changes", "สิ่งที่เปลี่ยน") + '</h4><table class="tbl tbl--compact"><thead><tr><th>' + L("Was", "เดิม") + "</th><th></th><th>" + L("New", "ใหม่") + "</th></tr></thead><tbody>" + changedRows.map(function (r) {
          return '<tr class="pl-r--' + r.k + '"><td>' + (r.a ? esc(when(r.a)) : '<span class="muted">' + L("(new lesson)", "(คาบใหม่)") + "</span>") + "</td><td>→</td><td>" +
            (r.b ? "<b>" + esc(when(r.b)) + "</b>" + (r.a && +r.b.hours !== +r.a.hours ? " · " + A.num(r.b.hours) + L(" h", " ชม.") : "") : '<span class="neg">' + (r.dup ? L("double — removed", "คาบซ้ำ — นำออก") : L("removed (archived)", "นำออก (เก็บถาวร)")) + "</span>") + "</td></tr>";
        }).join("") + "</tbody></table></div>" : "") +
        (lastD ? '<p class="pl-end">' + L("Course ends on ", "เรียนจบวันที่ ") + "<b>" + esc(A.fmtDate(lastD.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })) + "</b></p>" : "");
      btn.disabled = false;
      btn.classList.toggle("is-idle", !p.changed);
      btn.textContent = p.changed ? L("Save new timetable", "บันทึกตารางเรียนใหม่") : L("Save (nothing changed yet)", "บันทึก (ยังไม่มีการเปลี่ยนแปลง)");
    }
    function redraw(left) { if (left) { drawLeft(); drawFit(); } drawRight(); }

    dlg.addEventListener("click", function (ev) {
      var t = ev.target;
      if (t.closest("[data-x]")) return close();
      if (t.closest("[data-single]")) { close(); return A.editTimetable(e); }
      var d = t.closest("[data-day]");
      if (d) { var k = +d.getAttribute("data-day"); if (S.days[k]) delete S.days[k]; else { var first = S.days[Object.keys(S.days)[0]]; S.days[k] = { start: first ? first.start : "17:00", hours: first ? first.hours : 1 }; } return redraw(true); }
      if (t.closest("[data-offadd]")) { var v = dlg.querySelector("[data-offdate]").value; if (v && S.skip.indexOf(v) === -1) S.skip.push(v); return redraw(true); }
      var od = t.closest("[data-offdel]"); if (od) { S.skip = S.skip.filter(function (x) { return x !== od.getAttribute("data-offdel"); }); return redraw(true); }
      var hs = t.closest("[data-hstep]"); if (hs) { S.total = Math.max(0, r2(S.total + +hs.getAttribute("data-hstep"))); return redraw(true); }
      var pa = t.closest("[data-pastall]"); if (pa) { overdue().forEach(function (x) { S.past[x.id] = pa.getAttribute("data-pastall"); }); return redraw(true); }
      var tt = t.closest("[data-tot]"); if (tt) { S.total = r2(tt.getAttribute("data-tot")); if (r2(S.total) === r2(e.hours)) S.fee = false; return redraw(true); }
      if (t.closest("[data-hreset]")) { S.total = r2(e.hours); S.fee = false; return redraw(true); }
      var pk = t.closest("[data-pick]"); if (pk) return toggleSkip(pk.getAttribute("data-pick"));
      if (t.closest("[data-save]")) save();
    });
    dlg.addEventListener("keydown", function (ev) {
      var pk = ev.target.closest && ev.target.closest("[data-pick]");
      if (pk && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); toggleSkip(pk.getAttribute("data-pick")); }
    });
    function toggleSkip(d) {
      if (S.skip.indexOf(d) === -1) S.skip.push(d); else S.skip = S.skip.filter(function (x) { return x !== d; });
      redraw(true);
      var again = dlg.querySelector('[data-pick="' + d + '"]'); if (again) again.focus();
    }
    dlg.addEventListener("change", function (ev) {
      var t = ev.target;
      if (t.matches("[data-f=from]") && t.value) { S.from = t.value; return redraw(true); }
      if (t.matches("[data-f=total]")) { S.total = Math.max(0, r2(t.value)); return redraw(true); }
      if (t.matches("[data-time]")) { S.days[t.getAttribute("data-time")].start = t.value || "17:00"; return redraw(false); }
      if (t.matches("[data-hrs]")) { S.days[t.getAttribute("data-hrs")].hours = +t.value; return redraw(true); }
      if (t.matches("[data-fee]")) { S.fee = t.checked; return; }
      if (t.matches("[data-past]")) { S.past[t.getAttribute("data-past")] = t.value; return redraw(true); }
    });
    dlg.addEventListener("input", function (ev) { if (ev.target.name === "reason") S.reason = ev.target.value; });
    dlg.addEventListener("cancel", function (ev) { ev.preventDefault(); close(); });

    function save() {
      var p = plan(), reason = String(S.reason || "").trim();
      if (!Object.keys(S.days).length) return A.toast(L("Choose at least one day first (⚙ Change days & times).", "กรุณาเลือกวันเรียนก่อน (⚙ เปลี่ยนวัน เวลาเรียน)"), "err");
      if (!p.changed) {
        var h = dlg.querySelector("[data-taphint]"); if (h) { h.classList.remove("is-flash"); void h.offsetWidth; h.classList.add("is-flash"); }
        return A.toast(L("Nothing has changed yet — tap the lesson to skip in “New timetable”, or change the days / hours.", "ยังไม่มีอะไรเปลี่ยน — แตะคาบที่จะงดใน “ตารางเรียนใหม่” หรือเปลี่ยนวัน / ชั่วโมง"), "err");
      }
      if (opts.fit && reason === fitReason0 && r2(S.total) !== r2(e.hours)) reason = L("Total hours " + A.num(e.hours) + " → " + A.num(S.total) + " — timetable fitted", "ชั่วโมงรวม " + A.num(e.hours) + " → " + A.num(S.total) + " — ปรับตารางให้ตรง");
      if (started && (p.moved || p.removed) && !reason) { A.toast(L("Please choose a reason — it is shown on the moved lessons.", "กรุณาเลือกเหตุผล — จะแสดงที่คาบที่เลื่อน"), "err"); var ri = dlg.querySelector("[name=reason]"); if (ri) ri.focus(); return; }
      A.clashOK(candsOf(e, p), p.coming.map(function (s) { return s.id; })).then(function (ok) {
        if (!ok) return;
        var pastDone = {}; overdue().forEach(function (x) { var v = S.past[x.id]; if (v && v !== "keep" && v !== "replan") pastDone[x.id] = v; });
        applyPlan(e, p, { started: started, reason: reason, past: pastDone });
        e.pattern = patternOf();
        if (S.skip.length || e.daysOff) e.daysOff = S.skip.slice().sort();
        var hoursWas = e.hours;
        if (r2(S.total) !== r2(e.hours)) { e.hours = r2(S.total); if (S.fee && A.isAdmin()) { e.fee = Math.max(0, r2(S.total * (+e.rate || 0) - (+e.discount || 0))); delete e.feeTBD; } }
        if (!started && p.gen.length) e.start = p.gen[0].date;
        A.logAct("Re-planned the timetable of " + A.enrolmentLabel(e) + " from " + S.from + ": " + p.moved + " new date, " + p.added + " added, " + p.removed + " removed" +
          (hoursWas !== e.hours ? ", hours " + hoursWas + " → " + e.hours : "") + (S.skip.length ? ", no class " + S.skip.join(" ") : "") + (pastN() ? ", " + pastN() + " past lesson(s) updated" : "") + (reason ? " · " + reason : ""));
        A.save().then(function (saved) {
          if (saved) { close(); A.toast(L("New timetable saved", "บันทึกตารางเรียนใหม่แล้ว")); A.route(); }
          else A.toast(L("Not saved — please try again.", "ยังไม่ได้บันทึก — กรุณาลองอีกครั้ง"), "err");
        }).catch(function (err) { A.toast(L("Not saved: ", "บันทึกไม่สำเร็จ: ") + (err && err.message || ""), "err"); });
      });
    }
    drawStrip(); drawLeft(); drawFit(); drawRight();
    dlg.showModal();
  };
})();
