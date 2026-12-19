/* ==========================================================================
   LINE contacts (admin): everyone who added or wrote to the centre's LINE account.
   Match a contact to a parent or learner → they get ONE message and tap "ยินยอม" (PDPA consent) → linked.
   Hide (no replies, no messages) · Delete (name, picture, last message removed; consent records kept as proof).
   Blocking is done in the LINE OA app (LINE does not let other systems block people).
   ========================================================================== */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc, $ = A.$, $$ = A.$$;
  var data = null, filter = "all", term = "", friendsNote = false;

  function ago(iso) {
    var s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 90) return L("just now", "เมื่อสักครู่");
    if (s < 3600) return L(Math.round(s / 60) + " min ago", Math.round(s / 60) + " นาทีที่แล้ว");
    if (s < 86400) return L(Math.round(s / 3600) + " h ago", Math.round(s / 3600) + " ชม.ที่แล้ว");
    return A.fmtDate(iso.slice(0, 10), { day: "numeric", month: "short" });
  }
  function who(id) {
    var u = A.byId("users", id); if (!u) return L("(removed)", "(ถูกลบแล้ว)");
    var kids = u.role === "parent" ? (A.db.users || []).filter(function (x) { return x.guardianId === id; }).map(function (x) { return x.nick || x.name; }) : [];
    return (u.nick || u.name) + (u.role === "parent" ? L(" — parent of ", " — ผู้ปกครองของ ") + (kids.join(", ") || "–") : L(" — learner", " — นักเรียน"));
  }
  function state(c) {
    if (c.hidden) return "hidden";
    if (!c.followed) return "blocked";
    if (c.linked.some(function (l) { return l.agreed; })) return "linked";
    if (c.waiting || c.linked.length) return "waiting";
    if (c.stopped) return "stopped";
    return "todo";
  }
  var ST = {
    todo: ["Not matched", "ยังไม่จับคู่", ""], waiting: ["Waiting for their OK", "รอเขากดยินยอม", "badge--noshow"],
    linked: ["Connected", "เชื่อมแล้ว", "badge--done"], blocked: ["Blocked us", "บล็อกเราแล้ว", ""], stopped: ["Stopped messages", "หยุดรับข้อความแล้ว", "badge--stopped"], hidden: ["Hidden", "ซ่อนอยู่", ""]
  };
  function avatar(c) {
    return c.picture ? '<img class="lcx__pic" src="' + esc(c.picture) + '" alt="" data-i="' + esc((c.name || "?").slice(0, 1).toUpperCase()) + '" referrerpolicy="no-referrer" loading="lazy">'
      : '<span class="lcx__pic lcx__pic--txt" aria-hidden="true">' + esc((c.name || "?").slice(0, 1).toUpperCase()) + "</span>";
  }

  /* ---------- automatic check when the LINE pages open: is LINE really connected? ---------- */
  A.lineStatus = function (el) {
    if (!el) return;
    el.innerHTML = '<p class="lst__head">⏳ ' + L("Checking the LINE connection…", "กำลังตรวจการเชื่อมต่อ LINE…") + "</p>";
    A.api("GET", "line/check").then(function (r) {
      if (!r.configured) {
        el.innerHTML = '<p class="lst__head lst__head--bad">⚠️ ' + L("LINE is not connected yet", "ยังไม่ได้เชื่อม LINE") + '</p><p class="muted">' + L("Paste the Channel access token and Channel secret once — everything else is set up automatically.", "วาง Channel access token และ Channel secret ครั้งเดียว ที่เหลือระบบตั้งค่าให้อัตโนมัติ") +
          '</p><a class="btn btn--primary" href="#/notify">' + L("Connect LINE", "เชื่อม LINE") + "</a>"; return;
      }
      var rows = [
        [r.tokenOk, L("LINE account", "บัญชี LINE"), r.tokenOk ? esc(r.account.name) + " (" + esc(r.account.basicId) + ")" : L("the saved token does not work", "token ที่บันทึกไว้ใช้ไม่ได้"), r.tokenOk ? "" : '<a class="btn btn--xs btn--primary" href="#/notify">' + L("Paste a new token", "ใส่ token ใหม่") + "</a>"],
        [r.tokenOk && r.webhookOk && r.webhookActive && r.hasSecret, L("Messages from LINE reach DeepDistrict", "LINE ส่งข้อความเข้าระบบได้"),
          !r.tokenOk ? "–" : !r.hasSecret ? L("channel secret missing", "ยังไม่ได้ใส่ channel secret") : !r.webhookOk ? L("webhook not set", "ยังไม่ได้ตั้ง webhook") : !r.webhookActive ? L("\"Use webhook\" is off in LINE Developers", "ยังไม่ได้เปิด \"Use webhook\" ใน LINE Developers") : L("on", "เปิดอยู่"),
          r.tokenOk && (!r.webhookOk || !r.webhookActive) ? '<button type="button" class="btn btn--xs btn--primary" data-act="line-auto">⚡ ' + L("Fix automatically", "แก้ไขอัตโนมัติ") + "</button>" : ""],
        [null, L("Last message received", "ข้อความล่าสุดที่เข้ามา"), r.lastWebhook ? esc(new Date(r.lastWebhook * 1000).toLocaleString(A.lang === "th" ? "th-TH" : "en-GB", { dateStyle: "medium", timeStyle: "short" })) : L("none yet", "ยังไม่มี"), ""],
        [r.tokenOk ? !!r.richMenu : null, L("Menu in LINE", "เมนูใน LINE"), r.richMenu ? L("set", "ตั้งแล้ว") : L("not set yet", "ยังไม่ได้ตั้ง"),
          r.tokenOk && !r.richMenu ? '<button type="button" class="btn btn--xs btn--primary" data-act="line-richmenu">🧩 ' + L("Set it automatically", "ตั้งเมนูอัตโนมัติ") + "</button>" : ""],
        [r.used < r.quota, L("Messages this month", "ข้อความเดือนนี้"), r.used + " / " + r.quota, ""]
      ];
      if (r.replyErr && r.replyErr.at > Date.now() / 1000 - 7 * 86400 && !(r.replyOk > r.replyErr.at))   // r77.045: gone once a later answer got through   // r77.009: LINE refused an automatic answer (the person saw nothing)
        rows.push([false, L("An automatic answer was refused by LINE", "LINE ไม่รับคำตอบอัตโนมัติ"),
          "HTTP " + esc(String(r.replyErr.code)) + " · " + esc(new Date(r.replyErr.at * 1000).toLocaleString(A.lang === "th" ? "th-TH" : "en-GB", { dateStyle: "medium", timeStyle: "short" })),
          '<small class="muted">' + esc(String(r.replyErr.body || "").slice(0, 160)) + "<br>" + L("Details are in that person's chat (LINE → Chats). If this happened before an update, it goes away by itself after the next automatic answer.", "ดูรายละเอียดในแชทของคนนั้น (LINE → แชท) ถ้าเกิดก่อนอัปเดต ข้อความนี้จะหายเองหลังมีคำตอบอัตโนมัติครั้งถัดไป") + "</small>"]);
      if (r.badSecretAt && r.badSecretAt > (r.lastWebhook || 0))   // LINE knocks but the saved channel secret is wrong: nothing gets in
        rows.splice(2, 0, [false, L("LINE messages are refused", "ข้อความจาก LINE ถูกปฏิเสธ"), L("the saved Channel secret does not match", "Channel secret ที่บันทึกไว้ไม่ตรง"),
          '<a class="btn btn--xs btn--primary" href="#/notify">' + L("Paste the Channel secret again", "วาง Channel secret ใหม่") + "</a>" +
          '<br><small class="muted">' + L("LINE Developers → your channel → Basic settings → Channel secret. Until then no chats, no menu replies and no new people arrive.", "LINE Developers → channel ของเรา → Basic settings → Channel secret จนกว่าจะแก้ แชท การตอบเมนู และรายชื่อคนใหม่จะไม่เข้าระบบ") + "</small>"]);
      var wh = ""; try { wh = r.webhookUrl ? new URL(r.webhookUrl).host : ""; } catch (e) {}
      var LIVE = ["deepdistrict.si", "www.deepdistrict.si", "deepdistrict.pythonanywhere.com"];   // one server: deepdistrict.si is served by the hosting address
      if (wh && wh !== location.host && !(LIVE.indexOf(wh) >= 0 && LIVE.indexOf(location.host) >= 0))       // r77.006: this back office is not where LINE sends the chats (e.g. the copy on this computer)
        rows.splice(2, 0, [false, L("People and chats from LINE go to", "คนและแชทจาก LINE ถูกส่งไปที่"), esc(wh),
          '<a class="btn btn--xs btn--primary" href="https://' + esc(wh) + '/admin/#/line" target="_blank" rel="noopener">' + L("Open that back office", "เปิดหลังบ้านนั้น") + "</a>" +
          '<br><small class="muted">' + L("This back office (" + esc(location.host) + ") is a copy: new LINE people and chats show up only there.", "หลังบ้านนี้ (" + esc(location.host) + ") เป็นสำเนา คนใหม่และแชทจาก LINE จะขึ้นที่นั่นเท่านั้น") + "</small>"]);
      var bad = rows.filter(function (x) { return x[0] === false; }).length;
      el.innerHTML = '<p class="lst__head ' + (bad ? "lst__head--bad" : "lst__head--ok") + '">' + (bad ? "⚠️ " + L(bad + " thing(s) to fix", "ต้องแก้ไข " + bad + " รายการ") : "✅ " + L("LINE is connected and working", "LINE เชื่อมต่อและพร้อมใช้งาน")) +
        ' <button type="button" class="btn btn--xs" data-lst-again>↻ ' + L("Check again", "ตรวจอีกครั้ง") + "</button></p>" +
        '<ul class="lst">' + rows.map(function (x) { return "<li>" + (x[0] === true ? "✅" : x[0] === false ? "❌" : "ℹ️") + " <span>" + x[1] + '</span> <b>' + x[2] + "</b> " + x[3] + "</li>"; }).join("") + "</ul>";
    }).catch(function (e) { el.innerHTML = '<p class="lst__head lst__head--bad">⚠️ ' + esc(e.message) + "</p>"; });
  };
  document.addEventListener("click", function (e) { var b = e.target.closest("[data-lst-again]"); if (b) A.lineStatus(b.closest("[data-lst]")); });

  A.lineTabs = function (on) {
    var n = A.db && A.db.enquiriesNew || 0;
    var T = [["linechat", "#/linechat", "💬", "Chat", "แชท"], ["line", "#/line", "👥", "Everyone on LINE", "ทุกคนใน LINE"], ["linekit", "#/linekit", "📲", "Menu & course cards", "เมนูและคอร์สในแชท"],
      ["notify", "#/notify", "⚙️", "Settings & main menu", "ตั้งค่าและเมนูหลัก"], ["linetest", "#/linetest", "🧪", "Test LINE", "ทดสอบ LINE"], ["inbox", "#/inbox", "🔔", "My notifications", "การแจ้งเตือนของฉัน"]];
    return '<nav class="tabs lst-tabs">' + T.map(function (t) {
      return '<a class="tab' + (on === t[0] ? " is-on" : "") + '" href="' + t[1] + '">' + t[2] + " " + L(t[3], t[4]) + (t[0] === "linekit" && n ? ' <b class="nav-badge">' + n + "</b>" : "") + (t[0] === "linechat" && A.db && A.db.lineChatUnread ? ' <b class="nav-badge">' + A.db.lineChatUnread + "</b>" : "") + "</a>";
    }).join("") + (A.verLabel ? '<span class="lst-tabs__ver">' + A.esc(A.verLabel) + "</span>" : "") + "</nav>";
  };

  A.pages.line = function () {
    return {
      title: L("Everyone on LINE", "ทุกคนใน LINE"),
      actions: '<button type="button" class="btn btn--primary" data-act="line-send">💬 ' + L("Send a message", "ส่งข้อความ") + "</button>" +
        '<button type="button" class="btn" data-lcload>⬇️ ' + L("Load LINE friends", "ดึงรายชื่อเพื่อน LINE") + "</button>",
      html: A.lineTabs("line") + '<section class="box lst-box" data-lst></section>' +
        '<section class="box"><div data-lcx><p class="muted">' + L("Loading…", "กำลังโหลด…") + "</p></div></section>" +
        '<details class="box lcx-howto"><summary>❓ ' + L("How does it work? (3 steps)", "ใช้งานอย่างไร? (3 ขั้นตอน)") + "</summary>" +
        
        '<ol class="lcx-steps"><li><b>' + L("Everyone on DeepDistrict\'s LINE appears here", "ทุกคนใน LINE ของ DeepDistrict ขึ้นที่นี่") + "</b><span>" + L("People who added the account or wrote to it are loaded automatically when this page opens.", "คนที่เพิ่มเพื่อนหรือทักแชทจะถูกดึงมาให้อัตโนมัติเมื่อเปิดหน้านี้") + "</span></li>" +
        "<li><b>" + L("Press 🔗 Connect", "กด 🔗 เชื่อม") + "</b><span>" + L("Choose 👪 A parent or 🎓 The learner, then tap the learner\'s name. 💡 shows who it probably is.", "เลือก 👪 ผู้ปกครอง หรือ 🎓 นักเรียนเอง แล้วแตะชื่อนักเรียน 💡 ช่วยบอกว่าน่าจะเป็นใคร") + "</span></li>" +
        "<li><b>" + L("Done — no code needed", "เสร็จ — ไม่ต้องส่งรหัส") + "</b><span>" + L("Lesson summaries go to that LINE automatically. Nothing is sent when you connect; they can stop any time in ⚙️ Settings in the chat.", "สรุปการเรียนส่งไปที่ LINE นั้นอัตโนมัติ ตอนเชื่อมไม่มีข้อความส่งไป และเขาหยุดรับเองได้ที่ ⚙️ ตั้งค่า ในแชท") + "</span></li></ol>" +
        '<details class="lcx-more"><summary>' + L("Hide, delete, block — what is the difference?", "ซ่อน ลบ บล็อก ต่างกันอย่างไร?") + "</summary><ul>" +
        "<li><b>" + L("Hide", "ซ่อน") + "</b> — " + L("not shown in the list, no automatic replies, no messages (any connection is stopped). Can be shown again.", "ไม่แสดงในรายการ ไม่ตอบอัตโนมัติ ไม่ส่งข้อความ (ยกเลิกการเชื่อมด้วย) แสดงกลับได้") + "</li>" +
        "<li><b>" + L("Delete", "ลบ") + "</b> — " + L("removes their LINE name, picture and last message from DeepDistrict and stops messages. Consent records stay (legal proof). If they write again they come back.", "ลบชื่อ LINE รูป และข้อความล่าสุดออกจากระบบ และหยุดส่งข้อความ บันทึกความยินยอมยังเก็บไว้เป็นหลักฐาน ถ้าเขาทักมาอีกจะกลับมาในรายการ") + "</li>" +
        "<li><b>" + L("Block", "บล็อก") + "</b> — " + L("done in the LINE Official Account app (LINE does not allow other systems to block): Chats → open the person → menu (⋮) → Block. Then also Hide them here.", "ทำในแอป LINE Official Account (LINE ไม่อนุญาตให้ระบบอื่นบล็อก): แชท → เปิดแชทของคนนั้น → เมนู (⋮) → บล็อก แล้วกด ซ่อน ที่นี่ด้วย") + "</li></ul></details>" +
        "</details>",
      after: function () { A.lineStatus($("[data-lst]")); load().then(autoFriends); }
    };
  };

  function load() {
    return A.api("GET", "line/contacts").then(function (d) { data = d; draw(); }).catch(function (e) { var el = $("[data-lcx]"); if (el) el.innerHTML = '<p class="alert">' + esc(e.message) + "</p>"; });
  }
  function draw() {
    var el = $("[data-lcx]"); if (!el || !data) return;
    if (!data.configured) { el.innerHTML = '<p class="note note--warn">' + L("LINE is not set up yet. ", "ยังไม่ได้ตั้งค่า LINE ") + '<a href="#/notify">' + L("Set it up first", "ตั้งค่าก่อน") + "</a></p>"; return; }
    var n = { all: 0, todo: 0, waiting: 0, linked: 0, stopped: 0, blocked: 0, hidden: 0 };
    data.contacts.forEach(function (c) { var s = state(c); n[s]++; if (s !== "hidden") n.all++; });
    var q = term.toLowerCase().trim();
    var list = data.contacts.filter(function (c) {
      var s = state(c);
      if (filter === "all" ? s === "hidden" : s !== filter) return false;
      if (!q) return true;
      return ((c.name || "") + " " + c.text + " " + c.linked.map(function (l) { return who(l.userId); }).join(" ")).toLowerCase().indexOf(q) !== -1;
    });
    var tabs = [["all", "👥 " + L("Everyone", "ทั้งหมด")], ["todo", L("Not connected", "ยังไม่เชื่อม")], ["waiting", L("Waiting", "รอยืนยัน")], ["linked", "💚 " + L("Connected", "เชื่อมแล้ว")], ["stopped", "⏸ " + L("Stopped", "หยุดรับแล้ว")], ["blocked", L("Blocked us", "บล็อกเรา")], ["hidden", L("Hidden", "ซ่อน")]];
    var ask = n.todo, sum = '<div class="lcx-sum"><p><b>👥 ' + L("Everyone on LINE: ", "ทุกคนใน LINE: ") + n.all + L("", " คน") + "</b>" +
      '<span>💚 ' + L("connected ", "เชื่อมแล้ว ") + n.linked + "</span><span>🔗 " + L("not connected ", "ยังไม่เชื่อม ") + (n.todo + n.waiting) + "</span></p>" +
      (ask ? '<button type="button" class="btn btn--primary" data-lcinvite>📨 ' + L("Ask them to connect (" + ask + ")", "ขอให้เชื่อมต่อ (" + ask + " คน)") + "</button>" : "") + "</div>" +
      '<div class="lcx-hello"><p><b>📣 ' + L("Not everyone is here?", "ยังไม่เห็นทุกคน?") + "</b> " +
        L("LINE gives the friends list only to verified accounts. Send one message to every friend with a “tap to connect” button — whoever taps shows up here.",
          "LINE ให้ดึงรายชื่อเพื่อนได้เฉพาะบัญชีที่ยืนยันแล้ว ส่งข้อความ 1 ครั้งถึงเพื่อนทุกคน มีปุ่ม “แตะเพื่อเชื่อม” ใครแตะ ชื่อจะขึ้นที่นี่ทันที") + "</p>" +
        '<button type="button" class="btn" data-lchello>📣 ' + L("Send to every friend…", "ส่งถึงเพื่อนทุกคน…") + "</button></div>";
    el.innerHTML = sum + '<div class="lcx-bar"><div class="seg lcx-tabs" role="tablist">' + tabs.map(function (t) {
        return '<button type="button" role="tab" data-lcf="' + t[0] + '" aria-selected="' + (filter === t[0]) + '"' + (filter === t[0] ? ' class="is-on"' : "") + ">" + t[1] + " <small>" + n[t[0]] + "</small></button>"; }).join("") + "</div>" +
      '<input type="search" data-lcq placeholder="' + esc(L("Search name or message…", "ค้นหาชื่อหรือข้อความ…")) + '" value="' + esc(term) + '"></div>' +
      (friendsNote ? '<p class="muted small">ℹ️ ' + L("LINE lets DeepDistrict load the whole friends list only for verified (blue/green badge) accounts — until then people appear here as soon as they add or write to the account.",
        "LINE ให้ดึงรายชื่อเพื่อนทั้งหมดได้เฉพาะบัญชีที่ยืนยันแล้ว (โล่น้ำเงิน/เขียว) — ระหว่างนี้คนจะขึ้นที่นี่ทันทีที่เพิ่มเพื่อนหรือทักแชท") + "</p>" : "") +
      '<p class="muted small">' + L("LINE messages this month: ", "ข้อความ LINE เดือนนี้: ") + data.used + " / " + data.quota + L(" · connecting uses none", " · การเชื่อมไม่ใช้ข้อความ") + "</p>" +
      (list.length ? '<ul class="lcx">' + list.map(card).join("") + "</ul>"
        : A.empty(filter === "todo" ? L("Everyone is connected. New people appear here when they add or write to DeepDistrict on LINE.", "เชื่อมครบทุกคนแล้ว คนใหม่จะขึ้นที่นี่เมื่อเพิ่มเพื่อนหรือทัก DeepDistrict ใน LINE") : filter === "all" ? L("Nobody on LINE yet. People appear here when they add or write to DeepDistrict on LINE.", "ยังไม่มีใครใน LINE คนจะขึ้นที่นี่เมื่อเพิ่มเพื่อนหรือทัก DeepDistrict ใน LINE") : L("Nobody here.", "ไม่มีรายการ")));
  }
  function card(c) {
    var s = state(c), st = ST[s];
    var link = c.linked.map(function (l) { return '<li>→ <b>' + esc(who(l.userId)) + "</b> " + (l.agreed ? '<span class="muted">✓ ' + L("agreed ", "ยินยอม ") + esc(A.fmtDate(l.agreed.slice(0, 10), { day: "numeric", month: "short", year: "numeric" })) + "</span>" : '<span class="muted">' + L("not agreed yet", "ยังไม่กดยินยอม") + "</span>") +
      (l.agreed ? ' <button class="btn btn--xs btn--primary" data-act="line-send" data-id="' + esc(l.userId) + '">💬 ' + L("Send message / picture / PDF", "ส่งข้อความ / รูป / PDF") + "</button>" : "") +
      ' <details class="dots"><summary title="' + esc(L("More", "เพิ่มเติม")) + '" aria-label="' + esc(L("More", "เพิ่มเติม")) + '">⋯</summary><div class="dots__menu">' +   // r77.011: away from Send, so it is not pressed by mistake
      '<button class="btn btn--xs btn--danger-text" data-lca="unlink" data-uid="' + esc(l.userId) + '">⛓️‍💥 ' + L("Disconnect", "ยกเลิกการเชื่อม") + "</button></div></details></li>"; }).join("");
    var wait = c.waiting && !c.linked.some(function (l) { return l.agreed; }) ? '<li>⏳ ' + L("Asked to confirm as ", "ส่งคำขอยืนยันเป็น ") + "<b>" + esc(who(c.waiting.userId)) + "</b> · " + esc(ago(new Date(c.waiting.at * 1000).toISOString())) +
      ' <button class="btn btn--xs" data-lca="cancel">' + L("Cancel", "ยกเลิก") + "</button></li>" : "";
    if (s === "stopped") link += '<li class="lcx__stop">⏸ ' + L("Stopped messages ", "หยุดรับข้อความเมื่อ ") + esc(ago(c.stopped.at)) +
      (c.stopped.userId ? L(" — was connected as ", " — เคยเชื่อมเป็น ") + "<b>" + esc(who(c.stopped.userId)) + "</b>" : "") +
      '<br><span class="muted small">' + L("“Ask to reconnect” sends them one message with an OK button. They can also type เชื่อมอีกครั้ง in the chat.", "“ขอเชื่อมใหม่” จะส่งข้อความ 1 ข้อความพร้อมปุ่มยินยอมให้เขากด หรือเขาพิมพ์ เชื่อมอีกครั้ง ในแชทเองก็ได้") + "</span></li>";
    var acts = s === "hidden" ? btn("unhide", L("Show again", "แสดงอีกครั้ง")) + btn("delete", L("Delete", "ลบ"), "danger")
      : s === "blocked" ? btn("hide", L("Hide", "ซ่อน")) + btn("delete", L("Delete", "ลบ"), "danger")
      : s === "stopped" ? (c.stopped.userId ? '<button type="button" class="btn btn--sm btn--primary" data-lca="match" data-uid="' + esc(c.stopped.userId) + '">🔄 ' + L("Ask to reconnect", "ขอเชื่อมใหม่") + "</button>" : btn("match", "🔗 " + L("Connect", "เชื่อม"), "primary")) + btn("hide", L("Hide", "ซ่อน"))
      : (s === "linked" ? btn("match", "＋ " + L("Connect another child", "เชื่อมลูกอีกคน")) : btn("match", "🔗 " + L("Connect", "เชื่อม"), "primary")) + btn("hide", L("Hide", "ซ่อน")) + btn("delete", L("Delete", "ลบ"), "danger");   // r77.012: one LINE, several children
    var why = { phone: L("phone number matches", "เบอร์โทรตรงกัน"), name: L("wrote the name", "พิมพ์ชื่อมา"), "first name": L("wrote the first name", "พิมพ์ชื่อจริงมา"), nickname: L("wrote the nickname", "พิมพ์ชื่อเล่นมา") };
    var sug = (s === "todo" || s === "waiting") && !c.waiting ? (c.suggest || []).map(function (x) {
      var w = x.why.replace(" → parent", ""), par = x.why.indexOf("→ parent") !== -1;
      return '<li class="lcx__sug">💡 ' + L("Looks like ", "น่าจะเป็น ") + "<b>" + esc(who(x.userId)) + '</b> <span class="muted">(' + esc(why[w] || w) + (par ? L(", so the parent", " จึงเลือกผู้ปกครอง") : "") + ")</span> " +
        '<button type="button" class="btn btn--xs btn--primary" data-lca="match" data-uid="' + esc(x.userId) + '">🔗 ' + L("Yes — connect", "ใช่ — เชื่อมเลย") + "</button></li>"; }).join("") : "";
    link += sug;
    return '<li class="lcx__item" data-id="' + esc(c.id) + '">' + avatar(c) + '<div class="lcx__body"><p class="lcx__name"><b>' + esc(c.name || L("(name not loaded yet)", "(ยังไม่ได้ชื่อ LINE)")) + '</b> <span class="badge ' + st[2] + '">' + L(st[0], st[1]) + "</span></p>" +
      '<p class="lcx__msg muted">💬 ' + esc(c.text || "–") + " · " + esc(ago(c.last)) + "</p>" + (link || wait ? '<ul class="lcx__links">' + link + wait + "</ul>" : "") + "</div>" +
      '<div class="lcx__act">' + acts + "</div></li>";
  }
  function btn(a, label, kind) { return '<button type="button" class="btn btn--sm' + (kind ? " btn--" + kind : "") + '" data-lca="' + a + '">' + label + "</button>"; }

  /* connect: staff choose "parent of …" or "the learner", pick the child — connected at once (no code, no message) */
  function matchDialog(c, pre) {
    var kids = (A.db.users || []).filter(function (u) { return u.role === "student" && u.active !== false; })
      .sort(function (a, b) { return (a.nick || a.name || "").localeCompare(b.nick || b.name || ""); });
    var lone = (A.db.users || []).filter(function (u) { return u.role === "parent" && u.active !== false && !kids.some(function (k) { return k.guardianId === u.id; }); });
    var preU = pre && A.byId("users", pre), mode = preU && preU.role === "student" ? "learner" : "parent", sel = "";
    if (preU) sel = preU.role === "parent" ? ((kids.filter(function (k) { return k.guardianId === preU.id; })[0] || preU).id) : preU.id;
    var ageOf = function (u) { return u.dob && A.ageOf ? A.ageOf(u.dob) : null; };
    var dlg = document.createElement("dialog"); dlg.className = "modal";
    dlg.innerHTML = '<form class="modal__box lcm" method="dialog"><header><h2>🔗 ' + L("Connect this LINE", "เชื่อม LINE นี้") + '</h2><button type="button" class="ibtn" data-x aria-label="Close">✕</button></header><div class="lcm__body">' +
      '<div class="lcm__who">' + avatar(c) + "<div><b>" + esc(c.name || "LINE") + '</b><p class="muted small">💬 ' + esc(c.text || "–") + "</p></div></div>" +
      '<p class="lcm__lbl"><b>1.</b> ' + L("This LINE belongs to", "LINE นี้เป็นของ") + '</p><div class="seg lcm__mode">' +
        '<button type="button" data-lcmm="parent">👪 ' + L("A parent", "ผู้ปกครอง") + '</button><button type="button" data-lcmm="learner">🎓 ' + L("The learner", "นักเรียนเอง") + "</button></div>" +
      '<p class="lcm__lbl"><b>2.</b> <span data-lcmq2></span></p>' +
      '<input type="search" data-lcmq placeholder="' + esc(L("Type a name or nickname…", "พิมพ์ชื่อหรือชื่อเล่น…")) + '">' +
      '<div class="lcm__list" role="radiogroup" data-lcml></div>' +
      '<p class="lcm__sum" data-lcms></p>' +
      '<p class="muted small">' + L("Connected at once — no code and no message is sent. Lesson summaries start going to this LINE. They can stop any time in ⚙️ Settings in the chat.",
        "เชื่อมทันที ไม่ต้องส่งรหัส และไม่มีข้อความส่งไปหาเขา สรุปการเรียนจะเริ่มส่งไปที่ LINE นี้ เขาหยุดรับได้เองทุกเมื่อที่ ⚙️ ตั้งค่า ในแชท") + "</p></div>" +
      '<footer class="btnrow"><button type="button" class="linkbtn small" data-lcmask>' + L("Ask them to confirm instead", "ส่งให้เขากดยืนยันเองแทน") + '</button><span class="spacer"></span><button type="button" class="btn" data-x>' + L("Cancel", "ยกเลิก") + '</button><button type="submit" class="btn btn--primary" disabled>🔗 ' + L("Connect", "เชื่อมเลย") + "</button></footer></form>";
    document.body.appendChild(dlg);
    var list = $("[data-lcml]", dlg), q = $("[data-lcmq]", dlg), go = $("button[type=submit]", dlg);
    function row(u) {
      var small = u.role === "student" && mode === "learner" && ageOf(u) !== null && ageOf(u) < 10;
      var g = u.role === "student" && u.guardianId ? A.byId("users", u.guardianId) : null;
      var sub = u.role === "parent" ? L("parent (no learner yet)", "ผู้ปกครอง (ยังไม่มีนักเรียน)") : (u.nick && u.nick !== u.name ? u.name + " · " : "") + (g ? L("parent: ", "ผู้ปกครอง: ") + (g.nick || g.name) : L("no parent record", "ไม่มีข้อมูลผู้ปกครอง"));
      var on = A.lineState && A.lineState(mode === "parent" && g ? g.id : u.id) === "ok";
      return '<label data-lcmn="' + esc(((u.nick || "") + " " + (u.name || "") + " " + (g ? (g.nick || "") + " " + g.name : "")).toLowerCase()) + '"' + (small ? ' class="is-off"' : "") + '><input type="radio" name="uid" value="' + esc(u.id) + '"' + (small ? " disabled" : u.id === sel ? " checked" : "") + "> <span><b>" + esc(u.nick || u.name) + "</b>" + (A.exTag ? A.exTag(u) : "") +
        '<small class="muted">' + esc(sub) + (small ? " · " + L("under 10: choose “A parent”", "ต่ำกว่า 10 ปี: เลือก “ผู้ปกครอง”") : "") + (on ? " · ✓ " + L("already on another LINE", "เชื่อม LINE อื่นอยู่แล้ว") : "") + "</small></span></label>";
    }
    function paint() {
      $$("[data-lcmm]", dlg).forEach(function (b) { var on = b.getAttribute("data-lcmm") === mode; b.setAttribute("aria-pressed", on); });
      $("[data-lcmq2]", dlg).textContent = mode === "parent" ? L("Parent of which learner?", "ผู้ปกครองของนักเรียนคนไหน?") : L("Which learner?", "นักเรียนคนไหน?");
      list.innerHTML = kids.concat(mode === "parent" ? lone : []).map(row).join("") || '<p class="muted small" style="padding:10px">' + L("No learners yet.", "ยังไม่มีนักเรียน") + "</p>";
      narrow(); summary();
    }
    function narrow() { var t = q.value.toLowerCase().trim(); $$("[data-lcmn]", list).forEach(function (l) { l.hidden = t && l.getAttribute("data-lcmn").indexOf(t) === -1; }); }
    function summary() {
      var r = $("input[name=uid]:checked", list), u = r && A.byId("users", r.value), el = $("[data-lcms]", dlg);
      go.disabled = !u;
      if (!u) { el.innerHTML = ""; return; }
      var g = u.role === "student" && u.guardianId ? A.byId("users", u.guardianId) : null;
      el.innerHTML = "✅ <b>" + esc(c.name || "LINE") + "</b> = " + (u.role === "parent" ? L("parent ", "ผู้ปกครอง ") + "<b>" + esc(u.nick || u.name) + "</b>"
        : mode === "parent" ? L("parent of ", "ผู้ปกครองของ ") + "<b>" + esc(u.nick || u.name) + "</b>" + (g ? ' <span class="muted">(' + esc(g.nick || g.name) + (kids.filter(function (k) { return k.guardianId === g.id; }).length > 1 ? L(" — covers all their children", " — รวมลูกทุกคน") : "") + ")</span>" : "")
        : L("learner ", "นักเรียน ") + "<b>" + esc(u.nick || u.name) + "</b>");
    }
    function close() { dlg.close(); dlg.remove(); }
    $$("[data-x]", dlg).forEach(function (b) { b.addEventListener("click", close); });
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
    dlg.addEventListener("click", function (e) {
      var m = e.target.closest("[data-lcmm]"); if (m) { mode = m.getAttribute("data-lcmm"); var r = $("input[name=uid]:checked", list); sel = r ? r.value : sel; paint(); return; }
      if (e.target.closest("[data-lcmask]")) { var r2 = $("input[name=uid]:checked", list); close(); askDialog(c, r2 ? r2.value : pre); }
    });
    list.addEventListener("change", summary);
    q.addEventListener("input", narrow);
    dlg.addEventListener("submit", function (e) {
      e.preventDefault();
      var r = $("input[name=uid]:checked", list); if (!r) return;
      go.disabled = true;
      A.api("POST", "line/contacts/link", { lineUserId: c.id, userId: r.value, as: mode }).then(function () {
        close(); A.toast("💚 " + L("Connected — lesson news now goes to this LINE", "เชื่อมแล้ว — ข่าวการเรียนจะส่งไปที่ LINE นี้")); filter = "linked"; return A.load().then(load);
      }).catch(function (x) { go.disabled = false; A.toast(x.message, "err"); });
    });
    paint(); dlg.showModal(); q.focus();
    var on = $("input[name=uid]:checked", list); if (on) on.closest("label").scrollIntoView({ block: "nearest" });
  }

  /* the older way, kept for when staff are not sure: they get ONE message and tap ยินยอม */
  function askDialog(c, pre) {
    var u = pre && A.byId("users", pre);
    if (!u) return A.toast(L("Choose who this is first.", "เลือกก่อนว่าคนนี้คือใคร"), "err");
    if (!confirm(L("Send " + (c.name || "LINE") + " one message asking them to confirm they are " + who(u.id) + "? Uses 1 LINE message.", "ส่งข้อความ 1 ข้อความให้ " + (c.name || "LINE") + " กดยืนยันว่าเป็น " + who(u.id) + " ไหม? (ใช้ 1 ข้อความ)"))) return;
    A.api("POST", "line/contacts/match", { lineUserId: c.id, userId: u.id }).then(function () {
      A.toast(L("Sent — waiting for them to tap ยินยอม in LINE", "ส่งแล้ว — รอเขาแตะ ยินยอม ใน LINE")); filter = "waiting"; load();
    }).catch(function (x) { A.toast(x.message, "err"); });
  }

  /* opening the page also pulls in everyone on the LINE account (quietly; once per sign-in) */
  function autoFriends() {
    try { if (sessionStorage.getItem("dd-line-friends")) return; sessionStorage.setItem("dd-line-friends", "1"); } catch (e) {}
    if (!data || !data.configured) return;
    var got = 0;
    (function round(k) {
      A.api("POST", "line/friends/load").then(function (r) {
        if (r.reason === "not_allowed") { friendsNote = true; draw(); return; }
        got += r.added || 0;
        if (r.more > 0 && k < 20) return round(k + 1);           // all of them, 150 at a time
        if (got) { A.toast("👪 " + L(got + " new people from LINE", "ดึงรายชื่อใหม่จาก LINE " + got + " คน")); load(); }
      }).catch(function () {});
    })(0);
  }
  /* one LINE message to everyone not connected yet: "reply with your child's name" — staff then press 🔗 Connect */
  function invite(btn) {
    var k = data.contacts.filter(function (c) { return state(c) === "todo"; }).length, left = data.quota - data.used;
    if (!k) return;
    if (k > left) return alert(L("Not enough LINE messages left this month: " + k + " needed, " + Math.max(left, 0) + " left.", "ข้อความ LINE เดือนนี้เหลือไม่พอ: ต้องใช้ " + k + " เหลือ " + Math.max(left, 0)));
    if (!confirm(L("Send " + k + " people a short LINE message asking them to reply with the learner's name?\n\nUses " + k + " of the " + left + " LINE messages left this month. When they reply, they appear here with 💡 — press 🔗 Connect.",
      "ส่งข้อความ LINE สั้น ๆ ถึง " + k + " คน ขอให้พิมพ์ชื่อนักเรียนตอบกลับ?\n\nใช้ข้อความ " + k + " จากที่เหลือ " + left + " ของเดือนนี้ เมื่อเขาตอบ ชื่อจะขึ้นที่นี่พร้อม 💡 แล้วกด 🔗 เชื่อม"))) return;
    btn.disabled = true;
    A.api("POST", "line/contacts/invite", { ids: data.contacts.filter(function (c) { return state(c) === "todo"; }).map(function (c) { return c.id; }) }).then(function (r) {
      A.toast("📨 " + L("Sent to " + r.sent + " people", "ส่งคำขอแล้ว " + r.sent + " คน")); load();
    }).catch(function (x) { A.toast(x.message, "err"); btn.disabled = false; });
  }
  /* every friend of the account gets one card with a "tap to connect" button (LINE broadcast) */
  function hello(btn) {
    btn.disabled = true; var t = btn.textContent; btn.textContent = L("Checking with LINE…", "กำลังตรวจกับ LINE…");
    A.api("GET", "line/contacts/hello").then(function (r) {
      var f = r.friends, left = r.left;
      var msg = L("Send a “tap to connect” card to every friend of DeepDistrict on LINE", "ส่งการ์ด “แตะเพื่อเชื่อม” ถึงเพื่อนทุกคนของ DeepDistrict ใน LINE") +
        (f != null ? L(" (about " + f + " people)", " (ประมาณ " + f + " คน)") : "") + "?\n\n" +
        (f != null ? L("Uses about " + f + " LINE messages", "ใช้ข้อความประมาณ " + f + " ข้อความ") + (left != null && left >= 0 ? L(" — " + left + " left this month.", " — เดือนนี้เหลือ " + left) : "") + "\n" : L("LINE did not say how many friends there are yet (it counts a day late).\n", "LINE ยังไม่บอกจำนวนเพื่อน (นับช้า 1 วัน)\n")) +
        (r.lastSent ? L("Last sent: ", "ส่งครั้งล่าสุด: ") + A.fmtDate(r.lastSent.slice(0, 10)) + "\n" : "") +
        L("Whoever taps the button shows up in this list — then press 🔗 Connect.", "ใครแตะปุ่ม จะขึ้นในรายการนี้ แล้วกด 🔗 เชื่อม");
      if (f != null && left != null && left >= 0 && left < f) { alert(L("Not enough LINE messages left this month.", "ข้อความ LINE เดือนนี้เหลือไม่พอ") + "\n" + left + " / " + f); return; }
      if (!confirm(msg)) return;
      return A.api("POST", "line/contacts/hello", {}).then(function () { A.toast("📣 " + L("Sent — people appear here as they tap", "ส่งแล้ว — ใครแตะ จะขึ้นที่นี่")); });
    }).catch(function (x) { A.toast(x.message, "err"); }).then(function () { btn.disabled = false; btn.textContent = t; });
  }
  function loadFriends(btn) {
    btn.disabled = true; var t = btn.textContent; btn.textContent = L("Loading from LINE…", "กำลังดึงจาก LINE…");
    A.api("POST", "line/friends/load").then(function (r) {
      if (r.reason === "not_allowed") alert(L("LINE gives the full friends list only to verified (blue / green badge) or premium accounts. Until then, people appear here when they add the account or send a message — ask parents to send \"hello\" once.\n\nFaster: press 📣 Send to every friend — whoever taps shows up here.",
        "LINE ให้ดึงรายชื่อเพื่อนทั้งหมดได้เฉพาะบัญชีที่ยืนยันแล้ว (โล่สีน้ำเงิน / เขียว) หรือพรีเมียม ระหว่างนี้รายชื่อจะขึ้นเมื่อมีคนเพิ่มเพื่อนหรือทักมา — ขอให้ผู้ปกครองทัก \"สวัสดี\" มา 1 ครั้ง\n\nเร็วกว่า: กด 📣 ส่งถึงเพื่อนทุกคน — ใครแตะ ชื่อจะขึ้นที่นี่"));
      else if (r.reason) A.toast("LINE: " + r.reason, "err");
      else { A.toast(L(r.added + " new names loaded (" + r.total + " friends)", "ดึงชื่อใหม่ " + r.added + " คน (เพื่อนทั้งหมด " + r.total + " คน)") + (r.more > 0 ? L(" — press again for more", " — กดอีกครั้งเพื่อดึงต่อ") : "")); filter = "all"; load(); }
    }).catch(function (x) { A.toast(x.message, "err"); }).then(function () { btn.disabled = false; btn.textContent = t; });
  }
  document.addEventListener("click", function (ev) {
    var lb = ev.target.closest("[data-lcload]"); if (lb) return loadFriends(lb);
    var iv = ev.target.closest("[data-lcinvite]"); if (iv) return invite(iv);
    var hb = ev.target.closest("[data-lchello]"); if (hb) return hello(hb);
    var f = ev.target.closest("[data-lcf]"); if (f) { filter = f.getAttribute("data-lcf"); draw(); return; }
    var b = ev.target.closest("[data-lca]"); if (!b || !data) return;
    var li = b.closest(".lcx__item"), c = li && data.contacts.filter(function (x) { return x.id === li.getAttribute("data-id"); })[0];
    if (!c) return;
    var a = b.getAttribute("data-lca"), nm = c.name || "LINE";
    var post = function (path, body, msg) { return A.api("POST", path, body).then(function () { A.toast(msg); return A.load(); }).then(load).catch(function (x) { A.toast(x.message, "err"); }); };
    if (a === "match") return matchDialog(c, b.getAttribute("data-uid"));
    if (a === "cancel") return post("line/contacts/cancel", { lineUserId: c.id }, L("Request cancelled", "ยกเลิกคำขอแล้ว"));
    if (a === "unlink") { if (confirm(L("Disconnect " + who(b.getAttribute("data-uid")) + " from this LINE? Messages stop.", "ยกเลิกการเชื่อม " + who(b.getAttribute("data-uid")) + " กับ LINE นี้? จะหยุดส่งข้อความ"))) post("line/unlink-for", { userId: b.getAttribute("data-uid") }, L("Disconnected", "ยกเลิกการเชื่อมแล้ว")); return; }
    if (a === "hide") { if (confirm(L("Hide \"" + nm + "\"? No automatic replies and no messages; any connection stops. You can show them again.", "ซ่อน \"" + nm + "\"? จะไม่ตอบอัตโนมัติและไม่ส่งข้อความ (ยกเลิกการเชื่อมด้วย) แสดงกลับได้"))) post("line/contacts/hide", { lineUserId: c.id }, L("Hidden", "ซ่อนแล้ว")); return; }
    if (a === "unhide") return post("line/contacts/unhide", { lineUserId: c.id }, L("Shown again", "แสดงอีกครั้งแล้ว"));
    if (a === "delete" && confirm(L("Delete \"" + nm + "\" from DeepDistrict? Their LINE name, picture and last message are removed and messages stop. Consent records stay as proof. To stop them writing, block them in the LINE OA app.",
      "ลบ \"" + nm + "\" ออกจากระบบ? ชื่อ LINE รูป และข้อความล่าสุดจะถูกลบ และหยุดส่งข้อความ บันทึกความยินยอมยังเก็บไว้เป็นหลักฐาน ถ้าไม่ต้องการให้ทักมาอีก ให้บล็อกในแอป LINE OA"))) post("line/contacts/delete", { lineUserId: c.id }, L("Deleted", "ลบแล้ว"));
  });
  document.addEventListener("error", function (e) {
    var t = e.target; if (!t || !t.matches || !t.matches("img.lcx__pic")) return;
    var sp = document.createElement("span"); sp.className = "lcx__pic lcx__pic--txt"; sp.setAttribute("aria-hidden", "true"); sp.textContent = t.getAttribute("data-i") || "?"; t.replaceWith(sp);
  }, true);
  document.addEventListener("click", function (e) {   // r77.011: a click elsewhere closes an open ⋯ menu
    Array.prototype.forEach.call(document.querySelectorAll("details.dots[open]"), function (d) { if (!d.contains(e.target)) d.open = false; });
  });
  document.addEventListener("input", function (e) { if (e.target.matches && e.target.matches("[data-lcq]")) { term = e.target.value; var pos = e.target.selectionStart; draw(); var i = $("[data-lcq]"); if (i) { i.focus(); i.setSelectionRange(pos, pos); } } });
})();
