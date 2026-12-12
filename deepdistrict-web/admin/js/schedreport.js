/* ==========================================================================
   DeepDistrict — Learning schedule report (ใบรายงานวันเวลาเรียน)
   A colourful one-page report for learners and parents: registration details,
   progress (learned / left), a timeline of every lesson and the full lesson
   list, framed by a double border, with the DeepDistrict logo, copyright and
   a disclaimer. Exports: PDF, image (PNG), print, email and plain text.
   ========================================================================== */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc;
  var ST = { done: ["#16a34a", "#dcfce7"], scheduled: ["#2563eb", "#dbeafe"], noshow: ["#d97706", "#fef3c7"], cancelled: ["#dc2626", "#fee2e2"],
             overdue: ["#dc2626", "#fee2e2"], rescheduled: ["#7c3aed", "#ede9fe"] };

  function d(iso, o) { return A.fmtDate(iso, o || { weekday: "short", day: "numeric", month: "short", year: "numeric" }); }
  function stu(e) { return A.byId("users", e.studentId) || {}; }
  function par(e) { var s = stu(e); return s.guardianId ? A.byId("users", s.guardianId) : null; }
  function rows(e, from) {
    var today = A.today(), n = 0, cum = 0;
    return A.stats(e).sessions.map(function (s) {
      var counts = s.status !== "cancelled" && s.status !== "rescheduled";
      if (counts) { n++; cum += +s.hours || 0; }
      var st = s.status === "scheduled" && s.date < today ? "overdue" : s.status;
      return { s: s, no: counts ? n : 0, cum: cum, st: st, show: !from || s.date >= from };
    });
  }

  /* ver: "full" (every lesson listed with topic, notes and changes) or "summary" (one page: progress, timeline, key dates, months).
     A4 layout: white, thin rules, small type; logo header, signature and the official seal at the end. */
  A.scheduleReportHTML = function (e, from, asOf, ver) {
    asOf = asOf || A.today(); ver = ver === "summary" ? "summary" : "full";
    var o = A.db.org, s = stu(e), p = par(e), x = A.asOfStats(e, asOf), all = rows(e, ""), list = from ? all.filter(function (r) { return r.s.date >= from; }) : all;
    var st = A.stats(e), pct = Math.round(x.pct), no = "SC-" + e.id.replace(/[^a-z0-9]/gi, "").slice(-6).toUpperCase();
    var short = function (iso) { return d(iso, { day: "numeric", month: "short", year: "numeric" }); };
    var kv = function (k, v) { return v ? "<tr><th>" + esc(k) + "</th><td>" + v + "</td></tr>" : ""; };
    var pts = all.filter(function (r) { return r.s.status !== "rescheduled"; }).map(function (r) { return { date: r.s.date, mark: !!(r.s.movedFrom || r.s.makeUpFor || r.s.changedFrom), start: r.s.start, hours: r.s.hours, status: r.st }; });
    var mode = (A.MODES().filter(function (m) { return m[0] === e.mode; })[0] || [])[1] || "";
    var cnt = function (k) { return all.filter(function (r) { return r.st === k; }).length; };
    var changes = all.filter(function (r) { return A.lessonMarks(r.s).length; });
    var total = +x.total || 0;
    var stat = function (k, v, sub, cls) { return '<div class="s2-stat' + (cls ? " s2-stat--" + cls : "") + '"><span>' + esc(k) + "</span><b>" + v + "</b>" + (sub ? "<small>" + esc(sub) + "</small>" : "") + "</div>"; };
    var h = '<article class="report sr2" id="report">' +
      A.docHead(L("Learning Schedule Report", "ใบรายงานวันเวลาเรียน") + ' <small class="s2-ver">· ' + (ver === "summary" ? L("Summary", "ฉบับสรุป") : L("Full version", "ฉบับเต็ม")) + "</small>",
        from ? L("Remaining lessons from ", "คาบเรียนที่เหลือ ตั้งแต่ ") + esc(short(from)) : L("Complete schedule · first lesson to last lesson · as of ", "ตารางเรียนทั้งหมด ตั้งแต่คาบแรกถึงคาบสุดท้าย · ข้อมูล ณ วันที่ ") + esc(short(asOf)), no, asOf) +

      '<div class="s2-two"><section class="s2-box"><h2>' + L("Learner & course", "ผู้เรียนและหลักสูตร") + '</h2><table class="s2-kv">' +
        kv(L("Learner", "ผู้เรียน"), esc(s.name || "–") + (s.nick ? " (" + esc(s.nick) + ")" : "")) +
        kv(L("School · grade", "โรงเรียน · ชั้น"), esc([s.school, s.grade].filter(Boolean).join(" · "))) +
        kv(L("Parent / guardian", "ผู้ปกครอง"), p ? esc(p.name) + (p.phone ? " · " + esc(p.phone) : "") : "") +
        kv(L("Course", "หลักสูตร"), "<b>" + esc(A.courseName(e.courseCode)) + "</b>") +
        kv(L("Teacher", "ครูผู้สอน"), e.teacherId ? esc(A.userName(e.teacherId)) : "") +
        kv(L("Status", "สถานะ"), esc(A.enrStatusName(e.status))) +
      '</table></section><section class="s2-box"><h2>' + L("Schedule & fees", "ตารางและค่าเรียน") + '</h2><table class="s2-kv">' +
        kv(L("Days & time", "วันและเวลาเรียน"), esc(A.patternText(e.pattern || [])) || "–") +
        kv(L("Mode · place", "รูปแบบ · สถานที่"), esc([mode, e.location].filter(Boolean).join(" · "))) +
        kv(L("Enrolled on", "วันที่ลงทะเบียน"), esc(short(e.start))) +
        kv(L("First → last lesson", "คาบแรก → คาบสุดท้าย"), x.first ? esc(short(x.first)) + " → " + esc(short(x.last)) : "") +
        kv(L("Package", "แพ็กเกจ"), A.num(total) + L(" hours", " ชั่วโมง")) +
        kv(L("Fee", "ค่าเรียน"), A.money(st.fee) + (st.paid ? " · " + L("paid ", "ชำระแล้ว ") + A.money(st.paid) : "") + (st.balance > 0.009 ? ' · <span class="s2-due">' + L("due ", "ค้าง ") + A.money(st.balance) + "</span>" : st.fee ? " · " + L("paid in full", "ชำระครบ") : "")) +
      "</table></section></div>" +

      '<section class="s2-sec"><h2>' + L("Progress", "ความคืบหน้า") + ' <span class="s2-h-note">' + pct + "% " + L("of the package", "ของแพ็กเกจ") + "</span></h2>" +
        '<div class="s2-stats">' +
        stat(x.projected ? L("Learned (incl. booked)", "เรียนแล้ว (รวมที่นัด)") : L("Learned", "เรียนแล้ว"), A.num(x.learned) + L(" h", " ชม."), x.learnedN + L(" lessons", " ครั้ง"), "done") +
        stat(L("Booked ahead", "นัดไว้แล้ว"), A.num(x.left) + L(" h", " ชม."), x.leftN + L(" lessons", " ครั้ง"), "left") +
        stat(L("Not booked yet", "ยังไม่ได้นัด"), A.num(x.unbooked) + L(" h", " ชม."), "", "gap") +
        stat(L("Package", "ทั้งหมด"), A.num(total) + L(" h", " ชม."), "") +
        stat(L("Attendance", "การเข้าเรียน"), cnt("done") + " / " + (cnt("done") + cnt("noshow")), (cnt("noshow") ? cnt("noshow") + L(" missed", " ขาด") : L("no absences", "ไม่มีขาดเรียน")) + (cnt("cancelled") ? " · " + cnt("cancelled") + L(" cancelled", " ยกเลิก") : "")) +
        "</div>" + '<div class="s2-bar"><i style="width:' + Math.min(100, pct) + '%"></i></div>' +
        (pts.length ? '<div class="s2-tl">' + A.timelineStrip(pts, { from: x.first, to: x.last, asOf: asOf, big: false, fill: asOf }) + "</div>" +
          '<p class="s2-leg">' + [["done", L("learned", "เรียนแล้ว")], ["scheduled", L("booked", "นัดแล้ว")], ["noshow", L("no-show", "ขาดเรียน")], ["cancelled", L("cancelled", "ยกเลิก")], ["overdue", L("past, not updated", "ผ่านแล้วยังไม่อัปเดต")]]
            .map(function (k) { return '<span><b style="color:' + ST[k[0]][0] + '">●</b> ' + esc(k[1]) + "</span>"; }).join("") + "</p>" : "") + "</section>" +

      (ver === "summary" ? keyDates(e, all, asOf) :
      '<section class="s2-sec"><h2>' + L("Lesson record", "บันทึกคาบเรียน") + ' <span class="s2-h-note">' + list.length + L(" entries", " รายการ") + "</span></h2>" +
        (list.length ? '<table class="s2-tbl"><thead><tr><th>#</th><th>' + L("Date", "วันที่") + "</th><th>" + L("Time", "เวลา") + "</th><th class=n>" + L("Hrs", "ชม.") + "</th><th>" + L("Status", "สถานะ") + "</th><th>" + L("Topic · notes · changes", "หัวข้อ · บันทึก · การเปลี่ยนแปลง") + "</th><th class=n>" + L("Total", "สะสม") + "</th><th class=n>" + L("Left", "เหลือ") + "</th></tr></thead><tbody>" +
          list.map(function (r) {
            var c = ST[r.st] || ST.scheduled, label = r.st === "overdue" ? L("Past, not updated", "ผ่านแล้ว ยังไม่อัปเดต") : A.statusName(r.st);
            var detail = [r.s.topic ? "<b>" + esc(r.s.topic) + "</b>" : "", r.s.notes ? '<span class="s2-note">' + esc(r.s.notes) + "</span>" : ""].filter(Boolean).join("<br>");
            var mk = A.lessonMarks(r.s).map(function (m) { return '<span class="s2-mk s2-mk--' + m.k + '">' + esc(m.icon + " " + m.label) + "</span> " + esc(m.text); }).join("<br>");
            return "<tr" + (r.no ? "" : ' class="is-off"') + "><td>" + (r.no || "–") + '</td><td class="nw">' + esc(d(r.s.date)) + '</td><td class="nw">' + esc(A.span(r.s)) + '</td><td class="n">' + A.num(r.s.hours) + "</td>" +
              '<td class="nw"><span class="s2-st" style="color:' + c[0] + '"><b>●</b> ' + esc(label) + "</span></td>" +
              "<td>" + ([detail, mk].filter(Boolean).join("<br>") || '<span class="s2-muted">–</span>') + "</td>" +
              '<td class="n">' + (r.no ? A.num(r.cum) : "") + '</td><td class="n">' + (r.no ? A.num(Math.max(0, total - r.cum)) : "") + "</td></tr>";
          }).join("") + "</tbody></table>" : '<p class="s2-muted">' + L("No lessons yet.", "ยังไม่มีคาบเรียน") + "</p>") + "</section>" +
        (changes.length ? '<section class="s2-sec"><h2>' + L("Changes to the timetable", "การเปลี่ยนแปลงตารางเรียน") + ' <span class="s2-h-note">' + changes.length + "</span></h2><ul class=\"s2-changes\">" +
          changes.map(function (r) { return "<li><b>" + esc(d(r.s.date)) + " " + esc(A.span(r.s)) + "</b> — " + esc(A.markText(r.s)) + "</li>"; }).join("") + "</ul></section>" : "")) +

      (e.goal ? '<p class="s2-goal"><b>' + L("Goal / notes: ", "เป้าหมาย / หมายเหตุ: ") + "</b>" + esc(e.goal) + "</p>" : "") +
      '<p class="s2-disc">' + L("This report is produced from DeepDistrict's records as of the date shown. Dates and times can change by agreement; the latest confirmed schedule is always in the DeepDistrict portal. It is not a receipt, tax invoice or certificate of completion.",
        "รายงานนี้จัดทำจากข้อมูลในระบบของ DeepDistrict ณ วันที่ระบุ วันและเวลาเรียนอาจเปลี่ยนแปลงได้ตามที่ตกลงกัน ตารางล่าสุดที่ยืนยันแล้วดูได้ในระบบ DeepDistrict เอกสารนี้ไม่ใช่ใบเสร็จ ใบกำกับภาษี หรือประกาศนียบัตร") + "</p>" +
      A.docFoot(asOf, L("Academic coordinator", "ผู้ประสานงานวิชาการ")) + "</article>";
    return h;
  };

  /* summary: the dates that matter and how the lessons spread over the months */
  function keyDates(e, all, asOf) {
    var live = all.filter(function (r) { return r.no; }), done = live.filter(function (r) { return r.s.date <= asOf && A.counts(r.s); });
    var next = live.filter(function (r) { return r.s.date > asOf && r.s.status === "scheduled"; });
    var k = function (label, r, cls) { return '<div class="sr-k sr-k--' + cls + '"><span>' + esc(label) + "</span><b>" + (r ? esc(d(r.s.date)) : "–") + "</b>" + (r ? "<small>" + esc(A.span(r.s)) + " · " + L("lesson ", "ครั้งที่ ") + r.no + "</small>" : "") + "</div>"; };
    var months = {};
    live.forEach(function (r) { var m = r.s.date.slice(0, 7); months[m] = months[m] || { n: 0, h: 0, done: 0 }; months[m].n++; months[m].h += +r.s.hours || 0; if (A.counts(r.s) && r.s.date <= asOf) months[m].done++; });
    return '<section class="sr-key"><h2><span class="sr-ico">📌</span>' + L("Key dates", "วันสำคัญ") + '</h2><div class="sr-keys">' +
      k(L("First lesson", "คาบแรก"), live[0], "first") + k(L("Latest lesson learned", "คาบล่าสุดที่เรียนแล้ว"), done[done.length - 1], "done") +
      k(L("Next lesson", "คาบถัดไป"), next[0], "next") + k(L("Last lesson", "คาบสุดท้าย"), live[live.length - 1], "last") + "</div>" +
      '<h3 class="sr-sub">' + L("Lessons per month", "จำนวนคาบในแต่ละเดือน") + '</h3><div class="sr-months">' + Object.keys(months).sort().map(function (m) {
        var x = months[m];
        return '<div class="sr-m"><b>' + esc(A.parse(m + "-01").toLocaleDateString(A.lang === "th" ? "th-TH" : "en-GB", { month: "short", year: "2-digit" })) + "</b><span>" + x.n + L(" lessons", " ครั้ง") + " · " + A.num(x.h) + L(" h", " ชม.") + "</span>" +
          '<i><em style="width:' + Math.round(x.done / x.n * 100) + '%"></em></i></div>';
      }).join("") + "</div>" +
      '<p class="sr-note">' + L("The full version lists every lesson with its date, time and status.", "ฉบับเต็มแสดงทุกคาบเรียนพร้อมวัน เวลา และสถานะ") + "</p></section>";
  }

  /* a timeline in text: ▰ learned, ▱ to come */
  A.textTimeline = function (x, width) {
    width = width || 20;
    var f = Math.round((x.pct || 0) / 100 * width);
    return (x.first ? d(x.first, { day: "numeric", month: "short" }) + " " : "") + new Array(f + 1).join("▰") + new Array(width - f + 1).join("▱") + (x.last ? " " + d(x.last, { day: "numeric", month: "short" }) : "") + "  " + Math.round(x.pct || 0) + "%";
  };

  /* the same report as plain text (for LINE, notes or email) */
  A.scheduleReportText = function (e, from, asOf, ver) {
    asOf = asOf || A.today();
    var s = stu(e), p = par(e), x = A.asOfStats(e, asOf), st = A.stats(e), lines = [];
    var rule = "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━";
    lines.push(rule, L("DEEPDISTRICT · LEARNING SCHEDULE REPORT", "DEEPDISTRICT · ใบรายงานวันเวลาเรียน") + (ver === "summary" ? L(" (summary)", " (ฉบับสรุป)") : L(" (full)", " (ฉบับเต็ม)")), L("As of ", "ณ วันที่ ") + d(asOf, { day: "numeric", month: "long", year: "numeric" }), rule);
    lines.push(L("Student: ", "นักเรียน: ") + (s.name || "–") + (s.nick ? " (" + s.nick + ")" : "") + ([s.school, s.grade].filter(Boolean).length ? " · " + [s.school, s.grade].filter(Boolean).join(" · ") : ""));
    if (p) lines.push(L("Parent: ", "ผู้ปกครอง: ") + p.name + (p.phone ? " · " + p.phone : ""));
    lines.push(L("Course: ", "หลักสูตร: ") + A.courseName(e.courseCode));
    if (e.teacherId) lines.push(L("Teacher: ", "ครูผู้สอน: ") + A.userName(e.teacherId));
    if (e.pattern && e.pattern.length) lines.push(L("Class days: ", "วันเวลาเรียน: ") + A.patternText(e.pattern));
    if (x.first) lines.push(L("First – last lesson: ", "คาบแรก – คาบสุดท้าย: ") + d(x.first) + " → " + d(x.last));
    lines.push(L("Fee: ", "ค่าเรียน: ") + A.money(st.fee) + (st.balance > 0.009 ? " · " + L("due ", "ค้าง ") + A.money(st.balance) : " · " + L("paid in full", "ชำระครบ")), "");
    lines.push(L("Learned: ", "เรียนแล้ว: ") + A.num(x.learned) + L(" h (", " ชม. (") + x.learnedN + L(" lessons)", " ครั้ง)") + " · " + L("Left: ", "คงเหลือ: ") + A.num(x.left) + L(" h · Total: ", " ชม. · ทั้งหมด: ") + A.num(x.total) + L(" h", " ชม."), "");
    lines.push(L("Timeline: ", "ไทม์ไลน์: ") + A.textTimeline(x), "");
    if (ver === "summary") {
      var live = rows(e, "").filter(function (r) { return r.no; }), nx = live.filter(function (r) { return r.s.date > asOf && r.s.status === "scheduled"; })[0];
      if (nx) lines.push(L("Next lesson: ", "คาบถัดไป: ") + d(nx.s.date) + " " + A.span(nx.s) + L(" (lesson ", " (ครั้งที่ ") + nx.no + ")");
      lines.push(L("(Full version: every lesson listed.)", "(ฉบับเต็มแสดงทุกคาบเรียน)"));
    }
    rows(e, from).filter(function (r) { return r.show && ver !== "summary"; }).forEach(function (r) {
      var mark = { done: "✅", scheduled: "🗓️", noshow: "⚠️", cancelled: "✖️", overdue: "❗", rescheduled: "↪️" }[r.st] || "•";
      lines.push((r.no ? (r.no < 10 ? " " : "") + r.no + "." : "  –") + " " + d(r.s.date) + " " + A.span(r.s) + " · " + A.num(r.s.hours) + L(" h ", " ชม. ") + mark + " " + (r.st === "overdue" ? L("past, not updated", "ผ่านแล้วยังไม่อัปเดต") : A.statusName(r.st)) + (A.markText(r.s) ? "\n      " + A.markText(r.s) : ""));
    });
    lines.push(rule, "© " + new Date().getFullYear() + " " + (A.db.org.name || "DeepDistrict.si") + " · " + L("All rights reserved", "สงวนลิขสิทธิ์"),
      L("Dates and times can change by agreement; the latest schedule is in the DeepDistrict portal.", "วันเวลาเรียนอาจเปลี่ยนแปลงได้ตามที่ตกลงกัน ตารางล่าสุดดูได้ในระบบ DeepDistrict"));
    return lines.join("\n");
  };
})();
