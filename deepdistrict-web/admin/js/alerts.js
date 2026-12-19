/* ==========================================================================
   r77.017 Staff alerts (admin): someone on LINE tapped "Talk to staff", typed a question the automatic replies did not
   answer, or sent the enrolment form.
   - Dashboard: "Waiting for a reply" at the very top, with Reply (opens that person's LINE chat) and Done.
   - Anywhere in the back office: a chime, a pop-up notice (and a browser notification when allowed) the moment one arrives.
   - Settings → Staff alerts: which staff get a LINE message, which email addresses, which kinds; a test button.
   ========================================================================== */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc, $ = A.$, $$ = A.$$;
  var KIND = {
    staff: ["🙋", "Asked to talk to staff", "ขอคุยกับเจ้าหน้าที่"],
    enquiry: ["📝", "New enrolment form", "ใบสมัครเรียนใหม่"],
    message: ["💬", "New message, no automatic answer", "ข้อความใหม่ที่ระบบไม่ได้ตอบ"]
  };
  var seenTs = 0, polling = null, chimeCtx = null;
  try { seenTs = +localStorage.getItem("dd-alert-seen") || 0; } catch (e) {}

  function ago(ts) {
    var m = Math.max(0, Math.round((Date.now() / 1000 - ts) / 60));
    return m < 1 ? L("just now", "เมื่อสักครู่") : m < 60 ? L(m + " min ago", m + " นาทีที่แล้ว") : m < 1440 ? L(Math.round(m / 60) + " h ago", Math.round(m / 60) + " ชม.ที่แล้ว")
      : new Date(ts * 1000).toLocaleDateString(A.lang === "th" ? "th-TH" : "en-GB", { day: "numeric", month: "short" });
  }

  function itemHTML(a) {
    var k = KIND[a.kind] || KIND.message;
    var reply = a.src ? '<a class="btn btn--primary btn--sm" href="#/linechat?u=' + encodeURIComponent(a.src) + '">' + L("Reply on LINE", "ตอบใน LINE") + "</a>"
      : a.kind === "enquiry" ? '<a class="btn btn--primary btn--sm" href="#/linekit">' + L("Open form", "เปิดใบสมัคร") + "</a>" : "";
    return '<li class="alq__i alq__i--' + esc(a.kind) + '"><span class="alq__ic" aria-hidden="true">' + k[0] + '</span><div class="alq__t"><b>' + esc(a.name || L("LINE customer", "ลูกค้า LINE")) +
      '</b> <span class="alq__k">' + L(k[1], k[2]) + "</span>" + (a.text ? '<span class="alq__q">' + esc(a.text) + "</span>" : "") + '<small class="alq__when">' + ago(a.ts) + "</small></div>" +
      '<div class="alq__b">' + reply + '<button type="button" class="btn btn--sm" data-act="alert-done" data-id="' + esc(a.id) + '">✓ ' + L("Done", "เสร็จแล้ว") + "</button></div></li>";
  }

  function drawPanel(d) {
    var box = $("[data-alq]"); if (!box) return;
    if (!d.open.length) {
      box.className = "alq alq--empty";
      box.innerHTML = '<span aria-hidden="true">✅</span> ' + L("No one is waiting for a reply on LINE.", "ไม่มีใครรอเจ้าหน้าที่ตอบใน LINE") +
        (d.settings && !d.settings.line.length && !d.settings.email.length ? ' <a href="#/settings?go=staff-alerts">' + L("Get alerts on your phone →", "รับแจ้งเตือนบนมือถือ →") + "</a>" : "");
      return;
    }
    box.className = "alq";
    box.innerHTML = '<header class="alq__h"><h2><span class="alq__dot" aria-hidden="true"></span>' + L("Waiting for a reply", "รอเจ้าหน้าที่ตอบ") + ' <b class="alq__n">' + d.open.length + "</b></h2>" +
      '<div class="btnrow">' + (d.open.length > 1 ? '<button type="button" class="btn btn--sm btn--ghost" data-act="alert-done" data-id="*">' + L("Mark all done", "เสร็จทั้งหมด") + "</button>" : "") +
      '<a class="btn btn--sm btn--ghost" href="#/settings?go=staff-alerts">⚙ ' + L("Alerts", "การแจ้งเตือน") + "</a></div></header>" +
      '<ul class="alq__list">' + d.open.slice(0, 8).map(itemHTML).join("") + "</ul>" +
      (d.open.length > 8 ? '<p class="muted small">' + L("and " + (d.open.length - 8) + " more", "และอีก " + (d.open.length - 8) + " รายการ") + "</p>" : "");
  }

  function loadPanel() {
    if (!A.isAdmin() || !$("[data-alq]")) return;
    A.api("GET", "alerts").then(function (d) {
      A.db.alertsOpen = d.count; A.updateNavBadges && A.updateNavBadges(); drawPanel(d);
      if (d.open.length) markSeen(d.open[0].ts);
    }).catch(function () {});
  }

  function markSeen(ts) { if (ts > seenTs) { seenTs = ts; try { localStorage.setItem("dd-alert-seen", String(ts)); } catch (e) {} } }

  function chime() {
    try {
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      chimeCtx = chimeCtx || new C();
      [[880, 0], [1320, 0.16]].forEach(function (n) {
        var o = chimeCtx.createOscillator(), g = chimeCtx.createGain(), t = chimeCtx.currentTime + n[1];
        o.type = "sine"; o.frequency.value = n[0]; o.connect(g); g.connect(chimeCtx.destination);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
        o.start(t); o.stop(t + 0.55);
      });
    } catch (e) {}
  }

  function popup(a, n) {
    var k = KIND[a.kind] || KIND.message, old = $(".alpop"); if (old) old.remove();
    var el = document.createElement("div");
    el.className = "alpop"; el.setAttribute("role", "alert");
    el.innerHTML = '<span class="alpop__ic" aria-hidden="true">' + k[0] + '</span><div class="alpop__t"><b>' + L(k[1], k[2]) + "</b><span>" + esc(a.name || L("LINE customer", "ลูกค้า LINE")) +
      (a.text ? " · " + esc(a.text.slice(0, 80)) : "") + "</span>" + (n > 1 ? '<small>' + L(n + " waiting in total", "รอทั้งหมด " + n + " รายการ") + "</small>" : "") + "</div>" +
      '<a class="btn btn--primary btn--sm" href="' + (a.src ? "#/linechat?u=" + encodeURIComponent(a.src) : a.kind === "enquiry" ? "#/linekit" : "#/dashboard") + '">' + L("Reply", "ตอบ") + "</a>" +
      '<button type="button" class="alpop__x" aria-label="' + L("Close", "ปิด") + '">×</button>';
    (A.stack ? A.stack() : document.body).appendChild(el);
    el.querySelector(".alpop__x").addEventListener("click", function () { el.remove(); });
    el.querySelector("a").addEventListener("click", function () { el.remove(); });
    setTimeout(function () { if (el.isConnected) el.classList.add("alpop--fade"); }, 60000);
    if (window.Notification && Notification.permission === "granted" && document.hidden) {
      try {
        var nt = new Notification("DeepDistrict · " + L(k[1], k[2]), { body: (a.name || "") + (a.text ? " — " + a.text.slice(0, 120) : ""), tag: "dd-alert", icon: "../assets/images/brand/favicon-192.png" });
        nt.onclick = function () { window.focus(); location.hash = a.src ? "#/linechat?u=" + encodeURIComponent(a.src) : "#/dashboard"; nt.close(); };
      } catch (e) {}
    }
  }

  function setTitleCount(n) {
    var t = document.title.replace(/^\(\d+\)\s*/, "");
    document.title = n ? "(" + n + ") " + t : t;
  }

  function check() {
    if (!A.me || !A.isAdmin()) return;
    A.api("GET", "alerts/count").then(function (d) {
      var changed = d.count !== (A.db.alertsOpen || 0);
      A.db.alertsOpen = d.count; setTitleCount(d.count);
      if (changed) { A.updateNavBadges && A.updateNavBadges(); if ($("[data-alq]")) loadPanel(); }
      if (d.latest && d.ts > seenTs) {
        markSeen(d.ts);
        chime(); popup(d.latest, d.count);
      }
    }).catch(function () {});
  }

  function startPolling() {
    if (polling || !A.me || !A.isAdmin()) return;
    if (!seenTs) seenTs = Date.now() / 1000 - 60;          // first visit: only what arrives from now on rings
    check();
    polling = setInterval(function () { if (!document.hidden) check(); }, 45000);
  }

  /* ------------------------------------------------------------ Settings → Staff alerts */
  function settingsBox() {
    return '<section class="box stfal" id="staff-alerts"><header><h2>🔔 ' + L("Staff alerts", "แจ้งเตือนเจ้าหน้าที่") + '</h2><div class="btnrow"><button class="btn" data-act="alert-test">' +
      L("Send a test", "ทดสอบส่ง") + '</button><button class="btn btn--primary" data-act="alert-save">' + L("Save", "บันทึก") + "</button></div></header>" +
      '<p class="muted">' + L("Tell the team at once when someone on LINE taps “Talk to staff”, sends a message the automatic replies did not answer, or sends the enrolment form.",
        "แจ้งทีมทันทีเมื่อมีคนใน LINE กด “คุยกับเจ้าหน้าที่” พิมพ์ข้อความที่ระบบไม่ได้ตอบ หรือส่งใบสมัครเรียน") + "</p>" +
      '<div class="stfal__body" data-stfal><p class="muted">' + L("Loading…", "กำลังโหลด…") + "</p></div></section>";
  }

  function drawSettings(d) {
    var el = $("[data-stfal]"); if (!el) return;
    var s = d.settings, chk = function (k, en, th) { return '<label class="chk"><input type="checkbox" data-al-kind="' + k + '"' + (s[k] ? " checked" : "") + "> " + KIND[k][0] + " " + L(en, th) + "</label>"; };
    var staff = d.staff.map(function (u) {
      return '<label class="chk' + (u.line ? "" : " is-off") + '"><input type="checkbox" data-al-line="' + esc(u.id) + '"' + (s.line.indexOf(u.id) !== -1 ? " checked" : "") + (u.line ? "" : " disabled") + "> " +
        esc(u.name) + ' <small class="muted">' + (u.line ? "LINE ✓" : L("LINE not connected", "ยังไม่ได้เชื่อม LINE")) + "</small></label>";
    }).join("");
    var notif = window.Notification ? (Notification.permission === "granted" ? '<span class="pill pill--ok">' + L("On for this browser", "เปิดแล้วในเบราว์เซอร์นี้") + "</span>"
      : '<button type="button" class="btn btn--sm" data-act="alert-notif">' + L("Allow pop-up notices in this browser", "อนุญาตการแจ้งเตือนในเบราว์เซอร์นี้") + "</button>") : "";
    el.innerHTML =
      '<div class="stfal__grid">' +
      '<fieldset><legend>' + L("When", "เมื่อไร") + "</legend>" + chk("staff", "Talk to staff", "กดคุยกับเจ้าหน้าที่") + chk("enquiry", "Enrolment form", "ส่งใบสมัครเรียน") + chk("message", "Message with no automatic answer", "ข้อความที่ระบบไม่ได้ตอบ") + "</fieldset>" +
      '<fieldset><legend>' + L("LINE message to", "ส่ง LINE ถึง") + "</legend>" + (d.lineOk ? staff || '<p class="muted small">' + L("No staff accounts.", "ไม่มีบัญชีเจ้าหน้าที่") + "</p>" : '<p class="muted small">' + L("Connect LINE first.", "ตั้งค่า LINE ก่อน") + "</p>") +
      '<p class="muted small">' + L("A staff member connects their own LINE from their profile (🔔 → Connect LINE).", "เจ้าหน้าที่เชื่อม LINE ของตัวเองได้ที่ 🔔 → เชื่อม LINE") + "</p></fieldset>" +
      '<fieldset><legend>' + L("Email to", "อีเมลถึง") + '</legend><input class="input" type="text" data-al-email placeholder="name@example.com, …" value="' + esc(s.email.join(", ")) + '">' +
      (d.smtp ? "" : '<p class="muted small">⚠ ' + L("Email (SMTP) is not set up yet — set it up above to receive alerts by email.", "ยังไม่ได้ตั้งค่าอีเมล (SMTP) — ตั้งค่าด้านบนก่อนจึงจะได้รับทางอีเมล") + "</p>") + "</fieldset>" +
      '<fieldset><legend>' + L("This screen", "หน้าจอนี้") + '</legend><p class="small">' + L("While the back office is open: a chime and a pop-up notice.", "ขณะเปิดหลังบ้าน: มีเสียงและป้ายแจ้งเตือน") + "</p>" + notif + "</fieldset></div>" +
      (d.lastError && d.lastError.errors ? '<p class="note note--warn">⚠ ' + L("Last delivery problem", "ส่งไม่สำเร็จครั้งล่าสุด") + ": " + esc(d.lastError.errors.join(" · ")) + "</p>" : "");
  }

  function loadSettings() { return A.api("GET", "alerts").then(drawSettings).catch(function () {}); }

  function readSettings() {
    var body = { line: $$("[data-al-line]:checked").map(function (x) { return x.getAttribute("data-al-line"); }), email: ($("[data-al-email]") || {}).value || "" };
    $$("[data-al-kind]").forEach(function (x) { body[x.getAttribute("data-al-kind")] = x.checked; });
    return body;
  }

  /* ------------------------------------------------------------ hooks */
  var prev = A.onAct;
  A.onAct = function (act, b, ev) {
    if (act === "alert-done") {
      A.api("POST", "alerts/done", { id: b.getAttribute("data-id") }).then(function (d) { A.db.alertsOpen = d.count; setTitleCount(d.count); loadPanel(); }).catch(function (e) { A.toast(e.message); });
    } else if (act === "alert-save") {
      A.api("POST", "alerts/settings", readSettings()).then(function () { A.toast(L("Saved", "บันทึกแล้ว")); loadSettings(); }).catch(function (e) { A.toast(e.message); });
    } else if (act === "alert-test") {
      A.api("POST", "alerts/settings", readSettings()).then(function () { return A.api("POST", "alerts/test"); }).then(function (d) {
        A.toast(L("Test sent — LINE to " + d.line + ", email to " + d.email + ". It also shows on the dashboard.", "ส่งทดสอบแล้ว — LINE " + d.line + " คน อีเมล " + d.email + " ที่อยู่ และขึ้นที่หน้าหลักด้วย"));
        setTimeout(loadSettings, 4000); setTimeout(check, 1500);
      }).catch(function (e) { A.toast(e.message); });
    } else if (act === "alert-notif") {
      Notification.requestPermission().then(function () { loadSettings(); });
    } else if (prev) prev(act, b, ev);
  };

  var route = A.route;
  A.route = function (to) {
    var r = route.apply(A, arguments);
    if (to || !A.me || !A.isAdmin()) return r;
    startPolling();
    var h = location.hash.replace(/^#\/?/, "").split("?")[0] || "dashboard";
    var view = $("#view");
    if (view && (h === "dashboard" || h === "home") && !$("[data-alq]")) {
      var box = document.createElement("section"); box.className = "alq alq--empty"; box.setAttribute("data-alq", ""); box.setAttribute("aria-live", "polite");
      view.insertBefore(box, view.firstChild); loadPanel();
    }
    if (view && h === "settings" && !$("#staff-alerts")) {
      var mb = $("#mail-backup"), wrap = document.createElement("div"); wrap.innerHTML = settingsBox();
      if (mb) mb.parentNode.insertBefore(wrap.firstChild, mb); else view.appendChild(wrap.firstChild);
      loadSettings();
      if (/go=staff-alerts/.test(location.hash)) setTimeout(function () { var x = $("#staff-alerts"); if (x) x.scrollIntoView({ block: "start" }); }, 100);
    }
    setTitleCount(A.db.alertsOpen || 0);
    return r;
  };
})();
