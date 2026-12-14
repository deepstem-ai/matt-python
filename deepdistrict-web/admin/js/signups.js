/* Sign-up requests: people who asked for an account on the sign-in screen. An admin approves (adds ONE new person)
   or turns the request down. The switch here shows / hides "Create a new account" on the sign-in screen. */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc, $ = A.$, $$ = A.$$;
  var state = null;

  function load() { return A.api("GET", "signups").then(function (r) { state = r; A.db.signupsPending = r.items.length; }); }

  A.pages.signups = function () {
    if (!A.isAdmin()) return A.pages.dashboard(new URLSearchParams());
    return {
      title: L("Sign-up requests", "คำขอสมัครใช้งาน"),
      html: '<div data-signups><p class="muted">' + L("Loading…", "กำลังโหลด…") + "</p></div>",
      after: function () { load().then(draw).catch(function (e) { A.toast(e.message, "err"); }); }
    };
  };

  function when(iso) { try { return new Date(iso).toLocaleString(A.lang === "th" ? "th-TH" : "en-GB", { dateStyle: "medium", timeStyle: "short" }); } catch (e) { return iso; } }
  function roleName(r) { return r === "parent" ? L("Parent", "ผู้ปกครอง") : L("Student", "นักเรียน"); }

  function draw() {
    var el = $("[data-signups]"); if (!el || !state) return;
    var on = state.open, link = location.origin + "/admin/#/signup";
    el.innerHTML =
      '<section class="box popups-switch' + (on ? " is-on" : "") + '"><div><h2>' + L("“Create a new account” on the sign-in screen", "ลิงก์ “สร้างบัญชีผู้ใช้ใหม่” ที่หน้าเข้าสู่ระบบ") + " · " +
        (on ? '<span class="ok">' + L("ON", "เปิด") + "</span>" : '<span class="off">' + L("OFF", "ปิด") + "</span>") + "</h2>" +
      '<p class="muted">' + (on ? L("Students and parents can ask for an account. Nobody can sign in until you approve them here; then a one-time link to create their own password goes to their email. Direct link: ", "นักเรียนและผู้ปกครองส่งคำขอสมัครได้ จะเข้าสู่ระบบได้หลังแอดมินอนุมัติที่หน้านี้เท่านั้น จากนั้นระบบจะส่งลิงก์ตั้งรหัสผ่าน (ใช้ได้ครั้งเดียว) ไปที่อีเมลของเขา ลิงก์ตรง: ") + "<code>" + esc(link) + "</code>"
        : L("Switched off: the sign-in screen shows no sign-up link and the server refuses new requests. You can still send a sign-up link from a person's page.", "ปิดอยู่: หน้าเข้าสู่ระบบไม่มีลิงก์สมัคร และเซิร์ฟเวอร์ไม่รับคำขอใหม่ ยังส่งลิงก์สมัครจากหน้าของแต่ละคนได้ตามปกติ")) + "</p></div>" +
      '<button class="btn ' + (on ? "btn--danger" : "btn--primary") + '" data-su-open="' + (on ? "0" : "1") + '">' + (on ? L("Turn off", "ปิด") : L("Turn on", "เปิด")) + "</button></section>" +
      (state.items.length ? state.items.map(function (d) {
        var rows = [[L("Email", "อีเมล"), d.email], [L("Phone / LINE", "โทรศัพท์ / LINE"), d.phone], [L("Nickname", "ชื่อเล่น"), d.nick], [L("School", "โรงเรียน"), d.school], [L("Grade or age", "ชั้นเรียนหรืออายุ"), d.grade],
          [d.role === "parent" ? L("Child", "บุตร") : L("Parent", "ผู้ปกครอง"), d.child], [L("Message", "ข้อความ"), d.note]].filter(function (r) { return r[1]; });
        return '<section class="box su-req" data-su="' + esc(d.id) + '"><h2>' + esc(d.name) + ' <span class="badge">' + esc(roleName(d.role)) + '</span></h2><p class="muted small">' + esc(L("Asked ", "ขอเมื่อ ") + when(d.at)) + "</p>" +
          (!d.exists ? '<p class="muted small">' + L("Before approving, make sure this is really the person (for example call the phone number) — a parent account will see their child's lessons once you link them.", "ก่อนอนุมัติ ตรวจสอบว่าเป็นบุคคลนั้นจริง (เช่น โทรตามเบอร์ที่ให้ไว้) — บัญชีผู้ปกครองจะเห็นข้อมูลการเรียนของบุตรเมื่อเชื่อมกันแล้ว") + "</p>" : "") +
          (d.exists ? '<div class="alert">' + L("This email already has an account. Turn the request down — the person can use “Forgot password” instead.", "อีเมลนี้มีบัญชีอยู่แล้ว ให้ปฏิเสธคำขอนี้ เจ้าของอีเมลใช้ “ลืมรหัสผ่าน” แทนได้") + "</div>" : "") +
          '<dl class="su-dl">' + rows.map(function (r) { return "<dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>"; }).join("") + "</dl>" +
          '<div class="btnrow">' + (d.exists ? "" : '<label>' + L("Add as", "เพิ่มเป็น") + ' <select data-su-role><option value="student"' + (d.role === "student" ? " selected" : "") + ">" + esc(roleName("student")) + '</option><option value="parent"' + (d.role === "parent" ? " selected" : "") + ">" + esc(roleName("parent")) + "</option></select></label>" +
            '<button class="btn btn--primary" data-su-do="approve">✓ ' + L("Approve", "อนุมัติ") + "</button>") +
          '<button class="btn btn--danger" data-su-do="reject">✕ ' + L("Turn down", "ปฏิเสธ") + "</button></div></section>";
      }).join("") : A.empty("No sign-up requests waiting.", "ไม่มีคำขอสมัครที่รออนุมัติ"));
    var ob = $("[data-su-open]", el);
    ob.addEventListener("click", function () {
      var open = ob.getAttribute("data-su-open") === "1";
      if (open && !confirm(L("Show “Create a new account” on the sign-in screen? Anyone can then ask for an account; nobody can sign in until you approve them.", "แสดง “สร้างบัญชีผู้ใช้ใหม่” ที่หน้าเข้าสู่ระบบไหม? ทุกคนจะส่งคำขอได้ แต่จะเข้าสู่ระบบได้หลังแอดมินอนุมัติเท่านั้น"))) return;
      A.api("POST", "signups/open", { open: open }).then(function (r) { state.open = r.open; draw(); A.toast(r.open ? L("Sign-up link is on", "เปิดลิงก์สมัครแล้ว") : L("Sign-up link is off", "ปิดลิงก์สมัครแล้ว")); }).catch(function (e) { A.toast(e.message, "err"); });
    });
    $$("[data-su-do]", el).forEach(function (b) {
      b.addEventListener("click", function () {
        var box = b.closest("[data-su]"), id = box.getAttribute("data-su"), act = b.getAttribute("data-su-do"), d = state.items.filter(function (x) { return x.id === id; })[0] || {};
        var sel = $("[data-su-role]", box), role = sel ? sel.value : d.role;
        if (act === "approve" && !confirm(L("Add " + d.name + " as a " + roleName(role).toLowerCase() + "? A one-time link to create their password goes to " + d.email + ".", "เพิ่ม " + d.name + " เป็น" + roleName(role) + " ไหม? ระบบจะส่งลิงก์ตั้งรหัสผ่าน (ใช้ได้ครั้งเดียว) ไปที่ " + d.email))) return;
        if (act === "reject" && !confirm(L("Turn down the request from " + d.name + "? It is removed.", "ปฏิเสธคำขอของ " + d.name + " ไหม? คำขอจะถูกลบ"))) return;
        b.disabled = true;
        A.api("POST", "signups/decide", { id: id, action: act, role: role }).then(function (r) {
          A.toast(act === "approve" ? L("Added. Link them to their child / parent from the person's page if needed.", "เพิ่มแล้ว เชื่อมกับบุตร / ผู้ปกครองได้ที่หน้าของบุคคลนั้น") : L("Request turned down", "ปฏิเสธคำขอแล้ว"));
          if (act === "approve") A.inviteDialog({ name: r.name || d.name }, r);
          return (act === "approve" ? A.load() : Promise.resolve()).then(load).then(function () { A.route(); });
        }).catch(function (e) { b.disabled = false; A.toast(e.message, "err"); load().then(draw); });
      });
    });
  }
})();
