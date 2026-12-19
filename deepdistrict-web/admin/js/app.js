/* ==========================================================================
   DeepDistrict back office — shell, sign-in, router and main pages
   ========================================================================== */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc, $ = A.$, $$ = A.$$;
  var root = document.getElementById("app");

  var ICON = {
    dashboard: '<path d="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z"/>',
    calendar: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    people: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M17 11a3 3 0 1 0 0-6M22 21c0-3-2-5-5-5.5"/>',
    enrol: '<path d="M4 4h16v16H4z"/><path d="M8 9h8M8 13h8M8 17h5"/>',
    sessions: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',
    payments: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
    courses: '<path d="M4 19.5V5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2zM20 19v3H6"/>',
    reports: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8M8 9h2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>',
    more: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    tests: '<path d="M9 3h6l1 3H8z"/><rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 11l2 2 4-4M8 17h8"/>',
    bank: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
    marking: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    live: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/><circle cx="12" cy="10.5" r="2.5"/>',
    pdf: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><rect x="8" y="12" width="5" height="5"/><path d="M15 13h1M15 16h1"/>',
    news: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10M7 12h6M7 16h10M15 12h2"/>',
    ai: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 11h7M8.5 14h4"/>',
    promo: '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15 9a3 3 0 0 1 0 6M18 6a7 7 0 0 1 0 12"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'
  };
  A.ico = ico;
  function ico(n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[n] + "</svg>"; }

  var NAV = [
    ["home", "My learning", "การเรียนของฉัน", "learner", "dashboard"],
    ["dashboard", "Home", "หน้าแรก", "staff"],
    ["calendar", "Calendar", "ปฏิทิน", "all"],
    ["lessonsum", "Lesson summaries to LINE", "สรุปการเรียนส่ง LINE", "admin", "bell"],
    ["requests", "Requests", "คำขอ", "all", "sessions"],
    ["inbox", "Notifications", "การแจ้งเตือน", "all", "bell"],
    ["tests", "Online tests", "ข้อสอบออนไลน์", "all", "tests"],
    ["bank", "Exam item bank", "คลังข้อสอบ", "staff", "bank"],
    ["sets", "Question sets", "ชุดข้อสอบ", "staff", "tests"],
    ["aitest", "Make a test with AI", "สร้างข้อสอบด้วย AI", "staff", "ai"],
    ["live", "Live class", "ห้องเรียนสด", "staff", "live"],
    ["marking", "Writing marking", "ตรวจ Writing", "staff", "marking"],
    ["docs", "PDF documents", "เอกสาร PDF", "staff", "pdf"],
    ["enrolments", "Courses in progress", "คอร์สที่กำลังเรียน", "staff", "enrol"],
    ["history", "Completed courses", "คอร์สที่จบแล้ว", "staff", "reports"],
    ["sessions", "Lessons log", "บันทึกการสอน", "staff"],
    ["people", "Students", "นักเรียน", "staff"],
    ["signups", "Sign-up requests", "คำขอสมัครใช้งาน", "admin", "people"],
    ["linechat", "LINE chat", "แชท LINE", "admin", "chat"],
    ["line", "Everyone on LINE", "ทุกคนใน LINE", "admin", "bell"],
    ["linekit", "LINE menu & course cards", "เมนูและคอร์สในแชท LINE", "admin", "promo"],
    ["notify", "LINE settings & main menu", "ตั้งค่า LINE และเมนูหลัก", "admin", "settings"],
    ["payments", "Payments", "การชำระเงิน", "admin"],
    ["courses", "Courses", "หลักสูตร", "admin"],
    ["content", "Website content", "เนื้อหาเว็บไซต์", "admin", "reports"],
    ["popups", "Pop-ups", "ป๊อปอัป", "admin", "promo"],
    ["blog", "News blog", "บล็อกข่าวสาร", "admin", "news"],
    ["ai", "AI settings", "ตั้งค่า AI", "admin", "ai"],
    ["search", "Search", "ค้นหา", "staff"],
    ["reports", "Reports & export", "รายงานและส่งออก", "all"],
    ["data", "Data: remove & restore", "จัดการข้อมูล (ลบ / กู้คืน)", "admin", "settings"],
    ["rawdata", "Raw data & backups", "ข้อมูลดิบและการสำรอง", "admin", "settings"],
    ["updates", "Update log", "บันทึกการอัปเดต", "admin", "reports"],
    ["company", "Company, receipts & signature", "บริษัท ใบเสร็จ และลายเซ็น", "admin", "pdf"],
    ["settings", "Settings", "ตั้งค่า", "all"]
  ];

  /* ------------------------------------------------------------ menu & permissions by role (server: access.py) */
  var NAV_GROUPS = [["learn", "Learning", "การเรียน"], ["tests", "Tests & classes", "ข้อสอบและห้องเรียน"], ["teach", "Teaching", "งานสอน"], ["admin", "Administration", "ผู้ดูแลระบบ"], ["general", "General", "ทั่วไป"]];
  var CEIL = { all: ["admin", "teacher", "student", "parent"], staff: ["admin", "teacher"], admin: ["admin"], learner: ["student", "parent"] };
  function accessPage(p) {
    if (p === "aitest") p = "sets";          // same permission as Question sets
    if (p === "linekit" || p === "linechat" || p === "linetest") p = "line";         // same permission as Parents on LINE
    var m = A.db && A.db.access && A.db.access.pages && A.db.access.pages[p];
    if (m) return m;
    var n = NAV.filter(function (x) { return x[0] === p; })[0];
    return n ? { group: "general", ceiling: CEIL[n[3]], roles: CEIL[n[3]] } : null;
  }
  A.navGroup = function (p) { var m = accessPage(p); return m ? m.group : "general"; };
  A.canOpen = function (p) {
    if (p === "enrolment") p = "enrolments";
    var m = accessPage(p);
    return !m || A.me.role === "admin" || m.roles.indexOf(A.me.role) !== -1;
  };
  A.showLocked = function () { return !A.db.access || A.db.access.showLocked !== false; };
  A.needs = function (p) { var m = accessPage(p); return m ? m.roles.map(A.roleName).join(", ") : ""; };
  A.navLabel = function (p) { var n = NAV.filter(function (x) { return x[0] === p; })[0]; return n ? L(n[1], n[2]) : p; };
  A.NAV = NAV;

  A._lockedPage = function (q) {
    var p = q.get("p") || "", m = accessPage(p);
    var ceilingOk = m && m.ceiling.indexOf(A.me.role) !== -1;
    return { title: A.navLabel(p) + " 🔒", html: '<section class="box locked"><div class="locked__ico">' + ico("lock") + "</div><h2>" + L("This page needs a different account level", "หน้านี้ต้องใช้สิทธิ์ระดับอื่น") + "</h2>" +
      '<p>' + L("Who can open it: ", "ผู้ที่เปิดได้: ") + "<b>" + esc(A.needs(p)) + "</b>. " + L("You are signed in as ", "คุณเข้าสู่ระบบในฐานะ ") + "<b>" + esc(A.roleName(A.me.role)) + "</b>.</p>" +
      '<p class="muted">' + (ceilingOk ? L("An admin has turned this page off for your level. Ask an admin if you need it.", "ผู้ดูแลระบบปิดหน้านี้สำหรับระดับของคุณ หากต้องการใช้ โปรดติดต่อผู้ดูแลระบบ")
        : L("Ask the centre if you need access — for example, teachers get a teacher account.", "หากต้องการใช้งาน โปรดติดต่อศูนย์ เช่น ครูจะได้รับบัญชีระดับครู")) + "</p>" +
      '<a class="btn btn--primary" href="#/' + (A.isStaff() ? "dashboard" : "home") + '">' + L("Back to my start page", "กลับหน้าหลักของฉัน") + "</a></section>" };
  };

  A._accessPage = function () {
    var acc = A.db.access || { pages: {} }, roles = ["teacher", "student", "parent"];
    var rows = NAV_GROUPS.map(function (g) {
      var list = NAV.filter(function (n) { return A.navGroup(n[0]) === g[0]; });
      return '<tr class="acc-group"><th colspan="5">' + L(g[1], g[2]) + "</th></tr>" + list.map(function (n) {
        var m = accessPage(n[0]);
        return "<tr><td>" + ico(n[4] || n[0]) + " " + L(n[1], n[2]) + '</td><td class="acc-c">✓</td>' + roles.map(function (r) {
          if (m.ceiling.indexOf(r) === -1) return '<td class="acc-c muted" title="' + esc(L("Not available for this level", "ระดับนี้ใช้ไม่ได้")) + '">—</td>';
          return '<td class="acc-c"><input type="checkbox" data-acc="' + n[0] + '" data-role="' + r + '"' + (m.roles.indexOf(r) !== -1 ? " checked" : "") + (m.fixed ? " disabled" : "") + ' aria-label="' + esc(L(n[1], n[2]) + " · " + A.roleName(r)) + '"></td>';
        }).join("") + "</tr>";
      }).join("");
    }).join("");
    return { title: L("Menu & permissions", "เมนูและสิทธิ์การใช้งาน"), html:
      '<section class="box"><p class="muted">' + L("Everyone sees the full menu. Pages a person cannot open show a lock and the level they need. Untick a box to take a page away from a level. You can only limit rights — a level never gets more than it is built for (—), and admins always keep every page.",
        "ทุกคนเห็นเมนูทั้งหมด หน้าที่เปิดไม่ได้จะแสดงรูปกุญแจและระดับที่ต้องใช้ เอาเครื่องหมายออกเพื่อปิดหน้านั้นสำหรับระดับนั้น ระบบให้จำกัดสิทธิ์ได้เท่านั้น จะเพิ่มสิทธิ์เกินกว่าที่ระดับนั้นออกแบบไว้ (—) ไม่ได้ และผู้ดูแลระบบเปิดได้ทุกหน้าเสมอ") + "</p>" +
      '<label class="check"><input type="checkbox" data-acc-locked' + (A.showLocked() ? " checked" : "") + "> " + L("Show locked pages in the menu (with a lock)", "แสดงหน้าที่ล็อกไว้ในเมนู (พร้อมรูปกุญแจ)") + "</label>" +
      '<div class="tbl-wrap"><table class="tbl acc"><thead><tr><th>' + L("Page", "หน้า") + "</th><th>" + A.roleName("admin") + "</th>" + roles.map(function (r) { return "<th>" + A.roleName(r) + "</th>"; }).join("") + "</tr></thead><tbody>" + rows + "</tbody></table></div>" +
      '<div class="btnrow"><button class="btn btn--primary" data-act="acc-save">' + L("Save permissions", "บันทึกสิทธิ์") + "</button></div></section>" };
  };
  A.saveAccess = function () {
    var remove = {};
    $$("[data-acc]").forEach(function (c) { if (!c.checked && !c.disabled) (remove[c.getAttribute("data-acc")] = remove[c.getAttribute("data-acc")] || []).push(c.getAttribute("data-role")); });
    var lockedEl = $("[data-acc-locked]");
    return A.api("POST", "access", { remove: remove, showLocked: lockedEl ? lockedEl.checked : true }).then(function (r) {
      A.db.access = r; A.toast(L("Saved", "บันทึกแล้ว")); root.innerHTML = ""; A.route();
    }).catch(function (e) { A.toast(e.message, "err"); });
  };

  /* ------------------------------------------------------------ scoping for teachers */
  A.visibleEnrolments = function () {
    return A.db.enrolments.filter(function (e) { return A.me.role !== "teacher" || e.teacherId === A.me.id; });
  };
  A.canEditEnrolment = function (e) { return A.isAdmin() || (A.me.role === "teacher" && e && e.teacherId === A.me.id); };

  /* ------------------------------------------------------------ small widgets */
  A.courseStatusBadge = function (st) {
    return st === "cancelled" ? A.badge("cancelled", L("Cancelled", "ยกเลิก")) : st === "closed" ? A.badge("paused", L("Closed for now", "ปิดรับชั่วคราว")) : A.badge("done", L("Open", "เปิด"));
  };
  A.badge = function (status, label) { return '<span class="badge badge--' + esc(status) + '">' + esc(label || A.statusName(status)) + "</span>"; };
  A.bar = function (st) {
    var cls = st.remaining <= A.db.org.lowHours && st.total ? " bar--low" : "";
    return '<div class="bar' + cls + '" title="' + A.num(st.used) + " / " + A.num(st.total) + '"><i style="width:' + st.pct + '%"></i></div>';
  };
  A.empty = function (en, th, action) { return '<div class="empty"><p>' + esc(L(en, th)) + "</p>" + (action || "") + "</div>"; };
  function kpi(label, value, sub, tone) { return '<div class="kpi' + (tone ? " kpi--" + tone : "") + '"><span>' + esc(label) + "</span><strong>" + value + "</strong>" + (sub ? "<small>" + sub + "</small>" : "") + "</div>"; }
  A.kpi = kpi;
  function table(head, rows, cls) {
    return '<div class="tbl-wrap"><table class="tbl ' + (cls || "") + '"><thead><tr>' + head.map(function (h) { return "<th>" + h + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) { return "<tr" + (r.attrs || "") + ">" + r.cells.map(function (c) { return "<td>" + c + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
  }
  A.table = table;
  function opts(list, val, blank) { return (blank ? '<option value="">' + esc(blank) + "</option>" : "") + list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join(""); }
  A.opts = opts;
  function peopleOpts(role) { return A.people(role).filter(function (u) { return u.active !== false; }).map(function (u) { return [u.id, u.name + (u.nick ? " (" + u.nick + ")" : "")]; }); }
  A.peopleOpts = peopleOpts;
  function courseOpts() { return A.coursesByGroup(A.courses().filter(function (c) { return c.active; })).map(function (c) { return [c.code, c.code + " · " + A.tx(c.title), A.groupName(c.group)]; }); }
  function enrolmentOpts() { return A.visibleEnrolments().filter(function (e) { return e.status !== "cancelled"; }).map(function (e) { return [e.id, A.enrolmentLabel(e)]; }); }
  A.enrolmentOpts = enrolmentOpts;
  var MODES = function () { return [["online", "Zoom"], ["onsite", L("Onsite", "ที่แล็บ")], ["hybrid", L("Hybrid", "ไฮบริด")]]; };
  A.MODES = MODES;

  /* ------------------------------------------------------------ forms used across pages */
  A.ageOf = function (dob) {
    var b = A.parse(dob), t = new Date(), a = t.getFullYear() - b.getFullYear();
    if (t.getMonth() < b.getMonth() || (t.getMonth() === b.getMonth() && t.getDate() < b.getDate())) a--;
    return isNaN(a) ? "–" : a;
  };
  A.editPerson = function (u, role) {
    u = u || { role: role || "student", active: true };
    var isNew = !u.id, staff = function (r) { return r === "admin" || r === "teacher"; };
    if (!A.isAdmin() && (staff(u.role) || isNew && staff(role))) return A.toast(L("Only admins can manage staff accounts.", "เฉพาะผู้ดูแลระบบเท่านั้นที่จัดการบัญชีเจ้าหน้าที่ได้"), "err");
    var roles = Object.keys(A.ROLES).filter(function (r) { return A.isAdmin() || !staff(r); }).map(function (r) { return [r, A.roleName(r)]; });
    A.form({
      title: isNew ? (u.role === "student" ? L("Add a student", "เพิ่มนักเรียน") : u.role === "parent" ? L("Add a parent", "เพิ่มผู้ปกครอง") : L("Add person", "เพิ่มบุคคล")) : L("Edit", "แก้ไข") + " · " + u.name,
      intro: isNew && u.role === "student" ? esc(L("Only the name is needed. Students do not sign up themselves — you add them here. Everything else can be filled in later.", "ใส่แค่ชื่อก็พอ นักเรียนไม่ต้องสมัครเอง ผู้ดูแลเพิ่มชื่อได้ที่นี่ ข้อมูลอื่นเพิ่มภายหลังได้")) : "",
      fields: [
        { name: "role", label: L("Role", "บทบาท"), type: "select", options: roles, value: u.role, required: true, more: isNew && !!role },
        { name: "name", label: L("Full name", "ชื่อ-นามสกุล"), value: u.name, required: true },
        { name: "nick", label: L("Nickname", "ชื่อเล่น"), value: u.nick },
        { name: "photo", label: L("Photo", "รูปถ่าย"), type: "image", max: 360, value: u.photo, hint: L("A small photo helps teachers recognise the learner. Optional.", "รูปเล็ก ๆ ช่วยให้ครูจำผู้เรียนได้ ไม่บังคับ") },
        { name: "dob", label: L("Date of birth", "วันเกิด"), type: "date", value: u.dob },
        { name: "phone", label: L("Contact number / LINE", "เบอร์ติดต่อ / LINE"), value: u.phone },
        { name: "email", label: L("Email", "อีเมล"), type: "email", value: u.email, more: u.role === "student" },
        { name: "school", label: L("School / organisation", "โรงเรียน / หน่วยงาน"), value: u.school },
        { name: "grade", label: L("Grade / class", "ระดับชั้น"), value: u.grade },
        { name: "goal", label: L("Expected goal", "เป้าหมายที่คาดหวัง"), type: "textarea", value: u.goal, full: true, hint: L("e.g. IELTS 6.5 by June, enter a science programme at M.4, pass the school exam", "เช่น IELTS 6.5 ภายในมิถุนายน, สอบเข้าห้องวิทย์ ม.4, สอบผ่านวิชาที่โรงเรียน") },
        { name: "guardianId", label: L("Parent / guardian", "ผู้ปกครอง"), type: "select", options: [["", L("New parent — fill in below (or leave empty)", "ผู้ปกครองใหม่ — กรอกด้านล่าง (หรือเว้นว่าง)")]].concat(peopleOpts("parent")), value: u.guardianId },
        { name: "parentName", label: L("Parent's name", "ชื่อผู้ปกครอง"), value: "" },
        { name: "parentRelation", label: L("Relation", "ความสัมพันธ์"), type: "select", options: [["", "–"], ["mother", L("Mother", "แม่")], ["father", L("Father", "พ่อ")], ["guardian", L("Guardian", "ผู้ปกครอง")], ["other", L("Other", "อื่น ๆ")]], value: "" },
        { name: "parentPhone", label: L("Parent's phone / LINE", "โทรศัพท์ / LINE ผู้ปกครอง"), value: "" },
        { name: "parentEmail", label: L("Parent's email (for their sign-in to see the timetable)", "อีเมลผู้ปกครอง (ใช้เข้าระบบดูตารางเรียนลูก)"), type: "email", value: "" },
        { name: "consentDate", label: L("PDPA consent received on", "วันที่ได้รับความยินยอม PDPA"), type: "date", value: u.consentDate, more: true, hint: L("Record when the learner (or guardian for under-20s) agreed to data use.", "บันทึกวันที่ผู้เรียน (หรือผู้ปกครองกรณีอายุต่ำกว่า 20 ปี) ให้ความยินยอม") },
      ].concat(A.isAdmin() ? [
        { name: "password", label: L("Sign-in password", "รหัสผ่านเข้าระบบ"), type: "password", autocomplete: "new-password", more: !staff(u.role), hint: u.hasLogin ? L("This person can sign in. Leave empty to keep the password.", "บุคคลนี้เข้าระบบได้แล้ว เว้นว่างเพื่อใช้รหัสผ่านเดิม") : L("Staff only. Students and parents create their own password with a sign-up link (their page → ✉️ Sign-up link).", "เฉพาะเจ้าหน้าที่ นักเรียนและผู้ปกครองตั้งรหัสผ่านเองผ่านลิงก์สมัคร (หน้าของบุคคลนั้น → ✉️ ลิงก์สมัคร)") }
      ] : []).concat([
        { name: "active", label: L("Active", "ใช้งานอยู่"), type: "checkbox", value: u.active !== false, more: true },
        { name: "notes", label: L("Notes", "บันทึก"), type: "textarea", value: u.notes, full: true, more: true }
      ]),
      history: isNew ? null : { col: "users", id: u.id },
      validate: function (v) {
        if (v.role === "student" && !v.guardianId && !(v.parentName || "").trim() && ((v.parentPhone || "").trim() || (v.parentEmail || "").trim())) return L("Type the parent's name too.", "กรุณาพิมพ์ชื่อผู้ปกครองด้วย");
        if (v.role === "student" && !v.guardianId && v.parentEmail && A.db.users.some(function (x) { return (x.email || "").toLowerCase() === v.parentEmail.trim().toLowerCase(); })) return L("This parent email is already used — choose that parent from the list instead.", "อีเมลผู้ปกครองนี้มีอยู่แล้ว — เลือกผู้ปกครองคนนั้นจากรายการแทน");
        if (v.email && A.db.users.some(function (x) { return x.id !== u.id && (x.email || "").toLowerCase() === v.email.toLowerCase(); })) return L("This email is already used.", "อีเมลนี้มีผู้ใช้แล้ว");
        if (staff(v.role) && !v.email) return L("Staff need an email to sign in.", "เจ้าหน้าที่ต้องมีอีเมลเพื่อเข้าระบบ");
        if (staff(v.role) && !u.hasLogin && !v.password) return L("Set a password for this staff account.", "กรุณาตั้งรหัสผ่านสำหรับบัญชีเจ้าหน้าที่");
        if (v.password && !v.email) return L("An email is needed to sign in.", "ต้องมีอีเมลเพื่อใช้เข้าระบบ");
        if (v.password && v.password.length < 8) return L("Password must be at least 8 characters.", "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร");
        if (u.id === A.me.id && v.role !== "admin" && A.me.role === "admin" && A.people("admin").length < 2) return L("Keep at least one admin.", "ต้องมีผู้ดูแลระบบอย่างน้อย 1 คน");
      },
      onReady: function (form) {
        function upd() {
          var stu = form.elements.role.value === "student", nw = !form.elements.guardianId.value;
          form.elements.guardianId.closest(".mf").hidden = !stu;
          ["dob", "goal"].forEach(function (k) { form.elements[k].closest(".mf").hidden = !stu; });
          ["parentName", "parentRelation", "parentPhone", "parentEmail"].forEach(function (k) { form.elements[k].closest(".mf").hidden = !(stu && nw); });
          if (form.elements.password) { var lr = !staff(form.elements.role.value); form.elements.password.closest(".mf").hidden = lr; if (lr) form.elements.password.value = ""; }
        }
        form.elements.role.addEventListener("change", upd); form.elements.guardianId.addEventListener("change", upd); upd();
      },
      onSave: function (v) {
        var pw = v.password; delete v.password;
        var pName = (v.parentName || "").trim(), pPhone = (v.parentPhone || "").trim(), pEmail = (v.parentEmail || "").trim(), pRel = v.parentRelation || "";
        ["parentName", "parentPhone", "parentEmail", "parentRelation"].forEach(function (k) { delete v[k]; });
        if (v.role !== "student") { delete v.dob; delete v.goal; }
        var noParent = false, newParent = null;
        if (v.role === "student" && (!v.guardianId || v.guardianId === "__new")) {
          v.guardianId = "";
          if (pName) {   // a parent record is made automatically, linked to this learner, so the parent can see the timetable
            newParent = A.upsert("users", { role: "parent", name: pName, phone: pPhone, email: pEmail, relation: pRel, active: true });
            v.guardianId = newParent.id; A.logAct("Added parent " + pName + " for " + v.name + " (made automatically from the student form)");
          } else noParent = true;
        }
        var rec = Object.assign(u, v);
        if (pw) rec.password = pw;   // sent once over the API, hashed on the server, never stored in the browser
        A.upsert("users", rec); A.logAct((isNew ? "Added " : "Updated ") + A.roleName(rec.role) + " " + rec.name);
        if (noParent) A.logAct("Student " + rec.name + ": no parent recorded yet — a parent can be linked later");
        return A.save().then(function (ok) {
          if (!ok) return;
          A.toast(newParent ? L("Saved · parent " + newParent.name + " added and linked", "บันทึกแล้ว · เพิ่มผู้ปกครอง " + newParent.name + " และเชื่อมกับนักเรียนแล้ว")
            : noParent ? L("Saved · no parent recorded yet — you can add one later from Edit details", "บันทึกแล้ว · ยังไม่มีข้อมูลผู้ปกครอง — เพิ่มภายหลังได้ที่ แก้ไขข้อมูล") : L("Saved", "บันทึกแล้ว"));
          return A.load().then(function () {
            A.route();
            if (isNew && rec.role === "student" && A.isStaff() && confirm(L("Student added. Enrol " + rec.name + " in a course now?", "เพิ่มนักเรียนแล้ว ต้องการลงทะเบียนเรียนให้ " + rec.name + " ต่อเลยไหม?"))) location.hash = "#/enrol?student=" + rec.id;
          });
        });
      }
    });
  };

  var arcView = { type: "", shown: 30 };
  A.loadArchive = function (keep) {
    var box = A.$("[data-archive]"); if (!box) return;
    if (!keep) arcView = { type: "", shown: 30 };
    box.innerHTML = '<p class="muted">' + L("Loading…", "กำลังโหลด…") + "</p>";
    var COL = { users: L("People", "บุคคล"), enrolments: L("Enrolments", "การลงทะเบียน"), sessions: L("Lessons", "คาบเรียน"), payments: L("Payments", "การชำระเงิน"), requests: L("Requests", "คำขอ") };
    A.api("GET", "archive").then(function (d) {
      var st = d.stats || {}, all = d.items, count = {}, nEx = all.filter(function (r) { return r.example; }).length;
      all.forEach(function (r) { count[r._col] = (count[r._col] || 0) + 1; });
      var list = all.filter(function (r) { return !arcView.type || r._col === arcView.type; });
      var what = function (r) {
        if (r._col === "enrolments") return (A.userName(r.studentId) !== "–" ? A.userName(r.studentId) : r.studentId) + " · " + r.courseCode;
        if (r._col === "sessions") { var e = A.byId("enrolments", r.enrolmentId); return A.fmtDate(r.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) + " " + (r.start || "") + (e ? " · " + A.userName(e.studentId) : ""); }
        if (r._col === "payments") return (r.ref || "") + " · " + A.money(r.amount) + " · " + A.fmtDate(r.date);
        return r.name || r.type || r.id;
      };
      box.innerHTML = '<p class="muted">' + L(st.versions + " earlier versions kept · " + all.length + " archived records", "เก็บเวอร์ชันก่อนหน้า " + st.versions + " รายการ · รายการที่เก็บถาวร " + all.length + " รายการ") + "</p>" +
        (nEx ? '<p><button class="btn btn--danger btn--sm" data-act="archive-purge-examples">' + L("Remove all archived example data for good (" + nEx + ")", "ลบข้อมูลตัวอย่างที่เก็บถาวรทั้งหมดออกถาวร (" + nEx + " รายการ)") + "</button></p>" : "") +
        (all.length ? '<div class="tabs">' + [["", L("All", "ทั้งหมด"), all.length]].concat(Object.keys(COL).filter(function (k) { return count[k]; }).map(function (k) { return [k, COL[k], count[k]]; }))
          .map(function (t) { return '<button type="button" class="tab' + (t[0] === arcView.type ? " is-on" : "") + '" data-arc-type="' + t[0] + '">' + esc(t[1]) + " <span>" + t[2] + "</span></button>"; }).join("") + "</div>" +
          '<table class="tbl"><thead><tr><th>' + L("Type", "ประเภท") + "</th><th>" + L("Record", "รายการ") + "</th><th>" + L("Archived on", "เก็บถาวรเมื่อ") + "</th><th></th></tr></thead><tbody>" +
          list.slice(0, arcView.shown).map(function (r) {
            return "<tr><td>" + esc(COL[r._col] || r._col) + "</td><td>" + esc(what(r)) + A.exTag(r) + "</td><td>" + esc(new Date(r._archivedAt).toLocaleString(A.lang === "th" ? "th-TH" : "en-GB", { dateStyle: "medium", timeStyle: "short" })) +
              '</td><td class="nowrap"><button class="btn btn--xs" data-act="archive-restore" data-col="' + esc(r._col) + '" data-id="' + esc(r.id) + '">' + L("Restore", "กู้คืน") + '</button> <button class="btn btn--xs btn--danger" data-act="archive-purge" data-col="' + esc(r._col) + '" data-id="' + esc(r.id) + '">' + L("Remove for good", "ลบถาวร") + "</button></td></tr>";
          }).join("") + "</tbody></table>" +
          (list.length > arcView.shown ? '<p><button type="button" class="btn btn--sm" data-arc-more>' + L("Show " + Math.min(30, list.length - arcView.shown) + " more", "แสดงเพิ่มอีก " + Math.min(30, list.length - arcView.shown) + " รายการ") + "</button></p>" : "")
          : '<p class="muted">' + L("Nothing archived.", "ยังไม่มีรายการที่เก็บถาวร") + "</p>");
      box.querySelectorAll("[data-arc-type]").forEach(function (b) { b.addEventListener("click", function () { arcView = { type: b.getAttribute("data-arc-type"), shown: 30 }; A.loadArchive(true); }); });
      var more = box.querySelector("[data-arc-more]"); if (more) more.addEventListener("click", function () { arcView.shown += 30; A.loadArchive(true); });
    }).catch(function (e) { box.innerHTML = '<p class="alert">' + esc(e.message) + "</p>"; });
  };

  /* ------------------------------------------------------------ system menu: the only place where data is removed (admins) */
  A.loadImports = function () {
    var box = A.$("[data-imports]"); if (!box) return;
    A.api("GET", "import/batches").then(function (d) {
      box.innerHTML = d.items.length ? d.items.map(function (b) {
        return '<div class="imp"><div><b>' + esc(A.tx(b.title || { en: b.id, th: b.id })) + "</b><br><small class=\"muted\">" +
          esc(L(b.counts.users + " students · " + b.counts.enrolments + " enrolments · " + b.counts.sessions + " lessons · " + b.counts.customCourses + " courses",
                "นักเรียน " + b.counts.users + " คน · การลงทะเบียน " + b.counts.enrolments + " รายการ · คาบเรียน " + b.counts.sessions + " คาบ · หลักสูตร " + b.counts.customCourses + " หลักสูตร")) +
          "<br>" + esc(b.students.join(" · ")) + "</small></div>" +
          (b.done ? '<span class="badge badge--done">' + L("Imported ", "นำเข้าแล้ว ") + esc(new Date(b.done).toLocaleDateString(A.lang === "th" ? "th-TH" : "en-GB")) + "</span>"
            : '<button class="btn btn--primary" data-act="import-batch" data-id="' + esc(b.id) + '">' + L("Import", "นำเข้า") + "</button>") + "</div>";
      }).join("") : '<p class="muted">' + L("Nothing prepared to import.", "ไม่มีข้อมูลที่เตรียมไว้ให้นำเข้า") + "</p>";
    }).catch(function (e) { box.innerHTML = '<p class="alert">' + esc(e.message) + "</p>"; });
  };
  document.addEventListener("change", function (ev) {
    var inp = ev.target.closest && ev.target.closest("[data-addfile]"); if (!inp || !inp.files[0]) return;
    var f = inp.files[0]; inp.value = "";
    f.text().then(function (t) {
      var data; try { data = JSON.parse(t); } catch (e) { throw new Error(L("This is not a records file.", "ไฟล์นี้ไม่ใช่ไฟล์ข้อมูล")); }
      return A.api("POST", "import/add", { file: data, preview: true }).then(function (sum) {
        var a = sum.added || {}, row = function (k, en, th, unit) { return a[k] ? "<li>" + L(a[k] + " " + en, th + " " + a[k] + " " + unit) + "</li>" : ""; };
        var html = "<ul>" + row("users", "people", "นักเรียน / ผู้ปกครอง", "คน") + row("enrolments", "enrolments", "การลงทะเบียน", "รายการ") + row("sessions", "lessons", "คาบเรียน", "คาบ") + row("payments", "payments", "การชำระเงิน", "รายการ") +
          (sum.courses.length ? "<li>" + L("courses: ", "หลักสูตร: ") + esc(sum.courses.join(", ")) + "</li>" : "") + "</ul>" +
          (sum.students.length ? "<p><b>" + L("For: ", "สำหรับ: ") + "</b>" + esc(sum.students.join(" · ")) + "</p>" : "") +
          (sum.skipped ? '<p class="muted">' + L(sum.skipped + " record(s) are already here and stay as they are.", "มีอยู่แล้ว " + sum.skipped + " รายการ — คงไว้ตามเดิม") + "</p>" : "");
        if (!Object.keys(a).length && !sum.courses.length) { A.toast(L("Everything in this file is already here — nothing to add.", "ข้อมูลในไฟล์มีอยู่แล้วทั้งหมด — ไม่มีอะไรต้องเพิ่ม")); return; }
        return A.confirmCard(L("Add these records?", "เพิ่มข้อมูลเหล่านี้ไหม?"), html, L("Add", "เพิ่มข้อมูล"), L("Cancel", "ยกเลิก")).then(function (yes) {
          if (!yes) return;
          return A.api("POST", "import/add", { file: data }).then(function () { A.toast(L("Records added", "เพิ่มข้อมูลแล้ว")); return A.load(); }).then(function () { A.route(); });
        });
      });
    }).catch(function (e) { A.toast(e.message, "err"); });
  });
  A.removePerson = function (u) {
    var linked = A.db.enrolments.filter(function (e) { return e.studentId === u.id; });
    A.db.enrolments.forEach(function (e) { if (e.teacherId === u.id) e.teacherId = ""; });
    linked.forEach(function (e) { A.deleteEnrolment(e.id, true); });
    A.remove("users", u.id); A.logAct("Removed (archived) " + A.roleName(u.role) + " " + u.name + (linked.length ? " with " + linked.length + " enrolment(s)" : ""));
  };
  A._dataPage = function (q) {
    if (!A.isAdmin()) return A._lockedPage(new URLSearchParams("p=data"));
    var term = (q.get("q") || "").toLowerCase(), ex = function (c) { return A.db[c].filter(function (r) { return r.example; }).length; };
    var nEx = ex("users") + ex("enrolments") + ex("sessions") + ex("payments") + ex("requests");
    var hits = [];
    if (term.length >= 2) {
      A.db.users.forEach(function (u) { if ((u.name + " " + (u.nick || "") + " " + (u.email || "") + " " + (u.phone || "")).toLowerCase().indexOf(term) !== -1 && u.id !== A.me.id) hits.push(["users", u.id, A.roleName(u.role), A.userName(u.id), u]); });
      A.db.enrolments.forEach(function (e) { if (A.enrolmentLabel(e).toLowerCase().indexOf(term) !== -1) hits.push(["enrolments", e.id, L("Enrolment", "การลงทะเบียน"), A.enrolmentLabel(e), e]); });
      A.db.payments.forEach(function (p) { var e = A.byId("enrolments", p.enrolmentId); if (((p.ref || "") + " " + (e ? A.enrolmentLabel(e) : "")).toLowerCase().indexOf(term) !== -1) hits.push(["payments", p.id, L("Payment", "การชำระเงิน"), (p.ref || "") + " · " + A.money(p.amount) + " · " + A.fmtDate(p.date), p]); });
    }
    var html =
      '<p class="note">' + L("Real data stays: the everyday screens have no delete buttons. Here an admin can take a record out of use (it is archived and can be restored), and remove an archived record for good. A sealed copy is always kept in the database's permanent archive for audit.",
        "ข้อมูลจริงจะคงอยู่: หน้าจอทั่วไปไม่มีปุ่มลบ ที่หน้านี้ผู้ดูแลระบบนำรายการออกได้ (ย้ายไปเก็บถาวรและกู้คืนได้) และลบรายการที่เก็บถาวรแล้วออกถาวรได้ ระบบยังเก็บสำเนาที่แก้ไขไม่ได้ไว้ในที่เก็บถาวรของฐานข้อมูลเพื่อการตรวจสอบเสมอ") + "</p>" +
      '<section class="box"><header><h2>' + L("Example data", "ข้อมูลตัวอย่าง") + "</h2></header>" +
      (nEx ? "<p>" + L(nEx + " example records (tagged Example) are in the system. Remove them before you start with real data.", "มีข้อมูลตัวอย่าง " + nEx + " รายการ (ป้าย ตัวอย่าง) ควรลบออกก่อนเริ่มใช้ข้อมูลจริง") + '</p><button class="btn btn--danger" data-act="example-remove">' + L("Remove all example data", "ลบข้อมูลตัวอย่างทั้งหมด") + "</button>"
        : '<p class="muted">' + L("No example data. ", "ไม่มีข้อมูลตัวอย่าง ") + '</p><button class="btn btn--sm" data-act="demo">' + L("Add the 5 example learners (for training)", "เพิ่มนักเรียนตัวอย่าง 5 คน (สำหรับฝึกใช้งาน)") + "</button>") + "</section>" +
      '<section class="box"><header><h2>' + L("Add records from a file", "เพิ่มข้อมูลจากไฟล์") + '</h2></header><p class="muted">' +
        L("Upload a DeepDistrict records file (.json). It only ADDS learners, enrolments and lessons that are not here yet — anything already in the system is left exactly as it is. You see what will be added and confirm first.",
          "อัปโหลดไฟล์ข้อมูล DeepDistrict (.json) ระบบจะ เพิ่ม เฉพาะนักเรียน การลงทะเบียน และคาบเรียนที่ยังไม่มี — ข้อมูลที่มีอยู่แล้วไม่ถูกแก้ไขใด ๆ จะแสดงสิ่งที่จะเพิ่มให้ยืนยันก่อน") +
        '</p><label class="btn btn--primary">' + L("Choose file…", "เลือกไฟล์…") + '<input type="file" accept=".json,application/json" data-addfile hidden></label></section>' +
      '<section class="box"><header><h2>' + L("Import prepared records", "นำเข้าข้อมูลที่เตรียมไว้") + '</h2></header><div data-imports><p class="muted">' + L("Loading…", "กำลังโหลด…") + "</p></div></section>" +
      '<section class="box"><header><h2>' + L("Take a record out of use", "นำรายการออกจากระบบ") + '</h2></header><form class="filters" data-filters><label>' + L("Find a person, enrolment or payment", "ค้นหาบุคคล การลงทะเบียน หรือการชำระเงิน") +
      '<input type="search" name="q" value="' + esc(q.get("q") || "") + '" placeholder="' + esc(L("name, course, receipt no.…", "ชื่อ หลักสูตร เลขที่ใบเสร็จ…")) + '"></label><button class="btn">' + L("Search", "ค้นหา") + "</button></form>" +
      (term.length >= 2 ? (hits.length ? table([L("Type", "ประเภท"), L("Record", "รายการ"), ""], hits.slice(0, 60).map(function (h) {
        return { cells: [esc(h[2]), esc(h[3]) + A.exTag(h[4]), '<button class="btn btn--xs btn--danger" data-act="remove-rec" data-col="' + h[0] + '" data-id="' + esc(h[1]) + '">' + L("Remove (archive)", "นำออก (เก็บถาวร)") + "</button>"] };
      })) : A.empty("Nothing found.", "ไม่พบรายการ")) : '<p class="muted">' + L("Type at least 2 letters.", "พิมพ์อย่างน้อย 2 ตัวอักษร") + "</p>") + "</section>" +
      '<section class="box"><header><h2>' + L("Archived records", "รายการที่เก็บถาวร") + "</h2></header>" +
      '<p class="muted">' + L("Restore puts a record back exactly as it was. Open any record and press History to see its earlier versions.", "กดกู้คืนเพื่อนำกลับมาเหมือนเดิม เปิดรายการใดก็ได้แล้วกด ประวัติการแก้ไข เพื่อดูเวอร์ชันก่อนหน้า") + '</p><div data-archive></div></section>';
    return { title: L("Data: remove & restore", "จัดการข้อมูล (ลบ / กู้คืน)"), html: html, after: function () { A.loadArchive(); A.loadImports(); } };
  };

  A.editEnrolment = function (e, preset) {
    e = e || Object.assign({ status: "active", start: A.today(), mode: "hybrid", discount: 0 }, preset || {});
    var isNew = !e.id;
    if (!A.isAdmin()) return A.toast(L("Only admins can create or change enrolments.", "เฉพาะผู้ดูแลระบบเท่านั้นที่สร้างหรือแก้ไขการลงทะเบียนได้"), "err");
    var c0 = A.course(e.courseCode) || A.courses()[0];
    A.form({
      title: isNew ? L("New enrolment", "ลงทะเบียนใหม่") : L("Edit enrolment", "แก้ไขการลงทะเบียน"),
      fields: [
        { name: "studentId", label: L("Student", "นักเรียน"), type: "select", options: (isNew ? [["__new", L("+ New student (type the name below)", "+ นักเรียนใหม่ (พิมพ์ชื่อด้านล่าง)")]] : []).concat(peopleOpts("student")), value: e.studentId || (isNew ? "__new" : ""), required: true },
        { name: "newName", label: L("New student's full name", "ชื่อ-นามสกุลนักเรียนใหม่"), value: "" },
        { name: "newNick", label: L("Nickname", "ชื่อเล่น"), value: "" },
        { name: "newGrade", label: L("Grade / school", "ชั้น / โรงเรียน"), value: "" },
        { name: "parentName", label: L("Parent's name", "ชื่อผู้ปกครอง"), value: "" },
        { name: "parentPhone", label: L("Parent's phone / LINE", "โทรศัพท์ / LINE ผู้ปกครอง"), value: "" },
        { name: "courseCode", label: L("Course", "หลักสูตร"), type: "select", options: courseOpts(), value: e.courseCode || c0.code, required: true },
        { name: "teacherId", label: L("Teacher", "ครูผู้สอน"), type: "select", options: [["", "–"]].concat(peopleOpts("staff")), value: e.teacherId },
        { name: "mode", label: L("Mode", "รูปแบบ"), type: "select", options: MODES(), value: e.mode },
        { name: "hours", label: L("Hours purchased", "จำนวนชั่วโมงที่ซื้อ"), type: "number", step: "0.5", min: 0, value: e.hours != null ? e.hours : c0.hours, required: true },
        { name: "rate", label: L("Rate per hour", "ราคาต่อชั่วโมง") + " (" + A.db.org.currency + ")", type: "number", step: "1", min: 0, value: e.rate != null ? e.rate : c0.rate, more: true },
        { name: "discount", label: L("Discount", "ส่วนลด") + " (" + A.db.org.currency + ")", type: "number", step: "1", min: 0, value: e.discount || 0, more: true },
        { name: "fee", label: L("Total fee", "ค่าเรียนรวม") + " (" + A.db.org.currency + ")", type: "number", step: "1", min: 0, value: e.fee, hint: L("Calculated from hours × rate − discount; you can override it.", "คำนวณจาก ชั่วโมง × ราคา − ส่วนลด และแก้ไขเองได้") },
        { name: "start", label: L("Enrolment date", "วันที่ลงทะเบียน"), type: "date", value: e.start, required: true },
        { name: "status", label: L("Status", "สถานะ"), type: "select", options: Object.keys(A.ENR_STATUS).map(function (k) { return [k, A.enrStatusName(k)]; }), value: e.status, more: isNew },
        { name: "pattern", label: L("Regular days & times (each day can differ)", "วันและเวลาเรียนปกติ (แต่ละวันต่างกันได้)"), type: "slots", value: e.pattern, blank: !isNew, hint: L("e.g. Mon 09:00–10:30, Tue 14:00–15:00, Wed 19:00–20:30", "เช่น จันทร์ 09:00–10:30, อังคาร 14:00–15:00, พุธ 19:00–20:30") }
      ].concat(isNew ? [
        { name: "auto", label: L("Create the lessons in the calendar now", "สร้างคาบเรียนในปฏิทินทันที"), type: "checkbox", value: true },
        { name: "firstFrom", label: L("First lesson on or after", "เริ่มคาบแรกตั้งแต่วันที่"), type: "date", value: A.addDays(e.start || A.today(), 1), more: true },
        { name: "payNow", label: L("Payment received now", "รับชำระเงินแล้วตอนนี้") + " (" + A.db.org.currency + ")", type: "number", step: "0.01", min: 0, value: "" },
        { name: "payMethod", label: L("Payment method", "ช่องทางชำระเงิน"), type: "select", value: "transfer", options: Object.keys(A.METHODS).map(function (k) { return [k, A.methodName(k)]; }) }
      ] : []).concat([
        { name: "goal", label: L("Learner goal / customisation", "เป้าหมายและการปรับหลักสูตร"), type: "textarea", value: e.goal, full: true, more: true }
      ]),
      onReady: function (form) {
        if (form.elements.newName) {
          var nf = ["newName", "newNick", "newGrade", "parentName", "parentPhone"];
          var togNew = function () { var on = form.elements.studentId.value === "__new"; nf.forEach(function (k) { form.elements[k].closest(".mf").hidden = !on; }); };
          form.elements.studentId.addEventListener("change", togNew); togNew();
        }
        var touched = e.fee != null && e.fee !== "";
        function calc() { if (!touched) form.elements.fee.value = Math.max(0, (+form.elements.hours.value || 0) * (+form.elements.rate.value || 0) - (+form.elements.discount.value || 0)); }
        form.elements.courseCode.addEventListener("change", function () { var c = A.course(form.elements.courseCode.value); if (c) { form.elements.hours.value = c.hours; form.elements.rate.value = c.rate; calc(); } });
        ["hours", "rate", "discount"].forEach(function (n) { form.elements[n].addEventListener("input", calc); });
        form.elements.fee.addEventListener("input", function () { touched = true; });
        calc();
        if (isNew) {
          var info = document.createElement("p"); info.className = "mf-diff mf-full"; form.querySelector(".mf-grid").appendChild(info);
          var upd = function () {
            var slots = A.$$(".slot", form).map(function (r) { return { day: +r.querySelector("[data-k=day]").value, start: r.querySelector("[data-k=start]").value, end: r.querySelector("[data-k=end]").value }; });
            var tmp = A.generateLessons({ id: "x", mode: form.elements.mode.value }, { pattern: slots, from: form.elements.firstFrom.value, hours: +form.elements.hours.value });
            info.textContent = form.elements.auto.checked && tmp.length ? L(tmp.length + " lessons from " + A.fmtDate(tmp[0].date) + " to " + A.fmtDate(tmp[tmp.length - 1].date), "จะสร้าง " + tmp.length + " คาบ ตั้งแต่ " + A.fmtDate(tmp[0].date) + " ถึง " + A.fmtDate(tmp[tmp.length - 1].date)) : L("No lessons will be created now.", "ยังไม่สร้างคาบเรียน");
          };
          form.addEventListener("input", upd); form.addEventListener("change", upd); upd();
        }
      },
      history: isNew ? null : { col: "enrolments", id: e.id },
      /* take a wrong enrolment out (archived with its lessons and payments, restorable from Data: remove & restore) */
      onDelete: isNew ? null : function () {
        var paid = A.db.payments.filter(function (p) { return p.enrolmentId === e.id; });
        if (paid.length && !confirm(L("This enrolment has " + paid.length + " payment(s). They will be archived too. If the learner just stopped, set Status to Cancelled instead (keeps the history). Continue?",
          "คอร์สนี้มีรายการชำระเงิน " + paid.length + " รายการ ซึ่งจะถูกเก็บถาวรไปด้วย หากนักเรียนแค่เลิกเรียน ให้เปลี่ยนสถานะเป็น \"ยกเลิก\" แทน (เก็บประวัติไว้) ต้องการทำต่อไหม?"))) return;
        A.deleteEnrolment(e.id);
        A.toast(L("Enrolment archived — restore it from Data: remove & restore", "นำการลงทะเบียนออกแล้ว — กู้คืนได้ที่ จัดการข้อมูล (ลบ / กู้คืน)"));
        location.hash = "#/enrolments";
      },
      validate: function (v) { if (v.studentId === "__new" && !(v.newName || "").trim()) return L("Type the new student's name.", "กรุณาพิมพ์ชื่อนักเรียนใหม่"); if (v.auto && !v.pattern.length) return L("Add at least one day and time, or untick 'Create the lessons'.", "กรุณาเพิ่มวันและเวลาอย่างน้อย 1 รายการ หรือเอาเครื่องหมายถูก 'สร้างคาบเรียน' ออก"); },
      onSave: function (v) {
        var auto = v.auto, payNow = +v.payNow || 0, method = v.payMethod, from = v.firstFrom;
        if (+v.fee > 0 && e.feeTBD) delete e.feeTBD;           // a fee was entered: no longer "fee not set"
        var nw = { name: (v.newName || "").trim(), nick: (v.newNick || "").trim(), grade: (v.newGrade || "").trim(), pName: (v.parentName || "").trim(), pPhone: (v.parentPhone || "").trim() };
        ["auto", "payNow", "payMethod", "firstFrom", "newName", "newNick", "newGrade", "parentName", "parentPhone"].forEach(function (k) { delete v[k]; });

        var draft = Object.assign({}, e, v), hoursWas = e.hours, patWas = A.patternKey(e.pattern);
        draft.id = draft.id || A.uid("e");
        var lessons = isNew && auto ? A.generateLessons(draft, { pattern: v.pattern, from: from, hours: v.hours }) : [];
        lessons.forEach(function (x) { x._stu = draft.studentId; });
        return A.clashOK(lessons).then(function (ok) {
          if (!ok) return false;
          lessons.forEach(function (x) { delete x._stu; });
          if (draft.studentId === "__new") {              // students do not sign up themselves: the admin adds them here
            var par = nw.pName ? A.upsert("users", { role: "parent", name: nw.pName, phone: nw.pPhone, active: true }) : null;
            var stu = A.upsert("users", { role: "student", name: nw.name, nick: nw.nick, grade: nw.grade, guardianId: par ? par.id : "", active: true });
            draft.studentId = stu.id;
            A.logAct("Added student " + nw.name + (par ? " (parent " + nw.pName + ")" : ""));
          }
          var rec = A.upsert("enrolments", Object.assign(e, draft));
          Array.prototype.push.apply(A.db.sessions, lessons);
          if (payNow > 0) A.db.payments.push({ id: A.uid("p"), enrolmentId: rec.id, date: A.today(), amount: payNow, method: method, ref: A.nextReceiptNo(), createdAt: new Date().toISOString() });
          A.logAct((isNew ? "Enrolled " : "Updated enrolment ") + A.enrolmentLabel(rec) + (lessons.length ? " · " + lessons.length + " lessons created" : ""));
          return A.save().then(function (saved) {
            if (!saved) return;
            A.toast(L("Saved", "บันทึกแล้ว") + (lessons.length ? L(" · " + lessons.length + " lessons added to the calendar", " · เพิ่ม " + lessons.length + " คาบในปฏิทินแล้ว") : ""));
            if (isNew) { location.hash = "#/enrolment/" + rec.id; setTimeout(function () { A.openPack(rec); }, 300); return; }
            A.route();
            if (+hoursWas !== +rec.hours && A.fitIssue(rec)) setTimeout(function () { A.planTimetable(rec, { fit: true }); }, 250);
            else if (patWas !== A.patternKey(rec.pattern)) setTimeout(function () { A.followPattern(rec); }, 150);   // package changed: show the fitted timetable to check and save

          });
        });
      }
    });
  };
  A.deleteEnrolment = function (id, silent) {
    var e = A.byId("enrolments", id);
    A.db.sessions = A.db.sessions.filter(function (s) { return s.enrolmentId !== id; });
    A.db.payments = A.db.payments.filter(function (p) { return p.enrolmentId !== id; });
    A.remove("enrolments", id);
    if (e && !silent) A.logAct("Archived enrolment " + A.enrolmentLabel(e) + " (with its lessons and payments)");
    A.save();
  };

  A.editSession = function (s, preset) {
    s = s || Object.assign({ status: "scheduled", date: A.today(), start: "16:00", hours: 1.5 }, preset || {});
    var isNew = !s.id;
    var eopts = enrolmentOpts();
    if (!eopts.length) return A.toast(L("Create an enrolment first.", "กรุณาสร้างการลงทะเบียนก่อน"), "err");
    var enr = A.byId("enrolments", s.enrolmentId);
    if (!A.isStaff()) return A.viewLesson(s);
    if (enr && !A.canEditEnrolment(enr)) return A.toast(L("You can only edit your own students' lessons. Ask an admin to set you as the teacher on this enrolment.", "แก้ไขได้เฉพาะคาบของนักเรียนที่คุณสอน กรุณาให้แอดมินกำหนดคุณเป็นครูในการลงทะเบียนนี้"), "err");
    A.form({
      title: isNew ? L("Add lesson", "เพิ่มคาบเรียน") : L("Lesson", "คาบเรียน") + " · " + A.fmtDate(s.date),
      fields: [
        { name: "enrolmentId", label: L("Enrolment", "การลงทะเบียน"), type: "select", options: eopts, value: s.enrolmentId, required: true, full: true },
        { name: "date", label: L("Date", "วันที่"), type: "date", value: s.date, required: true },
        { name: "start", label: L("Start time", "เวลาเริ่ม"), type: "time", value: s.start },
        { name: "hours", label: L("Hours", "จำนวนชั่วโมง"), type: "number", step: "0.25", min: 0.25, value: s.hours, required: true },
        { name: "status", label: L("Status", "สถานะ"), type: "select", options: Object.keys(A.STATUS).filter(function (k) { return (k !== "rescheduled" && (k !== "cancelled" || isNew)) || s.status === k; }).map(function (k) { return [k, A.statusName(k)]; }), value: s.status },
        { name: "mode", label: L("Mode", "รูปแบบ"), type: "select", options: MODES(), value: s.mode || (enr && enr.mode) || "online" },
        { name: "teacherId", label: L("Teacher", "ครูผู้สอน"), type: "select", options: [["", "–"]].concat(peopleOpts("staff")), value: s.teacherId || (enr && enr.teacherId) || (A.me.role === "teacher" ? A.me.id : "") },
        { name: "location", label: L("Room / place / Zoom link", "ห้อง / สถานที่ / ลิงก์ Zoom"), value: s.location || (enr && enr.location) || "" },
        { name: "topic", label: L("What was learned (topics)", "สิ่งที่เรียน (หัวข้อ)"), type: "textarea", value: s.topic, full: true },
        { name: "notes", label: L("Progress notes & homework", "บันทึกความก้าวหน้าและการบ้าน"), type: "textarea", value: s.notes, full: true }
      ].concat(isNew ? [] : [{ name: "changeReason", label: L("Why are the date / time / hours changing?", "เหตุผลที่เปลี่ยนวัน / เวลา / ชั่วโมง"), value: "", full: true }]),
      history: isNew ? null : { col: "sessions", id: s.id },
      extra: !isNew && A.canMoveLesson(s) ? '<button type="button" class="btn" data-move>' + L("Move / reschedule…", "เลื่อน / ย้ายคาบ…") + "</button>" +
        '<button type="button" class="btn btn--danger" data-cancel-lesson>' + L("Cancel this lesson…", "ยกเลิกคาบนี้…") + "</button>" : "",
      onReady: function (form, dlg) {
        var m = form.querySelector("[data-move]"); if (m) m.addEventListener("click", function () { dlg.close(); dlg.remove(); A.reschedule(s); });
        var cx = form.querySelector("[data-cancel-lesson]"); if (cx) cx.addEventListener("click", function () { dlg.close(); dlg.remove(); A.cancelLesson(s); });
        var hint = document.createElement("small"); form.elements.hours.parentNode.appendChild(hint);
        function upd() { hint.textContent = L("ends ", "เลิก ") + A.endOf({ start: form.elements.start.value, hours: +form.elements.hours.value }); }
        form.elements.start.addEventListener("input", upd); form.elements.hours.addEventListener("input", upd); upd();
        // a change of date / time / hours is marked on the lesson and needs a reason
        if (form.elements.changeReason) {
          A.reasonChips(form, "changeReason");
          var cr = form.elements.changeReason.closest(".mf");
          var tog = function () { cr.hidden = !(form.elements.date.value !== s.date || form.elements.start.value !== (s.start || "") || +form.elements.hours.value !== +s.hours); };
          ["date", "start", "hours"].forEach(function (n) { form.elements[n].addEventListener("input", tog); form.elements[n].addEventListener("change", tog); });
          tog();
        }
      },
      validate: function (v) {
        if (!isNew && (v.date !== s.date || (v.start || "") !== (s.start || "") || +v.hours !== +s.hours) && !String(v.changeReason || "").trim())
          return L("Please give the reason for changing the date / time.", "กรุณาระบุเหตุผลที่เปลี่ยนวัน / เวลา");
      },
      onSave: function (v) {
        var cand = Object.assign({}, s, v, { id: s.id || "new" });
        var check = v.status === "scheduled" || v.status === "done" ? A.clashOK([cand], s.id ? [s.id] : []) : Promise.resolve(true);
        return check.then(function (ok) { if (!ok) return false; return commitLesson(v); });
      }
    });
    function commitLesson(v) {
      {
        var why = v.changeReason; delete v.changeReason;
        if (!isNew && (v.date !== s.date || (v.start || "") !== (s.start || "") || +v.hours !== +s.hours)) {
          if (!s.changedFrom) s.changedFrom = { date: s.date, start: s.start || "", hours: +s.hours };   // keep the original time
          s.changeReason = why;
        }
        var rec = A.upsert("sessions", Object.assign(s, v));
        var e2 = A.byId("enrolments", rec.enrolmentId), st = A.stats(e2);
        A.logAct((isNew ? "Added lesson " : "Updated lesson ") + rec.date + " · " + A.enrolmentLabel(e2) + " · " + A.statusName(rec.status)); A.save();
        A.toast(st.over ? L("Saved — note: hours used exceed the package by " + A.num(st.over), "บันทึกแล้ว — ชั่วโมงที่ใช้เกินแพ็กเกจ " + A.num(st.over) + " ชม.") : L("Saved", "บันทึกแล้ว"), st.over ? "warn" : "");
        A.route();
      }
    }
  };

  A.scheduleSeries = function (enr) {
    var st = A.stats(enr);
    var last = st.sessions.filter(function (s) { return s.status !== "cancelled" && s.status !== "rescheduled"; }).map(function (s) { return s.date; }).sort().pop();
    var from0 = last && last >= A.today() ? A.addDays(last, 1) : (A.today() > enr.start ? A.addDays(A.today(), 1) : enr.start);
    A.form({
      title: L("Book more lessons", "จัดตารางเรียนเพิ่ม"),
      intro: esc(A.enrolmentLabel(enr)) + " · " + L("hours not booked yet: ", "ชั่วโมงที่ยังไม่ได้นัด: ") + "<strong>" + A.num(st.unscheduled) + "</strong>",
      fields: [
        { name: "pattern", label: L("Days & times (each day can differ)", "วันและเวลา (แต่ละวันต่างกันได้)"), type: "slots", value: enr.pattern },
        { name: "from", label: L("First lesson on or after", "เริ่มคาบแรกตั้งแต่วันที่"), type: "date", value: from0, required: true },
        { name: "endBy", label: L("Ends", "สิ้นสุดเมื่อ"), type: "select", value: "hours", options: [["hours", L("Hours are booked", "ครบจำนวนชั่วโมง")], ["count", L("Number of lessons", "ครบจำนวนครั้ง")], ["date", L("On a date", "ถึงวันที่กำหนด")]] },
        { name: "hours", label: L("Hours to book", "จำนวนชั่วโมงที่จะนัด"), type: "number", step: "0.25", min: 0.25, value: st.unscheduled || 1 },
        { name: "count", label: L("Number of lessons", "จำนวนครั้ง"), type: "number", step: "1", min: 1, value: 4 },
        { name: "to", label: L("Last day", "วันสุดท้าย"), type: "date", value: A.addDays(from0, 30) },
        { name: "keep", label: L("Save as this learner's regular times", "บันทึกเป็นเวลาเรียนปกติของผู้เรียนนี้"), type: "checkbox", value: true },
        { name: "grow", label: L("If more hours are booked than are left, add them to the course (and the fee)", "ถ้านัดเกินชั่วโมงที่เหลือ ให้เพิ่มชั่วโมง (และค่าเรียน) ในการลงทะเบียน"), type: "checkbox", value: true, full: true }
      ],
      onReady: function (form) {
        var info = document.createElement("p"); info.className = "mf-diff mf-full"; form.querySelector(".mf-grid").appendChild(info);
        function upd() {
          var by = form.elements.endBy.value;
          form.elements.hours.closest(".mf").hidden = by !== "hours"; form.elements.count.closest(".mf").hidden = by !== "count"; form.elements.to.closest(".mf").hidden = by !== "date";
          form.elements.grow.closest(".mf-check").hidden = !A.isAdmin();
          var slots = A.$$(".slot", form).map(function (r) { return { day: +r.querySelector("[data-k=day]").value, start: r.querySelector("[data-k=start]").value, end: r.querySelector("[data-k=end]").value }; });
          var ls = A.generateLessons(enr, { pattern: slots, from: form.elements.from.value, endBy: by, hours: +form.elements.hours.value, count: +form.elements.count.value, to: form.elements.to.value });
          var h = ls.reduce(function (t, x) { return t + x.hours; }, 0);
          info.textContent = ls.length ? L(ls.length + " lessons · " + A.num(h) + " h · " + A.fmtDate(ls[0].date) + " → " + A.fmtDate(ls[ls.length - 1].date), "จะนัด " + ls.length + " ครั้ง · " + A.num(h) + " ชม. · " + A.fmtDate(ls[0].date) + " → " + A.fmtDate(ls[ls.length - 1].date)) +
            (h > st.unscheduled + 0.001 ? L(" — " + A.num(h - st.unscheduled) + " h more than not yet booked", " — มากกว่าชั่วโมงที่ยังไม่ได้นัด " + A.num(h - st.unscheduled) + " ชม.") : "") : L("No lesson fits — check the days and dates.", "ไม่มีคาบที่ตรงเงื่อนไข — ตรวจสอบวันและวันที่");
        }
        form.addEventListener("input", upd); form.addEventListener("change", upd); upd();
      },
      validate: function (v) { if (!v.pattern.length) return L("Add at least one day and time.", "กรุณาเพิ่มวันและเวลาอย่างน้อย 1 รายการ"); },
      onSave: function (v) {
        var lessons = A.generateLessons(enr, { pattern: v.pattern, from: v.from, endBy: v.endBy, hours: v.hours, count: v.count, to: v.to });
        if (!lessons.length) { A.toast(L("No lesson fits — check the days and dates.", "ไม่มีคาบที่ตรงเงื่อนไข"), "err"); return false; }
        return A.clashOK(lessons).then(function (ok) {
          if (!ok) return false;
          var h = lessons.reduce(function (t, x) { return t + x.hours; }, 0), extra = Math.round((h - st.unscheduled) * 100) / 100;
          Array.prototype.push.apply(A.db.sessions, lessons);
          if (v.keep) enr.pattern = v.pattern;
          if (extra > 0.001 && v.grow && A.isAdmin()) {
            enr.hours = Math.round(((+enr.hours || 0) + extra) * 100) / 100;
            enr.fee = Math.max(0, (+enr.fee || 0) + extra * (+enr.rate || 0));
          }
          A.logAct("Scheduled " + lessons.length + " lessons for " + A.enrolmentLabel(enr) + (extra > 0.001 && v.grow && A.isAdmin() ? " (+" + extra + " h added to the course)" : ""));
          return A.save().then(function () { A.toast(L(lessons.length + " lessons added to the calendar", "เพิ่ม " + lessons.length + " คาบในปฏิทินแล้ว")); A.route(); });
        });
      }
    });
  };

  A.editPayment = function (p, preset) {
    if (!A.isAdmin()) return;
    p = p || Object.assign({ date: A.today(), method: "transfer" }, preset || {});
    var isNew = !p.id, eopts = enrolmentOpts();
    if (!eopts.length) return A.toast(L("Create an enrolment first.", "กรุณาสร้างการลงทะเบียนก่อน"), "err");
    var enr = A.byId("enrolments", p.enrolmentId);
    A.form({
      title: isNew ? L("Record payment", "บันทึกการชำระเงิน") : L("Edit payment", "แก้ไขการชำระเงิน"),
      fields: [
        { name: "enrolmentId", label: L("Enrolment", "การลงทะเบียน"), type: "select", options: eopts, value: p.enrolmentId, required: true, full: true },
        { name: "date", label: L("Date", "วันที่"), type: "date", value: p.date, required: true },
        { name: "amount", label: L("Amount", "จำนวนเงิน") + " (" + A.db.org.currency + ")", type: "number", step: "0.01", min: 0, value: p.amount != null ? p.amount : (enr ? Math.max(0, A.stats(enr).balance) : ""), required: true },
        { name: "method", label: L("Method", "ช่องทาง"), type: "select", options: Object.keys(A.METHODS).map(function (k) { return [k, A.methodName(k)]; }), value: p.method },
        { name: "ref", label: L("Receipt no.", "เลขที่ใบเสร็จ"), value: p.ref || A.nextReceiptNo() },
        { name: "note", label: L("Note", "หมายเหตุ"), type: "textarea", value: p.note, full: true }
      ],
      history: isNew ? null : { col: "payments", id: p.id },
      onSave: function (v) {
        var rec = A.upsert("payments", Object.assign(p, v));
        A.logAct((isNew ? "Payment " : "Updated payment ") + A.money(rec.amount) + " · " + A.enrolmentLabel(A.byId("enrolments", rec.enrolmentId)));
        return A.save().then(function () { A.toast(L("Payment saved", "บันทึกการชำระเงินแล้ว")); A.route(); if (isNew) A.openReceipt(rec); });
      }
    });
  };

  /* ------------------------------------------------------------ pages */
  var P = A.pages = {};
  P.locked = A._lockedPage; P.access = A._accessPage; P.data = A._dataPage;
  P.student = function (q, id) {
    var u = A.byId("users", id);
    if (!u || !A.isStaff()) return { title: L("Not found", "ไม่พบข้อมูล"), html: A.empty("This learner is not in your list.", "ไม่พบผู้เรียนนี้ในรายการของคุณ") };
    var g = u.guardianId && A.byId("users", u.guardianId);
    var mine = A.visibleEnrolments().filter(function (e) { return e.studentId === id; }).sort(function (a, b) { return (a.start || "").localeCompare(b.start || ""); });
    var enrs = mine.filter(function (e) { return !A.isFinished(e); }), done = mine.filter(A.isFinished);
    var all = [];
    enrs.forEach(function (e) { A.sessionsOf(e.id).forEach(function (s) { if (s.status !== "rescheduled") all.push(s); }); });
    all.sort(function (a, b) { return (a.date + (a.start || "")).localeCompare(b.date + (b.start || "")); });
    var html = '<p class="crumbs"><a href="#/people?role=student">← ' + L("Students & parents", "นักเรียนและผู้ปกครอง") + "</a></p>" +
      '<section class="box enr-card"><div class="enr-card__who">' + (u.photo ? '<img class="stu-photo" src="' + esc(u.photo) + '" alt="">' : "") + "<h2>" + esc(A.userName(u.id)) + A.exTag(u) + "</h2>" +
      '<p class="muted">' + esc([u.grade, u.school, u.dob ? L("born ", "เกิด ") + A.fmtDate(u.dob) + " (" + A.ageOf(u.dob) + L(" y", " ปี") + ")" : ""].filter(Boolean).join(" · ") || "–") + "</p>" +
      (u.goal ? '<p class="stu-goal">🎯 <b>' + L("Goal: ", "เป้าหมาย: ") + "</b>" + esc(u.goal) + "</p>" : "") +
      (g ? "<p>" + L("Parent: ", "ผู้ปกครอง: ") + '<button type="button" class="linkish" data-act="edit-person" data-id="' + esc(g.id) + '">' + esc(g.name) + "</button>" + (g.relation ? " (" + esc({ mother: L("mother", "แม่"), father: L("father", "พ่อ"), guardian: L("guardian", "ผู้ปกครอง"), other: L("other", "อื่น ๆ") }[g.relation] || g.relation) + ")" : "") + (g.phone ? " · " + esc(g.phone) : "") + (g.email ? " · " + esc(g.email) : "") + "</p>"
        : u.role === "student" ? '<p class="note note--warn">' + L("No parent recorded yet. Add one with ", "ยังไม่มีข้อมูลผู้ปกครอง เพิ่มได้ที่ ") + "<b>" + L("Edit details", "แก้ไขข้อมูล") + "</b>" + L(" — a parent account is made and linked automatically, so they can see the timetable.", " — ระบบจะสร้างบัญชีผู้ปกครองและเชื่อมให้อัตโนมัติ เพื่อให้ผู้ปกครองดูตารางเรียนได้") + "</p>" : "") +
      (u.phone || u.email ? '<p class="muted">' + esc([u.phone, u.email].filter(Boolean).join(" · ")) + "</p>" : "") +
      (A.lineRow ? A.lineRow(u, g) : "") +
      (all.length ? "<p><b>" + L("All lessons: ", "คาบเรียนทั้งหมด: ") + "</b>" + all.length + L(" · first ", " · คาบแรก ") + esc(A.fmtDate(all[0].date)) + L(" · last ", " · คาบสุดท้าย ") + esc(A.fmtDate(all[all.length - 1].date)) + "</p>" : "") +
      '</div><div class="enr-card__act">' + (A.isStaff() ? '<button class="btn btn--primary" data-act="new-enrolment" data-student="' + u.id + '">+ ' + L("Enrol in a course", "ลงทะเบียนเรียนเพิ่ม") + "</button>" : "") +
      (A.isAdmin() && !u.example ? '<button class="btn" data-act="cal-links" data-scope="student:' + u.id + '">🔗 ' + L("Calendar link for parents", "ลิงก์ปฏิทินให้ผู้ปกครอง") + "</button>" : "") +
      (A.isStaff() ? '<button class="btn" data-act="invite" data-id="' + u.id + '">✉️ ' + (u.hasLogin ? L("New password link", "ลิงก์ตั้งรหัสผ่านใหม่") : L("Sign-up link", "ลิงก์สมัครเข้าใช้งาน")) + "</button>" +
        (g ? '<button class="btn" data-act="invite" data-id="' + g.id + '">✉️ ' + (g.hasLogin ? L("New password link for the parent", "ลิงก์ตั้งรหัสใหม่ให้ผู้ปกครอง") : L("Sign-up link for the parent", "ลิงก์สมัครให้ผู้ปกครอง")) + "</button>" : "") : "") +
      '<button class="btn" data-act="edit-person" data-id="' + u.id + '">' + L("Edit details", "แก้ไขข้อมูล") + "</button>" +
      (A.isAdmin() && !u.example ? '<button class="btn" data-pdpa="' + u.id + '" title="' + esc(L("Everything kept about this learner (PDPA request)", "ข้อมูลทั้งหมดที่เก็บเกี่ยวกับผู้เรียนนี้ (คำขอตาม PDPA)")) + '">🔒 ' + L("Personal data", "ข้อมูลส่วนบุคคล") + "</button>" +
        (g ? '<button class="btn" data-pdpa="' + g.id + '">🔒 ' + L("Parent's personal data", "ข้อมูลส่วนบุคคลผู้ปกครอง") + "</button>" : "") : "") + "</div></section>" +
      (done.length ? '<p class="hist-note">🎓 ' + L(done.length + " finished course(s): ", "คอร์สที่จบแล้ว " + done.length + " คอร์ส: ") + done.map(function (e) { return '<a href="#/enrolment/' + e.id + '">' + esc(A.courseName(e.courseCode)) + "</a>"; }).join(" · ") + ' — <a href="#/history?q=' + encodeURIComponent(u.name || "") + '">' + L("Completed courses", "คอร์สที่จบแล้ว") + "</a></p>" : "") +
      (enrs.length ? enrs.map(function (e) {
        var st = A.stats(e), ls = st.sessions, n = 0, cum = 0;
        return '<section class="box stu-course"><header><h2><a href="#/enrolment/' + e.id + '">' + esc(A.courseName(e.courseCode)) + "</a> " + A.badge(e.status, A.enrStatusName(e.status)) + "</h2>" +
          '<div class="btnrow">' + (A.canEditEnrolment(e) ? '<button class="btn btn--sm btn--primary" data-act="renew" data-enr="' + e.id + '">↻ ' + L("Renew", "ต่อคอร์ส") + "</button>" : "") +
          (A.isAdmin() && e.renewOf ? '<button class="btn btn--sm" data-act="doc-paynotice" data-enr="' + e.id + '">💳 ' + L("Payment notice", "แจ้งชำระค่าเรียน") + "</button>" : "") +
          '<button class="btn btn--sm" data-act="doc-schedule" data-enr="' + e.id + '">' + L("Schedule report · PDF / image / text", "ใบรายงานวันเวลาเรียน · PDF / รูปภาพ / ข้อความ") + "</button>" +
          (A.canEditEnrolment(e) ? '<button class="btn btn--sm" data-act="edit-timetable" data-enr="' + e.id + '">🗓 ' + L("Timetable", "ตารางเรียน") + "</button>" : "") +
          (A.isAdmin() ? '<details class="menu-dd menu-dd--end"><summary class="btn btn--sm" title="' + esc(L("More", "เพิ่มเติม")) + '">⋯</summary><div><button class="neg" data-act="remove-enrolment" data-enr="' + e.id + '">🗑 ' + L("Remove this enrolment…", "นำการลงทะเบียนนี้ออก…") + "</button></div></details>" : "") + "</div></header>" +
          '<p class="muted">' + esc(L("Teacher: ", "ครู: ") + A.userName(e.teacherId)) + (e.pattern && e.pattern.length ? " · " + esc(A.patternText(e.pattern)) : "") + (e.goal ? " · " + esc(e.goal) : "") + "</p>" +
          A.fitBanner(e) +
          A.timelineCard(e).replace('<section class="box tlc"', '<section class="tlc tlc--inner"') +
          (ls.length ? table(["#", L("Date", "วันที่"), L("Time", "เวลา"), L("Hours", "ชม."), L("Status", "สถานะ"), L("Total", "สะสม")], ls.map(function (s) {
            var counts = s.status !== "cancelled" && s.status !== "rescheduled"; if (counts) { n++; cum += +s.hours || 0; }
            var st2 = s.status === "scheduled" && s.date < A.today() ? L("past, not updated", "ผ่านแล้วยังไม่อัปเดต") : A.statusName(s.status);
            return { attrs: ' data-session="' + s.id + '"', cells: [counts ? n : "–", esc(A.fmtDate(s.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })), esc(A.span(s)),
              s.timeTBC && !+s.hours ? "–" : A.num(s.hours), A.badge(s.status === "scheduled" && s.date < A.today() ? "noshow" : s.status, st2) + (s.autoDone ? ' <span class="muted">' + L("regular", "ปกติ") + "</span>" : "") + (A.markHtml(s) ? '<span class="lm-list">' + A.markHtml(s, true) + "</span>" : ""), counts ? A.num(cum) : ""] };
          }), "tbl--click") : A.empty("No lessons booked yet.", "ยังไม่มีคาบเรียน")) + "</section>";
      }).join("") : A.empty(done.length ? "No course in progress." : "Not enrolled in a course yet.", done.length ? "ไม่มีคอร์สที่กำลังเรียน" : "ยังไม่ได้ลงทะเบียนเรียน", '<button class="btn btn--primary" data-act="new-enrolment" data-student="' + u.id + '">+ ' + L("Enrol in a course", "ลงทะเบียนเรียน") + "</button>"));
    return { title: L("Learner timetable", "ตารางเรียนรายคน"), html: html };
  };

  P.dashboard = function () {
    var today = A.today(), in7 = A.addDays(today, 7), month = today.slice(0, 7);
    var enrs = A.visibleEnrolments(), ids = enrs.map(function (e) { return e.id; });
    var sess = A.db.sessions.filter(function (s) { return ids.indexOf(s.enrolmentId) !== -1; });
    var active = enrs.filter(function (e) { return e.status === "active" && !A.isFinished(e); });   // finished courses are not mixed in
    var students = {}; active.forEach(function (e) { students[e.studentId] = 1; });
    var hoursMonth = sess.filter(function (s) { return A.counts(s) && s.date.slice(0, 7) === month; }).reduce(function (t, s) { return t + (+s.hours || 0); }, 0);
    var upcoming = sess.filter(function (s) { return s.status === "scheduled" && s.date >= today && s.date <= in7; }).sort(function (a, b) { return (a.date + a.start).localeCompare(b.date + b.start); });
    var overdue = sess.filter(function (s) { return s.status === "scheduled" && s.date < today; });
    var low = active.map(function (e) { return { e: e, st: A.stats(e) }; }).filter(function (x) { return x.st.total && x.st.remaining <= A.db.org.lowHours; });
    var owing = enrs.map(function (e) { return { e: e, st: A.stats(e) }; }).filter(function (x) { return x.st.balance > 0.009 && x.e.status !== "cancelled"; });
    var owed = owing.reduce(function (t, x) { return t + x.st.balance; }, 0);
    var fixList = enrs.filter(function (e) { return A.fitIssue(e) && A.canEditEnrolment(e); });
    var todayL = sess.filter(function (s) { return s.status === "scheduled" && s.date === today; }).sort(function (a, b) { return (a.start || "").localeCompare(b.start || ""); });
    var week = upcoming.filter(function (s) { return s.date > today; });
    var reqs = A.pendingRequests();
    // past lessons not marked yet, grouped by course (one button per course opens just that question)
    var od = {}; overdue.forEach(function (s) { od[s.enrolmentId] = (od[s.enrolmentId] || 0) + 1; });
    var who = function (e) { var u = A.byId("users", e.studentId); return esc(u ? (u.nick || u.name) : "–") + ' <span class="muted">' + esc(e.courseCode) + "</span>"; };
    var row = function (icon, text, btn, cls) { return '<li class="todo__i' + (cls ? " " + cls : "") + '"><span class="todo__ic">' + icon + '</span><span class="todo__t">' + text + "</span>" + btn + "</li>"; };
    var todo = [];
    todayL.forEach(function (s) {
      var e = A.byId("enrolments", s.enrolmentId); if (!e) return;
      todo.push(row("🕒", "<b>" + esc(s.start || "") + "</b> " + who(e) + ' <span class="muted">· ' + A.hrs(s.hours) + "</span>",
        '<button type="button" class="btn btn--primary btn--sm" data-done="' + s.id + '">✓ ' + L("Learned", "เรียนแล้ว") + "</button>", "todo__i--now"));
    });
    Object.keys(od).forEach(function (id) {
      var e = A.byId("enrolments", id); if (!e || !A.canEditEnrolment(e)) return;
      todo.push(row("⏰", who(e) + " — " + L(od[id] + " past lesson(s) not marked yet", "มี " + od[id] + " คาบที่ผ่านไปแล้ว ยังไม่ได้บันทึก"),
        '<button type="button" class="btn btn--sm" data-act="plan-past" data-enr="' + id + '">' + L("Mark them", "บันทึก") + " →</button>"));
    });
    if (reqs.length) todo.push(row("📨", L(reqs.length + " request(s) from parents or learners", "คำขอจากผู้ปกครองหรือนักเรียน " + reqs.length + " รายการ"), '<a class="btn btn--sm" href="#/requests">' + L("Answer", "ตอบ") + " →</a>"));
    fixList.forEach(function (e) {
      var fi = A.fitIssue(e);
      todo.push(row("⚖", who(e) + " — " + L("booked " + A.num(fi.booked) + " h, package " + A.num(fi.total) + " h", "นัดไว้ " + A.num(fi.booked) + " ชม. แพ็กเกจ " + A.num(fi.total) + " ชม."),
        '<button type="button" class="btn btn--sm" data-act="fit-package" data-enr="' + e.id + '">' + L("Fix", "แก้ไข") + " →</button>"));
    });
    if (A.isAdmin()) owing.slice(0, 5).forEach(function (x) {
      todo.push(row("💳", who(x.e) + " — " + L("owes ", "ค้างชำระ ") + A.money(x.st.balance), '<a class="btn btn--sm" href="#/enrolment/' + x.e.id + '">' + L("Open", "เปิด") + " →</a>"));
    });
    low.forEach(function (x) {
      todo.push(row("⌛", who(x.e) + " — " + L("only " + A.hrs(x.st.remaining) + " left", "เหลือเพียง " + A.hrs(x.st.remaining)), '<a class="btn btn--sm" href="#/enrolment/' + x.e.id + '">' + L("Open", "เปิด") + " →</a>"));
    });
    var bk = A.isAdmin() && A.db.backup ? (function () {
      var at = A.db.backup.at ? new Date(A.db.backup.at) : null, min = at ? Math.max(0, Math.round((Date.now() - at.getTime()) / 60000)) : -1;
      var ago = min < 0 ? "" : min < 2 ? L("just now", "เมื่อสักครู่") : min < 60 ? L(min + " min ago", min + " นาทีที่แล้ว") : min < 1440 ? L(Math.round(min / 60) + " h ago", Math.round(min / 60) + " ชม. ที่แล้ว") : L(Math.round(min / 1440) + " day(s) ago", Math.round(min / 1440) + " วันที่แล้ว");
      return '<a class="home-bk' + (min < 0 || min > 1440 ? " home-bk--warn" : "") + '" href="#/rawdata" title="' + esc(A.db.backup.folder || "") + '">' + (min < 0 ? "⚠ " + L("No backup copy yet", "ยังไม่มีสำเนาสำรอง") : "✓ " + L("Data backed up ", "สำรองข้อมูลแล้ว ") + ago + (A.db.backup.cloud ? " · ☁ " + esc(A.db.backup.cloud.kind) : "")) + "</a>";
    })() : "";
    var dayName = A.fmtDate(today, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    var html = (A.heldBox ? A.heldBox() : "") + '<section class="home-today"><header><div><h2>' + L("To do today", "สิ่งที่ต้องทำวันนี้") + '</h2><p class="muted">' + esc(dayName) + "</p></div>" + bk + "</header>" +
      (todo.length ? '<ul class="todo">' + todo.join("") + "</ul>" : '<p class="todo__none">✓ ' + L("Nothing waiting — all up to date.", "ไม่มีงานค้าง เรียบร้อยทุกอย่าง") + "</p>") + "</section>";
    if (A.isAdmin()) html += '<section class="box home-sum" data-homesum><p class="muted">📲 ' + L("Lesson summaries to LINE…", "สรุปการเรียนส่ง LINE…") + "</p></section>";
    if (A.isStaff()) html += '<section class="home-find"><h2>' + L("Find a student", "ค้นหานักเรียน") + "</h2>" +
      '<div class="home-find__box"><input type="search" data-findstu autocomplete="off" placeholder="' + esc(L("Type a name or nickname…", "พิมพ์ชื่อหรือชื่อเล่น…")) + '"><div class="home-find__list" data-findlist></div></div>' +
      '<p class="muted">' + L("One page per student: lessons, hours − / +, days & times, payments, documents.", "หน้าเดียวต่อนักเรียน: คาบเรียน ชั่วโมง − / + วันเวลาเรียน การชำระเงิน เอกสาร") + "</p></section>";
    if (A.isAdmin()) html += '<div class="quick quick--home">' +
      '<button class="quick__btn quick__btn--main" data-act="new-person" data-role="student">' + ico("people") + "<span><b>" + L("Add a student", "เพิ่มนักเรียน") + "</b></span></button>" +
      '<button class="quick__btn" data-act="new-enrolment">' + ico("enrol") + "<span><b>" + L("Enrol in a course", "ลงทะเบียนเรียน") + "</b></span></button>" +
      '<button class="quick__btn" data-act="new-payment">' + ico("payments") + "<span><b>" + L("Record a payment", "รับชำระเงิน") + "</b></span></button></div>";
    html += '<details class="box home-week"><summary><b>' + L("Coming lessons (next 7 days)", "คาบเรียน 7 วันข้างหน้า") + "</b> <span class=\"muted\">" + week.length + "</span></summary>" +
      (week.length ? '<ul class="list">' + week.slice(0, 20).map(function (s) {
        var e = A.byId("enrolments", s.enrolmentId);
        return '<li><button type="button" class="linkish" data-session="' + s.id + '"><b>' + esc(A.fmtDate(s.date, { weekday: "short", day: "numeric", month: "short" })) + " · " + esc(s.start || "") + "</b> " + esc(A.userName(e.studentId)) + ' <span class="muted">' + esc(e.courseCode) + " · " + A.hrs(s.hours) + "</span></button></li>";
      }).join("") + "</ul>" : A.empty("No lessons in the next 7 days.", "ไม่มีคาบเรียนใน 7 วันข้างหน้า")) +
      '<p><a href="#/calendar">' + L("Open the calendar", "เปิดปฏิทิน") + " →</a></p></details>";
    return { after: function () { if (A.isAdmin() && A.homeSummaries) A.homeSummaries(); }, title: L("Home", "หน้าแรก"), actions: A.isAdmin() ? "" : '<button class="btn btn--primary" data-act="new-session">+ ' + L("Log a lesson", "บันทึกคาบเรียน") + "</button>", html: html };
  };

  /* the courses a learner is taking now (code · name · hours left), then finished ones — since r71 */
  /* r77.012: a clearer students list — avatar, parent and LINE under the name, a progress bar per course, total hours left, and sorting */
  function studyCell(u, enrs, nowN, rem, finN) {
    var mine = enrs.filter(function (e) { return e.studentId === u.id; }), html = "";
    var live = mine.filter(function (e) { return !A.isFinished(e); }).sort(function (x, y) { return (x.status === "active" ? A.stats(x).remaining : 1e9) - (y.status === "active" ? A.stats(y).remaining : 1e9); }), extra = live.length > 3 ? live.length - 2 : 0;
    live.forEach(function (e, k) {
      if (extra && k === 2) html += '<details class="pmorec"><summary><span class="m-show">' + L("+ " + extra + " more courses", "+ อีก " + extra + " คอร์ส") + '</span><span class="m-hide">' + L("− Show fewer", "− ย่อ") + "</span></summary>";
      var c = A.course(e.courseCode), st = A.stats(e), left = e.status === "active" ? st.remaining : null;
      var pct = st.total > 0 ? Math.max(0, Math.min(100, Math.round(st.used * 100 / st.total))) : 0;
      var lvl = left == null ? "" : left <= 2 ? " is-low" : left <= 5 ? " is-mid" : "";
      html += '<a class="pcourse' + lvl + '" href="#/enrolment/' + esc(e.id) + '"><span class="pcourse__top"><span class="pcourse__code">' + esc(e.courseCode || "–") + '</span><span class="pcourse__name">' + esc(c ? A.tx(c.title) : (e.courseCode || "")) + "</span>" +
        (left != null ? '<span class="pcourse__left">' + L("", "เหลือ ") + "<b>" + A.hrs(left) + "</b>" + L(" left", "") + "</span>" : '<span class="pcourse__left muted">' + esc(A.statusName ? A.statusName(e.status) : e.status || "") + "</span>") + "</span>" +
        '<span class="pcourse__bar" title="' + esc(A.hrs(st.used) + " / " + A.hrs(st.total)) + '"><i style="width:' + pct + '%"></i></span></a>';
    });
    if (extra) html += "</details>";
    if (!nowN) html += '<span class="muted small">' + L("No course in progress", "ไม่มีคอร์สที่กำลังเรียน") + "</span>";
    var fin = mine.filter(function (e) { return A.isFinished(e); });
    if (fin.length) html += '<div class="pcourse__done muted">🎓 ' + L("Finished: ", "จบแล้ว: ") + fin.map(function (e) { var c = A.course(e.courseCode); return esc(c ? A.tx(c.title) : e.courseCode); }).join(" · ") + "</div>";
    return '<div class="pcourses">' + html + "</div>";
  }
  function courseWords(u) { return A.db.enrolments.filter(function (e) { return e.studentId === u.id; }).map(function (e) { var c = A.course(e.courseCode); return (e.courseCode || "") + " " + (c ? A.tx(c.title) : ""); }).join(" "); }
  function initials(u) { var n = (u.nick || u.name || "?").replace(/^(ด\.ช\.|ด\.ญ\.|นาย|นางสาว|นาง|น้อง)\s*/, "").trim(); n = n.replace(/^[เแโใไ]/, ""); return esc((n[0] || "?").toUpperCase()); }   // Thai: the first consonant, not a leading vowel
  /* r77.044: the learner's photo when there is one, otherwise their first letter on a soft colour */
  A.avatar = function (u, cls) {
    u = u || {};
    return u.photo && /^data:image\/(png|jpe?g|webp);base64,/.test(u.photo) ? '<img class="pava pava--img' + (cls ? " " + cls : "") + '" src="' + esc(u.photo) + '" alt="" loading="lazy">'
      : '<span class="pava' + (cls ? " " + cls : "") + '" style="--h:' + avatarHue(u.id || "") + '" aria-hidden="true">' + initials(u) + "</span>";
  };
  function avatarHue(id) { var h = 0; String(id).split("").forEach(function (ch) { h = (h * 31 + ch.charCodeAt(0)) % 360; }); return h; }
  /* r77.014: students list — group by (grade, course, LINE, hours left, family), sort by any field A→Z or Z→A,
     quieter rows: phone under the name, one light line per course, compact LINE / report actions */
  function pplPrefs(q) {
    var saved = {}; try { saved = JSON.parse(localStorage.getItem("dd-ppl") || "{}") || {}; } catch (x) {}
    var old = ""; try { old = localStorage.getItem("dd-ppl-sort") || ""; } catch (x) {}       // r77.012 setting, e.g. "hours-asc"
    var o = old.split("-");
    return { sort: q.get("sort") || saved.sort || o[0] || "name", dir: q.get("dir") || saved.dir || o[1] || "asc", group: q.get("group") || saved.group || "none",
      view: q.get("view") || saved.view || "cards", f: q.get("f") || "all" };
  }
  function pplGo(change) {
    var h = location.hash.split("?"), qs = new URLSearchParams(h[1] || ""), cur = pplPrefs(qs);
    Object.keys(change).forEach(function (k) { cur[k] = change[k]; qs.set(k, change[k]); });
    var keep = { sort: cur.sort, dir: cur.dir, group: cur.group, view: cur.view };        // the filter is for this visit only
    try { localStorage.setItem("dd-ppl", JSON.stringify(keep)); } catch (x) {}
    location.hash = h[0] + "?" + qs.toString();
  }
  document.addEventListener("change", function (e) {
    if (e.target.matches && e.target.matches("[data-pplsort]")) pplGo({ sort: e.target.value });
    else if (e.target.matches && e.target.matches("[data-pplgroup]")) pplGo({ group: e.target.value });
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-ppldir]");
    if (b) { pplGo({ dir: b.getAttribute("data-ppldir") === "asc" ? "desc" : "asc" }); return; }
    var v = e.target.closest && e.target.closest("[data-pplview]");
    if (v) { pplGo({ view: v.getAttribute("data-pplview") }); return; }
    var fl = e.target.closest && e.target.closest("[data-pplf]");
    if (fl) { pplGo({ f: fl.getAttribute("data-pplf") }); return; }
    var g = e.target.closest && e.target.closest("[data-pgrp]");
    if (g) {
      var open = g.classList.toggle("is-closed"), tr = g.nextElementSibling;
      while (tr && !tr.hasAttribute("data-pgrp")) { tr.hidden = open; tr = tr.nextElementSibling; }
    }
  });
  function gradeRank(g) {        // ป.1 … ป.6, ม.1 … ม.6, university, other; P4 / M2 too
    g = String(g || "").trim(); if (!g) return 9999;
    var m = g.match(/^(อนุบาล|อ|ป|ม|K|P|M|G|Y)\.?\s*(\d+)/i);
    if (m) { var p = m[1].toUpperCase(); return (/^(อ|อนุบาล|K)$/.test(p) ? 0 : /^(ป|P|G|Y)$/.test(p) ? 100 : /^(ม|M)$/.test(p) ? 200 : 300) + parseInt(m[2], 10); }
    return /uni|มหาวิทยาลัย|ปี/i.test(g) ? 400 : 500;
  }
  P.people = function (q) {
    var role = q.get("role") || "student", term = (q.get("q") || "").toLowerCase(), pr = pplPrefs(q);
    var today = A.today ? A.today() : new Date().toISOString().slice(0, 10), stu = role === "student";
    var lineOn = A.isStaff() && A.db.notify && A.db.notify.line && A.db.notify.line.configured;
    var info = {};
    function infoOf(u) {
      if (info[u.id]) return info[u.id];
      var enrs = A.db.enrolments.filter(function (e) { return e.studentId === u.id || e.teacherId === u.id; });
      var rem = 0, nowN = 0, finN = 0, next = "", first = "", now = [];
      enrs.forEach(function (e) {
        if (e.studentId !== u.id) return;
        if (e.start && (!first || e.start > first)) first = e.start;
        if (A.isFinished(e)) { finN++; return; }
        nowN++; now.push(e); if (e.status === "active") rem += A.stats(e).remaining;
        A.sessionsOf(e.id).forEach(function (s) { if (s.status === "scheduled" && s.date >= today && (!next || s.date < next)) next = s.date; });
      });
      return (info[u.id] = { enrs: enrs, now: now, rem: rem, nowN: nowN, finN: finN, next: next, last: first });
    }
    function lineOf(u) {
      var g = u.guardianId && A.byId("users", u.guardianId), ls = A.lineState ? A.lineState(u.id) : "", gls = g && A.lineState ? A.lineState(g.id) : "";
      return { g: g, ls: ls, gls: gls, ok: ls === "ok" || gls === "ok", wait: ls === "wait" || gls === "wait" };
    }
    var list = A.people(role === "all" ? "" : role).filter(function (u) { return !term || (u.name + " " + (u.nick || "") + " " + (u.email || "") + " " + (u.phone || "") + " " + (u.school || "") + " " + (u.grade || "") + " " + (u.role === "student" ? courseWords(u) + " " + ((A.byId("users", u.guardianId) || {}).name || "") + " " + ((A.byId("users", u.guardianId) || {}).nick || "") : "")).toLowerCase().indexOf(term) !== -1; });
    var coll = A.lang === "th" ? "th" : "en";
    var KEY = {
      name: function (u) { return (u.name || "").toLowerCase(); },
      nick: function (u) { return (u.nick || u.name || "").toLowerCase(); },
      grade: function (u) { return gradeRank(u.grade); },
      hours: function (u) { var i = infoOf(u); return i.nowN ? i.rem : 1e9; },
      next: function (u) { return infoOf(u).next || "9999"; },
      enrol: function (u) { return infoOf(u).last || ""; },
      courses: function (u) { return infoOf(u).nowN; }
    };
    if (!KEY[pr.sort] || (!stu && ["hours", "next", "enrol", "courses", "grade"].indexOf(pr.sort) !== -1)) pr.sort = "name";
    var key = KEY[pr.sort], dir = pr.dir === "desc" ? -1 : 1;
    list.sort(function (a, b) { var x = key(a), y = key(b); var c = typeof x === "number" ? x - y : String(x).localeCompare(String(y), coll); return c * dir || (a.name || "").localeCompare(b.name || "", coll); });
    /* r77.044: quick filters (students) — the tiles at the top show how many and filter with one tap */
    var FILTERS = stu ? [
      ["all", "👥", L("All students", "นักเรียนทั้งหมด"), function () { return true; }],
      ["now", "📚", L("Studying now", "กำลังเรียน"), function (u) { return infoOf(u).nowN > 0; }],
      ["low", "⏳", L("Almost out of hours", "ชั่วโมงใกล้หมด"), function (u) { var i = infoOf(u); return i.nowN > 0 && i.rem <= 2.001; }],
      ["nobook", "📅", L("No lesson booked", "ยังไม่มีนัด"), function (u) { var i = infoOf(u); return i.nowN > 0 && !i.next; }],
      ["done", "🎓", L("Finished only", "เรียนจบแล้ว"), function (u) { var i = infoOf(u); return !i.nowN && i.finN > 0; }]
    ].concat(lineOn ? [["noline", "📲", L("LINE not connected", "ยังไม่เชื่อม LINE"), function (u) { return !lineOf(u).ok; }]] : []) : [];
    var fNow = FILTERS.filter(function (x) { return x[0] === pr.f; })[0] || FILTERS[0];
    var counts = FILTERS.map(function (x) { return list.filter(x[3]).length; });
    if (fNow) list = list.filter(fNow[3]);
    var cardsView = stu && pr.view !== "list";

    /* groups */
    var GROUPS = [["none", L("No grouping", "ไม่จัดกลุ่ม")]].concat(stu ? [["grade", L("Grade", "ระดับชั้น")], ["course", L("Course", "คอร์ส")], ["hours", L("Hours left", "ชั่วโมงเหลือ")], ["family", L("Family", "ครอบครัว")]] : []).concat(lineOn && role !== "teacher" && role !== "admin" ? [["line", "LINE"]] : []);
    if (!GROUPS.some(function (g) { return g[0] === pr.group; })) pr.group = "none";
    function groupsOf(u) {
      var i = infoOf(u), ln = lineOf(u);
      switch (pr.group) {
        case "grade": var r = gradeRank(u.grade); return [[r, r >= 100 && r < 300 ? (r < 200 ? L("P.", "ป.") + (r - 100) : L("M.", "ม.") + (r - 200)) : u.grade || L("No grade", "ไม่ระบุชั้น")]];
        case "course": return i.now.length ? i.now.map(function (e) { var c = A.course(e.courseCode); return ["c" + (e.courseCode || ""), (e.courseCode || "") + (c ? " · " + A.tx(c.title) : "")]; }) : [["zz", L("No course in progress", "ไม่มีคอร์สที่กำลังเรียน")]];
        case "hours": return [!i.nowN ? [4, L("No course in progress", "ไม่มีคอร์สที่กำลังเรียน")] : i.rem <= 2 ? [1, "🔴 " + L("Almost out (≤ 2 h) — time to renew", "ใกล้หมด (≤ 2 ชม.) — ถึงเวลาต่อรอบ")] : i.rem <= 5 ? [2, "🟠 " + L("Running low (≤ 5 h)", "เหลือน้อย (≤ 5 ชม.)")] : [3, "🟢 " + L("Plenty left", "เหลือพอ")]];
        case "family": return [[ln.g ? "f" + (ln.g.name || "") : "zz", ln.g ? "👪 " + (ln.g.nick || ln.g.name) : L("No parent on record", "ไม่มีข้อมูลผู้ปกครอง")]];
        case "line": return [ln.ok ? [1, "✅ " + L("LINE connected", "เชื่อม LINE แล้ว")] : ln.wait ? [2, "⏳ " + L("Waiting for consent", "รอยินยอม")] : [3, "📲 " + L("Not connected yet", "ยังไม่เชื่อม LINE")]];
      }
      return [[0, ""]];
    }

    var cols = stu ? 4 : role === "all" ? 5 : 4;
    function rowHtml(u) {
      var i = infoOf(u), ln = lineOf(u), g = ln.g, sub = [];
      if (u.role === "student" && u.grade) sub.push(esc(u.grade));
      if (u.role === "student" && g) sub.push("👪 " + esc(g.nick || g.name));
      var tel = u.phone || (g && g.phone);
      if (tel) sub.push('<a href="tel:' + esc(tel.replace(/[^\d+]/g, "")) + '" class="ptel">' + esc(tel) + "</a>");
      else if (!stu && u.email) sub.push(esc(u.email));
      var who = '<div class="pwho">' + A.avatar(u) + '<span class="pwho__t"><span class="pwho__n"><b>' + esc(u.nick || u.name) + "</b>" + (u.nick ? '<span class="pwho__full">' + esc(u.name) + "</span>" : "") + A.exTag(u) +
        (u.active === false ? ' <span class="badge">' + L("inactive", "ปิดใช้งาน") + "</span>" : "") + "</span>" + (sub.length ? '<small class="pwho__sub">' + sub.join('<i aria-hidden="true">·</i>') + "</small>" : "") + "</span></div>";
      var cells = [who];
      if (role === "all") cells.push('<span class="muted">' + esc(A.roleName(u.role)) + "</span>");
      if (u.role === "student") cells.push(studyCell(u, i.enrs, i.nowN, i.rem, i.finN));
      else cells.push(u.role === "teacher" || u.role === "admin" ? '<span class="muted">' + i.enrs.length + " " + L("enrolments", "รายการ") + "</span>" : esc(A.people("student").filter(function (s) { return s.guardianId === u.id; }).map(function (s) { return s.nick || s.name; }).join(", ") || "–"));
      if (stu) cells.push(i.nowN ? '<span class="ptotal' + (i.rem <= 2 ? " is-low" : i.rem <= 5 ? " is-mid" : "") + '"><b>' + A.hrs(i.rem) + "</b><small>" + (i.next ? L("next ", "ถัดไป ") + esc(A.fmtDate(i.next, { day: "numeric", month: "short" })) : L("nothing booked", "ยังไม่มีนัด")) + "</small></span>" : '<span class="muted">–</span>');
      var acts = "";
      if (lineOn && (u.role === "student" || u.role === "parent")) {
        var tgt = u.role === "student" && g ? g : u;
        acts += ln.ok ? '<span class="pline" title="' + esc(L("LINE connected: ", "เชื่อม LINE แล้ว: ") + [ln.ls === "ok" ? L("learner", "นักเรียน") : "", ln.gls === "ok" ? L("parent", "ผู้ปกครอง") : ""].filter(Boolean).join(" + ")) + '"><i></i>LINE</span>'
          : '<button type="button" class="pline pline--add" data-act="line-code-for" data-id="' + esc(tgt.id) + '" title="' + esc(tgt === u ? L("Code for this learner", "รหัสของนักเรียนคนนี้") : L("Code for the parent: ", "รหัสของผู้ปกครอง: ") + (g.nick || g.name)) + '">' + (A.lineState(tgt.id) === "wait" ? "⏳ " + L("Waiting", "รอยินยอม") : "＋ LINE") + "</button>";
      }
      if (u.role === "student") acts += '<a class="picon" href="#/reports?student=' + u.id + '" title="' + esc(L("Report", "รายงาน")) + '" aria-label="' + esc(L("Report", "รายงาน")) + '">📄</a>';
      cells.push('<div class="pacts">' + acts + "</div>");
      return "<tr data-person=\"" + u.id + '">' + cells.map(function (c) { return "<td>" + c + "</td>"; }).join("") + "</tr>";
    }
    function cardHtml(u) {
      var i = infoOf(u), ln = lineOf(u), g = ln.g, tel = u.phone || (g && g.phone);
      var lvl = !i.nowN ? " is-none" : i.rem <= 2.001 ? " is-low" : i.rem <= 5.001 ? " is-mid" : "";
      var chips = [];
      if (u.grade) chips.push('<span class="scard__chip">' + esc(u.grade) + "</span>");
      if (u.school) chips.push('<span class="scard__chip scard__chip--soft">' + esc(u.school) + "</span>");
      var nowSorted = i.now.slice().sort(function (x, y) { return (x.status === "active" ? A.stats(x).remaining : 1e9) - (y.status === "active" ? A.stats(y).remaining : 1e9); });   // the most urgent first
      var courses = nowSorted.map(function (e, k) {
        var c = A.course(e.courseCode), st = A.stats(e), pct = st.total > 0 ? Math.max(0, Math.min(100, Math.round(st.used * 100 / st.total))) : 0;
        var left = e.status === "active" ? st.remaining : null, lv = left == null ? "" : left <= 2 ? " is-low" : left <= 5 ? " is-mid" : "";
        return '<a class="pcourse scard__course' + lv + '" href="#/enrolment/' + esc(e.id) + '" title="' + esc(c ? A.tx(c.title) : e.courseCode || "") + '"><span class="pcourse__top"><span class="pcourse__code">' + esc(e.courseCode || "–") + '</span><span class="pcourse__name">' + esc(c ? A.tx(c.title) : (e.courseCode || "")) + "</span>" +
          (left != null ? '<span class="pcourse__left"><b>' + A.hrs(left) + "</b></span>" : '<span class="pcourse__left muted">' + esc(A.enrStatusName ? A.enrStatusName(e.status) : e.status || "") + "</span>") +
          '</span><span class="pcourse__bar"><i style="width:' + pct + '%"></i></span></a>';
      });
      /* r77.044: many courses stay tidy — the 2 most urgent show, the rest open inside the card */
      courses = courses.length > 3 ? courses.slice(0, 2).join("") + '<details class="scard__more"><summary><span class="m-show">' + L("+ " + (courses.length - 2) + " more courses", "+ อีก " + (courses.length - 2) + " คอร์ส") + '</span><span class="m-hide">' + L("− Show fewer", "− ย่อ") + "</span>" +
        '<span class="scard__codes">' + nowSorted.slice(2).map(function (e) { return esc(e.courseCode || ""); }).join(" · ") + "</span></summary>" + courses.slice(2).join("") + "</details>" : courses.join("");
      if (!courses) courses = '<p class="scard__none">' + (i.finN ? "🎓 " + L("Finished all courses", "เรียนจบทุกคอร์สแล้ว") : L("No course yet", "ยังไม่มีคอร์ส")) + "</p>";
      var foot = '<span class="scard__next">' + (i.next ? "📅 " + L("Next ", "ถัดไป ") + "<b>" + esc(A.fmtDate(i.next, { weekday: "short", day: "numeric", month: "short" })) + "</b>" : i.nowN ? '<span class="scard__warn">📅 ' + L("No lesson booked", "ยังไม่มีนัด") + "</span>" : "") + "</span>";
      if (lineOn) {
        var tgt = g || u;
        foot += ln.ok ? '<span class="pline" title="' + esc(L("LINE connected", "เชื่อม LINE แล้ว")) + '"><i></i>LINE</span>'
          : '<button type="button" class="pline pline--add" data-act="line-code-for" data-id="' + esc(tgt.id) + '" title="' + esc(L("Make a LINE code", "สร้างรหัส LINE")) + '">+ LINE</button>';
      }
      foot += '<a class="picon" href="#/reports?student=' + esc(u.id) + '" title="' + esc(L("Report", "รายงาน")) + '" aria-label="' + esc(L("Report", "รายงาน")) + '">📄</a>';
      return '<article class="scard' + lvl + (u.active === false ? " is-off" : "") + '" data-person="' + esc(u.id) + '" tabindex="0">' +
        '<header class="scard__hd">' + A.avatar(u, "pava--lg") + '<div class="scard__who"><b class="scard__nick">' + esc(u.nick || u.name) + "</b>" + A.exTag(u) +
          (u.nick ? '<span class="scard__name">' + esc(u.name) + "</span>" : "") +
          (chips.length ? '<span class="scard__chips">' + chips.join("") + "</span>" : "") + "</div>" +
          (i.nowN ? '<div class="scard__hrs"><b>' + A.hrs(i.rem) + "</b><small>" + (i.nowN > 1 ? L("left · " + i.nowN + " courses", "เหลือรวม · " + i.nowN + " คอร์ส") : L("hours left", "ชม. เหลือ")) + "</small></div>" : "") + "</header>" +
        '<div class="scard__courses">' + courses + "</div>" +
        '<p class="scard__meta">' + (g ? "👪 " + esc(g.nick || g.name) : '<span class="muted">' + L("No parent on record", "ยังไม่มีข้อมูลผู้ปกครอง") + "</span>") +
          (tel ? ' · <a href="tel:' + esc(tel.replace(/[^\d+]/g, "")) + '" class="ptel">' + esc(tel) + "</a>" : "") + "</p>" +
        '<footer class="scard__ft">' + foot + "</footer></article>";
    }
    var body = "";
    if (cardsView) {
      if (pr.group === "none") body = '<div class="sgrid">' + list.map(cardHtml).join("") + "</div>";
      else {
        var cb = {}, co = [];
        list.forEach(function (u) { groupsOf(u).forEach(function (gk) { var k = String(gk[0]) + "|" + gk[1]; if (!cb[k]) { cb[k] = { rank: gk[0], label: gk[1], items: [] }; co.push(k); } cb[k].items.push(u); }); });
        co.sort(function (a, b) { var x = cb[a].rank, y = cb[b].rank; var c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), coll); return cb[a].rank === 9999 ? 1 : cb[b].rank === 9999 ? -1 : c * (pr.group === "grade" ? dir : 1); });
        body = co.map(function (k) { var b = cb[k]; return '<section class="sgrp"><h3 class="sgrp__t">' + esc(b.label) + '<span class="pgrp__n">' + b.items.length + '</span></h3><div class="sgrid">' + b.items.map(cardHtml).join("") + "</div></section>"; }).join("");
      }
    }
    else if (pr.group === "none") body = list.map(rowHtml).join("");
    else {
      var buckets = {}, order = [];
      list.forEach(function (u) { groupsOf(u).forEach(function (gk) { var k = String(gk[0]) + "|" + gk[1]; if (!buckets[k]) { buckets[k] = { rank: gk[0], label: gk[1], items: [] }; order.push(k); } buckets[k].items.push(u); }); });
      order.sort(function (a, b) { var x = buckets[a].rank, y = buckets[b].rank; var c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), coll); return buckets[a].rank === 9999 ? 1 : buckets[b].rank === 9999 ? -1 : c * (pr.group === "grade" ? dir : 1); });   // "no grade" always last
      body = order.map(function (k) {
        var b = buckets[k], hrs = stu ? b.items.reduce(function (s, u) { return s + infoOf(u).rem; }, 0) : 0;
        return '<tr class="pgrp" data-pgrp><td colspan="' + cols + '"><span class="pgrp__t"><span class="pgrp__chev" aria-hidden="true">▾</span>' + esc(b.label) + '<span class="pgrp__n">' + b.items.length + "</span></span>" +
          (stu && pr.group !== "hours" && hrs ? '<span class="pgrp__sum">' + L("hours left ", "ชั่วโมงเหลือรวม ") + A.hrs(hrs) + "</span>" : "") + "</td></tr>" + b.items.map(rowHtml).join("");
      }).join("");
    }
    var SORTS = [["name", L("Name", "ชื่อ")], ["nick", L("Nickname", "ชื่อเล่น")]].concat(stu ? [["grade", L("Grade", "ระดับชั้น")], ["hours", L("Hours left", "ชั่วโมงเหลือ")], ["next", L("Next lesson", "คาบถัดไป")], ["enrol", L("Enrolled", "วันลงทะเบียน")], ["courses", L("Number of courses", "จำนวนคอร์ส")]] : []);
    var dirLabel = { name: ["A → Z", "ก → ฮ", "Z → A", "ฮ → ก"], nick: ["A → Z", "ก → ฮ", "Z → A", "ฮ → ก"], grade: ["Low → high", "ต่ำ → สูง", "High → low", "สูง → ต่ำ"], hours: ["Fewest first", "น้อย → มาก", "Most first", "มาก → น้อย"],
      next: ["Soonest first", "ใกล้ → ไกล", "Latest first", "ไกล → ใกล้"], enrol: ["Oldest first", "เก่า → ใหม่", "Newest first", "ใหม่ → เก่า"], courses: ["Fewest first", "น้อย → มาก", "Most first", "มาก → น้อย"] }[pr.sort];
    var asc = pr.dir !== "desc";
    var tabs = ["student", "parent", "teacher", "admin", "all"].map(function (r) {
      var n = r === "all" ? A.db.users.length : A.people(r).length;
      return '<a class="ptab' + (r === role ? " is-on" : "") + '" href="#/people?role=' + r + '">' + (r === "all" ? L("All", "ทั้งหมด") : A.roleName(r)) + "<span>" + n + "</span></a>";
    }).join("");
    var tools = '<div class="ptools">' +
      '<label class="pfield"><span>' + L("Group", "จัดกลุ่ม") + '</span><select data-pplgroup>' + GROUPS.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === pr.group ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select></label>" +
      '<label class="pfield"><span>' + L("Sort", "เรียงตาม") + '</span><select data-pplsort>' + SORTS.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === pr.sort ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select></label>" +
      '<button type="button" class="pdir" data-ppldir="' + (asc ? "asc" : "desc") + '" title="' + esc(L("Switch order", "สลับลำดับ")) + '"><span aria-hidden="true">' + (asc ? "↑" : "↓") + "</span>" + L(dirLabel[asc ? 0 : 2], dirLabel[asc ? 1 : 3]) + "</button>" +
      (stu ? '<span class="pview" role="group" aria-label="' + esc(L("View", "มุมมอง")) + '"><button type="button" data-pplview="cards" aria-pressed="' + cardsView + '">▦ ' + L("Cards", "การ์ด") + '</button><button type="button" data-pplview="list" aria-pressed="' + !cardsView + '">☰ ' + L("List", "รายการ") + "</button></span>" : "") + "</div>";
    var tiles = stu ? '<div class="stiles">' + FILTERS.map(function (x, k) {
      return '<button type="button" class="stile stile--' + x[0] + (x === fNow ? " is-on" : "") + '" data-pplf="' + x[0] + '" aria-pressed="' + (x === fNow) + '"><span class="stile__ic" aria-hidden="true">' + x[1] + '</span><b>' + counts[k] + "</b><small>" + esc(x[2]) + "</small></button>";
    }).join("") + "</div>" : "";
    var head = [L("Name", "ชื่อ")].concat(role === "all" ? [L("Role", "บทบาท")] : []).concat([role === "parent" ? L("Children", "ลูก") : stu ? L("Courses in progress", "คอร์สที่กำลังเรียน") : L("Courses", "คอร์ส")]).concat(stu ? [L("Hours left", "ชม. เหลือ")] : []).concat([""]);
    var html = '<div class="pbar"><nav class="ptabs">' + tabs + '</nav><input type="search" class="search psearch" data-search placeholder="' + esc(L("Search name, nickname, phone, school, course…", "ค้นหาชื่อ ชื่อเล่น เบอร์โทร โรงเรียน คอร์ส…")) + '" value="' + esc(q.get("q") || "") + '"></div>' + tiles + tools +
      (list.length && cardsView ? body + '<p class="pcount muted">' + L(list.length + " students", list.length + " คน") + "</p>"
        : list.length ? '<div class="tbl-wrap"><table class="tbl tbl--click tbl--people"><thead><tr>' + head.map(function (h) { return "<th>" + h + "</th>"; }).join("") + "</tr></thead><tbody>" + body + "</tbody></table></div>" +
        '<p class="pcount muted">' + L(list.length + " people", list.length + " คน") + "</p>"
        : term || (fNow && fNow[0] !== "all") ? '<div class="pnone"><p>🔍 ' + L("Nobody matches", "ไม่พบผู้ที่ตรงกับ") + (term ? " “" + esc(q.get("q")) + "”" : "") + (fNow && fNow[0] !== "all" ? " · " + esc(fNow[2]) : "") + "</p>" +
            '<button type="button" class="btn" data-pplf="all">' + L("Show everyone", "แสดงทั้งหมด") + "</button></div>"
        : A.empty("No one here yet.", "ยังไม่มีข้อมูล", '<button class="btn btn--primary" data-act="new-person" data-role="' + (role === "all" ? "student" : role) + '">+ ' + L("Add", "เพิ่ม") + "</button>"));
    var addLabel = { student: L("Add a student", "เพิ่มนักเรียน"), parent: L("Add a parent", "เพิ่มผู้ปกครอง"), teacher: L("Add a teacher", "เพิ่มครู"), admin: L("Add an admin", "เพิ่มผู้ดูแลระบบ") }[role] || L("Add a student", "เพิ่มนักเรียน");
    return { title: L("Students & parents", "นักเรียนและผู้ปกครอง"), actions: '<button class="btn btn--primary" data-act="new-person" data-role="' + (role === "all" ? "student" : role) + '">+ ' + addLabel + "</button>", html: html };
  };

  document.addEventListener("change", function (e) {
    if (!e.target.matches || !e.target.matches("[data-enrsort]")) return;
    try { localStorage.setItem("dd-enr-sort", e.target.value); } catch (x) {}
    var h = location.hash.split("?"), qs = new URLSearchParams(h[1] || ""); qs.set("sort", e.target.value); location.hash = h[0] + "?" + qs.toString();
  });
  /* r77.014: courses in progress — redesigned. One row per course: learner, course, teacher; one hours column
     (bar + left + last lesson); a "Needs attention" column that only speaks when something needs doing
     (balance owing, fee not set, paused, timetable ≠ package, ending soon → renew). Group by learner, course,
     teacher or "ending soon"; sort as before. */
  P.enrolments = function (q) {
    var status = q.get("status") || "active", term = (q.get("q") || "").toLowerCase();
    var needFit = A.isStaff() ? A.visibleEnrolments().filter(function (e) { return A.fitIssue(e) && A.canEditEnrolment(e); }) : [];
    function pref(k, d) { try { return localStorage.getItem(k) || d; } catch (x) { return d; } }
    var sortBy = q.get("sort") || pref("dd-enr-sort", "start-desc"), group = q.get("group") || pref("dd-enr-group", "none");
    var today = A.today ? A.today() : new Date().toISOString().slice(0, 10);
    var lastCache = {};
    function lastDay(e) { if (lastCache[e.id] != null) return lastCache[e.id]; var d = ""; A.sessionsOf(e.id).forEach(function (s) { if (s.status === "scheduled" && s.date > d) d = s.date; }); return (lastCache[e.id] = d); }
    function daysLeft(e) { var d = lastDay(e); return d ? Math.max(0, Math.round((new Date(d + "T00:00:00") - new Date(today + "T00:00:00")) / 864e5)) : null; }
    function ending(e, st) { var d = daysLeft(e); return e.status === "active" && (st.remaining <= 3.001 || (d != null && d <= 7)); }
    var KEY = { name: function (e) { return A.userName(e.studentId).toLowerCase(); }, course: function (e) { return A.courseName(e.courseCode).toLowerCase(); }, start: function (e) { return e.start || ""; },
      hours: function (e) { return A.stats(e).remaining; }, days: function (e) { var d = daysLeft(e); return d == null ? 1e9 : d; } };
    var sk = sortBy.split("-"), kf = KEY[sk[0]] || KEY.start, dir = sk[1] === "asc" ? 1 : -1;
    var list = A.visibleEnrolments().filter(function (e) { return (status === "fit" ? needFit.indexOf(e) !== -1 : (status === "all" || e.status === status) && !A.isFinished(e)) && (!term || (A.enrolmentLabel(e) + " " + A.userName(e.teacherId)).toLowerCase().indexOf(term) !== -1); })
      .map(function (e) { return [kf(e), e]; })
      .sort(function (a, b) { var x = a[0], y = b[0]; var c = typeof x === "number" ? x - y : String(x).localeCompare(String(y), A.lang === "th" ? "th" : "en"); return c * dir || (b[1].start || "").localeCompare(a[1].start || ""); })
      .map(function (x) { return x[1]; });
    var SORTS = [["start-desc", L("Enrolled: newest first", "ลงทะเบียน ใหม่ → เก่า")], ["start-asc", L("Enrolled: oldest first", "ลงทะเบียน เก่า → ใหม่")],
      ["name-asc", L("Learner A → Z", "ชื่อนักเรียน ก → ฮ")], ["name-desc", L("Learner Z → A", "ชื่อนักเรียน ฮ → ก")], ["course-asc", L("Course A → Z", "คอร์ส ก → ฮ")], ["course-desc", L("Course Z → A", "คอร์ส ฮ → ก")],
      ["hours-asc", L("Hours left: fewest first", "ชั่วโมงเหลือ น้อย → มาก")], ["hours-desc", L("Hours left: most first", "ชั่วโมงเหลือ มาก → น้อย")],
      ["days-asc", L("Last lesson: soonest first", "คาบสุดท้าย ใกล้ → ไกล")], ["days-desc", L("Last lesson: latest first", "คาบสุดท้าย ไกล → ใกล้")]];
    var GROUPS = [["none", L("No grouping", "ไม่จัดกลุ่ม")], ["ending", L("Ending soon first", "ใกล้จบก่อน")], ["student", L("Learner", "นักเรียน")], ["course", L("Course", "คอร์ส")], ["teacher", L("Teacher", "ครู")]];
    var tabs = ["active", "paused", "cancelled", "all"].map(function (s) {
      return '<a class="ptab' + (s === status ? " is-on" : "") + '" href="#/enrolments?status=' + s + '">' + (s === "all" ? L("All in progress", "ทั้งหมดที่ยังไม่จบ") : A.enrStatusName(s)) + " <span>" + A.visibleEnrolments().filter(function (e) { return (s === "all" || e.status === s) && !A.isFinished(e); }).length + "</span></a>";
    }).join("") + (needFit.length ? '<a class="ptab ptab--warn' + (status === "fit" ? " is-on" : "") + '" href="#/enrolments?status=fit">⚠ ' + L("Needs fixing", "ต้องแก้ไข") + " <span>" + needFit.length + "</span></a>" : "");
    var anyTeacher = list.some(function (e) { return e.teacherId && A.byId("users", e.teacherId); });
    function nextOf(e) { return A.sessionsOf(e.id).filter(function (s) { return s.status === "scheduled" && s.date >= today; })[0]; }
    function rowHtml(e) {   // r77.033: one card per course
      var st = A.stats(e), fi = A.fitIssue(e), d = daysLeft(e), end = ending(e, st), c = A.course(e.courseCode), u = A.byId("users", e.studentId) || {};
      var mk = A.classMark ? A.classMark(e) : ["•", "#4f46e5"], nx = nextOf(e), pct = st.total > 0 ? Math.max(0, Math.min(100, Math.round(st.used * 100 / st.total))) : 0;
      var flags = [];
      if (A.isAdmin() && e.feeTBD) flags.push('<span class="eflag eflag--info">' + L("Fee not set", "ยังไม่ระบุค่าเรียน") + "</span>");
      else if (A.isAdmin() && st.balance > 0.009) flags.push('<span class="eflag eflag--bad">' + L("Owes ", "ค้าง ") + A.money(st.balance) + "</span>");
      if (e.status !== "active") flags.push(A.badge(e.status, A.enrStatusName(e.status)));
      if (fi) flags.push('<span class="eflag eflag--warn">⚠ ' + L("Timetable ≠ package", "ตารางไม่ตรงแพ็กเกจ") + "</span>");
      if (A.patternMismatch && A.patternMismatch(e)) flags.push('<span class="eflag eflag--warn">⚠ ' + L("Lessons ≠ days set", "คาบไม่ตรงวันเรียน") + "</span>");
      if (end) flags.push('<span class="eflag eflag--warn">' + L("Ending soon", "ใกล้จบ") + "</span>");
      if (!st.planned && st.remaining > 0.001 && e.status === "active") flags.push('<span class="eflag eflag--info">' + L("No lessons booked", "ยังไม่มีคาบที่นัด") + "</span>");
      var nm = u.nick || (u.name || "").split(" ")[0] || "?";
      return '<article class="ecard' + (end ? " is-ending" : "") + '" data-enrolment="' + e.id + '" style="--ec:' + mk[1] + '">' +
        '<header class="ecard__hd"><span class="ecard__av" aria-hidden="true">' + esc(nm.slice(0, 1)) + '</span><div class="ecard__who"><b>' + esc(A.userName(e.studentId)) + "</b>" + A.exTag(e) +
          '<span class="ecard__course"><code>' + esc(e.courseCode || "") + "</code> " + esc(c ? A.tx(c.title) : A.courseName(e.courseCode)) + "</span></div></header>" +
        '<div class="ecard__mid"><div class="ecard__ring" style="--p:' + pct + '"><span><b>' + A.num(st.remaining) + "</b><small>" + L("h left", "ชม. เหลือ") + "</small></span></div>" +
          '<dl class="ecard__dl"><div><dt>' + L("Next lesson", "คาบถัดไป") + "</dt><dd>" + (nx ? "<b>" + esc(A.fmtDate(nx.date, { weekday: "short", day: "numeric", month: "short" })) + "</b> " + esc(nx.start ? A.span(nx) : "") : '<span class="muted">' + L("none booked", "ยังไม่มี") + "</span>") + "</dd></div>" +
          "<div><dt>" + L("Days & times", "วันเวลาเรียน") + "</dt><dd>" + (e.pattern && e.pattern.length ? esc(A.patternText(e.pattern)) : '<span class="muted">–</span>') + "</dd></div>" +
          "<div><dt>" + L("Hours", "ชั่วโมง") + "</dt><dd>" + L("used ", "ใช้ ") + A.num(st.used) + " / " + A.num(st.total) + (d != null ? ' <span class="muted">· ' + (d === 0 ? L("last lesson today", "คาบสุดท้ายวันนี้") : L("last in " + d + " d", "คาบสุดท้ายอีก " + d + " วัน")) + "</span>" : "") + "</dd></div>" +
          (e.teacherId ? "<div><dt>" + L("Teacher", "ครู") + "</dt><dd>" + esc(A.userName(e.teacherId)) + "</dd></div>" : "") + "</dl></div>" +
        '<footer class="ecard__ft"><span class="ecard__flags">' + (flags.length ? flags.join("") : '<span class="eok">✓ ' + L("All good", "เรียบร้อย") + "</span>") + "</span>" +
          '<span class="ecard__acts">' + (A.canEditEnrolment(e) ? '<button type="button" class="btn btn--xs" data-act="edit-timetable" data-enr="' + e.id + '">🗓 ' + L("Timetable", "ตารางเรียน") + "</button>" : "") +
          (end && A.canEditEnrolment(e) ? '<button type="button" class="btn btn--xs btn--primary" data-act="renew" data-enr="' + e.id + '">↻ ' + L("Renew", "ต่อคอร์ส") + "</button>" : "") +
          (A.isAdmin() && st.balance > 0.009 && !e.feeTBD ? '<button type="button" class="btn btn--xs" data-act="new-payment" data-enr="' + e.id + '">💳 ' + L("Payment", "รับชำระ") + "</button>" : "") +
          (A.isAdmin() && !e.example ? '<button type="button" class="btn btn--xs" data-gccourse="' + e.id + '" title="' + esc(L("Put this course's latest timetable in Google Calendar (wrong / old events removed)", "อัปเดตตารางล่าสุดของคอร์สนี้ไปที่ Google Calendar (ลบนัดเก่าที่ผิด)")) + '">🔄 Google</button>' : "") + "</span></footer></article>";
    }
    function rowHtmlOld(e) {
      var st = A.stats(e), fi = A.fitIssue(e), d = daysLeft(e), end = ending(e, st), c = A.course(e.courseCode);
      var flags = [];
      if (A.isAdmin() && e.feeTBD) flags.push('<span class="eflag eflag--info">' + L("Fee not set", "ยังไม่ระบุค่าเรียน") + "</span>");
      else if (A.isAdmin() && st.balance > 0.009) flags.push('<span class="eflag eflag--bad">' + L("Owes ", "ค้าง ") + A.money(st.balance) + "</span>");
      if (e.status !== "active") flags.push(A.badge(e.status, A.enrStatusName(e.status)));
      if (fi) flags.push('<span class="eflag eflag--warn" title="' + esc(L(A.num(fi.booked) + " h booked · package " + A.num(fi.total) + " h", "นัดไว้ " + A.num(fi.booked) + " ชม. · แพ็กเกจ " + A.num(fi.total) + " ชม.")) + '">⚠ ' + L("Timetable ≠ package", "ตารางไม่ตรงแพ็กเกจ") + "</span>");
      if (end) flags.push('<span class="eflag eflag--warn">' + L("Ending soon", "ใกล้จบ") + "</span>");
      if (!st.planned && st.remaining > 0.001 && e.status === "active") flags.push('<span class="eflag eflag--info">' + L("No lessons booked", "ยังไม่มีคาบที่นัด") + "</span>");
      var act = end && A.canEditEnrolment(e) ? '<button type="button" class="btn btn--xs" data-act="renew" data-enr="' + e.id + '">↻ ' + L("Renew", "ต่อคอร์ส") + "</button>"
        : A.isAdmin() && st.balance > 0.009 && !e.feeTBD ? '<button type="button" class="btn btn--xs" data-act="new-payment" data-enr="' + e.id + '">💳 ' + L("Record payment", "รับชำระ") + "</button>" : "";
      return '<tr data-enrolment="' + e.id + '"' + (end ? ' class="is-ending"' : "") + ">" +
        '<td class="ecell"><span class="ename">' + esc(A.userName(e.studentId)) + "</span>" + A.exTag(e) +
          '<span class="ecourse"><code>' + esc(e.courseCode || "") + "</code>" + esc(c ? A.tx(c.title) : "") + "</span>" +
          '<small class="muted">' + (anyTeacher && e.teacherId ? esc(L("Teacher ", "ครู ") + A.userName(e.teacherId)) + " · " : "") + (e.start ? L("enrolled ", "ลงทะเบียน ") + esc(A.fmtDate(e.start)) : "") + "</small></td>" +
        '<td class="ehours">' + A.bar(st) + '<span class="muted">' + L("used ", "ใช้ ") + A.num(st.used) + " / " + A.num(st.total) + L(" h", " ชม.") + "</span></td>" +
        '<td class="eleft"><b' + (end ? ' class="warn-text"' : "") + ">" + A.hrs(st.remaining) + "</b>" +
          '<small class="muted">' + (d == null ? L("no lesson booked", "ยังไม่มีคาบที่นัด") : d === 0 ? L("last lesson today", "คาบสุดท้ายวันนี้") : L("last lesson in " + d + " days", "คาบสุดท้ายอีก " + d + " วัน")) + "</small></td>" +
        '<td class="eflags">' + (flags.length ? flags.join("") : '<span class="eok">✓ ' + L("All good", "เรียบร้อย") + "</span>") + "</td>" +
        '<td class="eact">' + act + "</td></tr>";
    }
    var cols = 5, body;
    if (group === "none") body = '<div class="egrid">' + list.map(rowHtml).join("") + "</div>";
    else {
      var buckets = [], by = {};
      list.forEach(function (e) {
        var k, label;
        if (group === "student") { k = e.studentId; label = A.userName(e.studentId); }
        else if (group === "course") { k = e.courseCode; label = A.courseName(e.courseCode); }
        else if (group === "teacher") { k = e.teacherId || "-"; label = e.teacherId ? A.userName(e.teacherId) : L("No teacher set", "ยังไม่ระบุครู"); }
        else { var st = A.stats(e); k = ending(e, st) ? "1" : !st.planned && st.remaining > 0.001 ? "3" : "2"; label = { 1: L("Ending soon — plan the renewal", "ใกล้จบ — วางแผนต่อคอร์ส"), 2: L("Going well", "กำลังเรียนตามปกติ"), 3: L("No lessons booked", "ยังไม่มีคาบที่นัด") }[k]; }
        if (!by[k]) { by[k] = { k: k, label: label, items: [] }; buckets.push(by[k]); }
        by[k].items.push(e);
      });
      if (group === "ending") buckets.sort(function (a, b) { return a.k.localeCompare(b.k); });
      else buckets.sort(function (a, b) { return a.label.localeCompare(b.label, A.lang === "th" ? "th" : "en"); });
      body = buckets.map(function (b) {
        var hrs = b.items.reduce(function (t, e) { return t + A.stats(e).remaining; }, 0);
        return '<h3 class="egrp"><span>' + esc(b.label) + '</span><span class="egrp__n">' + b.items.length + '</span><span class="egrp__sum">' + L("hours left ", "ชั่วโมงเหลือรวม ") + A.hrs(hrs) + '</span></h3><div class="egrid">' + b.items.map(rowHtml).join("") + "</div>";
      }).join("");
    }
    var fin = A.visibleEnrolments().filter(A.isFinished).length;
    var tools = '<div class="ptools">' +
      '<label class="pfield"><span>' + L("Group", "จัดกลุ่ม") + '</span><select data-qset="group" data-store="dd-enr-group">' + GROUPS.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === group ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select></label>" +
      '<label class="pfield"><span>' + L("Sort", "เรียงตาม") + '</span><select data-qset="sort" data-store="dd-enr-sort">' + SORTS.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === sortBy ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select></label>" +
      (fin ? '<a class="ptools__link" href="#/history">🎓 ' + L(fin + " finished course(s) → Completed courses", "คอร์สที่จบแล้ว " + fin + " คอร์ส → ดูในเมนูคอร์สที่จบแล้ว") + "</a>" : "") + "</div>";
    var html = (needFit.length ? '<div class="fit-alert"><p>⚠ <b>' + L(needFit.length + " course(s): the booked lessons do not match the package hours", needFit.length + " คอร์ส: ชั่วโมงที่นัดไว้ไม่ตรงกับแพ็กเกจ") + "</b> · " +
        L("nothing changes until you press the button and confirm", "ไม่มีอะไรเปลี่ยนจนกว่าจะกดปุ่มและยืนยัน") + "</p>" +
        (status !== "fit" ? '<a class="btn btn--sm" href="#/enrolments?status=fit">' + L("Show them", "ดูรายการ") + "</a>" : "") +
        '<button class="btn btn--primary btn--sm" data-act="fit-all">' + L("Fit all " + needFit.length + " to their packages…", "ปรับทั้ง " + needFit.length + " คอร์สให้ตรงแพ็กเกจ…") + "</button></div>" : "") +
      (function () {
        var act = A.visibleEnrolments().filter(function (e) { return e.status === "active" && !A.isFinished(e); }), wk = A.addDays(today, 7);
        var endN = act.filter(function (e) { return ending(e, A.stats(e)); }).length, left = act.reduce(function (t, e) { return t + A.stats(e).remaining; }, 0);
        var ids = {}; act.forEach(function (e) { ids[e.id] = 1; });
        var wkN = A.db.sessions.filter(function (s) { return ids[s.enrolmentId] && s.status === "scheduled" && s.date >= today && s.date < wk; }).length;
        var tile = function (n, l, cls, href) { return '<a class="etile' + (cls ? " " + cls : "") + '" href="' + href + '"><b>' + n + "</b><span>" + l + "</span></a>"; };
        return '<div class="etiles">' + tile(act.length, L("courses in progress", "คอร์สที่กำลังเรียน"), "", "#/enrolments?status=active") + tile(wkN, L("lessons in the next 7 days", "คาบใน 7 วันข้างหน้า"), "", "#/calendar") +
          tile(A.num(left), L("hours left in total", "ชั่วโมงคงเหลือรวม"), "", "#/enrolments?status=active&sort=hours-asc") + tile(endN, L("ending soon", "ใกล้จบ"), endN ? "etile--warn" : "", "#/enrolments?status=active&group=ending") + "</div>";
      })() +
      '<div class="pbar"><nav class="ptabs">' + tabs + '</nav><input type="search" class="search psearch" data-search placeholder="' + esc(L("Search learner, course or teacher…", "ค้นหานักเรียน คอร์ส หรือครู…")) + '" value="' + esc(q.get("q") || "") + '"></div>' + tools +
      (list.length ? body +
        '<p class="pcount muted">' + L(list.length + " course(s)", list.length + " คอร์ส") + "</p>"
        : A.empty("No enrolments here.", "ไม่มีการลงทะเบียนในหมวดนี้"));
    return { title: L("Courses in progress", "คอร์สที่กำลังเรียน"), actions: A.isStaff() ? '<button class="btn btn--primary" data-act="new-enrolment">+ ' + L("Enrol a student", "ลงทะเบียนนักเรียน") + "</button>" : "", html: html };
  };

  /* ------------------------------------------------------------ completed courses: a separate place to look them up any time.
     Worked out from the records (status "completed", or every lesson taught and no lesson left to come) — nothing is
     moved or rewritten; "Close course" sets the status only when a person presses it. */
  A.isFinished = function (e) {
    if (e.status === "completed") return true;
    if (e.status !== "active" && e.status !== "paused") return false;
    var ls = A.sessionsOf(e.id).filter(function (s) { return s.status !== "cancelled" && s.status !== "rescheduled"; });
    if (!ls.length) return false;
    var st = A.stats(e);
    return !ls.some(function (s) { return s.status === "scheduled"; }) && st.used + 0.001 >= st.total && st.total > 0;
  };
  P.history = function (q) {
    var term = (q.get("q") || "").toLowerCase(), year = q.get("year") || "";
    var all = A.visibleEnrolments().filter(A.isFinished).map(function (e) {
      var ls = A.sessionsOf(e.id).filter(function (s) { return A.counts(s); }).sort(function (a, b) { return a.date.localeCompare(b.date); });
      return { e: e, st: A.stats(e), first: ls.length ? ls[0].date : e.start, last: ls.length ? ls[ls.length - 1].date : e.start, n: ls.length };
    }).sort(function (a, b) { return (b.last || "").localeCompare(a.last || ""); });
    var years = all.map(function (x) { return (x.last || "").slice(0, 4); }).filter(function (y, i, a) { return y && a.indexOf(y) === i; });
    var list = all.filter(function (x) { return (!year || (x.last || "").slice(0, 4) === year) && (!term || A.enrolmentLabel(x.e).toLowerCase().indexOf(term) !== -1); });
    var rows = list.map(function (x) {
      var e = x.e, closed = e.status === "completed";
      return { attrs: ' data-enrolment="' + e.id + '"', cells: [
        "<b>" + esc(A.userName(e.studentId)) + "</b><br><span class=muted>" + esc(A.courseName(e.courseCode)) + "</span>",
        esc(A.fmtDate(x.first)) + " → " + esc(A.fmtDate(x.last)),
        x.n + L(" lessons · ", " ครั้ง · ") + A.num(x.st.used) + "/" + A.num(x.st.total) + L(" h", " ชม."),
        A.isAdmin() ? (x.st.balance > 0.009 ? '<span class="neg">' + A.money(x.st.balance) + "</span>" : '<span class="pos">' + L("Paid", "ชำระครบ") + "</span>") : "",
        closed ? A.badge("completed", A.enrStatusName("completed")) : A.badge("done", L("All lessons taught", "เรียนครบแล้ว")),
        '<span class="btnrow"><button class="btn btn--xs" data-act="doc-schedule" data-ver="full" data-enr="' + e.id + '">📄 ' + L("Report", "รายงาน") + "</button>" +
          (!closed && A.isAdmin() ? '<button class="btn btn--xs" data-act="close-course" data-enr="' + e.id + '">✓ ' + L("Close course", "ปิดคอร์ส") + "</button>" : "") +
          (A.canEditEnrolment(e) ? '<button class="btn btn--xs" data-act="renew" data-enr="' + e.id + '">↻ ' + L("Renew", "ต่อคอร์ส") + "</button>" : "") + "</span>"
      ] };
    });
    var html = '<p class="muted">' + L("Every course that has finished — all lessons taught — is kept here, apart from the courses in progress. Open one to see every lesson, print its report or renew it. Nothing here is deleted.",
        "คอร์สที่จบแล้ว (เรียนครบทุกคาบ) ถูกแยกเก็บไว้ที่นี่ ไม่ปนกับคอร์สที่กำลังเรียน เปิดดูทุกคาบ พิมพ์รายงาน หรือต่อคอร์สได้ทุกเมื่อ ข้อมูลไม่ถูกลบ") + "</p>" +
      '<div class="toolbar"><div class="tabs"><a class="tab' + (!year ? " is-on" : "") + '" href="#/history">' + L("All", "ทั้งหมด") + " <span>" + all.length + "</span></a>" +
        years.map(function (y) { return '<a class="tab' + (y === year ? " is-on" : "") + '" href="#/history?year=' + y + '">' + (A.lang === "th" ? (+y + 543) : y) + " <span>" + all.filter(function (x) { return (x.last || "").slice(0, 4) === y; }).length + "</span></a>"; }).join("") +
      '</div><input type="search" class="search" data-search placeholder="' + esc(L("Search learner or course…", "ค้นหานักเรียนหรือหลักสูตร…")) + '" value="' + esc(q.get("q") || "") + '"></div>' +
      (rows.length ? table([L("Learner · course", "นักเรียน · หลักสูตร"), L("First → last lesson", "คาบแรก → คาบสุดท้าย"), L("Taught", "เรียนไป"), A.isAdmin() ? L("Balance", "ยอดค้าง") : "", L("Status", "สถานะ"), ""], rows, "tbl--click")
        : A.empty("No completed courses yet.", "ยังไม่มีคอร์สที่จบแล้ว"));
    return { title: L("Completed courses", "คอร์สที่จบแล้ว"), html: html };
  };

  P.enrolment = function (q, id) {
    var e = A.byId("enrolments", id);
    if (!e || !A.canEditEnrolment(e) && !A.isAdmin()) return { title: L("Not found", "ไม่พบข้อมูล"), html: A.empty("This enrolment does not exist or is not yours.", "ไม่พบการลงทะเบียนนี้ หรือคุณไม่มีสิทธิ์เข้าถึง") };
    var st = A.stats(e), c = A.course(e.courseCode), stu = A.byId("users", e.studentId);
    var html = '<p class="crumbs"><a href="#/people?role=student">← ' + L("Students", "นักเรียน") + '</a> · <a href="#/student/' + e.studentId + '">' + esc(A.userName(e.studentId)) + "</a></p>" +
      '<section class="box enr-card"><div class="enr-card__who"><h2>' + esc(A.userName(e.studentId)) + A.exTag(e) + " " + A.badge(e.status, A.enrStatusName(e.status)) + "</h2>" +
      "<p><b>" + esc(A.courseName(e.courseCode)) + "</b></p><p class=\"muted\">" + esc(L("Teacher: ", "ครู: ") + A.userName(e.teacherId)) + " · " +
      esc(A.MODES().filter(function (m) { return m[0] === e.mode; }).map(function (m) { return m[1]; })[0] || "") + (e.location ? " · " + esc(e.location) : "") +
      (e.pattern && e.pattern.length ? " · " + esc(A.patternText(e.pattern)) : "") + "</p>" +
      (stu && (stu.phone || stu.email) ? '<p class="muted">' + L("Contact: ", "ติดต่อ: ") + esc([stu.phone, stu.email].filter(Boolean).join(" · ")) + "</p>" : "") +
      (e.goal ? '<p class="note">🎯 ' + esc(e.goal) + "</p>" : "") + (A.canEditEnrolment(e) ? A.mismatchNote(e) : "") +
      (A.isAdmin() && !e.example ? '<div class="gc-course"><p>📅 <b>Google Calendar</b> · ' + L("Google shows exactly this course's timetable: wrong or old events are removed, new and changed lessons are put in.", "ให้ Google แสดงตารางของคอร์สนี้ตรงกับหลังบ้าน: ลบนัดเก่าที่ผิด ใส่คาบใหม่และคาบที่เปลี่ยน") + "</p>" +
        '<div class="gc-course__b"><button type="button" class="btn btn--primary btn--sm" data-gccourse="' + e.id + '">🔄 ' + L("Update this course in Google Calendar", "อัปเดตคอร์สนี้ใน Google Calendar") + '</button>' +
        '<button type="button" class="btn btn--sm" data-act="cal-links" data-scope="student:' + esc(e.studentId) + '">🔗 ' + L("Link for the parent", "ลิงก์ปฏิทินให้ผู้ปกครอง") + "</button></div></div>" : "") + "</div>" +
      '<div class="enr-card__act">' +
      (A.canEditEnrolment(e) ? '<button class="btn btn--primary" data-act="edit-timetable" data-enr="' + e.id + '">🗓 ' + L("Timetable", "ตารางเรียน") + "</button>" +
        '<a class="btn" href="#/calendar?view=month&student=' + encodeURIComponent(e.studentId) + '&d=' + (A.sessionsOf(e.id).filter(function (s) { return s.status === "scheduled" && s.date >= A.today(); }).map(function (s) { return s.date; })[0] || A.today()) + '">📅 ' + L("See in calendar", "ดูในปฏิทิน") + "</a>" +
        '<button class="btn" data-act="renew" data-enr="' + e.id + '">↻ ' + L("Renew — next round", "ต่อคอร์ส (รอบใหม่)") + "</button>" : "") +
      (A.isAdmin() ? '<button class="btn" data-act="new-payment" data-enr="' + e.id + '">💳 ' + L("Record payment", "รับชำระเงิน") + "</button>" : "") +
      '<details class="menu-dd"><summary class="btn">' + L("Documents ▾", "เอกสาร ▾") + "</summary><div>" +
        '<button data-act="doc-schedule" data-ver="summary" data-enr="' + e.id + '">' + L("Learning summary (1 page)", "ใบสรุปการเรียน (แบบสรุป)") + "</button>" +
        '<button data-act="doc-schedule" data-ver="full" data-enr="' + e.id + '">' + L("Learning summary — full", "ใบสรุปการเรียน (แบบเต็ม)") + "</button>" +
        '<button data-act="doc-schedule" data-from="today" data-enr="' + e.id + '">' + L("Remaining lessons · PDF", "ตารางเรียนที่เหลือ · PDF") + "</button>" +
        '<a href="#/reports?student=' + e.studentId + "&enrolment=" + e.id + '">' + L("Progress report", "รายงานความก้าวหน้า") + "</a>" +
        (A.isAdmin() ? '<button data-act="doc-pack" data-enr="' + e.id + '">' + L("Enrolment pack for parents", "เอกสารยืนยันการลงทะเบียน") + "</button>" +
          '<button data-act="doc-paynotice" data-enr="' + e.id + '">' + L("Payment notice (bank transfer)", "แจ้งชำระค่าเรียน (โอนผ่านธนาคาร)") + "</button>" : "") + "</div></details>" +
      (A.canEditEnrolment(e) ? '<details class="menu-dd"><summary class="btn">' + L("More ▾", "เพิ่มเติม ▾") + "</summary><div>" +
        '<button data-act="new-session" data-enr="' + e.id + '">+ ' + L("Add one extra lesson", "เพิ่มคาบพิเศษ 1 คาบ") + "</button>" +
        (A.isAdmin() ? '<button data-act="edit-enrolment" data-enr="' + e.id + '">✎ ' + L("Edit course details (teacher, fee, status…)", "แก้ไขรายละเอียดคอร์ส (ครู ค่าเรียน สถานะ…)") + "</button>" +
          '<button class="neg" data-act="remove-enrolment" data-enr="' + e.id + '">🗑 ' + L("Remove this enrolment", "นำการลงทะเบียนนี้ออก") + "</button>" : "") + "</div></details>" : "") + "</div></section>" +
      A.fitBanner(e) +
      A.timelineCard(e, q.get("asof") || A.today()) +
      (st.unscheduled > 0.001 && e.status === "active" ? A.hoursPanel(e, st) : "") +   // only when hours still need booking (over-booking: the fit banner above)
      (A.isAdmin() && e.feeTBD ? '<p class="alert">' + L("The fee for this enrolment has not been set yet — press Edit to add it.", "ยังไม่ได้ระบุค่าเรียนของการลงทะเบียนนี้ — กด แก้ไข เพื่อใส่ค่าเรียน") + "</p>" : "") +
      (A.isAdmin() && !e.feeTBD ? '<div class="kpis kpis--money">' + kpi(L("Fee", "ค่าเรียน"), A.money(st.fee)) + kpi(L("Paid", "ชำระแล้ว"), A.money(st.paid)) + kpi(L("Balance", "ยอดค้าง"), A.money(st.balance), "", st.balance > 0.009 ? "warn" : "good") + "</div>" : "") +
      '<section class="box"><header><h2>' + L("Lessons", "คาบเรียน") + " (" + st.sessions.length + ")</h2></header>" +
      (st.sessions.length ? table([L("Date", "วันที่"), L("Hours", "ชม."), L("Status", "สถานะ"), L("What was learned", "สิ่งที่เรียน"), ""], st.sessions.map(function (s) {
        return { attrs: ' data-session="' + s.id + '"', cells: [esc(A.fmtDate(s.date, { weekday: "short", day: "numeric", month: "short", year: "2-digit" })) + "<br><span class=muted>" + esc(s.start || "") + "</span>", A.num(s.hours), A.badge(s.status), A.lessonNote(s),
          s.status === "scheduled" ? '<button type="button" class="btn btn--xs" data-done="' + s.id + '">' + L("Mark done", "เรียนแล้ว") + "</button>"
            : s.autoDone && s.status === "done" && A.isStaff() ? '<span class="badge">' + L("auto", "อัตโนมัติ") + '</span> <button type="button" class="btn btn--xs" data-log="' + s.id + '">📝 ' + L("Log", "บันทึก") + '</button> <button type="button" class="btn btn--xs" data-undo="' + s.id + '">' + L("Not learned", "ยังไม่ได้เรียน") + "</button>"
            : (s.status === "done" || s.status === "noshow") && A.isStaff() ? '<button type="button" class="btn btn--xs" data-log="' + s.id + '">📝 ' + ((s.activities || []).length || s.loggedAt ? L("Edit log", "แก้บันทึก") : L("Log", "บันทึก")) + "</button>" : ""] };
      }), "tbl--click") : A.empty("No lessons yet. Add one or schedule weekly lessons.", "ยังไม่มีคาบเรียน เพิ่มคาบเรียนหรือนัดรายสัปดาห์ได้เลย")) + "</section>" +
      (A.isAdmin() ? '<section class="box"><header><h2>' + L("Payments", "การชำระเงิน") + "</h2></header>" +
        (A.paymentsOf(e.id).length ? table([L("Date", "วันที่"), L("Amount", "จำนวนเงิน"), L("Method", "ช่องทาง"), L("Receipt no.", "เลขที่ใบเสร็จ"), ""], A.paymentsOf(e.id).map(function (p) {
          return { attrs: ' data-payment="' + p.id + '"', cells: [esc(A.fmtDate(p.date)), A.money(p.amount), esc(A.methodName(p.method)), esc(p.ref || ""), '<button class="btn btn--xs" data-act="doc-receipt" data-id="' + p.id + '">' + L("Receipt", "ใบเสร็จ") + "</button>" + (A.isAdmin() ? ' <button class="btn btn--xs btn--danger" data-act="void-payment" data-id="' + p.id + '">' + L("Cancel payment…", "ยกเลิกรายการชำระ…") + "</button>" : "")] };
        }), "tbl--click") : A.empty("No payments recorded.", "ยังไม่มีการชำระเงิน")) + "</section>" : "") +
      (c ? "" : '<p class="alert">' + L("This course is no longer in the catalogue.", "หลักสูตรนี้ไม่อยู่ในรายการแล้ว") + "</p>");
    return { title: L("Course", "คอร์สเรียน"), html: html };
  };

  P.sessions = function (q) {
    var status = q.get("status") || "all", from = q.get("from") || "", to = q.get("to") || "", teacher = q.get("teacher") || "";
    var today = A.today();
    var ids = A.visibleEnrolments().map(function (e) { return e.id; });
    var list = A.db.sessions.filter(function (s) {
      if (ids.indexOf(s.enrolmentId) === -1) return false;
      if (status === "overdue") { if (!(s.status === "scheduled" && s.date < today)) return false; }
      else if (status !== "all" && s.status !== status) return false;
      if (from && s.date < from) return false;
      if (to && s.date > to) return false;
      if (teacher && s.teacherId !== teacher) return false;
      return true;
    }).sort(function (a, b) { return (b.date + (b.start || "")).localeCompare(a.date + (a.start || "")); });
    var total = list.reduce(function (t, s) { return t + (A.counts(s) ? +s.hours || 0 : 0); }, 0);
    var html = '<form class="filters" data-filters>' +
      '<label>' + L("Status", "สถานะ") + '<select name="status">' + opts([["all", L("All", "ทั้งหมด")], ["overdue", L("Past, not updated", "ผ่านแล้วแต่ยังไม่อัปเดต")]].concat(Object.keys(A.STATUS).map(function (k) { return [k, A.statusName(k)]; })), status) + "</select></label>" +
      "<label>" + L("From", "ตั้งแต่") + '<input type="date" name="from" value="' + esc(from) + '"></label>' +
      "<label>" + L("To", "ถึง") + '<input type="date" name="to" value="' + esc(to) + '"></label>' +
      (A.isAdmin() ? "<label>" + L("Teacher", "ครู") + '<select name="teacher">' + opts(peopleOpts("staff"), teacher, L("All", "ทั้งหมด")) + "</select></label>" : "") +
      '<button type="button" class="btn" data-act="export-sessions">CSV</button></form>' +
      '<p class="muted">' + list.length + " " + L("lessons", "คาบ") + " · " + L("hours counted: ", "ชั่วโมงที่นับ: ") + A.num(total) + "</p>" +
      (list.length ? table([L("Date", "วันที่"), L("Student · course", "นักเรียน · หลักสูตร"), L("Hours", "ชม."), L("Status", "สถานะ"), L("What was learned", "สิ่งที่เรียน"), ""], list.slice(0, 400).map(function (s) {
        var e = A.byId("enrolments", s.enrolmentId);
        return { attrs: ' data-session="' + s.id + '"', cells: [esc(A.fmtDate(s.date)) + "<br><span class=muted>" + esc(s.start || "") + "</span>", esc(A.userName(e.studentId)) + A.exTag(s) + "<br><span class=muted>" + esc(e.courseCode) + "</span>", A.num(s.hours), A.badge(s.status), A.lessonNote(s),
          s.status === "scheduled" ? '<button type="button" class="btn btn--xs" data-done="' + s.id + '">' + L("Mark done", "เรียนแล้ว") + "</button>"
            : s.autoDone && s.status === "done" && A.isStaff() ? '<span class="badge">' + L("auto", "อัตโนมัติ") + '</span> <button type="button" class="btn btn--xs" data-log="' + s.id + '">📝 ' + L("Log", "บันทึก") + '</button> <button type="button" class="btn btn--xs" data-undo="' + s.id + '">' + L("Not learned", "ยังไม่ได้เรียน") + "</button>"
            : (s.status === "done" || s.status === "noshow") && A.isStaff() ? '<button type="button" class="btn btn--xs" data-log="' + s.id + '">📝 ' + ((s.activities || []).length || s.loggedAt ? L("Edit log", "แก้บันทึก") : L("Log", "บันทึก")) + "</button>" : ""] };
      }), "tbl--click") : A.empty("No lessons match.", "ไม่พบคาบเรียนที่ตรงเงื่อนไข"));
    A._sessionsList = list;
    return { title: L("Lessons log", "บันทึกการสอน"), actions: '<button class="btn btn--primary" data-act="new-session">+ ' + L("Add lesson", "เพิ่มคาบเรียน") + "</button>", html: html };
  };

  /* r77.014: payments — redesigned. Period tabs (this month, last month, 3 months, this year, all, custom),
     search, grouping by month (with month totals), method or course. Each row: date, learner + course,
     method, receipt no. and amount on one line; "Receipt" plus a quiet ⋯ menu that holds "Cancel payment…". */
  P.payments = function (q) {
    if (!A.isAdmin()) return P.dashboard(q);
    function pref(k, d) { try { return localStorage.getItem(k) || d; } catch (x) { return d; } }
    var per = q.get("per") || "all", term = (q.get("q") || "").toLowerCase(), group = q.get("group") || pref("dd-pay-group", "month");
    var today = A.today(), y = +today.slice(0, 4), mo = +today.slice(5, 7);
    function ym(yy, mm) { while (mm < 1) { mm += 12; yy--; } return yy + "-" + (mm < 10 ? "0" : "") + mm; }
    var R = { month: [ym(y, mo) + "-01", today], last: [ym(y, mo - 1) + "-01", ym(y, mo - 1) + "-31"], q3: [ym(y, mo - 2) + "-01", today], year: [y + "-01-01", today], all: ["", ""] };
    var from = per === "custom" ? q.get("from") || "" : (R[per] || R.all)[0], to = per === "custom" ? q.get("to") || "" : (R[per] || R.all)[1];
    function label(p) { var e = A.byId("enrolments", p.enrolmentId); return ((p.ref || "") + " " + (e ? A.enrolmentLabel(e) : "") + " " + A.methodName(p.method)).toLowerCase(); }
    var list = A.db.payments.filter(function (p) { return (!from || p.date >= from) && (!to || p.date <= to) && (!term || label(p).indexOf(term) !== -1); })
      .sort(function (a, b) { return b.date.localeCompare(a.date) || String(b.ref || "").localeCompare(String(a.ref || "")); });
    var sum = list.reduce(function (t, p) { return t + (+p.amount || 0); }, 0);
    var thisMonth = A.db.payments.filter(function (p) { return p.date >= R.month[0] && p.date <= today; }).reduce(function (t, p) { return t + (+p.amount || 0); }, 0);
    var owing = A.db.enrolments.filter(function (e) { return e.status !== "cancelled"; }).map(function (e) { return { e: e, st: A.stats(e) }; }).filter(function (x) { return x.st.balance > 0.009; });
    var owe = owing.reduce(function (t, x) { return t + x.st.balance; }, 0);
    var PER = [["month", L("This month", "เดือนนี้")], ["last", L("Last month", "เดือนที่แล้ว")], ["q3", L("3 months", "3 เดือน")], ["year", L("This year", "ปีนี้")], ["all", L("All", "ทั้งหมด")], ["custom", L("Dates…", "เลือกวันที่…")]];
    var GROUPS = [["month", L("Month", "เดือน")], ["none", L("No grouping", "ไม่จัดกลุ่ม")], ["method", L("Method", "ช่องทาง")], ["course", L("Course", "คอร์ส")]];
    function monthName(d) { return A.parse(d.slice(0, 7) + "-01").toLocaleDateString(A.lang === "th" ? "th-TH" : "en-GB", { month: "long", year: "numeric" }); }
    function rowHtml(p) {
      var e = A.byId("enrolments", p.enrolmentId), c = e && A.course(e.courseCode);
      return '<tr data-payment="' + p.id + '"><td class="pdate">' + esc(A.fmtDate(p.date, group === "month" ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "2-digit" })) + "</td>" +
        '<td class="paywho"><span class="ename">' + (e ? esc(A.userName(e.studentId)) : "–") + "</span>" + (e ? '<span class="ecourse"><code>' + esc(e.courseCode || "") + "</code>" + esc(c ? A.tx(c.title) : "") + "</span>" : "") + "</td>" +
        '<td><span class="pmethod">' + esc(A.methodName(p.method)) + "</span></td>" +
        '<td class="pref">' + esc(p.ref || "–") + "</td>" +
        '<td class="pamt">' + A.money(p.amount) + "</td>" +
        '<td class="pact"><button type="button" class="btn btn--xs" data-act="doc-receipt" data-id="' + p.id + '">' + L("Receipt", "ใบเสร็จ") + "</button>" +
          '<details class="menu-dd pmore"><summary class="btn btn--xs" aria-label="' + esc(L("More", "เพิ่มเติม")) + '">⋯</summary><div>' +
          '<button type="button" data-act="edit-payment" data-id="' + p.id + '">✎ ' + L("Open / edit", "เปิดดู / แก้ไข") + "</button>" +
          '<button type="button" class="neg" data-act="void-payment" data-id="' + p.id + '">' + L("Cancel this payment…", "ยกเลิกรายการชำระนี้…") + "</button></div></details></td></tr>";
    }
    var cols = 6, body;
    if (group === "none") body = list.map(rowHtml).join("");
    else {
      var buckets = [], by = {};
      list.forEach(function (p) {
        var e = A.byId("enrolments", p.enrolmentId), k, lab;
        if (group === "month") { k = p.date.slice(0, 7); lab = monthName(p.date); }
        else if (group === "method") { k = p.method || "-"; lab = A.methodName(p.method); }
        else { k = e ? e.courseCode : "-"; lab = e ? A.courseName(e.courseCode) : "–"; }
        if (!by[k]) { by[k] = { k: k, label: lab, items: [] }; buckets.push(by[k]); }
        by[k].items.push(p);
      });
      if (group !== "month") buckets.sort(function (a, b) { return b.items.reduce(function (t, p) { return t + +p.amount; }, 0) - a.items.reduce(function (t, p) { return t + +p.amount; }, 0); });
      body = buckets.map(function (b) {
        var s = b.items.reduce(function (t, p) { return t + (+p.amount || 0); }, 0);
        return '<tr class="pgrp" data-pgrp><td colspan="' + cols + '"><span class="pgrp__t"><span class="pgrp__chev" aria-hidden="true">▾</span>' + esc(b.label) + '<span class="pgrp__n">' + b.items.length + "</span></span>" +
          '<span class="pgrp__sum"><b>' + A.money(s) + "</b></span></td></tr>" + b.items.map(rowHtml).join("");
      }).join("");
    }
    var html = '<div class="kpis kpis--pay">' + kpi(L("Received this month", "รับเดือนนี้"), A.money(thisMonth), "", "good") +
        kpi(per === "all" && !term ? L("Received in total", "รับทั้งหมด") : L("Received in this view", "รับตามที่เลือก"), A.money(sum), list.length + " " + L("payments", "รายการ")) +
        kpi(L("Outstanding", "ค้างชำระ"), A.money(owe), owing.length ? owing.length + " " + L("courses", "คอร์ส") : L("nothing owing", "ไม่มียอดค้าง"), owing.length ? "warn" : "") + "</div>" +
      (owing.length ? '<section class="box owe-box"><header><h2>' + L("Waiting for payment", "รอรับชำระ") + "</h2></header><ul class=\"owe-list\">" + owing.map(function (x) {
          return '<li><a href="#/enrolment/' + x.e.id + '"><b>' + esc(A.userName(x.e.studentId)) + "</b> <span class=muted>" + esc(A.courseName(x.e.courseCode)) + "</span></a>" +
            '<span class="owe-amt">' + A.money(x.st.balance) + '</span><button class="btn btn--xs btn--primary" data-act="new-payment" data-enr="' + x.e.id + '">' + L("Record", "บันทึก") + "</button></li>";
        }).join("") + "</ul></section>" : "") +
      '<div class="pbar"><nav class="ptabs">' + PER.map(function (o) { return '<a class="ptab' + (o[0] === per ? " is-on" : "") + '" href="#/payments?per=' + o[0] + (term ? "&q=" + encodeURIComponent(term) : "") + '">' + o[1] + "</a>"; }).join("") + "</nav>" +
        '<input type="search" class="search psearch" data-search placeholder="' + esc(L("Search name, course, receipt no.…", "ค้นหาชื่อ คอร์ส เลขที่ใบเสร็จ…")) + '" value="' + esc(q.get("q") || "") + '"></div>' +
      '<div class="ptools">' + (per === "custom" ? '<form class="filters pdates" data-filters><input type="hidden" name="per" value="custom"><label>' + L("From", "ตั้งแต่") + '<input type="date" name="from" value="' + esc(from) + '"></label><label>' + L("To", "ถึง") + '<input type="date" name="to" value="' + esc(to) + '"></label></form>' : "") +
        '<label class="pfield"><span>' + L("Group", "จัดกลุ่ม") + '</span><select data-qset="group" data-store="dd-pay-group">' + GROUPS.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === group ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select></label>" +
        '<button type="button" class="pdir" data-act="export-payments">⬇ CSV</button></div>' +
      (list.length ? '<div class="tbl-wrap"><table class="tbl tbl--click tbl--pay"><thead><tr><th>' + L("Date", "วันที่") + "</th><th>" + L("Learner · course", "นักเรียน · คอร์ส") + "</th><th>" + L("Method", "ช่องทาง") + "</th><th>" + L("Receipt no.", "เลขที่ใบเสร็จ") + '</th><th class="pamt">' + L("Amount", "จำนวนเงิน") + "</th><th></th></tr></thead><tbody>" + body + "</tbody></table></div>" +
          '<p class="pcount muted">' + list.length + " " + L("payments", "รายการ") + " · " + A.money(sum) + "</p>"
        : A.empty("No payments in this period.", "ไม่มีรายการชำระในช่วงนี้"));
    A._paymentsList = list;
    return { title: L("Payments", "การชำระเงิน"), actions: '<button class="btn btn--primary" data-act="new-payment">+ ' + L("Record payment", "บันทึกการชำระเงิน") + "</button>", html: html };
  };
  /* keep other filters when one select changes (group / sort), and remember the choice on this computer */
  document.addEventListener("change", function (e) {
    var s = e.target.closest && e.target.closest("[data-qset]"); if (!s) return;
    if (s.getAttribute("data-store")) try { localStorage.setItem(s.getAttribute("data-store"), s.value); } catch (x) {}
    var h = location.hash.split("?"), qs = new URLSearchParams(h[1] || ""); qs.set(s.getAttribute("data-qset"), s.value); location.hash = h[0] + "?" + qs.toString();
  });

  P.courses = function (q) {
    if (!A.isAdmin()) return P.dashboard(q);
    var term = (q.get("q") || "").toLowerCase();
    var list = A.courses().filter(function (c) { return !term || (c.code + " " + A.tx(c.title) + " " + A.groupName(c.group)).toLowerCase().indexOf(term) !== -1; });
    var head = [L("Code", "รหัส"), L("Course", "หลักสูตร"), L("Default hours", "ชั่วโมงมาตรฐาน"), L("Rate / h", "ราคา/ชม."), L("Enrolled", "ผู้ลงทะเบียน"), L("Status", "สถานะ"), L("Website", "บนเว็บไซต์")];
    function row(c) {
      var n = A.db.enrolments.filter(function (e) { return e.courseCode === c.code && e.status === "active"; }).length;
      return { attrs: ' data-course-code="' + esc(c.code) + '"', cells: ['<b class="mono">' + esc(c.code) + "</b>", esc(A.tx(c.title)) + (c.source === "custom" ? ' <span class="badge">' + L("custom", "เพิ่มเอง") + "</span>" : ""), A.num(c.hours), A.money(c.rate), n || "–", A.courseStatusBadge(c.status), c.source === "custom" ? '<span class="muted">' + L("Back office only", "เฉพาะหลังบ้าน") + "</span>" : c.visible ? A.badge("done", L("Shown", "แสดง")) : A.badge("paused", L("Hidden", "ไม่แสดง"))] };
    }
    // one table per course group, in catalogue order
    var sections = A.groups().map(function (g) {
      var gl = list.filter(function (c) { return c.group === g.id; });
      return gl.length ? '<section class="box course-group-box"><header><h2>' + esc(A.tx(g.name)) + ' <span class="muted">· ' + gl.length + "</span></h2></header>" + table(head, gl.map(row), "tbl--click") + "</section>" : "";
    }).join("");
    var html = '<div class="toolbar"><p class="muted">' + L("Courses come from the public website. Set your own hours, price and availability here — the website text does not change.", "รายวิชามาจากเว็บไซต์ กำหนดจำนวนชั่วโมง ราคา และการเปิดสอนได้ที่นี่ โดยข้อความบนเว็บไซต์ไม่เปลี่ยน") + '</p><input type="search" class="search" data-search placeholder="' + esc(L("Search courses…", "ค้นหาหลักสูตร…")) + '" value="' + esc(q.get("q") || "") + '"></div>' +
      (sections || A.empty("No course matches.", "ไม่พบหลักสูตรที่ตรงกัน"));
    return { title: L("Courses", "หลักสูตร"), actions: '<button class="btn btn--primary" data-act="new-course">+ ' + L("Custom course", "เพิ่มหลักสูตรเอง") + "</button>", html: html };
  };
  function editCourse(code) {
    var c = code ? A.course(code) : { code: "", title: { en: "", th: "" }, hours: 20, rate: A.db.org.rate, active: true, source: "custom" };
    var custom = c.source === "custom";
    A.form({
      title: code ? code + " · " + A.tx(c.title) : L("Custom course", "เพิ่มหลักสูตรเอง"),
      fields: (custom ? [
        { name: "code", label: L("Code", "รหัส"), value: c.code, required: true },
        { name: "en", label: L("Title (English)", "ชื่อ (อังกฤษ)"), value: c.title.en, required: true },
        { name: "th", label: L("Title (Thai)", "ชื่อ (ไทย)"), value: c.title.th },
        { name: "group", label: L("Group", "กลุ่มหลักสูตร"), type: "select", options: A.groups().map(function (g) { return [g.id, A.tx(g.name)]; }), value: c.group || "custom" }
      ] : []).concat([
        { name: "hours", label: L("Default hours", "ชั่วโมงมาตรฐาน"), type: "number", step: "0.5", min: 0, value: c.hours, required: true },
        { name: "rate", label: L("Rate per hour", "ราคาต่อชั่วโมง") + " (" + A.db.org.currency + ")", type: "number", step: "1", min: 0, value: c.rate, required: true },
        { name: "status", label: L("Status", "สถานะ"), type: "select", value: c.status || "open", options: [["open", L("Open — taking students", "เปิด — รับผู้เรียน")], ["closed", L("Closed for now (full / paused)", "ปิดรับชั่วคราว (เต็ม / พัก)")], ["cancelled", L("Cancelled — no longer offered", "ยกเลิก — ไม่เปิดสอนแล้ว")]], hint: L("Only open courses can take new enrolments. The website shows a badge for closed or cancelled courses.", "รับลงทะเบียนใหม่ได้เฉพาะคอร์สที่เปิด เว็บไซต์จะแสดงป้ายสำหรับคอร์สที่ปิดหรือยกเลิก") }
      ]).concat(custom ? [] : [{ name: "visible", label: L("Show on the website", "แสดงบนเว็บไซต์"), type: "checkbox", value: c.visible !== false, full: true }]),
      onDelete: custom && code ? function () { A.db.customCourses = A.db.customCourses.filter(function (x) { return x.code !== code; }); A.save(); A.route(); } : null,
      validate: function (v) { if (custom && v.code !== code && A.course(v.code)) return L("This code already exists.", "รหัสนี้มีอยู่แล้ว"); },
      onSave: function (v) {
        if (custom) {
          var rec = { code: v.code.toUpperCase(), title: { en: v.en, th: v.th || v.en }, group: v.group || "custom", hours: v.hours, rate: v.rate, status: v.status, active: v.status === "open", track: "custom", level: 0 };
          var i = A.db.customCourses.findIndex(function (x) { return x.code === code; });
          if (i === -1) A.db.customCourses.push(rec); else A.db.customCourses[i] = rec;
        } else A.db.courseOverrides[code] = { hours: v.hours, rate: v.rate, status: v.status, active: v.status === "open", visible: v.visible };
        A.logAct("Updated course " + (v.code || code)); A.save(); A.toast(L("Saved", "บันทึกแล้ว")); A.route();
      }
    });
  }

  /* r77.015: a backup file is either the .json from Download backup or the .zip sent by email (one .json inside) */
  A.readBackupFile = function (file) {
    if (!/\.zip$/i.test(file.name)) return file.text();
    if (typeof DecompressionStream === "undefined") return Promise.reject(new Error(L("This browser cannot open .zip files: unzip it first, then choose the .json inside.", "เบราว์เซอร์นี้เปิดไฟล์ .zip ไม่ได้ กรุณาแตกไฟล์ก่อน แล้วเลือกไฟล์ .json ข้างใน")));
    return file.arrayBuffer().then(function (buf) {
      var v = new DataView(buf), u8 = new Uint8Array(buf), e = -1;
      for (var i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
      if (e < 0) throw new Error(L("Not a zip file", "ไม่ใช่ไฟล์ zip"));
      var n = v.getUint16(e + 10, true), p = v.getUint32(e + 16, true);
      for (var k = 0; k < n; k++) {
        var method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
        var name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl));
        if (/\.json$/i.test(name)) {
          var start = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true), raw = u8.subarray(start, start + csize);
          if (method === 0) return new TextDecoder().decode(raw);
          if (method !== 8) throw new Error("zip method " + method);
          return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
        }
        p += 46 + nl + xl + cl;
      }
      throw new Error(L("No .json backup inside this zip", "ไม่พบไฟล์สำรอง .json ใน zip นี้"));
    });
  };

  /* r77.015: backup by email — where to, from what time, every how many hours */
  function mailBackupLoad() {
    var box = $("[data-mailbk]"); if (!box) return;
    A.api("GET", "backup/mail").then(function (c) {
      var st = c.state || {}, every = [1, 2, 3, 4, 6, 8, 12, 24, 48, 168];
      var when = function (x) { return x ? A.fmtDate(x.slice(0, 10), { day: "numeric", month: "short" }) + " " + x.slice(11, 16) : ""; };
      box.innerHTML =
        (!c.smtp ? '<p class="note">⚠ ' + L("Email is not set up yet: set up Email (SMTP) above first, e.g. Gmail with an app password.", "ยังไม่ได้ตั้งค่าอีเมล: ตั้งค่า อีเมล (SMTP) ด้านบนก่อน เช่น Gmail กับ App Password") + "</p>" : "") +
        '<form class="mailbk__form" data-mailbk-form>' +
        '<label class="mailbk__on"><input type="checkbox" name="enabled"' + (c.enabled ? " checked" : "") + "> " + L("Send automatically", "ส่งอัตโนมัติ") + "</label>" +
        '<label>' + L("Send to (comma between addresses)", "ส่งไปที่ (คั่นหลายอีเมลด้วย ,)") + '<input name="to" type="text" inputmode="email" value="' + esc((c.to || []).join(", ")) + '"></label>' +
        '<div class="mailbk__row"><label>' + L("Every", "ทุก ๆ") + '<select name="every">' + every.map(function (h) {
          return '<option value="' + h + '"' + (h === c.every ? " selected" : "") + ">" + (h === 168 ? L("week", "สัปดาห์") : h % 24 === 0 ? (h / 24) + L(" day(s)", " วัน") : h + L(" hours", " ชั่วโมง")) + "</option>"; }).join("") + "</select></label>" +
        '<label>' + L("Starting at (Thailand time)", "เริ่มเวลา (เวลาไทย)") + '<input name="at" type="time" value="' + esc(c.at || "00:00") + '"></label></div>' +
        '<div class="btnrow"><button class="btn btn--primary" type="submit">' + L("Save", "บันทึก") + "</button></div></form>" +
        '<p class="muted small">' + (c.enabled && c.next ? L("Next copy: ", "รอบถัดไป: ") + "<b>" + esc(when(c.next)) + "</b> · " : "") +
          (st.sent ? L("Last sent: ", "ส่งล่าสุด: ") + esc(when(st.sent)) + " (" + Math.max(1, Math.round((st.size || 0) / 1024)) + " KB)" : L("Nothing sent yet.", "ยังไม่เคยส่ง")) +
          (st.error ? ' · <span class="neg">' + L("Last try failed: ", "ครั้งล่าสุดส่งไม่สำเร็จ: ") + esc(st.error) + "</span>" : "") + "</p>" +
        '<p class="muted small">' + L("A .zip with every record (no passwords). It is sent at the first visit to the site after each time above. Keep the mailbox private (PDPA) and turn on 2-step verification.",
          "ไฟล์ .zip ที่มีข้อมูลทั้งหมด (ไม่มีรหัสผ่าน) ระบบส่งเมื่อมีคนเปิดเว็บครั้งแรกหลังถึงเวลาแต่ละรอบ เก็บกล่องอีเมลนี้เป็นความลับ (PDPA) และเปิดการยืนยันตัวตน 2 ขั้นตอน") + "</p>";
      box.querySelector("[data-mailbk-form]").addEventListener("submit", function (ev) {
        ev.preventDefault();
        var f = ev.target, to = f.to.value.split(/[,;\s]+/).filter(Boolean);
        var body = { enabled: f.enabled.checked, to: to, every: +f.every.value, at: f.at.value };
        if (to.join(",").toLowerCase() !== (c.to || []).join(",").toLowerCase()) {
          var pw = prompt(L("You are changing where backups are sent. Type your password to confirm.", "กำลังเปลี่ยนอีเมลที่รับไฟล์สำรอง พิมพ์รหัสผ่านของคุณเพื่อยืนยัน"));
          if (!pw) return; body.password = pw;
        }
        A.api("POST", "backup/mail", body)
          .then(function () { A.toast(L("Saved", "บันทึกแล้ว")); mailBackupLoad(); }).catch(function (e) { A.toast(e.message, "err"); });
      });
    }).catch(function () { box.innerHTML = ""; });
  }
  function mailBackupSend() {
    A.api("POST", "backup/mail", { send: true }).then(function () {
      A.toast(L("Sending… (about half a minute)", "กำลังส่ง… (ประมาณครึ่งนาที)"));
      setTimeout(function () { mailBackupLoad(); A.api("GET", "backup/mail").then(function (c) { var s = c.state || {};
        A.toast(s.error ? L("Not sent: ", "ส่งไม่สำเร็จ: ") + s.error : L("Backup sent to ", "ส่งสำรองไปที่ ") + (c.to || []).join(", "), s.error ? "err" : ""); }); }, 15000);
    }).catch(function (e) { A.toast(e.message, "err"); });
  }

  /* r77.015: bank accounts for payment notices: add, edit, delete, choose the default (★) */
  /* r77.017: each account looks like a small bank card in the bank's own colour */
  /* r77.017: Thai banks with their colour and a short mark. Picked in the account form; an uploaded logo file wins.
     Older accounts have no code: the bank is recognised from its name when shown (nothing stored is changed). */
  A.BANK_LIST = [
    ["kbank", "ธนาคารกสิกรไทย", "Kasikornbank (KBank)", "K", "#138f2d", /kasikorn|kbank|กสิกร/],
    ["scb", "ธนาคารไทยพาณิชย์", "Siam Commercial Bank (SCB)", "SCB", "#4e2a84", /\bscb\b|siam commercial|ไทยพาณิชย์/],
    ["bbl", "ธนาคารกรุงเทพ", "Bangkok Bank (BBL)", "BBL", "#1e4598", /bangkok bank|\bbbl\b|ธนาคารกรุงเทพ/],
    ["ktb", "ธนาคารกรุงไทย", "Krungthai Bank (KTB)", "KTB", "#00a3e0", /krungthai|\bktb\b|กรุงไทย/],
    ["bay", "ธนาคารกรุงศรีอยุธยา", "Krungsri (Bank of Ayudhya)", "BAY", "#b8920a", /krungsri|ayudhya|\bbay\b|กรุงศรี/],
    ["ttb", "ธนาคารทหารไทยธนชาต", "TMBThanachart Bank (ttb)", "ttb", "#0a4bd6", /\btmb|\bttb\b|ทีเอ็มบี|ทหารไทย|ธนชาต/],
    ["gsb", "ธนาคารออมสิน", "Government Savings Bank (GSB)", "GSB", "#d6197f", /\bgsb\b|government savings|ออมสิน/],
    ["baac", "ธนาคารเพื่อการเกษตรและสหกรณ์การเกษตร (ธ.ก.ส.)", "BAAC", "ธกส", "#3f8f2a", /\bbaac\b|ธ\.ก\.ส|เพื่อการเกษตร/],
    ["ghb", "ธนาคารอาคารสงเคราะห์ (ธอส.)", "Government Housing Bank (GHB)", "GHB", "#e8641b", /\bghb\b|government housing|อาคารสงเคราะห์|ธอส/],
    ["uob", "ธนาคารยูโอบี", "UOB Thailand", "UOB", "#14317a", /\buob\b|ยูโอบี/],
    ["cimb", "ธนาคารซีไอเอ็มบี ไทย", "CIMB Thai", "CIMB", "#c8102e", /\bcimb\b|ซีไอเอ็มบี/],
    ["kkp", "ธนาคารเกียรตินาคินภัทร", "Kiatnakin Phatra Bank (KKP)", "KKP", "#5f4b8b", /\bkkp\b|kiatnakin|เกียรตินาคิน/],
    ["tisco", "ธนาคารทิสโก้", "TISCO Bank", "TISCO", "#12428c", /tisco|ทิสโก้/],
    ["lhb", "ธนาคารแลนด์ แอนด์ เฮ้าส์", "LH Bank", "LHB", "#4d6b57", /lh bank|land and houses|แลนด์ แอนด์ เฮ้าส์/],
    ["icbc", "ธนาคารไอซีบีซี (ไทย)", "ICBC (Thai)", "ICBC", "#b5121b", /icbc|ไอซีบีซี/],
    ["tcr", "ธนาคารไทยเครดิต", "Thai Credit Bank", "TCR", "#e5761e", /thai credit|ไทยเครดิต/],
    ["pp", "พร้อมเพย์", "PromptPay", "PP", "#1b3d6d", /promptpay|พร้อมเพย์/]
  ];
  A.bankInfo = function (b) {
    b = b || {};
    var i, code = b.code, t = [b.bank, b.bankEn].join(" ").toLowerCase();
    for (i = 0; i < A.BANK_LIST.length; i++) if (code && A.BANK_LIST[i][0] === code) return A.BANK_LIST[i];
    for (i = 0; i < A.BANK_LIST.length; i++) if (A.BANK_LIST[i][5].test(t)) return A.BANK_LIST[i];
    return null;
  };
  /* the logo as HTML: uploaded image, else the bank's mark in its colour, else ฿ */
  A.bankLogo = function (b, cls) {
    var k = A.bankInfo(b), c = "banklogo" + (cls ? " " + cls : "");
    if (b && b.logo && /^data:image\//.test(b.logo)) return '<span class="' + c + ' banklogo--img" aria-hidden="true"><img src="' + esc(b.logo) + '" alt=""></span>';
    return '<span class="' + c + '" aria-hidden="true" style="--bk:' + (k ? k[4] : "#475569") + '"><b' + (k && k[3].length > 3 ? ' class="is-long"' : "") + ">" + esc(k ? k[3] : "฿") + "</b></span>";
  };
  A.bankColor = function (b) { var k = A.bankInfo(b); return k ? k[4] : "#475569"; };
  function bankBox() {
    var list = A.banks();
    return '<section class="box bankbox" id="banks"><header><h2>🏦 ' + L("Bank accounts for payments", "บัญชีรับชำระเงิน") + '</h2><button class="btn btn--primary" data-act="bank-add">+ ' + L("Add account", "เพิ่มบัญชี") + "</button></header>" +
      '<p class="muted small">' + L("★ = default: ticked on every payment notice. When you open a notice you can tick other accounts too.", "★ = ค่าเริ่มต้น แสดงในใบแจ้งชำระทุกฉบับ ตอนเปิดใบแจ้งเลือกเพิ่มหรือเปลี่ยนบัญชีได้") + "</p>" +
      '<ul class="banklist">' + list.map(function (b) {
        var lab = A.bankLabel(b), parts = lab.split(" · ");
        return '<li class="bankc' + (b.def ? " is-def" : "") + '" style="--bk:' + A.bankColor(b) + '">' +
          '<div class="bankc__top">' + A.bankLogo(b, "bankc__logo") + '<div class="bankc__bank"><b>' + esc(parts[0]) + "</b>" + (parts[1] ? "<small>" + esc(parts.slice(1).join(" · ")) + "</small>" : "") + "</div>" +
          (b.def ? '<span class="bankc__def">★ ' + L("Default", "ค่าเริ่มต้น") + "</span>" : "") + "</div>" +
          '<div class="bankc__no"><span>' + esc(b.no) + '</span><button type="button" class="ibtn bankc__copy" data-act="bank-copy" data-no="' + esc(b.no) + '" title="' + esc(L("Copy number", "คัดลอกเลขบัญชี")) + '" aria-label="' + esc(L("Copy number", "คัดลอกเลขบัญชี")) + '">⧉</button></div>' +
          '<div class="bankc__name">' + esc(b.name) + "</div>" +
          '<div class="bankc__act">' + (b.def ? "" : '<button class="btn btn--sm btn--ghost" data-act="bank-def" data-id="' + esc(b.id) + '">★ ' + L("Make default", "ตั้งเป็นค่าเริ่มต้น") + "</button>") +
          '<span class="bankc__sp"></span><button class="btn btn--sm" data-act="bank-edit" data-id="' + esc(b.id) + '">' + L("Edit", "แก้ไข") + "</button>" +
          (list.length > 1 ? '<button class="btn btn--sm btn--danger" data-act="bank-del" data-id="' + esc(b.id) + '">' + L("Delete", "ลบ") + "</button>" : "") + "</div></li>";
      }).join("") + "</ul></section>";
  }
  /* r77.015: social media links shown as icons on the website (an icon appears once its link is filled in) */
  var NETS = [["facebook", "Facebook", "https://www.facebook.com/…"], ["instagram", "Instagram", "https://www.instagram.com/…"], ["tiktok", "TikTok", "https://www.tiktok.com/@…"]];
  function socialBox() {
    var so = (A.db.org || {}).social || {};
    return '<section class="box" id="social"><header><h2>📣 ' + L("Social media on the website", "โซเชียลมีเดียบนหน้าเว็บ") + '</h2><button class="btn" data-act="social-edit">' + L("Edit links", "แก้ไขลิงก์") + "</button></header>" +
      '<dl class="dl">' + NETS.map(function (n) { return "<dt>" + n[1] + "</dt><dd>" + (so[n[0]] ? '<a href="' + esc(so[n[0]]) + '" target="_blank" rel="noopener">' + esc(so[n[0]]) + "</a>" : '<span class="muted">' + L("no link yet — icon hidden", "ยังไม่มีลิงก์ — ยังไม่แสดงไอคอน") + "</span>") + "</dd>"; }).join("") + "</dl>" +
      '<p class="muted small">' + L("The icons sit in the website footer and menu. Each one appears as soon as its link is saved.", "ไอคอนอยู่ท้ายหน้าเว็บและในเมนู แต่ละไอคอนจะแสดงทันทีที่บันทึกลิงก์") + "</p></section>";
  }
  function editSocial() {
    var so = (A.db.org || {}).social || {};
    A.form({
      title: L("Social media links", "ลิงก์โซเชียลมีเดีย"),
      fields: NETS.map(function (n) { return { name: n[0], label: n[1], value: so[n[0]] || "", hint: n[2], full: true }; }),
      validate: function (v) { for (var i = 0; i < NETS.length; i++) { var u = (v[NETS[i][0]] || "").trim(); if (u && !/^https:\/\/[^\s"'<>]+$/.test(u)) return L("Links start with https://", "ลิงก์ต้องขึ้นต้นด้วย https://") + " (" + NETS[i][1] + ")"; } },
      onSave: function (v) {
        var out = {}; NETS.forEach(function (n) { var u = (v[n[0]] || "").trim(); if (u) out[n[0]] = u; });
        A.db.org.social = out; A.logAct("Updated social media links"); A.save(); A.toast(L("Saved", "บันทึกแล้ว")); A.route();
      }
    });
  }
  function saveBanks(list, msg) {
    if (!list.some(function (b) { return b.def; }) && list.length) list[0].def = true;
    A.db.org.banks = list; A.logAct(msg); A.save(); A.toast(L("Saved", "บันทึกแล้ว")); A.route();
  }
  function bankCopy() { return A.banks().map(function (b) { return Object.assign({}, b); }); }
  function editBank(id) {
    var list = bankCopy(), b = list.filter(function (x) { return x.id === id; })[0] || {};
    var cur = A.bankInfo(b), code = b.code || (cur ? cur[0] : "");
    function tiles() {
      return '<div class="bkpick" role="radiogroup" aria-label="' + esc(L("Choose the bank", "เลือกธนาคาร")) + '">' + A.BANK_LIST.map(function (k) {
        return '<button type="button" class="bkpick__b" role="radio" data-bk="' + k[0] + '" aria-checked="' + (k[0] === code) + '" title="' + esc(L(k[2], k[1])) + '">' +
          A.bankLogo({ code: k[0] }) + "<span>" + esc(L(k[2].replace(/\s*\(.*\)$/, ""), k[1].replace(/^ธนาคาร/, "").replace(/\s*\(.*\)$/, ""))) + "</span></button>";
      }).join("") + '<button type="button" class="bkpick__b" role="radio" data-bk="" aria-checked="' + (!code) + '">' + A.bankLogo({}) + "<span>" + L("Other", "อื่น ๆ") + "</span></button></div>";
    }
    A.form({
      title: id ? L("Edit bank account", "แก้ไขบัญชี") : L("Add bank account", "เพิ่มบัญชี"),
      intro: L("Pick the bank: its name and logo fill in for you. For a bank that is not listed choose Other and type the name.", "เลือกธนาคาร ระบบใส่ชื่อและโลโก้ให้ ถ้าไม่มีในรายการ เลือก อื่น ๆ แล้วพิมพ์ชื่อเอง"),
      fields: [
        { name: "bank", label: L("Bank (Thai)", "ธนาคาร"), value: b.bank || "", required: true, hint: L("e.g. ธนาคารกสิกรไทย", "เช่น ธนาคารกสิกรไทย") },
        { name: "bankEn", label: L("Bank (English)", "ธนาคาร (ภาษาอังกฤษ)"), value: b.bankEn || "" },
        { name: "branch", label: L("Branch (Thai)", "สาขา"), value: b.branch || "" },
        { name: "branchEn", label: L("Branch (English)", "สาขา (ภาษาอังกฤษ)"), value: b.branchEn || "" },
        { name: "name", label: L("Account name", "ชื่อบัญชี"), value: b.name || "", required: true },
        { name: "nameEn", label: L("Account name (English, optional)", "ชื่อบัญชี (ภาษาอังกฤษ ถ้ามี)"), value: b.nameEn || "" },
        { name: "no", label: L("Account no.", "เลขที่บัญชี"), value: b.no || "", required: true },
        { name: "def", label: L("Default account (★ on every notice)", "ตั้งเป็นบัญชีค่าเริ่มต้น (★ แสดงทุกใบแจ้ง)"), type: "checkbox", value: !!b.def, full: true },
        { name: "logo", label: L("Own logo file (optional)", "ไฟล์โลโก้ของธนาคาร (ไม่บังคับ)"), type: "image", value: b.logo || "", max: 192, more: true,
          hint: L("Square PNG works best. Used instead of the mark above.", "ใช้ไฟล์ PNG สี่เหลี่ยมจัตุรัสจะสวยที่สุด จะแสดงแทนโลโก้ด้านบน") }
      ],
      onReady: function (form) {
        var grid = form.querySelector(".mf-grid");
        var wrap = document.createElement("div"); wrap.className = "bkpick-wrap mf-full"; wrap.innerHTML = tiles();
        var prev = document.createElement("div"); prev.className = "bkprev mf-full";
        grid.insertBefore(prev, grid.firstChild);
        grid.insertBefore(wrap, prev);
        function show() {
          var v = { code: code, bank: form.elements.bank.value, bankEn: form.elements.bankEn.value, logo: form.elements.logo.value };
          prev.innerHTML = A.bankLogo(v, "bkprev__logo") + "<div><b>" + esc(L(v.bankEn || v.bank, v.bank) || L("Bank name", "ชื่อธนาคาร")) + "</b><small>" + esc(form.elements.no.value || "xxx-x-xxxxx-x") + "</small></div>";
        }
        wrap.addEventListener("click", function (e) {
          var t = e.target.closest("[data-bk]"); if (!t) return;
          code = t.getAttribute("data-bk");
          A.$$("[data-bk]", wrap).forEach(function (x) { x.setAttribute("aria-checked", String(x === t)); });
          var k = A.bankInfo({ code: code });
          if (k && k[0] === code) { form.elements.bank.value = k[1]; form.elements.bankEn.value = k[2]; form.elements.branch.focus(); }
          else { form.elements.bank.value = ""; form.elements.bankEn.value = ""; form.elements.bank.focus(); }
          show();
        });
        form.addEventListener("input", show);
        form.querySelector("[data-image-clear]").addEventListener("click", function () { setTimeout(show); });
        form.querySelector("[data-image-file]").addEventListener("change", function () { setTimeout(show, 400); setTimeout(show, 1200); });
        show();
      },
      validate: function (v) { if (!/\d{3}/.test(v.no || "")) return L("Check the account number.", "กรุณาตรวจเลขที่บัญชี"); },
      onSave: function (v) {
        if (v.def) list.forEach(function (x) { x.def = false; });
        v.code = code;
        if (!v.logo) delete v.logo;
        if (id) { delete b.logo; Object.assign(b, v); } else list.push(Object.assign({ id: "bk" + Date.now().toString(36) }, v));
        saveBanks(list, (id ? "Edited" : "Added") + " bank account " + v.no);
      }
    });
  }

  /* r77.014: one easy-to-find page for what goes on receipts and documents: the company's legal details and the signature */
  P.company = function () {
    var o = A.db.org, sg = A.db.signature, miss = [!o.address && L("address", "ที่อยู่"), !o.taxId && L("tax ID", "เลขประจำตัวผู้เสียภาษี")].filter(Boolean);
    var html = '<div class="co-grid">' +
      '<section class="box sigbox"><header><h2>✍️ ' + L("Signature on documents", "ลายเซ็นบนเอกสาร") + '</h2><button class="btn' + (sg ? "" : " btn--primary") + '" data-act="signature">' + (sg ? L("Change", "เปลี่ยน") : L("Create a signature", "สร้างลายเซ็น")) + "</button></header>" +
        (sg ? '<div class="sigbox__row"><img src="' + esc(sg.img) + '" alt=""><div><b>' + esc(sg.name || "") + "</b><br>" + esc(sg.title || "") + "</div></div>"
          : '<p class="muted">' + L("No signature yet: documents show an empty line. Make one from a name, sign on the screen, or use a photo.", "ยังไม่มีลายเซ็น เอกสารจะเป็นเส้นว่าง สร้างจากชื่อ เซ็นบนหน้าจอ หรือใช้รูปถ่ายลายเซ็นได้") + "</p>") +
        '<p class="muted small">' + L("Printed above the signing line on every receipt, report and timetable, next to the seal.", "แสดงเหนือเส้นลงนามบนใบเสร็จ รายงาน และตารางเรียนทุกฉบับ ข้างตราประทับ") + "</p></section>" +
      '<section class="box"><header><h2>🏢 ' + L("Company on receipts", "ข้อมูลบริษัทบนใบเสร็จ") + '</h2><button class="btn" data-act="org">' + L("Edit", "แก้ไข") + "</button></header>" +
        '<p class="muted small">' + L("All documents are issued and signed in the name of ", "เอกสารทุกฉบับออกและลงนามในนาม ") + "<b>" + esc(o.name || "DeepDistrict.si") + "</b>" +
          L(" · company name on receipts: ", " · ชื่อบริษัทบนใบเสร็จ: ") + "<b>" + (o.receiptCompany !== false ? L("shown", "แสดง") : L("hidden", "ไม่แสดง")) + "</b></p>" +
        '<dl class="dl"><dt>' + L("Operated by", "ดำเนินการโดย") + "</dt><dd><b>" + esc(o.legalName || A.LEGAL_TH) + "</b>" + (o.legalNameEn ? "<br>" + esc(o.legalNameEn) : "") + (o.branch ? " · " + esc(o.branch) : "") + "</dd>" +
        "<dt>" + L("Brand", "แบรนด์") + "</dt><dd>" + esc(o.name) + "</dd><dt>" + L("Address", "ที่อยู่") + "</dt><dd>" + (esc(o.address) || '<span class="neg">' + L("not set", "ยังไม่ได้ใส่") + "</span>") + "</dd>" +
        "<dt>" + L("Tax ID", "เลขประจำตัวผู้เสียภาษี") + "</dt><dd>" + (esc(o.taxId) || '<span class="neg">' + L("not set", "ยังไม่ได้ใส่") + "</span>") + "</dd></dl>" +
        (miss.length ? '<p class="note">⚠ ' + L("A receipt from a company should show its registered address and 13-digit tax ID. Add: ", "ใบเสร็จของบริษัทควรมีที่อยู่ตามที่จดทะเบียนและเลขประจำตัวผู้เสียภาษี 13 หลัก กรุณาเพิ่ม: ") + miss.join(", ") + "</p>" : "") + "</section>" +
      bankBox() + socialBox() + "</div>";
    return { title: L("Company, receipts & signature", "บริษัท ใบเสร็จ และลายเซ็น"), html: html };
  };
  P.settings = function () {
    var o = A.db.org, used = 0;
    used = JSON.stringify(A.db).length;
    var html =
      '<section class="box"><header><h2>' + L("My account", "บัญชีของฉัน") + "</h2></header><p>" + esc(A.me.name) + " · " + esc(A.me.email) + " · " + esc(A.roleName(A.me.role)) + '</p><button class="btn" data-act="my-password">' + L("Change my password", "เปลี่ยนรหัสผ่าน") + '</button> <button class="btn" data-pdpa="mine">🔒 ' + L("Download my data", "ดาวน์โหลดข้อมูลของฉัน") + "</button>" +
        '<p class="muted" style="margin:8px 0 0">' + L("Everything DeepDistrict keeps about you" + (A.me.role === "parent" ? " and your children" : "") + " (PDPA), in one file on this device.", "ข้อมูลทั้งหมดที่ DeepDistrict เก็บเกี่ยวกับคุณ" + (A.me.role === "parent" ? "และบุตรหลาน" : "") + " (PDPA) เป็นไฟล์เดียวในเครื่องนี้") + "</p></section>" +
      '<section class="box"><header><h2>' + L("Notifications & app", "การแจ้งเตือนและแอป") + '</h2></header><p class="muted">' + L("Choose what you are told about and how (in the app, email, LINE).", "เลือกเรื่องที่ต้องการรับแจ้งและช่องทาง (ในระบบ อีเมล LINE)") +
        (A.db.me && A.db.me.lineLinked ? " · LINE ✓" : "") + '</p><div class="btnrow"><a class="btn" href="#/inbox?tab=prefs">' + L("My notifications", "การแจ้งเตือนของฉัน") + "</a>" +
        (A.isAdmin() ? '<a class="btn" href="#/notify">' + L("Notifications & LINE (admin)", "ตั้งค่าแจ้งเตือนและ LINE (ผู้ดูแล)") + "</a>" : "") +
        (A.isAdmin() ? '<a class="btn" href="#/access">' + ico("lock") + " " + L("Menu & permissions", "เมนูและสิทธิ์การใช้งาน") + "</a>" : "") +
        '<button class="btn" type="button" data-act="install" hidden>' + L("Install the app", "ติดตั้งแอป") + "</button></div><p class=\"note\" data-ios-tip hidden></p></section>" +
      (A.isAdmin() ? '<p class="co-link"><a class="btn" href="#/company">✍️ ' + L("Company, receipts & signature", "บริษัท ใบเสร็จ และลายเซ็น") + " →</a></p>" : "") +
      (A.isAdmin() ? '<section class="box sigbox"><header><h2>✍️ ' + L("Signature on documents", "ลายเซ็นบนเอกสาร") + '</h2><button class="btn' + (A.db.signature ? "" : " btn--primary") + '" data-act="signature">' + (A.db.signature ? L("Change", "เปลี่ยน") : L("Create a signature", "สร้างลายเซ็น")) + "</button></header>" +
        (A.db.signature ? '<div class="sigbox__row"><img src="' + esc(A.db.signature.img) + '" alt=""><div><b>' + esc(A.db.signature.name || "") + "</b><br>" + esc(A.db.signature.title || "") + '<br><small class="muted">' + L("On every report, receipt and schedule, above the line next to the seal.", "แสดงบนรายงาน ใบเสร็จ และตารางเรียนทุกฉบับ เหนือเส้นลงนามข้างตราประทับ") + "</small></div></div>"
          : '<p class="muted">' + L("No signature yet: documents show an empty line. Make one from your name, sign on the screen, or use a photo of your signature.", "ยังไม่มีลายเซ็น เอกสารจะเป็นเส้นว่าง สร้างจากชื่อ เซ็นบนหน้าจอ หรือใช้รูปถ่ายลายเซ็นจริงได้") + "</p>") + "</section>" : "") +
      (A.isAdmin() ? '<section class="box"><header><h2>' + L("Organisation & rules", "ข้อมูลองค์กรและกติกา") + '</h2><button class="btn" data-act="org">' + L("Edit", "แก้ไข") + "</button></header>" +
        '<dl class="dl"><dt>' + L("Name", "ชื่อ") + "</dt><dd>" + esc(o.name) + "</dd><dt>" + L("Address", "ที่อยู่") + "</dt><dd>" + esc(o.address) + "</dd><dt>" + L("Email / phone", "อีเมล / โทร") + "</dt><dd>" + esc([o.email, o.phone].filter(Boolean).join(" · ")) + "</dd><dt>" + L("Tax ID", "เลขประจำตัวผู้เสียภาษี") + "</dt><dd>" + esc(o.taxId || "–") + "</dd>" +
        "<dt>" + L("Default rate", "ราคามาตรฐาน") + "</dt><dd>" + A.money(o.rate) + " / " + L("h", "ชม.") + "</dd><dt>" + L("Low-hours alert", "แจ้งเตือนชั่วโมงใกล้หมด") + "</dt><dd>≤ " + A.hrs(o.lowHours) + "</dd><dt>" + L("No-show uses hours", "ขาดเรียนนับชั่วโมง") + "</dt><dd>" + (o.noShowCounts ? L("Yes", "ใช่") : L("No", "ไม่")) + "</dd><dt>" + L("Who approves requests", "ผู้อนุมัติคำขอ") + "</dt><dd>" + (o.teachersApprove ? L("Admins and teachers", "ผู้ดูแลระบบและครู") : L("Admins only", "เฉพาะผู้ดูแลระบบ")) + "</dd><dt>" + L("How to pay", "ช่องทางชำระเงิน") + "</dt><dd>" + esc(o.paymentInfo || "–") + "</dd></dl></section>" +
        '<section class="box"><header><h2>' + L("Email", "อีเมล") + '</h2><button class="btn" data-act="smtp">' + L("Set up", "ตั้งค่า") + '</button></header><p class="muted" data-smtp-status>' + L("Checking…", "กำลังตรวจสอบ…") + "</p></section>" +
        (A.ownerBox ? A.ownerBox() : "") +
        (A.pdpaBox ? A.pdpaBox() : "") +
        '<section class="box"><header><h2>' + L("Cookie consent records (PDPA)", "บันทึกความยินยอมคุกกี้ (PDPA)") + '</h2><button class="btn" data-act="consent-log">' + L("Download CSV", "ดาวน์โหลด CSV") + "</button></header>" +
        '<p class="muted" data-consent-count>' + L("Every Accept / Reject / Save on the public website is recorded here as proof of consent: a random reference, the time, the policy version and the choices. No names, emails or IP addresses. Kept permanently.", "ทุกครั้งที่ผู้เข้าชมกดยอมรับ ปฏิเสธ หรือบันทึกตัวเลือกบนเว็บไซต์ จะถูกบันทึกไว้ที่นี่เป็นหลักฐานความยินยอม ได้แก่ รหัสอ้างอิงแบบสุ่ม เวลา ฉบับนโยบาย และตัวเลือก โดยไม่มีชื่อ อีเมล หรือ IP เก็บไว้ถาวร") + "</p></section>" +
        '<section class="box"><header><h2>' + L("Backup & restore", "สำรองและกู้คืนข้อมูล") + "</h2></header>" +
        '<p class="note">' + L("Data is stored on the DeepDistrict server in one database file (server/data/deepdistrict.db). Nothing is ever deleted: archiving hides a record but keeps it, and every earlier version of every record is kept in the database archive for good. The server also copies the database every day to server/data/backups (the last 30 days plus the 1st of every month). Export a backup file regularly as well and keep it somewhere safe.", "ข้อมูลเก็บบนเซิร์ฟเวอร์ DeepDistrict ในไฟล์ฐานข้อมูลเดียว (server/data/deepdistrict.db) ระบบไม่ลบข้อมูลใด ๆ การย้ายไปที่เก็บถาวรเพียงซ่อนรายการแต่ยังเก็บไว้ และทุกเวอร์ชันก่อนหน้าของทุกรายการถูกเก็บในฐานข้อมูลถาวร เซิร์ฟเวอร์ยังคัดลอกฐานข้อมูลทุกวันไว้ที่ server/data/backups (30 วันล่าสุด และสำเนาวันที่ 1 ของทุกเดือน) ควรส่งออกไฟล์สำรองเป็นประจำและเก็บไว้ในที่ปลอดภัยด้วย") + "</p>" +
        '<div class="btnrow"><button class="btn btn--primary" data-act="backup">⬇ ' + L("Download backup (.json)", "ดาวน์โหลดไฟล์สำรอง (.json)") + '</button><a class="btn" href="../api/rawdata/xlsx" download>📊 ' + L("Excel file (.xlsx)", "ไฟล์ Excel (.xlsx)") + '</a><a class="btn" href="#/rawdata?v=backups">☁ ' + L("Automatic backups & upload", "สำรองและอัปโหลดอัตโนมัติ") + '</a><label class="btn">' + "⬆ " + L("Restore from a backup file…", "กู้คืนจากไฟล์สำรอง…") + '<input type="file" accept=".json,.zip,application/json,application/zip" data-import hidden></label>' +
        '<p class="muted small">' + L("Restore shows what is in the file and asks before changing anything; a safety copy of the current data is made first. Keep backup files private — they hold learners' personal data.", "การกู้คืนจะแสดงข้อมูลในไฟล์และถามก่อนเปลี่ยนแปลงใด ๆ ระบบจะทำสำเนาความปลอดภัยของข้อมูลปัจจุบันก่อนเสมอ เก็บไฟล์สำรองเป็นความลับ เพราะมีข้อมูลส่วนบุคคลของนักเรียน") + "</p>" +
        "</div></section>" +
        '<section class="box mailbk" id="mail-backup"><header><h2>📧 ' + L("Backup by email", "สำรองข้อมูลส่งทางอีเมล") + '</h2><div class="btnrow"><label class="btn">⬆ ' + L("Import a backup from email (.zip)", "นำเข้าไฟล์สำรองจากอีเมล (.zip)") + '<input type="file" accept=".zip,.json,application/zip,application/json" data-import hidden></label><button class="btn" data-act="mailbk-send">' + L("Send a backup now", "ส่งสำรองตอนนี้") + "</button></div></header>" +
        '<div data-mailbk><p class="muted">' + L("Loading…", "กำลังโหลด…") + "</p></div></section>" +
        '<section class="box"><header><h2>' + L("Removing data", "การลบข้อมูล") + '</h2><a class="btn btn--primary" href="#/data">' + L("Open Data: remove & restore", "เปิด จัดการข้อมูล (ลบ / กู้คืน)") + "</a></header>" +
        '<p class="muted">' + L("Real data is never removed from the everyday screens. Only an admin can remove a record, here in the system menu — and it can be restored.", "ข้อมูลจริงลบจากหน้าจอทั่วไปไม่ได้ เฉพาะผู้ดูแลระบบเท่านั้นที่ลบได้ ผ่านเมนูระบบนี้ และกู้คืนได้") + "</p></section>" +
        '<section class="box"><header><h2>' + L("Activity log", "บันทึกการใช้งาน") + "</h2></header>" + (A.db.log.length ? '<ul class="list list--log">' + A.db.log.slice(0, 60).map(function (l) { return "<li><span>" + esc(l.text) + '</span><span class="muted">' + esc(l.by) + " · " + esc(new Date(l.at).toLocaleString(A.lang === "th" ? "th-TH" : "en-GB")) + "</span></li>"; }).join("") + "</ul>" : A.empty("No activity yet.", "ยังไม่มีความเคลื่อนไหว")) + "</section>"
      : '<p class="muted">' + L("Organisation settings and backups are managed by an admin.", "การตั้งค่าองค์กรและการสำรองข้อมูลจัดการโดยผู้ดูแลระบบ") + "</p>");
    return { title: L("Settings", "ตั้งค่า"), html: html, after: function () {
      if ($("[data-mailbk]")) mailBackupLoad();
      var el = $("[data-smtp-status]"); if (!el) return;
      A.api("GET", "smtp").then(function (c) {
        el.textContent = c.configured ? L("Documents are sent from ", "ส่งเอกสารจาก ") + (c.sender || c.user) + " (" + c.host + ")" : L("Not set up: emailing a document downloads it and opens your mail app instead.", "ยังไม่ได้ตั้งค่า: เมื่อกดส่งอีเมล ระบบจะดาวน์โหลดไฟล์และเปิดแอปอีเมลแทน");
      }).catch(function () {});
    } };
  };
  function editOrg() {
    var o = A.db.org;
    A.form({
      title: L("Organisation & rules", "ข้อมูลองค์กรและกติกา"),
      fields: [
        { name: "name", label: L("Brand / centre name", "ชื่อแบรนด์ / ศูนย์"), value: o.name, required: true },
        { name: "legalName", label: L("Company legal name (Thai)", "ชื่อนิติบุคคล (ตามหนังสือรับรอง)"), value: o.legalName || A.LEGAL_TH, required: true, hint: L("Documents are issued in the name of the brand; the company appears only on receipts (option below)", "เอกสารทุกฉบับออกในนามแบรนด์ ชื่อบริษัทแสดงเฉพาะบนใบเสร็จ (ตัวเลือกด้านล่าง)") },
        { name: "receiptCompany", label: L("Show the company name and tax ID on receipts", "แสดงชื่อบริษัทและเลขผู้เสียภาษีบนใบเสร็จรับเงิน"), type: "checkbox", value: o.receiptCompany !== false, full: true },
        { name: "legalNameEn", label: L("Company legal name (English)", "ชื่อนิติบุคคล (ภาษาอังกฤษ)"), value: o.legalNameEn || "", hint: L("Exactly as registered, e.g. … Co., Ltd.", "ตามที่จดทะเบียน เช่น … Co., Ltd.") },
        { name: "branch", label: L("Office (e.g. Head office)", "สำนักงาน (เช่น สำนักงานใหญ่)"), value: o.branch || "" },
        { name: "email", label: L("Email", "อีเมล"), value: o.email },
        { name: "phone", label: L("Phone", "โทรศัพท์"), value: o.phone },
        { name: "taxId", label: L("Tax ID", "เลขประจำตัวผู้เสียภาษี"), value: o.taxId },
        { name: "address", label: L("Address", "ที่อยู่"), type: "textarea", value: o.address, full: true },
        { name: "currency", label: L("Currency", "สกุลเงิน"), value: o.currency, required: true },
        { name: "rate", label: L("Default rate per hour", "ราคามาตรฐานต่อชั่วโมง"), type: "number", step: "1", min: 0, value: o.rate, required: true },
        { name: "lowHours", label: L("Alert when hours left ≤", "แจ้งเตือนเมื่อชั่วโมงคงเหลือ ≤"), type: "number", step: "0.5", min: 0, value: o.lowHours, required: true },
        { name: "noShowCounts", label: L("A no-show uses the lesson's hours", "ขาดเรียนโดยไม่แจ้ง ให้นับชั่วโมง"), type: "checkbox", value: o.noShowCounts, full: true },
        { name: "autoComplete", label: L("When a scheduled lesson has ended and nobody updated it, record it as a regular lesson (done) automatically", "คาบที่ถึงเวลาแล้วแต่ครูไม่ได้บันทึก ให้ระบบบันทึกว่า เรียนแล้ว (เรียนตามปกติ) โดยอัตโนมัติ"), type: "checkbox", value: o.autoComplete !== false, full: true },
        { name: "teachersApprove", label: L("Teachers may also approve change requests (otherwise admins only)", "ให้ครูอนุมัติคำขอเปลี่ยนแปลงได้ด้วย (ปกติเฉพาะผู้ดูแลระบบ)"), type: "checkbox", value: o.teachersApprove, full: true },
        { name: "paymentInfo", label: L("How to pay (shown on fee notices)", "ช่องทางชำระเงิน (แสดงในใบแจ้งค่าเรียน)"), type: "textarea", value: o.paymentInfo, full: true, hint: L("e.g. bank, account name and number, PromptPay ID", "เช่น ธนาคาร ชื่อบัญชี เลขที่บัญชี พร้อมเพย์") }
      ],
      onSave: function (v) { Object.assign(A.db.org, v); A.logAct("Updated organisation settings"); A.save(); A.toast(L("Saved", "บันทึกแล้ว")); A.route(); }
    });
  }
  function changePassword() {
    A.form({
      title: L("Change my password", "เปลี่ยนรหัสผ่าน"),
      fields: [
        { name: "old", label: L("Current password", "รหัสผ่านปัจจุบัน"), type: "password", required: true, autocomplete: "current-password" },
        { name: "pw", label: L("New password", "รหัสผ่านใหม่"), type: "password", required: true, autocomplete: "new-password" },
        { name: "pw2", label: L("Repeat new password", "ยืนยันรหัสผ่านใหม่"), type: "password", required: true, autocomplete: "new-password" }
      ],
      validate: function (v) { if (v.pw.length < 8) return L("At least 8 characters.", "อย่างน้อย 8 ตัวอักษร"); if (v.pw !== v.pw2) return L("Passwords do not match.", "รหัสผ่านไม่ตรงกัน"); },
      onSave: function (v) {
        return A.api("POST", "password", { old: v.old, new: v.pw }).then(function () { A.toast(L("Password changed", "เปลี่ยนรหัสผ่านแล้ว")); })
          .catch(function (e) { A.toast(e.message, "err"); return false; });
      }
    });
  }

  // everyday pages shown first for each role; everything else sits under "More menus"
  var MAIN = { admin: ["dashboard", "people", "enrolments", "calendar", "lessonsum", "payments", "requests", "history", "aitest"],   // the everyday jobs only; the rest is under "More menus"
    teacher: ["dashboard", "calendar", "people", "sessions", "history", "requests", "tests", "aitest", "live", "marking", "settings"],
    student: ["home", "calendar", "tests", "requests", "inbox", "reports", "settings"], parent: ["home", "calendar", "requests", "inbox", "reports", "settings"] };
  function badgeOf(id) {
    return id === "dashboard" ? (A.db.held || []).length + (A.db.alertsOpen || 0) : id === "requests" ? A.pendingRequests().length : id === "signups" ? A.db.signupsPending || 0 : id === "line" ? A.db.lineToMatch || 0 : id === "linekit" ? A.db.enquiriesNew || 0 : id === "linechat" ? A.db.lineChatUnread || 0 : id === "inbox" ? A.db.inboxUnread || 0 : 0;
  }
  /* r77.018: update the red numbers in the menu without redrawing the page (LINE chat read, new staff alerts) */
  A.updateNavBadges = function () {
    $$("#side a[data-nav]").forEach(function (a) {
      var id = a.getAttribute("data-nav"), n = badgeOf(id), b = a.querySelector(".nav-badge");
      if (a.classList.contains("nav-tile") && id === "dashboard") return;
      if (n && !b) { b = document.createElement("b"); b.className = "nav-badge"; if (id === "inbox") b.setAttribute("data-unread", ""); a.appendChild(b); }
      if (b) { if (n) b.textContent = n; else b.remove(); }
    });
    $$("details.nav-cat").forEach(function (d) { var c = d.querySelector(".nav-cat__n"), sum = 0; $$(".nav-badge", d).forEach(function (x) { sum += +x.textContent || 0; }); if (c) { c.hidden = d.open || !sum; c.textContent = sum; } });
  };
  function navLink(n) {
          if (!A.canOpen(n[0])) {
            if (!A.showLocked() || !A.isStaff()) return "";   // students and parents see only the pages they can open
            return '<a href="#/locked?p=' + n[0] + '" data-nav="locked-' + n[0] + '" class="is-locked" title="' + esc(L("Needs: ", "ต้องเป็น: ") + A.needs(n[0])) + '">' + ico(n[4] || n[0]) + "<span>" + L(n[1], n[2]) + "</span>" + '<i class="nav-lock">' + ico("lock") + "</i></a>";
          }
          var badge = badgeOf(n[0]);
          return '<a href="#/' + n[0] + '" data-nav="' + n[0] + '" title="' + esc(L(n[1], n[2])) + '">' + ico(n[4] || n[0]) + "<span>" + L(n[1], n[2]) + "</span>" + (badge ? '<b class="nav-badge"' + (n[0] === "inbox" ? " data-unread" : "") + ">" + badge + "</b>" : "") + "</a>";
  }

  /* staff menu: clear categories in the order of the day's work (display only — permissions stay in access.py) */
  var CATS = [   // r77.006: LINE right under Home; one group open at a time (the one you are in) so the menu stays short
    ["start", "", "", "", ["dashboard", "search"], true],
    ["comms", "💬", "LINE & customers", "LINE และลูกค้า", ["linechat", "line", "linekit", "notify", "linetest"], true, "#06a54a", "Chat, forms, who is connected", "แชท ใบสมัคร ผู้ที่เชื่อมแล้ว"],
    ["today", "📅", "Today's work", "งานวันนี้", ["calendar", "lessonsum", "sessions", "requests"], false, "#2563eb", "Lessons, log, requests", "คาบเรียน บันทึก คำขอ"],
    ["people", "👪", "Students & courses", "นักเรียนและคอร์ส", ["people", "signups", "enrolments", "history", "courses"], false, "#7c3aed", "People, enrolments, course list", "รายชื่อ การลงทะเบียน รายวิชา"],
    ["money", "💳", "Money & documents", "การเงินและเอกสาร", ["payments", "reports", "company"], false, "#d97706", "Payments, reports, bank, signature", "รับชำระ รายงาน บัญชีธนาคาร ลายเซ็น"],
    ["tests", "📝", "Tests & online classes", "ข้อสอบและเรียนออนไลน์", ["tests", "bank", "sets", "aitest", "live", "marking", "docs"], false, "#0d9488", "Exams, question bank, live class", "ข้อสอบ คลังข้อสอบ ห้องเรียนสด"],
    ["web", "🌐", "Website", "เว็บไซต์", ["content", "blog", "popups", "ai"], false, "#db2777", "Pages, articles, pop-ups", "หน้าเว็บ บทความ ป๊อปอัป"],
    ["system", "⚙️", "Settings & data", "ตั้งค่าและข้อมูล", ["settings", "inbox", "data", "rawdata", "updates"], false, "#475569", "Account, backup, updates", "บัญชี สำรองข้อมูล อัปเดต"]
  ];

  function catOf(p) { var c = CATS.filter(function (x) { return x[4].indexOf(p) !== -1; })[0]; return c || CATS[CATS.length - 1]; }
  A.navCat = function (p) { var c = catOf(p); return c[2] ? L(c[2], c[3]) : ""; };
  function catState() { try { return JSON.parse(localStorage.getItem("dd-nav-cats") || "{}"); } catch (e) { return {}; } }
  /* sidebar helpers (r72): pinned pages, recently opened, menu search, compact icons */
  function ls(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var PIN_DEFAULT = { admin: ["calendar", "people", "payments", "linechat"], teacher: ["calendar", "sessions", "people"] };
  function pins() { return ls("dd-nav-pins-" + A.me.role, PIN_DEFAULT[A.me.role] || ["dashboard"]).filter(function (id) { return NAV.some(function (n) { return n[0] === id; }) && A.canOpen(id); }); }
  function navItem(n) {           // a link with a star to pin it (staff menu)
    var a = navLink(n); if (!a || !A.canOpen(n[0])) return a;
    var on = pins().indexOf(n[0]) !== -1;
    return '<div class="nav-item">' + a + '<button type="button" class="nav-pin' + (on ? " is-on" : "") + '" data-pin="' + n[0] + '" title="' + esc(on ? L("Unpin", "เลิกปักหมุด") : L("Pin to the top", "ปักหมุดไว้ด้านบน")) + '" aria-label="pin">' + (on ? "★" : "☆") + "</button></div>";
  }
  function recentHtml() {
    var r = ls("dd-nav-recent", []).filter(function (id) { return A.canOpen(id) && NAV.some(function (n) { return n[0] === id; }); }).slice(0, 4);
    return r.length ? '<p class="nav-mini-h">🕘 ' + L("Recently opened", "เปิดล่าสุด") + '</p><div class="nav-recent">' + r.map(function (id) {
      var n = NAV.filter(function (x) { return x[0] === id; })[0]; return '<a href="#/' + id + '" title="' + esc(L(n[1], n[2])) + '">' + ico(n[4] || n[0]) + "<span>" + esc(L(n[1], n[2])) + "</span></a>";
    }).join("") + "</div>" : "";
  }
  function noteRecent(name) {
    if (!NAV.some(function (n) { return n[0] === name; }) || name === "dashboard") return;
    var r = ls("dd-nav-recent", []).filter(function (x) { return x !== name; }); r.unshift(name); lsSet("dd-nav-recent", r.slice(0, 6));
    var box = $("[data-nav-recent]"); if (box) box.innerHTML = recentHtml();
  }
  function staffNav() {
    var seen = {}, st = catState(), pl = pins();
    /* r77.017: shortcuts are square tiles (they look different from the list, so nothing seems listed twice) */
    var tiles = pl.filter(function (id) { return id !== "dashboard" && id !== "search"; }).slice(0, 6);
    var top = '<div class="nav-find"><input type="search" data-navq placeholder="' + esc(L("Find a menu…", "ค้นหาเมนู…")) + '" aria-label="' + esc(L("Find a menu", "ค้นหาเมนู")) + '"><kbd>Ctrl K</kbd></div>' +
      '<p class="nav-none" data-navnone hidden>' + L("No menu with that name", "ไม่พบเมนูนี้") + "</p>" +
      (tiles.length ? '<div class="nav-tiles" aria-label="' + esc(L("Shortcuts", "ทางลัด")) + '">' + tiles.map(function (id) {
        var n = NAV.filter(function (x) { return x[0] === id; })[0], c = catOf(id);
        var b = badgeOf(id);
        return '<a class="nav-tile" href="#/' + id + '" data-nav="' + id + '" style="--gc:' + (c[6] || "var(--accent)") + '" title="' + esc(L(n[1], n[2])) + '">' + ico(n[4] || n[0]) + "<span>" + esc(L(n[1], n[2])) + "</span>" + (b ? '<b class="nav-badge">' + b + "</b>" : "") + "</a>";
      }).join("") + "</div>" : "");
    CATS.forEach(function (c) { c[4].forEach(function (id) { seen[id] = 1; }); });
    var extra = NAV.filter(function (n) { return !seen[n[0]] && n[3] !== "learner"; }).map(function (n) { return n[0]; });
    /* r77.014: every section open and visible: quiet headings, no colour blocks, nothing hidden behind a click.
       Pinned pages also stay in their own section, so a page is always where you expect it. */
    var cats = CATS.map(function (c, i) {
      var ids = c[4].concat(i === CATS.length - 1 ? extra : []);
      var links = ids.map(function (id) { var n = NAV.filter(function (x) { return x[0] === id; })[0]; return n && A.canOpen(id) ? navItem(n) : ""; }).join("");
      if (!links) return "";
      if (!c[2]) return '<div class="nav-sec3 nav-sec3--start">' + links + "</div>";
      return '<div class="nav-sec3 nav-grp" data-sec3="' + c[0] + '" style="--gc:' + c[6] + '"><p class="nav-h3"><span class="nav-grp__ic" aria-hidden="true">' + c[1] + '</span><span class="nav-grp__t">' + esc(L(c[2], c[3])) +
        '<small>' + esc(L(c[7], c[8])) + "</small></span></p>" + links + "</div>";
    }).join("");
    return top + '<div data-navcats>' + cats + "</div>";
  }
  // menu search: type to filter, Enter opens the first match; Ctrl+K or / jumps here
  document.addEventListener("input", function (e) {
    if (!e.target.matches || !e.target.matches("[data-navq]")) return;
    var q = e.target.value.trim().toLowerCase(), any = false, side = $("#side");
    side.classList.toggle("is-finding", !!q);
    $$("[data-navcats] .nav-item, .nav-pins .nav-item", side).forEach(function (it) {
      var a = it.querySelector("a"), hit = !q || it.textContent.toLowerCase().indexOf(q) !== -1 || (a && (a.getAttribute("href") || "").toLowerCase().indexOf(q) !== -1);
      it.hidden = !hit; if (hit && q) any = true;
    });
    $$(".nav-sec3", side).forEach(function (sec) { sec.hidden = !!q && !sec.querySelector(".nav-item:not([hidden])"); });
    $$("details.nav-cat", side).forEach(function (d) {
      if (q) { if (!d.hasAttribute("data-was")) d.setAttribute("data-was", d.open ? "1" : "0"); d.open = !!d.querySelector(".nav-item:not([hidden])"); d.hidden = !d.open; }
      else { d.hidden = false; if (d.hasAttribute("data-was")) { d.open = d.getAttribute("data-was") === "1"; d.removeAttribute("data-was"); } }
    });
    $("[data-navnone]", side).hidden = !q || any;
  });
  document.addEventListener("keydown", function (e) {
    if (e.target.matches && e.target.matches("[data-navq]")) {
      if (e.key === "Enter") {
        var a = $$("#side .nav-item:not([hidden]) a").filter(function (x) { return x.offsetParent; })[0];
        if (a) { location.hash = a.getAttribute("href"); e.target.value = ""; e.target.dispatchEvent(new Event("input", { bubbles: true })); e.target.blur(); }
      } else if (e.key === "Escape") { e.target.value = ""; e.target.dispatchEvent(new Event("input", { bubbles: true })); e.target.blur(); }
      return;
    }
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || "") || e.target.isContentEditable;
    if (((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === "k") || (e.key === "/" && !typing)) {
      var f = $("[data-navq]"); if (!f) return; e.preventDefault();
      if (window.matchMedia("(max-width: 900px)").matches) document.body.classList.add("nav-open");
      document.body.classList.remove("nav-mini"); f.focus();
    }
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-pin]");
    if (b) {
      e.preventDefault(); e.stopPropagation();
      var id = b.getAttribute("data-pin"), pl = pins(), i = pl.indexOf(id);
      if (i === -1) pl.push(id); else pl.splice(i, 1);
      lsSet("dd-nav-pins-" + A.me.role, pl); A._navRole = null; A.route();
      A.toast(i === -1 ? L("Pinned to the top", "ปักหมุดไว้ด้านบนแล้ว") : L("Unpinned", "เลิกปักหมุดแล้ว"));
      return;
    }
    if (e.target.closest && e.target.closest("[data-navmini]")) { var on = !document.body.classList.contains("nav-mini"); document.body.classList.toggle("nav-mini", on); lsSet("dd-nav-mini", on); }
  }, true);
  document.addEventListener("toggle", function (e) {
    var d = e.target; if (!d.classList || !d.classList.contains("nav-cat") || !d.getAttribute("data-cat")) return;
    if (d.open && !$("#side").classList.contains("is-finding")) $$("details.nav-cat[data-cat]").forEach(function (o) { if (o !== d && o.open) o.open = false; });   // one group open at a time
    var n = d.querySelector(".nav-cat__n"), sum = 0; $$(".nav-badge", d).forEach(function (b) { sum += +b.textContent || 0; });
    if (n) { n.hidden = d.open || !sum; n.textContent = sum; }
  }, true);

  function navLinks(ids) { return ids.map(function (id) { return NAV.filter(function (n) { return n[0] === id; })[0]; }).filter(Boolean).map(navLink).join(""); }
  function navGroupHtml(g, skip) {
    var links = NAV.filter(function (n) { return A.navGroup(n[0]) === g[0] && skip.indexOf(n[0]) === -1 && !(n[0] === "home" && A.isStaff()); }).map(navLink).join("");
    return links ? '<div class="nav-sec" data-sec="' + g[0] + '"><p class="nav-group">' + L(g[1], g[2]) + "</p>" + links + "</div>" : "";
  }

  /* home: find a student as you type */
  document.addEventListener("input", function (ev) {
    var t = ev.target; if (!t.matches || !t.matches("[data-findstu]")) return;
    var q = t.value.trim().toLowerCase(), box = t.parentNode.querySelector("[data-findlist]");
    if (!q) { box.innerHTML = ""; return; }
    var hits = A.people("student").filter(function (u) { return (u.name + " " + (u.nick || "") + " " + (u.school || "")).toLowerCase().indexOf(q) !== -1; }).slice(0, 8);
    box.innerHTML = hits.length ? hits.map(function (u) {
      var now = A.db.enrolments.filter(function (e) { return e.studentId === u.id && !A.isFinished(e); });
      return '<a href="#/student/' + u.id + '"><b>' + esc(u.name) + "</b>" + (u.nick ? " (" + esc(u.nick) + ")" : "") + '<span class="muted">' + (now.length ? esc(now.map(function (e) { return e.courseCode; }).join(" · ")) : L("no course in progress", "ไม่มีคอร์สที่กำลังเรียน")) + "</span></a>";
    }).join("") : '<p class="muted">' + L("No student with that name.", "ไม่พบนักเรียนชื่อนี้") + "</p>";
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" && ev.target.matches && ev.target.matches("[data-findstu]")) { var a = ev.target.parentNode.querySelector("[data-findlist] a"); if (a) location.hash = a.getAttribute("href"); }
  });

  /* ------------------------------------------------------------ shell & router */
  document.addEventListener("toggle", function (e) { if (e.target.classList && e.target.classList.contains("nav-more")) { try { localStorage.setItem("dd-nav-more", e.target.open ? "1" : "0"); } catch (x) {} } }, true);
  function shell() {
    root.innerHTML =
      '<aside class="side" id="side"><div class="side__head"><a class="side__brand" href="#/dashboard"><img src="../assets/images/brand/logo-mark.png" alt=""><span>DeepDistrict<small>' + L("Back office", "ระบบหลังบ้าน") + "</small>" + (A.appVersion ? '<em class="side__ver">v' + esc(A.appVersion) + " <b>beta</b></em>" : "") + "</span></a>" +
      (A.isStaff() ? '<button type="button" class="ibtn side__mini" data-navmini title="' + esc(L("Icons only / full menu", "ย่อเหลือไอคอน / ขยายเมนู")) + '" aria-label="' + esc(L("Collapse the menu", "ย่อเมนู")) + '">⇤</button>' : "") + "</div><nav>" +
      (A.isStaff() ? staffNav() : '<p class="nav-group nav-group--main">' + L("Everyday", "งานประจำวัน") + "</p>" + navLinks((MAIN[A.me.role] || []), true)) +
      (A.isStaff() ? "" : function () {
        var rest = NAV_GROUPS.map(function (g) { return navGroupHtml(g, (MAIN[A.me.role] || [])); }).join("");
        if (!rest) return "";
        var open = (function () { try { return localStorage.getItem("dd-nav-more") === "1"; } catch (e) { return false; } })();
        return '<details class="nav-more"' + (open ? " open" : "") + '><summary>' + L("More menus", "เมนูเพิ่มเติม") + '<small>' + esc(NAV_GROUPS.filter(function (g) { return navGroupHtml(g, (MAIN[A.me.role] || [])); }).map(function (g) { return L(g[1], g[2]); }).join(" · ")) + "</small></summary>" + rest + "</details>";
      }()) +
      '</nav><div class="side__foot"><button class="btn btn--sm" type="button" data-act="install" hidden>' + L("Install the app", "ติดตั้งแอป") + '</button><a href="../index.html" target="_blank" rel="noopener">← ' + L("Public website", "เว็บไซต์หลัก") + "</a></div></aside>" +
      '<div class="main"><header class="top"><button class="ibtn menu" type="button" data-act="menu" aria-label="Menu">☰</button><div class="top__where"><p class="crumb" id="page-crumb"></p><h1 id="page-title"></h1></div><div class="top__act" id="page-actions"></div>' +
      '<div class="top__tools"><div class="seg"><button type="button" data-lang="th"' + (A.lang === "th" ? ' aria-pressed="true"' : "") + '>TH</button><button type="button" data-lang="en"' + (A.lang === "en" ? ' aria-pressed="true"' : "") + ">EN</button></div>" +
      '<details class="look"><summary class="ibtn" aria-label="' + L("Look: light, dark and colours", "หน้าตา: สว่าง มืด และสี") + '" title="' + L("Look", "หน้าตา") + '"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg></summary>' +
      '<div class="look__pop"><p class="look__h">' + L("Light or dark", "สว่างหรือมืด") + '</p><div class="seg"><button type="button" data-act="theme-light">' + L("Light", "สว่าง") + '</button><button type="button" data-act="theme-dark">' + L("Dark", "มืด") + '</button><button type="button" data-act="theme-auto">' + L("Auto", "ตามเครื่อง") + "</button></div>" +
      '<p class="look__h">' + L("Style", "สไตล์") + "</p>" + A.lookPick() + '<p class="look__h">' + L("Colours", "ชุดสี") + "</p>" + A.palPick() + '<p class="look__note">' + L("Only on this device, only for you.", "ใช้เฉพาะเครื่องนี้ เฉพาะคุณ") + "</p></div></details>" +
      '<a class="ibtn bell" href="#/inbox" aria-label="' + L("Notifications", "การแจ้งเตือน") + '">' + ico("bell") + '<b data-bell' + (A.db.inboxUnread ? "" : " hidden") + ">" + (A.db.inboxUnread || "") + "</b></a>" +
      '<span class="sync" id="sync" aria-live="polite"></span><span class="me" title="' + esc(A.me.email) + '">' + esc(A.me.nick || A.me.name.split(" ")[0]) + " · " + esc(A.roleName(A.me.role)) + "</span>" +
      '<button class="btn btn--sm" type="button" data-act="logout">' + L("Sign out", "ออกจากระบบ") + "</button></div></header>" +
      '<main id="view" tabindex="-1"></main></div>' +
      // phones: the most used pages as a bottom tab bar, the rest stay in the ☰ menu
      '<nav class="tabbar" aria-label="' + L("Main", "เมนูหลัก") + '">' + [[A.isStaff() ? "dashboard" : "home", "Home", "หน้าหลัก", "dashboard"], ["calendar", "Calendar", "ปฏิทิน", "calendar"], ["requests", "Requests", "คำขอ", "sessions"], ["inbox", "Alerts", "แจ้งเตือน", "bell"]].map(function (n) {
        return '<a href="#/' + n[0] + '" data-nav="' + n[0] + '">' + ico(n[3]) + "<span>" + L(n[1], n[2]) + "</span></a>";
      }).join("") + '<button type="button" data-act="menu">' + ico("more") + "<span>" + L("More", "เพิ่มเติม") + "</span></button></nav>";
  }

  A.route = function (to) {
    if (to) { location.hash = "#/" + to; return; }
    if (!A.me) return;
    if (!$("#view") || !A._navRole || A._navRole !== A.me.role) { root.innerHTML = ""; A._navRole = A.me.role; }
    if (!$("#view")) { shell(); if (A.isStaff()) document.body.classList.toggle("nav-mini", !!ls("dd-nav-mini", false)); }
    var h = location.hash.replace(/^#\/?/, "") || (A.isStaff() ? "dashboard" : "home");
    var parts = h.split("?"), path = parts[0].split("/"), q = new URLSearchParams(parts[1] || "");
    var staffOnly = ["dashboard", "enrolments", "enrolment", "sessions", "people", "payments", "courses", "search", "popups", "content", "bank", "marking", "blog", "ai", "docs", "sets", "aitest", "live"];
    var name = path[0];
    if (A.isStaff() && name === "home") name = "dashboard";
    if (name === "access" && !A.isAdmin()) name = A.isStaff() ? "dashboard" : "home";
    if (name !== "locked" && P[name] && !A.canOpen(name)) { q = new URLSearchParams("p=" + name); name = "locked"; }
    if (!A.isStaff() && staffOnly.indexOf(name) !== -1) name = "home";    // safety net: learners never get staff pages
    var page = P[name] || (A.isStaff() ? P.dashboard : P.home);
    if (A.isStaff() && P[name]) noteRecent(name);
    var out = page(q, path[1]);
    $("#page-title").textContent = out.title;
    (function () {   // where am I: section › page (sub-pages show their parent page too)
      var parent = { enrolment: "enrolments", student: "people", person: "people" }[name] || name;
      var main = (MAIN[A.me.role] || []).indexOf(parent) !== -1;
      var g = NAV_GROUPS.filter(function (x) { return x[0] === A.navGroup(parent); })[0];
      var sec = A.isStaff() ? A.navCat(parent) : main ? L("Everyday", "งานประจำวัน") : g ? L("More menus", "เมนูเพิ่มเติม") + " › " + L(g[1], g[2]) : "";
      var crumb = $("#page-crumb");
      if (crumb) crumb.innerHTML = sec ? esc(sec) + (parent !== name && P[parent] ? ' › <a href="#/' + parent + '">' + esc(A.navLabel(parent)) + "</a>" : "") : "";
    })();
    $("#page-actions").innerHTML = out.actions || "";
    $("#view").innerHTML = out.html;
    document.title = out.title + " · DeepDistrict " + L("Back office", "ระบบหลังบ้าน");
    $$("[data-nav]").forEach(function (a) { a.classList.toggle("is-on", a.getAttribute("data-nav") === name || (name === "enrolment" && a.getAttribute("data-nav") === "enrolments")); });
    var parentNav = { enrolment: "enrolments", student: "people", person: "people" }[name];
    if (parentNav) $$('[data-nav="' + parentNav + '"]').forEach(function (a) { a.classList.add("is-on"); });
    $$("[data-nav]").forEach(function (a) { if (a.classList.contains("is-on")) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    $$(".nav-sec").forEach(function (sec) { sec.classList.toggle("is-here", !!sec.querySelector("a.is-on")); });
    var onMore = $(".nav-more a.is-on"); if (onMore) onMore.closest("details").open = true;   // the page you are on is never hidden
    var onCat = $$(".nav-cat a.is-on").filter(function (x) { return !x.closest(".nav-pins"); })[0], here = onCat && onCat.closest("details.nav-cat[data-cat]");
    $$("details.nav-cat[data-cat]").forEach(function (d) { d.open = here ? d === here : d.getAttribute("data-cat") === "comms"; });
    $$("details.nav-cat").forEach(function (d) { var n = d.querySelector(".nav-cat__n"), sum = 0; $$(".nav-badge", d).forEach(function (b) { sum += +b.textContent || 0; }); if (n) { n.hidden = d.open || !sum; n.textContent = sum; } });
    document.body.classList.remove("nav-open");
    if (out.after) out.after();
  };

  /* ------------------------------------------------------------ global events */
  document.addEventListener("click", function (ev) {
    if (!A.me) return;
    A.touch();
    var t = ev.target, b;
    if ((b = t.closest("[data-lang]"))) { A.setLang(b.getAttribute("data-lang")); root.innerHTML = ""; A.route(); return; }
    if ((b = t.closest("[data-undo]"))) {               // an automatically recorded lesson did not really happen
      ev.stopPropagation();
      var u = A.byId("sessions", b.getAttribute("data-undo"));
      if (u && confirm(L("Mark this lesson as NOT learned? It goes back to scheduled (you can then move it, cancel it or mark a no-show) and the system will not record it automatically again.",
        "เปลี่ยนคาบนี้เป็น ยังไม่ได้เรียน ใช่ไหม? คาบจะกลับเป็นสถานะนัดเรียน (จากนั้นเลื่อน ยกเลิก หรือบันทึกขาดเรียนได้) และระบบจะไม่บันทึกคาบนี้อัตโนมัติอีก"))) {
        if (u.topic === "เรียนตามปกติ (บันทึกอัตโนมัติ) · Regular lesson (recorded automatically)") u.topic = "";
        Object.assign(u, { status: "scheduled", autoDone: false, autoOff: true });
        A.logAct("Lesson " + u.date + " marked as not learned (was recorded automatically)");
        A.save().then(function () { A.toast(L("Updated", "อัปเดตแล้ว")); A.route(); });
      }
      return;
    }
    if ((b = t.closest("[data-done]"))) {
      ev.stopPropagation();
      var s = A.byId("sessions", b.getAttribute("data-done"));
      return A.logLesson ? A.logLesson(s) : (A.editSession(s, null), setTimeout(function () { var f = $("dialog.modal form"); if (f) f.elements.status.value = "done"; }, 0));
    }
    if ((b = t.closest("[data-act]"))) {
      var act = b.getAttribute("data-act"), enrId = b.getAttribute("data-enr");
      if (act === "menu") document.body.classList.toggle("nav-open");
      else if (act === "theme") A.applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
      else if (act === "theme-light" || act === "theme-dark" || act === "theme-auto") A.applyTheme(act === "theme-auto" ? "" : act.slice(6));
      else if (act === "logout") { A.logout().then(A.boot); }
      else if (act === "new-person") A.editPerson(null, b.getAttribute("data-role"));
      else if (act === "edit-person") A.editPerson(A.byId("users", b.getAttribute("data-id")));
      else if (act === "renew") A.renewEnrolment(enrId);
      else if (act === "new-enrolment") location.hash = "#/enrol" + (b.getAttribute("data-student") ? "?student=" + b.getAttribute("data-student") : "");
      else if (act === "edit-enrolment") A.editEnrolment(A.byId("enrolments", enrId));
      else if (act === "change-start") A.planTimetable(A.byId("enrolments", enrId));
      else if (act === "edit-timetable") A.planTimetable(A.byId("enrolments", enrId));
      else if (act === "fit-package") A.planTimetable(A.byId("enrolments", enrId), { fit: true });
      else if (act === "lesson-plus" || act === "lesson-minus") A.quickLesson(A.byId("enrolments", enrId), act === "lesson-plus" ? 1 : -1);
      else if (act === "plan-days" || act === "plan-off" || act === "plan-from" || act === "plan-past") A.planTimetable(A.byId("enrolments", enrId), { focus: act.slice(5) });
      else if (act === "plan-single") A.editTimetable(A.byId("enrolments", enrId));
      else if (act === "fit-all") A.fitAll(A.visibleEnrolments().filter(function (x) { return A.fitIssue(x) && A.canEditEnrolment(x); }));
      else if (act === "close-course") {
        var ce = A.byId("enrolments", enrId);
        if (ce && confirm(L("Close this course? Its status becomes Completed. Lessons and payments stay exactly as they are.", "ปิดคอร์สนี้ใช่ไหม? สถานะจะเป็น \"จบแล้ว\" คาบเรียนและการชำระเงินคงเดิมทุกอย่าง"))) {
          ce.status = "completed"; A.logAct("Closed course " + A.enrolmentLabel(ce)); A.save().then(function () { A.route(); });
        }
      }
      else if (act === "remove-enrolment") A.askRemoveEnrolment(A.byId("enrolments", enrId));
      else if (act === "new-session") A.editSession(null, enrId ? { enrolmentId: enrId } : null);
      else if (act === "series") A.scheduleSeries(A.byId("enrolments", enrId));
      else if (act === "new-payment") A.editPayment(null, enrId ? { enrolmentId: enrId } : null);
      else if (act === "new-course") editCourse(null);
      else if (act === "org") editOrg();
      else if (act === "mailbk-send") mailBackupSend();
      else if (act === "social-edit") editSocial();
      else if (act === "bank-add") editBank("");
      else if (act === "bank-edit") editBank(b.getAttribute("data-id"));
      else if (act === "bank-copy") { var no = b.getAttribute("data-no") || ""; (navigator.clipboard ? navigator.clipboard.writeText(no) : Promise.reject()).then(function () { A.toast(L("Copied ", "คัดลอกแล้ว ") + no); }, function () { window.prompt(L("Copy the number", "คัดลอกเลขบัญชี"), no); }); }
      else if (act === "bank-def") { var bl = bankCopy(), bid = b.getAttribute("data-id"); bl.forEach(function (x) { x.def = x.id === bid; }); saveBanks(bl, "Default bank account changed"); }
      else if (act === "bank-del") {
        var dl = bankCopy(), did = b.getAttribute("data-id"), gone = dl.filter(function (x) { return x.id === did; })[0];
        if (gone && confirm(L("Delete this account from payment notices?\n", "ลบบัญชีนี้ออกจากใบแจ้งชำระ?\n") + A.bankLabel(gone) + " " + gone.no)) saveBanks(dl.filter(function (x) { return x.id !== did; }), "Deleted bank account " + gone.no);
      }
      else if (act === "signature") A.signatureDialog();
      else if (act === "my-password") changePassword();
      else if (act === "backup") { A.api("GET", "backup").then(function (d) { A.download("deepdistrict-backup-" + A.today() + ".json", JSON.stringify(d, null, 2), "application/json"); }).catch(function (e) { A.toast(e.message, "err"); }); }
      else if (act === "acc-save") A.saveAccess();
      else if (act === "demo") { if (confirm(L("Add the 5 example learners (with parents, enrolments, payments and lessons, tagged 'Example')? Existing data is kept.", "เพิ่มข้อมูลตัวอย่างนักเรียน 5 คน (พร้อมผู้ปกครอง การลงทะเบียน การชำระเงิน และคาบเรียน มีป้าย 'ตัวอย่าง')? ข้อมูลเดิมยังอยู่ครบ"))) A.api("POST", "example/seed", {}).then(function (d) { A.toast(d.added ? L(d.added + " example records added", "เพิ่มข้อมูลตัวอย่าง " + d.added + " รายการ") : L("The example data is already there (archived records can be restored below).", "มีข้อมูลตัวอย่างอยู่แล้ว (รายการที่เก็บถาวรกู้คืนได้ด้านล่าง)")); return A.load().then(function () { A.route("dashboard"); }); }).catch(function (e) { A.toast(e.message, "err"); }); }
      else if (act === "archive-load") A.loadArchive();
      else if (act === "void-payment") {
        // a payment recorded by mistake (e.g. not paid yet): taken out of use with a reason — archived, restorable in Data
        var vp = A.byId("payments", b.getAttribute("data-id")), ve = vp && A.byId("enrolments", vp.enrolmentId);
        if (!vp || !A.isAdmin()) return;
        A.form({
          title: L("Cancel this payment", "ยกเลิกรายการชำระเงิน") + " · " + (vp.ref || "") + " · " + A.money(vp.amount),
          intro: esc(ve ? A.enrolmentLabel(ve) : "") + " · " + esc(A.fmtDate(vp.date)),
          submit: L("Cancel payment", "ยกเลิกรายการนี้"),
          fields: [{ name: "reason", label: L("Reason", "เหตุผล"), value: L("Recorded by mistake — not paid yet", "บันทึกผิด — ยังไม่ได้ชำระ"), required: true, full: true }],
          onReady: function (form) {
            var hint = document.createElement("p"); hint.className = "mf-diff mf-full";
            hint.textContent = L("The payment is archived (not deleted) and can be restored in More menus → Data. The balance goes back up by " + A.money(vp.amount) + ".",
              "รายการจะถูกเก็บถาวร (ไม่ได้ลบ) กู้คืนได้ที่ เมนูเพิ่มเติม → จัดการข้อมูล · ยอดค้างชำระจะเพิ่มขึ้น " + A.money(vp.amount));
            form.querySelector(".mf-grid").appendChild(hint);
          },
          onSave: function (v) {
            vp.voidReason = v.reason; vp.voidedAt = new Date().toISOString(); vp.voidedBy = A.me.id;
            return A.save().then(function () {
              A.remove("payments", vp.id);
              A.logAct("Cancelled payment " + (vp.ref || vp.id) + " (" + vp.amount + ") · " + v.reason);
              return A.save();
            }).then(function () { A.toast(L("Payment cancelled — the balance is due again", "ยกเลิกรายการชำระแล้ว — ยอดกลับเป็นค้างชำระ")); A.route(); });
          }
        });
      }
      else if (act === "remove-rec") {
        var rc = b.getAttribute("data-col"), rid = b.getAttribute("data-id"), rr = A.byId(rc, rid);
        var cascade = rc === "users" ? A.db.enrolments.filter(function (x) { return x.studentId === rid; }).length : rc === "enrolments" ? A.sessionsOf(rid).length : 0;
        if (rr && confirm(L("Take this record out of use? It is archived (with " + cascade + " linked item(s)) and can be restored from this page.", "นำรายการนี้ออกจากระบบใช่ไหม? รายการจะถูกเก็บถาวร (รวมรายการที่เกี่ยวข้อง " + cascade + " รายการ) และกู้คืนได้จากหน้านี้"))) {
          if (rc === "users") A.removePerson(rr); else if (rc === "enrolments") A.deleteEnrolment(rid); else { A.remove(rc, rid); A.logAct("Removed (archived) " + rc + " " + rid); }
          A.save().then(function () { A.toast(L("Archived", "เก็บถาวรแล้ว")); A.route(); });
        }
      }
      else if (act === "archive-purge") {
        if (prompt(L("Remove this archived record for good? Type DELETE to confirm.", "ลบรายการนี้ออกถาวรใช่ไหม? พิมพ์คำว่า ลบ เพื่อยืนยัน")) === L("DELETE", "ลบ"))
          A.api("POST", "archive/purge", { col: b.getAttribute("data-col"), id: b.getAttribute("data-id") }).then(function () { A.toast(L("Removed for good", "ลบถาวรแล้ว")); A.loadArchive(); }).catch(function (e) { A.toast(e.message, "err"); });
      }
      else if (act === "import-batch") {
        if (confirm(L("Import these records? Records that already exist are left as they are.", "นำเข้ารายการเหล่านี้ใช่ไหม? รายการที่มีอยู่แล้วจะไม่ถูกแก้ไข")))
          A.api("POST", "import/batch", { id: b.getAttribute("data-id") }).then(function (d) {
            var a = d.added || {};
            A.toast(L("Imported: ", "นำเข้าแล้ว: ") + Object.keys(a).map(function (k) { return a[k] + " " + k; }).join(", "));
            return A.load().then(function () { A.route(); });
          }).catch(function (e) { A.toast(e.message, "err"); });
      }
      else if (act === "archive-purge-examples") {
        if (prompt(L("Remove every archived example record for good? Type DELETE to confirm.", "ลบข้อมูลตัวอย่างที่เก็บถาวรทั้งหมดออกถาวรใช่ไหม? พิมพ์คำว่า ลบ เพื่อยืนยัน")) === L("DELETE", "ลบ"))
          A.api("POST", "archive/purge", { examples: true }).then(function (d) { A.toast(L(d.removed + " removed for good", "ลบถาวรแล้ว " + d.removed + " รายการ")); A.loadArchive(); }).catch(function (e) { A.toast(e.message, "err"); });
      }
      else if (act === "example-remove") {
        if (confirm(L("Remove all example data (people, enrolments, lessons, payments and requests tagged Example)? Your real data is not touched.", "ลบข้อมูลตัวอย่างทั้งหมด (บุคคล การลงทะเบียน คาบเรียน การชำระเงิน และคำขอที่มีป้าย ตัวอย่าง) ใช่ไหม? ข้อมูลจริงจะไม่ถูกแตะต้อง")))
          A.api("POST", "example/remove", {}).then(function (d) { A.toast(L(d.removed + " example records removed", "ลบข้อมูลตัวอย่าง " + d.removed + " รายการแล้ว")); return A.load().then(function () { A.route(); }); }).catch(function (e) { A.toast(e.message, "err"); });
      }
      else if (act === "archive-restore") A.api("POST", "archive/restore", { col: b.getAttribute("data-col"), id: b.getAttribute("data-id") }).then(function () { A.toast(L("Restored", "กู้คืนแล้ว")); return A.load().then(function () { A.route(); setTimeout(A.loadArchive, 50); }); }).catch(function (e) { A.toast(e.message, "err"); });
      else if (act === "consent-log") {
        A.api("GET", "consent-log").then(function (d) {
          var rows = [["reference", "chosen_at", "received_at", "policy_version", "preferences", "analytics", "marketing", "page"]].concat(d.items.map(function (r) {
            var c = JSON.parse(r.choices || "{}"); return [r.ref, r.at, r.received, r.version, c.preferences ? "yes" : "no", c.analytics ? "yes" : "no", c.marketing ? "yes" : "no", r.page || ""];
          }));
          A.download("cookie-consent-log-" + A.today() + ".csv", "\ufeff" + rows.map(function (r) { return r.map(function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; }).join(","); }).join("\r\n"), "text/csv");
          A.toast(L(d.count + " consent records", "บันทึกความยินยอม " + d.count + " รายการ"));
        }).catch(function (e) { A.toast(e.message, "err"); });
      }
      else if (act === "invite") inviteLink(b.getAttribute("data-id"));
      else if (act === "export-sessions") exportSessions();
      else if (act === "export-payments") exportPayments();
      else if (act === "edit-payment") { var pm = b.closest("details"); if (pm) pm.open = false; A.editPayment(A.byId("payments", b.getAttribute("data-id"))); }
      else if (A.onAct) A.onAct(act, b, ev);
      return;
    }
    if (t.closest(".pcourse") || t.closest("[data-person] a[href]") || t.closest(".scard__more > summary, .pmorec > summary")) return;   // a course, phone or report link in the people list does its own thing
    if (t.closest(".pmore, .eact")) return;                 // r77.014: the ⋯ menu and row buttons do not open the row
    if ((b = t.closest("[data-person]"))) {
      var pu = A.byId("users", b.getAttribute("data-person"));
      if (pu && pu.role === "student" && A.isStaff()) { location.hash = "#/student/" + pu.id; return; }   // a learner opens their full timetable
      return A.editPerson(pu);
    }
    if ((b = t.closest("[data-enrolment]"))) { location.hash = "#/enrolment/" + b.getAttribute("data-enrolment"); return; }
    if ((b = t.closest("[data-session]"))) return A.editSession(A.byId("sessions", b.getAttribute("data-session")));
    if ((b = t.closest("[data-payment]"))) return A.editPayment(A.byId("payments", b.getAttribute("data-payment")));
    if ((b = t.closest("[data-course-code]"))) return editCourse(b.getAttribute("data-course-code"));
  });
  document.addEventListener("change", function (ev) {
    var f = ev.target.closest("[data-filters]");
    if (f) {
      var name = (location.hash.replace(/^#\/?/, "").split("?")[0]) || "dashboard", q = new URLSearchParams();
      $$("select, input", f).forEach(function (i) { if (i.value) q.set(i.name, i.value); });
      location.hash = "#/" + name + (q.toString() ? "?" + q : "");
    }
    if (ev.target.matches("[data-import]")) {
      var file = ev.target.files[0], input = ev.target; if (!file) return;
      input.value = "";
      A.readBackupFile(file).then(function (txt) {
        var data;
        try { data = JSON.parse(txt); } catch (x) { data = null; }
        if (!data || data.v !== 1 || !Array.isArray(data.users)) { A.toast(L("This is not a DeepDistrict backup file (.json, or the .zip sent by email).", "ไฟล์นี้ไม่ใช่ไฟล์สำรองของ DeepDistrict (.json หรือ .zip ที่ได้ทางอีเมล)"), "err"); return; }
        function n(list, f) { return (list || []).filter(function (x) { return !x.example && (!f || f(x)); }).length; }
        var rows = [
          [L("Learners", "นักเรียน"), function (d) { return n(d.users, function (u) { return u.role === "student"; }); }],
          [L("Parents", "ผู้ปกครอง"), function (d) { return n(d.users, function (u) { return u.role === "parent"; }); }],
          [L("Staff", "เจ้าหน้าที่"), function (d) { return n(d.users, function (u) { return u.role === "admin" || u.role === "teacher"; }); }],
          [L("Enrolments", "การลงทะเบียน"), function (d) { return n(d.enrolments); }],
          [L("Lessons", "คาบเรียน"), function (d) { return n(d.sessions); }],
          [L("Payments", "การชำระเงิน"), function (d) { return n(d.payments); }],
          [L("Requests", "คำขอ"), function (d) { return n(d.requests); }]];
        var when = data.exportedAt ? new Date(data.exportedAt).toLocaleString(A.lang === "th" ? "th-TH" : "en-GB") : "?";
        var html = '<p>' + L("File", "ไฟล์") + ": <b>" + esc(file.name) + "</b> · " + L("made", "สร้างเมื่อ") + " " + esc(when) + "</p>" +
          '<table class="table"><thead><tr><th></th><th>' + L("Now", "ตอนนี้") + "</th><th>" + L("In the file", "ในไฟล์") + "</th></tr></thead><tbody>" +
          rows.map(function (r) { var a = r[1](A.db), b = r[1](data); return "<tr><td>" + r[0] + "</td><td>" + a + "</td><td" + (b < a ? ' style="color:var(--err);font-weight:700"' : "") + ">" + b + "</td></tr>"; }).join("") + "</tbody></table>" +
          '<p class="note note--warn">' + L("Everything in the back office will be replaced by the file. Changes made after the file was made will no longer show (they stay in the archive and in the automatic safety copy made just before). Everyone else is signed out.", "ข้อมูลทั้งหมดในระบบหลังบ้านจะถูกแทนที่ด้วยไฟล์นี้ สิ่งที่แก้ไขหลังจากวันที่ของไฟล์จะไม่แสดงอีก (ยังเก็บอยู่ในที่เก็บถาวร และในสำเนาความปลอดภัยที่ระบบทำให้อัตโนมัติก่อนกู้คืน) ผู้ใช้คนอื่นจะถูกออกจากระบบ") + "</p>" +
          (data.credentials ? "" : '<p class="note">' + L("This copy has no passwords (a copy sent by email): everyone keeps the password they use now. A person missing from the current data signs in with “Forgot password”.", "ไฟล์นี้ไม่มีรหัสผ่าน (สำเนาที่ส่งทางอีเมล) ทุกคนใช้รหัสผ่านเดิมได้ตามปกติ ถ้าเป็นผู้ใช้ที่ไม่มีในระบบตอนนี้ ให้ใช้ “ลืมรหัสผ่าน”") + "</p>") +
          '<p><a class="btn btn--sm" href="../api/backup" download>⬇ ' + L("Download the current data first", "ดาวน์โหลดข้อมูลปัจจุบันเก็บไว้ก่อน") + "</a></p>";
        return A.confirmCard(L("Restore from a backup file?", "กู้คืนจากไฟล์สำรอง?"), html, L("Restore this file", "กู้คืนไฟล์นี้"), L("Cancel", "ยกเลิก")).then(function (ok) {
          if (!ok) return;
          var word = L("RESTORE", "กู้คืน");
          if ((prompt(L("Type RESTORE to replace all current data with this file.", "พิมพ์คำว่า กู้คืน เพื่อแทนที่ข้อมูลทั้งหมดด้วยไฟล์นี้")) || "").trim().toUpperCase() !== word.toUpperCase()) { A.toast(L("Not restored — nothing was changed.", "ไม่ได้กู้คืน — ข้อมูลไม่มีการเปลี่ยนแปลง")); return; }
          A.toast(L("Restoring… please wait", "กำลังกู้คืน… กรุณารอสักครู่"));
          return A.api("POST", "restore", data).then(function (r) {
            A.toast(L("Backup restored. Safety copy of the data before: ", "กู้คืนข้อมูลแล้ว สำเนาข้อมูลก่อนกู้คืน: ") + (r.safety || ""));
            return A.load();
          }).then(function () { root.innerHTML = ""; A.route(); });
        });
      }).catch(function (e) { A.toast(L("Could not restore: ", "กู้คืนไม่สำเร็จ: ") + e.message, "err"); });
    }
  });
  var searchTimer;
  document.addEventListener("input", function (ev) {
    if (!ev.target.matches("[data-search]")) return;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () {
      var parts = location.hash.replace(/^#\/?/, "").split("?"), q = new URLSearchParams(parts[1] || "");
      if (ev.target.value) q.set("q", ev.target.value); else q.delete("q");
      history.replaceState(null, "", "#/" + parts[0] + (q.toString() ? "?" + q : ""));
      A.route();
      var s = $("[data-search]"); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
    }, 250);
  });
  window.addEventListener("hashchange", function () { if (/^#\/reset\?t=/.test(location.hash)) return A.boot(); A.route(); refresh(); });   // also fetch fresh data when moving between pages
  ["keydown", "pointerdown"].forEach(function (e) { document.addEventListener(e, A.touch, { passive: true }); });
  setInterval(function () { if (A.me && Date.now() - (A.lastActive || 0) > A.IDLE_MS) { A.logout().then(A.boot); A.toast(L("Signed out after 30 minutes of inactivity.", "ออกจากระบบอัตโนมัติหลังไม่มีการใช้งาน 30 นาที")); } }, 60000);

  function exportSessions() {
    var rows = [["date", "start", "hours", "status", "student", "course", "teacher", "mode", "topic", "notes"]];
    (A._sessionsList || []).forEach(function (s) { var e = A.byId("enrolments", s.enrolmentId); rows.push([s.date, s.start, s.hours, s.status, A.userName(e.studentId), e.courseCode, A.userName(s.teacherId), s.mode, s.topic, s.notes]); });
    A.download("lessons-" + A.today() + ".csv", A.csv(rows), "text/csv;charset=utf-8");
  }
  function exportPayments() {
    var rows = [["date", "amount", "currency", "method", "reference", "student", "course", "note"]];
    (A._paymentsList || []).forEach(function (p) { var e = A.byId("enrolments", p.enrolmentId) || {}; rows.push([p.date, p.amount, A.db.org.currency, p.method, p.ref, A.userName(e.studentId), e.courseCode, p.note]); });
    A.download("payments-" + A.today() + ".csv", A.csv(rows), "text/csv;charset=utf-8");
  }

  /* the program version, read from this page's own script links (?v=6.5r28) — shown so anyone can see which version runs */
  A.appVersion = (function () { var sc = document.querySelector('script[src*="js/app.js?v="]'); var m = sc && /v=([0-9.]+)r(\d+(?:\.\d+)?)/.exec(sc.getAttribute("src")); return m ? m[1] + " r" + m[2] : ""; })();
  A.verLabel = A.appVersion ? "v" + A.appVersion + " beta" : "";

  /* LINE Official Account (assets/js/config.js → contact.lineUrl): shown on the sign-in and sign-up screens */
  function lineContact() {
    var c = (window.DD_CONFIG || {}).contact || {}, url = String(c.lineUrl || "");
    if (!/^https:\/\/(lin\.ee|line\.me)\//.test(url)) return "";
    return '<div class="auth__line"><img class="auth__lineqr" src="../assets/images/brand/line-qr.png" width="120" height="120" alt="' + esc(L("LINE QR code — scan to contact DeepDistrict", "QR โค้ด LINE — สแกนเพื่อติดต่อ DeepDistrict")) + '">' +
      '<div><p class="muted small">' + L("Questions? Scan the QR code with your phone, or", "มีคำถาม? สแกน QR โค้ดด้วยมือถือ หรือ") + "</p>" +
      '<a class="btn btn--line" href="' + esc(url) + '" target="_blank" rel="noopener">' + L("Chat with us on LINE", "แชทกับเราทาง LINE") + "</a></div></div>";
  }

  /* ------------------------------------------------------------ sign-in / first-run setup */
  function authScreen(mode, msg) {
    var setup = mode === "setup", offline = mode === "offline";
    root.innerHTML = '<div class="auth"><form class="auth__box" data-auth>' +
      '<img src="../assets/images/brand/logo-horizontal.png?v=601" class="on-light" alt="DeepDistrict"><img src="../assets/images/brand/logo-horizontal-white.png?v=601" class="on-dark" alt="DeepDistrict">' +
      "<h1>" + (offline ? L("Start the DeepDistrict server", "กรุณาเปิดเซิร์ฟเวอร์ DeepDistrict") : setup ? L("Set up the back office", "ตั้งค่าระบบหลังบ้าน") : L("Sign in", "เข้าสู่ระบบ")) + "</h1>" +
      (offline ? '<p class="muted">' + L("The back office needs its server. On this computer run start.sh (Mac/Linux) or start.bat (Windows), then open", "ระบบหลังบ้านต้องใช้เซิร์ฟเวอร์ บนเครื่องนี้ให้รัน start.sh (Mac/Linux) หรือ start.bat (Windows) แล้วเปิด") + ' <a href="http://localhost:8000/admin/">http://localhost:8000/admin/</a></p><pre class="cmd">python3 server/app.py</pre><button class="btn btn--primary" type="button" data-retry>' + L("Try again", "ลองอีกครั้ง") + "</button>" :
      (setup ? '<div class="alert">' + L("<b>This copy of DeepDistrict has no data yet.</b> If DeepDistrict is already in use, do NOT create an account here: close this window and start from the DeepDistrict icon on the Desktop or START-DeepDistrict.bat — your learners are in another folder.", "<b>โปรแกรมชุดนี้ยังไม่มีข้อมูล</b> ถ้าเคยใช้ DeepDistrict อยู่แล้ว อย่าสร้างบัญชีที่นี่ ให้ปิดหน้าต่างนี้ แล้วเปิดจากไอคอน DeepDistrict บนเดสก์ท็อป หรือ START-DeepDistrict.bat — ข้อมูลนักเรียนอยู่ในอีกโฟลเดอร์หนึ่ง") + "</div>" +
        '<p class="muted">' + L("Create the first admin account.", "สร้างบัญชีผู้ดูแลระบบคนแรก") + '</p><label>' + L("Full name", "ชื่อ-นามสกุล") + '<input name="name" required autocomplete="name"></label>' :
        '<p class="muted">' + L("For staff, students and parents.", "สำหรับเจ้าหน้าที่ นักเรียน และผู้ปกครอง") + "</p>") +
      "<label>" + L("Email", "อีเมล") + '<input name="email" type="email" required autocomplete="username"></label>' +
      "<label>" + L("Password", "รหัสผ่าน") + '<input name="password" type="password" required minlength="' + (setup ? 8 : 1) + '" autocomplete="' + (setup ? "new-password" : "current-password") + '"></label>' +
      (setup ? '<label class="mf-check"><input type="checkbox" name="demo" checked> <span>' + L("Add demo data so I can try it", "เพิ่มข้อมูลตัวอย่างเพื่อทดลองใช้") + "</span></label>" : "") +
      '<p class="mf-error" role="alert">' + esc(msg || "") + '</p><button class="btn btn--primary" type="submit">' + (setup ? L("Create admin & start", "สร้างผู้ดูแลระบบและเริ่มใช้งาน") : L("Sign in", "เข้าสู่ระบบ")) + "</button>" +
      (setup ? "" : '<p class="auth__forgot"><button type="button" class="linkbtn" data-forgot>' + L("Forgot password?", "ลืมรหัสผ่าน?") + "</button></p>" +
        (A._signupOpen ? '<p class="auth__new">' + L("New student or parent?", "นักเรียนหรือผู้ปกครองใหม่?") + ' <a class="linkbtn" href="#/signup" data-signup>' + L("Create a new account", "สร้างบัญชีผู้ใช้ใหม่") + "</a></p>" : "") + lineContact())) +
      '<div class="auth__foot"><div class="seg"><button type="button" data-auth-lang="th">TH</button><button type="button" data-auth-lang="en">EN</button></div><a href="../index.html" target="_blank" rel="noopener">← ' + L("Public website", "เว็บไซต์หลัก") + "</a></div>" + (A.appVersion ? '<p class="muted small auth__ver">v' + esc(A.appVersion) + " beta</p>" : "") + "</form></div>";
    document.title = L("Sign in", "เข้าสู่ระบบ") + " · DeepDistrict";
    var f = $("[data-auth]");
    $$("[data-auth-lang]", f).forEach(function (b) { b.addEventListener("click", function () { A.setLang(b.getAttribute("data-auth-lang")); authScreen(mode); }); });
    if (offline) { $("[data-retry]", f).addEventListener("click", A.boot); return; }
    var sg = $("[data-signup]", f);
    if (sg) sg.addEventListener("click", function (e) { e.preventDefault(); history.replaceState(null, "", "#/signup"); signupScreen(); });
    var fg = $("[data-forgot]", f);
    if (fg) fg.addEventListener("click", function () { resetScreen("ask", f.elements.email.value.trim()); });
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var err = $(".mf-error", f), email = f.elements.email.value.trim(), pw = f.elements.password.value, btn = $("button[type=submit]", f);
      btn.disabled = true;
      var go = setup
        ? A.api("POST", "setup", { name: f.elements.name.value.trim(), email: email, password: pw }).then(A.load).then(function () {
            if (f.elements.demo.checked) return A.api("POST", "example/seed", {}).then(A.load).catch(function () {});
          })
        : A.login(email, pw);
      go.then(function () { A.touch(); root.innerHTML = ""; location.hash = A.isStaff() ? "#/dashboard" : "#/home"; A.route(); })
        .catch(function (x) {
          btn.disabled = false;
          err.textContent = x.status === 401 ? L("Email or password is incorrect.", "อีเมลหรือรหัสผ่านไม่ถูกต้อง") : x.status === 429 ? L("Too many attempts. Wait 15 minutes and try again.", "ลองหลายครั้งเกินไป กรุณารอ 15 นาทีแล้วลองใหม่") : x.message;
        });
    });
    f.elements[setup ? "name" : "email"].focus();
  }

  /* ------------------------------------------------------------ sign-up link: the student / parent sets their OWN password */
  function inviteLink(id) {
    var u = A.db.users.filter(function (x) { return x.id === id; })[0];
    if (!u) return;
    if (!u.email) { A.toast(L("Add " + u.name + "'s email first (Edit details).", "ใส่อีเมลของ " + u.name + " ก่อน (แก้ไขข้อมูล)"), "err"); return; }
    if (!confirm(L("Make a sign-up link for " + u.name + " (" + u.email + ")? They create their own password with it. Any older link stops working.",
      "สร้างลิงก์สมัครให้ " + u.name + " (" + u.email + ") ไหม? เจ้าของบัญชีจะตั้งรหัสผ่านเองผ่านลิงก์นี้ ลิงก์เก่าจะใช้ไม่ได้"))) return;
    A.api("POST", "invite", { id: id }).then(function (r) { A.inviteDialog(u, r); }).catch(function (e) { A.toast(e.message, "err"); });
  }
  A.inviteDialog = function (u, r) {
      var dlg = document.createElement("dialog"); dlg.className = "dlg";
      dlg.innerHTML = '<div class="dlg__body"><h2>✉️ ' + esc(L("Sign-up link", "ลิงก์สมัครเข้าใช้งาน")) + " · " + esc(u.name) + "</h2>" +
        (r.mailed ? "<p>" + esc(L("Sent to " + r.email + ". The link works once, for " + r.days + " days. Nobody at the centre sees the password they choose.", "ส่งไปที่ " + r.email + " แล้ว ลิงก์ใช้ได้ครั้งเดียว ภายใน " + r.days + " วัน เจ้าหน้าที่จะไม่เห็นรหัสผ่านที่เขาตั้ง")) + "</p>"
          : "<p>" + esc(L("Email is not set up, so send this link to " + u.name + " yourself — by LINE or SMS to them only. It works once, for " + r.days + " days; they sign in with " + r.email + " and the password they choose.",
              "ระบบยังไม่ได้ตั้งค่าอีเมล ให้ส่งลิงก์นี้ถึง " + u.name + " เอง ทาง LINE หรือ SMS ส่วนตัวเท่านั้น ลิงก์ใช้ได้ครั้งเดียว ภายใน " + r.days + " วัน แล้วเข้าระบบด้วย " + r.email + " และรหัสผ่านที่ตั้งเอง")) + "</p>" +
            '<p><input class="qacc__url" readonly value="' + esc(r.link) + '" style="width:100%"></p><p><button class="btn btn--primary" data-copy>📋 ' + esc(L("Copy the link", "คัดลอกลิงก์")) + "</button></p>" +
            '<p class="muted">' + esc(L("Do not open the link yourself — that would use it up.", "อย่าเปิดลิงก์นี้เอง เพราะลิงก์จะถูกใช้ไปแล้ว")) + "</p>") +
        '<p class="btnrow"><button class="btn" data-close>' + esc(L("Close", "ปิด")) + "</button></p></div>";
      document.body.appendChild(dlg);
      dlg.addEventListener("click", function (e) {
        if (e.target.closest("[data-close]")) { dlg.close(); dlg.remove(); }
        if (e.target.closest("[data-copy]")) { var i = dlg.querySelector("input"); i.select(); (navigator.clipboard ? navigator.clipboard.writeText(i.value) : Promise.reject()).then(function () { A.toast(L("Link copied", "คัดลอกลิงก์แล้ว")); }, function () { document.execCommand("copy"); A.toast(L("Link copied", "คัดลอกลิงก์แล้ว")); }); }
      });
      dlg.addEventListener("cancel", function () { dlg.remove(); });
      dlg.showModal();
  };

  /* ------------------------------------------------------------ self sign-up: the person applies with their OWN password, an admin approves */
  function signupScreen() {
    var role = "student";
    function field(name, en, th, type, req, extra) {
      return "<label>" + L(en, th) + (req ? " *" : ' <span class="muted">(' + L("optional", "ไม่บังคับ") + ")</span>") + '<input name="' + name + '" type="' + (type || "text") + '"' + (req ? " required" : "") + (extra || "") + "></label>";
    }
    root.innerHTML = '<div class="auth"><form class="auth__box auth__box--wide" data-signupform novalidate>' +
      '<img src="../assets/images/brand/logo-horizontal.png?v=601" class="on-light" alt="DeepDistrict"><img src="../assets/images/brand/logo-horizontal-white.png?v=601" class="on-dark" alt="DeepDistrict">' +
      "<h1>" + L("Create a new account", "สร้างบัญชีผู้ใช้ใหม่") + "</h1>" +
      '<p class="muted">' + L("Fill in the form. The centre checks your request; once it is approved you get a one-time link (by email) to create your own password.", "กรอกข้อมูลในแบบฟอร์ม ศูนย์จะตรวจสอบคำขอ เมื่ออนุมัติแล้วคุณจะได้รับลิงก์ (ทางอีเมล) สำหรับตั้งรหัสผ่านของคุณเอง ใช้ได้ครั้งเดียว") + "</p>" +
      '<fieldset class="su-role"><legend>' + L("I am", "ฉันเป็น") + ' *</legend><label class="mf-check"><input type="radio" name="role" value="student" checked> <span>' + L("a student", "นักเรียน / ผู้เรียน") + '</span></label><label class="mf-check"><input type="radio" name="role" value="parent"> <span>' + L("a parent", "ผู้ปกครอง") + "</span></label></fieldset>" +
      field("name", "Full name", "ชื่อ-นามสกุล", "text", true, ' autocomplete="name" maxlength="120"') +
      '<div class="su-part" data-for="student">' + field("nick", "Nickname", "ชื่อเล่น", "text", false, ' maxlength="40"') + "</div>" +
      field("email", "Email (you sign in with it)", "อีเมล (ใช้เข้าสู่ระบบ)", "email", true, ' autocomplete="email" maxlength="254"') +
      field("phone", "Phone / LINE", "โทรศัพท์ / LINE", "tel", true, ' autocomplete="tel" maxlength="60"') +
      '<div class="su-part" data-for="student">' + field("school", "School", "โรงเรียน", "text", false, ' maxlength="120"') + field("grade", "Grade or age", "ชั้นเรียนหรืออายุ", "text", false, ' maxlength="60"') +
        field("pchild", "Parent's name and phone", "ชื่อและเบอร์โทรผู้ปกครอง", "text", false, ' maxlength="300"') + "</div>" +
      '<div class="su-part" data-for="parent" hidden>' + field("child", "Your child's name, school and grade", "ชื่อ โรงเรียน และชั้นเรียนของบุตร", "text", true, ' maxlength="300"') + "</div>" +
      "<label>" + L("Message to the centre", "ข้อความถึงศูนย์") + ' <span class="muted">(' + L("optional", "ไม่บังคับ") + ')</span><textarea name="note" rows="2" maxlength="600" placeholder="' + esc(L("e.g. the course you are interested in", "เช่น คอร์สที่สนใจ")) + '"></textarea></label>' +
      '<label class="su-hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>' +
      '<label class="mf-check"><input type="checkbox" name="agree"> <span>' + L("I agree that DeepDistrict keeps these details to run my lessons, as in the", "ยินยอมให้ DeepDistrict เก็บข้อมูลนี้เพื่อใช้ในการจัดการเรียน ตาม") + ' <a href="../pages/legal.html" target="_blank" rel="noopener">' + L("privacy policy", "นโยบายความเป็นส่วนตัว") + "</a> *</span></label>" +
      '<p class="mf-error" role="alert"></p><div class="note" data-done hidden></div>' +
      '<button class="btn btn--primary" type="submit">' + L("Send my request", "ส่งคำขอสมัคร") + "</button>" +
      '<p class="auth__forgot"><button type="button" class="linkbtn" data-back>← ' + L("Back to sign in", "กลับไปหน้าเข้าสู่ระบบ") + "</button></p>" + lineContact() +
      '<div class="auth__foot"><div class="seg"><button type="button" data-auth-lang="th">TH</button><button type="button" data-auth-lang="en">EN</button></div><a href="../index.html" target="_blank" rel="noopener">← ' + L("Public website", "เว็บไซต์หลัก") + "</a></div></form></div>";
    document.title = L("Create a new account", "สร้างบัญชีผู้ใช้ใหม่") + " · DeepDistrict";
    var f = $("[data-signupform]"), err = $(".mf-error", f), done = $("[data-done]", f), btn = $("button[type=submit]", f);
    function show() {
      role = f.querySelector("input[name=role]:checked").value;
      $$("[data-for]", f).forEach(function (d) { d.hidden = d.getAttribute("data-for") !== role; });
    }
    $$("input[name=role]", f).forEach(function (r) { r.addEventListener("change", show); });
    show();
    $$("[data-auth-lang]", f).forEach(function (b) { b.addEventListener("click", function () { A.setLang(b.getAttribute("data-auth-lang")); signupScreen(); }); });
    $("[data-back]", f).addEventListener("click", function () { history.replaceState(null, "", location.pathname); authScreen("login"); });
    var MSG = { role: L("Choose student or parent.", "เลือกนักเรียนหรือผู้ปกครอง"), name: L("Type your full name.", "กรุณาใส่ชื่อ-นามสกุล"), email: L("Check the email address.", "ตรวจสอบอีเมลอีกครั้ง"),
      phone: L("Type a phone number or LINE ID.", "กรุณาใส่เบอร์โทรหรือ LINE ID"), child: L("Type your child's name.", "กรุณาใส่ชื่อบุตร"), agree: L("Please tick the consent box.", "กรุณาติ๊กช่องยินยอม"),
      full: L("We can't take more requests right now. Please contact the centre.", "ขณะนี้รับคำขอเพิ่มไม่ได้ กรุณาติดต่อศูนย์"), closed: L("Online sign-up is closed right now. Please contact the centre.", "ขณะนี้ปิดรับสมัครออนไลน์ กรุณาติดต่อศูนย์") };
    f.addEventListener("submit", function (e) {
      e.preventDefault(); err.textContent = "";
      var el = f.elements;
      if (!el.agree.checked) { err.textContent = MSG.agree; return; }
      var body = { role: role, name: el.name.value, email: el.email.value, phone: el.phone.value, note: el.note.value, website: el.website.value, agree: true };
      if (role === "student") { body.nick = el.nick.value; body.school = el.school.value; body.grade = el.grade.value; body.child = el.pchild.value; }
      else body.child = el.child.value;
      btn.disabled = true;
      A.api("POST", "signup", body).then(function () {
        $$("label, fieldset, .su-part", f).forEach(function (x) { x.hidden = true; });
        btn.hidden = true; done.hidden = false;
        done.textContent = L("Thank you — your request has been sent. The centre will check it; once it is approved you'll receive a link to create your password, then sign in with this email.",
          "ขอบคุณ — ส่งคำขอเรียบร้อยแล้ว ศูนย์จะตรวจสอบ เมื่ออนุมัติแล้วคุณจะได้รับลิงก์สำหรับตั้งรหัสผ่าน จากนั้นเข้าสู่ระบบด้วยอีเมลนี้");
      }).catch(function (x) {
        btn.disabled = false;
        err.textContent = x.status === 429 ? L("Too many attempts. Wait 15 minutes and try again.", "ลองหลายครั้งเกินไป กรุณารอ 15 นาทีแล้วลองใหม่")
          : x.status === 403 ? MSG.closed : x.status === 503 ? MSG.full : (x.data && MSG[x.data.field]) || x.message || "";
      });
    });
    f.elements.name.focus();
  }

  /* ------------------------------------------------------------ forgot password: ask for a link, then set a new password */
  function resetScreen(step, email, token) {
    var ask = step === "ask";
    root.innerHTML = '<div class="auth"><form class="auth__box" data-reset>' +
      '<img src="../assets/images/brand/logo-horizontal.png?v=601" class="on-light" alt="DeepDistrict"><img src="../assets/images/brand/logo-horizontal-white.png?v=601" class="on-dark" alt="DeepDistrict">' +
      "<h1>" + (ask ? L("Forgot password", "ลืมรหัสผ่าน") : step === "new" ? L("Welcome — create your password", "ยินดีต้อนรับ — ตั้งรหัสผ่านของคุณ") : L("Set a new password", "ตั้งรหัสผ่านใหม่")) + "</h1>" +
      (ask ? '<p class="muted">' + L("Type the email you sign in with. We'll send a link to set a new password.", "ใส่อีเมลที่ใช้เข้าสู่ระบบ เราจะส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ไปให้") + "</p>" +
        "<label>" + L("Email", "อีเมล") + '<input name="email" type="email" required autocomplete="username" value="' + esc(email || "") + '"></label>'
      : '<p class="muted">' + (step === "new" ? L("Choose a password only you know — at least 8 characters. Nobody at the centre will see it.", "ตั้งรหัสผ่านที่รู้คนเดียว อย่างน้อย 8 ตัวอักษร เจ้าหน้าที่ของศูนย์จะไม่เห็นรหัสนี้") : L("At least 8 characters. You'll be signed out on other devices.", "อย่างน้อย 8 ตัวอักษร ระบบจะออกจากระบบในเครื่องอื่นให้")) + "</p>" +
        "<label>" + L("New password", "รหัสผ่านใหม่") + '<input name="pw1" type="password" required minlength="8" autocomplete="new-password"></label>' +
        "<label>" + L("Type it again", "พิมพ์อีกครั้ง") + '<input name="pw2" type="password" required minlength="8" autocomplete="new-password"></label>') +
      '<p class="mf-error" role="alert"></p><div class="note" data-done hidden></div>' +
      '<button class="btn btn--primary" type="submit">' + (ask ? L("Send the link", "ส่งลิงก์") : L("Save new password", "บันทึกรหัสผ่านใหม่")) + "</button>" +
      '<p class="auth__forgot"><button type="button" class="linkbtn" data-back>← ' + L("Back to sign in", "กลับไปหน้าเข้าสู่ระบบ") + "</button></p></form></div>";
    document.title = (ask ? L("Forgot password", "ลืมรหัสผ่าน") : L("Set a new password", "ตั้งรหัสผ่านใหม่")) + " · DeepDistrict";
    var f = $("[data-reset]"), err = $(".mf-error", f), done = $("[data-done]", f), btn = $("button[type=submit]", f);
    $("[data-back]", f).addEventListener("click", function () { if (location.hash.indexOf("#/reset") === 0) history.replaceState(null, "", location.pathname); authScreen("login"); });
    f.addEventListener("submit", function (e) {
      e.preventDefault(); err.textContent = "";
      if (!ask && f.elements.pw1.value !== f.elements.pw2.value) { err.textContent = L("The two passwords are not the same.", "รหัสผ่านทั้งสองช่องไม่ตรงกัน"); return; }
      btn.disabled = true;
      var go = ask ? A.api("POST", "forgot", { email: f.elements.email.value.trim() }) : A.api("POST", "reset", { token: token, password: f.elements.pw1.value });
      go.then(function (r) {
        done.hidden = false;
        if (ask && !r.mail) {
          btn.disabled = false;
          done.innerHTML = L("Email is not set up on this system yet, so we can't send a link. Please ask the DeepDistrict admin to set a new password for you. (Admins: DeepDistrict.bat, menu 4 on the computer or 10 for the website.)",
            "ระบบยังไม่ได้ตั้งค่าอีเมล จึงส่งลิงก์ไม่ได้ กรุณาติดต่อผู้ดูแลระบบ DeepDistrict เพื่อตั้งรหัสผ่านใหม่ให้ (แอดมิน: DeepDistrict.bat เมนู 4 ในเครื่อง หรือ 10 สำหรับเว็บ)");
          return;
        }
        if (ask) {
          done.innerHTML = L("If this email has an account, a link is on its way. It works once, within " + r.minutes + " minutes. No email after a few minutes? Check spam, or ask the DeepDistrict admin.",
            "ถ้าอีเมลนี้มีบัญชีอยู่ ลิงก์กำลังส่งไป ใช้ได้ครั้งเดียว ภายใน " + r.minutes + " นาที ถ้าไม่ได้รับภายในไม่กี่นาที ลองดูในจดหมายขยะ หรือติดต่อผู้ดูแลระบบ DeepDistrict");
          btn.hidden = true;
          return;
        }
        history.replaceState(null, "", location.pathname);
        authScreen("login", "");
        var m = $(".mf-error"); if (m) { m.textContent = L("New password saved. Sign in with it now.", "บันทึกรหัสผ่านใหม่แล้ว เข้าสู่ระบบได้เลย"); m.classList.add("is-ok"); }
        var em = $("[data-auth] input[name=email]"); if (em && r.email) { em.value = r.email; $("[data-auth] input[name=password]").focus(); }
      }).catch(function (x) {
        btn.disabled = false;
        err.textContent = x.status === 429 ? L("Too many attempts. Wait 15 minutes and try again.", "ลองหลายครั้งเกินไป กรุณารอ 15 นาทีแล้วลองใหม่")
          : !ask && x.status === 400 && /short/.test(x.message || "") ? L("Use at least 8 characters.", "ใช้อย่างน้อย 8 ตัวอักษร")
          : !ask && x.status === 400 ? L("This link has expired or was already used. Ask for a new one.", "ลิงก์นี้หมดอายุหรือใช้ไปแล้ว กรุณาขอลิงก์ใหม่") : (x.message || "");
      });
    });
    f.elements[ask ? "email" : "pw1"].focus();
  }

  A.boot = function () {
    document.body.classList.remove("nav-open");
    if (location.protocol === "file:") return authScreen("offline");
    var rt = /^#\/reset\?t=([A-Za-z0-9_-]{20,200})(&new=1)?$/.exec(location.hash);
    if (rt) return resetScreen(rt[2] ? "new" : "set", "", rt[1]);
    A.api("GET", "status").then(function (st) {
      A._signupOpen = !!st.signup;
      if (st.setup) return authScreen("setup");
      if (!st.signedIn && location.hash === "#/signup" && st.signup) return signupScreen();
      if (!st.signedIn) return authScreen("login");
      return A.load().then(function () { A.touch(); root.innerHTML = ""; A.route(); });
    }).catch(function () { authScreen("offline"); });
  };

  /* keep everyone's screen up to date: refresh every 30 s and when the tab regains focus */
  var refreshing = false;
  function refresh() {
    if (!A.me || document.hidden || $("dialog[open]") || refreshing) return;
    refreshing = true;
    var before = JSON.stringify([A.db.users, A.db.enrolments, A.db.sessions, A.db.payments, A.db.requests]);
    (A.dirty() ? A.save() : Promise.resolve(true)).then(function (ok) { return ok === false ? Promise.reject({}) : A.load(); }).then(function () {
      if (JSON.stringify([A.db.users, A.db.enrolments, A.db.sessions, A.db.payments, A.db.requests]) !== before) { root.innerHTML = ""; A.route(); }
    }).catch(function (e) { if (e.status === 401) { A.me = null; A.boot(); } }).then(function () { refreshing = false; });
  }
  setInterval(refresh, 60000);
  window.addEventListener("focus", refresh);
})();
