/* ==========================================================================
   DeepDistrict back office — timetables
   • weekly patterns with a different time on each day (e.g. Mon 09:00–10:30,
     Tue 14:00–15:00, Wed 19:00–20:30)
   • automatic lesson generation until the purchased hours are filled
   • clash detection (same teacher, same learner, same room) with a
     confirm-or-go-back pop-up
   • one colour per teacher
   ========================================================================== */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc;

  /* ------------------------------------------------------------ time helpers */
  A.toMin = function (t) { var p = String(t || "00:00").split(":"); return (+p[0] || 0) * 60 + (+p[1] || 0); };
  A.fromMin = function (m) { m = Math.max(0, Math.round(m)); return A.pad(Math.floor(m / 60) % 24) + ":" + A.pad(m % 60); };
  A.endOf = function (s) { return s.start ? A.fromMin(A.toMin(s.start) + (+s.hours || 0) * 60) : ""; };
  // a lesson can be on the timetable before its time is known: it shows "time to be confirmed"
  A.span = function (s) { return s.start ? s.start + "–" + A.endOf(s) : A.L("time TBC", "รอระบุเวลา"); };
  A.slotHours = function (sl) { return Math.max(0, (A.toMin(sl.end) - A.toMin(sl.start)) / 60); };
  /* r77.030: do the coming lessons follow the saved days & times? (editing the days does not move lessons by itself) */
  A.patternKey = function (p) { return (p || []).filter(function (x) { return x && x.start; }).map(function (x) { return x.day + "@" + x.start + "-" + (x.end || ""); }).sort().join(","); };
  A.patternMismatch = function (e) {
    if (!e || e.status !== "active") return null;
    var pat = (e.pattern || []).filter(function (p) { return p.start && A.slotHours(p) > 0; });
    if (!pat.length) return null;
    var today = A.today(), days = {};
    pat.forEach(function (p) { days[+p.day] = 1; });
    var coming = A.db.sessions.filter(function (s) { return s.enrolmentId === e.id && s.status === "scheduled" && s.date >= today; });
    if (!coming.length) return null;
    var off = coming.filter(function (s) { return !days[A.parse(s.date).getDay()] && !s.changedFrom && !s.makeUpFor && !s.addedReason; });
    var seen = {}; coming.forEach(function (s) { seen[A.parse(s.date).getDay()] = 1; });
    var missing = Object.keys(days).filter(function (d) { return !seen[d]; });
    var bad = (off.length && off.length * 2 >= coming.length) || (missing.length && coming.length >= 2 * Object.keys(days).length);
    return bad ? { off: off.length, missing: missing.map(Number), coming: coming.length } : null;
  };
  A.mismatchNote = function (e) {
    var m = A.patternMismatch(e); if (!m) return "";
    var DN = A.lang === "th" ? ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"] : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    return '<div class="mm-note"><p>⚠ <b>' + A.esc(L("The calendar does not follow the days you set", "ปฏิทินยังไม่ตรงกับวันเรียนที่ตั้งไว้")) + "</b> · " + A.esc(A.patternText(e.pattern)) +
      (m.missing.length ? "<br>" + A.esc(L("No coming lessons on: ", "ยังไม่มีคาบในวัน: ") + m.missing.map(function (d) { return DN[d]; }).join(", ")) : "") + "</p>" +
      '<button class="btn btn--primary btn--sm" data-act="edit-timetable" data-enr="' + e.id + '">🗓 ' + A.esc(L("Move the coming lessons to these days", "ย้ายคาบที่จะถึงให้ตรงวันเรียน")) + "</button></div>";
  };
  A.patternText = function (pattern) {
    return (pattern || []).slice().sort(function (a, b) { return ((a.day + 6) % 7) - ((b.day + 6) % 7) || A.toMin(a.start) - A.toMin(b.start); })
      .map(function (sl) { return A.dayName(sl.day) + " " + sl.start + "–" + sl.end; }).join(", ");
  };

  /* ------------------------------------------------------------ teacher colours */
  var PALETTE = ["#2457e6", "#0e9f6e", "#d97706", "#9333ea", "#db2777", "#0891b2", "#65a30d", "#dc2626", "#4f46e5", "#a16207"];
  A.teacherColor = function (id) {
    if (!id) return "#64748b";
    var staff = A.people("staff").map(function (u) { return u.id; }).sort();
    var i = staff.indexOf(id);
    if (i === -1) { i = 0; for (var k = 0; k < id.length; k++) i = (i * 31 + id.charCodeAt(k)) % 997; }
    return PALETTE[i % PALETTE.length];
  };

  /* ------------------------------------------------------------ generate lessons from a weekly pattern */
  // opts.endBy: "hours" (default — fill opts.hours), "count" (opts.count lessons) or "date" (every slot up to opts.to)
  A.generateLessons = function (enr, opts) {
    var pattern = (opts.pattern || []).filter(function (sl) { return A.slotHours(sl) > 0; });
    var by = opts.endBy || "hours", need = by === "hours" ? Math.round((+opts.hours || 0) * 100) / 100 : 1e9, out = [];
    var maxN = by === "count" ? Math.floor(+opts.count || 0) : 1e9;
    if (!pattern.length || need <= 0 || maxN <= 0 || (by === "date" && (!opts.to || opts.to < opts.from))) return out;
    var d = A.parse(opts.from), guard = 0;
    while (need > 0.001 && out.length < maxN && guard++ < 800 && !(by === "date" && A.iso(d) > opts.to)) {
      var today = pattern.filter(function (sl) { return +sl.day === d.getDay(); }).sort(function (a, b) { return A.toMin(a.start) - A.toMin(b.start); });
      for (var i = 0; i < today.length && need > 0.001 && out.length < maxN; i++) {
        var h = Math.min(A.slotHours(today[i]), need);
        out.push({ id: A.uid("s"), enrolmentId: enr.id, date: A.iso(d), start: today[i].start, hours: Math.round(h * 100) / 100, status: "scheduled",
          mode: today[i].mode || enr.mode, location: today[i].location || enr.location || "", teacherId: enr.teacherId, createdAt: new Date().toISOString() });
        need = Math.round((need - h) * 100) / 100;
      }
      d.setDate(d.getDate() + 1);
    }
    return out;
  };


  /* ------------------------------------------------------------ change marks
     Every moved, cancelled, changed or replacement lesson carries a symbol and a line that says what it replaces
     and why — the same everywhere (calendar, tables, reports, text, the calendar feed). */
  function whenOf(x) { return x ? A.fmtDate(x.date, { weekday: "short", day: "numeric", month: "short", year: "2-digit" }) + (x.start ? " " + x.start : "") : "–"; }
  A.lessonMarks = function (s) {
    var out = [], L = A.L, byId = function (id) { return id && A.byId("sessions", id); };
    var why = function (x) { return x && x.reason ? " · " + L("reason: ", "เหตุผล: ") + x.reason : ""; };
    if (s.status === "cancelled") { var rb = byId(s.replacedBy); out.push({ k: "cancelled", icon: "✕", label: L("Cancelled", "ยกเลิก"), text: (s.reason ? L("Reason: ", "เหตุผล: ") + s.reason : L("No reason given", "ไม่ระบุเหตุผล")) + (rb ? " · " + L("new lesson ", "คาบใหม่ ") + whenOf(rb) : " · " + L("hours to schedule", "ชั่วโมงรอนัดใหม่")) }); }
    if (s.status === "rescheduled") { var to = byId(s.movedTo); out.push({ k: "moved", icon: "↪", label: L("Moved", "ย้ายแล้ว"), text: L("moved to ", "ย้ายไป ") + whenOf(to) + why(s) }); }
    if (s.movedFrom) { var fr = byId(s.movedFrom); out.push({ k: "replace", icon: "↩", label: L("Moved lesson", "คาบที่ย้ายมา"), text: L("replaces ", "แทนคาบ ") + whenOf(fr) + why(fr) }); }
    if (s.makeUpFor) { var mk = byId(s.makeUpFor); out.push({ k: "makeup", icon: "↺", label: L("Make-up", "คาบชดเชย"), text: L("replaces ", "แทนคาบ ") + whenOf(mk) + why(mk) }); }
    if (s.changedFrom) out.push({ k: "changed", icon: "✎", label: L("Time changed", "เปลี่ยนเวลา"), text: L("was ", "เดิม ") + whenOf(s.changedFrom) + (s.changedFrom.hours != null && +s.changedFrom.hours !== +s.hours ? " · " + A.num(s.changedFrom.hours) + L(" h", " ชม.") : "") + (s.changeReason ? " · " + L("reason: ", "เหตุผล: ") + s.changeReason : "") });
    if (s.extraHours) out.push({ k: "extra", icon: "+", label: L("Extra hours", "ชั่วโมงชดเชย"), text: "+" + A.num(s.extraHours) + L(" h added (make-up)", " ชม. (ชดเชย)") });
    if (s.afterPause) out.push({ k: "pause", icon: "↻", label: L("Rebooked", "นัดใหม่"), text: L("rebooked after time off", "นัดใหม่หลังหยุดเรียน") });
    return out;
  };
  /* compact: symbol + label (title = the full line); full: symbol + label + the line */
  A.markHtml = function (s, full) {
    return A.lessonMarks(s).map(function (m) {
      return '<span class="lm lm--' + m.k + '" title="' + A.esc(m.label + " — " + m.text) + '"><i>' + A.esc(m.icon) + "</i>" + A.esc(m.label) + (full ? '<em>' + A.esc(m.text) + "</em>" : "") + "</span>";
    }).join(full ? "" : " ");
  };
  A.markText = function (s) { return A.lessonMarks(s).map(function (m) { return m.icon + " " + m.label + ": " + m.text; }).join(" | "); };

  /* ready-made reasons in groups: tap one to start the box with it, then type more after the dash (or type your own).
     Stored as plain text ("ครูลาป่วย — ไข้หวัด"); the key is read from the part before the dash. */
  A.REASON_GROUPS = function () {
    var L = A.L;
    return [
      [L("Teacher", "ครู"), [["teacher_sick", "🤒", L("Teacher is sick", "ครูลาป่วย")], ["teacher", "🧑‍🏫", L("Teacher on leave / other duty", "ครูลากิจ / ติดภารกิจ")],
        ["teacher_swap", "🔁", L("Change of teacher", "เปลี่ยนครูผู้สอน")]]],
      [L("Learner", "ผู้เรียน"), [["sick", "🤧", L("Learner is sick", "ผู้เรียนลาป่วย")], ["personal", "📝", L("Learner on personal leave", "ผู้เรียนลากิจ")],
        ["school", "🏫", L("School exam or activity", "ติดสอบ / กิจกรรมโรงเรียน")], ["activity", "🏅", L("Outside activity / competition", "ติดกิจกรรมนอกโรงเรียน / แข่งขัน")],
        ["travel", "✈️", L("Travelling / out of town", "เดินทาง / ไปต่างจังหวัด")], ["family", "👨‍👩‍👧", L("Family matter", "ติดธุระครอบครัว")],
        ["noshow", "🚫", L("Did not come, no notice", "ไม่มาเรียนโดยไม่แจ้ง")]]],
      [L("Parent", "ผู้ปกครอง"), [["parent_cancel", "🙅", L("Parent cancelled this lesson", "ผู้ปกครองแจ้งงดเรียน")], ["parent", "🙋", L("Parent asked to change the time", "ผู้ปกครองขอเปลี่ยนเวลา")]]],
      [L("Technical", "เทคนิค"), [["online", "📶", L("Zoom / internet problem", "Zoom / อินเทอร์เน็ตมีปัญหา")], ["power", "🔌", L("Power cut / device broken", "ไฟฟ้าดับ / อุปกรณ์เสีย")]]],
      [L("Centre", "ศูนย์"), [["holiday", "🎌", L("Public holiday", "วันหยุดนักขัตฤกษ์")], ["centre", "🏢", L("Centre closed / room not free", "ศูนย์ปิด / ห้องเรียนไม่ว่าง")],
        ["weather", "🌧️", L("Heavy rain / flood / traffic", "ฝนตกหนัก / น้ำท่วม / รถติด")], ["plan", "🗓️", L("Timetable adjustment", "ปรับตารางเรียนให้เหมาะสม")],
        ["makeup", "↺", L("Make-up / extra lesson", "เรียนชดเชย / เพิ่มชั่วโมง")]]]];
  };
  A.REASONS = function () { return A.REASON_GROUPS().reduce(function (all, g) { return all.concat(g[1]); }, []); };
  A.reasonKey = function (text) {
    var head = String(text || "").split(" — ")[0].trim();
    var r = A.REASONS().filter(function (x) { return x[2] === head || x[2] === String(text || "").trim(); })[0];
    return r ? r[0] : "other";
  };
  A.reasonChips = function (form, name) {
    var inp = form.elements[name]; if (!inp) return;
    inp.setAttribute("placeholder", A.L("Details (optional) — or type your own reason", "รายละเอียด (ไม่บังคับ) — หรือพิมพ์เหตุผลเอง"));
    var sel = document.createElement("select"); sel.className = "rs-select"; sel.setAttribute("aria-label", A.L("Reason", "เหตุผล"));
    sel.innerHTML = '<option value="">' + A.esc(A.L("— Choose a reason —", "— เลือกเหตุผล —")) + "</option>" + A.REASON_GROUPS().map(function (g) {
      return '<optgroup label="' + A.esc(g[0]) + '">' + g[1].map(function (r) { return '<option value="' + A.esc(r[2]) + '">' + r[1] + " " + A.esc(r[2]) + "</option>"; }).join("") + "</optgroup>";
    }).join("") + '<option value="__own">✏️ ' + A.esc(A.L("Other — type it", "อื่น ๆ — พิมพ์เอง")) + "</option>";
    inp.parentNode.insertBefore(sel, inp);
    function head() { return inp.value.split(" — ")[0].trim(); }
    function rest() { return inp.value.indexOf(" — ") >= 0 ? inp.value.slice(inp.value.indexOf(" — ") + 3) : (A.REASONS().some(function (r) { return r[2] === inp.value.trim(); }) ? "" : inp.value); }
    function mark() { var h = head(); sel.value = A.REASONS().some(function (r) { return r[2] === h; }) ? h : (inp.value.trim() ? "__own" : ""); }
    sel.addEventListener("change", function () {
      var r = rest();
      if (sel.value === "__own" || !sel.value) inp.value = r;
      else inp.value = r ? sel.value + " — " + r : sel.value;
      inp.dispatchEvent(new Event("input", { bubbles: true }));
      if (sel.value === "__own") inp.focus();
    });
    inp.addEventListener("input", mark); mark();
  };
  /* colour class for a lesson with a change (calendar, tables) */
  A.markClass = function (s) { var m = A.lessonMarks(s)[0]; return m ? " mk mk--" + m.k : ""; };
  A.markIcons = function (s) { return A.lessonMarks(s).map(function (m) { return m.icon; }).join(""); };

  /* ------------------------------------------------------------ clashes */
  function overlaps(a, b) {
    if (!a.start || !b.start) return false;          // no time yet: cannot clash
    if (a.date !== b.date) return false;
    var a1 = A.toMin(a.start), a2 = a1 + (+a.hours || 0) * 60, b1 = A.toMin(b.start), b2 = b1 + (+b.hours || 0) * 60;
    return a1 < b2 && b1 < a2;
  }
  function info(s) {
    var e = s.enrolmentId && A.byId("enrolments", s.enrolmentId);
    return { teacherId: s.teacherId || (e && e.teacherId), studentId: (e && e.studentId) || s._stu, course: s.courseCode || (e && e.courseCode) };
  }
  A.findConflicts = function (cands, ignoreIds) {
    var ignore = {}; (ignoreIds || []).forEach(function (id) { ignore[id] = 1; });
    cands.forEach(function (c) { if (c.id) ignore[c.id] = 1; });
    var others = A.db.sessions.concat(A.db.busy || []).filter(function (s) { return !ignore[s.id] && (s.status === "scheduled" || s.status === "done"); });
    var found = [];
    cands.forEach(function (c, ci) {
      var ic = info(c);
      others.concat(cands.slice(ci + 1)).forEach(function (o) {
        if (!overlaps(c, o)) return;
        var io = info(o), why = [];
        if (ic.teacherId && ic.teacherId === io.teacherId) why.push("teacher");
        if (ic.studentId && ic.studentId === io.studentId) why.push("student");
        if (c.location && o.location && c.mode !== "online" && o.mode !== "online" && c.location.trim().toLowerCase() === o.location.trim().toLowerCase()) why.push("room");
        if (why.length) found.push({ cand: c, other: o, why: why });
      });
    });
    return found;
  };
  A.describe = function (s) {
    var i = info(s);
    return A.fmtDate(s.date, { weekday: "short", day: "numeric", month: "short" }) + " " + A.span(s) + " · " + (i.course || "") + " · " + A.userName(i.teacherId) +
      (i.studentId && A.byId("users", i.studentId) ? " · " + A.userName(i.studentId) : "") + " · " + A.modeName(s.mode) + (s.location ? " (" + s.location + ")" : "");
  };
  A.modeName = function (m) { return { online: L("Online (Zoom)", "ออนไลน์ (Zoom)"), onsite: L("Onsite", "ที่แล็บ"), hybrid: L("Hybrid", "ไฮบริด") }[m] || m || ""; };

  /* Pop-up: show clashes and let the person confirm or go back. */
  A.confirmConflicts = function (cands, proceed, ignoreIds, onBack) {
    var list = A.findConflicts(cands, ignoreIds);
    if (!list.length) return proceed();
    var WHY = { teacher: L("same teacher", "ครูคนเดียวกัน"), student: L("same learner", "ผู้เรียนคนเดียวกัน"), room: L("same room", "ห้องเดียวกัน") };
    var dlg = document.createElement("dialog"); dlg.className = "modal modal--warn";
    dlg.innerHTML = '<div class="modal__box"><header><h2>⚠ ' + L("Time clash — please check", "เวลาชนกัน — กรุณาตรวจสอบ") + '</h2></header><div class="clash-list">' +
      '<p>' + L(list.length + " clash(es) found. Check before you confirm:", "พบเวลาชนกัน " + list.length + " รายการ กรุณาตรวจสอบก่อนยืนยัน:") + "</p><ul>" +
      list.slice(0, 12).map(function (c) {
        return "<li><b>" + esc(c.why.map(function (w) { return WHY[w]; }).join(" · ")) + '</b><span class="clash-new">' + L("New: ", "ใหม่: ") + esc(A.describe(c.cand)) + '</span><span class="clash-old">' + L("Already booked: ", "มีอยู่แล้ว: ") + esc(A.describe(c.other)) + "</span></li>";
      }).join("") + (list.length > 12 ? "<li>… +" + (list.length - 12) + "</li>" : "") + "</ul></div>" +
      '<footer><span class="spacer"></span><button type="button" class="btn" data-back>' + L("Go back and change", "กลับไปแก้ไข") + '</button><button type="button" class="btn btn--danger" data-ok>' + L("Confirm anyway", "ยืนยันตามนี้") + "</button></footer></div>";
    document.body.appendChild(dlg);
    function close() { dlg.close(); dlg.remove(); }
    function back() { close(); if (onBack) onBack(); }
    dlg.querySelector("[data-back]").addEventListener("click", back);
    dlg.querySelector("[data-ok]").addEventListener("click", function () { close(); proceed(); });
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); back(); });
    dlg.showModal();
    dlg.querySelector("[data-back]").focus();
  };
  /* Promise form for use inside A.form onSave: true = go ahead, false = keep the form open */
  /* ------------------------------------------------------------ change the start date: re-plan the lessons not yet taught
     Lessons already taught (or cancelled / moved) stay exactly as they are. The lessons still to come are given new
     dates from the new first date, following the weekly days and times, filling the same hours. Staff action only. */
  A.shiftPlan = function (e, first, pattern) {
    var today = A.today(), from = first < today ? first : today;
    var mov = A.sessionsOf(e.id).filter(function (s) { return s.status === "scheduled" && !A.counts(s) && s.date >= from; })
      .sort(function (a, b) { return (a.date + (a.start || "")).localeCompare(b.date + (b.start || "")); });
    var hrs = Math.round(mov.reduce(function (t, s) { return t + (+s.hours || 0); }, 0) * 100) / 100;
    var gen = hrs > 0 ? A.generateLessons(e, { pattern: pattern, from: first, hours: hrs }) : A.generateLessons(e, { pattern: pattern, from: first, endBy: "count", count: mov.length });
    var taught = A.sessionsOf(e.id).filter(function (s) { return A.counts(s); }).length;
    return { mov: mov, gen: gen, hours: hrs, taught: taught, started: taught > 0 };
  };
  /* r77.032: the course's regular days & times changed -> the coming lessons follow them automatically
     (lessons already taught, cancelled or moved one by one stay as they are; moved lessons keep ✎ and the old date). */
  A.followPattern = function (e) {
    var today = A.today(), pat = (e.pattern || []).filter(function (p) { return p.start && A.slotHours(p) > 0; });
    var coming = A.sessionsOf(e.id).filter(function (s) { return s.status === "scheduled" && !A.counts(s) && s.date >= today && !s.movedFrom && !s.makeUpFor && !s.changedFrom; });   // r77.042: lessons moved one by one and make-ups stay put
    if (!pat.length || !coming.length) { A.toast(L("Saved", "บันทึกแล้ว")); return; }
    var pl = A.shiftPlan(e, coming[0].date, pat);
    pl.mov = pl.mov.filter(function (s) { return s.date >= today; });
    if (!pl.gen.length) return A.toast(L("No dates found with these days & times — lessons were not moved.", "ไม่พบวันเรียนตามวันเวลาที่ตั้ง — ยังไม่ได้ย้ายคาบ"), "err");
    var same = pl.mov.length === pl.gen.length && pl.mov.every(function (s, i) { return s.date === pl.gen[i].date && (s.start || "") === pl.gen[i].start; });
    if (same) { A.toast(L("Saved · lessons already follow these days", "บันทึกแล้ว · คาบตรงกับวันเรียนอยู่แล้ว")); return; }
    var reason = L("Regular days & times changed", "เปลี่ยนวันเวลาเรียนปกติ"), now = new Date().toISOString(), moved = 0;
    var cands = pl.gen.map(function (x) { return Object.assign({}, x, { _stu: e.studentId }); });
    /* r77.042: never move lessons without asking — show what will change and wait for "Move" */
    var nMove = pl.mov.filter(function (s, i) { var g = pl.gen[i]; return !g || s.date !== g.date || (s.start || "") !== g.start; }).length;
    var nDrop = Math.max(0, pl.mov.length - pl.gen.length), nAdd = Math.max(0, pl.gen.length - pl.mov.length);
    var html = "<p>" + A.esc(L("The regular days & times are now " + A.patternText(pat) + ". Move the coming lessons to match?", "วันเวลาเรียนปกติเป็น " + A.patternText(pat) + " แล้ว ย้ายคาบที่จะถึงให้ตรงไหม?")) + "</p><ul>" +
      "<li>" + A.esc(L(nMove + " coming lesson(s) move", "ย้าย " + nMove + " คาบที่จะถึง")) + "</li>" +
      (nAdd ? "<li>" + A.esc(L(nAdd + " lesson(s) added", "เพิ่ม " + nAdd + " คาบ")) + "</li>" : "") +
      (nDrop ? "<li>" + A.esc(L(nDrop + " extra lesson(s) removed", "นำออก " + nDrop + " คาบที่เกิน")) + "</li>" : "") +
      "<li>" + A.esc(L("Lessons already taught, moved one by one or make-ups stay as they are.", "คาบที่เรียนแล้ว คาบที่ย้ายทีละคาบ และคาบชดเชย ไม่เปลี่ยน")) + "</li></ul>";
    return A.confirmCard(L("Move the coming lessons?", "ย้ายคาบที่จะถึง?"), html, L("Move lessons", "ย้ายคาบ"), L("Keep lessons as they are", "ไม่ย้าย คงคาบเดิม")).then(function (yes) {
      if (!yes) { A.toast(L("Saved · lessons were not moved", "บันทึกแล้ว · ไม่ได้ย้ายคาบ")); A.route(); return "kept"; }
      return A.clashOK(cands, pl.mov.map(function (s) { return s.id; }));
    }).then(function (ok) {
      if (ok === "kept") return;
      if (!ok) { A.toast(L("Lessons were not moved — open 🗓 Timetable to choose other times.", "ยังไม่ได้ย้ายคาบ — เปิด 🗓 ตารางเรียน เพื่อเลือกเวลาอื่น"), "err"); A.route(); return; }
      pl.mov.forEach(function (s, i) {
        var g = pl.gen[i];
        if (!g) { A.remove("sessions", s.id); return; }
        if (s.date !== g.date || (s.start || "") !== g.start) {
          moved++;
          if (pl.started && !s.changedFrom) s.changedFrom = { date: s.date, start: s.start || "", hours: s.hours };
          if (pl.started) s.changeReason = reason;
        }
        s.date = g.date; s.start = g.start; s.hours = g.hours; delete s.timeTBC; s.updatedAt = now;
      });
      pl.gen.slice(pl.mov.length).forEach(function (g) { A.db.sessions.push(g); });
      if (!pl.started) e.start = pl.gen[0].date;
      A.logAct("Days & times of " + A.enrolmentLabel(e) + " changed to " + A.patternText(pat) + ": " + moved + " coming lesson(s) moved");
      return A.save().then(function (saved) {
        if (!saved) return A.toast(L("Lessons not moved — please try again.", "ยังไม่ได้ย้ายคาบ — กรุณาลองอีกครั้ง"), "err");
        A.toast("✅ " + L("Saved · " + moved + " coming lesson(s) moved to " + A.patternText(pat), "บันทึกแล้ว · ย้าย " + moved + " คาบที่จะถึงไปเป็น " + A.patternText(pat)));
        A.route();
      });
    });
  };
  A.changeStart = function (e) {
    if (!A.canEditEnrolment(e)) return A.toast(L("Only an admin or this learner's teacher can change the timetable.", "เฉพาะผู้ดูแลระบบหรือครูของนักเรียนคนนี้เท่านั้นที่เปลี่ยนตารางเรียนได้"), "err");
    var p0 = A.shiftPlan(e, A.today(), e.pattern || []);
    if (!p0.mov.length) return A.toast(L("No lessons to come — nothing to re-plan.", "ไม่มีคาบเรียนที่ยังไม่ได้เรียน จึงไม่มีอะไรให้เลื่อน"), "err");
    var w = function (x) { return A.fmtDate(x.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) + (x.start ? " " + x.start : ""); };
    return A.form({
      title: L("Change the start date", "เปลี่ยนวันเริ่มเรียน") + " · " + A.courseName(e.courseCode),
      intro: esc(A.enrolmentLabel(e)) + "<br>" + L(p0.mov.length + " lesson(s) still to come (" + A.num(p0.hours) + " h) will move; lessons already taught stay as they are.",
        "คาบที่ยังไม่ได้เรียน " + p0.mov.length + " คาบ (" + A.num(p0.hours) + " ชม.) จะถูกเลื่อนตามวันใหม่ ส่วนคาบที่เรียนไปแล้วคงเดิม"),
      submit: L("Preview the new dates", "ดูวันใหม่ก่อนยืนยัน"),
      fields: [
        { name: "first", label: L("New first lesson on or after", "เริ่มเรียนคาบแรกตั้งแต่วันที่"), type: "date", value: p0.mov[0].date, required: true },
        { name: "pattern", label: L("Days & times (change them too if needed)", "วันและเวลาเรียน (เปลี่ยนได้ถ้าต้องการ)"), type: "slots", value: e.pattern || [] },
        { name: "reason", label: L("Reason (optional — shown on the lessons if the course has started)", "เหตุผล (ไม่บังคับ — แสดงที่คาบเรียน หากเริ่มเรียนไปแล้ว)"), value: "", full: true }
      ],
      onReady: function (form) { A.reasonChips(form, "reason"); },
      validate: function (v) { if (!v.pattern || !v.pattern.length) return L("Add at least one day and time.", "กรุณาเพิ่มวันและเวลาเรียนอย่างน้อย 1 รายการ"); },
      onSave: function (v) {
        var pl = A.shiftPlan(e, v.first, v.pattern);
        if (!pl.gen.length) { A.toast(L("No dates found from that day with these days & times.", "ไม่พบวันเรียนตามวันและเวลาที่เลือก"), "err"); return false; }
        var n = Math.max(pl.mov.length, pl.gen.length), rows = "";
        for (var i = 0; i < n; i++) {
          var a = pl.mov[i], b = pl.gen[i];
          rows += "<tr><td>" + (i + 1) + "</td><td>" + (a ? esc(w(a)) : "<i>" + L("new", "เพิ่มใหม่") + "</i>") + "</td><td>→</td><td><b>" + (b ? esc(w(b)) + " · " + A.num(b.hours) + L(" h", " ชม.") : "<i>" + L("removed (hours already filled)", "นำออก (ชั่วโมงครบแล้ว)") + "</i>") + "</b></td></tr>";
        }
        var html = "<p>" + L("Please check the new dates:", "กรุณาตรวจสอบวันเรียนใหม่:") + "</p>" +
          '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>' + L("Was", "เดิม") + "</th><th></th><th>" + L("New", "ใหม่") + "</th></tr></thead><tbody>" + rows + "</tbody></table></div>" +
          (pl.started ? '<p class="muted">' + L("The course has started: moved lessons show ✎ with the old date" + (v.reason ? " and the reason." : "."), "คอร์สนี้เริ่มเรียนแล้ว: คาบที่เลื่อนจะมีเครื่องหมาย ✎ พร้อมวันเดิม" + (v.reason ? " และเหตุผล" : "")) + "</p>" : "");
        var cands = pl.gen.map(function (x) { return Object.assign({}, x, { _stu: e.studentId }); });
        return A.confirmCard(L("New timetable", "ตารางเรียนใหม่"), html, L("Confirm new dates", "ยืนยันวันใหม่"), L("Change", "แก้ไข")).then(function (yes) {
          if (!yes) return false;
          return A.clashOK(cands, pl.mov.map(function (s) { return s.id; })).then(function (ok) {
            if (!ok) return false;
            var reason = String(v.reason || "").trim();
            pl.mov.forEach(function (s, i) {
              var g = pl.gen[i];
              if (!g) { A.remove("sessions", s.id); return; }
              if (pl.started && (s.date !== g.date || (s.start || "") !== g.start)) { s.changedFrom = { date: s.date, start: s.start || "", hours: s.hours }; if (reason) s.changeReason = reason; }
              s.date = g.date; s.start = g.start; s.hours = g.hours; delete s.timeTBC;
              s.updatedAt = new Date().toISOString();
            });
            pl.gen.slice(pl.mov.length).forEach(function (g) { A.db.sessions.push(g); });
            e.pattern = v.pattern;
            if (!pl.started) e.start = pl.gen[0].date;
            A.logAct("Changed the start date of " + A.enrolmentLabel(e) + ": " + pl.mov.length + " lesson(s) re-planned from " + pl.gen[0].date + (reason ? " · " + reason : ""));
            return A.save().then(function (saved) { if (saved) { A.toast(L("New dates saved", "บันทึกวันเรียนใหม่แล้ว")); A.route(); } });
          });
        });
      }
    });
  };

  /* ------------------------------------------------------------ timetable editor: every lesson of a course on one screen.
     Add, delete or change any date / time / hours / status at any time — also after the course has started. The list is
     re-ordered by date on save, so reports, calendar and feeds show the latest timetable. Changed lessons keep a mark
     with their original date and the reason; deleted lessons are archived (restorable). Staff action only. */
  A.editTimetable = function (e) {
    if (!A.canEditEnrolment(e)) return A.toast(L("Only an admin or this learner's teacher can change the timetable.", "เฉพาะผู้ดูแลระบบหรือครูของนักเรียนคนนี้เท่านั้นที่เปลี่ยนตารางเรียนได้"), "err");
    var orig = A.sessionsOf(e.id).filter(function (s) { return s.status !== "rescheduled"; })
      .sort(function (a, b) { return (a.date + (a.start || "")).localeCompare(b.date + (b.start || "")); });
    var rows = orig.map(function (s) { return { id: s.id, s: s, date: s.date, start: s.start || "", hours: +s.hours || 0, status: s.status, del: false }; });
    var ST = ["scheduled", "done", "noshow"];
    var liveH = function () { return rows.filter(function (r) { return !r.del && !r.fill && r.status !== "cancelled" && r.date; }).reduce(function (t, r) { return t + (+r.hours || 0); }, 0); };
    var notBooked0 = Math.max(0, Math.round(((+e.hours || 0) - liveH()) * 100) / 100);   // hours not booked before this edit stay unbooked
    var dlg = document.createElement("dialog"); dlg.className = "modal tt-modal";
    function rowHTML(r, i) {
      var off = r.status === "cancelled";
      return '<tr data-i="' + i + '" class="' + (r.del ? "is-del" : "") + (off ? " is-off" : "") + (r.id ? "" : " is-new") + '"><td class="tt-n">' + (i + 1) + "</td>" +
        '<td><input type="date" data-k="date" value="' + esc(r.date) + '"' + (off || r.del ? " disabled" : "") + "></td>" +
        '<td><input type="time" data-k="start" value="' + esc(r.start) + '"' + (off || r.del ? " disabled" : "") + "></td>" +
        '<td><input type="number" data-k="hours" min="0" step="0.25" value="' + r.hours + '"' + (off || r.del ? " disabled" : "") + "></td>" +
        "<td>" + (off ? '<span class="muted">' + esc(A.statusName("cancelled")) + "</span>" : '<select data-k="status"' + (r.del ? " disabled" : "") + ">" + ST.map(function (k) { return '<option value="' + k + '"' + (k === r.status ? " selected" : "") + ">" + esc(A.statusName(k)) + "</option>"; }).join("") + "</select>") + "</td>" +
        '<td class="tt-mk">' + (r.s ? A.markHtml(r.s) : '<span class="tt-newtag">' + (r.fill ? L("auto · keeps the package", "อัตโนมัติ · ครบแพ็กเกจ") : L("new", "ใหม่")) + "</span>") + (r.moved ? ' <span class="tt-newtag tt-moved">' + L("moved with the change", "เลื่อนตาม") + "</span>" : "") + "</td>" +
        '<td><button type="button" class="btn btn--xs ' + (r.del ? "" : "btn--danger") + '" data-del>' + (r.del ? "↺ " + L("Keep", "คืน") : "🗑") + "</button></td></tr>";
    }
    function totals() {
      var live = rows.filter(function (r) { return !r.del && r.status !== "cancelled"; }), h = live.reduce(function (t, r) { return t + (+r.hours || 0); }, 0);
      return L(live.length + " lessons · " + A.num(h) + " h of a " + A.num(+e.hours || 0) + " h package", live.length + " คาบ · " + A.num(h) + " ชม. จากแพ็กเกจ " + A.num(+e.hours || 0) + " ชม.") +
        (Math.abs(h - (+e.hours || 0)) > 0.001 ? ' <b class="' + (h > (+e.hours || 0) ? "neg" : "warn") + '">(' + (h > (+e.hours || 0) ? "+" : "") + A.num(h - (+e.hours || 0)) + L(" h", " ชม.") + ")</b>" : " ✓");
    }
    /* keep the timetable correct by itself: date order, later lessons follow a moved date, package hours kept */
    function order() { rows.sort(function (a, b) { return ((a.date || "9999") + (a.start || "")).localeCompare((b.date || "9999") + (b.start || "")); }); }
    function opt(k) { var c = dlg.querySelector("[data-" + k + "]"); return c && c.checked; }
    function refill() {
      rows = rows.filter(function (r) { return !r.fill; });
      if (!opt("fill")) return;
      var live = rows.filter(function (r) { return !r.del && r.status !== "cancelled" && r.date; }).sort(function (a, b) { return (a.date + a.start).localeCompare(b.date + b.start); });
      var short = Math.round(((+e.hours || 0) - notBooked0 - liveH()) * 100) / 100;
      if (short <= 0.001 || !live.length) return;
      var last = live[live.length - 1];
      var pat = (e.pattern || []).filter(function (sl) { return A.slotHours(sl) > 0; });
      if (!pat.length && last.start) pat = [{ day: A.parse(last.date).getDay(), start: last.start, end: A.fromMin(A.toMin(last.start) + Math.round((+last.hours || 1) * 60)) }];
      A.generateLessons(e, { pattern: pat, from: A.addDays(last.date, 1), hours: short }).forEach(function (x) {
        rows.push({ id: "", s: null, date: x.date, start: x.start, hours: x.hours, status: "scheduled", del: false, fill: true });
      });
    }
    function redo() { refill(); order(); draw(); }
    function draw() {
      dlg.querySelector("tbody").innerHTML = rows.map(rowHTML).join("");
      dlg.querySelector("[data-tot]").innerHTML = totals();
    }
    dlg.innerHTML = '<div class="modal__box"><header><h2>✏️ ' + L("Single lessons", "แก้ไขทีละคาบ") + ' <small class="muted">' + esc(A.enrolmentLabel(e)) + '</small></h2><button type="button" class="ibtn" data-x aria-label="Close">✕</button></header>' +
      '<div class="tt-body"><p class="muted">' + L("Change any date, time, hours or status; add or delete lessons — also after the course has started. The list keeps itself in date order, and every report uses the new timetable as soon as you save.",
        "แก้วัน เวลา ชั่วโมง หรือสถานะของคาบใดก็ได้ เพิ่มหรือลบคาบได้ แม้เริ่มเรียนไปแล้ว ระบบเรียงตามวันที่ให้เอง และรายงานทุกฉบับใช้ตารางล่าสุดทันทีที่บันทึก") + "</p>" +
      '<div class="tt-opts"><label><input type="checkbox" data-cascade checked> ' + L("Later lessons move with a changed date", "เลื่อนคาบถัดไปตามวันที่เปลี่ยน") + "</label>" +
      '<label><input type="checkbox" data-fill checked> ' + L("Keep package hours (adds lessons at the end)", "คงชั่วโมงแพ็กเกจ (เพิ่มคาบต่อท้าย)") + "</label></div>" +
      '<div class="tbl-wrap"><table class="tbl tt-tbl"><thead><tr><th>#</th><th>' + L("Date", "วันที่") + "</th><th>" + L("Start", "เริ่ม") + "</th><th>" + L("Hours", "ชม.") + "</th><th>" + L("Status", "สถานะ") + "</th><th>" + L("Marks", "เครื่องหมาย") + "</th><th></th></tr></thead><tbody></tbody></table></div>" +
      '<div class="tt-bar"><button type="button" class="btn" data-add>+ ' + L("Add a lesson", "เพิ่มคาบ") + '</button><span data-tot class="tt-tot"></span></div>' +
      '<label class="tt-reason"><span>' + L("Reason for the changes (shown on changed lessons)", "เหตุผลของการเปลี่ยนแปลง (แสดงที่คาบที่เปลี่ยน)") + '</span><input name="reason" type="text"></label></div>' +
      '<footer><button type="button" class="btn btn--ghost" data-plan>🗓 ' + L("Back to the planner", "กลับไปวางแผนตาราง") + '</button><button type="button" class="btn" data-x>' + L("Close without saving", "ปิดโดยไม่บันทึก") + '</button><span class="spacer"></span><button type="button" class="btn btn--primary" data-save>' + L("Review & save", "ตรวจสอบและบันทึก") + "</button></footer></div>";
    document.body.appendChild(dlg);
    var fake = { elements: { reason: dlg.querySelector("[name=reason]") } };
    A.reasonChips(fake, "reason");
    order(); draw();
    function close() { dlg.close(); dlg.remove(); }
    A.$$("[data-x]", dlg).forEach(function (b) { b.addEventListener("click", close); });
    dlg.addEventListener("cancel", function (ev) { ev.preventDefault(); close(); });
    dlg.addEventListener("input", function (ev) {
      var tr = ev.target.closest("tr[data-i]"), k = ev.target.getAttribute("data-k"); if (!tr || !k || k === "date") return;
      var r = rows[+tr.getAttribute("data-i")]; r[k] = k === "hours" ? +ev.target.value : ev.target.value;
      dlg.querySelector("[data-tot]").innerHTML = totals();
    });
    dlg.addEventListener("change", function (ev) {
      if (ev.target.matches("[data-cascade]")) return;
      if (ev.target.matches("[data-fill]")) { redo(); return; }
      var tr = ev.target.closest("tr[data-i]"), k = ev.target.getAttribute("data-k"); if (!tr || !k) return;
      var r = rows[+tr.getAttribute("data-i")];
      if (k === "status") { r.status = ev.target.value; redo(); return; }
      if (k === "hours") { redo(); return; }
      if (k === "date") {
        var old = r.date, nv = ev.target.value;
        if (!nv) { r.date = ""; return; }
        var delta = old ? Math.round((A.parse(nv) - A.parse(old)) / 864e5) : 0;
        r.date = nv;
        if (opt("cascade") && delta && Math.abs(delta) < 400 && /^20\d\d-/.test(nv) && r.status === "scheduled") {
          rows.forEach(function (o) {
            if (o === r || o.del || o.fill || o.status !== "scheduled" || !o.date) return;
            if ((o.date + o.start) > (old + r.start)) { o.date = A.addDays(o.date, delta); o.moved = true; }
          });
        }
        redo();
      }
    });
    dlg.addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-del]");
      if (b) {
        var i = +b.closest("tr").getAttribute("data-i"), r = rows[i];
        if (r.fill) { dlg.querySelector("[data-fill]").checked = false; }       // removing an automatic lesson: stop adding them
        if (!r.id) rows.splice(i, 1); else r.del = !r.del;
        redo(); return;
      }
      if (ev.target.closest("[data-add]")) {
        var live = rows.filter(function (r) { return !r.del && r.status !== "cancelled" && r.date; }).sort(function (a, b) { return a.date.localeCompare(b.date); }), last = live[live.length - 1];
        var p0 = (e.pattern || [])[0];
        rows = rows.filter(function (r) { return !r.fill; });
        live = rows.filter(function (r) { return !r.del && r.status !== "cancelled" && r.date; }).sort(function (a, b) { return a.date.localeCompare(b.date); }); last = live[live.length - 1];
        var nr = { id: "", s: null, date: last ? A.addDays(last.date, 7) : A.today(), start: last ? last.start : (p0 ? p0.start : "16:00"), hours: last ? last.hours : (p0 ? A.slotHours(p0) : 1), status: "scheduled", del: false };
        rows.push(nr); redo();
        var at = rows.indexOf(nr), inp = dlg.querySelector('tr[data-i="' + at + '"] input[data-k=date]'); if (inp) inp.focus(); return;
      }
      if (ev.target.closest("[data-save]")) review();
      if (ev.target.closest("[data-plan]")) { close(); if (A.planTimetable) A.planTimetable(e); }
    });
    function w(x) { return A.fmtDate(x.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) + (x.start ? " " + x.start : "") + " · " + A.num(x.hours) + L(" h", " ชม."); }
    function review() {
      var reason = fake.elements.reason.value.trim();
      var changed = [], added = [], removed = [], status = [];
      rows.forEach(function (r) {
        if (!r.id) { if (r.date) added.push(r); return; }
        if (r.del) { removed.push(r); return; }
        if (r.status === "cancelled") return;
        if (r.date !== r.s.date || r.start !== (r.s.start || "") || +r.hours !== +r.s.hours) changed.push(r);
        else if (r.status !== r.s.status) status.push(r);
        if (r.status !== r.s.status && changed.indexOf(r) !== -1) status.push(r);
      });
      if (!changed.length && !added.length && !removed.length && !status.length) { A.toast(L("Nothing changed.", "ไม่มีการเปลี่ยนแปลง")); return; }
      if (rows.some(function (r) { return !r.del && r.status !== "cancelled" && !r.date; })) { A.toast(L("Every lesson needs a date.", "ทุกคาบต้องมีวันที่"), "err"); return; }
      if ((changed.length || removed.length) && !reason) { A.toast(L("Please give the reason for changing or deleting lessons.", "กรุณาระบุเหตุผลของการเปลี่ยนหรือลบคาบ"), "err"); fake.elements.reason.focus(); return; }
      var li = function (arr, f) { return arr.map(function (r) { return "<li>" + f(r) + "</li>"; }).join(""); };
      var html = (changed.length ? "<h3>✎ " + L("Changed", "เปลี่ยน") + " (" + changed.length + ")</h3><ul>" + li(changed, function (r) { return esc(w(r.s)) + " → <b>" + esc(w(r)) + "</b>"; }) + "</ul>" : "") +
        (added.length ? "<h3>+ " + L("Added", "เพิ่ม") + " (" + added.length + ")</h3><ul>" + li(added, function (r) { return "<b>" + esc(w(r)) + "</b> · " + esc(A.statusName(r.status)); }) + "</ul>" : "") +
        (removed.length ? "<h3>🗑 " + L("Deleted (archived, restorable)", "ลบ (เก็บถาวร กู้คืนได้)") + " (" + removed.length + ")</h3><ul>" + li(removed, function (r) { return esc(w(r.s)); }) + "</ul>" : "") +
        (status.length ? "<h3>● " + L("Status", "สถานะ") + " (" + status.length + ")</h3><ul>" + li(status, function (r) { return esc(w(r)) + ": " + esc(A.statusName(r.s.status)) + " → <b>" + esc(A.statusName(r.status)) + "</b>"; }) + "</ul>" : "") +
        (reason ? "<p>" + L("Reason: ", "เหตุผล: ") + "<b>" + esc(reason) + "</b></p>" : "") +
        '<p class="muted">' + totals() + "</p>" + (function () {
          var lv = rows.filter(function (r) { return !r.del && r.status !== "cancelled" && r.date; }).sort(function (a, b) { return (a.date + a.start).localeCompare(b.date + b.start); });
          return lv.length ? "<p>" + L("New timetable: ", "ตารางใหม่: ") + "<b>" + esc(A.fmtDate(lv[0].date)) + " – " + esc(A.fmtDate(lv[lv.length - 1].date)) + "</b> · " + lv.length + L(" lessons", " คาบ") + "</p>" : "";
        })();
      A.confirmCard(L("Save these changes?", "บันทึกการเปลี่ยนแปลงนี้?"), html, L("Save timetable", "บันทึกตารางเรียน"), L("Back to edit", "กลับไปแก้ไข")).then(function (yes) {
        if (!yes) return;
        var cands = changed.concat(added).map(function (r) { return { id: r.id || "new", enrolmentId: e.id, date: r.date, start: r.start, hours: +r.hours, teacherId: e.teacherId, mode: e.mode, location: e.location || "", _stu: e.studentId }; });
        A.clashOK(cands, changed.map(function (r) { return r.id; })).then(function (ok) {
          if (!ok) return;
          var now = new Date().toISOString();
          changed.forEach(function (r) {
            var s = r.s;
            if (!s.changedFrom) s.changedFrom = { date: s.date, start: s.start || "", hours: s.hours };
            s.changeReason = reason; s.date = r.date; s.start = r.start; s.hours = +r.hours; delete s.timeTBC; s.updatedAt = now;
          });
          status.forEach(function (r) { r.s.status = r.status; r.s.updatedAt = now; });
          added.forEach(function (r) {
            A.db.sessions.push({ id: A.uid("s"), enrolmentId: e.id, date: r.date, start: r.start, hours: +r.hours, status: r.status, mode: e.mode, location: e.location || "", teacherId: e.teacherId,
              addedReason: reason || (r.fill ? L("Keeps the package hours", "ให้ครบชั่วโมงแพ็กเกจ") : ""), createdAt: now });
          });
          removed.forEach(function (r) { A.remove("sessions", r.id); });
          A.logAct("Edited timetable of " + A.enrolmentLabel(e) + ": " + changed.length + " changed, " + added.length + " added, " + removed.length + " deleted, " + status.length + " status" + (reason ? " · " + reason : ""));
          A.save().then(function (saved) { if (saved) { close(); A.toast(L("Timetable saved", "บันทึกตารางเรียนแล้ว")); A.route(); } });
        });
      });
    }
    dlg.showModal();
  };

  /* ------------------------------------------------------------ remove an enrolment (asks; archived, restorable) */
  A.askRemoveEnrolment = function (e) {
    if (!A.isAdmin()) return A.toast(L("Only admins can remove an enrolment.", "เฉพาะผู้ดูแลระบบเท่านั้นที่นำการลงทะเบียนออกได้"), "err");
    var ls = A.sessionsOf(e.id), pays = A.db.payments.filter(function (p) { return p.enrolmentId === e.id; });
    var html = "<p><b>" + esc(A.enrolmentLabel(e)) + "</b></p><p>" + L("This takes the enrolment out together with its " + ls.length + " lesson(s) and " + pays.length + " payment(s). They are archived — an admin can restore them in Data: remove & restore.",
        "การลงทะเบียนนี้จะถูกนำออก พร้อมคาบเรียน " + ls.length + " คาบ และรายการชำระเงิน " + pays.length + " รายการ ข้อมูลจะถูกเก็บถาวร กู้คืนได้ที่ จัดการข้อมูล (ลบ / กู้คืน)") + "</p>" +
      (pays.length ? '<p class="neg">' + L("It has payments. If the learner simply stopped, use Edit → Status: Cancelled instead to keep the history.", "คอร์สนี้มีรายการชำระเงิน หากนักเรียนแค่เลิกเรียน แนะนำให้ใช้ แก้ไข → สถานะ: ยกเลิก แทน เพื่อเก็บประวัติไว้") + "</p>" : "");
    return A.confirmCard(L("Remove this enrolment?", "นำการลงทะเบียนนี้ออก?"), html, L("Remove (archive)", "นำออก (เก็บถาวร)"), L("Back", "กลับ")).then(function (yes) {
      if (!yes) return;
      var back = location.hash.indexOf("#/enrolment/") === 0 ? "#/student/" + e.studentId : null;
      A.deleteEnrolment(e.id);
      A.toast(L("Enrolment removed — restore it from Data: remove & restore", "นำการลงทะเบียนออกแล้ว — กู้คืนได้ที่ จัดการข้อมูล (ลบ / กู้คืน)"));
      if (back) location.hash = back; else A.route();
    });
  };

  A.clashOK = function (cands, ignoreIds) {
    return new Promise(function (res) { A.confirmConflicts(cands, function () { res(true); }, ignoreIds, function () { res(false); }); });
  };
})();
