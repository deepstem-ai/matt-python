/* ==========================================================================
   DeepDistrict back office — documents
   Receipt, fee notice, learning schedule and the "enrolment pack", all with
   the DeepDistrict logo and an official stamp. Shared exporters (PDF, PNG,
   print) and sending by email (server SMTP) or sharing.
   ========================================================================== */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc, $ = A.$;
  var LOGO = "../assets/images/brand/logo-horizontal.png?v=601", MARK = "../assets/images/brand/logo-mark.png";

  /* ------------------------------------------------------------ stamp & header
     The seal is drawn entirely in vector (the D mark included), in one ink colour, so it stays sharp on screen, in PDF,
     PNG and print. A.markSVG(cls) gives the same mark in full colour for headers and signatures. */
  var MARK_D = "M84,10 H298 C392,10 446,64 446,140 C446,216 392,270 298,270 H54 L186,166 V210 H298 C337,210 358,182 358,140 C358,98 337,70 298,70 H132 Z",
    MARK_SW = "M12,262 C80,186 310,56 594,4 C340,66 140,170 58,270 C46,284 20,282 12,262 Z",
    MARK_TOP = "M100,22 H298 C380,22 432,70 436,132";   // engraved bevel line on the top bar (gives the one-ink mark its depth)
  /* one-ink mark (r54 logo): the swoosh cuts a real gap through the D (a mask, not white paint), and a fine engraved
     bevel line gives it depth, so it reads well on paper, PDF and any background */
  A.markMono = function (x, y, w) {
    var k = w / 600;
    return '<g transform="translate(' + x + " " + y + ") scale(" + k + ')">' +
      '<defs><mask id="dd-st-gap" maskUnits="userSpaceOnUse" x="-20" y="-20" width="640" height="330"><rect x="-20" y="-20" width="640" height="330" fill="#fff"/>' +
      '<path d="' + MARK_SW + '" fill="#000" stroke="#000" stroke-width="22" stroke-linejoin="round"/><path d="' + MARK_TOP + '" fill="none" stroke="#000" stroke-width="5" stroke-linecap="round"/></mask></defs>' +
      '<g mask="url(#dd-st-gap)"><path d="' + MARK_D + '" fill="currentColor"/></g>' +
      '<path d="' + MARK_SW + '" fill="currentColor"/></g>';
  };
  A.stampHTML = function (date) {
    var o = A.db.org, name = (o.name || "DeepDistrict.si").toUpperCase().slice(0, 24);
    var when = A.parse(date || A.today()).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
    return '<div class="stamp" aria-label="Official seal"><svg viewBox="0 0 220 220" width="138" height="138" xmlns="http://www.w3.org/2000/svg">' +
      '<defs><path id="st-top" d="M 34 110 A 76 76 0 0 1 186 110"/><path id="st-bot" d="M 26 110 A 84 84 0 0 0 194 110"/></defs>' +
      '<g fill="none" stroke="currentColor"><circle cx="110" cy="110" r="105" stroke-width="5"/><circle cx="110" cy="110" r="97.5" stroke-width="1.3"/>' +
      '<circle cx="110" cy="110" r="64" stroke-width="1.8"/><circle cx="110" cy="110" r="59.5" stroke-width=".8"/>' +
      '<circle cx="110" cy="110" r="91" stroke-width="2.6" stroke-dasharray=".1 6.2" stroke-linecap="round"/></g>' +
      '<text font-family="Helvetica, Arial, sans-serif" font-size="15.5" font-weight="800" letter-spacing="3" fill="currentColor"><textPath href="#st-top" startOffset="50%" text-anchor="middle">' + esc(name) + "</textPath></text>" +
      '<text font-family="Helvetica, Arial, sans-serif" font-size="10.5" font-weight="700" letter-spacing="2.2" fill="currentColor"><textPath href="#st-bot" startOffset="50%" text-anchor="middle">' + "OFFICIAL SEAL" + " · " + esc(when) + "</textPath></text>" +
      '<text x="27" y="115" font-size="13" fill="currentColor" text-anchor="middle">★</text><text x="193" y="115" font-size="13" fill="currentColor" text-anchor="middle">★</text>' +
      A.markMono(57, 70, 106) +
      '<path d="M 76 128 H 144" stroke="currentColor" stroke-width="1"/><text x="110" y="140" font-family="Helvetica, Arial, sans-serif" font-size="7" font-weight="700" letter-spacing=".8" fill="currentColor" text-anchor="middle">BANGKOK · THAILAND</text>' +
      "</svg></div>";
  };
  /* r77.039 (owner's rule): every document is issued and signed in the name of DeepDistrict.
     Only a receipt may also show the company (legal name, tax ID) — when "show the company on receipts" is on. */
  A.receiptCompany = function () { return (A.db.org || {}).receiptCompany !== false; };
  function brand() { return (A.db.org || {}).name || "DeepDistrict.si"; }
  function head(title, sub, no, date, opts) {
    var o = A.db.org, co = opts && opts.company;
    return '<header class="rp-head"><img src="' + LOGO + '" alt="DeepDistrict"><div><strong>' + esc(brand()) + "</strong>" +
      (co ? "<br>" + L("Operated by ", "ดำเนินการโดย ") + "<b>" + esc(A.legalName()) + "</b>" + (o.branch ? " (" + esc(o.branch) + ")" : "") : "") +
      (o.address ? "<br>" + esc(o.address) : "") + (o.email || o.phone ? "<br>" + esc([o.email, o.phone].filter(Boolean).join(" · ")) : "") +
      (co && o.taxId ? "<br>" + L("Tax ID ", "เลขประจำตัวผู้เสียภาษี ") + esc(o.taxId) : "") + "</div></header>" +
      '<div class="doc-title"><h1 class="rp-title">' + title + "</h1>" + (no ? '<dl class="doc-no"><dt>' + L("No.", "เลขที่") + "</dt><dd>" + esc(no) + "</dd><dt>Date</dt><dd>" + esc(A.fmtDateEn(date || A.today())) + "</dd></dl>" : "") + "</div>" +
      (sub ? '<p class="rp-sub">' + sub + "</p>" : "");
  }
  function foot(date, signLabel, opts) {
    var co = opts && opts.company;
    return '<footer class="doc-sign"><div class="doc-sign__line">' + (A.sigBlock ? A.sigBlock() : "<span></span>") + esc(signLabel || L("Authorised by", "ผู้มีอำนาจลงนาม")) + (A.sigName ? A.sigName() : "") + "<br><b>" + esc(brand()) + "</b>" +
      (co ? '<br><span class="doc-sign__co">' + esc(A.legalName()) + "</span>" : "") + "<br>Date " + esc(A.fmtDateEn(date || A.today())) + "</div>" +
      '<div class="doc-sign__seal">' + A.stampHTML(date) + "</div></footer>" +
      '<p class="rp-foot">' + esc(brand()) + (co ? " · " + esc(A.legalName()) : "") + " · " + esc(A.db.org.email || "") + " · " + L("Generated by the DeepDistrict back office", "ออกโดยระบบหลังบ้าน DeepDistrict") + "</p>";
  }
  A.docHead = head; A.docFoot = foot;
  A.docTimeline = function (e, asOf) {
    asOf = asOf || A.today();
    var x = A.asOfStats(e, asOf), today = A.today();
    var pts = x.sessions.filter(function (s) { return s.status !== "rescheduled"; }).map(function (s) { return { date: s.date, mark: !!(s.movedFrom || s.makeUpFor || s.changedFrom), start: s.start, hours: s.hours, status: s.status === "scheduled" && s.date < today ? "overdue" : s.status }; });
    if (!pts.length) return "";
    return '<div class="doc-tl">' + A.lessonSteps(pts, { today: asOf, legend: false }) +
      '<p class="doc-tl__sum"><b>' + L("Learned ", "เรียนแล้ว ") + A.num(x.learned) + "/" + A.num(x.total) + L(" h", " ชม.") + "</b> · " + x.learnedN + L(" lessons done", " ครั้งที่เรียนแล้ว") + " · " + x.leftN + L(" to come", " ครั้งที่เหลือ") + " · " + Math.round(x.pct) + "%</p>" +
      '<p class="tl__legend"><span><i class="tl__dot tl__dot--done"></i>' + L("learned", "เรียนแล้ว") + '</span><span><i class="tl__dot"></i>' + L("booked", "นัดแล้ว") + '</span><span><i class="tl__dot tl__dot--noshow"></i>' + L("no-show", "ขาดเรียน") + '</span><span><i class="tl__dot tl__dot--overdue"></i>' + L("past, not updated", "ผ่านแล้ว ยังไม่อัปเดต") + "</span>" + '<span class="lm-leg"><i></i>' + L("replacement lesson", "คาบทดแทน") + "</span></p></div>";
  };
  function packKeyDates(e) {
    var ls = A.sessionsOf(e.id).filter(function (s) { return s.status !== "cancelled" && s.status !== "rescheduled"; }), today = A.today();
    var nx = ls.filter(function (s) { return s.date >= today && s.status === "scheduled"; })[0];
    var f = function (s) { return s ? esc(A.fmtDate(s.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })) + " " + esc(A.span(s)) : "–"; };
    return '<dl class="rp-meta rp-meta--small"><div><dt>' + L("First lesson", "คาบแรก") + "</dt><dd>" + f(ls[0]) + "</dd></div><div><dt>" + L("Next lesson", "คาบถัดไป") + "</dt><dd>" + f(nx) + "</dd></div><div><dt>" + L("Last lesson", "คาบสุดท้าย") + "</dt><dd>" + f(ls[ls.length - 1]) + "</dd></div>" +
      (e.pattern && e.pattern.length ? "<div><dt>" + L("Regular time", "เวลาเรียนปกติ") + "</dt><dd>" + esc(A.patternText(e.pattern)) + "</dd></div>" : "") + "</dl>" +
      '<p class="rp-small">' + L("The full version lists every lesson.", "ฉบับเต็มแสดงทุกคาบเรียน") + "</p>";
  }
  function learnerBlock(e) {
    var stu = A.byId("users", e.studentId) || {}, g = stu.guardianId && A.byId("users", stu.guardianId);
    return '<dl class="rp-meta"><div><dt>' + L("Learner", "ผู้เรียน") + "</dt><dd>" + esc(stu.name || "–") + (stu.nick ? " (" + esc(stu.nick) + ")" : "") + "</dd></div>" +
      (g ? "<div><dt>" + L("Parent / guardian", "ผู้ปกครอง") + "</dt><dd>" + esc(g.name) + "</dd></div>" : "") +
      "<div><dt>" + L("Course", "หลักสูตร") + "</dt><dd>" + esc(A.courseName(e.courseCode)) + "</dd></div>" +
      "<div><dt>" + L("Teacher", "ครูผู้สอน") + "</dt><dd>" + esc(A.userName(e.teacherId)) + "</dd></div></dl>";
  }

  /* ------------------------------------------------------------ documents */
  A.receiptHTML = function (p) {
    var e = A.byId("enrolments", p.enrolmentId) || {}, st = e.id ? A.stats(e) : null;
    var co = { company: A.receiptCompany() };
    return '<article class="report doc" id="report">' + head(L("Receipt", "ใบเสร็จรับเงิน"), L("Received with thanks from the learner / parent named below.", "ได้รับเงินจากผู้เรียน / ผู้ปกครองตามรายละเอียดด้านล่างเรียบร้อยแล้ว"), p.ref, p.date, co) +
      learnerBlock(e) +
      '<table class="rp-tbl doc-items"><thead><tr><th>#</th><th>' + L("Description", "รายการ") + "</th><th>" + L("Amount", "จำนวนเงิน") + "</th></tr></thead><tbody>" +
      "<tr><td>1</td><td>" + esc(A.courseName(e.courseCode)) + "<br><span class=rp-note>" + L("Course fee", "ค่าเรียน") + (st ? " · " + A.num(st.total) + " " + L("hours package", "ชั่วโมง") : "") + (p.note ? " · " + esc(p.note) : "") + "</span></td><td>" + A.money(p.amount) + "</td></tr></tbody>" +
      '<tfoot><tr><th colspan="2">' + L("Total received", "รวมรับเงิน") + "</th><th>" + A.money(p.amount) + "</th></tr></tfoot></table>" +
      '<p class="doc-words">(' + esc(A.bahtText(p.amount)) + ")<br><span>" + esc(A.moneyWords(p.amount)) + "</span></p>" +
      '<dl class="rp-meta rp-meta--small"><div><dt>' + L("Paid by", "ชำระโดย") + "</dt><dd>" + esc(A.methodName(p.method)) + "</dd></div>" +
      (st ? "<div><dt>" + L("Course fee", "ค่าเรียนทั้งหมด") + "</dt><dd>" + A.money(st.fee) + "</dd></div><div><dt>" + L("Paid to date", "ชำระแล้วทั้งหมด") + "</dt><dd>" + A.money(st.paid) + "</dd></div><div><dt>" + L("Balance due", "ยอดคงค้าง") + "</dt><dd>" + A.money(Math.max(0, st.balance)) + "</dd></div>" : "") + "</dl>" +
      '<p class="rp-small">' + L("This is a receipt for course fees and not a tax invoice.", "เอกสารนี้เป็นใบเสร็จรับเงินค่าเรียน ไม่ใช่ใบกำกับภาษี") + "</p>" +
      foot(p.date, L("Received by", "ผู้รับเงิน"), co) + "</article>";
  };

  // from: "" = the full schedule from the first lesson; a date = only lessons on or after it (numbering stays the same)
  function scheduleSection(e, from, asOf) {
    var st = A.stats(e), n = 0, cum = 0;
    var rows = st.sessions.map(function (s) {
      var counts = s.status !== "cancelled" && s.status !== "rescheduled";
      if (counts) { n++; cum += +s.hours || 0; }
      if (from && s.date < from) return "";
      return "<tr" + (counts ? "" : ' class="is-off"') + "><td>" + (counts ? n : "–") + "</td><td>" + esc(A.fmtDate(s.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })) + "</td><td>" + esc(A.span(s)) + "</td><td>" + A.num(s.hours) + "</td><td>" + esc(A.modeName(s.mode)) + (s.location ? "<br><span class=rp-note>" + esc(s.location) + "</span>" : "") + "</td><td>" + (A.counts(s) ? "✓ " : "") + esc(A.statusName(s.status)) + (A.markText(s) ? '<br><span class="rp-mark">' + esc(A.markText(s)) + "</span>" : "") + (s.autoDone ? '<br><span class="rp-note">' + L("regular lesson", "เรียนตามปกติ") + "</span>" : "") + (s.movedFrom || s.makeUpFor ? "<br><span class=rp-note>" + (s.makeUpFor ? L("make-up", "ชดเชย") : L("moved", "เลื่อนมา")) + "</span>" : "") + "</td><td>" + (counts ? A.num(cum) : "") + "</td></tr>";
    });
    return '<div class="rp-stats"><div><span>' + L("Total hours", "ชั่วโมงทั้งหมด") + "</span><b>" + A.num(st.total) + "</b></div><div><span>" + L("Learned", "เรียนแล้ว") + "</span><b>" + A.num(st.used) + '</b></div><div class="rp-hi"><span>' + L("Remaining", "คงเหลือ") + "</span><b>" + A.num(st.remaining) + "</b></div><div><span>" + L("Booked", "นัดแล้ว") + "</span><b>" + A.num(st.planned) + "</b></div></div>" +
      (asOf ? (function () {                           // learned / left as of a chosen date
        var x = A.asOfStats(e, asOf);
        return '<p class="rp-sub rp-progress"><b>' + L("As of ", "ณ วันที่ ") + esc(A.fmtDate(asOf)) + ": </b>✓ " + (x.projected ? L("learned (incl. booked) ", "เรียนแล้ว (รวมที่นัดไว้) ") : L("learned ", "เรียนแล้ว ")) +
          A.num(x.learned) + L(" h", " ชม.") + " (" + x.learnedN + L(" lessons", " ครั้ง") + ") &nbsp;·&nbsp; " + L("left ", "คงเหลือ ") + A.num(x.left) + L(" h", " ชม.") + " (" + x.leftN + L(" lessons booked", " ครั้งที่นัดไว้") + ")</p>";
      })() : "") +
      (asOf ? "" : (function () {                     // learned so far and what is left, for parents at a glance
        var live = st.sessions.filter(function (s) { return s.status !== "rescheduled" && s.status !== "cancelled"; });
        var done = live.filter(function (s) { return A.counts(s); }), next = live.filter(function (s) { return s.status === "scheduled"; });
        var d = function (s) { return esc(A.fmtDate(s.date, { day: "numeric", month: "short", year: "numeric" })); };
        return '<p class="rp-sub rp-progress"><b>✓ ' + L("Learned: ", "เรียนแล้ว: ") + "</b>" + done.length + L(" lessons", " ครั้ง") + (done.length ? " (" + L("latest ", "ล่าสุด ") + d(done[done.length - 1]) + ")" : "") +
          " &nbsp;·&nbsp; <b>" + L("Still to come: ", "ยังเหลือ: ") + "</b>" + next.length + L(" lessons", " ครั้ง") + (next.length ? " (" + L("next ", "ครั้งถัดไป ") + d(next[0]) + (next.length > 1 ? ", " + L("last ", "ครั้งสุดท้าย ") + d(next[next.length - 1]) : "") + ")" : "") +
          ' &nbsp;·&nbsp; <span class="rp-note">' + L("updated ", "อัปเดต ") + esc(A.fmtDate(A.today())) + "</span></p>";
      })()) +
      (e.pattern && e.pattern.length ? '<p class="rp-sub"><b>' + L("Regular time: ", "เวลาเรียนปกติ: ") + "</b>" + esc(A.patternText(e.pattern)) + "</p>" : "") +
      '<table class="rp-tbl"><thead><tr><th>#</th><th>' + L("Date", "วันที่") + "</th><th>" + L("Time", "เวลา") + "</th><th>" + L("Hours", "ชม.") + "</th><th>" + L("Where", "รูปแบบ / สถานที่") + "</th><th>" + L("Status", "สถานะ") + "</th><th>" + L("Total", "สะสม") + "</th></tr></thead><tbody>" + rows.join("") + "</tbody></table>" +
      (st.unscheduled > 0.001 && st.used + st.planned > 0 ? '<p class="rp-small">' + L(A.hrs(st.unscheduled) + " still to be booked.", "ยังเหลือ " + A.hrs(st.unscheduled) + " ที่รอนัดเพิ่ม") + "</p>" : "") +
      '<p class="rp-small">' + L("Need a change? Send a request in the DeepDistrict portal or contact us — every change is confirmed by DeepDistrict.", "ต้องการเปลี่ยนแปลง? ส่งคำขอผ่านระบบ DeepDistrict หรือติดต่อเรา ทุกการเปลี่ยนแปลงจะได้รับการยืนยันจาก DeepDistrict") + "</p>";
  }
  A.scheduleHTML = function (e, from, asOf) {
    var sub = from ? L("Remaining lessons from " + A.fmtDate(from), "คาบเรียนที่เหลือ ตั้งแต่ " + A.fmtDate(from)) : L("Full schedule from the first lesson", "ตารางเรียนทั้งหมด ตั้งแต่คาบแรก");
    return '<article class="report doc" id="report">' + head(L("Learning schedule", "ตารางเรียน"), sub, "SC-" + e.id.slice(-6).toUpperCase(), A.today()) + learnerBlock(e) + scheduleSection(e, from, asOf) + foot(A.today()) + "</article>";
  };
  A.feeNoticeSection = function (e) {
    var st = A.stats(e), o = A.db.org;
    return "<h2>" + L("Fees", "ค่าเรียน") + '</h2><table class="rp-tbl doc-items"><tbody><tr><td>' + esc(A.courseName(e.courseCode)) + " · " + A.num(st.total) + " " + L("hours", "ชั่วโมง") + (e.rate ? " × " + A.money(e.rate) : "") + "</td><td>" + A.money((+e.hours || 0) * (+e.rate || 0)) + "</td></tr>" +
      (+e.discount ? "<tr><td>" + L("Discount", "ส่วนลด") + "</td><td>−" + A.money(e.discount) + "</td></tr>" : "") +
      "<tr><th>" + L("Course fee", "ค่าเรียนทั้งหมด") + "</th><th>" + A.money(st.fee) + "</th></tr><tr><td>" + L("Paid", "ชำระแล้ว") + "</td><td>" + A.money(st.paid) + '</td></tr><tr class="doc-due"><th>' + L("Balance due", "ยอดคงค้าง") + "</th><th>" + A.money(Math.max(0, st.balance)) + "</th></tr></tbody></table>" +
      (st.balance > 0.009 ? A.bankBlockHTML() + (o.paymentInfo ? '<p class="doc-pay"><b>' + L("How to pay: ", "ช่องทางการชำระเงิน: ") + "</b>" + esc(o.paymentInfo).replace(/\n/g, "<br>") + "</p>" : "") : "");
  };
  /* Everything a parent needs after enrolling: schedule + fees (+ receipts) in one document */
  A.enrolmentPackHTML = function (e, ver) {
    var pays = A.paymentsOf(e.id), full = ver !== "summary";
    return '<article class="report doc" id="report">' + head(L("Enrolment confirmation", "ยืนยันการลงทะเบียนเรียน"), L("Thank you for enrolling. Below are the lesson schedule and fees.", "ขอบคุณที่ลงทะเบียนเรียน รายละเอียดตารางเรียนและค่าเรียนมีดังนี้"), "EN-" + e.id.slice(-6).toUpperCase(), A.today()) +
      learnerBlock(e) + (e.goal ? '<p class="rp-goal"><b>' + L("Goal: ", "เป้าหมาย: ") + "</b>" + esc(e.goal) + "</p>" : "") +
      "<h2>" + L("Lesson schedule", "ตารางเรียน") + "</h2>" + A.docTimeline(e) + (full ? scheduleSection(e) : packKeyDates(e)) + A.feeNoticeSection(e) +
      (full && pays.length ? "<h2>" + L("Receipts", "ใบเสร็จรับเงิน") + '</h2><table class="rp-tbl"><thead><tr><th>' + L("No.", "เลขที่") + "</th><th>" + L("Date", "วันที่") + "</th><th>" + L("Method", "ช่องทาง") + "</th><th>" + L("Amount", "จำนวนเงิน") + "</th></tr></thead><tbody>" +
        pays.map(function (p) { return "<tr><td>" + esc(p.ref || "") + "</td><td>" + esc(A.fmtDate(p.date)) + "</td><td>" + esc(A.methodName(p.method)) + "</td><td>" + A.money(p.amount) + "</td></tr>"; }).join("") + "</tbody></table>" : "") +
      foot(A.today()) + "</article>";
  };

  /* ------------------------------------------------------------ exporters */
  /* html2canvas cannot read modern colours (color-mix() is computed as "color(srgb …)"); give the copy it draws
     the same colours written as rgba(), so PNG / PDF / LINE pictures never fail on them. */
  var COLOR_PROPS = ["color", "backgroundColor", "borderTopColor", "borderRightColor", "borderBottomColor", "borderLeftColor", "outlineColor", "textDecorationColor", "boxShadow", "backgroundImage", "fill", "stroke"];
  function rgba(v) {
    return v.replace(/color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.e-]+%?))?\)/g, function (m, r, g, b, a) {
      var al = a == null ? 1 : /%$/.test(a) ? parseFloat(a) / 100 : +a;
      return "rgba(" + Math.round(r * 255) + ", " + Math.round(g * 255) + ", " + Math.round(b * 255) + ", " + al + ")";
    });
  }
  function plainColors(doc) {
    Array.prototype.forEach.call(doc.querySelectorAll("*"), function (n) {
      var cs = doc.defaultView.getComputedStyle(n);
      COLOR_PROPS.forEach(function (k) { var v = cs[k]; if (v && v.indexOf("color(") >= 0) n.style[k] = rgba(v); });
    });
  }
  A.canvasOf = function (el) {
    if (!window.html2canvas) return Promise.reject(new Error(L("Export library missing (admin/vendor).", "ไม่พบไลบรารีสำหรับส่งออก (admin/vendor)")));
    document.body.classList.add("is-exporting");
    return document.fonts.ready.then(function () {
      return html2canvas(el, { scale: 2, backgroundColor: "#ffffff", useCORS: true, logging: false, onclone: plainColors,
        ignoreElements: function (n) { return (n.classList && n.classList.contains("no-export")) || (location.protocol === "file:" && (n.tagName === "IMG" || n.tagName === "image")); } });
    }).finally(function () { document.body.classList.remove("is-exporting"); });
  };
  A.pngBlob = function (el) { return A.canvasOf(el).then(function (c) { return new Promise(function (res) { c.toBlob(res, "image/png"); }); }); };
  A.pdfBlob = function (el) {
    return A.canvasOf(el).then(function (c) {
      var wide = el.classList.contains("report--wide");
      var pdf = new window.jspdf.jsPDF({ orientation: wide ? "landscape" : "portrait", unit: "mm", format: "a4" });
      var pw = pdf.internal.pageSize.getWidth(), ph = pdf.internal.pageSize.getHeight(), m = 10;
      var iw = pw - m * 2, scale = iw / c.width, pageH = Math.floor((ph - m * 2) / scale);
      // break pages between rows / blocks, never through a line of text
      var k = c.width / Math.max(1, el.getBoundingClientRect().width), top0 = el.getBoundingClientRect().top;
      var cuts = A.$$("tr, section, .doc-sign, .rp-foot, p, li, dl > div, .s2-two, .s2-stats", el).map(function (n) { return Math.round((n.getBoundingClientRect().bottom - top0) * k); })
        .filter(function (v) { return v > 0 && v < c.height; }).sort(function (a, b) { return a - b; });
      for (var y = 0, page = 0, h; y < c.height; y += h, page++) {
        h = Math.min(pageH, c.height - y);
        if (y + h < c.height) { var best = cuts.filter(function (v) { return v > y + pageH * 0.6 && v <= y + pageH; }).pop(); if (best) h = best - y; }
        var part = document.createElement("canvas");
        part.width = c.width; part.height = h;
        part.getContext("2d").drawImage(c, 0, y, c.width, h, 0, 0, c.width, h);
        if (page) pdf.addPage();
        pdf.addImage(part.toDataURL("image/jpeg", 0.92), "JPEG", m, m, iw, h * scale);
      }
      var n = pdf.internal.getNumberOfPages();
      if (n > 1) for (var i = 1; i <= n; i++) { pdf.setPage(i); pdf.setFontSize(7.5); pdf.setTextColor(120); pdf.text("DeepDistrict.si  ·  " + i + " / " + n, pw - m, ph - 4, { align: "right" }); }
      return pdf.output("blob");
    });
  };
  function b64(blob) { return new Promise(function (res) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(",")[1]); }; r.readAsDataURL(blob); }); }
  function fail(e) { if (e) A.toast(L("Export failed: ", "ส่งออกไม่สำเร็จ: ") + (e.message || e), "err"); }

  /* Email a document. Uses the server's SMTP settings; otherwise shares or downloads + opens the mail app. */
  A.emailDoc = function (el, base, opts) {
    opts = opts || {};
    var mailOk = !!(A.db.notify && A.db.notify.smtp);
    A.form({
      title: L("Send by email", "ส่งทางอีเมล") + " · " + base,
      submit: mailOk ? L("Send email", "ส่งอีเมล") : L("Download & open mail app", "ดาวน์โหลดและเปิดแอปอีเมล"),
      intro: mailOk ? '<span class="mi-ok">✅ ' + L("Email is set up — this is sent from the centre's address with the file attached.", "ตั้งค่าอีเมลแล้ว — ระบบส่งจากอีเมลของศูนย์พร้อมไฟล์แนบ") + "</span>"
        : "⚠ " + L("Email (SMTP) is not set up yet, so the file will be downloaded and your mail app opened — attach it there. Set it up once in Settings → Email (Gmail + App Password) to send directly.",
          "ยังไม่ได้ตั้งค่าอีเมล (SMTP) ระบบจะดาวน์โหลดไฟล์และเปิดแอปอีเมลให้แนบเอง — ตั้งค่าครั้งเดียวที่ ตั้งค่า → อีเมล (Gmail + App Password) แล้วจะส่งได้ทันที"),
      introClass: mailOk ? "is-ok" : "is-warn",
      fields: [
        { name: "to", label: L("To", "ถึง"), value: (opts.to || []).filter(Boolean).join(", "), required: true, full: true, hint: L("Several addresses: separate with commas", "หลายอีเมล: คั่นด้วยเครื่องหมายจุลภาค ( , )") },
        { name: "subject", label: L("Subject", "หัวเรื่อง"), value: opts.subject || base, required: true, full: true },
        { name: "text", label: L("Message", "ข้อความ"), type: "textarea", full: true, value: (typeof opts.text === "function" ? opts.text() : opts.text) || L("Dear parent / learner,\n\nPlease find the document attached.\n\nBest regards,\n", "เรียน ผู้ปกครอง / ผู้เรียน\n\nส่งเอกสารตามไฟล์แนบ\n\nขอแสดงความนับถือ\n") + A.db.org.name },
        { name: "format", label: L("Attach as", "แนบเป็น"), type: "select", value: "pdf", options: [["pdf", "PDF"], ["png", L("Image (PNG)", "รูปภาพ (PNG)")], ["both", "PDF + PNG"]], hint: base + ".pdf" }
      ],
      validate: function (v) { if (!v.to.split(",").some(function (t) { return /@/.test(t); })) return L("Enter at least one email address.", "กรุณาใส่อีเมลอย่างน้อย 1 รายการ"); },
      onSave: function (v) {
        var to = v.to.split(",").map(function (t) { return t.trim(); }).filter(Boolean);
        var jobs = [];
        if (v.format !== "png") jobs.push(A.pdfBlob(el).then(function (b) { return { filename: base + ".pdf", mime: "application/pdf", blob: b }; }));
        if (v.format !== "pdf") jobs.push(A.pngBlob(el).then(function (b) { return { filename: base + ".png", mime: "image/png", blob: b }; }));
        A.toast(L("Preparing…", "กำลังเตรียมไฟล์…"));
        return Promise.all(jobs).then(function (files) {
          return A.api("GET", "smtp").then(function (cfg) {
            if (!cfg.configured) return shareFallback(files, to, v);
            return Promise.all(files.map(function (f) { return b64(f.blob).then(function (d) { return { filename: f.filename, mime: f.mime, data: d }; }); }))
              .then(function (att) { return A.api("POST", "email", { to: to, subject: v.subject, text: v.text, attachments: att }); })
              .then(function () { A.toast(L("Email sent to ", "ส่งอีเมลถึง ") + to.join(", ")); });
          });
        }).catch(function (e) { A.toast(L("Not sent: ", "ส่งไม่สำเร็จ: ") + e.message, "err"); return false; });
      }
    });
  };
  function shareFallback(files, to, v) {
    var fl = files.map(function (f) { return new File([f.blob], f.filename, { type: f.mime }); });
    if (navigator.canShare && navigator.canShare({ files: fl })) {
      return navigator.share({ files: fl, title: v.subject, text: v.text }).catch(function () {});
    }
    files.forEach(function (f) { A.download(f.filename, f.blob); });
    location.href = "mailto:" + encodeURIComponent(to.join(",")) + "?subject=" + encodeURIComponent(v.subject) + "&body=" + encodeURIComponent(v.text + "\n\n(" + L("attach: ", "แนบไฟล์: ") + files.map(function (f) { return f.filename; }).join(", ") + ")");
    A.toast(L("Email is not set up on the server, so the file was downloaded and your mail app opened — please attach it.", "ยังไม่ได้ตั้งค่าอีเมลบนเซิร์ฟเวอร์ ระบบจึงดาวน์โหลดไฟล์และเปิดแอปอีเมลให้ กรุณาแนบไฟล์ก่อนส่ง"), "warn");
  }
  A.docExport = function (kind, el, base, emailOpts) {
    el = el || $("#report");
    if (!el) return;
    if (kind === "pdf") return A.pdfBlob(el).then(function (b) { A.download(base + ".pdf", b); A.logAct("Exported " + base + ".pdf"); A.save(); }).catch(fail);
    if (kind === "png") return A.pngBlob(el).then(function (b) { A.download(base + ".png", b); }).catch(fail);
    if (kind === "print") return window.print();
    if (kind === "email") return A.emailDoc(el, base, emailOpts);
    if (kind === "line") return A.sendDocLine(el, base, emailOpts || {});
    if (kind === "text") {
      var txt = A.brandText(emailOpts && emailOpts.text ? emailOpts.text() : el.innerText);
      A.download(base + ".txt", txt, "text/plain;charset=utf-8");
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { A.toast(L("Text saved and copied — paste it into LINE or an email.", "บันทึกไฟล์ข้อความและคัดลอกแล้ว — วางใน LINE หรืออีเมลได้เลย")); }).catch(function () {});
    }
  };
  A.exportBar = function (extra) {
    return '<div class="btnrow export"><span class="muted">' + L("Export:", "ส่งออก:") + '</span><button class="btn btn--primary" data-doc="pdf">PDF</button><button class="btn" data-doc="png">' + L("Image (PNG)", "รูปภาพ (PNG)") + "</button>" + (extra || "") +
      '<button class="btn" data-doc="print">' + L("Print", "พิมพ์") + "</button>" + '<button class="btn" data-doc="text">' + L("Text", "ข้อความ") + "</button>" + (A.isStaff() ? '<button class="btn" data-doc="email">✉ ' + L("Email", "ส่งอีเมล") + "</button>" : "") +
      (A.isAdmin() ? '<button class="btn btn--line" data-doc="line">📤 ' + L("Send to LINE", "ส่งเข้า LINE") + ' <small class="beta-tag">BETA</small></button>' : "") + "</div>";
  };

  /* Full-screen document viewer used for receipts, schedules and enrolment packs */
  A.showDoc = function (html, base, emailOpts) {
    var dlg = document.createElement("dialog"); dlg.className = "docview";
    var vers0 = emailOpts && emailOpts.version;     // documents with a summary and a full version
    var docLang = (function () { try { return localStorage.getItem("dd-doc-lang") || A.lang; } catch (e) { return A.lang; } })();
    // the document is written in the language chosen here (Thai or English), whatever the language of the screen
    var vers = vers0 && function (v) { var old = A.lang; A.lang = docLang; A._docLang = docLang; try { return vers0(v); } finally { A.lang = old; A._docLang = ""; } };
    if (vers) { emailOpts.ver = emailOpts.ver || "full"; html = vers(emailOpts.ver); }
    var verBar = vers ? '<div class="doc-ver" role="group" aria-label="Version"><button type="button" data-ver="summary">' + L("Summary", "แบบสรุป") + '</button><button type="button" data-ver="full">' + L("Full", "แบบเต็ม") + "</button></div>" +
      '<div class="doc-ver" role="group" aria-label="' + esc(L("Language of the document", "ภาษาของเอกสาร")) + '"><button type="button" data-doclang="th">ไทย</button><button type="button" data-doclang="en">English</button></div>' : "";
    dlg.innerHTML = '<div class="docview__bar">' + verBar + A.exportBar() + ((A.db.signature || A.isAdmin()) ? '<button type="button" class="btn docsig" data-docsig></button>' : "") + '<button type="button" class="btn" data-x>' + L("Close", "ปิด") + "</button></div>" + '<div class="docview__body">' + html + "</div>";
    function markVer() {
      Array.prototype.forEach.call(dlg.querySelectorAll("[data-ver]"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-ver") === emailOpts.ver)); });
      Array.prototype.forEach.call(dlg.querySelectorAll("[data-doclang]"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-doclang") === docLang)); });
    }
    if (vers) markVer();
    /* r77.018: ✍️ signs or unsigns this document only (nothing else changes). With no signature yet, an admin makes one here
       without leaving the document. */
    var sigOn = true, sigBtn = dlg.querySelector("[data-docsig]");
    function applySig() {
      if (!sigBtn) return;
      var has = !!(A.db.signature && A.db.signature.img);
      Array.prototype.forEach.call(dlg.querySelectorAll(".doc-sign__line"), function (line) {
        var first = line.firstElementChild, want = has && sigOn;
        var isSig = first && first.classList.contains("doc-sign__sig");
        if (want && !isSig) { var t = document.createElement("div"); t.innerHTML = A.sigBlock(); var n = t.firstChild; if (first && first.tagName === "SPAN" && !first.textContent) line.replaceChild(n, first); else line.insertBefore(n, line.firstChild); }
        else if (!want && isSig) line.replaceChild(document.createElement("span"), first);
      });
      sigBtn.textContent = !has ? "✍️ " + L("Add signature", "เพิ่มลายเซ็น") : sigOn ? "✓ " + L("Signed", "ลงลายเซ็นแล้ว") : "✍️ " + L("Sign", "ลงลายเซ็น");
      sigBtn.setAttribute("aria-pressed", String(has && sigOn));
      sigBtn.title = !has ? L("Make the signature that is printed on documents", "สร้างลายเซ็นที่จะพิมพ์บนเอกสาร") : L("Show or hide the signature on this document only", "แสดงหรือซ่อนลายเซ็นบนเอกสารฉบับนี้เท่านั้น");
      if (!has && !A.isAdmin()) sigBtn.hidden = true;
    }
    if (sigBtn) {
      sigBtn.addEventListener("click", function () {
        if (A.db.signature && A.db.signature.img) { sigOn = !sigOn; applySig(); return; }
        var sd = A.signatureDialog && A.signatureDialog();
        if (sd) sd.addEventListener("close", function () { sigOn = true; applySig(); });
      });
      new MutationObserver(function () { applySig(); }).observe(dlg.querySelector(".docview__body"), { childList: true });
      applySig();
    }
    /* r77.015: which bank accounts the document asks the family to pay into (the default one is ticked) */
    A.bankPick = null;
    var redo = vers ? function () { return vers(emailOpts.ver); } : emailOpts && emailOpts.render;
    if (emailOpts && emailOpts.banks && redo && A.banks().length > 1) {
      var bar = document.createElement("div"); bar.className = "doc-banks";
      var drawBar = function () {
        var on = A.banksShown().map(function (b) { return b.id; });
        bar.innerHTML = "<span>" + L("Accounts on this notice:", "บัญชีที่แสดงในเอกสารนี้:") + "</span>" + A.banks().map(function (b) {
          return '<button type="button" class="chip chip--bank" data-bankpick="' + esc(b.id) + '" aria-pressed="' + (on.indexOf(b.id) >= 0) + '">' + (on.indexOf(b.id) >= 0 ? "✓ " : "") + (A.bankLogo ? A.bankLogo(b, "banklogo--xs") : "") + esc(A.bankLabel(b).split(" · ")[0]) + " " + esc(b.no.slice(-6)) + (b.def ? " ★" : "") + "</button>";
        }).join("") + (A.isAdmin() ? ' <a href="#/company" data-x class="doc-banks__edit">' + L("Edit accounts", "จัดการบัญชี") + "</a>" : "");
      };
      drawBar();
      dlg.querySelector(".docview__bar").insertAdjacentElement("afterend", bar);
      bar.addEventListener("click", function (ev) {
        var c = ev.target.closest("[data-bankpick]"); if (!c) return;
        var id = c.getAttribute("data-bankpick"), on = A.banksShown().map(function (b) { return b.id; }), i = on.indexOf(id);
        if (i >= 0) { if (on.length === 1) { A.toast(L("Keep at least one account", "ต้องมีอย่างน้อยหนึ่งบัญชี"), "err"); return; } on.splice(i, 1); } else on.push(id);
        A.bankPick = A.banks().map(function (b) { return b.id; }).filter(function (x) { return on.indexOf(x) >= 0; });
        dlg.querySelector(".docview__body").innerHTML = redo(); drawBar();
      });
    }
    document.body.appendChild(dlg);
    var prevReport = document.getElementById("report"); if (prevReport && !dlg.contains(prevReport)) prevReport.id = "report-page";
    function close() { A.bankPick = null; dlg.close(); dlg.remove(); var r = document.getElementById("report-page"); if (r) r.id = "report"; document.body.classList.remove("printing-doc"); }
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
    dlg.addEventListener("click", function (ev) {
      if (ev.target.closest("[data-x]")) { close(); return; }     // Close, Signature and Edit accounts all close the document
      var v = ev.target.closest("[data-ver]");
      if (v && vers) { emailOpts.ver = v.getAttribute("data-ver"); dlg.querySelector(".docview__body").innerHTML = vers(emailOpts.ver); markVer(); return; }
      var lg = ev.target.closest("[data-doclang]");
      if (lg && vers) { docLang = lg.getAttribute("data-doclang"); try { localStorage.setItem("dd-doc-lang", docLang); } catch (e) {} dlg.querySelector(".docview__body").innerHTML = vers(emailOpts.ver); markVer(); return; }
      var b = ev.target.closest("[data-doc]"); if (!b) return;
      var kind = b.getAttribute("data-doc");
      if (kind === "print") document.body.classList.add("printing-doc");
      A.docExport(kind, dlg.querySelector("#report"), base + (vers ? "-" + emailOpts.ver : ""), emailOpts);
    });
    dlg.showModal();
  };
  A.lineIds = function (e) {      // who gets a document on LINE: the parent, then the learner
    var stu = e && A.byId("users", e.studentId);
    return stu ? [stu.guardianId, stu.id].filter(Boolean) : [];
  };
  A.guardianEmails = function (e) {
    var stu = A.byId("users", e.studentId) || {}, g = stu.guardianId && A.byId("users", stu.guardianId);
    return [g && g.email, stu.email].filter(Boolean);
  };
  A.openReceipt = function (p) {
    var e = A.byId("enrolments", p.enrolmentId) || {};
    A.showDoc(A.receiptHTML(p), "receipt-" + (p.ref || p.id), { to: e.id ? A.guardianEmails(e) : [], lineTo: A.lineIds(e), subject: L("Receipt ", "ใบเสร็จรับเงิน ") + (p.ref || "") + " · " + A.db.org.name });
  };
  A.openSchedule = function (e, from, asOf, ver) {
    var opts = { to: A.guardianEmails(e), lineTo: A.lineIds(e), subject: L("Learning schedule · ", "ตารางเรียน · ") + A.courseName(e.courseCode), ver: ver || "full",
      version: function (v) { return A.scheduleReportHTML(e, from, asOf, v); },
      text: function () { return A.scheduleReportText(e, from, asOf, opts.ver); } };
    A.showDoc("", "schedule-" + A.slug(A.userName(e.studentId)) + "-" + e.courseCode + (from ? "-from-" + from : ""), opts);
  };
  A.openPack = function (e, ver) {
    var opts = { to: A.guardianEmails(e), lineTo: A.lineIds(e), subject: L("Enrolment confirmation · ", "ยืนยันการลงทะเบียนเรียน · ") + A.courseName(e.courseCode), ver: ver || "full", banks: true,
      version: function (v) { return A.enrolmentPackHTML(e, v); } };
    A.showDoc("", "enrolment-" + A.slug(A.userName(e.studentId)) + "-" + e.courseCode, opts);
  };

  /* ------------------------------------------------------------ payment notice (course renewal)
     A courteous note to the parent with the amount, the new round and the bank account to transfer to. */
  A.BANK = { bank: "TTB (ทีเอ็มบีธนชาต)", bankEn: "TTB (TMBThanachart Bank)", name: "กอบชัย นิยมธรรม", no: "092-2-31183-2" };
  /* r77.015: several bank accounts. The company account is the default; others can be ticked on a notice.
     Until an admin saves the list (Company page → Bank accounts), it is read with defaults: the company
     account first, then the account saved before (or the old built-in one). Nothing stored is changed. */
  A.BANK_CO = { id: "kbank-co", bank: "ธนาคารกสิกรไทย", bankEn: "Kasikornbank (KBank)", branch: "สาขาเดอะมอลล์ บางแค", branchEn: "The Mall Bangkae branch",
    name: "บจก.ไอแมทธิโอ", no: "244-1-65455-6", def: true };
  A.banks = function () {
    var o = A.db.org || {};
    if (Array.isArray(o.banks)) return o.banks.filter(function (b) { return b && b.no; });
    var own = o.bankName && o.bankName !== A.BANK.bank;
    var old = { id: "old", bank: o.bankName || A.BANK.bank, bankEn: own ? o.bankName : A.BANK.bankEn, branch: "", branchEn: "", name: o.bankAccName || A.BANK.name, no: o.bankNo || A.BANK.no, def: false };
    return [Object.assign({}, A.BANK_CO, { nameEn: o.legalNameEn || "" }), old];
  };
  A.bankDefaults = function () {
    var all = A.banks(), d = all.filter(function (b) { return b.def; });
    return (d.length ? d : all.slice(0, 1)).map(function (b) { return b.id; });
  };
  A.bankPick = null;                    // the accounts ticked in the open document (null = the default ones)
  A.banksShown = function () {
    var all = A.banks(), ids = A.bankPick || A.bankDefaults();
    var out = all.filter(function (b) { return ids.indexOf(b.id) >= 0; });
    return out.length ? out : all.slice(0, 1);
  };
  A.bankOf = function () { var b = A.banksShown()[0] || {}; return { bank: b.bank || "", bankEn: b.bankEn || b.bank || "", name: b.name || "", no: b.no || "" }; };
  function bankLabel(b) { return L(b.bankEn || b.bank, b.bank) + (b.branch ? " · " + L(b.branchEn || b.branch, b.branch) : ""); }
  A.bankLabel = bankLabel;
  A.bankBlockHTML = function () {
    var list = A.banksShown(), many = list.length > 1;
    return '<div class="pn-bank' + (many ? " pn-bank--many" : "") + '"><p class="pn-bank__h">' + (many ? L("Please transfer to any one of these accounts", "กรุณาโอนเข้าบัญชีใดบัญชีหนึ่งต่อไปนี้") : L("Please transfer to", "กรุณาโอนเข้าบัญชี")) + "</p>" +
      list.map(function (b) {
        return "<dl><div><dt>" + L("Bank", "ธนาคาร") + "</dt><dd>" + esc(bankLabel(b)) + "</dd></div>" +
          "<div><dt>" + L("Account name", "ชื่อบัญชี") + "</dt><dd>" + esc(L(b.nameEn || b.name, b.name)) + "</dd></div>" +
          '<div><dt>' + L("Account no.", "เลขที่บัญชี") + '</dt><dd class="pn-bank__no">' + esc(b.no) + "</dd></div></dl>";
      }).join("") +
      '<p class="pn-bank__slip">📷 ' + L("After transferring, please take a photo or screenshot of the transfer slip and send it to us on LINE to confirm the payment.", "โอนแล้ว รบกวนถ่ายรูปหรือแคปหน้าจอสลิปการโอน ส่งกลับมาทาง LINE เพื่อยืนยันการชำระเงิน") + "</p></div>";
  };
  A.bankText = function () {
    var list = A.banksShown(), out = [list.length > 1 ? L("Please transfer to any one of these accounts", "กรุณาโอนเข้าบัญชีใดบัญชีหนึ่งต่อไปนี้") : L("Please transfer to", "กรุณาโอนเข้าบัญชี")];
    list.forEach(function (b, i) {
      if (list.length > 1) out.push("— " + (i + 1) + " —");
      out.push(L("Bank: ", "ธนาคาร: ") + bankLabel(b), L("Account name: ", "ชื่อบัญชี: ") + L(b.nameEn || b.name, b.name), L("Account no.: ", "เลขที่บัญชี: ") + b.no);
    });
    out.push("", "📷 " + L("After transferring, please take a photo or screenshot of the transfer slip and send it to us on LINE to confirm the payment.", "โอนแล้ว รบกวนถ่ายรูปหรือแคปหน้าจอสลิปการโอน ส่งกลับมาทาง LINE เพื่อยืนยันการชำระเงิน"));
    return out;
  };
  function roundInfo(e) {
    var ls = A.sessionsOf(e.id).filter(function (s) { return s.status !== "cancelled"; });
    var d = function (x) { return A.fmtDate(x, { day: "numeric", month: "short", year: "numeric" }); };
    var today = A.today(), live = ls.filter(function (s) { return s.status !== "rescheduled"; });
    var taught = live.filter(function (s) { return A.counts(s) || (s.status === "scheduled" && s.date < today); });
    var next = live.filter(function (s) { return s.status === "scheduled" && s.date >= today; })[0];
    var started = !!(live.length && live[0].date < today);
    var dueBy = !started ? (live.length ? live[0].date : "") : next ? next.date : A.addDays(today, 3);
    return { n: live.length, first: live.length ? live[0].date : e.start, last: live.length ? live[live.length - 1].date : "", d: d,
             started: started, taught: taught, next: next, dueBy: dueBy };
  }
  /* renew: next round of the same course · returning: a learner we know, in a new course · new: first course with us */
  function noticeKind(e) {
    if (e.renewOf) return "renew";
    var others = A.db.enrolments.filter(function (x) { return x.id !== e.id && x.studentId === e.studentId && !x.example && (x.start || "") <= (e.start || "9999"); });
    if (others.some(function (x) { return x.courseCode === e.courseCode; })) return "renew";
    return others.length ? "returning" : "new";
  }
  A.noticeKind = noticeKind;
  function noticeWords(e, who) {
    var k = noticeKind(e), c = A.courseName(e.courseCode), kid = who.kid;
    if (k === "renew") return { k: k, titleEn: "Payment notice · course renewal", titleTh: "แจ้งชำระค่าเรียน · ต่อคอร์ส", roundEn: "New round", roundTh: "รอบเรียนใหม่", itemEn: "next round", itemTh: "รอบใหม่", beforeEn: " before the first lesson on ", beforeTh: " ก่อนวันเริ่มเรียนรอบใหม่ (",
      en: "Thank you very much for your continued trust in DeepDistrict" + (kid ? " to look after " + kid + "'s learning" : "") + ". We are delighted to continue with the next round of ",
      th: "ขอขอบพระคุณเป็นอย่างสูงที่ไว้วางใจให้ DeepDistrict ได้ดูแลการเรียนของน้อง" + kid + " มาโดยตลอด ทางเรายินดีเป็นอย่างยิ่งที่ได้ดูแลน้องต่อในคอร์ส ", thEnd: " รอบใหม่" };
    var base = { k: k, titleEn: "Payment notice · new course", titleTh: "แจ้งชำระค่าเรียน · คอร์สใหม่", roundEn: "Course dates", roundTh: "ช่วงเวลาเรียน", itemEn: "course", itemTh: "คอร์สเรียน", beforeEn: " before the first lesson on ", beforeTh: " ก่อนวันเริ่มเรียน (", thEnd: "" };
    if (k === "returning") return Object.assign(base, {
      en: "Thank you very much for your continued trust in DeepDistrict" + (kid ? " to look after " + kid + "'s learning" : "") + ". We are delighted to welcome " + (kid || "your child") + " to a new course, ",
      th: "ขอขอบพระคุณเป็นอย่างสูงที่ไว้วางใจให้ DeepDistrict ได้ดูแลการเรียนของน้อง" + kid + " มาโดยตลอด ทางเรายินดีเป็นอย่างยิ่งที่ได้ดูแลน้องต่อในคอร์สใหม่ " });
    return Object.assign(base, {
      en: "Thank you very much for choosing DeepDistrict" + (kid ? " for " + kid + "'s learning" : "") + ". We are delighted to welcome " + (kid || "your child") + " to ",
      th: "ขอขอบพระคุณเป็นอย่างสูงที่ไว้วางใจให้ DeepDistrict ได้ดูแลการเรียนของน้อง" + kid + " ทางเรายินดีเป็นอย่างยิ่งที่ได้ต้อนรับน้องเข้าสู่คอร์ส " });
  }
  function addressee(e) {
    var stu = A.byId("users", e.studentId) || {}, g = stu.guardianId && A.byId("users", stu.guardianId), kid = stu.nick || stu.name || "";
    return { kid: kid, th: g ? "คุณ" + g.name : "ผู้ปกครองของน้อง" + kid, en: g ? g.name : "Parent of " + kid };
  }
  A.paymentNoticeHTML = function (e) {
    var st = A.stats(e), r = roundInfo(e), who = addressee(e), due = Math.max(0, st.balance);
    var when = r.first ? r.d(r.first) + (r.last && r.last !== r.first ? " – " + r.d(r.last) : "") : "";
    var fee = e.fee == null || e.feeTBD, w = noticeWords(e, who);
    return '<article class="report doc pn pn--' + w.k + '" id="report">' +
      head(L(w.titleEn, w.titleTh), "", "PN-" + e.id.replace(/[^a-z0-9]/gi, "").slice(-6).toUpperCase(), A.today()) +
      '<div class="pn-msg"><p>' + L("Dear " + esc(who.en) + ",", "เรียน " + esc(who.th)) + "</p>" +
      "<p>" + L(esc(w.en) + "<b>" + esc(A.courseName(e.courseCode)) + "</b>.", esc(w.th) + "<b>" + esc(A.courseName(e.courseCode)) + "</b>" + w.thEnd) + "</p>" +
      "<p>" + (fee ? L("We will confirm the course fee for this round with you shortly.", "ทางเราจะแจ้งยืนยันค่าเรียนของรอบนี้ให้ทราบอีกครั้งในเร็ว ๆ นี้")
        : due > 0.009 ? (r.started && r.taught.length ? L(who.kid ? esc(who.kid) + " has already joined " + r.taught.length + " lesson(s) of this round (" + esc(r.taught.map(function (x) { return r.d(x.date); }).join(", ")) + "). " : "",
              "น้อง" + esc(who.kid) + "เริ่มเรียนรอบนี้แล้ว " + r.taught.length + " ครั้ง (" + esc(r.taught.map(function (x) { return r.d(x.date); }).join(", ")) + ") ") : "") +
          L("May we kindly ask you to settle the course fee of <b>" + A.money(due) + "</b>" + (r.dueBy ? (r.started ? (r.next ? " before the next lesson on " : " by ") : w.beforeEn) + esc(r.d(r.dueBy)) : "") + ", using the bank account below.",
            "จึงใคร่ขอความกรุณาชำระค่าเรียนจำนวน <b>" + A.money(due) + "</b>" + (r.dueBy ? (r.started ? (r.next ? " ก่อนคาบเรียนถัดไป (" : " ภายในวันที่ (") : w.beforeTh) + esc(r.d(r.dueBy)) + ")" : "") + " ผ่านบัญชีธนาคารด้านล่างนี้")
        : L("The fee for this round has been paid in full — thank you.", "ค่าเรียนของรอบนี้ชำระครบเรียบร้อยแล้ว ขอบพระคุณมากค่ะ/ครับ")) + "</p></div>" +
      learnerBlock(e) +
      '<dl class="rp-meta rp-meta--small"><div><dt>' + L(w.roundEn, w.roundTh) + "</dt><dd>" + esc(when || "–") + "</dd></div>" +
      "<div><dt>" + L("Lessons", "จำนวนครั้ง") + "</dt><dd>" + r.n + L(" lessons · ", " ครั้ง · ") + A.num(st.total) + " " + L("hours", "ชั่วโมง") + "</dd></div>" +
      (e.pattern && e.pattern.length ? "<div><dt>" + L("Regular time", "วันเวลาเรียน") + "</dt><dd>" + esc(A.patternText(e.pattern)) + "</dd></div>" : "") + "</dl>" +
      (fee ? "" : '<table class="rp-tbl doc-items"><tbody><tr><td>' + esc(A.courseName(e.courseCode)) + " · " + L(w.itemEn, w.itemTh) + " · " + A.num(st.total) + " " + L("hours", "ชั่วโมง") + "</td><td>" + A.money(st.fee + (+e.discount || 0)) + "</td></tr>" +
        (+e.discount ? "<tr><td>" + L("Discount", "ส่วนลด") + "</td><td>−" + A.money(e.discount) + "</td></tr>" : "") +
        (st.paid > 0.009 ? "<tr><td>" + L("Paid", "ชำระแล้ว") + "</td><td>−" + A.money(st.paid) + "</td></tr>" : "") +
        '<tr class="doc-due"><th>' + L("Amount to pay", "ยอดที่ต้องชำระ") + "</th><th>" + A.money(due) + "</th></tr></tbody></table>" +
        (due > 0.009 ? '<p class="doc-words">(' + esc(A.bahtText(due)) + ")</p>" : "")) +
      (fee || due > 0.009 ? A.bankBlockHTML() : "") +
      '<div class="pn-msg pn-msg--small">' +
      (due > 0.009 || fee ? "<p>" + L("We will issue the receipt as soon as we have checked the slip.", "เมื่อตรวจสอบสลิปแล้ว ทางเราจะออกใบเสร็จรับเงินให้ทันที") + "</p>" +
        "<p>" + L("If you have already paid, please accept our apologies and disregard this notice.", "หากท่านชำระเรียบร้อยแล้ว ต้องขออภัยมา ณ ที่นี้ และขอบพระคุณในความกรุณาค่ะ/ครับ") + "</p>" : "") +
      "<p>" + L("With sincere thanks,", "ด้วยความเคารพและขอบพระคุณอย่างสูง") + "<br>" + esc(A.db.org.name) + "</p></div>" +
      foot(A.today()) + "</article>";
  };
  A.paymentNoticeText = function (e) {
    var st = A.stats(e), r = roundInfo(e), who = addressee(e), due = Math.max(0, st.balance), fee = e.fee == null || e.feeTBD, w = noticeWords(e, who);
    var when = r.first ? r.d(r.first) + (r.last && r.last !== r.first ? " – " + r.d(r.last) : "") : "";
    var lines = [L("Dear " + who.en + ",", "เรียน " + who.th), "",
      L(w.en + A.courseName(e.courseCode) + ".", w.th + A.courseName(e.courseCode) + w.thEnd), "",
      L(w.roundEn + ": ", w.roundTh + ": ") + (when || "–"),
      L("Lessons: ", "จำนวน: ") + r.n + L(" lessons · ", " ครั้ง · ") + A.num(st.total) + " " + L("hours", "ชั่วโมง")];
    if (e.pattern && e.pattern.length) lines.push(L("Regular time: ", "วันเวลาเรียน: ") + A.patternText(e.pattern));
    lines.push("");
    if (fee) lines.push(L("We will confirm the course fee for this round with you shortly.", "ทางเราจะแจ้งยืนยันค่าเรียนของรอบนี้ให้ทราบอีกครั้งในเร็ว ๆ นี้"));
    else if (due > 0.009) {
      if (r.started && r.taught.length) lines.push(L("Lessons already taught in this round: " + r.taught.length + " (" + r.taught.map(function (x) { return r.d(x.date); }).join(", ") + ")", "เรียนรอบนี้ไปแล้ว " + r.taught.length + " ครั้ง (" + r.taught.map(function (x) { return r.d(x.date); }).join(", ") + ")"));
      lines.push(L("Amount to pay: " + A.money(due) + (r.dueBy ? (r.started ? (r.next ? " (before the next lesson, " : " (by ") : " (before the first lesson, ") + r.d(r.dueBy) + ")" : ""),
                   "ยอดที่ต้องชำระ: " + A.money(due) + (r.dueBy ? (r.started ? (r.next ? " (ก่อนคาบเรียนถัดไป " : " (ภายใน ") : (w.k === "renew" ? " (ก่อนวันเริ่มเรียนรอบใหม่ " : " (ก่อนวันเริ่มเรียน ")) + r.d(r.dueBy) + ")" : "")));
    }
    else lines.push(L("The fee for this round has been paid in full — thank you.", "ค่าเรียนของรอบนี้ชำระครบเรียบร้อยแล้ว ขอบพระคุณมากค่ะ/ครับ"));
    if (fee || due > 0.009) lines.push.apply(lines, [""].concat(A.bankText(), [
      L("We will issue the receipt as soon as we have checked it.", "เมื่อตรวจสอบยอดแล้ว ทางเราจะออกใบเสร็จรับเงินให้ทันที"),
      L("If you have already paid, please accept our apologies and disregard this message.", "หากท่านชำระเรียบร้อยแล้ว ต้องขออภัยมา ณ ที่นี้ค่ะ/ครับ")]));
    lines.push("", L("With sincere thanks,", "ด้วยความเคารพและขอบพระคุณอย่างสูง"), A.db.org.name);
    return lines.join("\n");
  };
  A.openPaymentNotice = function (e) {
    A.showDoc(A.paymentNoticeHTML(e), "payment-notice-" + A.slug(A.userName(e.studentId)) + "-" + e.courseCode,
      { to: A.guardianEmails(e), lineTo: A.lineIds(e), subject: L("Payment notice · ", "แจ้งชำระค่าเรียน · ") + A.courseName(e.courseCode) + " · " + A.db.org.name, text: function () { return A.paymentNoticeText(e); },
        banks: true, render: function () { return A.paymentNoticeHTML(e); } });
  };

  var prev = A.onAct;
  A.onAct = function (act, b, ev) {
    var id = b.getAttribute("data-id");
    if (act === "doc-receipt") return A.openReceipt(A.byId("payments", id));
    if (act === "doc-schedule") return A.openSchedule(A.byId("enrolments", b.getAttribute("data-enr")), b.getAttribute("data-from") === "today" ? A.today() : "", b.getAttribute("data-asof") || "", b.getAttribute("data-ver") || "");
    if (act === "doc-pack") return A.openPack(A.byId("enrolments", b.getAttribute("data-enr")), b.getAttribute("data-ver") || "");
    if (act === "doc-paynotice") return A.openPaymentNotice(A.byId("enrolments", b.getAttribute("data-enr")));
    if (act === "smtp") return A.api("GET", "smtp").then(function (c) {
      A.form({
        title: L("Email settings (SMTP)", "ตั้งค่าอีเมล (SMTP)"),
        intro: L("Use your organisation's mail server or e.g. Gmail / Google Workspace with an app password (smtp.gmail.com, port 587, STARTTLS).", "ใช้เซิร์ฟเวอร์อีเมลขององค์กร หรือ Gmail / Google Workspace ด้วย App Password (smtp.gmail.com พอร์ต 587 แบบ STARTTLS)"),
        fields: [
          { name: "host", label: "SMTP host", value: c.host || "smtp.gmail.com", required: true },
          { name: "port", label: L("Port", "พอร์ต"), type: "number", value: c.port || 587, required: true },
          { name: "security", label: L("Security", "ความปลอดภัย"), type: "select", value: c.security || "starttls", options: [["starttls", "STARTTLS (587)"], ["ssl", "SSL/TLS (465)"], ["none", L("None (local only)", "ไม่มี (ใช้ภายในเท่านั้น)")]] },
          { name: "user", label: L("Username", "ชื่อผู้ใช้"), value: c.user || "" },
          { name: "password", label: L("Password / app password", "รหัสผ่าน / App Password"), type: "password", autocomplete: "new-password", hint: c.configured ? L("Leave empty to keep the saved password.", "เว้นว่างเพื่อใช้รหัสผ่านเดิม") : "" },
          { name: "sender", label: L("Send as (From)", "ชื่อผู้ส่ง (From)"), value: c.sender || ("DeepDistrict <" + (A.db.org.email || "") + ">"), full: true },
          { name: "test", label: L("Send a test email to me after saving", "ส่งอีเมลทดสอบถึงฉันหลังบันทึก"), type: "checkbox", value: true, full: true }
        ],
        onSave: function (v) {
          var test = v.test; delete v.test;
          return A.api("POST", "smtp", v).then(function () {
            if (!test) return A.toast(L("Saved", "บันทึกแล้ว"));
            return A.api("POST", "email", { to: [A.me.email], subject: "DeepDistrict test email", text: "Email from the DeepDistrict back office works." })
              .then(function () { A.toast(L("Saved — test email sent to ", "บันทึกแล้ว — ส่งอีเมลทดสอบถึง ") + A.me.email); });
          }).then(function () { A.route(); }).catch(function (e) { A.toast(e.message, "err"); return false; });
        }
      });
    });
    if (prev) prev(act, b, ev);
  };
})();
