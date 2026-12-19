/* DeepDistrict back office — send a document as a picture to LINE (beta, since 6.5 r66).
   The admin opens a report, receipt, schedule, enrolment or payment notice and presses "📤 Send to LINE".
   The document is drawn as a picture with a small beta note at the bottom, uploaded (line/files) and sent
   to the parent and the learner (line/send). People without LINE get it in the inbox / by email as usual.
   Nothing in the centre's records changes; only the message is stored, like any other LINE message. */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc, $ = A.$, $$ = A.$$;

  var NOTE_TH = "เวอร์ชันเบต้า · เอกสารนี้สร้างโดยระบบอัตโนมัติ (โปรดตรวจสอบข้อมูลล่าสุดที่ถูกต้องกับแอดมินอีกครั้ง)";
  var NOTE_EN = "Beta version · made automatically by our system (please confirm the latest, correct information with our admin)";
  A.BETA_NOTE = { th: NOTE_TH, en: NOTE_EN };

  function jpeg(c, maxW, q) {      // the picture for LINE: white background, at most maxW wide
    var k = Math.min(1, maxW / c.width), o = document.createElement("canvas");
    o.width = Math.round(c.width * k); o.height = Math.round(c.height * k);
    var g = o.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, o.width, o.height); g.drawImage(c, 0, 0, o.width, o.height);
    return o.toDataURL("image/jpeg", q);
  }
  function picture(el) {           // the document + the beta note, drawn once
    var note = document.createElement("div");
    note.className = "doc-beta";
    note.innerHTML = "<span>" + esc(NOTE_TH) + "</span><span>" + esc(NOTE_EN) + "</span>";
    el.appendChild(note);
    return A.canvasOf(el).then(function (c) { note.remove(); return c; }, function (e) { note.remove(); throw e; });
  }

  A.sendDocLine = function (el, base, opts) {
    var ids = (opts.lineTo || []).filter(function (id, i, a) { return id && a.indexOf(id) === i; });
    if (!ids.length) { A.toast(L("This document has no learner or parent to send to.", "เอกสารนี้ไม่มีผู้เรียนหรือผู้ปกครองให้ส่ง"), "err"); return; }
    var title = (opts.subject || L("Document", "เอกสาร")).replace(/\s*·\s*[^·]*$/, "") || L("Document", "เอกสาร");
    var stuName = (function () { var u = ids.map(function (id) { return A.byId("users", id); }).filter(function (u) { return u && u.role === "student"; })[0]; return u ? (u.nick || u.name) : ""; })();
    var text = "📄 " + title + (stuName && title.indexOf(stuName) < 0 ? " · " + stuName : "") + "\n" + L("From ", "จาก ") + A.db.org.name + "\n\n" +
      "⚠️ " + L("Beta version — please confirm the latest, correct information with our admin.", "เวอร์ชันเบต้า — โปรดตรวจสอบข้อมูลล่าสุดที่ถูกต้องกับแอดมินอีกครั้ง");

    var dlg = document.createElement("dialog"); dlg.className = "modal ldoc";
    dlg.innerHTML = '<div class="modal__box"><header><h2>📤 ' + L("Send to LINE", "ส่งเข้า LINE") + ' <small class="beta-tag">BETA</small></h2><button type="button" class="ibtn" data-x aria-label="Close">✕</button></header>' +
      '<div class="ldoc__body"><p class="muted small">' + L("The document is sent as a picture. People who have not connected LINE get it in their inbox / by email.", "ระบบจะส่งเอกสารเป็นรูปภาพ ผู้ที่ยังไม่ได้เชื่อม LINE จะได้รับในกล่องข้อความ / อีเมลแทน") + "</p>" +
      '<fieldset class="ldoc__to"><legend>' + L("Send to", "ส่งถึง") + "</legend>" + ids.map(function (id) {
        var u = A.byId("users", id) || {};
        return '<label class="check"><input type="checkbox" value="' + esc(id) + '" checked> ' + esc(u.name || id) + ' <span class="muted small">(' + esc(A.roleName(u.role)) + ")</span></label>";
      }).join("") + "</fieldset>" +
      '<label class="field"><span>' + L("Message with the picture", "ข้อความที่ส่งพร้อมรูป") + '</span><textarea rows="5" maxlength="1400" data-ld-text>' + esc(text) + "</textarea></label>" +
      '<div class="ldoc__pic" data-ld-pic><span class="muted small">' + L("Making the picture…", "กำลังสร้างรูป…") + "</span></div></div>" +
      '<footer class="btnrow" style="padding:12px 20px 18px"><span class="spacer"></span><button type="button" class="btn" data-x>' + L("Cancel", "ยกเลิก") + '</button><button type="button" class="btn btn--primary" data-ld-send disabled>📤 ' + L("Send", "ส่ง") + "</button></footer></div>";
    document.body.appendChild(dlg);
    function close() { dlg.close(); dlg.remove(); }
    $$("[data-x]", dlg).forEach(function (b) { b.addEventListener("click", close); });
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
    dlg.showModal();

    var big, small, send = $("[data-ld-send]", dlg);
    picture(el).then(function (c) {
      big = jpeg(c, 1400, 0.88); small = jpeg(c, 400, 0.7);
      $("[data-ld-pic]", dlg).innerHTML = '<img src="' + big + '" alt="">';
      send.disabled = false;
    }).catch(function (e) { $("[data-ld-pic]", dlg).innerHTML = '<p class="note note--warn">' + esc(e.message) + "</p>"; });

    send.addEventListener("click", function () {
      var to = $$(".ldoc__to input:checked", dlg).map(function (x) { return x.value; }), msg = $("[data-ld-text]", dlg).value.trim();
      if (!to.length) { A.toast(L("Choose who gets it", "เลือกผู้รับก่อน"), "err"); return; }
      send.disabled = true; send.textContent = L("Sending…", "กำลังส่ง…");
      A.api("POST", "line/files", { name: (base || "document") + ".jpg", data: big.split(",")[1], preview: small.split(",")[1] })
        .then(function (f) { return A.api("POST", "line/send", { ids: to, text: msg, files: [f.token] }); })
        .then(function (r) {
          close();
          A.toast("✅ " + L("Sent to " + r.queued + " people", "ส่งถึง " + r.queued + " คนแล้ว") +
            (r.notLinked && r.notLinked.length ? L(" (" + r.notLinked.length + " without LINE: inbox / email)", " (" + r.notLinked.length + " คนไม่มี LINE: ส่งในระบบ / อีเมล)") : ""));
        })
        .catch(function (e) { send.disabled = false; send.textContent = "📤 " + L("Send", "ส่ง"); A.toast(e.message, "err"); });
    });
  };
})();
