/* ==========================================================================
   DeepDistrict back office — "Import from AI" and per-set access.
   * Question sets → "Import from AI": copy our prompt into Claude / ChatGPT, paste (or upload) the JSON pack it writes,
     check it on the server (nothing is saved), look at the preview, then import. Items arrive as "review"; a teacher
     approves them before learners can start the set. Importing the same pack again adds nothing.
   * Each set: on/off, opening and closing time, attempt limit, a share link for signed-in learners, "Approve all"
     for imported sets and a "Notes PDF" handout when the pack had lesson notes.
   Format and prompt: docs/AI-PACK-TEMPLATE.md
   ========================================================================== */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc, $ = A.$, $$ = A.$$;
  var LET = ["A", "B", "C", "D", "E", "F", "G"];

  /* ------------------------------------------------------------ the AI prompt */
  var EXAMS = [
    ["sat-rw", "SAT Reading and Writing"], ["sat-m", "SAT Math"], ["ielts-r", "IELTS Academic Reading"], ["toefl-r", "TOEFL iBT Reading (2026 format)"],
    ["ep", L("EP / English Programme entrance (M.1 / M.2 / M.4)", "สอบเข้า EP (ม.1 / ม.2 / ม.4)")], ["tgat", "TGAT English (TCAS)"], ["alevel", "A-Level English (TCAS)"],
    ["custom", L("Other English test (custom)", "ข้อสอบภาษาอังกฤษอื่น ๆ (กำหนดเอง)")]
  ];
  var SHAPE = {
    "sat-rw": 'Each item: {"domain": "cs" | "ii" | "sec" | "eoi", "skill": one of words-in-context, text-structure, cross-text (cs); central-ideas, evidence-textual, evidence-quantitative, inferences (ii); boundaries, form-structure-sense (sec); transitions, rhetorical-synthesis (eoi), "difficulty": "e" | "m" | "h", "passage": "25–150 words", "stem": "a full question ending with ?", "choices": [4 different choices], "answer": 0-3, "explanation": {"en": "...", "th": "..."}}. Quantitative-evidence items also need "table": {"title": "...", "rows": [["header", ...], ["cell", ...]]}.',
    "sat-m": 'Each item is either four-choice {"format": "mcq", "domain": "alg" | "adv" | "psda" | "geo", "skill": "short skill name", "difficulty": "e" | "m" | "h", "stem": "...", "choices": [4 different choices], "answer": 0-3, "explanation": {"en", "th"}} or typed answer {"format": "spr", same fields, "accept": ["1/2"]} with NO choices. Typed answers: a number, decimal or fraction only (no units, %, $, commas or mixed numbers), at most 5 characters (6 with a minus sign); give one simplest form, other equivalent forms are accepted automatically. Write powers as x^2 and roots as sqrt(x). About 3 out of 4 items four-choice, 1 out of 4 typed.',
    "ielts-r": 'Each item is one passage: {"title": "...", "difficulty": 1-3, "topic": {"en", "th"}, "paragraphs": ["paragraph A", "paragraph B", ...] (700–1,000 words in total), "groups": [{"type": tfng | ynng | mcq | mcq-multi | headings | matching-info | matching-features | sentence-endings | summary-box | sentence-completion | summary-completion | note-completion | table-completion | flowchart-completion | short-answer, "instructions": "exam-style instructions (state the word limit for completion tasks)", "wordLimit": {"words": 2} (completion tasks only), "options": [{"key": "A", "text": "..."}] (choice and matching tasks), "questions": [{"text": "...", "answer": "TRUE" | ["B"] | ["two words"]}]}]} with about 13 questions per passage.',
    "toefl-r": 'Items by "task": Complete the Words {"task": "ctw", "title": "...", "difficulty": "e" | "m" | "h", "text": "a 40–200 word paragraph where 3–25 words are cut in half: the shown start of the word, then the missing letters in braces, e.g. wa{ter}, beau{tiful}"}; Read in Daily Life {"task": "daily", "title", "difficulty", "text": "a notice, e-mail, menu or post of 25–250 words", "questions": [1–4 of {"text", "choices": [4], "answer": 0-3, "explanation": {"en", "th"}}]}; Read an Academic Passage {"task": "academic", "title", "difficulty", "text": "150–320 words", "questions": [3–6 like above]}.',
    m1: 'Each item: {"part": conversation | conversation-short | conversation-long | vocabulary | grammar | error | cloze | reading | reading-academic | reading-ads | reading-review | reading-news | reading-visual | reading-article | text-completion | paragraph, "difficulty": "e" | "m" | "h", "passage": "optional text", "stem": "...", "choices": [4 different choices], "answer": 0-3, "skill": {"en", "th"}, "topic": {"en", "th"}, "explanation": {"en", "th"}}. Error-identification stems mark the four underlined parts with [[double brackets]] and the choices repeat those parts. A written answer instead of choices: {"type": "fill", "stem": "...", "accept": ["answer", "other accepted answer"]}.'
  };
  function packPrompt(v) {
    var ex = v.exam, kind = ex === "ep" || ex === "tgat" || ex === "alevel" || ex === "custom" ? "m1" : ex;
    var name = (EXAMS.filter(function (e) { return e[0] === ex; })[0] || [ex, ex])[1];
    var secs = {
      "sat-m": '"sections": [{"id": "m1", "title": {"en": "Math · Module 1", "th": "คณิต · โมดูล 1"}, "minutes": 35}, {"id": "m2e", "title": {"en": "Math · Module 2", "th": "คณิต · โมดูล 2"}, "minutes": 35, "route": "easier"}, {"id": "m2h", "title": {"en": "Math · Module 2", "th": "คณิต · โมดูล 2"}, "minutes": 35, "route": "harder"}] — module 1 is mixed difficulty; "easier" and "harder" are two versions of module 2 (a learner gets one, depending on module 1). Leave "sections" out for a short practice set.',
      "toefl-r": '"navigation": "forward" (no going back, as in the real test), optional "sections" like [{"id": "r1", "title": {"en": "Reading · Module 1"}, "minutes": 16}, {"id": "r2e", ..., "route": "easier"}, {"id": "r2h", ..., "route": "harder"}].',
      m1: '"sections": [{"id": "s1", "title": {"en": "Vocabulary and grammar", "th": "คำศัพท์และไวยากรณ์"}, "minutes": 20}, ...] in the order of the real paper, with the minutes of each part; every item names its "section".'
    }[kind] || '"sections" are optional.';
    return [
      "You are writing ORIGINAL practice material for DeepDistrict, a tutoring centre in Thailand. Write everything yourself: do not copy or paraphrase questions, passages or names from real exam papers, official guides or test-prep books, and do not use exam logos or trademarks.",
      "",
      "Make one practice pack for: " + name + (kind === "m1" && v.level ? " (level " + v.level + ")" : "") + ".",
      "Topic / focus: " + (v.topic || "a balanced mix, as in the real test") + ".",
      "Number of " + (ex === "ielts-r" ? "passages" : "items") + ": " + (v.count || 10) + ". Time: " + (v.minutes || "as in the real test") + " minutes.",
      "Learners are Thai students; English is the test language. Every explanation has English (\"en\") and Thai (\"th\").",
      "Answer choices must all be plausible and only one correct. Explanations name a choice by its words, never by its letter (we shuffle the order).",
      "",
      "Reply with ONE JSON object only (no markdown fence, no comments), exactly in this format:",
      '{"format": "deepdistrict-pack", "version": 1, "exam": "' + ex + '"' + (kind === "m1" && ex === "ep" ? ', "level": "' + (v.level || "M1") + '"' : "") +
        ', "title": {"en": "...", "th": "..."}, "minutes": ' + (+v.minutes || 30) + ', "note": {"en": "short note for teachers", "th": "..."}, "notes": {"en": "lesson notes", "th": "..."}, "items": [...]}',
      "",
      SHAPE[kind],
      "",
      "Sections: " + secs,
      "",
      'Lesson notes ("notes") are optional: a short handout teaching the skills tested. Use "# " for a heading, "## " for a sub-heading, "- " for bullet points, "> " for a tip, **bold**, and a blank line between paragraphs.',
      "Check before you answer: valid JSON, every item has an answer and a bilingual explanation, the counts and word limits above are met."
    ].join("\n");
  }

  /* ------------------------------------------------------------ preview of a checked pack */
  function choices(cs, ans) {
    return '<ol class="imp-ch">' + (cs || []).map(function (c, i) { return "<li" + (i === ans ? ' class="is-key"' : "") + "><b>" + LET[i] + ")</b> " + esc(c) + (i === ans ? " ✓" : "") + "</li>"; }).join("") + "</ol>";
  }
  function previewItem(it, kind) {
    if (kind === "toefl-r") {
      if (it.task === "ctw") return "<h4>" + esc(it.title) + '</h4><p class="imp-ctw">' + (it.parts || []).map(function (p) { return p[0] === "t" ? esc(p[1]) : "<b>" + esc(p[1]) + "<u>" + esc(((it.answers || [])[p[3]] || [""])[0]) + "</u></b>"; }).join("") + "</p>";
      return "<h4>" + esc(it.title) + "</h4><p>" + esc(it.text).slice(0, 600) + "</p>" + (it.questions || []).map(function (q) { return "<p><b>" + esc(q.text) + "</b></p>" + choices(q.choices, q.answer); }).join("");
    }
    if (kind === "ielts-r") return "<h4>" + esc(it.title) + "</h4><p>" + esc((it.paragraphs || [])[0] || "") + "</p><p class=\"muted\">" + (it.paragraphs || []).length + L(" paragraphs · ", " ย่อหน้า · ") +
      (it.groups || []).map(function (g) { return esc(g.type) + " ×" + g.questions.length; }).join(", ") + "</p>";
    return (it.passage ? "<p>" + esc(it.passage) + "</p>" : "") + "<p><b>" + esc(it.stem) + "</b></p>" +
      (it.choices && it.choices.length ? choices(it.choices, it.answer) : '<p class="imp-acc">' + L("Accepted: ", "คำตอบที่รับ: ") + esc((it.accept || []).join(" · ")) + "</p>") +
      (it.explanation ? '<p class="muted">' + esc(it.explanation.en || "") + "</p>" : "");
  }
  function report(r) {
    if (!r.ok && !r.counts) return '<div class="imp-bad" role="alert"><b>' + L("This pack cannot be imported:", "นำเข้าชุดนี้ไม่ได้:") + "</b><ul>" + (r.errors || []).map(function (e) { return "<li>" + esc(e) + "</li>"; }).join("") + "</ul></div>";
    var c = r.counts, rows = r.rows || [];
    return (r.errors && r.errors.length ? '<div class="imp-bad" role="alert"><b>' + L("Fix these first:", "ต้องแก้ก่อน:") + "</b><ul>" + r.errors.map(function (e) { return "<li>" + esc(e) + "</li>"; }).join("") + "</ul></div>" : "") +
      (r.already ? '<p class="imp-warn">' + L("This exact pack was imported before — importing again adds nothing.", "ชุดนี้เคยนำเข้าแล้ว — นำเข้าอีกครั้งจะไม่เพิ่มอะไร") + (r.alreadyArchived ? " " + L("(Its set is in the archive.)", "(ชุดข้อสอบนี้อยู่ในที่เก็บถาวร)") : "") + "</p>" : "") +
      '<dl class="imp-sum"><div><dt>' + L("Title", "ชื่อ") + "</dt><dd>" + esc(r.title.en) + (r.title.th ? "<br><small>" + esc(r.title.th) + "</small>" : "") + "</dd></div>" +
      "<div><dt>" + L("Items · questions", "รายการ · ข้อ") + "</dt><dd>" + c.items + " · " + c.questions + "</dd></div>" +
      "<div><dt>" + L("Types", "ประเภท") + "</dt><dd>" + Object.keys(c.byType).map(function (k) { return esc(k) + " ×" + c.byType[k]; }).join(", ") + "</dd></div>" +
      "<div><dt>" + L("Time", "เวลา") + "</dt><dd>" + (r.minutes ? r.minutes + L(" min", " นาที") : "–") + (r.forward ? " · " + L("forward only", "ย้อนกลับไม่ได้") : "") + (r.hasNotes ? " · " + L("with lesson notes", "มีโน้ตบทเรียน") : "") + "</dd></div></dl>" +
      (r.sections && r.sections.length ? '<ol class="imp-secs">' + r.sections.map(function (s) { return "<li>" + esc(s.title) + " · " + s.count + (s.minutes ? " · " + s.minutes + L(" min", " นาที") : "") + (s.route ? " · <i>" + (s.route === "harder" ? L("harder module 2", "โมดูล 2 ยาก") : L("easier module 2", "โมดูล 2 ง่าย")) + "</i>" : "") + "</li>"; }).join("") + "</ol>" : "") +
      (c.withProblems ? '<p class="imp-warn">' + L(c.withProblems + " item(s) have problems. You can import them, but they cannot be approved until they are fixed in the item bank.", "มี " + c.withProblems + " รายการที่มีปัญหา นำเข้าได้ แต่จะอนุมัติไม่ได้จนกว่าจะแก้ในคลังข้อสอบ") + "</p>" : "") +
      '<details class="imp-rows"' + (c.withProblems ? " open" : "") + "><summary>" + L("Every item", "ทุกรายการ") + '</summary><div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>' + L("Item", "รายการ") + "</th><th>" + L("Type", "ประเภท") + "</th><th>" + L("Problems", "ปัญหา") + "</th></tr></thead><tbody>" +
      rows.map(function (x) { return "<tr" + (x.problems.length ? ' class="imp-row--bad"' : "") + "><td>" + x.n + "</td><td>" + esc(x.label) + "</td><td>" + esc(x.type) + (x.section ? " · " + esc(x.section) : "") + "</td><td>" + (x.problems.length ? esc(x.problems.join("; ")) : "✓") + "</td></tr>"; }).join("") +
      "</tbody></table></div></details>" +
      ((r.preview || []).length ? "<h3>" + L("First items as learners will see them (answers marked for you)", "ตัวอย่างข้อแรก ๆ (มีเครื่องหมายคำตอบสำหรับครู)") + "</h3>" + r.preview.map(function (it) { return '<div class="imp-prev">' + previewItem(it, r.kind) + "</div>"; }).join("") : "");
  }

  /* ------------------------------------------------------------ the import window */
  A.importPack = function () {
    var dlg = document.createElement("dialog");
    dlg.className = "modal imp";
    dlg.setAttribute("aria-labelledby", "imp-h");
    var opt = function (list, v) { return list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === v ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join(""); };
    dlg.innerHTML = '<div class="modal__box imp__box"><header><h2 id="imp-h">' + L("Import from AI", "นำเข้าจาก AI") + '</h2><button type="button" class="ibtn" data-x aria-label="' + esc(L("Close", "ปิด")) + '">✕</button></header>' +
      '<section class="imp-step"><h3>1 · ' + L("Ask the AI", "สั่ง AI") + "</h3>" +
      '<p class="muted">' + L("Choose the test, copy the prompt and paste it into Claude or ChatGPT. Read what it writes: you are responsible for the content.", "เลือกข้อสอบ คัดลอกคำสั่ง แล้ววางใน Claude หรือ ChatGPT อ่านสิ่งที่ AI เขียนก่อนใช้ ครูเป็นผู้รับผิดชอบเนื้อหา") + "</p>" +
      '<div class="imp-grid"><label>' + L("Test", "ข้อสอบ") + '<select data-p="exam">' + opt(EXAMS, "sat-m") + "</select></label>" +
      '<label data-lvl hidden>' + L("Level", "ระดับ") + '<select data-p="level">' + opt([["M1", "M.1"], ["M2", "M.2"], ["M4", "M.4"]], "M1") + "</select></label>" +
      "<label>" + L("Topic / focus", "หัวข้อ / เน้น") + '<input data-p="topic" placeholder="' + esc(L("e.g. linear equations", "เช่น สมการเชิงเส้น")) + '"></label>' +
      "<label>" + L("How many", "จำนวน") + '<input data-p="count" type="number" min="1" max="300" value="10"></label>' +
      "<label>" + L("Minutes", "นาที") + '<input data-p="minutes" type="number" min="0" max="240" value="20"></label></div>' +
      '<label class="imp-lbl" for="imp-prompt">' + L("Prompt", "คำสั่ง") + '</label><textarea id="imp-prompt" class="imp-prompt" rows="7" readonly></textarea>' +
      '<p class="btnrow"><button type="button" class="btn" data-copy>' + L("Copy prompt", "คัดลอกคำสั่ง") + "</button></p></section>" +
      '<section class="imp-step"><h3>2 · ' + L("Paste what the AI wrote", "วางสิ่งที่ AI เขียน") + "</h3>" +
      '<label class="imp-lbl" for="imp-json">' + L("Pack (JSON)", "ชุดข้อมูล (JSON)") + '</label><textarea id="imp-json" class="imp-json" rows="8" spellcheck="false" placeholder="{&quot;format&quot;: &quot;deepdistrict-pack&quot;, …}"></textarea>' +
      '<p class="btnrow"><label class="btn imp-file">' + L("…or open a .json file", "…หรือเปิดไฟล์ .json") + '<input type="file" accept=".json,application/json" data-file></label>' +
      '<button type="button" class="btn btn--primary" data-check>' + L("Check (nothing is saved)", "ตรวจ (ยังไม่บันทึก)") + "</button></p></section>" +
      '<section class="imp-step" data-out hidden aria-live="polite"><h3>3 · ' + L("Check and import", "ตรวจและนำเข้า") + '</h3><div data-report></div>' +
      '<label class="mf-check imp-rights"><input type="checkbox" data-rights> <span>' + L("I have read these items. They are original DeepDistrict content (not copied from real exam papers or books) and we may use them.", "ครูอ่านข้อสอบเหล่านี้แล้ว เป็นเนื้อหาของ DeepDistrict เอง (ไม่ได้คัดลอกจากข้อสอบจริงหรือหนังสือ) และใช้ได้") + "</span></label>" +
      '<p class="muted">' + L("Items are saved as \"review\" and the set stays closed to learners until every item is approved (Question sets → Approve all, or one by one in the item bank).", "ข้อสอบจะถูกบันทึกเป็น \"รอตรวจ\" และนักเรียนยังทำชุดนี้ไม่ได้จนกว่าจะอนุมัติครบทุกข้อ (ชุดข้อสอบ → อนุมัติทั้งหมด หรือทีละข้อในคลังข้อสอบ)") + "</p>" +
      '<p class="btnrow"><button type="button" class="btn btn--primary" data-import disabled>' + L("Import", "นำเข้า") + "</button></p></section>" +
      '<footer><span class="spacer"></span><button type="button" class="btn" data-x>' + L("Close", "ปิด") + "</button></footer></div>";
    document.body.appendChild(dlg);
    var P = function (k) { return dlg.querySelector('[data-p="' + k + '"]'); }, ta = dlg.querySelector(".imp-json"), out = dlg.querySelector("[data-out]"), btn = dlg.querySelector("[data-import]");
    var last = null;
    function close() { dlg.close(); dlg.remove(); }
    function draw() {
      var v = { exam: P("exam").value, level: P("level").value, topic: P("topic").value.trim(), count: P("count").value, minutes: P("minutes").value };
      dlg.querySelector("[data-lvl]").hidden = v.exam !== "ep";
      dlg.querySelector(".imp-prompt").value = packPrompt(v);
    }
    ["exam", "level", "topic", "count", "minutes"].forEach(function (k) { P(k).addEventListener("input", draw); P(k).addEventListener("change", draw); });
    draw();
    $$("[data-x]", dlg).forEach(function (b) { b.addEventListener("click", close); });
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
    dlg.querySelector("[data-copy]").addEventListener("click", function () {
      var t = dlg.querySelector(".imp-prompt");
      (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(function () { A.toast(L("Prompt copied", "คัดลอกคำสั่งแล้ว")); })
        .catch(function () { t.focus(); t.select(); A.toast(L("Press Ctrl+C to copy", "กด Ctrl+C เพื่อคัดลอก")); });
    });
    dlg.querySelector("[data-file]").addEventListener("change", function (e) {
      var f = e.target.files[0]; if (!f) return;
      if (f.size > 3 * 1024 * 1024) { A.toast(L("The file is too large (max 3 MB).", "ไฟล์ใหญ่เกินไป (สูงสุด 3 MB)"), "err"); return; }
      var rd = new FileReader();
      rd.onload = function () { ta.value = String(rd.result || ""); last = null; btn.disabled = true; };
      rd.readAsText(f, "utf-8");
    });
    ta.addEventListener("input", function () { last = null; btn.disabled = true; });
    function parse() {
      var txt = ta.value.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");   // AIs often wrap JSON in a code fence
      var a = txt.indexOf("{"), b = txt.lastIndexOf("}");
      if (a > 0 && b > a) txt = txt.slice(a, b + 1);
      try { return JSON.parse(txt); } catch (e) { return { __err: e.message }; }
    }
    function send(dry) {
      var pack = parse();
      out.hidden = false;
      if (pack.__err) { dlg.querySelector("[data-report]").innerHTML = '<div class="imp-bad" role="alert"><b>' + L("This is not valid JSON:", "นี่ไม่ใช่ JSON ที่ถูกต้อง:") + "</b> " + esc(pack.__err) + "<br>" + L("Ask the AI to \"reply with the JSON object only\" and paste again.", "บอก AI ว่า \"ตอบเป็น JSON อย่างเดียว\" แล้ววางใหม่") + "</div>"; btn.disabled = true; return Promise.resolve(); }
      return A.api("POST", "exam/import", { pack: pack, dryRun: dry, rightsOk: dlg.querySelector("[data-rights]").checked }).then(function (r) {
        last = r;
        dlg.querySelector("[data-report]").innerHTML = report(r);
        btn.disabled = !r.ok || r.already;
        return r;
      });
    }
    dlg.querySelector("[data-check]").addEventListener("click", function (e) {
      var b = e.currentTarget; b.disabled = true;
      send(true).then(function () { b.disabled = false; out.scrollIntoView({ block: "start", behavior: "smooth" }); }).catch(function (err) { b.disabled = false; A.toast(err.message, "err"); });
    });
    btn.addEventListener("click", function () {
      if (!last || !last.ok) return;
      btn.disabled = true;
      send(false).then(function (r) {
        if (!r) return;
        A.toast(r.already ? L("Already imported — nothing added", "เคยนำเข้าแล้ว — ไม่ได้เพิ่มอะไร") : L(r.added + " item(s) imported as \"review\"", "นำเข้า " + r.added + " รายการ (รอตรวจ)"));
        close();
        if (location.hash !== "#/sets") location.hash = "#/sets"; else if (A.route) A.route();
      }).catch(function (err) { btn.disabled = false; A.toast(err.message, "err"); });
    });
    dlg.showModal();
    P("exam").focus();
  };

  /* ------------------------------------------------------------ access panel on each question set */
  function localInput(iso) {            // stored ISO → "YYYY-MM-DDTHH:MM" in Bangkok time for <input type=datetime-local>
    if (!iso) return "";
    var d = new Date(iso); if (isNaN(d)) return "";
    return new Date(d.getTime() + 7 * 3600 * 1000).toISOString().slice(0, 16);
  }
  function link(tok) { return location.origin + location.pathname.replace(/[^/]*$/, "") + "exam.html?share=" + encodeURIComponent(tok); }
  function panel(x) {
    var imp = x.source === "import";
    return '<details class="qacc"' + (imp && x.unapproved ? " open" : "") + "><summary>" + L("Access and sharing", "การเปิดให้ทำและลิงก์") + " · " +
      (x.enabled ? "<b>" + L("on", "เปิด") + "</b>" : "<b>" + L("off", "ปิด") + "</b>") + (x.share ? " · 🔗" : "") + (x.maxAttempts ? " · " + L("max ", "สูงสุด ") + x.maxAttempts + "×" : "") +
      (imp && x.unapproved ? ' · <span class="qacc__warn">' + L(x.unapproved + " not approved yet", "ยังไม่อนุมัติ " + x.unapproved + " ข้อ") + "</span>" : "") + "</summary>" +
      '<div class="qacc__grid">' +
      '<label class="qacc__on"><input type="checkbox" data-acc="enabled"' + (x.enabled ? " checked" : "") + "> " + L("Learners may take this set", "ให้นักเรียนทำชุดนี้ได้") + "</label>" +
      "<label>" + L("Opens (Bangkok time)", "เปิด (เวลาไทย)") + '<input type="datetime-local" data-acc="opensAt" value="' + esc(localInput(x.opensAt)) + '"></label>' +
      "<label>" + L("Closes (Bangkok time)", "ปิด (เวลาไทย)") + '<input type="datetime-local" data-acc="closesAt" value="' + esc(localInput(x.closesAt)) + '"></label>' +
      "<label>" + L("Attempts per learner (0 = no limit)", "จำนวนครั้งต่อคน (0 = ไม่จำกัด)") + '<input type="number" min="0" max="50" data-acc="maxAttempts" value="' + (x.maxAttempts || 0) + '"></label>' +
      '<p class="btnrow"><button type="button" class="btn btn--sm" data-acc-save>' + L("Save access", "บันทึก") + "</button></p></div>" +
      '<div class="qacc__link">' + (x.share
        ? '<input readonly class="qacc__url" value="' + esc(link(x.share)) + '" aria-label="' + esc(L("Share link", "ลิงก์แชร์")) + '"><button type="button" class="btn btn--sm" data-acc-copy>' + L("Copy link", "คัดลอกลิงก์") + '</button><button type="button" class="btn btn--sm" data-acc-new>' + L("New link", "สร้างลิงก์ใหม่") + '</button><button type="button" class="btn btn--sm" data-acc-off>' + L("Link off", "ปิดลิงก์") + "</button>"
        : '<button type="button" class="btn btn--sm" data-acc-new>🔗 ' + L("Make a share link", "สร้างลิงก์แชร์") + "</button>") +
      '<small class="muted">' + L("Only signed-in learners can use the link; the times and attempt limit above still apply. A new link stops the old one.", "ใช้ลิงก์ได้เฉพาะนักเรียนที่เข้าสู่ระบบ และยังใช้เวลาเปิด-ปิดและจำนวนครั้งด้านบน การสร้างลิงก์ใหม่จะทำให้ลิงก์เดิมใช้ไม่ได้") + "</small></div>" +
      '<p class="btnrow">' + (imp && x.unapproved ? '<button type="button" class="btn btn--primary btn--sm" data-acc-approve>✓ ' + L("Approve all", "อนุมัติทั้งหมด") + "</button>" : "") +
      (x.hasNotes ? '<button type="button" class="btn btn--sm" data-acc-notes>' + L("Notes PDF", "PDF โน้ตบทเรียน") + "</button>" : "") + "</p></details>";
  }
  A.afterSets = function (el, sets, redraw) {
    $$(".qset", el).forEach(function (sec) {
      var b = sec.querySelector("[data-pdf-set]"); if (!b) return;
      var x = sets.filter(function (y) { return y.id === b.getAttribute("data-pdf-set"); })[0]; if (!x) return;
      var wrap = document.createElement("div");
      wrap.innerHTML = panel(x);
      var d = wrap.firstChild, head = sec.querySelector(".qset__head");
      head.parentNode.insertBefore(d, head.nextSibling);
      function post(body, msg) {
        return A.api("POST", "qset/share", Object.assign({ id: x.id }, body)).then(function () { if (msg) A.toast(msg); redraw(); }).catch(function (e) { A.toast(e.message, "err"); });
      }
      d.querySelector("[data-acc-save]").addEventListener("click", function () {
        var v = function (k) { return d.querySelector('[data-acc="' + k + '"]'); };
        post({ enabled: v("enabled").checked, opensAt: v("opensAt").value, closesAt: v("closesAt").value, maxAttempts: +v("maxAttempts").value || 0 }, L("Saved", "บันทึกแล้ว"));
      });
      d.querySelector("[data-acc-new]").addEventListener("click", function () {
        if (x.share && !confirm(L("Make a new link? The old link will stop working.", "สร้างลิงก์ใหม่? ลิงก์เดิมจะใช้ไม่ได้"))) return;
        post({ newLink: true }, L("New link ready", "สร้างลิงก์ใหม่แล้ว"));
      });
      var off = d.querySelector("[data-acc-off]");
      if (off) off.addEventListener("click", function () { if (confirm(L("Turn the share link off?", "ปิดลิงก์แชร์?"))) post({ linkOff: true }, L("Link off", "ปิดลิงก์แล้ว")); });
      var cp = d.querySelector("[data-acc-copy]");
      if (cp) cp.addEventListener("click", function () {
        var u = d.querySelector(".qacc__url");
        (navigator.clipboard ? navigator.clipboard.writeText(u.value) : Promise.reject()).then(function () { A.toast(L("Link copied", "คัดลอกลิงก์แล้ว")); })
          .catch(function () { u.focus(); u.select(); });
      });
      var ap = d.querySelector("[data-acc-approve]");
      if (ap) ap.addEventListener("click", function () {
        var ok = confirm(L("Approve every item of this set that passes the checks?\n\nOK only if a teacher has read them and they are original DeepDistrict content.", "อนุมัติทุกข้อในชุดนี้ที่ผ่านการตรวจ?\n\nกด OK เมื่อครูอ่านแล้วและเป็นเนื้อหาของ DeepDistrict เอง"));
        if (!ok) return;
        ap.disabled = true;
        A.api("POST", "exam/import", { approveSet: x.id, rightsOk: true }).then(function (r) {
          A.toast(L(r.approved + " approved", "อนุมัติ " + r.approved + " ข้อ") + (r.left.length ? " · " + L(r.left.length + " still need fixes in the item bank", "อีก " + r.left.length + " ข้อต้องแก้ในคลังข้อสอบ") : ""), r.left.length ? "err" : "");
          redraw();
        }).catch(function (e) { ap.disabled = false; A.toast(e.message, "err"); });
      });
      var nt = d.querySelector("[data-acc-notes]");
      if (nt) nt.addEventListener("click", function () {
        nt.disabled = true;
        A.api("POST", "doc/paper", { setId: x.id, handout: true })
          .then(function (p) { A.toast(L("Creating PDF ", "กำลังสร้าง PDF ") + p.code + "…"); return window.DDPDF.save(p, A.api); })
          .then(function () { nt.disabled = false; }).catch(function (e) { A.toast(e.message, "err"); nt.disabled = false; });
      });
    });
  };

  A.packPrompt = packPrompt;
  var prev = A.onAct;
  A.onAct = function (a, b, ev) {
    if (a === "set-import") A.importPack();
    else if (prev) prev(a, b, ev);
  };
})();
