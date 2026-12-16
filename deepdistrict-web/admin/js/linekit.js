/* DeepDistrict back office — LINE tools for selling courses (since 6.5 r72).
   One page, four tools, each on its own screen with a live phone preview:
   📲 Menu at the bottom of the chat (the step-by-step builder in lineseason.js)
   🃏 Course cards: swipeable cards sent in the chat (LINE Flex message, built on the server from checked fields)
   💬 Auto reply: people type "คอร์ส" / "สมัคร" … and get a question with one-tap course buttons (free replies)
   📝 Enrolment forms: the short form opened from a card; requests land here for staff
   Only LINE settings and new enquiries change here — never learners, lessons or payments. */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc, $ = A.$, $$ = A.$$;
  var COLORS = ["#1C3FAE", "#7C3AED", "#DB2777", "#EA580C", "#059669", "#0891B2", "#111827", "#CA8A04"];
  var GROUP_E = { programming: "💻", software: "📱", ai: "🧠", hardware: "🤖", research: "🔬", tests: "🎯", custom: "📘" };
  var TOOLS = [
    ["menu", "📲", "Chat menu", "เมนูด้านล่างแชท", "The picture menu people tap", "รูปเมนูที่ลูกค้าแตะได้"],
    ["cards", "🃏", "Course cards", "การ์ดคอร์ส", "Swipeable cards in the chat", "การ์ดคอร์สปัดดูได้ในแชท"],
    ["reply", "💬", "Auto reply", "ตอบอัตโนมัติ", "One-tap answers to “คอร์ส”, “สมัคร”…", "ลูกค้าพิมพ์ \"คอร์ส\" แล้วมีปุ่มให้แตะ"],
    ["forms", "📝", "Enrolment forms", "ใบสมัครเรียน", "Requests from the form", "คำขอสมัครที่ลูกค้ากรอกมา"]
  ];
  var TPLS = [["gradient", "ไล่สี", "Gradient"], ["clean", "ขาวสะอาด", "Clean white"], ["soft", "พาสเทล", "Soft"], ["dark", "ดาร์ก", "Dark"], ["bold", "สีเต็ม", "Bold colour"]];
  var S = null;           // { cfg, enquiries, people, site, tool, picked, q, filter, dirty }

  function th(x) { return x && typeof x === "object" ? (x.th || x.en || "") : String(x || ""); }
  function tint(h, w) { var n = parseInt(h.slice(1), 16); return "#" + [n >> 16, (n >> 8) & 255, n & 255].map(function (v) { return ("0" + Math.round(v + (255 - v) * w).toString(16)).slice(-2); }).join(""); }
  function darker(h, f) { var n = parseInt(h.slice(1), 16); f = f || .55; return "#" + [n >> 16, (n >> 8) & 255, n & 255].map(function (v) { return ("0" + Math.round(v * f).toString(16)).slice(-2); }).join(""); }
  function shortT(t, n) { t = String(t || "").split(" · ")[0].split(": ")[0].trim(); n = n || 20; return t.length <= n ? t : t.slice(0, n - 1) + "…"; }
  function siteCourse(code) { return (((window.DD_CONTENT || {}).courses) || []).filter(function (c) { return c.code === code; })[0]; }
  function cardFor(code, i) {
    var c = A.course(code) || { code: code, title: code, group: "custom", hours: "" }, sc = siteCourse(code), txt = sc ? th(sc.text) : "";
    if (txt.length > 200) txt = txt.slice(0, 200).replace(/\s+\S*$/, "") + "…";
    return { code: code, emoji: GROUP_E[c.group] || "📘", color: COLORS[i % COLORS.length], title: th(c.title).slice(0, 60), line: "", desc: txt,
      hours: c.hours ? c.hours + " ชั่วโมง" : "", price: "", tag: "", img: "" };
  }

  A.pages.linekit = function (params) {
    if (!A.isAdmin()) return A.pages.dashboard(new URLSearchParams());
    var tool = (params && params.get && params.get("t")) || "menu";
    return {
      title: L("LINE: menu & course cards", "LINE: เมนูและคอร์สในแชท"),
      html: A.lineTabs("linekit") + '<div class="lk" data-lk><p class="muted">' + L("Loading…", "กำลังโหลด…") + "</p></div>",
      after: function () {
        A.api("GET", "line/kit").then(function (d) {
          var keep = S && S.dirty ? S : null;   // unsaved changes stay when moving between the four tools
          S = { cfg: keep ? keep.cfg : d.config, enquiries: d.enquiries, people: d.people || [], site: d.site || "", tool: tool, picked: keep ? keep.picked : {}, q: "", filter: keep ? keep.filter : "new", dirty: !!keep, to: keep ? keep.to : "all" };
          A.db.enquiriesNew = d.enquiries.filter(function (x) { return x.status === "new"; }).length;
          draw();
        }).catch(function (e) { var el = $("[data-lk]"); if (el) el.innerHTML = '<p class="alert">' + esc(e.message) + "</p>"; });
      }
    };
  };

  /* ------------------------------------------------------------ page frame: four big tool buttons */
  function draw() {
    var el = $("[data-lk]"); if (!el || !S) return;
    var n = S.enquiries.filter(function (x) { return x.status === "new"; }).length;
    var badge = { cards: S.cfg.cards.length ? S.cfg.cards.length + L(" cards", " ใบ") : L("not set", "ยังไม่ตั้ง"), reply: S.cfg.qr.on ? L("on", "เปิด") : L("off", "ปิด"), forms: n ? n + L(" new", " ใหม่") : (S.cfg.form.on ? L("on", "เปิด") : L("off", "ปิด")), menu: "" };
    el.innerHTML = '<nav class="lk__tools">' + TOOLS.map(function (t) {
      return '<a href="#/linekit?t=' + t[0] + '" class="lk__tool' + (S.tool === t[0] ? " is-on" : "") + '" data-lk-tool="' + t[0] + '"><span class="lk__ico">' + t[1] + "</span><span><b>" + esc(L(t[2], t[3])) + "</b><small>" + esc(L(t[4], t[5])) + "</small></span>" +
        (badge[t[0]] ? '<i class="lk__badge' + (t[0] === "forms" && n ? " is-hot" : "") + '">' + esc(badge[t[0]]) + "</i>" : "") + "</a>";
    }).join("") + "</nav><div data-lk-body></div>";
    var body = $("[data-lk-body]", el);
    body.oninput = body.onchange = body.onclick = null;   // each tool sets its own handlers
    if (S.tool === "menu") { body.innerHTML = '<section class="box sea" data-sea></section>'; A.seasonMount($("[data-sea]", body)); }
    else if (S.tool === "cards") cardsTool(body);
    else if (S.tool === "reply") replyTool(body);
    else formsTool(body);
  }

  /* ------------------------------------------------------------ the phone preview */
  function bubbleHtml(c) {
    var form = S.cfg.form.on, lk = S.cfg.look || {}, tpl = lk.tpl || "gradient", col = c.color, head, ttl, sub, chipB, chipF, bodyB, txt;
    if (tpl === "clean") { head = "#fff"; ttl = darker(col, .8); sub = "#64748B"; chipB = col; chipF = "#fff"; bodyB = "#fff"; txt = "#334155"; }
    else if (tpl === "soft") { head = tint(col, .82); ttl = darker(col, .6); sub = darker(col, .8); chipB = "rgba(255,255,255,.7)"; chipF = darker(col, .7); bodyB = "#fff"; txt = "#334155"; }
    else if (tpl === "dark") { head = "linear-gradient(160deg,#0F172A,#1E293B)"; ttl = "#fff"; sub = tint(col, .45); chipB = col; chipF = "#fff"; bodyB = "#0F172A"; txt = "#CBD5E1"; }
    else if (tpl === "bold") { head = col; ttl = "#fff"; sub = "rgba(255,255,255,.85)"; chipB = "rgba(0,0,0,.2)"; chipF = "#fff"; bodyB = tint(col, .9); txt = "#1E293B"; }
    else { head = "linear-gradient(135deg," + col + "," + darker(col) + ")"; ttl = "#fff"; sub = "rgba(255,255,255,.8)"; chipB = "rgba(255,255,255,.2)"; chipF = "#fff"; bodyB = "#fff"; txt = "#334155"; }
    var size = { md: 1, lg: 1.12, xl: 1.3 }[lk.size || "lg"] * (tpl === "bold" ? 1.15 : 1), fill = lk.btn !== "soft";
    return '<div class="fx" style="background:' + bodyB + '">' + (c.img ? '<img class="fx__hero" alt="" src="' + esc(c.img) + '">' : "") +
      '<div class="fx__head" style="background:' + head + (tpl === "clean" ? ";border-top:5px solid " + col : "") + '">' +
      '<div class="fx__top"><span class="fx__emo">' + esc(c.emoji || "📘") + '</span><span class="fx__tag" style="background:' + chipB + ";color:" + chipF + '">' + esc(c.tag ? "🔥 " + c.tag : c.code) + "</span></div>" +
      '<b style="color:' + ttl + ";font-size:" + size + 'em">' + esc(c.title || c.code) + "</b>" + (c.line ? '<small style="color:' + sub + '">' + esc(c.line) + "</small>" : "") + "</div>" +
      '<div class="fx__body" style="color:' + txt + '">' + (c.desc ? "<p>" + esc(c.desc) + "</p>" : "") + (c.hours ? "<p>⏱ " + esc(c.hours) + "</p>" : "") + (c.price ? "<p><b>💰 " + esc(c.price) + "</b></p>" : "") +
      "<small>" + esc(c.code) + " · DeepDistrict</small></div>" +
      '<div class="fx__foot">' + (form ? '<span class="fx__btn fx__btn--p" style="background:' + (fill ? col : tint(col, .75)) + ";color:" + (fill ? "#fff" : darker(col, .7)) + '">📝 สมัครเรียน</span>' : "") +
      '<span class="fx__btn"' + (tpl === "dark" ? ' style="background:#334155;color:#fff"' : "") + '>รายละเอียดคอร์ส</span><span class="fx__link" style="color:' + (tpl === "dark" ? tint(col, .5) : darker(col, .85)) + '">💬 สอบถาม</span></div></div>';
  }
  function chips() {
    var cs = S.cfg.cards.map(function (c) { return (c.emoji || "📘") + " " + shortT(c.title, 17); });
    if (S.cfg.cards.length > 1) cs.push("📚 ดูทั้งหมด");
    if (S.cfg.form.on) cs.push("📝 กรอกใบสมัคร");
    cs.push("💬 คุยกับเจ้าหน้าที่");
    return '<div class="phone__qr">' + cs.slice(0, 13).map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("") + "</div>";
  }
  function phone(inner, foot) {
    return '<figure class="lk__pv"><div class="phone"><div class="phone__top">‹ DeepDistrict</div><div class="phone__chat">' + inner + "</div>" + (foot || "") + "</div>" +
      '<figcaption class="muted small">' + L("Preview — close to what people see in LINE", "ตัวอย่าง — ใกล้เคียงกับที่ลูกค้าเห็นใน LINE") + "</figcaption></figure>";
  }
  function cardsPreview() {
    if (!S.cfg.cards.length) return phone('<p class="phone__msg">' + L("Choose courses on the left — the cards appear here.", "เลือกคอร์สทางซ้าย แล้วการ์ดจะขึ้นที่นี่") + "</p>");
    return phone((S.cfg.intro ? '<p class="phone__msg">' + esc(S.cfg.intro) + "</p>" : "") + '<div class="fx-row">' + S.cfg.cards.map(bubbleHtml).join("") + "</div>", S.cfg.qr.on ? chips() : "");
  }

  /* ------------------------------------------------------------ 🃏 course cards */
  function cardsTool(body) {
    var groups = {}, order = [], q = S.q.toLowerCase();
    A.coursesByGroup(A.courses().filter(function (c) { return c.status === "open" && c.visible !== false; })).forEach(function (c) {
      var g = A.groupName(c.group); if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(c);
    });
    var on = {}; S.cfg.cards.forEach(function (c) { on[c.code] = true; });
    body.innerHTML = '<div class="lk__grid"><div class="lk__main">' +
      '<section class="box"><h3 class="lk__h"><i>1</i>' + L("Choose courses", "เลือกคอร์ส") + ' <span class="muted small">' + L("up to 10 · ", "สูงสุด 10 · ") + L("chosen ", "เลือกแล้ว ") + S.cfg.cards.length + "</span></h3>" +
      '<input type="search" class="lk__search" data-lk-q placeholder="' + esc(L("Search a course or code…", "ค้นหาคอร์สหรือรหัส…")) + '" value="' + esc(S.q) + '">' +
      '<div class="lk__clist">' + order.map(function (g) {
        var rows = groups[g].filter(function (c) { return !q || (c.code + " " + th(c.title) + " " + (c.title.en || "")).toLowerCase().indexOf(q) >= 0; });
        return rows.length ? '<div class="lk__cg"><b>' + esc(g) + "</b>" + rows.map(function (c) {
          return '<label class="lk__cc' + (on[c.code] ? " is-on" : "") + '"><input type="checkbox" data-lk-pick value="' + esc(c.code) + '"' + (on[c.code] ? " checked" : "") + "><code>" + esc(c.code) + "</code><span>" + esc(th(c.title)) + "</span></label>";
        }).join("") + "</div>" : "";
      }).join("") + "</div></section>" +
      '<section class="box"><h3 class="lk__h"><i>2</i>' + L("Look of the cards", "หน้าตาการ์ด") + "</h3>" +
      '<div class="lk__look"><div><span class="muted small">' + L("Template", "แม่แบบ") + '</span><div class="lk__tpls">' + TPLS.map(function (t) {
        var lk = S.cfg.look || {}; return '<button type="button" class="lk__tpl lk__tpl--' + t[0] + ((lk.tpl || "gradient") === t[0] ? " is-on" : "") + '" data-lk-look="tpl" data-v="' + t[0] + '"><i></i>' + esc(L(t[2], t[1])) + "</button>";
      }).join("") + "</div></div>" +
      '<div><span class="muted small">' + L("Title size", "ขนาดหัวข้อ") + '</span><div class="seg">' + [["md", "S"], ["lg", "M"], ["xl", "L"]].map(function (z) { return '<button type="button" data-lk-look="size" data-v="' + z[0] + '"' + (((S.cfg.look || {}).size || "lg") === z[0] ? ' aria-pressed="true"' : "") + ">" + z[1] + "</button>"; }).join("") + "</div></div>" +
      '<div><span class="muted small">' + L("Enrol button", "ปุ่มสมัคร") + '</span><div class="seg">' + [["fill", L("Solid", "สีเข้ม")], ["soft", L("Soft", "สีอ่อน")]].map(function (z) { return '<button type="button" data-lk-look="btn" data-v="' + z[0] + '"' + (((S.cfg.look || {}).btn || "fill") === z[0] ? ' aria-pressed="true"' : "") + ">" + esc(z[1]) + "</button>"; }).join("") + "</div></div>" +
      '<div><span class="muted small">' + L("One colour for all cards", "ใช้สีเดียวทุกการ์ด") + '</span><div class="lk__sw">' + COLORS.map(function (x) { var all = S.cfg.cards.length && S.cfg.cards.every(function (c) { return c.color === x; }); return '<button type="button" class="' + (all ? "is-on" : "") + '" style="background:' + x + '" data-lk-allc="' + x + '" aria-label="' + x + '" title="' + esc(L("All cards in this colour", "ทุกการ์ดใช้สีนี้")) + '"></button>'; }).join("") + '<button type="button" class="lk__rainbow" data-lk-allc="mix" title="' + esc(L("Different colours", "หลายสี")) + '">🌈</button></div></div></div></section>' +
      '<section class="box"><h3 class="lk__h"><i>3</i>' + L("Edit each card", "แก้ไขแต่ละการ์ด") + ' <span class="muted small">' + L("tap a card to open it", "แตะการ์ดเพื่อแก้") + "</span></h3>" +
      (S.cfg.cards.length ? '<div class="lk__cards">' + S.cfg.cards.map(function (c, i) {
        return '<details class="lk__card" data-lk-card="' + i + '"><summary><span class="lk__dot" style="background:' + esc(c.color) + '">' + esc(c.emoji) + "</span><b>" + esc(c.title) + "</b><code>" + esc(c.code) + "</code>" +
          '<span class="lk__mv"><button type="button" class="btn btn--xs" data-lk-mv="-1" title="' + esc(L("Move up", "เลื่อนขึ้น")) + '">↑</button><button type="button" class="btn btn--xs" data-lk-mv="1" title="' + esc(L("Move down", "เลื่อนลง")) + '">↓</button><button type="button" class="btn btn--xs btn--ghost" data-lk-rm title="' + esc(L("Remove", "เอาออก")) + '">✕</button></span></summary>' +
          '<div class="lk__cf"><div class="lk__row"><label class="field lk__emo"><span>' + L("Icon", "ไอคอน") + '</span><input data-cf="emoji" maxlength="8" value="' + esc(c.emoji) + '"></label>' +
          '<div class="field"><span>' + L("Colour", "สี") + '</span><div class="lk__sw">' + COLORS.map(function (x) { return '<button type="button" class="' + (x === c.color ? "is-on" : "") + '" style="background:' + x + '" data-lk-color="' + x + '" aria-label="' + x + '"></button>'; }).join("") +
            '<label class="lk__pick" title="' + esc(L("Any colour", "เลือกสีเอง")) + '"><input type="color" data-lk-cpick value="' + esc(c.color) + '">🎨</label></div></div></div>' +
          '<label class="field"><span>' + L("Title", "ชื่อคอร์ส") + '</span><input data-cf="title" maxlength="60" value="' + esc(c.title) + '"></label>' +
          '<label class="field"><span>' + L("Short line (who it is for)", "บรรทัดสั้น (เหมาะกับใคร)") + '</span><input data-cf="line" maxlength="80" value="' + esc(c.line) + '" placeholder="' + esc(L("e.g. For M.3 students · small groups", "เช่น สำหรับ ม.3 · เรียนกลุ่มเล็ก")) + '"></label>' +
          '<label class="field"><span>' + L("Description", "รายละเอียด") + '</span><textarea data-cf="desc" rows="3" maxlength="220">' + esc(c.desc) + "</textarea></label>" +
          '<div class="lk__row3"><label class="field"><span>⏱ ' + L("Hours", "ชั่วโมง") + '</span><input data-cf="hours" maxlength="24" value="' + esc(c.hours) + '"></label>' +
          '<label class="field"><span>💰 ' + L("Price (optional)", "ราคา (ไม่ใส่ก็ได้)") + '</span><input data-cf="price" maxlength="30" value="' + esc(c.price) + '" placeholder="' + esc(L("e.g. 9,900 THB", "เช่น 9,900 บาท")) + '"></label>' +
          '<label class="field"><span>🔥 ' + L("Badge (optional)", "ป้าย (ไม่ใส่ก็ได้)") + '</span><input data-cf="tag" maxlength="16" value="' + esc(c.tag) + '" placeholder="' + esc(L("e.g. Popular", "เช่น ยอดนิยม")) + '"></label></div>' +
          '<label class="field"><span>🖼 ' + L("Picture link (optional, https://…)", "ลิงก์รูป (ไม่ใส่ก็ได้ https://…)") + '</span><input data-cf="img" maxlength="900" value="' + esc(c.img) + '"></label></div></details>';
      }).join("") + "</div>" : A.empty("Tick courses above to make their cards.", "ติ๊กคอร์สด้านบนเพื่อสร้างการ์ด")) +
      '<label class="field"><span>' + L("Message above the cards (optional)", "ข้อความเหนือการ์ด (ไม่ใส่ก็ได้)") + '</span><input data-lk-intro maxlength="300" value="' + esc(S.cfg.intro || "") + '" placeholder="' + esc(L("e.g. New term courses are open 🎉 swipe to see more", "เช่น เปิดรับสมัครเทอมใหม่แล้ว 🎉 ปัดดูคอร์สได้เลย")) + '"></label>' +
      '<div class="btnrow"><button type="button" class="btn btn--primary" data-lk-save>💾 ' + L("Save the cards", "บันทึกการ์ด") + '</button><span class="muted small" data-lk-saved>' + (S.dirty ? L("Not saved yet", "ยังไม่ได้บันทึก") : "") + "</span></div></section>" +
      '<section class="box"><h3 class="lk__h"><i>4</i>' + L("Send the cards in the chat", "ส่งการ์ดเข้าแชท") + "</h3>" +
      '<p class="muted small">' + L("Saved cards are also the answers of the auto reply — people can see them any time, free. Sending them now is a push message: it counts one message per person in your LINE plan.",
        "การ์ดที่บันทึกแล้วจะใช้ตอบอัตโนมัติด้วย ลูกค้าเรียกดูเองได้ตลอดโดยไม่เสียโควตา การส่งตอนนี้เป็นข้อความ push นับโควตาคนละ 1 ข้อความ") + "</p>" +
      sendTo() + '<div class="btnrow"><button type="button" class="btn btn--primary" data-lk-send>🚀 ' + L("Send the cards now", "ส่งการ์ดตอนนี้") + "</button></div></section>" +
      '</div>' + '<div class="lk__side" data-lk-pv>' + cardsPreview() + "</div></div>";
    peopleList(body);
    wireCards(body);
  }
  function sendTo() {
    return '<div class="wz__opts"><label class="wz__opt"><input type="radio" name="lk-to" value="all"' + (S.to !== "some" ? " checked" : "") + '><span><b>👥 ' + L("Everyone on LINE", "ทุกคนที่เป็นเพื่อน LINE") + '</b></span></label><label class="wz__opt"><input type="radio" name="lk-to" value="some"' + (S.to === "some" ? " checked" : "") + '><span><b>🎯 ' + L("Chosen people", "เลือกบางคน") + "</b></span></label></div>" +
      '<div class="sea__pick" data-lk-who' + (S.to === "some" ? "" : " hidden") + '><input type="search" data-lk-pq placeholder="' + esc(L("Search a name…", "ค้นหาชื่อ…")) + '"><div class="sea__list" data-lk-plist></div><p class="muted small" data-lk-pcount></p></div>';
  }
  function peopleList(root) {
    var el = $("[data-lk-plist]", root); if (!el) return;
    var q = (($("[data-lk-pq]", root) || {}).value || "").toLowerCase();
    var rows = S.people.filter(function (p) { return !q || (p.name + " " + (p.kids || []).join(" ")).toLowerCase().indexOf(q) >= 0; });
    el.innerHTML = rows.length ? rows.map(function (p) {
      return '<label class="sea__p"><input type="checkbox" value="' + esc(p.key) + '"' + (S.picked[p.key] ? " checked" : "") + "> <b>" + esc(p.name) + "</b>" + ((p.kids || []).length ? ' <span class="muted small">' + L("of ", "ของ ") + esc(p.kids.join(", ")) + "</span>" : "") + "</label>";
    }).join("") : '<p class="muted small">' + L("Nobody on LINE yet.", "ยังไม่มีใครใน LINE") + "</p>";
    $("[data-lk-pcount]", root).textContent = L("Chosen: ", "เลือกแล้ว: ") + Object.keys(S.picked).length + L(" people", " คน");
  }
  function refreshPreview(root) { var pv = $("[data-lk-pv]", root); if (pv) pv.innerHTML = S.tool === "reply" ? replyPreview() : cardsPreview(); }
  function dirty(root) { S.dirty = true; var s = $("[data-lk-saved]", root); if (s) s.textContent = L("Not saved yet", "ยังไม่ได้บันทึก"); }
  function save(root, btn, then) {
    btn.disabled = true;
    return A.api("POST", "line/kit", S.cfg).then(function (r) {
      S.cfg = r.config; S.dirty = false; btn.disabled = false; A.toast("✅ " + L("Saved", "บันทึกแล้ว"));
      var s = $("[data-lk-saved]", root); if (s) s.textContent = "✓ " + L("Saved", "บันทึกแล้ว");
      if (then) then();
    }).catch(function (e) { btn.disabled = false; A.toast(e.message, "err"); });
  }
  function wireCards(root) {
    var later = 0;
    root.oninput = function (e) {
      var t = e.target;
      if (t.matches("[data-lk-q]")) { S.q = t.value; clearTimeout(later); later = setTimeout(function () { var p = t.selectionStart; cardsTool(root); var n = $("[data-lk-q]", root); n.focus(); n.setSelectionRange(p, p); }, 200); return; }
      if (t.matches("[data-lk-pq]")) { peopleList(root); return; }
      if (t.matches("[data-lk-intro]")) { S.cfg.intro = t.value; dirty(root); refreshPreview(root); return; }
      var cd = t.closest("[data-lk-card]");
      if (cd && t.matches("[data-cf]")) {
        var c = S.cfg.cards[+cd.getAttribute("data-lk-card")]; c[t.getAttribute("data-cf")] = t.value; dirty(root);
        if (t.getAttribute("data-cf") === "title" || t.getAttribute("data-cf") === "emoji") { $("summary b", cd).textContent = c.title; $(".lk__dot", cd).textContent = c.emoji; }
        clearTimeout(later); later = setTimeout(function () { refreshPreview(root); }, 150);
      }
    };
    root.onchange = function (e) {
      var t = e.target;
      if (t.matches("[data-lk-pick]")) {
        var code = t.value;
        if (t.checked) {
          if (S.cfg.cards.length >= 10) { t.checked = false; A.toast(L("Up to 10 cards", "ได้สูงสุด 10 การ์ด"), "err"); return; }
          if (!S.cfg.cards.some(function (c) { return c.code === code; })) S.cfg.cards.push(cardFor(code, S.cfg.cards.length));
        } else S.cfg.cards = S.cfg.cards.filter(function (c) { return c.code !== code; });
        dirty(root); cardsTool(root); return;
      }
      if (t.matches("[data-lk-cpick]")) { var cd2 = t.closest("[data-lk-card]"), c2 = S.cfg.cards[+cd2.getAttribute("data-lk-card")]; c2.color = t.value.toUpperCase(); $(".lk__dot", cd2).style.background = c2.color; $$("[data-lk-color]", cd2).forEach(function (b) { b.classList.remove("is-on"); }); dirty(root); refreshPreview(root); return; }
      if (t.name === "lk-to") { S.to = t.value; $("[data-lk-who]", root).hidden = S.to !== "some"; return; }
      if (t.closest("[data-lk-plist]")) { if (t.checked) S.picked[t.value] = true; else delete S.picked[t.value]; peopleList(root); }
    };
    root.onclick = function (e) {
      var t = e.target.closest("[data-lk-color],[data-lk-mv],[data-lk-rm],[data-lk-save],[data-lk-send],[data-lk-look],[data-lk-allc]"); if (!t) return;
      if (t.hasAttribute("data-lk-look")) { S.cfg.look = S.cfg.look || {}; S.cfg.look[t.getAttribute("data-lk-look")] = t.getAttribute("data-v"); dirty(root); cardsTool(root); return; }
      if (t.hasAttribute("data-lk-allc")) { var v = t.getAttribute("data-lk-allc"); S.cfg.cards.forEach(function (c, k) { c.color = v === "mix" ? COLORS[k % COLORS.length] : v; }); dirty(root); cardsTool(root); return; }
      var cd = t.closest("[data-lk-card]"), i = cd ? +cd.getAttribute("data-lk-card") : -1;
      if (t.hasAttribute("data-lk-color")) { S.cfg.cards[i].color = t.getAttribute("data-lk-color"); $$("[data-lk-color]", cd).forEach(function (b) { b.classList.toggle("is-on", b === t); }); $(".lk__dot", cd).style.background = S.cfg.cards[i].color; dirty(root); refreshPreview(root); }
      else if (t.hasAttribute("data-lk-mv")) { e.preventDefault(); var j = i + +t.getAttribute("data-lk-mv"); if (j < 0 || j >= S.cfg.cards.length) return; var x = S.cfg.cards[i]; S.cfg.cards[i] = S.cfg.cards[j]; S.cfg.cards[j] = x; dirty(root); cardsTool(root); }
      else if (t.hasAttribute("data-lk-rm")) { e.preventDefault(); S.cfg.cards.splice(i, 1); dirty(root); cardsTool(root); }
      else if (t.hasAttribute("data-lk-save")) save(root, t);
      else if (t.hasAttribute("data-lk-send")) sendCards(root, t);
    };
  }
  function sendCards(root, btn) {
    if (!S.cfg.cards.length) { A.toast(L("Choose at least one course", "เลือกคอร์สอย่างน้อย 1 คอร์ส"), "err"); return; }
    var keys = Object.keys(S.picked);
    if (S.to === "some" && !keys.length) { A.toast(L("Choose at least one person", "เลือกผู้รับอย่างน้อย 1 คน"), "err"); return; }
    var who = S.to === "some" ? L(keys.length + " people", keys.length + " คน") : L("everyone on LINE", "ทุกคนที่เป็นเพื่อน LINE");
    if (!confirm(L("Send " + S.cfg.cards.length + " course cards to " + who + "? Each person counts one message in your LINE plan.", "ส่งการ์ด " + S.cfg.cards.length + " คอร์สให้ " + who + " ไหม? นับโควตาคนละ 1 ข้อความ"))) return;
    var go = function () {
      btn.disabled = true; btn.textContent = L("Sending…", "กำลังส่ง…");
      A.api("POST", "line/kit/send", { to: S.to === "some" ? keys : "all", intro: S.cfg.intro || "" }).then(function (r) {
        btn.disabled = false; btn.textContent = "🚀 " + L("Send the cards now", "ส่งการ์ดตอนนี้");
        if (r.ok) A.toast("✅ " + L("Sent to ", "ส่งให้ ") + who); else alert(L("Not sent: ", "ส่งไม่สำเร็จ: ") + r.info);
      }).catch(function (e) { btn.disabled = false; btn.textContent = "🚀 " + L("Send the cards now", "ส่งการ์ดตอนนี้"); A.toast(e.message, "err"); });
    };
    if (S.dirty) save(root, $("[data-lk-save]", root), go); else go();
  }

  /* ------------------------------------------------------------ 💬 auto reply */
  function replyPreview() {
    var w = (S.cfg.qr.words || [])[0] || "คอร์ส";
    return phone('<p class="phone__msg phone__msg--me">' + esc(w) + "</p>" + (S.cfg.qr.on && S.cfg.cards.length ? '<p class="phone__msg">' + esc(S.cfg.qr.question).replace(/\n/g, "<br>") + "</p>"
      : '<p class="phone__msg phone__msg--off">' + (S.cfg.cards.length ? L("(auto reply is off — staff answer as usual)", "(ปิดตอบอัตโนมัติอยู่ — เจ้าหน้าที่ตอบเองตามปกติ)") : L("(make course cards first)", "(สร้างการ์ดคอร์สก่อน)")) + "</p>"),
      S.cfg.qr.on && S.cfg.cards.length ? chips() : "");
  }
  function replyTool(body) {
    var qr = S.cfg.qr;
    body.innerHTML = '<div class="lk__grid"><div class="lk__main"><section class="box">' +
      '<label class="lk__switch"><input type="checkbox" data-lk-qon' + (qr.on ? " checked" : "") + (S.cfg.cards.length ? "" : " disabled") + '><span class="lk__knob"></span><span><b>' + L("Answer automatically with course buttons", "ตอบอัตโนมัติพร้อมปุ่มคอร์ส") + "</b><small>" +
        L("When someone types one of the words below, LINE answers with your question and a button for each course card. Tapping a course shows its card. Replies are free.", "เมื่อลูกค้าพิมพ์คำด้านล่าง LINE จะตอบคำถามของคุณพร้อมปุ่มของแต่ละคอร์ส แตะแล้วเห็นการ์ดคอร์สนั้น การตอบกลับไม่เสียโควตา") + "</small></span></label>" +
      (S.cfg.cards.length ? "" : '<p class="alert">' + L("Make the course cards first (🃏 Course cards) — the buttons come from them.", "สร้างการ์ดคอร์สก่อน (🃏 การ์ดคอร์ส) — ปุ่มจะมาจากการ์ด") + ' <a href="#/linekit?t=cards">' + L("Go", "ไปที่การ์ดคอร์ส") + " ›</a></p>") +
      '<label class="field"><span>' + L("Words that start it (people type)", "คำที่ลูกค้าพิมพ์แล้วจะตอบ") + '</span><div class="lk__words" data-lk-words>' + (qr.words || []).map(function (w, i) { return '<span class="lk__word">' + esc(w) + '<button type="button" data-lk-wrm="' + i + '" aria-label="remove">✕</button></span>'; }).join("") +
        '<input data-lk-wadd placeholder="' + esc(L("+ add a word, press Enter", "+ เพิ่มคำ แล้วกด Enter")) + '"></div><small class="muted">' + L("A short message (up to 40 letters) that contains a word counts.", "ข้อความสั้น (ไม่เกิน 40 ตัวอักษร) ที่มีคำเหล่านี้ จะได้รับคำตอบ") + "</small></label>" +
      '<label class="field"><span>' + L("The question", "ข้อความตอบ") + '</span><textarea data-lk-qq rows="3" maxlength="300">' + esc(qr.question) + "</textarea></label>" +
      '<p class="muted small">' + L("Also automatic: the “💬 สอบถาม” button on a card thanks the person and offers the enrolment form; “ดูคอร์สทั้งหมด” shows all cards.", "อัตโนมัติด้วย: ปุ่ม \"💬 สอบถาม\" บนการ์ด จะขอบคุณและมีปุ่มกรอกใบสมัคร, พิมพ์ \"ดูคอร์สทั้งหมด\" จะเห็นการ์ดทั้งหมด") + "</p>" +
      '<div class="btnrow"><button type="button" class="btn btn--primary" data-lk-save>💾 ' + L("Save", "บันทึก") + '</button><span class="muted small" data-lk-saved></span></div></section></div>' +
      '<div class="lk__side" data-lk-pv>' + replyPreview() + "</div></div>";
    var root = body;
    root.oninput = function (e) {
      if (e.target.matches("[data-lk-qq]")) { S.cfg.qr.question = e.target.value; dirty(root); refreshPreview(root); }
    };
    root.onchange = function (e) { if (e.target.matches("[data-lk-qon]")) { S.cfg.qr.on = e.target.checked; dirty(root); refreshPreview(root); } };
    root.onkeydown = function (e) {
      if (e.target.matches("[data-lk-wadd]") && (e.key === "Enter" || e.key === ",")) {
        e.preventDefault(); var v = e.target.value.trim().toLowerCase(); if (!v) return;
        if ((S.cfg.qr.words || []).indexOf(v) < 0) S.cfg.qr.words = (S.cfg.qr.words || []).concat([v]);
        dirty(root); replyTool(body); $("[data-lk-wadd]", body).focus();
      }
    };
    root.onclick = function (e) {
      var t = e.target.closest("[data-lk-wrm],[data-lk-save]"); if (!t) return;
      if (t.hasAttribute("data-lk-wrm")) { S.cfg.qr.words.splice(+t.getAttribute("data-lk-wrm"), 1); dirty(root); replyTool(body); }
      else save(root, t, function () { draw(); });
    };
  }

  /* ------------------------------------------------------------ 📝 enrolment forms */
  var ST = { "new": ["New", "ใหม่"], contacted: ["Contacted", "ติดต่อแล้ว"], done: ["Done", "เสร็จแล้ว"] };
  function when(iso) { try { return new Date(iso).toLocaleString(A.lang === "th" ? "th-TH" : "en-GB", { dateStyle: "medium", timeStyle: "short" }); } catch (e) { return iso; } }
  function formsTool(body) {
    var link = (S.site || location.origin).replace(/\/$/, "") + "/pages/enrol.html";
    var list = S.enquiries.filter(function (q) { return S.filter === "all" || q.status === S.filter; });
    var cnt = function (k) { return S.enquiries.filter(function (q) { return k === "all" || q.status === k; }).length; };
    body.innerHTML = '<section class="box lk__formbar"><label class="lk__switch"><input type="checkbox" data-lk-fon' + (S.cfg.form.on ? " checked" : "") + '><span class="lk__knob"></span><span><b>' + L("Enrolment form is open", "เปิดรับใบสมัครเรียน") + "</b><small>" +
        L("The “📝 สมัครเรียน” button on the cards opens it. Anyone with the link can send it; nothing is added to the learner list until staff do it.", "ปุ่ม \"📝 สมัครเรียน\" บนการ์ดจะเปิดฟอร์มนี้ ใครมีลิงก์ก็ส่งได้ ระบบจะไม่เพิ่มรายชื่อนักเรียนเอง เจ้าหน้าที่เป็นผู้เพิ่ม") + "</small></span></label>" +
      '<div class="lk__link"><code>' + esc(link) + '</code><button type="button" class="btn btn--sm" data-lk-copy>📋 ' + L("Copy link", "คัดลอกลิงก์") + '</button><a class="btn btn--sm" target="_blank" rel="noopener" href="../pages/enrol.html">↗ ' + L("Open the form", "เปิดดูฟอร์ม") + "</a></div></section>" +
      '<nav class="lk__filter">' + ["new", "contacted", "done", "all"].map(function (k) { return '<button type="button" class="chip' + (S.filter === k ? " is-on" : "") + '" data-lk-f="' + k + '">' + esc(k === "all" ? L("All", "ทั้งหมด") : L(ST[k][0], ST[k][1])) + " <b>" + cnt(k) + "</b></button>"; }).join("") + "</nav>" +
      (list.length ? '<div class="lk__enq">' + list.map(function (q) {
        var rows = [[L("Course", "คอร์ส"), (q.courseCode ? q.courseCode + " · " : "") + (q.course || "")], [L("Grade", "ชั้น"), q.grade], [L("School", "โรงเรียน"), q.school], [L("Parent", "ผู้ปกครอง"), q.parent],
          [L("Online / onsite", "เรียนแบบ"), { online: L("Online", "ออนไลน์"), onsite: L("At the centre", "ที่ศูนย์"), either: L("Either", "ได้ทั้งสองแบบ") }[q.mode] || ""], [L("Days & times", "วัน/เวลาที่สะดวก"), q.days], [L("Note", "ข้อความ"), q.note], ["LINE ID", q.line], [L("Email", "อีเมล"), q.email]].filter(function (r) { return r[1]; });
        var tel = String(q.phone || "").replace(/[^\d+]/g, "");
        return '<article class="lk__q is-' + esc(q.status) + '" data-lk-qid="' + esc(q.id) + '"><header><b>' + esc(q.learner) + (q.nick ? " (" + esc(q.nick) + ")" : "") + '</b><span class="lk__st">' + esc(L(ST[q.status][0], ST[q.status][1])) + "</span>" +
          '<span class="muted small">' + esc(when(q.at)) + " · " + (q.src === "line" ? "LINE" : L("website", "เว็บไซต์")) + "</span></header>" +
          (q.phone ? '<a class="lk__tel" href="tel:' + esc(tel) + '">📞 ' + esc(q.phone) + "</a>" : "") +
          '<dl class="su-dl">' + rows.map(function (r) { return "<dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>"; }).join("") + "</dl>" +
          '<input class="lk__note" data-lk-note maxlength="300" placeholder="' + esc(L("Staff note (e.g. called, trial on Sat 10:00)", "บันทึกของเจ้าหน้าที่ (เช่น โทรแล้ว นัดทดลองเรียนเสาร์ 10:00)")) + '" value="' + esc(q.staffNote || "") + '">' +
          '<div class="btnrow">' + (q.status !== "contacted" ? '<button type="button" class="btn btn--sm" data-lk-mark="contacted">📞 ' + L("Contacted", "ติดต่อแล้ว") + "</button>" : "") +
            (q.status !== "done" ? '<button type="button" class="btn btn--sm btn--primary" data-lk-mark="done">✓ ' + L("Done", "เสร็จแล้ว") + "</button>" : '<button type="button" class="btn btn--sm" data-lk-mark="new">↩ ' + L("Back to new", "กลับเป็นใหม่") + "</button>") +
            '<button type="button" class="btn btn--sm btn--ghost" data-lk-del>🗑 ' + L("Delete", "ลบ") + "</button></div></article>";
      }).join("") + "</div>" : A.empty(S.filter === "new" ? "No new enrolment forms." : "Nothing here.", S.filter === "new" ? "ยังไม่มีใบสมัครใหม่" : "ไม่มีรายการ")) +
      '<p class="muted small">' + L("To make a learner from a form: add them in Students (the form is only a request), then mark it Done.", "ต้องการเพิ่มเป็นนักเรียน: เพิ่มที่เมนู นักเรียน (ใบสมัครเป็นแค่คำขอ) แล้วกด เสร็จแล้ว") + "</p>";
    body.onclick = function (e) {
      var t = e.target.closest("[data-lk-f],[data-lk-mark],[data-lk-del],[data-lk-copy]"); if (!t) return;
      if (t.hasAttribute("data-lk-copy")) { (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { A.toast(L("Copied", "คัดลอกแล้ว")); }, function () { prompt("", link); }); return; }
      if (t.hasAttribute("data-lk-f")) { S.filter = t.getAttribute("data-lk-f"); formsTool(body); return; }
      var art = t.closest("[data-lk-qid]"), id = art.getAttribute("data-lk-qid"), note = $("[data-lk-note]", art).value;
      if (t.hasAttribute("data-lk-del") && !confirm(L("Delete this form? It cannot be brought back.", "ลบใบสมัครนี้ไหม? ลบแล้วกู้คืนไม่ได้"))) return;
      t.disabled = true;
      var call = t.hasAttribute("data-lk-del") ? A.api("POST", "enquiries/delete", { id: id }) : A.api("POST", "enquiries/mark", { id: id, status: t.getAttribute("data-lk-mark"), note: note });
      call.then(function (r) {
        A.db.enquiriesNew = r["new"];
        if (t.hasAttribute("data-lk-del")) S.enquiries = S.enquiries.filter(function (q) { return q.id !== id; });
        else S.enquiries.forEach(function (q) { if (q.id === id) { q.status = t.getAttribute("data-lk-mark"); q.staffNote = note; } });
        draw();
      }).catch(function (er) { t.disabled = false; A.toast(er.message, "err"); });
    };
    body.onchange = function (e) {
      if (e.target.matches("[data-lk-fon]")) { S.cfg.form.on = e.target.checked; A.api("POST", "line/kit", S.cfg).then(function (r) { S.cfg = r.config; A.toast(S.cfg.form.on ? L("Form is open", "เปิดรับใบสมัครแล้ว") : L("Form is closed", "ปิดรับใบสมัครแล้ว")); draw(); }).catch(function (er) { A.toast(er.message, "err"); }); }
      else if (e.target.matches("[data-lk-note]")) {
        var art = e.target.closest("[data-lk-qid]"), id = art.getAttribute("data-lk-qid"), q = S.enquiries.filter(function (x) { return x.id === id; })[0];
        A.api("POST", "enquiries/mark", { id: id, status: q.status, note: e.target.value }).then(function () { q.staffNote = e.target.value; A.toast("✓ " + L("Note saved", "บันทึกแล้ว")); }).catch(function (er) { A.toast(er.message, "err"); });
      }
    };
  }
})();
