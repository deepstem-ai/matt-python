/* ==========================================================================
   Quick lesson log (teachers): after a class, tap what you did — ready-made choices, plus your own — and save.
   One small dialog, a few taps: Learned / Absent, activity chips, an optional note. Saved on the lesson as
   `activities` (a list: "a:<id>" for the ready-made ones, plain text for your own) — an optional field, so older
   lessons simply have none. Your own choices come back next time (most used first).
   ========================================================================== */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc;

  A.ACTIVITIES = [
    ["review", "Review last lesson", "ทบทวนบทเรียนเดิม", "🔁"],
    ["new", "New content", "เรียนเนื้อหาใหม่", "📘"],
    ["vocab", "Vocabulary", "คำศัพท์", "🔤"],
    ["grammar", "Grammar", "ไวยากรณ์", "🧩"],
    ["reading", "Reading", "การอ่าน", "📖"],
    ["listening", "Listening", "การฟัง", "🎧"],
    ["speaking", "Speaking", "การพูด", "🗣"],
    ["writing", "Writing", "การเขียน", "✍️"],
    ["exercises", "Exercises", "ทำแบบฝึกหัด", "📝"],
    ["test", "Practice test", "ทำข้อสอบฝึก", "⏱"],
    ["answers", "Went through answers", "เฉลยและอธิบาย", "✅"],
    ["hwcheck", "Checked homework", "ตรวจการบ้าน", "📥"],
    ["hw", "Homework given", "ให้การบ้าน", "📤"],
    ["qa", "Questions & answers", "ถาม-ตอบข้อสงสัย", "💬"],
    ["coding", "Coding / project", "เขียนโค้ด / ทำโปรเจกต์", "💻"],
    ["lab", "Experiment / hands-on", "ทดลอง / ลงมือทำ", "🧪"]
  ];
  var BY = {}; A.ACTIVITIES.forEach(function (a) { BY["a:" + a[0]] = a; });
  A.activityLabel = function (x) { var a = BY[x]; return a ? a[3] + " " + L(a[1], a[2]) : String(x); };
  A.activityText = function (s) { return (s.activities || []).map(A.activityLabel).join(" · "); };

  /* the teacher's own choices: from their earlier lessons, most used first */
  function myExtras() {
    var n = {};
    (A.db.sessions || []).forEach(function (s) {
      if (!s.activities || (s.loggedBy && s.loggedBy !== A.me.id)) return;
      s.activities.forEach(function (x) { if (!BY[x]) n[x] = (n[x] || 0) + 1; });
    });
    return Object.keys(n).sort(function (a, b) { return n[b] - n[a] || a.localeCompare(b); }).slice(0, 16);
  }

  /* ready-made picks: what this teacher usually does (most used, or a sensible default) and the previous lesson's log */
  var DEFAULT_USUAL = ["a:review", "a:new", "a:exercises", "a:hw"];
  function myUsual() {
    var n = {};
    (A.db.sessions || []).forEach(function (s) {
      if (!s.activities || !s.activities.length || (s.loggedBy && s.loggedBy !== A.me.id)) return;
      s.activities.forEach(function (x) { n[x] = (n[x] || 0) + 1; });
    });
    var top = Object.keys(n).filter(function (x) { return n[x] >= 2; }).sort(function (a, b) { return n[b] - n[a]; }).slice(0, 5);
    return top.length >= 2 ? top : DEFAULT_USUAL;
  }
  function lastLog(s) {
    var prev = (A.db.sessions || []).filter(function (x) {
      return x.enrolmentId === s.enrolmentId && x.id !== s.id && x.activities && x.activities.length && (x.date + (x.start || "")) < (s.date + (s.start || ""));
    }).sort(function (a, b) { return (b.date + (b.start || "")).localeCompare(a.date + (a.start || "")); })[0];
    return prev ? prev.activities.slice() : null;
  }

  A.logLesson = function (s) {
    if (!s) return;
    var e = A.byId("enrolments", s.enrolmentId);
    if (!e || !A.canEditEnrolment(e)) return A.toast(L("You can only log your own students' lessons.", "บันทึกได้เฉพาะคาบของนักเรียนที่คุณสอน"), "err");
    var u = A.byId("users", e.studentId) || {};
    var sel = (s.activities || []).slice(), extras = myExtras(), usual = myUsual(), last = lastLog(s);
    var files = (Array.isArray(s.summaryFiles) ? s.summaryFiles : []).filter(function (f) { return f && f.token; }).map(function (f) { return { token: f.token, name: f.name || "file", kind: f.kind || "image" }; });
    sel.forEach(function (x) { if (!BY[x] && extras.indexOf(x) === -1) extras.unshift(x); });
    var status = s.status === "noshow" ? "noshow" : "done";
    var note = s.topic === A.AUTO_TOPIC ? "" : (s.topic || "");
    var dlg = document.createElement("dialog"); dlg.className = "modal ll"; document.body.appendChild(dlg);
    function chip(id, label) {
      var on = sel.indexOf(id) !== -1;
      return '<button type="button" class="ll-chip' + (on ? " is-on" : "") + '" data-ll="' + esc(id) + '" aria-pressed="' + on + '">' + esc(label) + "</button>";
    }
    function draw() {
      dlg.innerHTML = '<form class="modal__box ll__box" method="dialog">' +
        '<header class="ll__head"><div><h2>📝 ' + L("Lesson log", "บันทึกการสอน") + "</h2>" +
        '<p class="muted">' + esc((u.nick || u.name || "") + " · " + e.courseCode + " · " + A.fmtDate(s.date, { weekday: "short", day: "numeric", month: "short" }) + (s.start ? " " + s.start : "")) + "</p></div>" +
        '<button type="button" class="ibtn" data-llx aria-label="' + esc(L("Close", "ปิด")) + '">✕</button></header>' +
        '<div class="ll-status" role="radiogroup" aria-label="' + esc(L("Attendance", "การเข้าเรียน")) + '">' +
        '<button type="button" role="radio" class="ll-st' + (status === "done" ? " is-on" : "") + '" data-st="done" aria-checked="' + (status === "done") + '">✓ ' + L("Learned", "เรียนแล้ว") + "</button>" +
        '<button type="button" role="radio" class="ll-st ll-st--no' + (status === "noshow" ? " is-on" : "") + '" data-st="noshow" aria-checked="' + (status === "noshow") + '">🚫 ' + L("Did not come", "ไม่มาเรียน") + "</button></div>" +
        '<p class="ll-lbl">' + L("What did you do? (tap all that apply — or leave empty)", "ทำอะไรบ้าง? (แตะได้หลายข้อ — ไม่เลือกก็ได้)") + "</p>" +
        '<div class="ll-quick">' +
        (last ? '<button type="button" class="ll-q" data-llq="last" title="' + esc(last.map(A.activityLabel).join(" · ")) + '">↺ ' + L("Same as last lesson", "เหมือนครั้งก่อน") + "</button>" : "") +
        '<button type="button" class="ll-q" data-llq="usual" title="' + esc(usual.map(A.activityLabel).join(" · ")) + '">⚡ ' + L("My usual", "ที่ทำประจำ") + " <small>(" + usual.length + ")</small></button>" +
        '<button type="button" class="ll-q ll-q--clear" data-llq="clear">✕ ' + L("Clear", "ล้าง") + "</button>" + "</div>" +
        '<div class="ll-chips">' + A.ACTIVITIES.map(function (a) { return chip("a:" + a[0], a[3] + " " + L(a[1], a[2])); }).join("") +
        extras.map(function (x) { return chip(x, "★ " + x); }).join("") + "</div>" +
        '<div class="ll-add"><input type="text" maxlength="60" data-lladd placeholder="' + esc(L("+ Add your own (e.g. Past paper 2024) — Enter", "+ เพิ่มเอง (เช่น ข้อสอบเก่าปี 2024) แล้วกด Enter")) + '" aria-label="' + esc(L("Add your own activity", "เพิ่มกิจกรรมเอง")) + '">' +
        '<button type="button" class="btn btn--sm" data-lladdbtn>' + L("Add", "เพิ่ม") + "</button></div>" +
        '<details class="ll-more"' + (note || s.notes ? " open" : "") + "><summary>" + L("Note or homework (optional)", "หมายเหตุหรือการบ้าน (ไม่บังคับ)") + "</summary>" +
        '<textarea rows="2" data-llnote placeholder="' + esc(L("e.g. Unit 5 p.42–45; homework: exercise B", "เช่น บทที่ 5 หน้า 42–45; การบ้าน: แบบฝึก B")) + '">' + esc(note) + "</textarea></details>" +
        sumHint() + attach() +
        '<div class="btnrow modal__foot"><span class="ll-count muted">' + (sel.length ? sel.length + L(" chosen", " รายการ") : "") + '</span><span class="spacer"></span>' +
        '<button type="submit" class="btn btn--primary" data-llsave>' + L("Save", "บันทึก") + "</button></div></form>";
    }
    function attach() {   // optional pictures / PDF (e.g. a photo of the work) that go out with the lesson summary
      if (!(A.summaryTarget && A.summaryTarget(e)) || !A.attachHtml) return "";
      return A.attachHtml(files, L("Optional: goes with the lesson summary.", "ไม่บังคับ: ส่งไปพร้อมสรุปการเรียน"));
    }
    function sumHint() {
      var t = A.summaryTarget && A.summaryTarget(e);
      if (!t && A.isAdmin() && !((A.db.notify || {}).summary || {}).on) return '<p class="ll-sum muted">📲 ' + L("LINE lesson summaries are off — ", "สรุปการเรียนส่ง LINE ปิดอยู่ — ") + '<a href="#/lessonsum">' + L("turn on", "เปิดใช้") + "</a></p>";
      if (!t || (status === "noshow" && !t.noshow)) return "";
      var ok = t.people.filter(function (p) { return p.ok; }), no = t.people.filter(function (p) { return !p.ok; });
      var nm = function (p) { return (p.parent ? L("parent ", "ผู้ปกครอง ") : "") + ((A.byId("users", p.id) || {}).nick || A.userName(p.id)); };
      return '<p class="ll-sum">' + (ok.length
        ? "📲 " + L("Summary goes to ", "สรุปจะส่งถึง ") + esc(ok.map(nm).join(", ")) + L(" on LINE", " ทาง LINE") + (t.wait ? (t.wait % 60 ? L(" " + t.wait + " s after the lesson ends", " " + t.wait + " วินาทีหลังเรียนจบ") : L(" " + t.wait / 60 + " min after the lesson ends", " " + t.wait / 60 + " นาทีหลังเรียนจบ")) : "")
        : '<span class="muted">📲 ' + L("Not on LINE yet — the summary waits in their inbox.", "ยังไม่ได้เชื่อม LINE — สรุปจะอยู่ในกล่องแจ้งเตือนในระบบ") + "</span>") +
        (ok.length && no.length ? ' <span class="muted">· ' + esc(no.map(nm).join(", ")) + L(": inbox", ": ในระบบ") + "</span>" : "") +
        ((s.status === "done" || s.status === "noshow") && s.id && !s.example ? ' <button type="button" class="btn btn--sm" data-llsend>📲 ' + L("Send the summary now", "ส่งสรุปให้ผู้ปกครองตอนนี้") + "</button>" : "") + "</p>";
    }
    function close() { dlg.close(); dlg.remove(); }
    if (A.attachBind) A.attachBind(dlg, files, function () { var a = dlg.querySelector("[data-att]"); if (a) a.outerHTML = attach(); });
    function addOwn() {
      var inp = dlg.querySelector("[data-lladd]"), t = (inp.value || "").replace(/\s+/g, " ").trim().slice(0, 60);
      if (!t) return;
      var hit = A.ACTIVITIES.filter(function (a) { return a[1].toLowerCase() === t.toLowerCase() || a[2] === t; })[0];
      var id = hit ? "a:" + hit[0] : t;
      if (!hit && extras.indexOf(t) === -1) extras.push(t);
      if (sel.indexOf(id) === -1) sel.push(id);
      keepNote(); draw(); dlg.querySelector("[data-lladd]").focus();
    }
    function keepNote() { var n = dlg.querySelector("[data-llnote]"); if (n) note = n.value; }
    dlg.addEventListener("click", function (ev) {
      var b;
      if (ev.target.closest("[data-llx]")) return close();
      if ((b = ev.target.closest("[data-llsend]"))) {        // r77.037: a lesson that already ended (e.g. recorded by the system) — send its summary + timeline picture now
        b.disabled = true;
        A.api("POST", "line/summary/resend", { sessionId: s.id }).then(function () {
          b.textContent = "✓ " + L("Sending — check the log in a minute", "กำลังส่ง — ดูผลได้ที่ สรุปการเรียนส่ง LINE"); A.toast("📲 " + L("Summary is on its way", "กำลังส่งสรุปให้ผู้ปกครอง"));
        }).catch(function (er) { b.disabled = false; A.toast(er.message, "err"); });
        return;
      }
      if ((b = ev.target.closest("[data-ll]"))) {
        var id = b.getAttribute("data-ll"), i = sel.indexOf(id);
        if (i === -1) sel.push(id); else sel.splice(i, 1);
        b.classList.toggle("is-on", i === -1); b.setAttribute("aria-pressed", String(i === -1));
        var c = dlg.querySelector(".ll-count"); if (c) c.textContent = sel.length ? sel.length + L(" chosen", " รายการ") : "";
        return;
      }
      if ((b = ev.target.closest("[data-st]"))) {
        status = b.getAttribute("data-st");
        dlg.querySelectorAll("[data-st]").forEach(function (x) { var on = x === b; x.classList.toggle("is-on", on); x.setAttribute("aria-checked", String(on)); });
        var h = dlg.querySelector(".ll-sum"), nh = sumHint();
        if (h) h.outerHTML = nh || ""; else if (nh) dlg.querySelector(".modal__foot").insertAdjacentHTML("beforebegin", nh);
        return;
      }
      if ((b = ev.target.closest("[data-llq]"))) {
        var q = b.getAttribute("data-llq");
        if (q === "clear") sel = [];
        else (q === "last" ? last : usual).forEach(function (x) {
          if (!BY[x] && extras.indexOf(x) === -1) extras.push(x);
          if (sel.indexOf(x) === -1) sel.push(x);
        });
        keepNote(); draw(); return;
      }
      if (ev.target.closest("[data-lladdbtn]")) return addOwn();
    });
    dlg.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" && ev.target.matches("[data-lladd]")) { ev.preventDefault(); addOwn(); }
    });
    dlg.addEventListener("submit", function (ev) {
      ev.preventDefault(); keepNote();
      if (dlg.querySelector("[data-lladd]").value.trim()) addOwn();
      Object.assign(s, { status: status, activities: sel.slice(), topic: note.trim(),
        autoDone: false, loggedBy: A.me.id, loggedAt: new Date().toISOString() });
      if (files.length || s.summaryFiles) s.summaryFiles = files.slice();
      A.upsert("sessions", s);
      A.logAct("Lesson log " + s.date + " · " + A.enrolmentLabel(e) + " · " + A.statusName(status) + (sel.length ? " · " + sel.map(A.activityLabel).join(", ") : ""));
      A.save().then(function (ok) { if (ok !== false) { A.toast(L("Lesson log saved", "บันทึกการสอนแล้ว")); A.route(); } });
      close();
    });
    dlg.addEventListener("cancel", function () { dlg.remove(); });
    draw(); dlg.showModal();
  };

  /* "Mark done" and "📝" buttons in tables open the quick log; the full lesson form stays one click away */
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-log]"); if (!b || !A.me) return;
    ev.stopPropagation(); ev.preventDefault();
    A.logLesson(A.byId("sessions", b.getAttribute("data-log")));
  }, true);
})();
