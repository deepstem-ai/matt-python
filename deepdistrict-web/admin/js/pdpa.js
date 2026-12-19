/* DeepDistrict back office — PDPA: a person's own data (since 6.5 r77.042)
   Staff (admin): "🔒 Personal data (PDPA)" on a learner's page → write why → a readable file with everything kept about
   that person (and their children for a parent), downloaded only to this device; the server notes who and why.
   Anyone signed in: Settings → My account → "Download my data" — the safest way to give a parent their data,
   because it travels only over their own signed-in connection. Nothing is changed. */
(function () {
  "use strict";
  var A = window.DDA, L = function (en, th) { return A.L(en, th); }, esc = function (s) { return A.esc(s); };

  var TITLES = {
    person: ["Person", "ข้อมูลบุคคล"], children: ["Children", "บุตรหลาน"], parent: ["Parent (contact)", "ผู้ปกครอง (ช่องทางติดต่อ)"],
    enrolments: ["Courses (enrolments)", "คอร์สที่ลงทะเบียน"], lessons: ["Lessons", "คาบเรียน"], payments: ["Payments", "การชำระเงิน"],
    requests: ["Requests", "คำขอ"], lineLink: ["LINE link", "การเชื่อม LINE"], lineConsents: ["LINE consent history", "ประวัติความยินยอม LINE"],
    lineProfile: ["LINE profile", "โปรไฟล์ LINE"], lineChat: ["LINE chat messages", "ข้อความแชต LINE"], messagesSent: ["Messages the system sent", "ข้อความที่ระบบส่ง"],
    lessonSummaries: ["Lesson summaries", "สรุปการเรียน"], practiceTests: ["Practice tests", "แบบทดสอบ"], preferences: ["Preferences", "การตั้งค่า"],
    forms: ["Forms sent from the website / LINE", "แบบฟอร์มจากเว็บไซต์ / LINE"]
  };
  function cell(v) {
    if (v == null || v === "") return "";
    if (typeof v === "object") return '<code>' + esc(JSON.stringify(v)) + "</code>";
    return esc(String(v));
  }
  function table(rows) {
    rows = (Array.isArray(rows) ? rows : [rows]).filter(Boolean);
    if (!rows.length) return '<p class="none">—</p>';
    var keys = [];
    rows.forEach(function (r) { Object.keys(r).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); }); });
    return '<div class="tw"><table><thead><tr>' + keys.map(function (k) { return "<th>" + esc(k) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) { return "<tr>" + keys.map(function (k) { return "<td>" + cell(r[k]) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
  }
  function file(d) {
    var a = d.about || {}, th = A.lang === "th";
    var html = '<!doctype html><html lang="' + (th ? "th" : "en") + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      "<title>DeepDistrict — " + esc(L("Personal data", "ข้อมูลส่วนบุคคล")) + " — " + esc((a.for || {}).name || "") + "</title>" +
      "<style>body{font:14px/1.5 system-ui,'Segoe UI',sans-serif;margin:24px;color:#17132b;background:#fff}h1{font-size:22px;margin:0 0 4px}h2{font-size:16px;margin:26px 0 8px;border-bottom:2px solid #17132b;padding-bottom:4px}" +
      ".tw{overflow:auto}table{border-collapse:collapse;font-size:12px;min-width:100%}th,td{border:1px solid #ddd;padding:4px 6px;text-align:left;vertical-align:top}th{background:#f4f2fb}code{font-size:11px;word-break:break-word}" +
      ".none{color:#888}.note{background:#f4f2fb;padding:10px 12px;border-radius:8px}ul{padding-left:18px}</style></head><body>" +
      "<h1>DeepDistrict · " + esc(L("Personal data", "ข้อมูลส่วนบุคคล")) + "</h1><p>" + esc((a.for || {}).name || "") + " · " + esc(a.made || "") + "</p>" +
      '<p class="note">' + esc(th ? a.note_th : a.note_en) + "</p>" +
      "<h2>" + esc(L("Where DeepDistrict keeps personal data", "DeepDistrict เก็บข้อมูลส่วนบุคคลไว้ที่ใด")) + "</h2><ul>" +
      (a.where || []).map(function (w) { return "<li><b>" + esc(w.place) + "</b> — " + esc(th ? w.th : w.en) + "</li>"; }).join("") + "</ul>" +
      Object.keys(TITLES).map(function (k) {
        return "<h2>" + esc(L(TITLES[k][0], TITLES[k][1])) + (Array.isArray(d[k]) ? " (" + d[k].length + ")" : "") + "</h2>" + table(d[k]);
      }).join("") +
      "<h2>" + esc(L("The same data for a computer (JSON)", "ข้อมูลเดียวกันสำหรับคอมพิวเตอร์ (JSON)")) + '</h2><pre style="white-space:pre-wrap;font-size:11px">' + esc(JSON.stringify(d, null, 1)) + "</pre></body></html>";
    var name = "DeepDistrict-personal-data-" + String(((a.for || {}).name || "person")).replace(/[^\w\u0E00-\u0E7F-]+/g, "_").slice(0, 40) + "-" + A.today() + ".html";
    var blob = new Blob([html], { type: "text/html;charset=utf-8" }), url = URL.createObjectURL(blob), link = document.createElement("a");
    link.href = url; link.download = name; document.body.appendChild(link); link.click(); link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    return name;
  }

  var REL = [["self", ["The person themself", "เจ้าของข้อมูลเอง"]], ["parent", ["Parent / guardian of a minor", "ผู้ปกครอง / ผู้ใช้อำนาจปกครองของผู้เยาว์"]], ["representative", ["Legal representative (written authority)", "ผู้แทนโดยชอบธรรม / ผู้รับมอบอำนาจ (มีหนังสือ)"]]];
  var ST = { received: ["Received", "รับคำขอแล้ว"], verified: ["Identity checked", "ยืนยันตัวตนแล้ว"], extended: ["Extended (+30 days)", "ขยายเวลา (+30 วัน)"], done: ["Done — data given", "เสร็จ — ส่งข้อมูลแล้ว"], refused: ["Refused (reason given)", "ปฏิเสธ (แจ้งเหตุผลแล้ว)"] };
  function addDays(iso, n) { var d = A.parse(iso); d.setDate(d.getDate() + n); return A.iso(d); }
  function dueOf(r) { return r.received ? addDays(r.received, r.state === "extended" ? 60 : 30) : ""; }

  /* admin: a person asked for their data — record the request, check who asks, then make the file */
  A.pdpaExport = function (uid) {
    var u = A.byId("users", uid) || {};
    A.form({
      title: "🔒 " + L("Personal data request (PDPA) — ", "คำขอข้อมูลส่วนบุคคล (PDPA) — ") + (u.name || ""),
      intro: L("Thai law (PDPC rule on access requests, in force 14 Sep 2026): check the request and who is asking within 15 days, give the data within 30 days, free of charge, and keep a record. This makes one file with everything DeepDistrict keeps about this person" + (u.role === "parent" ? " and their children" : "") + ". Nothing is changed.",
        "ตามกฎหมาย (ประกาศ กคส. เรื่องการขอเข้าถึงและขอรับสำเนาข้อมูล มีผล 14 ก.ย. 2569): ตรวจคำขอและยืนยันตัวผู้ขอภายใน 15 วัน ส่งข้อมูลภายใน 30 วัน โดยไม่คิดค่าใช้จ่าย และเก็บบันทึกไว้ ปุ่มนี้สร้างไฟล์เดียวที่มีข้อมูลทั้งหมดที่ DeepDistrict เก็บเกี่ยวกับบุคคลนี้" + (u.role === "parent" ? " รวมบุตรหลาน" : "") + " ไม่มีการแก้ไขข้อมูล") +
        "<br><br><b>" + L("Safest way to give it: ", "วิธีส่งที่ปลอดภัยที่สุด: ") + "</b>" +
        L("ask the person to sign in and press Settings → Download my data. If you send this file yourself, put it in a password-protected zip and tell the password by phone — never in the same message.",
          "ให้เจ้าของข้อมูลเข้าสู่ระบบแล้วกด ตั้งค่า → ดาวน์โหลดข้อมูลของฉัน หากต้องส่งไฟล์เอง ให้บีบอัดแบบใส่รหัสผ่าน และแจ้งรหัสทางโทรศัพท์ ไม่ส่งในข้อความเดียวกัน"),
      fields: [
        { name: "requester", label: L("Who asked (name)", "ผู้ยื่นคำขอ (ชื่อ)"), value: u.name || "", required: true },
        { name: "relation", label: L("They are", "ผู้ขอเป็น"), type: "select", value: u.role === "student" ? "parent" : "self", options: REL.map(function (r) { return [r[0], L(r[1][0], r[1][1])]; }) },
        { name: "channel", label: L("How they asked", "ช่องทางที่ขอ"), value: "", hint: L("e.g. email, LINE, in person", "เช่น อีเมล LINE มาที่ศูนย์"), required: true },
        { name: "received", label: L("Date received", "วันที่ได้รับคำขอ"), type: "date", value: A.today(), required: true },
        { name: "verifiedHow", label: L("How you checked it is really them", "ยืนยันตัวตนผู้ขออย่างไร"), required: true, hint: L("e.g. ID card seen; asked from the LINE linked to this account", "เช่น ดูบัตรประชาชน; ขอผ่าน LINE ที่เชื่อมกับบัญชีนี้") }
      ],
      submit: L("Record & make the file", "บันทึกและสร้างไฟล์"),
      onSave: function (v) {
        var req = { person: uid, personName: u.name || "", requester: v.requester, relation: v.relation, channel: v.channel, received: v.received, verified: A.today(), verifiedHow: v.verifiedHow, kind: "access", state: "verified" };
        return A.api("POST", "pdpa/requests", req).then(function (r) {
          var rec = r.requests[0];
          return A.api("POST", "pdpa/export", { id: uid, why: "request " + rec.id + " from " + v.requester + " (" + v.relation + ", " + v.channel + ")" }).then(function (d) {
            var n = file(d);
            return A.api("POST", "pdpa/requests", { id: rec.id, state: "done", done: A.today(), file: n }).then(function () {
              A.toast("✅ " + L("Recorded and saved: ", "บันทึกคำขอและไฟล์แล้ว: ") + n);
              if (location.hash.indexOf("#/settings") === 0) A.route();
            });
          });
        }).catch(function (e) { A.toast(e.message, "err"); return false; });
      }
    });
  };

  /* Settings: the register of requests (admins) */
  A.pdpaBox = function () {
    return '<section class="box"><header><h2>🔒 ' + L("Personal data requests (PDPA)", "คำขอเกี่ยวกับข้อมูลส่วนบุคคล (PDPA)") + '</h2><button class="btn" data-pdpa-new>+ ' + L("Record a request", "บันทึกคำขอ") + "</button></header>" +
      '<p class="muted">' + L("When someone asks to see, copy, correct or delete their data: record it here. Check who is asking within 15 days, answer within 30 days (or extend once by 30 days, telling them why). To give someone their data, open their page → 🔒 Personal data. Rows are kept for good as the record the law asks for.",
        "เมื่อมีผู้ขอดู ขอสำเนา ขอแก้ไข หรือขอลบข้อมูล ให้บันทึกที่นี่ ยืนยันตัวผู้ขอภายใน 15 วัน ตอบภายใน 30 วัน (ขยายได้ 1 ครั้งอีก 30 วัน โดยแจ้งเหตุผล) การส่งข้อมูลให้ผู้ขอ: เปิดหน้าของบุคคลนั้น → 🔒 ข้อมูลส่วนบุคคล บันทึกนี้เก็บไว้ตลอดตามที่กฎหมายกำหนด") + "</p>" +
      '<div data-pdpa-reqs><p class="muted">…</p></div></section>';
  };
  function drawReqs(box) {
    A.api("GET", "pdpa/requests").then(function (r) {
      var rows = r.requests || [], today = A.today();
      if (!rows.length) { box.innerHTML = '<p class="muted">' + L("No requests yet.", "ยังไม่มีคำขอ") + "</p>"; return; }
      box.innerHTML = A.table([L("Received", "ได้รับ"), L("Person · who asked", "เจ้าของข้อมูล · ผู้ขอ"), L("Request", "คำขอ"), L("Status", "สถานะ"), L("Answer by", "ต้องตอบภายใน"), ""], rows.map(function (q) {
        var due = dueOf(q), open = q.state !== "done" && q.state !== "refused", late = open && due && due < today, chk = open && q.state === "received" && addDays(q.received, 15) < today;
        return { cells: [esc(A.fmtDate(q.received)), "<b>" + esc(q.personName || "") + "</b><br><small class=\"muted\">" + esc(q.requester || "") + " · " + esc(q.channel || "") + "</small>",
          esc(q.kind || "access"), esc(L(ST[q.state][0], ST[q.state][1])) + (q.refuseReason ? '<br><small class="muted">' + esc(q.refuseReason) + "</small>" : "") + (q.extendReason ? '<br><small class="muted">' + esc(q.extendReason) + "</small>" : ""),
          open ? (late ? '<b style="color:var(--red,#dc2626)">⚠ ' + esc(A.fmtDate(due)) + "</b>" : esc(A.fmtDate(due))) + (chk ? '<br><small style="color:var(--red,#dc2626)">' + esc(L("check identity (15 days)", "ยืนยันตัวตน (15 วัน)")) + "</small>" : "") : (q.done ? esc(A.fmtDate(q.done)) : "—"),
          open ? '<button class="btn" data-pdpa-edit="' + esc(q.id) + '">' + L("Update", "อัปเดต") + "</button>" : ""] };
      }));
      box._rows = rows;
    }).catch(function (e) { box.innerHTML = '<p class="muted">' + esc(e.message) + "</p>"; });
  }
  function editReq(q) {
    q = q || {};
    A.form({
      title: q.id ? L("Update request", "อัปเดตคำขอ") : L("Record a request", "บันทึกคำขอ"),
      fields: [
        { name: "personName", label: L("Whose data", "ข้อมูลของใคร"), value: q.personName || "", required: true },
        { name: "requester", label: L("Who asked", "ผู้ยื่นคำขอ"), value: q.requester || "", required: true },
        { name: "relation", label: L("They are", "ผู้ขอเป็น"), type: "select", value: q.relation || "self", options: REL.map(function (r) { return [r[0], L(r[1][0], r[1][1])]; }) },
        { name: "kind", label: L("They ask to", "ขอให้"), type: "select", value: q.kind || "access", options: [["access", L("See / get a copy", "ดู / ขอสำเนา")], ["source", L("Know where data came from", "ทราบที่มาของข้อมูล")], ["correct", L("Correct", "แก้ไขให้ถูกต้อง")], ["delete", L("Delete / stop using", "ลบ / หยุดใช้")], ["object", L("Object / withdraw consent", "คัดค้าน / ถอนความยินยอม")], ["portability", L("Send to another organisation", "โอนไปยังองค์กรอื่น")]] },
        { name: "channel", label: L("How they asked", "ช่องทางที่ขอ"), value: q.channel || "", required: true },
        { name: "received", label: L("Date received", "วันที่ได้รับคำขอ"), type: "date", value: q.received || A.today(), required: true },
        { name: "verifiedHow", label: L("How identity was checked", "ยืนยันตัวตนอย่างไร"), value: q.verifiedHow || "" },
        { name: "state", label: L("Status", "สถานะ"), type: "select", value: q.state || "received", options: Object.keys(ST).map(function (k) { return [k, L(ST[k][0], ST[k][1])]; }) },
        { name: "extendReason", label: L("If extended: why (tell the person)", "หากขยายเวลา: เหตุผล (แจ้งผู้ขอ)"), value: q.extendReason || "" },
        { name: "refuseReason", label: L("If refused: the legal reason (tell the person)", "หากปฏิเสธ: เหตุผลตามกฎหมาย (แจ้งผู้ขอ)"), value: q.refuseReason || "" },
        { name: "note", label: L("Note (what was done)", "บันทึก (ดำเนินการอะไรแล้ว)"), type: "textarea", value: q.note || "" }
      ],
      onSave: function (v) {
        if (q.id) v.id = q.id;
        if (v.state === "verified" && !q.verified) v.verified = A.today();
        if (v.state === "done" || v.state === "refused") v.done = A.today();
        return A.api("POST", "pdpa/requests", v).then(function () { A.toast(L("Saved", "บันทึกแล้ว")); A.route(); }).catch(function (e) { A.toast(e.message, "err"); return false; });
      }
    });
  }
  new MutationObserver(function () {
    var box = document.querySelector("[data-pdpa-reqs]:not([data-drawn])");
    if (box) { box.setAttribute("data-drawn", "1"); drawReqs(box); }
  }).observe(document.body, { childList: true, subtree: true });

  /* anyone signed in: their own data */
  A.pdpaMine = function () {
    A.api("GET", "pdpa/mine").then(function (d) { var n = file(d); A.toast("✅ " + L("Saved: ", "บันทึกแล้ว: ") + n); })
      .catch(function (e) { A.toast(e.message, "err"); });
  };

  document.addEventListener("click", function (ev) {
    var nb = ev.target.closest("[data-pdpa-new]"); if (nb) { ev.preventDefault(); return editReq(null); }
    var eb = ev.target.closest("[data-pdpa-edit]");
    if (eb) { ev.preventDefault(); var box = eb.closest("[data-pdpa-reqs]"); return editReq(((box && box._rows) || []).filter(function (x) { return x.id === eb.getAttribute("data-pdpa-edit"); })[0]); }
    var b = ev.target.closest("[data-pdpa]");
    if (!b) return;
    ev.preventDefault();
    var id = b.getAttribute("data-pdpa");
    if (id === "mine") A.pdpaMine(); else A.pdpaExport(id);
  });
})();
