/* ==========================================================================
   DeepDistrict back office — notifications (inbox, my settings, LINE),
   admin notification & LINE settings, and the installable app (PWA)
   ========================================================================== */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc, $ = A.$, $$ = A.$$;

  var EVENTS = {
    enrolment: ["New enrolment & schedule", "ลงทะเบียนเรียนและตารางเรียน", "learner"],
    receipt: ["Payment received (receipt)", "ได้รับชำระเงิน (ใบเสร็จ)", "learner"],
    request_new: ["New change request", "มีคำขอเปลี่ยนแปลงใหม่", "staff"],
    request_decided: ["Request approved / declined", "ผลการพิจารณาคำขอ", "learner"],
    lesson_changed: ["Lesson moved / cancelled", "เลื่อน / ยกเลิกคาบเรียน", "learner"],
    lesson_done: ["Lesson completed + hours left", "เรียนแล้ว + ชั่วโมงคงเหลือ", "learner"],
    lesson_summary: ["Lesson summary (what was done, homework)", "สรุปการเรียนแต่ละครั้ง (ทำอะไร การบ้าน)", "learner"],
    reminder: ["Reminder the day before a lesson", "เตือนล่วงหน้า 1 วันก่อนเรียน", "learner"],
    low_hours: ["Hours running low", "ชั่วโมงใกล้หมด", "all"]
  };
  var EV_ICON = { enrolment: "📘", receipt: "🧾", request_new: "📨", request_decided: "✅", lesson_changed: "🔁", lesson_done: "🎓", lesson_summary: "📘", reminder: "⏰", low_hours: "⏳", test: "🔔", message: "💬" };
  function evName(k) { var e = EVENTS[k]; return e ? L(e[0], e[1]) : k; }
  function forMe(k) { var w = EVENTS[k][2]; return w === "all" || (w === "staff") === A.isStaff() || A.isAdmin(); }
  function when(iso) { return new Date(iso).toLocaleString(A.lang === "th" ? "th-TH" : "en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); }
  function addFriendUrl(id) { return "https://line.me/R/ti/p/" + encodeURIComponent(id); }

  /* ------------------------------------------------------------ unread badge (bell + menu) */
  A.updateBell = function () {
    var n = A.db.inboxUnread || 0;
    $$("[data-bell]").forEach(function (b) { b.textContent = n > 99 ? "99+" : n || ""; b.hidden = !n; });
    $$('[data-nav="inbox"]').forEach(function (a) {
      var b = a.querySelector(".nav-badge");
      if (!n) { if (b) b.remove(); return; }
      if (!b && a.closest(".side")) { b = document.createElement("b"); b.className = "nav-badge"; a.appendChild(b); }
      if (b) b.textContent = n;
    });
    if (navigator.setAppBadge) { try { n ? navigator.setAppBadge(n) : navigator.clearAppBadge(); } catch (e) {} }
  };
  // my own notification settings and LINE link come in A.db.me (A.me is my users record, which is synced)
  var load = A.load;
  A.load = function () {
    return load.apply(A, arguments).then(function (d) {
      setTimeout(A.updateBell, 0); return d;
    });
  };

  /* ------------------------------------------------------------ inbox page */
  A.pages.inbox = function (q) {
    var tab = q.get("tab") === "prefs" ? "prefs" : "list";
    var tabs = '<nav class="tabs">' + [["list", L("Inbox", "กล่องแจ้งเตือน")], ["prefs", L("My settings & LINE", "ตั้งค่าของฉันและ LINE")]].map(function (t) {
      return '<a class="tab' + (t[0] === tab ? " is-on" : "") + '" href="#/inbox' + (t[0] === "list" ? "" : "?tab=" + t[0]) + '">' + t[1] + "</a>";
    }).join("") + (A.isAdmin() ? '<a class="tab" href="#/notify">' + L("Admin: notifications & LINE", "ผู้ดูแล: การแจ้งเตือนและ LINE") + "</a>" : "") + "</nav>";
    if (tab === "prefs") return { title: L("Notifications", "การแจ้งเตือน"), html: tabs + prefsHtml(), after: prefsAfter };
    return {
      title: L("Notifications", "การแจ้งเตือน"),
      actions: '<button class="btn" data-act="inbox-read">' + L("Mark all as read", "อ่านทั้งหมดแล้ว") + "</button>",
      html: tabs + '<section class="box"><ul class="list inbox" data-inbox><li class="muted">' + L("Loading…", "กำลังโหลด…") + "</li></ul></section>",
      after: function () {
        A.api("GET", "inbox").then(function (d) {
          var el = $("[data-inbox]"); if (!el) return;
          el.innerHTML = d.items.length ? d.items.map(function (n) {
            return '<li class="inbox__item' + (n.read ? "" : " is-new") + '"><span class="inbox__ico" aria-hidden="true">' + (EV_ICON[n.event] || "🔔") + "</span><div><p>" + esc(A.lang === "en" ? n.text_en : n.text_th) +
              '</p><small class="muted">' + esc(when(n.at)) + " · " + esc(evName(n.event)) + "</small></div></li>";
          }).join("") : "<li>" + A.empty("No notifications yet.", "ยังไม่มีการแจ้งเตือน") + "</li>";
          // opening the inbox marks everything as read (the list keeps the "new" highlight until next visit)
          if (A.db.inboxUnread) { A.api("POST", "inbox/read").then(function () { A.db.inboxUnread = 0; A.updateBell(); }).catch(function () {}); }
        }).catch(function (e) { A.toast(e.message, "err"); });
      }
    };
  };

  function prefsHtml() {
    var p = A.db.me.prefs || { lang: "th", channels: { email: true, line: true }, events: {} }, N = A.db.notify || { events: {}, line: {} };
    var line = N.line || {};
    var lineBox = !line.configured
      ? '<p class="muted">' + L("LINE notifications are not switched on by DeepDistrict yet.", "DeepDistrict ยังไม่ได้เปิดการแจ้งเตือนทาง LINE") + "</p>"
      : A.db.me.lineNeedsConsent
      ? '<p class="note">' + L("LINE is linked but waiting for your OK: open the DeepDistrict chat in LINE and tap \"ยินยอม\" (agree).", "เชื่อม LINE แล้ว รอการยืนยัน: เปิดแชท DeepDistrict ใน LINE แล้วแตะ \"ยินยอม\"") + "</p>"
      : A.db.me.lineLinked
        ? '<p>✅ ' + L("Your LINE is connected. Messages come from the DeepDistrict LINE Official Account. In the chat you can also type \"schedule\" or \"hours\".", "เชื่อมต่อ LINE แล้ว ข้อความจะมาจาก LINE Official Account ของ DeepDistrict และพิมพ์ \"ตาราง\" หรือ \"ชั่วโมง\" ในแชทเพื่อดูข้อมูลได้") +
          '</p><div class="btnrow"><button class="btn btn--danger" type="button" data-act="line-unlink">' + L("Disconnect LINE", "ยกเลิกการเชื่อม LINE") + "</button></div>"
        : '<p class="muted">' + L("Get messages about lessons, requests and receipts in LINE. It takes one minute: add DeepDistrict as a friend and send a 6-digit code.", "รับข้อความเรื่องคาบเรียน คำขอ และใบเสร็จทาง LINE ใช้เวลาเพียง 1 นาที: เพิ่มเพื่อน DeepDistrict แล้วส่งรหัส 6 หลัก") +
          '</p><div class="btnrow"><button class="btn btn--primary" type="button" data-act="line-link">' + L("Connect LINE", "เชื่อมต่อ LINE") + "</button>" +
          (line.basicId ? '<a class="btn" href="' + addFriendUrl(line.basicId) + '" target="_blank" rel="noopener">' + L("Add friend ", "เพิ่มเพื่อน ") + esc(line.basicId) + "</a>" : "") + "</div>";
    var evs = Object.keys(EVENTS).filter(forMe).filter(function (k) { return N.events[k] !== false; });
    return '<section class="box"><header><h2>LINE</h2></header>' + lineBox + "</section>" +
      '<form class="box" data-prefs><header><h2>' + L("What and how", "เรื่องที่รับแจ้งและช่องทาง") + "</h2></header>" +
      '<p class="muted">' + L("Everything always appears in the Notifications inbox here. Also send me:", "ทุกเรื่องจะแสดงในกล่องแจ้งเตือนของระบบเสมอ และส่งให้ฉันทาง:") + "</p>" +
      '<div class="checks"><label><input type="checkbox" name="ch-email"' + (p.channels.email ? " checked" : "") + "> " + L("Email", "อีเมล") + " <small class=\"muted\">" + esc(A.me.email || "") + (N.smtp ? "" : " · " + L("email is not set up by DeepDistrict yet", "DeepDistrict ยังไม่ได้ตั้งค่าอีเมล")) + "</small></label>" +
      '<label><input type="checkbox" name="ch-line"' + (p.channels.line ? " checked" : "") + (A.db.me.lineLinked ? "" : " disabled") + "> LINE" + (A.db.me.lineLinked ? "" : ' <small class="muted">' + L("connect LINE first", "เชื่อมต่อ LINE ก่อน") + "</small>") + "</label></div>" +
      "<h3>" + L("About", "เรื่อง") + '</h3><div class="checks">' + evs.map(function (k) {
        return '<label><input type="checkbox" name="ev-' + k + '"' + (p.events[k] !== false ? " checked" : "") + "> " + (EV_ICON[k] || "") + " " + esc(evName(k)) + "</label>";
      }).join("") + "</div>" +
      "<h3>" + L("Language of email and LINE messages", "ภาษาของอีเมลและข้อความ LINE") + '</h3><div class="checks"><label><input type="radio" name="lang" value="th"' + (p.lang !== "en" ? " checked" : "") + "> ไทย</label><label><input type=\"radio\" name=\"lang\" value=\"en\"" + (p.lang === "en" ? " checked" : "") + "> English</label></div>" +
      '<div class="btnrow"><button class="btn btn--primary" type="submit">' + L("Save", "บันทึก") + "</button></div></form>";
  }
  function prefsAfter() {
    var f = $("[data-prefs]"); if (!f) return;
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var p = { lang: f.elements.lang.value, channels: { email: f.elements["ch-email"].checked, line: f.elements["ch-line"].checked }, events: {} };
      Object.keys(EVENTS).forEach(function (k) { var i = f.elements["ev-" + k]; p.events[k] = i ? i.checked : (A.db.me.prefs.events[k] !== false); });
      A.api("POST", "prefs", p).then(function (r) { A.db.me.prefs = r.prefs; A.toast(L("Saved", "บันทึกแล้ว")); }).catch(function (x) { A.toast(x.message, "err"); });
    });
  }

  /* LINE linking: the person gets a 6-digit code and sends it to the OA (free reply links the accounts) */
  function linkLine() {
    A.api("POST", "line/code").then(function (r) {
      var id = r.basicId, msg = id ? "https://line.me/R/oaMessage/" + encodeURIComponent(id) + "/?" + encodeURIComponent(r.code) : "";
      var dlg = document.createElement("dialog");
      dlg.className = "modal";
      dlg.innerHTML = '<div class="modal__box"><header><h2>' + L("Connect LINE", "เชื่อมต่อ LINE") + '</h2><button type="button" class="ibtn" data-x aria-label="Close">✕</button></header>' +
        '<ol class="steps"><li>' + L("Add DeepDistrict as a friend in LINE", "เพิ่มเพื่อน DeepDistrict ใน LINE") + (id ? ': <a href="' + addFriendUrl(id) + '" target="_blank" rel="noopener"><b>' + esc(id) + "</b></a>" : "") + "</li>" +
        "<li>" + L("Send this code in the chat (valid 30 minutes):", "ส่งรหัสนี้ในแชท (ใช้ได้ 30 นาที):") + '<p class="code-big" data-code>' + esc(r.code) + "</p>" +
        (msg ? '<a class="btn btn--primary" href="' + msg + '" target="_blank" rel="noopener">' + L("Open LINE and send the code", "เปิด LINE และส่งรหัส") + "</a>" : "") + "</li>" +
        "<li>" + L("Read the short note and tap \"ยินยอม\" (agree). You can stop any time by typing \"stop\".", "อ่านข้อความสั้น ๆ แล้วแตะ \"ยินยอม\" — หยุดได้ทุกเมื่อโดยพิมพ์ \"หยุด\"") + "</li>" +
        "<li>" + L("DeepDistrict replies \"Connected\". Then press Done.", "DeepDistrict จะตอบว่า \"เชื่อมแล้ว\" แล้วกด เสร็จสิ้น") + "</li></ol>" +
        '<p class="muted small">' + L("We send only lesson news (summaries, reminders, changes, hours left). ", "เราส่งเฉพาะข่าวการเรียน (สรุปการเรียน การเตือน การเปลี่ยนแปลง ชั่วโมงคงเหลือ) ") + '<a href="../pages/legal.html#line" target="_blank" rel="noopener">' + L("Privacy", "ความเป็นส่วนตัว") + "</a></p>" +
        '<footer><span class="spacer"></span><button type="button" class="btn btn--primary" data-done-link>' + L("Done", "เสร็จสิ้น") + "</button></footer></div>";
      document.body.appendChild(dlg);
      function close() { dlg.close(); dlg.remove(); }
      $$("[data-x]", dlg).forEach(function (b) { b.addEventListener("click", close); });
      dlg.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
      $("[data-done-link]", dlg).addEventListener("click", function () {
        A.load().then(function () {
          close(); A.route();
          A.toast(A.db.me.lineLinked ? L("LINE connected", "เชื่อมต่อ LINE แล้ว") : L("Not connected yet — send the code in LINE first.", "ยังไม่เชื่อมต่อ — กรุณาส่งรหัสใน LINE ก่อน"), A.db.me.lineLinked ? "" : "err");
        });
      });
      dlg.showModal();
    }).catch(function (e) { A.toast(e.message, "err"); });
  }

  /* ------------------------------------------------------------ staff: LINE for a learner or parent */
  function lineState(id) {
    if ((A.db.lineLinked || []).indexOf(id) !== -1) return "ok";
    if ((A.db.lineWaiting || []).indexOf(id) !== -1) return "wait";
    return "";
  }
  A.lineState = lineState;
  function qr(text, px) {
    if (!window.qrcode) return "";
    try { var q = window.qrcode(0, "M"); q.addData(text); q.make(); var n = q.getModuleCount(), d = "";
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) d += "M" + c + " " + r + "h1v1h-1z";
      return '<svg viewBox="-2 -2 ' + (n + 4) + " " + (n + 4) + '" width="' + px + '" height="' + px + '" role="img" aria-label="QR"><rect x="-2" y="-2" width="' + (n + 4) + '" height="' + (n + 4) + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
    } catch (e) { return ""; }
  }
  /* a code staff hand to a parent (QR to scan, or a ready message to paste in a chat) — valid 7 days */
  A.lineCodeFor = function (id) {
    var u = A.byId("users", id); if (!u) return;
    A.api("POST", "line/code-for", { userId: id }).then(function (r) {
      var oa = r.basicId, link = oa ? "https://line.me/R/oaMessage/" + encodeURIComponent(oa) + "/?" + encodeURIComponent(r.code) : "";
      /* r77.010: the full ready-to-send message, name, link and code filled in — staff only copy and send */
      var kids = u.role === "parent" ? (A.db.users || []).filter(function (x) { return x.guardianId === u.id; }).map(function (x) { return x.nick || x.name; }) : [];
      var kidTH = kids.length ? kids.map(function (k) { return "น้อง" + k; }).join(", ") : "", who = u.nick || u.name || "";
      var stepTH = link ? "1️⃣ แตะลิงก์นี้ " + link + "\n2️⃣ กด \"ส่ง\" (รหัส " + r.code + " ขึ้นให้แล้ว)\n3️⃣ แตะ \"ยินยอม\" บนการ์ดที่ได้รับ"
        : "1️⃣ เพิ่มเพื่อน LINE: " + (oa || "DeepDistrict") + "\n2️⃣ พิมพ์รหัส " + r.code + " แล้วกดส่ง\n3️⃣ แตะ \"ยินยอม\" บนการ์ดที่ได้รับ";
      var stepEN = link ? "1️⃣ Tap this link " + link + "\n2️⃣ Press \"Send\" (the code " + r.code + " is already filled in)\n3️⃣ Tap \"ยินยอม\" (I agree) on the card you receive"
        : "1️⃣ Add LINE friend: " + (oa || "DeepDistrict") + "\n2️⃣ Send the code " + r.code + "\n3️⃣ Tap \"ยินยอม\" (I agree) on the card you receive";
      var msgTH = (u.role === "parent" ? "สวัสดีค่ะ คุณผู้ปกครอง" + (kidTH ? "ของ" + kidTH : "") : "สวัสดีค่ะ " + who) + " 🙏\n\n" +
        "DeepDistrict เปิดบริการใหม่ใน LINE (ช่วงทดลอง / Beta) ให้" + (u.role === "parent" ? "ผู้ปกครองดูข้อมูลการเรียนของน้อง" : "ดูข้อมูลการเรียนของตัวเอง") + "ได้ในแชท\n📅 ตารางเรียน · ⏳ ชั่วโมงคงเหลือ · 📝 สรุปการเรียนหลังเรียนแต่ละครั้ง\n\n" +
        "วิธีเชื่อมต่อ (ไม่ถึง 1 นาที)\n" + stepTH + "\n\n" +
        "✅ เสร็จแล้ว พิมพ์ \"ตาราง\" หรือ \"ชั่วโมง\" ในแชท หรือแตะเมนูด้านล่าง ดูข้อมูลได้ทันที\n\n" +
        "🔒 รหัส " + r.code + " ใช้ได้ 7 วัน สำหรับ" + (u.role === "parent" ? "คุณผู้ปกครอง" : "คุณ") + "เท่านั้น กรุณาอย่าส่งต่อ\n" +
        "ระบบยังอยู่ระหว่างทดลอง บางเมนูอาจแสดงผลไม่ครบ ขออภัยในความไม่สะดวกค่ะ มีปัญหาพิมพ์แจ้งในแชทได้เลย\n\nขอบคุณค่ะ 💙 DeepDistrict";
      var msgEN = (u.role === "parent" ? "Dear parent" + (kids.length ? " of " + kids.join(", ") : "") : "Hello " + who) + " 🙏\n\n" +
        "DeepDistrict has a new LINE service (Beta): see " + (u.role === "parent" ? "your child's" : "your") + " learning right in the chat.\n📅 Schedule · ⏳ Hours left · 📝 Lesson summary after each lesson\n\n" +
        "How to connect (under a minute)\n" + stepEN + "\n\n" +
        "✅ Then type \"schedule\" or \"hours\" in the chat, or tap the menu below.\n\n" +
        "🔒 The code " + r.code + " works for 7 days and is for you only — please do not forward it.\n" +
        "The service is still in testing, so some menus may be incomplete. Sorry for any inconvenience — just type in the chat if anything goes wrong.\n\nThank you 💙 DeepDistrict";
      /* r77.012: a PDPA consent request to copy — what is sent, what data, how to stop; then the same link and code */
      var forTH = u.role === "parent" ? "คุณผู้ปกครอง" + (kidTH ? "ของ" + kidTH : "") : "คุณ" + who, ofTH = u.role === "parent" ? (kidTH || "น้อง") : who;
      var forEN = u.role === "parent" ? "parent" + (kids.length ? " of " + kids.join(", ") : "") : who, ofEN = u.role === "parent" ? (kids.join(", ") || "your child") : "you";
      var pdpaTH = "เรื่อง: ขอความยินยอมเชื่อม LINE กับข้อมูลการเรียน (PDPA)\n\n" +
        "เรียน " + forTH + " 🙏\n\n" +
        "DeepDistrict ขออนุญาตเชื่อมบัญชี LINE ของท่านกับข้อมูลการเรียนของ" + ofTH + " เพื่อส่งข้อมูลทาง LINE Official Account \"DEEP District\"" + (oa ? " (" + oa + ")" : "") + " ดังนี้\n" +
        "• สรุปการเรียนหลังเรียนแต่ละครั้ง\n• แจ้งเตือนก่อนเรียน และการเลื่อน / ยกเลิกคาบ\n• ตารางเรียน และชั่วโมงเรียนคงเหลือ\n\n" +
        "ข้อมูลที่ใช้: ชื่อและชื่อเล่นของนักเรียน คอร์ส ตารางเรียน ชั่วโมงเรียน บันทึกการเรียน และรหัสผู้ใช้ LINE ของท่าน\n" +
        "ใช้เพื่อส่งข้อมูลการเรียนเท่านั้น ไม่เปิดเผยหรือส่งต่อให้ผู้อื่น และไม่ใช้เพื่อการโฆษณา\n\n" +
        "ท่านถอนความยินยอมได้ทุกเมื่อ โดยพิมพ์ \"หยุด\" ในแชท LINE หรือแจ้งเจ้าหน้าที่ การถอนความยินยอมไม่มีผลต่อการเรียน\n\n" +
        "หากยินยอม:\n" + stepTH + "\n(หรือตอบกลับข้อความนี้ว่า \"ยินยอม\" เจ้าหน้าที่จะเชื่อมให้)\n\n" +
        "รหัส " + r.code + " ใช้ได้ 7 วัน สำหรับท่านเท่านั้น\n\nขอบคุณค่ะ 💙 DeepDistrict";
      var pdpaEN = "Subject: Consent to connect LINE with learning records (PDPA)\n\n" +
        "Dear " + forEN + " 🙏\n\n" +
        "DeepDistrict asks your permission to connect your LINE account with the learning records of " + ofEN + ", to send through our LINE Official Account \"DEEP District\"" + (oa ? " (" + oa + ")" : "") + ":\n" +
        "• a summary after each lesson\n• reminders before lessons, and lesson changes / cancellations\n• the schedule and hours left\n\n" +
        "Data used: the learner's name and nickname, courses, schedule, hours, lesson notes, and your LINE user ID.\n" +
        "Used only to send learning information — never shared with others and never used for advertising.\n\n" +
        "You can withdraw consent at any time by typing \"stop\" (หยุด) in the LINE chat or by telling our staff. Withdrawing does not affect lessons.\n\n" +
        "If you agree:\n" + stepEN + "\n(or simply reply \"I agree\" to this message and our staff will connect you)\n\n" +
        "The code " + r.code + " works for 7 days and is for you only.\n\nThank you 💙 DeepDistrict";
      var TEXTS = { invite: { th: msgTH, en: msgEN }, pdpa: { th: pdpaTH, en: pdpaEN } }, pick = { kind: "invite", lang: "th" };
      var msg = msgTH;
      var dlg = document.createElement("dialog"); dlg.className = "modal";
      dlg.innerHTML = '<div class="modal__box lc"><header><h2>📲 ' + L("LINE code for ", "รหัส LINE ของ ") + esc(u.nick || u.name) + '</h2><button type="button" class="ibtn" data-x aria-label="Close">✕</button></header>' +
        '<div class="lc__row">' + (link ? '<div class="lc__qr">' + qr(link, 168) + '<small class="muted">' + L("Scan with the phone camera", "สแกนด้วยกล้องมือถือ") + "</small></div>" : "") +
        '<div><p class="code-big">' + esc(r.code) + '</p><p class="muted small">' + L("Valid 7 days · one person only", "ใช้ได้ 7 วัน · ใช้ได้คนเดียว") + "</p>" +
        '<ol class="steps"><li>' + L("Scan the QR (or open the link) — LINE opens with the code ready", "สแกน QR (หรือเปิดลิงก์) — LINE จะเปิดพร้อมรหัส") + "</li><li>" + L("Press Send, then tap \"ยินยอม\"", "กดส่ง แล้วแตะ \"ยินยอม\"") + "</li></ol></div></div>" +
        '<div class="lc__pick"><span class="seg" role="group"><button type="button" class="is-on" data-lckind="invite">💌 ' + L("Invitation", "ข้อความเชิญเชื่อม") + '</button><button type="button" data-lckind="pdpa">🛡️ ' + L("PDPA consent request", "ขอความยินยอม PDPA") + "</button></span>" +
        '<span class="seg" role="group"><button type="button" class="is-on" data-lclang="th">ไทย</button><button type="button" data-lclang="en">EN</button></span></div>' +
        '<label class="lc__msg"><span>' + L("Send this message to the " + (u.role === "parent" ? "parent" : "learner") + " (LINE / SMS)", "ส่งข้อความนี้ให้" + (u.role === "parent" ? "ผู้ปกครอง" : "นักเรียน") + " (LINE ส่วนตัว / SMS)") + '</span><textarea rows="12" readonly data-lcmsg>' + esc(msg) + "</textarea></label>" +
        '<footer class="btnrow"><button type="button" class="btn btn--primary" data-lccopy>📋 ' + L("Copy message", "คัดลอกข้อความ") + '</button><span class="spacer"></span><button type="button" class="btn" data-x>' + L("Done", "เสร็จ") + "</button></footer></div>";
      document.body.appendChild(dlg);
      function close() { dlg.close(); dlg.remove(); A.load().then(function () { A.route(); }); }
      $$("[data-x]", dlg).forEach(function (b) { b.addEventListener("click", close); });
      dlg.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
      function show() {
        $("[data-lcmsg]", dlg).value = TEXTS[pick.kind][pick.lang];
        $$("[data-lckind]", dlg).forEach(function (x) { x.classList.toggle("is-on", x.getAttribute("data-lckind") === pick.kind); });
        $$("[data-lclang]", dlg).forEach(function (x) { x.classList.toggle("is-on", x.getAttribute("data-lclang") === pick.lang); });
      }
      $$("[data-lckind]", dlg).forEach(function (x) { x.addEventListener("click", function () { pick.kind = x.getAttribute("data-lckind"); show(); }); });
      $$("[data-lclang]", dlg).forEach(function (x) { x.addEventListener("click", function () { pick.lang = x.getAttribute("data-lclang"); show(); }); });
      $$("[data-lccopy]", dlg).forEach(function (cb) { cb.addEventListener("click", function () {
        var t = $("[data-lcmsg]", dlg); t.select();
        (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(function () { A.toast(L("Copied", "คัดลอกแล้ว")); }, function () { document.execCommand("copy"); A.toast(L("Copied", "คัดลอกแล้ว")); });
      }); });
      dlg.showModal();
    }).catch(function (e) { A.toast(e.message, "err"); });
  };
  /* one line on a learner's page: LINE status of the learner and the parent, with a code button */
  A.lineRow = function (u, g) {
    var N = A.db.notify || {}; if (!A.isStaff() || !(N.line && N.line.configured)) return "";
    function chip(p, who) {
      var st = lineState(p.id);
      return '<span class="lr__p">' + esc(who) + " " + (st === "ok" ? '<span class="badge badge--done">✓ LINE</span>'
        : st === "wait" ? '<span class="badge">' + L("waiting for OK", "รอกดยินยอม") + "</span>"
        : '<button type="button" class="btn btn--xs" data-act="line-code-for" data-id="' + esc(p.id) + '">📲 ' + L("LINE code", "รหัส LINE") + "</button>") + "</span>";
    }
    var on = [g, u].filter(function (p) { return p && lineState(p.id) === "ok"; }).map(function (p) { return p.id; });
    return '<p class="lr">LINE: ' + (g ? chip(g, L("parent", "ผู้ปกครอง")) : "") + chip(u, L("learner", "นักเรียน")) +
      (on.length && A.isAdmin() ? '<button type="button" class="btn btn--xs" data-act="line-send" data-id="' + esc(on.join(",")) + '">💬 ' + L("Send on LINE (message, picture, PDF)", "ส่งทาง LINE (ข้อความ รูป PDF)") + "</button>" : "") + "</p>";
  };
  /* who gets a lesson's summary, and whether they can (for the lesson log) */
  A.summaryTarget = function (e) {
    var N = A.db.notify || {}, sm = N.summary;
    if (!sm || !sm.on || !(N.line && N.line.configured)) return null;
    var stu = A.byId("users", e.studentId) || {}, par = stu.guardianId && A.byId("users", stu.guardianId) ? stu.guardianId : null;
    var ids = sm.to === "student" ? [stu.id] : sm.to === "both" ? [stu.id, par] : [par || stu.id];
    ids = ids.filter(Boolean);
    return { delay: sm.delayMin, wait: sm.delaySec != null ? +sm.delaySec : (sm.delayMin != null ? +sm.delayMin * 60 : 60), noshow: sm.noshow !== false, people: ids.map(function (id) { return { id: id, ok: lineState(id) === "ok", parent: id === par }; }) };
  };

  /* ------------------------------------------------------------ admin: notifications & LINE */
  var CH0 = { off: "–", queued: "…", sent: "✓", failed: "✗", quota: "⛔", skipped: "⨯" };
  var CH = new Proxy(CH0, { get: function (o, k) { return String(k).indexOf("held:") === 0 ? "⏸" : o[k] || "?"; } });   // r77.014: ⏸ waiting for an admin

  /* r77.014 (owner's rule): payment and renewal messages to learners / parents never go out by themselves.
     They wait here until an admin presses Send (the text can be changed first) or Don't send. */
  var HELD_KIND = { receipt: ["💳", "Payment received", "แจ้งรับชำระเงิน"], low_hours: ["⏳", "Hours running low · renewal", "ชั่วโมงใกล้หมด · ต่อรอบ"] };
  A.heldBox = function () {
    var list = (A.db.held || []);
    if (!A.isAdmin() || !list.length) return "";
    return '<section class="held"><header><h2>⏸ ' + L("Waiting for you to check before sending", "รอแอดมินตรวจก่อนส่ง") + ' <span class="held__n">' + list.length + "</span></h2>" +
      '<p class="muted">' + L("Payment and renewal messages never go out by themselves. Check each one, then Send or Don't send.", "ข้อความเรื่องการชำระเงินและการต่อรอบ ระบบจะไม่ส่งเอง ตรวจแต่ละข้อความ แล้วกด ส่ง หรือ ไม่ส่ง") + "</p></header>" +
      '<ul class="held__list">' + list.map(function (n) {
        var k = HELD_KIND[n.event] || ["🔔", n.event, n.event], ch = [n.line === "queued" ? "LINE" : "", n.email === "queued" ? L("email", "อีเมล") : ""].filter(Boolean);
        return '<li class="held__item" data-held="' + esc(n.id) + '"><div class="held__top"><span class="held__kind">' + k[0] + " " + L(k[1], k[2]) + '</span><b>' + esc(n.nick || n.name) + '</b><span class="muted small">' + esc(A.roleName(n.role)) + " · " + esc(when(n.at)) + "</span></div>" +
          '<textarea class="held__txt" rows="2" data-held-text>' + esc(A.lang === "en" ? n.text_en : n.text_th) + "</textarea>" +
          '<div class="held__acts"><span class="muted small">' + (ch.length ? L("Goes by: ", "ส่งทาง: ") + ch.join(" + ") : L("Inbox in the portal only", "เฉพาะกล่องข้อความในระบบ")) + "</span>" +
          '<button type="button" class="btn btn--sm" data-act="held-skip" data-id="' + esc(n.id) + '">' + L("Don't send", "ไม่ส่ง") + "</button>" +
          '<button type="button" class="btn btn--sm btn--primary" data-act="held-send" data-id="' + esc(n.id) + '">' + L("Send", "ส่ง") + "</button></div></li>";
      }).join("") + "</ul></section>";
  };
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-act=held-send],[data-act=held-skip]");
    if (!b) return;
    var send = b.getAttribute("data-act") === "held-send", li = b.closest("[data-held]"), txt = li && li.querySelector("[data-held-text]");
    var body = { id: b.getAttribute("data-id"), send: send };
    if (send && txt) body[A.lang === "en" ? "text_en" : "text_th"] = txt.value;
    b.disabled = true;
    A.api("POST", "notify/held", body).then(function (r) {
      A.db.held = r.held || []; A.toast(send ? L("Sent", "ส่งแล้ว") : L("Not sent", "ไม่ส่งแล้ว")); A.route();
    }).catch(function (er) { b.disabled = false; A.toast(er.message, "err"); });
  });
  /* r77.033: Home shows today's lesson summaries (to whom, when, which lesson) with a link to the page */
  A.homeSummaries = function () {
    A.api("GET", "notify").then(function (d) {
      var el = $("[data-homesum]"); if (!el) return;
      var sm = d.settings.summary || {}, today = A.today(), linked = {};
      (d.linked || []).forEach(function (id) { if (!d.consents || d.consents[id]) linked[id] = 1; });
      var tm = function (v) { var dt = typeof v === "number" ? new Date(v * 1000) : v ? new Date(v) : null; return dt && !isNaN(dt) ? dt.toLocaleTimeString(A.lang === "th" ? "th-TH" : "en-GB", { hour: "2-digit", minute: "2-digit" }) : ""; };
      var mine = (d.summaries || []).filter(function (r) { var s = A.byId("sessions", r.session_id); return s && (s.date === today || (r.sent_at || "").slice(0, 10) === today); });
      var sent = mine.filter(function (r) { return r.state === "sent"; }).length, wait = mine.filter(function (r) { return r.state === "waiting"; }).length;
      el.innerHTML = '<header><h2>📲 ' + L("Lesson summaries to LINE — today", "สรุปการเรียนส่ง LINE — วันนี้") + "</h2>" +
        '<a class="btn btn--sm" href="#/lessonsum">' + L("Open · settings", "เปิดดู · ตั้งค่า") + " →</a></header>" +
        (!sm.on ? '<p class="note note--warn">⏸ ' + L("Off — no summaries are sent. Turn it on in Lesson summaries to LINE.", "ปิดอยู่ — ยังไม่ส่งสรุป เปิดได้ที่ สรุปการเรียนส่ง LINE") + "</p>"
          : '<p class="hs-sum"><span class="sl-st sl-st--ok">✓ ' + L("sent ", "ส่งแล้ว ") + sent + '</span> <span class="sl-st sl-st--wait">⏳ ' + L("waiting ", "รอส่ง ") + wait + "</span></p>" +
            (mine.length ? '<ul class="hs-list">' + mine.slice(0, 6).map(function (r) {
              var s = A.byId("sessions", r.session_id), e = A.byId("enrolments", s.enrolmentId) || {}, u = A.byId("users", e.studentId) || {};
              var to = (r.info || "").split(",").map(function (x) { return A.byId("users", x); }).filter(Boolean).map(function (p) { return (p.nick || p.name) + (linked[p.id] ? " (LINE)" : ""); }).join(", ");
              return "<li><b>" + (r.state === "sent" ? "✓ " + esc(tm(r.sent_at)) : r.state === "waiting" ? "⏳ " + esc(tm(r.due)) : "–") + "</b> " + esc(u.nick || u.name || "") + " <code>" + esc(e.courseCode || "") + "</code> " +
                '<span class="muted">' + esc(s.start ? A.span(s) : "") + (to ? " → " + esc(to) : "") + "</span></li>";
            }).join("") + "</ul>" : '<p class="muted">' + L("Nothing yet today. A summary is sent after the lesson ends and the teacher saves the lesson log.", "วันนี้ยังไม่มี สรุปจะส่งหลังเรียนจบและครูบันทึกการสอน") + "</p>"));
    }).catch(function () { var el = $("[data-homesum]"); if (el) el.remove(); });
  };
  /* r77.030: own page in the menu — Today's work → Lesson summaries to LINE */
  A.pages.lessonsum = function () {
    if (!A.isAdmin()) return A.pages.inbox(new URLSearchParams());
    return {
      title: L("Lesson summaries to LINE", "สรุปการเรียนส่ง LINE"),
      html: '<div data-lsum><p class="muted">' + L("Loading…", "กำลังโหลด…") + "</p></div>",
      after: function () { A.api("GET", "notify").then(drawSum).catch(function (e) { A.toast(e.message, "err"); }); }
    };
  };
  function timerHtml(d) {         // r77.036: is the every-minute timer running? (on PythonAnywhere it comes from Cloudflare)
    var c = d.cronLast || {}, ago = c.at ? Math.round(Date.now() / 1000 - c.at) : null, ok = ago !== null && ago < 180;
    var when = ago === null ? L("never", "ยังไม่เคย") : ago < 90 ? L(ago + " s ago", ago + " วินาทีที่แล้ว") : ago < 5400 ? L(Math.round(ago / 60) + " min ago", Math.round(ago / 60) + " นาทีที่แล้ว") : new Date(c.at * 1000).toLocaleString(A.lang === "en" ? "en-GB" : "th-TH");
    return '<div class="lsum-timer ' + (ok ? "is-ok" : "is-off") + '"><b>' + (ok ? "✅ " + L("Timer is running", "ตัวจับเวลาทำงานอยู่") : "⏱ " + L("Timer not running every minute", "ตัวจับเวลายังไม่ทำงานทุกนาที")) + "</b> · " +
      L("last run ", "ทำงานล่าสุด ") + esc(when) +
      (ok ? "" : '<p class="small">' + L("Without it, summaries go out only when someone opens the back office. Cloudflare → Workers → your worker: (1) paste the new worker.js, (2) Settings → Variables and Secrets → Secret CRON_URL = the timer link, (3) Settings → Trigger events → Cron Triggers → every minute (* * * * *).",
        "ถ้าไม่ตั้ง สรุปจะส่งเมื่อมีคนเปิดหลังบ้านเท่านั้น · Cloudflare → Workers → worker ของเรา: (1) วางโค้ด worker.js ใหม่ (2) Settings → Variables and Secrets → เพิ่ม Secret ชื่อ CRON_URL = ลิงก์ตัวจับเวลา (3) Settings → Trigger events → Cron Triggers → ทุก 1 นาที (* * * * *)") +
        ' <button type="button" class="btn btn--sm" data-cronlink>' + L("Copy the timer link", "คัดลอกลิงก์ตัวจับเวลา") + "</button></p>") + "</div>";
  }
  function drawSum(d) {
    last = d;
    var el = $("[data-lsum]"); if (!el) return;
    var sm = d.settings.summary || {}, w = waitNow();
    el.innerHTML = '<section class="box lsum"><form data-lsumf>' +
      '<label class="lsum__on"><input type="checkbox" name="on"' + (sm.on ? " checked" : "") + '> <span><b>' + L("Send a LINE summary to the parent after each lesson", "ส่งสรุปการเรียนทาง LINE ให้ผู้ปกครองหลังเรียนจบทุกครั้ง") + "</b><small>" +
        L("Counted from the end of the lesson. Parents see that it was sent automatically.", "นับจากเวลาเลิกเรียน · ผู้ปกครองจะเห็นว่าเป็นข้อความที่ระบบส่งอัตโนมัติ") + "</small></span></label>" +
      '<div class="lsum__row"><span>' + L("Send after", "ส่งหลังเรียนจบ") + '</span><input type="number" name="n" min="0" max="14400" step="1" value="' + w.n + '" inputmode="numeric">' +
        '<select name="u"><option value="sec"' + (w.u === "sec" ? " selected" : "") + ">" + L("seconds", "วินาที") + '</option><option value="min"' + (w.u === "min" ? " selected" : "") + ">" + L("minutes", "นาที") + "</option></select>" +
        '<button type="button" class="btn btn--sm" data-lsum1>' + L("1 minute (suggested)", "1 นาที (แนะนำ)") + "</button></div>" +
      '<div class="lsum__row"><span>' + L("Send to", "ส่งถึง") + '</span><select name="to">' + Object.keys(TO).map(function (k) { return '<option value="' + k + '"' + ((sm.to || "parent") === k ? " selected" : "") + ">" + esc(L.apply(null, TO[k])) + "</option>"; }).join("") + "</select></div>" +
      '<label class="lsum__chk"><input type="checkbox" name="noshow"' + (sm.noshow !== false ? " checked" : "") + "> " + L("Also tell the parent when the learner did not come", "แจ้งผู้ปกครองเมื่อนักเรียนไม่มาเรียนด้วย") + "</label>" +
      '<label class="lsum__chk"><input type="checkbox" name="auto"' + (sm.auto !== false ? " checked" : "") + "> " + L("Send for every finished lesson — also lessons the system records by itself (the teacher does not need to save anything)", "ส่งทุกคาบที่เรียนจบ รวมคาบที่ระบบบันทึกให้อัตโนมัติ (ครูไม่ต้องกดบันทึก)") + "</label>" +
      '<label class="lsum__chk"><input type="checkbox" name="image"' + (sm.image !== false ? " checked" : "") + "> " + L("Attach a picture of the whole course timeline (like the schedule report)", "แนบรูปตารางเรียนทั้งคอร์สเป็นไทม์ไลน์ (แบบใบรายงานวันเวลาเรียน)") +
        ' <button type="button" class="btn btn--sm btn--ghost" data-lsumimg>' + L("See an example", "ดูตัวอย่างรูป") + "</button></label>" +
      (d.picture === false ? '<p class="mm-note">' + L("This server cannot draw pictures (Pillow is missing) — the LINE card is sent without the picture.", "เซิร์ฟเวอร์นี้วาดรูปไม่ได้ (ไม่มี Pillow) — จะส่งการ์ด LINE โดยไม่มีรูป") + "</p>" : "") +
      '<p class="muted small">🤖 ' + L("Each message ends with “Sent automatically by our system after the lesson”.", "ท้ายข้อความทุกครั้งมี “🤖 ข้อความนี้ส่งอัตโนมัติจากระบบหลังจบคาบเรียน”") + "</p>" +
      timerHtml(d) +
      '<div class="lsum__save"><button class="btn btn--primary" type="submit">' + L("Save", "บันทึก") + '</button><span data-lsumst class="muted"></span></div></form></section>' +
      summariesHtml(d).replace(/<button class="btn" data-act="notify-settings">[^<]*<\/button>/, "");
    var f = el.querySelector("[data-lsumf]");
    el.querySelector("[data-lsum1]").addEventListener("click", function () { f.elements.n.value = 1; f.elements.u.value = "min"; });
    el.querySelector("[data-lsumimg]").addEventListener("click", function () {
      var b = this; b.disabled = true;
      A.api("GET", "notify/sample?lang=" + (A.lang === "en" ? "en" : "th")).then(function (r) {
        b.disabled = false;
        if (!r.img) return A.toast(L("This server cannot draw pictures.", "เซิร์ฟเวอร์นี้วาดรูปไม่ได้"), "err");
        var dlg = document.createElement("dialog"); dlg.className = "lsum-pic";
        dlg.innerHTML = '<form method="dialog" class="lsum-pic__bar"><b>' + L("Example — the picture parents get on LINE", "ตัวอย่าง — รูปที่ผู้ปกครองได้รับทาง LINE") + '</b><button class="btn btn--sm">' + L("Close", "ปิด") + '</button></form><img alt="" src="' + r.img + '">';
        document.body.appendChild(dlg); dlg.addEventListener("close", function () { dlg.remove(); }); dlg.showModal();
      }).catch(function (e) { b.disabled = false; A.toast(e.message, "err"); });
    });
    var cp = el.querySelector("[data-cronlink]");
    if (cp) cp.addEventListener("click", function () { navigator.clipboard.writeText(d.cron).then(function () { A.toast("✅ " + L("Copied", "คัดลอกแล้ว")); }); });
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var sec = Math.round((+f.elements.n.value || 0) * (f.elements.u.value === "sec" ? 1 : 60));
      if (sec > 14400) return A.toast(L("Wait at most 240 minutes.", "รอได้ไม่เกิน 240 นาที"), "err");
      var st = last.settings, body = { events: Object.assign({}, st.events), reminderHour: st.reminderHour, quota: st.quota,
        summary: { on: f.elements.on.checked, to: f.elements.to.value, delaySec: sec, noshow: f.elements.noshow.checked, auto: f.elements.auto.checked, image: f.elements.image.checked } };
      Object.keys(EVENTS).forEach(function (k) { body.events[k] = st.events[k] !== false; });
      A.api("POST", "notify", body).then(function () { A.toast("✅ " + L("Saved", "บันทึกแล้ว")); return A.api("GET", "notify").then(drawSum); }).catch(function (e) { A.toast(e.message, "err"); });
    });
  }
  A.pages.notify = function () {
    if (!A.isAdmin()) return A.pages.inbox(new URLSearchParams());
    return {
      title: L("LINE settings & main menu", "ตั้งค่า LINE และเมนูหลัก"),
      actions: '<button class="btn" data-act="notify-run">' + L("Send now", "ส่งตอนนี้") + "</button>",
      html: A.lineTabs("notify") + '<section class="box lst-box" data-lst></section>' +
        '<div data-nadmin><p class="muted">' + L("Loading…", "กำลังโหลด…") + "</p></div>",
      after: function () { A.lineStatus($("[data-lst]")); A.api("GET", "notify").then(renderAdmin).catch(function (e) { A.toast(e.message, "err"); }); }
    };
  };
  var last;
  function renderAdmin(d) {
    last = d;
    var el = $("[data-nadmin]"); if (!el) return;
    var st = d.settings, ln = d.line, pct = Math.min(100, Math.round(100 * d.used / Math.max(1, st.quota)));
    var name = function (id) { var u = A.byId("users", id); return u ? u.name : id; };
    el.innerHTML = richHtml() + summariesHtml(d) + '<a class="box lk-promo" href="#/linekit?t=menu"><span>📲</span><span><b>' + L("Special menus, course cards, auto reply and enrolment forms have moved", "เมนูพิเศษ การ์ดคอร์ส ตอบอัตโนมัติ และใบสมัครเรียน ย้ายไปอยู่ที่นี่แล้ว") + "</b><small>" + L("LINE → Menu & course cards", "LINE → เมนูและคอร์สในแชท") + "</small></span><i>›</i></a>" +
      '<div class="grid2"><section class="box"><header><h2>LINE Official Account</h2><button class="btn" data-act="line-config">' + L("Set up", "ตั้งค่า") + "</button></header>" +
      (ln.configured
        ? '<dl class="dl"><dt>' + L("Status", "สถานะ") + "</dt><dd>✅ " + L("Connected", "เชื่อมต่อแล้ว") + (ln.hasSecret ? "" : " · ⚠ " + L("channel secret missing (needed for linking)", "ยังไม่ได้ใส่ channel secret (จำเป็นสำหรับการเชื่อมบัญชี)")) + "</dd>" +
          "<dt>LINE ID</dt><dd>" + (ln.basicId ? '<a href="' + addFriendUrl(ln.basicId) + '" target="_blank" rel="noopener">' + esc(ln.basicId) + "</a>" : "–") + "</dd>" +
          "<dt>" + L("Pushes this month", "ข้อความ push เดือนนี้") + "</dt><dd>" + d.used + " / " + st.quota + ' <span class="meter"><i style="width:' + pct + '%"></i></span></dd>' +
          "<dt>" + L("People connected", "ผู้ที่เชื่อม LINE แล้ว") + "</dt><dd>" + d.linked.filter(function (id) { return d.consents[id]; }).length + (d.linked.some(function (id) { return !d.consents[id]; }) ? " · " + d.linked.filter(function (id) { return !d.consents[id]; }).length + L(" waiting for OK", " รอกดยินยอม") : "") + "</dd>" +
          "<dt>Webhook URL</dt><dd><code>" + esc(d.webhook) + "</code></dd>" +
          "<dt>" + L("LINE → website", "LINE → เว็บไซต์") + "</dt><dd>" + (d.lastWebhook ? "✅ " + L("last message received ", "ได้รับข้อความล่าสุด ") + esc(new Date(d.lastWebhook * 1000).toLocaleString(A.lang === "th" ? "th-TH" : "en-GB")) : "⏳ " + L("nothing received yet — press ⚡ Set up automatically, then send any message to the account in LINE", "ยังไม่ได้รับ — กด ⚡ ตั้งค่าอัตโนมัติ แล้วลองทักบัญชีใน LINE")) + "</dd></dl>" +
          '<div class="btnrow"><button class="btn btn--primary" data-act="line-auto">⚡ ' + L("Set up automatically", "ตั้งค่าอัตโนมัติ") + '</button><button class="btn" data-act="line-test">' + L("Send me a test message", "ส่งข้อความทดสอบถึงฉัน") + "</button></div>"
        : '<p class="muted">' + L("Not set up. Free plan: about 300 push messages a month; replies in the chat are free. Steps: create a LINE Official Account → enable Messaging API → press Set up and paste the Channel access token and Channel secret — the webhook is then set automatically.", "ยังไม่ได้ตั้งค่า แพ็กเกจฟรีส่ง push ได้ประมาณ 300 ข้อความ/เดือน การตอบกลับในแชทไม่นับ ขั้นตอน: สร้าง LINE Official Account → เปิด Messaging API → กด ตั้งค่า แล้ววาง Channel access token และ Channel secret — ระบบจะตั้ง Webhook ให้อัตโนมัติ") +
          "</p><p>Webhook URL: <code>" + esc(d.webhook) + "</code></p>") +
      "</section>" +
      '<section class="box"><header><h2>' + L("Rules", "กติกา") + '</h2><button class="btn" data-act="notify-settings">' + L("Edit", "แก้ไข") + "</button></header>" +
      '<dl class="dl"><dt>' + L("Events switched on", "เรื่องที่เปิดแจ้ง") + "</dt><dd>" + Object.keys(EVENTS).filter(function (k) { return st.events[k] !== false; }).map(evName).map(esc).join(" · ") + "</dd>" +
      "<dt>" + L("Reminders sent from", "ส่งเตือนล่วงหน้าตั้งแต่") + "</dt><dd>" + st.reminderHour + ":00 " + L("the day before", "ของวันก่อนเรียน") + "</dd>" +
      "<dt>" + L("LINE monthly limit", "จำกัด LINE ต่อเดือน") + "</dt><dd>" + st.quota + " " + L("pushes (then email / inbox only)", "ข้อความ (เกินแล้วส่งอีเมล / ในระบบเท่านั้น)") + "</dd>" +
      "<dt>" + L("Email", "อีเมล") + "</dt><dd>" + (A.db.notify && A.db.notify.smtp ? "✅" : L("not set up (Settings → Email)", "ยังไม่ได้ตั้งค่า (ตั้งค่า → อีเมล)")) + "</dd>" +
      "<dt>" + L("Online hosting timer", "ตัวตั้งเวลาเมื่อขึ้นโฮสต์") + "</dt><dd><code>" + esc(d.cron) + "</code><br><small class=\"muted\">" + L("Only needed if the host stops background work (e.g. PythonAnywhere free): call this address every 10–15 minutes from a free cron service.", "ใช้เฉพาะเมื่อโฮสต์ไม่รันงานเบื้องหลัง (เช่น PythonAnywhere ฟรี): ให้บริการ cron ฟรีเรียกลิงก์นี้ทุก 10–15 นาที") + "</small></dd></dl></section></div>" +
      peopleHtml(d) +
      '<section class="box"><header><h2>' + L("Sent log", "ประวัติการส่ง") + '</h2></header><p class="muted">' + L("✓ sent · ✗ failed · ⛔ monthly LINE limit · … waiting · ⏸ waiting for an admin · ⨯ not sent (admin) · – not sent on this channel", "✓ ส่งแล้ว · ✗ ไม่สำเร็จ · ⛔ เกินโควตา LINE · … รอส่ง · ⏸ รอแอดมินตรวจ · ⨯ แอดมินเลือกไม่ส่ง · – ไม่ได้ส่งทางนี้") + "</p>" +
      (d.log.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>' + L("When", "เวลา") + "</th><th>" + L("To", "ถึง") + "</th><th>" + L("Message", "ข้อความ") + "</th><th>" + L("Email", "อีเมล") + "</th><th>LINE</th></tr></thead><tbody>" +
        d.log.map(function (n) {
          return "<tr><td>" + esc(when(n.at)) + "</td><td>" + esc(name(n.user_id)) + "</td><td>" + (EV_ICON[n.event] || "") + " " + esc(A.lang === "en" ? n.text_en : n.text_th) + (n.error ? '<br><small class="txt-err">' + esc(n.error) + "</small>" : "") +
            '</td><td class="ctr" title="' + esc(n.email) + '">' + CH[n.email] + '</td><td class="ctr" title="' + esc(n.line) + '">' + CH[n.line] + "</td></tr>";
        }).join("") + "</tbody></table></div>" : A.empty("Nothing sent yet.", "ยังไม่มีการส่ง")) + "</section>";
  }
  var TO = { parent: ["Parent (or the learner if no parent)", "ผู้ปกครอง (ถ้าไม่มี ส่งถึงนักเรียน)"], student: ["Learner", "นักเรียน"], both: ["Parent and learner", "ผู้ปกครองและนักเรียน"] };
  var SST = { waiting: ["⏳ waiting", "⏳ รอส่ง"], sent: ["✓ sent", "✓ ส่งแล้ว"], skipped: ["– not sent", "– ไม่ได้ส่ง"] };
  function summariesHtml(d) {
    var sm = d.settings.summary || {};
    var at = function (v) { var dt = typeof v === "number" ? new Date(v * 1000) : v ? new Date(v) : null; return dt && !isNaN(dt) ? dt.toLocaleString(A.lang === "th" ? "th-TH" : "en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "–"; };
    var linked = {}; (d.linked || []).forEach(function (id) { if (!d.consents || d.consents[id]) linked[id] = 1; });
    var rows2 = (d.summaries || []).slice(0, 40).map(function (r) {
      var s = A.byId("sessions", r.session_id), e = s && A.byId("enrolments", s.enrolmentId);
      if (!s || !e) return "";
      var ids = (r.info || "").split(",").filter(function (x) { return A.byId("users", x); });
      var to = ids.map(function (x) { var u = A.byId("users", x); return esc(u.nick || u.name) + (linked[x] ? ' <span class="sl-line">LINE ✓</span>' : ' <span class="muted">(' + L("inbox", "ในระบบ") + ")</span>"); }).join(", ");
      var what = (A.topicText ? A.topicText(s) : "") || (A.activityText ? A.activityText(s) : "") || s.topic || "";
      var st = r.state === "sent" ? '<span class="sl-st sl-st--ok">✓ ' + L("Sent", "ส่งแล้ว") + "</span><small>" + esc(at(r.sent_at)) + "</small>"
        : r.state === "waiting" ? '<span class="sl-st sl-st--wait">⏳ ' + L("Will send", "จะส่ง") + "</span><small>" + esc(at(r.due)) + "</small>"
        : '<span class="sl-st">– ' + L("Not sent", "ไม่ได้ส่ง") + "</span><small>" + esc(r.info && !ids.length ? r.info : "") + "</small>";
      return '<tr><td data-l="' + esc(L("Status", "สถานะ")) + '">' + st + '</td><td data-l="' + esc(L("To", "ส่งถึง")) + '">' + (to || '<span class="muted">–</span>') + "</td>" +
        '<td data-l="' + esc(L("Lesson", "คาบเรียน")) + '"><b>' + esc(A.userName(e.studentId)) + '</b> <code>' + esc(e.courseCode) + "</code><br><small>" + esc(A.fmtDate(s.date, { weekday: "short", day: "numeric", month: "short" })) + " " + esc(s.start ? A.span(s) : "") + "</small></td>" +
        '<td data-l="' + esc(L("What was sent", "เรื่องที่ส่ง")) + '">📘 ' + L("Lesson summary", "สรุปการเรียน") + (what ? '<br><small class="muted">' + esc(String(what).slice(0, 90)) + "</small>" : "") + "</td>" +
        '<td class="ctr"><button class="btn btn--xs" data-act="sum-preview" data-id="' + esc(s.id) + '">' + L("View message", "ดูข้อความ") + '</button> <button class="btn btn--xs" data-act="sum-resend" data-id="' + esc(s.id) + '">' + L("Send again", "ส่งอีกครั้ง") + "</button></td></tr>";
    }).join("");
    var rows = (d.summaries || []).slice(0, 15).map(function (r) {
      var s = A.byId("sessions", r.session_id), e = s && A.byId("enrolments", s.enrolmentId);
      if (!s || !e) return "";
      var to = (r.info || "").split(",").filter(function (x) { return A.byId("users", x); }).map(function (x) { return A.userName(x); }).join(", ");
      return "<tr><td>" + esc(A.fmtDate(s.date, { day: "numeric", month: "short" })) + "</td><td>" + esc(A.userName(e.studentId)) + ' <span class="muted">' + esc(e.courseCode) + "</span></td><td>" + esc(L.apply(null, SST[r.state] || [r.state, r.state])) +
        (to ? '<br><small class="muted">→ ' + esc(to) + "</small>" : "") + '</td><td class="ctr"><button class="btn btn--xs" data-act="sum-preview" data-id="' + esc(s.id) + '">' + L("View", "ดู") + '</button> <button class="btn btn--xs" data-act="sum-resend" data-id="' + esc(s.id) + '">' + L("Send again", "ส่งอีกครั้ง") + "</button></td></tr>";
    }).join("");
    return '<section class="box"><header><h2>📘 ' + L("Lesson summaries (automatic)", "สรุปการเรียนอัตโนมัติ") + '</h2><button class="btn" data-act="notify-settings">' + L("Edit", "แก้ไข") + "</button></header>" +
      '<p class="sm-rule">' + (sm.on ? "✅ " + L("On", "เปิดอยู่") + " · " + L("sent ", "ส่ง ") + (waitNow().n ? waitText() + L(" after the lesson ends and the teacher saves the log", " หลังเรียนจบและครูบันทึกการสอน") : L("as soon as the lesson ends and the log is saved", "ทันทีที่เรียนจบและครูบันทึกการสอน")) + " · 🧪 " + L("marked Beta in LINE", "ใน LINE ระบุว่าเป็นเบต้า ส่งโดยระบบอัตโนมัติ") +
        " · " + L("to: ", "ถึง: ") + esc(L.apply(null, TO[sm.to] || TO.parent)) + " · " + (sm.noshow ? L("absences too", "แจ้งเมื่อไม่มาเรียนด้วย") : L("not for absences", "ไม่แจ้งเมื่อไม่มาเรียน"))
        : "⏸ " + L("Off — no summaries are sent.", "ปิดอยู่ — ไม่ส่งสรุป")) + "</p>" +
      (rows2 ? '<div class="tbl-wrap"><table class="tbl sl-tbl"><thead><tr><th>' + L("Status · when", "สถานะ · วันเวลา") + "</th><th>" + L("Sent to", "ส่งถึง") + "</th><th>" + L("Lesson", "คาบเรียน") + "</th><th>" + L("What was sent", "เรื่องที่ส่ง") + "</th><th></th></tr></thead><tbody>" + rows2 + "</tbody></table></div>" : '<p class="muted">' + L("No summaries yet. They appear here after a teacher logs a lesson.", "ยังไม่มีการส่งสรุป จะแสดงที่นี่หลังครูบันทึกการสอน") + "</p>") +
      '<p class="muted small">' + L("Only lessons a teacher logged (📝) are summarised; lessons recorded automatically are not. A later edit is not sent again unless you press Send again. Each person can switch summaries off in their own settings.", "สรุปเฉพาะคาบที่ครูบันทึก (📝) คาบที่ระบบบันทึกอัตโนมัติจะไม่ส่ง แก้ไขภายหลังจะไม่ส่งซ้ำ เว้นแต่กด ส่งอีกครั้ง · แต่ละคนปิดการรับสรุปเองได้ในตั้งค่าของตน") + "</p>" +
      "</section>";
  }
  var peopleFilter = "";
  function peopleHtml(d) {
    var ppl = (A.db.users || []).filter(function (u) { return (u.role === "student" || u.role === "parent") && u.active !== false; });
    ppl.sort(function (a, b) { return (lineState(a.id) ? 1 : 0) - (lineState(b.id) ? 1 : 0) || (a.name || "").localeCompare(b.name || ""); });
    var n = ppl.filter(function (u) { return lineState(u.id) === "ok"; }).length;
    return '<section class="box"><header><h2>👪 ' + L("People & LINE", "ผู้เรียน ผู้ปกครอง และ LINE") + " <small class=\"muted\">" + n + " / " + ppl.length + '</small></h2><button class="btn btn--primary" data-act="line-send">💬 ' + L("Send a message", "ส่งข้อความ") + "</button></header>" +
      '<input type="search" class="lp-search" data-lpsearch placeholder="' + esc(L("Search a name…", "ค้นหาชื่อ…")) + '" value="' + esc(peopleFilter) + '">' +
      '<ul class="lp" data-lplist>' + ppl.map(function (u) {
        var st = lineState(u.id), kid = u.role === "parent" ? (A.db.users || []).filter(function (x) { return x.guardianId === u.id; }).map(function (x) { return x.nick || x.name; }).join(", ") : "";
        return '<li data-lpname="' + esc(((u.name || "") + " " + (u.nick || "") + " " + kid).toLowerCase()) + '"><span><b>' + esc(u.name) + "</b>" + (A.exTag ? A.exTag(u) : "") + ' <span class="muted">' + (u.role === "parent" ? L("parent", "ผู้ปกครอง") + (kid ? " · " + esc(kid) : "") : L("learner", "นักเรียน")) + "</span></span>" +
          (st === "ok" ? '<span class="badge badge--done">✓ ' + L("connected", "เชื่อมแล้ว") + (d.consents[u.id] ? " · " + esc(A.fmtDate(d.consents[u.id].slice(0, 10), { day: "numeric", month: "short" })) : "") + '</span><details class="dots"><summary title="' + esc(L("More", "เพิ่มเติม")) + '">⋯</summary><div class="dots__menu"><button class="btn btn--xs btn--danger-text" data-act="line-unlink-for" data-id="' + esc(u.id) + '">⛓️‍💥 ' + L("Disconnect", "ยกเลิกการเชื่อม") + '</button></div></details>'
            : st === "wait" ? '<span class="badge">' + L("waiting for OK in LINE", "รอกดยินยอมใน LINE") + "</span>"
            : '<button class="btn btn--xs" data-act="line-code-for" data-id="' + esc(u.id) + '">📲 ' + L("LINE code", "รหัส LINE") + "</button>") + "</li>";
      }).join("") + "</ul></section>";
  }
  function filterPeople() {
    var q = peopleFilter.toLowerCase().trim();
    $$("[data-lplist] li").forEach(function (li) { li.hidden = q && li.getAttribute("data-lpname").indexOf(q) === -1; });
  }
  document.addEventListener("input", function (e) { if (e.target.matches && e.target.matches("[data-lpsearch]")) { peopleFilter = e.target.value; filterPeople(); } });

  /* send a message: chosen people, a whole course, everyone connected, or every friend of the LINE account */
  /* ---------- pictures and PDFs on LINE: pick → shrink pictures in the browser → upload → private link ---------- */
  function shrink(file, max, q) {
    return new Promise(function (ok, bad) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
        c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); ok(c.toDataURL("image/jpeg", q).split(",")[1]);
      };
      img.onerror = function () { URL.revokeObjectURL(url); bad(new Error(L("This picture cannot be read", "เปิดรูปนี้ไม่ได้"))); };
      img.src = url;
    });
  }
  function b64(file) {
    return new Promise(function (ok, bad) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(",")[1]); }; r.onerror = bad; r.readAsDataURL(file); });
  }
  A.lineUpload = function (file) {
    var isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    if (!isPdf && !/^image\//.test(file.type)) return Promise.reject(new Error(L("Only pictures or PDF files", "ใช้ได้เฉพาะรูปภาพหรือไฟล์ PDF")));
    if (isPdf && file.size > 10 * 1024 * 1024) return Promise.reject(new Error(L("PDF too large (max 10 MB)", "PDF ใหญ่เกินไป (ไม่เกิน 10 MB)")));
    var name = file.name.replace(/\.(jpe?g|png|heic|webp|gif)$/i, "") || "photo";
    var job = isPdf ? b64(file).then(function (d) { return { name: file.name, data: d }; })
      : Promise.all([shrink(file, 1600, 0.85), shrink(file, 400, 0.7)]).then(function (x) { return { name: name + ".jpg", data: x[0], preview: x[1] }; });
    return job.then(function (b) { return A.api("POST", "line/files", b); });
  };
  A.attachHtml = function (files, note) {
    return '<div class="att" data-att>' + files.map(function (f, i) {
      return '<span class="att__f">' + (f.kind === "pdf" ? "📄 " : "🖼️ ") + esc(f.name) + ' <button type="button" class="att__x" data-attrm="' + i + '" aria-label="' + esc(L("Remove", "เอาออก")) + '">✕</button></span>'; }).join("") +
      (files.length < 4 ? '<button type="button" class="btn btn--sm" data-attadd>📎 ' + L("Add picture / PDF", "แนบรูป / PDF") + "</button>" : "") +
      '<input type="file" hidden data-attin multiple accept="image/jpeg,image/png,image/heic,image/webp,application/pdf">' +
      (note ? '<small class="muted att__note">' + note + "</small>" : "") + "</div>";
  };
  A.attachBind = function (root, files, redraw) {
    root.addEventListener("click", function (e) {
      var b = e.target.closest("[data-attadd]"); if (b) { var i = root.querySelector("[data-attin]"); if (i) i.click(); return; }
      b = e.target.closest("[data-attrm]"); if (b) { files.splice(+b.getAttribute("data-attrm"), 1); redraw(); }
    });
    root.addEventListener("change", function (e) {
      if (!e.target.matches("[data-attin]")) return;
      var list = Array.prototype.slice.call(e.target.files || [], 0, 4 - files.length); if (!list.length) return;
      var add = root.querySelector("[data-attadd]"); if (add) { add.disabled = true; add.textContent = L("Uploading…", "กำลังอัปโหลด…"); }
      list.reduce(function (p, f) { return p.then(function () { return A.lineUpload(f).then(function (r) { files.push({ token: r.token, name: r.name, kind: r.kind }); if (r.https === false) A.toast(L("Pictures show in LINE only when the back office runs on the website (https)", "รูปจะแสดงใน LINE ได้เมื่อใช้งานผ่านเว็บไซต์จริง (https)"), "err"); }); }); }, Promise.resolve())
        .catch(function (x) { A.toast(x.message, "err"); }).then(redraw);
    });
  };

  function sendDialog(preIds) {
    var ppl = (A.db.users || []).filter(function (u) { return (u.role === "student" || u.role === "parent") && u.active !== false; });
    var courses = {};
    (A.db.enrolments || []).forEach(function (e) { if (!A.isFinished(e)) (courses[e.courseCode] = courses[e.courseCode] || []).push(e); });
    var files = [], pre = preIds || [];
    var dlg = document.createElement("dialog"); dlg.className = "modal";
    dlg.innerHTML = '<form class="modal__box sd" method="dialog"><header><h2>💬 ' + L("Send a message", "ส่งข้อความ") + '</h2><button type="button" class="ibtn" data-x aria-label="Close">✕</button></header>' +
      '<div class="seg sd__mode" role="radiogroup">' + [["pick", L("Choose people", "เลือกคน")], ["course", L("A course", "ทั้งคอร์ส")], ["all", L("Everyone connected", "ทุกคนที่เชื่อม LINE")], ["bc", L("All LINE friends", "เพื่อน LINE ทั้งหมด")]].map(function (m, i) {
        return '<button type="button" role="radio" data-mode="' + m[0] + '" aria-checked="' + (i === 0) + '"' + (i === 0 ? ' class="is-on"' : "") + ">" + m[1] + "</button>"; }).join("") + "</div>" +
      '<div data-pane="pick"><input type="search" class="lp-search" data-sdq placeholder="' + esc(L("Search a name…", "ค้นหาชื่อ…")) + '"><div class="sd__list">' + ppl.map(function (u) {
        var ok = lineState(u.id) === "ok";
        return '<label data-sdname="' + esc(((u.name || "") + " " + (u.nick || "")).toLowerCase()) + '"><input type="checkbox" value="' + esc(u.id) + '"' + (pre.indexOf(u.id) !== -1 ? " checked" : "") + '> ' + esc(u.name) + ' <span class="muted">' + (u.role === "parent" ? L("parent", "ผู้ปกครอง") : L("learner", "นักเรียน")) + "</span>" + (ok ? ' <span class="badge badge--done">LINE</span>' : "") + "</label>"; }).join("") + "</div></div>" +
      '<div data-pane="course" hidden><select data-sdc>' + Object.keys(courses).sort().map(function (c) { return '<option value="' + esc(c) + '">' + esc(c + " — " + A.courseName(c)) + " (" + courses[c].length + ")</option>"; }).join("") + "</select>" +
      '<div class="checks"><label><input type="checkbox" data-sdpar checked> ' + L("Parents", "ผู้ปกครอง") + '</label><label><input type="checkbox" data-sdstu> ' + L("Learners", "นักเรียน") + "</label></div></div>" +
      '<p data-pane="all" hidden class="muted">' + L("Everyone who connected LINE and agreed.", "ทุกคนที่เชื่อม LINE และกดยินยอมแล้ว") + "</p>" +
      '<p data-pane="bc" hidden class="note note--warn">' + L("Goes to every friend of the LINE account, also people not in DeepDistrict (news, closures). Counts once per friend against the monthly LINE quota.", "ส่งถึงทุกคนที่เพิ่มเพื่อนบัญชี LINE รวมถึงคนที่ไม่ได้อยู่ในระบบ (ข่าว วันหยุด) นับโควตา LINE ตามจำนวนเพื่อน") + "</p>" +
      '<label class="sd__txt"><span>' + L("Message", "ข้อความ") + '</span><textarea rows="5" maxlength="1500" data-sdt placeholder="' + esc(L("e.g. The centre is closed on Monday 21 Dec. Lessons move to …", "เช่น วันจันทร์ที่ 21 ธ.ค. ศูนย์ปิด คาบเรียนย้ายไปเป็น …")) + '"></textarea></label>' +
      A.attachHtml(files, L("Pictures show in the LINE chat; PDFs go as a private link (works 90 days).", "รูปจะแสดงในแชท LINE ส่วน PDF ส่งเป็นลิงก์ส่วนตัว (ใช้ได้ 90 วัน)")) +
      '<footer class="btnrow"><span class="muted small" data-sdn></span><span class="spacer"></span><button type="submit" class="btn btn--primary">' + L("Send", "ส่ง") + "</button></footer></form>";
    document.body.appendChild(dlg);
    var mode = "pick";
    A.attachBind(dlg, files, function () { var a = $("[data-att]", dlg); if (a) a.outerHTML = A.attachHtml(files, L("Pictures show in the LINE chat; PDFs go as a private link (works 90 days).", "รูปจะแสดงในแชท LINE ส่วน PDF ส่งเป็นลิงก์ส่วนตัว (ใช้ได้ 90 วัน)")); });
    if (pre.length) { var first = $(".sd__list input:checked", dlg); if (first) first.closest("label").scrollIntoView({ block: "nearest" }); }
    function ids() {
      if (mode === "pick") return $$(".sd__list input:checked", dlg).map(function (i) { return i.value; });
      if (mode === "all") return (A.db.lineLinked || []).slice();
      if (mode === "course") {
        var out = [], p = $("[data-sdpar]", dlg).checked, st = $("[data-sdstu]", dlg).checked;
        (courses[$("[data-sdc]", dlg).value] || []).forEach(function (e) { var u = A.byId("users", e.studentId) || {}; if (st && u.id) out.push(u.id); if (p && u.guardianId) out.push(u.guardianId); if (p && !u.guardianId && !st && u.id) out.push(u.id); });
        return out.filter(function (x, i) { return out.indexOf(x) === i; });
      }
      return [];
    }
    function count() {
      var el = $("[data-sdn]", dlg);
      if (mode === "bc") { el.textContent = L("All friends of the account", "เพื่อนทั้งหมดของบัญชี"); return; }
      var x = ids(), ok = x.filter(function (id) { return lineState(id) === "ok"; }).length;
      el.textContent = x.length + L(" people · ", " คน · ") + ok + L(" on LINE", " ทาง LINE") + (x.length > ok ? L(" · the rest see it in their inbox / email", " · ที่เหลือเห็นในกล่องแจ้งเตือน / อีเมล") : "");
    }
    dlg.addEventListener("click", function (e) {
      var m = e.target.closest("[data-mode]");
      if (m) { mode = m.getAttribute("data-mode"); $$("[data-mode]", dlg).forEach(function (b) { var on = b === m; b.classList.toggle("is-on", on); b.setAttribute("aria-checked", String(on)); });
        $$("[data-pane]", dlg).forEach(function (p) { p.hidden = p.getAttribute("data-pane") !== mode; }); count(); }
      if (e.target.closest("[data-x]")) { dlg.close(); dlg.remove(); }
    });
    dlg.addEventListener("change", count);
    dlg.addEventListener("input", function (e) { if (e.target.matches("[data-sdq]")) { var q = e.target.value.toLowerCase(); $$("[data-sdname]", dlg).forEach(function (l) { l.hidden = q && l.getAttribute("data-sdname").indexOf(q) === -1; }); } });
    dlg.addEventListener("submit", function (e) {
      e.preventDefault();
      var text = $("[data-sdt]", dlg).value.trim(), x = ids();
      if (!text && !files.length) return A.toast(L("Write a message or add a picture / PDF.", "เขียนข้อความหรือแนบรูป / PDF ก่อน"), "err");
      if (mode !== "bc" && !x.length) return A.toast(L("Choose who gets it.", "เลือกผู้รับก่อน"), "err");
      if (mode === "bc" && !confirm(L("Send to every friend of the LINE account?", "ส่งถึงเพื่อนทุกคนของบัญชี LINE?"))) return;
      A.api("POST", "line/send", mode === "bc" ? { broadcast: true, text: text, files: files.map(function (f) { return f.token; }) } : { ids: x, text: text, files: files.map(function (f) { return f.token; }) }).then(function (r) {
        dlg.close(); dlg.remove();
        A.toast(r.broadcast ? L("Sent to all LINE friends", "ส่งถึงเพื่อน LINE ทั้งหมดแล้ว") : L("Sent to " + r.queued + " people", "ส่งถึง " + r.queued + " คนแล้ว") + (r.notLinked.length ? L(" (" + r.notLinked.length + " without LINE: inbox / email)", " (" + r.notLinked.length + " คนไม่มี LINE: ส่งในระบบ / อีเมล)") : ""));
        setTimeout(A.route, 1500);
      }).catch(function (x) { A.toast(x.message, "err"); });
    });
    count(); dlg.showModal();
  }
  function previewSummary(sid) {
    A.api("GET", "line/summary/preview?sid=" + encodeURIComponent(sid)).then(function (r) {
      var dlg = document.createElement("dialog"); dlg.className = "modal";
      dlg.innerHTML = '<div class="modal__box"><header><h2>📘 ' + L("Lesson summary", "สรุปการเรียน") + '</h2><button type="button" class="ibtn" data-x aria-label="Close">✕</button></header>' +
        '<pre class="sum-pre">' + esc(A.lang === "en" ? r.en : r.th) + "</pre>" +
        '<p class="muted small">' + L("Goes to: ", "ส่งถึง: ") + r.to.map(function (t) { return esc(A.userName(t.id)) + (t.linked ? " ✓ LINE" : L(" (inbox / email)", " (ในระบบ / อีเมล)")); }).join(", ") + "</p>" +
        '<footer class="btnrow"><span class="spacer"></span><button type="button" class="btn btn--primary" data-x>OK</button></footer></div>';
      document.body.appendChild(dlg);
      $$("[data-x]", dlg).forEach(function (b) { b.addEventListener("click", function () { dlg.close(); dlg.remove(); }); });
      dlg.showModal();
    }).catch(function (e) { A.toast(e.message, "err"); });
  }
  A.previewSummary = previewSummary;
  A.lineSend = sendDialog;

  function waitNow() {          // the summary wait as shown in the form: seconds when it is not whole minutes
    var sm = ((last && last.settings) || {}).summary || {};
    var sec = sm.delaySec != null ? +sm.delaySec : (sm.delayMin != null ? +sm.delayMin * 60 : 60);
    return sec % 60 ? { n: sec, u: "sec" } : { n: sec / 60, u: "min" };
  }
  function waitText() { var w = waitNow(); return w.n + " " + (w.u === "sec" ? L("seconds", "วินาที") : L("minutes", "นาที")); }
  function editSettings() {
    var st = last.settings;
    A.form({
      title: L("Notification rules", "กติกาการแจ้งเตือน"),
      fields: Object.keys(EVENTS).map(function (k) { return { name: "ev_" + k, label: (EV_ICON[k] || "") + " " + evName(k), type: "checkbox", value: st.events[k] !== false, full: true }; }).concat([
        { name: "reminderHour", label: L("Send day-before reminders from (hour, Bangkok time)", "ส่งเตือนล่วงหน้าตั้งแต่ (ชั่วโมง เวลาไทย)"), type: "number", min: 0, step: "1", value: st.reminderHour, required: true },
        { name: "quota", label: L("LINE pushes per month (free plan ≈ 300)", "จำนวน push ทาง LINE ต่อเดือน (ฟรี ≈ 300)"), type: "number", min: 0, step: "1", value: st.quota, required: true },
        { name: "sm_on", label: "📘 " + L("Send a lesson summary after each logged lesson", "ส่งสรุปการเรียนหลังครูบันทึกการสอนทุกครั้ง"), type: "checkbox", value: !!(st.summary || {}).on, full: true },
        { name: "sm_to", label: L("Summary goes to", "ส่งสรุปถึง"), type: "select", options: Object.keys(TO).map(function (k) { return [k, L.apply(null, TO[k])]; }), value: (st.summary || {}).to || "parent" },
        { name: "sm_delay", label: L("Send after the lesson ends — wait", "ส่งหลังเรียนจบ — รอ"), type: "number", min: 0, max: 14400, step: "1", value: waitNow().n, required: true },
        { name: "sm_unit", label: L("Unit", "หน่วย"), type: "select", options: [["sec", L("seconds", "วินาที")], ["min", L("minutes", "นาที")]], value: waitNow().u },
        { name: "sm_noshow", label: L("Also tell the parent when the learner did not come", "แจ้งผู้ปกครองเมื่อนักเรียนไม่มาเรียนด้วย"), type: "checkbox", value: (st.summary || {}).noshow !== false, full: true }
      ]),
      validate: function (v) { if (v.reminderHour > 23) return L("Hour must be 0–23.", "ชั่วโมงต้องอยู่ระหว่าง 0–23"); if (v.sm_delay > 240) return L("Wait at most 240 minutes.", "รอได้ไม่เกิน 240 นาที"); },
      onSave: function (v) {
        var body = { events: {}, reminderHour: v.reminderHour, quota: v.quota, summary: { on: v.sm_on, to: v.sm_to, delaySec: Math.round(+v.sm_delay * (v.sm_unit === "sec" ? 1 : 60)), noshow: v.sm_noshow } };
        Object.keys(EVENTS).forEach(function (k) { body.events[k] = v["ev_" + k]; });
        return A.api("POST", "notify", body).then(function () { A.toast(L("Saved", "บันทึกแล้ว")); A.load().then(function () { A.route(); }); }).catch(function (e) { A.toast(e.message, "err"); return false; });
      }
    });
  }
  var STEP = { token: ["Token works — account", "Token ใช้ได้ — บัญชี"], webhook: ["Webhook URL set in LINE", "ตั้ง Webhook URL ใน LINE แล้ว"], active: ["\"Use webhook\" is on", "เปิด \"Use webhook\" แล้ว"] };
  function autoSetup() {
    A.toast(L("Setting up LINE…", "กำลังตั้งค่า LINE…"));
    return A.api("POST", "line/setup").then(function (r) {
      var act = r.steps.filter(function (x) { return x.step === "active"; })[0];
      var dlg = document.createElement("dialog"); dlg.className = "modal";
      dlg.innerHTML = '<div class="modal__box"><header><h2>⚡ ' + L("LINE set-up", "ตั้งค่า LINE") + '</h2><button type="button" class="ibtn" data-x aria-label="Close">✕</button></header><div class="lcm__body">' +
        '<ul class="chk">' + r.steps.map(function (x) { return "<li>" + (x.ok ? "✅ " : "❌ ") + esc(L.apply(null, STEP[x.step] || [x.step, x.step])) + (x.detail ? ' <small class="muted">' + esc(/^needs the live website/.test(x.detail) ? L("open the back office on the live website (https://…) and press again — not on localhost", "เปิดระบบหลังบ้านจากเว็บไซต์จริง (https://…) แล้วกดอีกครั้ง — ใช้กับ localhost ไม่ได้") : x.detail) + "</small>" : "") + "</li>"; }).join("") +
        "<li>" + (r.hasSecret ? "✅ " : "❌ ") + L("Channel secret saved", "บันทึก Channel secret แล้ว") + "</li></ul>" +
        (act && !act.ok && r.steps.every(function (x) { return x.step === "active" || x.ok; })
          ? '<p class="note note--warn">' + L("One switch LINE keeps for you: open LINE Developers → your channel → Messaging API → turn on \"Use webhook\". Also in LINE Official Account Manager → Response settings: turn on Webhook (auto-reply may stay as you like).", "เหลือ 1 สวิตช์ที่ LINE ให้กดเอง: LINE Developers → ช่องของคุณ → Messaging API → เปิด \"Use webhook\" และใน LINE Official Account Manager → ตั้งค่าการตอบกลับ → เปิด Webhook") + "</p>" : "") +
        '<p class="muted small">' + L("To check: send any message to the account in LINE — it appears in LINE contacts within seconds.", "ตรวจสอบ: ลองทักบัญชีใน LINE — จะขึ้นในรายชื่อ LINE ภายในไม่กี่วินาที") + "</p></div>" +
        '<footer class="btnrow" style="padding:12px 20px 18px"><a class="btn" href="#/line">' + L("Open LINE contacts", "เปิดรายชื่อ LINE") + '</a><span class="spacer"></span><button type="button" class="btn btn--primary" data-x>OK</button></footer></div>';
      document.body.appendChild(dlg);
      function close() { dlg.close(); dlg.remove(); A.route(); }
      $$("[data-x]", dlg).forEach(function (b) { b.addEventListener("click", close); });
      dlg.addEventListener("click", function (e) { if (e.target.closest("a[href]")) { dlg.close(); dlg.remove(); } });
      dlg.showModal();
    }).catch(function (e) { A.toast(e.message, "err"); });
  }
  A.lineAutoSetup = autoSetup;

  /* ------------------------------------------------------------ LINE menu (rich menu) */
  var RM_PROMPT = "Design a LINE Official Account rich menu image, exactly 2500 × 1686 pixels (landscape), for \"DeepDistrict\", a learning & research lab in Bangkok. " +
    "Layout: a 3 × 2 grid of six equal buttons (each about 833 × 843 px) with small even gaps; keep every button's picture and words inside its own cell, because the tap areas are fixed. " +
    "Top row, left to right: 1) \"ตารางเรียน\" (Schedule) with a calendar icon, 2) \"ชั่วโมงคงเหลือ\" (Hours left) with a clock icon, 3) \"สรุปการเรียน\" (Lesson summary) with an open-book icon. " +
    "Bottom row: 4) \"แบบทดสอบฟรี\" (Free practice tests) with a checklist icon, 5) \"เมนูทั้งหมด\" (All menus) with a four-squares icon, highlighted in dark navy with a lime icon, 6) \"ติดต่อเจ้าหน้าที่\" (Talk to our staff) with a chat-bubble icon. " +
    "Style: bright, friendly pastel cards on a soft lavender background (light blue, mint, lilac, lemon, pink), white rounded icon tiles, " +
    "large bold dark-navy Thai words with a small English pill underneath, modern, clean, high contrast, easy to read on a phone. No other text, no other brands' logos, no people. JPEG under 1 MB.";
  var RM_BTNS = [["📅", "ตารางเรียน", "Schedule", "next lessons", "คาบเรียนถัดไป"], ["⏳", "ชั่วโมงคงเหลือ", "Hours left", "hours used and left", "ชั่วโมงที่เรียนแล้วและคงเหลือ"],
    ["📘", "สรุปการเรียน", "Lesson summary", "the latest lesson summary", "สรุปการเรียนครั้งล่าสุด"], ["📝", "แบบทดสอบฟรี", "Free tests", "opens the practice tests page", "เปิดหน้าแบบทดสอบฟรี"],
    ["☰", "เมนูทั้งหมด", "All menus", "opens the full chat menu (courses, enrol, website, settings)", "เปิดเมนูทั้งหมดในแชท (คอร์ส สมัครเรียน เว็บไซต์ ตั้งค่า)"], ["💬", "ติดต่อเจ้าหน้าที่", "Talk to staff", "a polite reply; staff answer in the chat", "ตอบรับสุภาพ แล้วเจ้าหน้าที่ตอบในแชท"]];
  function richHtml() {
    return '<section class="box rmx" id="line-menu"><header><h2>🧩 ' + L("Menu in LINE (bottom of the chat)", "เมนูใน LINE (ด้านล่างแชท)") + "</h2></header>" +
      '<div class="rmx__grid"><figure class="rmx__pic"><img src="../assets/images/line/richmenu.jpg?v=77005" alt="" data-rm-img><figcaption class="muted small" data-rm-cap>' + L("DeepDistrict's ready-made menu", "เมนูสำเร็จรูปของ DeepDistrict") + "</figcaption></figure>" +
      '<div><p>' + L("Everyone who adds DeepDistrict on LINE sees these 6 buttons under the chat. Linked parents get their own answers; others are asked to type the learner's name first.",
        "ทุกคนที่เพิ่มเพื่อน DeepDistrict จะเห็น 6 ปุ่มนี้ใต้แชท ผู้ปกครองที่เชื่อมแล้วได้คำตอบของลูกตัวเอง คนที่ยังไม่เชื่อมจะได้รับคำแนะนำให้พิมพ์ชื่อนักเรียนก่อน") + "</p>" +
      '<ul class="rmx__list">' + RM_BTNS.map(function (b) { return "<li><span>" + b[0] + "</span><b>" + L(b[2], b[1]) + "</b> — " + L(b[3], b[4]) + "</li>"; }).join("") + "</ul>" +
      '<div class="btnrow"><button type="button" class="btn btn--primary" data-act="line-richmenu">🧩 ' + L("Put this menu in LINE", "ตั้งเมนูนี้ใน LINE") + "</button>" +
      '<label class="btn">🖼 ' + L("Use my own picture…", "ใช้รูปของฉันเอง…") + '<input type="file" accept="image/png,image/jpeg" hidden data-rm-file></label>' +
      '<button type="button" class="btn btn--ghost" data-act="line-richmenu-off">' + L("Remove the menu", "เอาเมนูออก") + "</button></div>" +
      '<details class="rmx__prompt"><summary>' + L("Make your own picture with an AI image tool (ready prompt)", "ทำรูปเมนูเองด้วย AI วาดรูป (มี prompt ให้พร้อม)") + "</summary>" +
      '<p class="muted small">' + L("Paste this into an image tool, save the picture, then press \"Use my own picture\". The buttons stay in the same places.", "คัดลอกข้อความนี้ไปใช้กับเครื่องมือ AI วาดรูป บันทึกรูป แล้วกด \"ใช้รูปของฉันเอง\" ตำแหน่งปุ่มยังเหมือนเดิม") + "</p>" +
      '<textarea readonly rows="7" class="rmx__text" data-rm-prompt>' + esc(RM_PROMPT) + '</textarea><button type="button" class="btn btn--xs" data-rm-copy>📋 ' + L("Copy", "คัดลอก") + "</button></details></div></div></section>";
  }
  function richMenu(image) {
    return A.api("GET", "line/season").then(function (r) {
      var se = r && r.season;
      if (se && se.mode === "all" && !confirm(L("Everyone now has your own menu “" + se.title + "”.\nPut the standard 6-button menu in its place?\n(Your menu stays in the library — you can send it again any time.)",
        "ตอนนี้ลูกค้าทุกคนเห็นเมนูที่คุณออกแบบเอง “" + se.title + "”\nจะเปลี่ยนเป็นเมนูมาตรฐาน 6 ปุ่มแทนไหม?\n(เมนูของคุณยังอยู่ในคลัง ส่งกลับไปใช้ได้ทุกเมื่อ)"))) return;
      return richMenuGo(image);
    }, function () { return richMenuGo(image); });
  }
  function richMenuGo(image) {
    A.toast(L("Setting the LINE menu…", "กำลังตั้งเมนู LINE…"));
    return A.api("POST", "line/richmenu", image ? { image: image } : {}).then(function (r) {
      if (r.ok) { A.toast("✅ " + L("The menu is now in LINE for everyone (open the chat again to see it).", "ตั้งเมนูใน LINE ให้ทุกคนแล้ว (ปิดแล้วเปิดแชทใหม่เพื่อดู)")); A.route(); return; }
      var NAMES = { site: L("web address (https)", "ที่อยู่เว็บไซต์ (https)"), image: L("picture", "รูป"), create: L("create the menu", "สร้างเมนู"), picture: L("upload the picture", "อัปโหลดรูป"), "default": L("show it to everyone", "ตั้งให้ทุกคนเห็น") };
      alert(L("The LINE menu was not set:", "ตั้งเมนู LINE ไม่สำเร็จ:") + "\n" + r.steps.map(function (x) { return (x.ok ? "✅ " : "❌ ") + (NAMES[x.step] || x.step) + (x.info ? " — " + x.info : ""); }).join("\n"));
    }).catch(function (e) { A.toast(e.message, "err"); });
  }
  A.lineRichMenu = richMenu;
  function ownPicture(file) {         // any picture → 2500 × 1686 JPEG (cover), shown first, then sent
    if (!file) return;
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      var r = img.width / img.height;
      if (Math.abs(r - 2500 / 1686) > 0.08 && !confirm(L("This picture is not 2500 × 1686 (3:2). It will be cropped to fit — buttons may not match. Continue?", "รูปนี้ไม่ใช่ขนาด 2500 × 1686 (3:2) ระบบจะครอปให้พอดี ปุ่มอาจไม่ตรง ทำต่อไหม?"))) return;
      var c = document.createElement("canvas"); c.width = 2500; c.height = 1686;
      var k = Math.max(2500 / img.width, 1686 / img.height), w = img.width * k, h = img.height * k;
      c.getContext("2d").drawImage(img, (2500 - w) / 2, (1686 - h) / 2, w, h);
      var q = 0.88, data = c.toDataURL("image/jpeg", q);
      while (data.length * 0.75 > 1000000 && q > 0.4) { q -= 0.08; data = c.toDataURL("image/jpeg", q); }
      var pic = $("[data-rm-img]"); if (pic) { pic.src = data; $("[data-rm-cap]").textContent = L("Your picture (not sent yet)", "รูปของคุณ (ยังไม่ได้ส่ง)"); }
      if (confirm(L("Use this picture as the LINE menu for everyone?", "ใช้รูปนี้เป็นเมนู LINE ให้ทุกคนไหม?"))) richMenu(data);
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }
  document.addEventListener("change", function (e) { if (e.target.matches && e.target.matches("[data-rm-file]")) { ownPicture(e.target.files[0]); e.target.value = ""; } });
  document.addEventListener("click", function (e) {
    if (!e.target.closest("[data-rm-copy]")) return;
    var t = $("[data-rm-prompt]"); t.select();
    (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(function () { A.toast(L("Copied", "คัดลอกแล้ว")); }, function () { document.execCommand("copy"); A.toast(L("Copied", "คัดลอกแล้ว")); });
  });

  function editLine() {
    var ln = last.line;
    A.form({
      title: "LINE Official Account",
      intro: esc(L("From LINE Developers → your Messaging API channel. The token and secret are kept on the server and never shown again; leave them empty to keep the saved ones.", "จาก developers.line.biz/console → ช่อง Messaging API ของคุณ ระบบตรวจกับ LINE ก่อนบันทึก และเก็บ token และ secret ไว้บนเซิร์ฟเวอร์และจะไม่แสดงอีก เว้นว่างไว้หากต้องการใช้ค่าเดิม")),
      fields: [
        { name: "token", label: "Channel access token (long-lived) — " + L("Messaging API tab, bottom", "แท็บ Messaging API ล่างสุด"), type: "password", autocomplete: "new-password", required: !ln.configured },
        { name: "secret", label: "Channel secret — " + L("Basic settings tab", "แท็บ Basic settings"), type: "password", autocomplete: "new-password", required: !ln.hasSecret },
        { name: "basicId", label: L("LINE ID of the account (e.g. @123abcde)", "LINE ID ของบัญชี (เช่น @123abcde)"), value: ln.basicId },
        { name: "liffId", label: L("LIFF ID (optional, for opening the portal inside LINE)", "LIFF ID (ไม่บังคับ สำหรับเปิดระบบใน LINE)"), value: ln.liffId }
      ],
      extra: ln.configured ? '<button type="button" class="btn btn--danger" data-line-clear>' + L("Remove LINE", "ลบการตั้งค่า LINE") + "</button>" : "",
      onSave: function (v) {
        return A.api("POST", "line/config", v).then(function () { A.toast(L("Saved", "บันทึกแล้ว")); return A.load(); }).then(function () { A.route(); setTimeout(autoSetup, 400); }).catch(function (e) { A.toast(e.message, "err"); return false; });
      }
    });
    var c = $("[data-line-clear]");
    if (c) c.addEventListener("click", function () {
      if (!confirm(L("Remove the LINE settings? Linked people stay linked if you add the same account again.", "ลบการตั้งค่า LINE? ผู้ที่เชื่อมไว้จะยังเชื่อมอยู่หากใส่บัญชีเดิมอีกครั้ง"))) return;
      A.api("POST", "line/config", { clear: true }).then(function () { $("dialog.modal").remove(); A.load().then(function () { A.route(); }); });
    });
  }

  /* ------------------------------------------------------------ installable app (PWA) */
  var installEvt = null;
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); installEvt = e; showInstall(); });
  window.addEventListener("appinstalled", function () { installEvt = null; showInstall(); });
  function standalone() { return (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true; }
  function showInstall() {
    $$('[data-act="install"]').forEach(function (b) { b.hidden = !installEvt; });
    var tip = $("[data-ios-tip]"), ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (tip) {
      tip.hidden = standalone() || !(ios || !installEvt);
      tip.textContent = standalone() ? "" : ios
        ? L("iPhone / iPad: open this page in Safari, tap Share ⬆ then \"Add to Home Screen\". DeepDistrict then opens like an app.", "iPhone / iPad: เปิดหน้านี้ใน Safari กดปุ่มแชร์ ⬆ แล้วเลือก \"เพิ่มไปยังหน้าจอโฮม\" DeepDistrict จะเปิดได้เหมือนแอป")
        : L("To install: open the browser menu (⋮) and choose \"Install app\" or \"Add to Home screen\".", "วิธีติดตั้ง: เปิดเมนูของเบราว์เซอร์ (⋮) แล้วเลือก \"ติดตั้งแอป\" หรือ \"เพิ่มลงในหน้าจอหลัก\"");
    }
  }
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  }
  if (standalone()) document.documentElement.classList.add("is-app");

  /* ------------------------------------------------------------ actions */
  var prev = A.onAct;
  A.onAct = function (act, b, ev) {
    if (act === "inbox-read") A.api("POST", "inbox/read").then(function () { A.db.inboxUnread = 0; A.updateBell(); $$(".inbox__item.is-new").forEach(function (li) { li.classList.remove("is-new"); }); });
    else if (act === "line-link") linkLine();
    else if (act === "line-unlink") { if (confirm(L("Stop LINE messages and disconnect?", "หยุดรับข้อความทาง LINE และยกเลิกการเชื่อม?"))) A.api("POST", "line/unlink").then(A.load).then(function () { A.route(); }); }
    else if (act === "line-config") editLine();
    else if (act === "line-auto") autoSetup();
    else if (act === "line-richmenu") richMenu();
    else if (act === "line-richmenu-off") { if (confirm(L("Remove the DeepDistrict menu from LINE for everyone?", "เอาเมนู DeepDistrict ออกจาก LINE ของทุกคน?"))) A.api("POST", "line/richmenu", { remove: true }).then(function () { A.toast(L("Menu removed", "เอาเมนูออกแล้ว")); A.route(); }).catch(function (e) { A.toast(e.message, "err"); }); }
    else if (act === "notify-settings") { if (last) editSettings(); else A.api("GET", "notify").then(function (d) { last = d; editSettings(); }); }
    else if (act === "line-code-for") A.lineCodeFor(b.getAttribute("data-id"));
    else if (act === "line-unlink-for") { if (confirm(L("Disconnect LINE for this person? Messages stop; they can connect again with a new code.", "ยกเลิกการเชื่อม LINE ของคนนี้? จะหยุดส่งข้อความ และเชื่อมใหม่ได้ด้วยรหัสใหม่"))) A.api("POST", "line/unlink-for", { userId: b.getAttribute("data-id") }).then(A.load).then(function () { A.route(); }); }
    else if (act === "line-send") sendDialog(b && b.getAttribute("data-id") ? b.getAttribute("data-id").split(",") : null);
    else if (act === "line-later") { try { localStorage.setItem("dd-line-later", A.me.id); } catch (x) { /* private window */ } A.route(); }
    else if (act === "sum-preview") previewSummary(b.getAttribute("data-id"));
    else if (act === "sum-resend") A.api("POST", "line/summary/resend", { sessionId: b.getAttribute("data-id") }).then(function () { A.toast(L("Summary sent again", "ส่งสรุปอีกครั้งแล้ว")); setTimeout(A.route, 2000); }).catch(function (e) { A.toast(e.message, "err"); });
    else if (act === "line-test") A.api("POST", "line/test").then(function () { A.toast(L("Test message queued — check your LINE.", "ส่งข้อความทดสอบแล้ว — ตรวจสอบใน LINE")); setTimeout(A.route, 2500); }).catch(function (e) { A.toast(e.message, "err"); });
    else if (act === "notify-run") A.api("POST", "notify/run").then(function () { A.toast(L("Sending…", "กำลังส่ง…")); setTimeout(A.route, 2500); }).catch(function (e) { A.toast(e.message, "err"); });
    else if (act === "install" && installEvt) { installEvt.prompt(); installEvt.userChoice.then(function () { installEvt = null; showInstall(); }); }
    else if (prev) prev(act, b, ev);
  };
  // the route renders fresh HTML each time: re-apply the install button state and the badge
  var route = A.route;
  A.route = function (to) { var r = route.apply(A, arguments); if (!to) { showInstall(); A.updateBell(); } return r; };
})();
