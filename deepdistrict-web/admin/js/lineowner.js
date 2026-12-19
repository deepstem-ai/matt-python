/* DeepDistrict back office — Owner LINE / Super User (since 6.5 r77.046)
   Settings → "👑 Owner LINE": an admin makes a one-time code for the first Super User; typing "เจ้าของ 123456" in the
   owner's own LINE chat with DeepDistrict turns on the owner menu there. After that, Super Users add, change and
   remove other LINE users from LINE (🔐 LINE access); here admins can see the list and remove a LINE (e.g. a lost phone). */
(function () {
  "use strict";
  var A = window.DDA, L = function (en, th) { return A.L(en, th); }, esc = function (s) { return A.esc(s); };
  var LV = { super: ["👑 Super User", "👑 Super User"], manager: ["🛠 Manager", "🛠 ผู้จัดการ"], viewer: ["👀 View only", "👀 ดูอย่างเดียว"] };
  var WHAT = {
    super: ["Everything: contacts, lesson changes, and adds / removes other LINE users", "ทุกอย่าง: ข้อมูลติดต่อ แก้คาบ และเพิ่ม / ลบผู้ใช้ LINE คนอื่น"],
    manager: ["See all + contacts · mark lessons done / no-show · cancel with a reason · close waiting messages", "ดูทั้งหมด + ข้อมูลติดต่อ · บันทึกเรียนแล้ว / ไม่มา · ยกเลิกคาบพร้อมเหตุผล · ปิดงานรอตอบ"],
    viewer: ["Lessons, calendar, students, waiting items (no contacts, no changes)", "ตารางเรียน ปฏิทิน นักเรียน งานรอตอบ (ไม่เห็นเบอร์โทร แก้ไขไม่ได้)"]
  };

  A.ownerBox = function () {
    return '<section class="box" id="owner-line"><header><h2>👑 ' + L("Owner LINE · Super User", "LINE ของเจ้าของ · Super User") + "</h2></header>" +
      '<p class="muted">' + L("Run the centre from LINE: today's lessons, the calendar, every student with contacts, what needs attention and what is waiting — and mark or cancel lessons (always confirmed, kept in the history). The owner LINE gets its own menu at the bottom of the chat.",
        "ทำงานผ่าน LINE: คาบวันนี้ ปฏิทิน นักเรียนทุกคนพร้อมข้อมูลติดต่อ สิ่งที่ต้องดูแล งานรอตอบ และบันทึก / ยกเลิกคาบได้ (ยืนยันทุกครั้ง เก็บในประวัติ) LINE ของเจ้าของจะมีเมนูของตัวเองด้านล่างแชท") + "</p>" +
      '<div data-owner-line><p class="muted">…</p></div></section>';
  };

  function draw(box) {
    A.api("GET", "line/owners").then(function (r) {
      var rows = r.owners || [], html = "", CODE = "";
      if (rows.length) {
        html += A.table([L("LINE", "LINE"), L("Level", "ระดับ"), L("Since", "ตั้งแต่"), ""], rows.map(function (o) {
          return { cells: ["<b>" + esc(o.name || "LINE") + "</b>", esc(L(LV[o.level][0], LV[o.level][1])) + '<br><small class="muted">' + esc(L(WHAT[o.level][0], WHAT[o.level][1])) + "</small>",
            esc((o.at || "").slice(0, 16).replace("T", " ")) + (o.by ? '<br><small class="muted">' + esc(L("code by ", "รหัสโดย ") + o.by) + "</small>" : ""),
            '<button class="btn" data-owner-rm="' + esc(o.lineId) + '" data-name="' + esc(o.name || "LINE") + '">' + L("Remove", "นำออก") + "</button>"] };
        }));
      }
      if (rows.length) {
        var m = r.menu, when = m && m.at ? new Date(m.at * 1000).toLocaleString() : "";
        html += '<div class="ol-menu">' + (m ? (m.ok ? '<span class="ol-ok">✓ ' + L("Owner menu sent to LINE", "ส่งเมนูเจ้าของให้ LINE แล้ว") + "</span>" : '<span class="ol-bad">⚠ ' + L("LINE did not take the owner menu: ", "LINE ไม่รับเมนูเจ้าของ: ") + esc(m.info || "") + "</span>") + ' <small class="muted">' + esc(when) + "</small>"
          : '<span class="muted">' + L("The owner menu has not been sent yet.", "ยังไม่ได้ส่งเมนูเจ้าของ") + "</span>") +
          '<button class="btn" data-owner-menu>🔄 ' + L("Send the owner menu again", "ส่งเมนูเจ้าของอีกครั้ง") + "</button>" +
          '<small class="muted">' + L("If the owner menu is missing in LINE, press this, then close and reopen the DeepDistrict chat. In LINE, typing เจ้าของ also brings it back.", "ถ้าใน LINE ไม่เห็นเมนูเจ้าของ กดปุ่มนี้ แล้วปิด-เปิดแชท DeepDistrict ใหม่ หรือพิมพ์ เจ้าของ ใน LINE ก็เรียกกลับมาได้") + "</small></div>";
      }
      if (r.code) {
        var until = new Date(r.code.exp * 1000);
        CODE = '<div class="ol-code"><small>' + L("Type this in the owner's LINE chat with DeepDistrict (one use, until ", "พิมพ์ในแชท DeepDistrict บน LINE ของเจ้าของ (ใช้ได้ครั้งเดียว ถึง ") + esc(("0" + until.getHours()).slice(-2) + ":" + ("0" + until.getMinutes()).slice(-2)) + ")</small>" +
          "<b>เจ้าของ " + esc(r.code.code) + "</b><small>" + L("or in English: owner ", "หรือภาษาอังกฤษ: owner ") + esc(r.code.code) + '</small><button class="btn" data-owner-cancel>' + L("Cancel code", "ยกเลิกรหัส") + "</button></div>";
      }
      if (!r.supers) {
        html += (rows.length ? "" : '<ol class="ol-steps"><li>' + L("Press the button and keep this page open", "กดปุ่มด้านล่าง แล้วเปิดหน้านี้ค้างไว้") + "</li><li>" + L("On your phone, open LINE → the DeepDistrict chat", "บนมือถือ เปิด LINE → แชท DeepDistrict") + "</li><li>" + L("Type the code shown, e.g. เจ้าของ 123456 — the owner menu appears", "พิมพ์รหัสที่แสดง เช่น เจ้าของ 123456 — เมนูเจ้าของจะขึ้นทันที") + "</li></ol>") +
          (r.code ? CODE : '<div class="btnrow"><button class="btn btn--primary" data-owner-code>👑 ' + L("Make a Super User code", "สร้างรหัส Super User") + "</button></div>");
      } else {
        html += '<p class="muted small">' + L("To add someone else (Manager or View only), the Super User taps 🔐 LINE access → ➕ Add a person in LINE and sends them the code. People with access stay separate from back-office admins.",
          "เพิ่มคนอื่น (ผู้จัดการ หรือ ดูอย่างเดียว): Super User แตะ 🔐 สิทธิ์ผู้ใช้ → ➕ เพิ่มผู้ใช้ ใน LINE แล้วส่งรหัสให้ สิทธิ์ใน LINE แยกจากแอดมินหลังบ้าน") + "</p>";
      }
      box.innerHTML = html;
    }).catch(function (e) { box.innerHTML = '<p class="muted">' + esc(e.message) + "</p>"; });
  }
  function redraw() { var b = document.querySelector("[data-owner-line]"); if (b) draw(b); }
  function post(body) { return A.api("POST", "line/owners", body).then(redraw).catch(function (e) { A.toast(e.message, "err"); }); }

  new MutationObserver(function () {
    var box = document.querySelector("[data-owner-line]:not([data-drawn])");
    if (box) { box.setAttribute("data-drawn", "1"); draw(box); }
  }).observe(document.body, { childList: true, subtree: true });

  document.addEventListener("click", function (ev) {
    if (ev.target.closest("[data-owner-code]")) { ev.preventDefault(); return post({ action: "code", level: "super" }); }
    var mb = ev.target.closest("[data-owner-menu]");
    if (mb) {
      ev.preventDefault(); mb.disabled = true;
      return A.api("POST", "line/ownermenu", { remake: !!(mb.closest(".ol-menu").querySelector(".ol-bad")) }).then(function (x) {
        A.toast(x.ok ? "✅ " + L("Owner menu sent — reopen the LINE chat", "ส่งเมนูเจ้าของแล้ว — ปิด-เปิดแชท LINE ใหม่") : "⚠ " + (x.info || "LINE"), x.ok ? "" : "err"); redraw();
      }).catch(function (e) { A.toast(e.message, "err"); mb.disabled = false; });
    }
    if (ev.target.closest("[data-owner-cancel]")) { ev.preventDefault(); return post({ action: "cancel" }); }
    var rm = ev.target.closest("[data-owner-rm]");
    if (!rm) return;
    ev.preventDefault();
    A.confirmCard(L("Remove this LINE?", "นำ LINE นี้ออก?"), "<p><b>" + esc(rm.getAttribute("data-name")) + "</b></p><p class=\"muted\">" + L("Its owner menu and access end now; it goes back to the normal customer menu. Use this for a lost phone or someone who left.", "สิทธิ์และเมนูเจ้าของหยุดทันที กลับเป็นเมนูลูกค้าตามปกติ ใช้กรณีมือถือหาย หรือคนที่ออกไปแล้ว") + "</p>",
      L("Remove", "นำออก"), L("Back", "กลับ")).then(function (yes) { if (yes) post({ action: "remove", lineId: rm.getAttribute("data-owner-rm") }); });
  });
})();
