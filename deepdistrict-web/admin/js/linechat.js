/* ==========================================================================
   LINE chat (admin): the conversation with every LINE contact — what they typed, what DeepDistrict answered by
   itself, and what staff sent — and a reply box. A staff reply is a LINE push (it counts toward the monthly quota).
   ========================================================================== */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc, $ = A.$;
  var S = null, poll = null;
  var TEMPLATES = [
    "สวัสดีค่ะ DeepDistrict ยินดีให้ข้อมูลค่ะ 😊",
    "ขอบคุณที่สนใจค่ะ เดี๋ยวเจ้าหน้าที่ส่งรายละเอียดให้นะคะ",
    "สะดวกให้เจ้าหน้าที่โทรกลับเบอร์ไหนคะ? 📞",
    "ได้รับเรื่องแล้วค่ะ จะแจ้งกลับภายในวันนี้นะคะ",
    "ขอบคุณค่ะ 🙏"
  ];
  var CARDS = [["picker", "📚", "Course categories", "เมนูหมวดคอร์ส"], ["guide", "🧭", "Help me choose", "ช่วยเลือกคอร์ส"],
    ["form", "📝", "Enrolment form", "ลิงก์ใบสมัคร"], ["menu", "☰", "Main menu", "เมนูหลัก"]];

  function when(ts, full) {
    if (!ts) return "";
    var d = new Date(ts * 1000), now = new Date(), loc = A.lang === "th" ? "th-TH" : "en-GB";
    var t = d.toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit" });
    if (full) return t;
    if (d.toDateString() === now.toDateString()) return t;
    return d.toLocaleDateString(loc, { day: "numeric", month: "short" });
  }
  function dayOf(ts) { return new Date(ts * 1000).toLocaleDateString(A.lang === "th" ? "th-TH" : "en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }); }
  function avatar(pic, name, big) {
    var ch = (String(name || "?").trim()[0] || "?").toUpperCase();
    return '<span class="lcc-av' + (big ? " lcc-av--big" : "") + '">' + (pic ? '<img alt="" src="' + esc(pic) + '" loading="lazy" referrerpolicy="no-referrer">' : esc(ch)) + "</span>";
  }
  function who(c) { return c.name || L("LINE contact", "ผู้ติดต่อ LINE"); }
  function people(ps) {
    return (ps || []).map(function (p) { return '<span class="lcc-chip lcc-chip--' + esc(p.role) + '">' + (p.role === "parent" ? "👪 " : p.role === "student" ? "🎒 " : "") + esc(p.nick || p.name) + "</span>"; }).join("");
  }

  A.pages.linechat = function (params) {
    if (!A.isAdmin()) return A.pages.dashboard(new URLSearchParams());
    var u = (params && params.get && params.get("u")) || "";
    return {
      title: L("LINE chat", "แชท LINE"),
      html: A.lineTabs("linechat") + '<div class="lcc" data-lcc><p class="muted">' + L("Loading…", "กำลังโหลด…") + "</p></div>",
      after: function () {
        S = { list: [], cur: u, thread: null, q: "", f: "all", used: 0, quota: 0, sending: false };
        loadList().then(function () { if (u) openThread(u); });
        if (poll) clearInterval(poll);
        poll = setInterval(function () {
          if (!$("[data-lcc]")) { clearInterval(poll); poll = null; return; }
          if (document.hidden || S.sending) return;
          loadList(true); if (S.cur) openThread(S.cur, true);
        }, 15000);
      }
    };
  };

  function loadList(quiet) {
    return A.api("GET", "line/chat").then(function (d) {
      S.list = d.chats; S.used = d.used; S.quota = d.quota; S.configured = d.configured;
      A.db.lineChatUnread = d.unread; A.updateNavBadges && A.updateNavBadges();
      frame(); drawList();
    }).catch(function (e) { if (!quiet) { var el = $("[data-lcc]"); if (el) el.innerHTML = '<p class="alert">' + esc(e.message) + "</p>"; } });
  }

  function frame() {
    var el = $("[data-lcc]"); if (!el || $("[data-lcc-list]", el)) { quota(); return; }
    el.innerHTML = '<div class="lcc-g' + (S.cur ? " is-open" : "") + '">' +
      '<aside class="lcc-side"><div class="lcc-search"><input type="search" data-lcc-q placeholder="' + esc(L("Search a name or message…", "ค้นหาชื่อ หรือข้อความ…")) + '"></div>' +
        '<nav class="lcc-f">' + [["all", L("All", "ทั้งหมด")], ["unread", L("Unread", "ยังไม่อ่าน")], ["new", L("Not connected", "ยังไม่เชื่อม")]].map(function (f) {
          return '<button type="button" class="chip' + (S.f === f[0] ? " is-on" : "") + '" data-lcc-f="' + f[0] + '">' + f[1] + "</button>"; }).join("") + "</nav>" +
        '<div class="lcc-list" data-lcc-list></div></aside>' +
      '<section class="lcc-main" data-lcc-main>' + emptyMain() + "</section></div>" +
      '<p class="lcc-quota muted small" data-lcc-quota></p>';
    quota();
    var g = $(".lcc-g", el);
    $("[data-lcc-q]", el).oninput = function (e) { S.q = e.target.value.trim().toLowerCase(); drawList(); };
    g.onclick = function (e) {
      var f = e.target.closest("[data-lcc-f]"); if (f) { S.f = f.getAttribute("data-lcc-f"); Array.prototype.forEach.call(g.querySelectorAll("[data-lcc-f]"), function (b) { b.classList.toggle("is-on", b === f); }); drawList(); return; }
      var it = e.target.closest("[data-lcc-it]"); if (it) { e.preventDefault(); openThread(it.getAttribute("data-lcc-it")); return; }
      if (e.target.closest("[data-lcc-back]")) { S.cur = ""; S.thread = null; history.replaceState(null, "", "#/linechat"); g.classList.remove("is-open"); $("[data-lcc-main]").innerHTML = emptyMain(); drawList(); return; }
      var t = e.target.closest("[data-lcc-tpl]"); if (t) { var ta = $("[data-lcc-text]"); ta.value = (ta.value ? ta.value + " " : "") + t.getAttribute("data-lcc-tpl"); ta.focus(); grow(ta); return; }
      var c = e.target.closest("[data-lcc-card]"); if (c) { send({ card: c.getAttribute("data-lcc-card") }, c); return; }
      if (e.target.closest("[data-lcc-send]")) { var v = $("[data-lcc-text]").value.trim(); if (v) send({ text: v }, e.target.closest("[data-lcc-send]")); return; }
      if (e.target.closest("[data-lcc-del]")) { delHistory(); return; }
      var lg = e.target.closest("[data-lcc-lang]"); if (lg && S.thread) { setLang(lg); return; }
    };
  }
  function emptyMain() {
    return '<div class="lcc-empty"><span>💬</span><b>' + L("Choose a chat on the left", "เลือกแชทด้านซ้าย") + "</b><p class=\"muted\">" +
      L("You see what each person typed, what DeepDistrict answered by itself, and what staff sent.", "เห็นทั้งที่ลูกค้าพิมพ์ ที่ระบบตอบอัตโนมัติ และที่เจ้าหน้าที่ตอบ") + "</p></div>";
  }
  function quota() {
    var q = $("[data-lcc-quota]"); if (!q) return;
    q.innerHTML = "📨 " + L("Staff replies are LINE messages: ", "ข้อความที่เจ้าหน้าที่ตอบจากหน้านี้นับโควตา LINE: ") + "<b>" + S.used + "</b> / " + S.quota + L(" this month", " ข้อความเดือนนี้") +
      " · " + L("automatic replies are free", "การตอบอัตโนมัติไม่เสียโควตา");
  }
  function drawList() {
    var el = $("[data-lcc-list]"); if (!el) return;
    var xs = S.list.filter(function (c) {
      if (S.f === "unread" && !c.unread) return false;
      if (S.f === "new" && c.people.length) return false;
      if (!S.q) return true;
      return (who(c) + " " + c.people.map(function (p) { return p.name; }).join(" ") + " " + (c.last ? c.last.text : "")).toLowerCase().indexOf(S.q) >= 0;
    });
    el.innerHTML = xs.length ? xs.map(function (c) {
      var l = c.last || { dir: "", text: "" }, pre = l.dir === "out" ? L("You: ", "คุณ: ") : l.dir === "auto" ? "🤖 " : "";
      return '<a href="#/linechat?u=' + esc(c.id) + '" class="lcc-it' + (c.id === S.cur ? " is-on" : "") + (c.unread ? " is-unread" : "") + '" data-lcc-it="' + esc(c.id) + '">' + avatar(c.picture, who(c)) +
        '<span class="lcc-it__b"><span class="lcc-it__t"><b>' + esc(who(c)) + "</b><time>" + esc(when(c.at)) + "</time></span>" +
        '<span class="lcc-it__p">' + (c.people.length ? people(c.people) : '<span class="lcc-chip lcc-chip--new">' + L("not connected", "ยังไม่เชื่อม") + "</span>") + (c.followed ? "" : '<span class="lcc-chip lcc-chip--off">' + L("blocked", "บล็อกแล้ว") + "</span>") + "</span>" +
        '<span class="lcc-it__l">' + esc(pre + l.text) + "</span></span>" + (c.unread ? '<i class="lcc-dot">' + c.unread + "</i>" : "") + "</a>";
    }).join("") : '<p class="muted lcc-none">' + (S.list.length ? L("Nothing matches.", "ไม่พบ") : L("No chats yet. When someone writes to the LINE account, it appears here.", "ยังไม่มีแชท เมื่อมีคนทักมาที่ LINE จะขึ้นที่นี่")) + "</p>";
  }

  function openThread(id, quiet) {
    var first = S.cur !== id || !S.thread;
    S.cur = id;
    if (!quiet) history.replaceState(null, "", "#/linechat?u=" + encodeURIComponent(id));
    var g = $(".lcc-g"); if (g) g.classList.add("is-open");
    return A.api("GET", "line/chat/thread?u=" + encodeURIComponent(id)).then(function (d) {
      if (S.cur !== id) return;
      var before = S.thread ? S.thread.messages.length : -1;
      S.thread = d; S.used = d.used; quota();
      var c = S.list.filter(function (x) { return x.id === id; })[0]; if (c && c.unread) { A.db.lineChatUnread = Math.max(0, (A.db.lineChatUnread || 0) - c.unread); c.unread = 0; A.updateNavBadges && A.updateNavBadges(); }
      drawList();
      if (first || !$("[data-lcc-msgs]")) drawThread(); else if (d.messages.length !== before) drawMsgs(true);
    }).catch(function (e) { if (!quiet) A.toast(e.message, "err"); });
  }

  function drawThread() {
    var d = S.thread, m = $("[data-lcc-main]"); if (!m || !d) return;
    var off = !d.followed || !S.configured;
    m.innerHTML = '<header class="lcc-h"><button type="button" class="btn btn--sm lcc-back" data-lcc-back aria-label="' + esc(L("Back", "กลับ")) + '">‹</button>' + avatar(d.picture, d.name, true) +
      '<div class="lcc-h__b"><b>' + esc(d.name || L("LINE contact", "ผู้ติดต่อ LINE")) + ' <button type="button" class="lcc-lang" data-lcc-lang title="' + esc(L("Language of replies and menu for this person — tap to switch", "ภาษาที่ตอบและเมนูของคนนี้ — แตะเพื่อสลับ")) + '">' + (d.lang === "en" ? "EN" : "TH") + "</button></b><span>" +
        (d.people.length ? people(d.people) : '<span class="lcc-chip lcc-chip--new">' + L("not connected to a learner", "ยังไม่ได้เชื่อมกับนักเรียน") + '</span> <a class="small" href="#/line">' + L("Connect…", "เชื่อมข้อมูล…") + "</a>") + "</span></div>" +
      '<details class="lk-more"><summary class="btn btn--sm btn--ghost" title="' + esc(L("More", "เพิ่มเติม")) + '">⋯</summary><div class="lk-more__m"><button type="button" class="is-danger" data-lcc-del>🗑 ' + L("Delete this chat history…", "ลบประวัติแชทนี้…") + "</button></div></details></header>" +
      '<div class="lcc-msgs" data-lcc-msgs></div>' +
      (off ? '<p class="lcc-off">' + (!S.configured ? L("LINE is not connected yet.", "ยังไม่ได้เชื่อม LINE กับระบบ") : L("This person blocked the LINE account — LINE does not deliver messages to them.", "คนนี้บล็อกบัญชี LINE แล้ว — ส่งข้อความไม่ได้")) + "</p>" :
      '<div class="lcc-comp"><div class="lcc-cards">' + CARDS.map(function (c) { return '<button type="button" class="lcc-cardbtn" data-lcc-card="' + c[0] + '">' + c[1] + " " + L(c[2], c[3]) + "</button>"; }).join("") + "</div>" +
        '<div class="lcc-tpls">' + TEMPLATES.map(function (t) { return '<button type="button" class="chip" data-lcc-tpl="' + esc(t) + '">' + esc(t.length > 26 ? t.slice(0, 25) + "…" : t) + "</button>"; }).join("") + "</div>" +
        '<div class="lcc-box"><textarea data-lcc-text rows="1" maxlength="4900" placeholder="' + esc(L("Write a reply… (Enter = send, Shift+Enter = new line)", "พิมพ์ข้อความตอบ… (Enter = ส่ง, Shift+Enter = ขึ้นบรรทัดใหม่)")) + '"></textarea>' +
        '<button type="button" class="btn btn--primary lcc-send" data-lcc-send>➤ ' + L("Send", "ส่ง") + "</button></div></div>");
    drawMsgs(false);
    var ta = $("[data-lcc-text]");
    if (ta) {
      ta.oninput = function () { grow(ta); };
      ta.onkeydown = function (e) { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); var v = ta.value.trim(); if (v) send({ text: v }, $("[data-lcc-send]")); } };
    }
  }
  function grow(ta) { ta.style.height = "auto"; ta.style.height = Math.min(160, ta.scrollHeight) + "px"; }

  function drawMsgs(keep) {
    var box = $("[data-lcc-msgs]"), d = S.thread; if (!box || !d) return;
    var near = box.scrollHeight - box.scrollTop - box.clientHeight < 80, last = "";
    box.innerHTML = d.messages.length ? d.messages.map(function (m) {
      var day = dayOf(m.at), sep = day !== last ? '<p class="lcc-day"><span>' + esc(day) + "</span></p>" : ""; last = day;
      if (m.dir === "note") return sep + '<p class="lcc-note"><span>' + esc(m.text) + " · " + esc(when(m.at, true)) + "</span></p>";
      var icon = m.kind === "card" ? "🃏 " : m.kind === "notice" ? "🔔 " : "";
      var tag = m.dir === "auto" ? "🤖 " + L("automatic", "ตอบอัตโนมัติ") : m.dir === "out" ? "👤 " + esc(m.by || L("staff", "เจ้าหน้าที่")) : "";
      return sep + '<div class="lcc-m lcc-m--' + esc(m.dir) + (m.kind !== "text" ? " lcc-m--" + esc(m.kind) : "") + '"><div class="lcc-m__b">' + esc(icon + m.text) + "</div>" +
        '<small>' + (tag ? tag + " · " : "") + esc(when(m.at, true)) + "</small></div>";
    }).join("") : '<p class="muted lcc-none">' + L("No messages kept yet. New messages from now on appear here.", "ยังไม่มีข้อความที่บันทึกไว้ ข้อความใหม่ตั้งแต่ตอนนี้จะขึ้นที่นี่") + "</p>";
    if (!keep || near) box.scrollTop = box.scrollHeight;
  }

  function send(what, btn) {
    if (S.sending || !S.cur) return;
    var left = S.quota - S.used;
    if (S.quota && left <= 20 && !confirm(L("Only " + left + " LINE messages left this month. Send?", "เหลือโควตา LINE เดือนนี้ " + left + " ข้อความ ส่งเลยไหม?"))) return;
    S.sending = true; if (btn) btn.disabled = true;
    A.api("POST", "line/chat/send", Object.assign({ lineUserId: S.cur }, what)).then(function (r) {
      S.thread.messages = r.messages; S.used = r.used; quota();
      if (what.text) { var ta = $("[data-lcc-text]"); ta.value = ""; grow(ta); }
      drawMsgs(false); A.toast("✅ " + L("Sent", "ส่งแล้ว"));
      loadList(true);
    }).catch(function (e) { A.toast(e.message, "err"); }).then(function () { S.sending = false; if (btn) btn.disabled = false; });
  }

  function setLang(btn) {
    var to = S.thread.lang === "en" ? "th" : "en"; btn.disabled = true;
    A.api("POST", "line/chat/lang", { lineUserId: S.cur, lang: to }).then(function (r) {
      S.thread.lang = r.lang; btn.textContent = r.lang === "en" ? "EN" : "TH";
      A.toast("🌐 " + (r.lang === "en" ? L("Replies and menu are now in English for this person", "คนนี้จะได้คำตอบและเมนูเป็นภาษาอังกฤษ") : L("Replies and menu are now in Thai for this person", "คนนี้จะได้คำตอบและเมนูเป็นภาษาไทย")));
    }).catch(function (e) { A.toast(e.message, "err"); }).then(function () { btn.disabled = false; });
  }
  function delHistory() {
    var d = S.thread; if (!d) return;
    if (!confirm(L("Delete the chat history with “" + (d.name || "this contact") + "”?\nOnly the copy in DeepDistrict is deleted (the chat in LINE stays). It cannot be brought back.",
      "ลบประวัติแชทกับ “" + (d.name || "ผู้ติดต่อนี้") + "” ไหม?\nลบเฉพาะที่เก็บใน DeepDistrict (ในแอป LINE ยังอยู่) ลบแล้วกู้คืนไม่ได้"))) return;
    A.api("POST", "line/chat/delete", { lineUserId: S.cur }).then(function () {
      A.toast("🗑 " + L("Deleted", "ลบแล้ว")); S.cur = ""; S.thread = null; history.replaceState(null, "", "#/linechat");
      var g = $(".lcc-g"); if (g) g.classList.remove("is-open"); $("[data-lcc-main]").innerHTML = emptyMain(); loadList();
    }).catch(function (e) { A.toast(e.message, "err"); });
  }
})();
