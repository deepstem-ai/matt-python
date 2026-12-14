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
  var M = window.DDMedia;
  function media(list) { return M && list && list.length ? '<div class="imp-media">' + M.html(list, { L: L, staff: true }) + "</div>" : ""; }
  function bi(x) { return x ? esc(x.en || "") + (x.th ? (x.en ? " · " : "") + esc(x.th) : "") : ""; }
  function extras(it, n) {                   // what the answer screen and the teacher PDF show: theory, translation, why each option is wrong
    var tr = it.translation, ww = it.wrongWhy || [], out = "";
    if (it.theory) out += "<p><b>" + L("Theory", "หลักการ") + ":</b> " + bi(it.theory) + "</p>";
    if (tr) out += "<p><b>" + L("Thai translation", "คำแปล") + ":</b> " + esc([tr.text, tr.passage, tr.stem].filter(Boolean).join(" · ")) + (tr.choices ? " — " + tr.choices.map(function (c, i) { return LET[i] + ") " + esc(c); }).join(" ") : "") + "</p>";
    if (ww.some(function (w) { return w.en || w.th; })) out += "<ul class=\"imp-why\">" + ww.map(function (w, i) { return w.en || w.th ? "<li><b>" + LET[i] + ")</b> " + bi(w) + "</li>" : ""; }).join("") + "</ul>";
    if (it.model) out += "<p><b>" + L("Model answer", "คำตอบตัวอย่าง") + ":</b> " + bi(it.model) + "</p><p><b>" + L("Rubric", "เกณฑ์") + ":</b> " + bi(it.rubric) + " (" + (it.marks || 1) + L(" marks)", " คะแนน)") + "</p>";
    var tags = ["cefr", "level", "topicId", "style"].filter(function (k) { return it[k]; }).map(function (k) { return '<span class="imp-tag">' + esc(it[k]) + "</span>"; }).concat((it.grammar || []).map(function (g) { return '<span class="imp-tag imp-tag--g">' + esc(g) + "</span>"; }));
    return (out ? '<details class="imp-extra"' + (n ? "" : " open") + "><summary>" + L("Theory, translation and reasons", "หลักการ คำแปล และเหตุผล") + "</summary>" + out + "</details>" : "") + (tags.length ? '<p class="imp-tags">' + tags.join(" ") + "</p>" : "");
  }
  function choices(cs, ans) {
    return '<ol class="imp-ch">' + (cs || []).map(function (c, i) { return "<li" + (i === ans ? ' class="is-key"' : "") + "><b>" + LET[i] + ")</b> " + esc(c) + (i === ans ? " ✓" : "") + "</li>"; }).join("") + "</ol>";
  }
  function previewItem(it, kind, n) {
    if (kind === "toefl-r") {
      if (it.task === "ctw") return "<h4>" + esc(it.title) + '</h4><p class="imp-ctw">' + (it.parts || []).map(function (p) { return p[0] === "t" ? esc(p[1]) : "<b>" + esc(p[1]) + "<u>" + esc(((it.answers || [])[p[3]] || [""])[0]) + "</u></b>"; }).join("") + "</p>" + media(it.media);
      return "<h4>" + esc(it.title) + "</h4><p>" + esc(it.text).slice(0, 600) + "</p>" + media(it.media) + (it.questions || []).map(function (q, qi) { return "<p><b>" + esc(q.text) + "</b></p>" + choices(q.choices, q.answer) + extras(q, n + qi); }).join("");
    }
    if (kind === "ielts-r") return "<h4>" + esc(it.title) + "</h4><p>" + esc((it.paragraphs || [])[0] || "") + "</p>" + media(it.media) + "<p class=\"muted\">" + (it.paragraphs || []).length + L(" paragraphs · ", " ย่อหน้า · ") +
      (it.groups || []).map(function (g) { return esc(g.type) + " ×" + g.questions.length; }).join(", ") + "</p>" + extras(it, n);
    return (it.passage ? "<p>" + esc(it.passage) + "</p>" : "") + media(it.media) + "<p><b>" + esc(it.stem) + "</b></p>" +
      (it.choices && it.choices.length ? choices(it.choices, it.answer) : it.format === "written" ? "" : '<p class="imp-acc">' + L("Accepted: ", "คำตอบที่รับ: ") + esc((it.accept || []).join(" · ")) + "</p>") +
      (it.explanation ? '<p class="muted">' + esc(it.explanation.en || it.explanation.th || "") + "</p>" : "") + extras(it, n);
  }
  function rowQ(x) { return x.skipped ? 0 : x.q || 1; }
  function blueprintCheck(r, bp, g) {         // target (the blueprint in step 1) against what the AI wrote — warnings only
    if (!bp || !A.Blueprint) return "";
    var B = A.Blueprint, rows = (r.rows || []).filter(function (x) { return !x.skipped; }), out = [], en = B.isEnglish(bp), mk = B.mixKey(bp), keys = B.mixKeys(bp);
    if (bp.parts && bp.parts.length) {
      var secs = {}; rows.forEach(function (x) { secs[x.section] = (secs[x.section] || 0) + rowQ(x); });
      out.push("<table class=\"tbl imp-bp\"><thead><tr><th>" + L("Part", "ตอน") + "</th><th>" + L("Target", "เป้าหมาย") + "</th><th>" + L("In the pack", "ในชุด") + "</th></tr></thead><tbody>" + bp.parts.map(function (p) {
        var got = secs[p.id] || 0, bad = p.count != null && got !== +p.count;
        return "<tr" + (bad ? ' class="imp-row--bad"' : "") + "><td>" + esc(p.name || p.id) + "</td><td>" + (p.count == null ? "?" : p.count) + "</td><td>" + got + (bad ? " ⚠" : " ✓") + "</td></tr>";
      }).join("") + "</tbody></table>");
    }
    var mix = (bp.mix || {})[mk] || {};
    if (B.mixTotal(bp) === 100) {
      var cnt = {}, tot = 0, untagged = 0, field = en ? "cefr" : "level";
      rows.forEach(function (x) {
        var tags = x.qtags && x.qtags.length ? x.qtags.map(function (t) { return t[field] || x[field]; }) : [x[field]];
        var per = x.qtags && x.qtags.length ? 1 : rowQ(x);
        tags.forEach(function (t) { tot += per; if (t) cnt[t] = (cnt[t] || 0) + per; else untagged += per; });
      });
      out.push("<table class=\"tbl imp-bp\"><thead><tr><th>" + (en ? "CEFR" : L("Level", "ระดับ")) + "</th><th>" + L("Target", "เป้าหมาย") + "</th><th>" + L("In the pack", "ในชุด") + "</th></tr></thead><tbody>" + keys.filter(function (k) { return mix[k] || cnt[k]; }).map(function (k) {
        var pct = tot ? Math.round((cnt[k] || 0) / tot * 100) : 0, bad = Math.abs(pct - (+mix[k] || 0)) > 10;
        return "<tr" + (bad ? ' class="imp-row--bad"' : "") + "><td>" + esc(k) + "</td><td>" + (+mix[k] || 0) + "%</td><td>" + pct + "% (" + (cnt[k] || 0) + ")" + (bad ? " ⚠" : "") + "</td></tr>";
      }).join("") + (untagged ? '<tr class="imp-row--bad"><td>' + L("no tag", "ไม่มีแท็ก") + "</td><td>0%</td><td>" + untagged + " ⚠</td></tr>" : "") + "</tbody></table>");
    }
    [["grammar", "grammar", L("Grammar / content points", "ไวยากรณ์ / เนื้อหา")], ["topics", "topicId", L("Topics", "หัวข้อ")], ["vocabulary", "vocab", L("Vocabulary", "คำศัพท์")]].forEach(function (c) {
      var want = B.chosen(bp, g, c[0]); if (!want.length) return;
      var have = {}; rows.forEach(function (x) { [].concat(x[c[1]] || []).concat((x.qtags || []).reduce(function (a, t) { return a.concat(t[c[1]] || []); }, [])).forEach(function (id) { have[id] = (have[id] || 0) + 1; }); });
      var miss = want.filter(function (w) { return !have[w.id]; });
      out.push('<p class="imp-cov"><b>' + c[2] + ":</b> " + (want.length - miss.length) + " / " + want.length + L(" covered", " ครอบคลุม") + (miss.length ? ' — <span class="imp-cov__miss">' + L("missing: ", "ยังไม่มี: ") + miss.map(function (w) { return esc(w.label) + (w.cefr ? " (" + esc(w.cefr) + ")" : ""); }).join(", ") + "</span>" : " ✓") + "</p>");
    });
    (bp.parts || []).forEach(function (p) {
      var want = (p.styleOpts || []).filter(function (s) { return (p.styles || []).indexOf(s.id) !== -1; }); if (!want.length) return;
      var have = {}; rows.forEach(function (x) { if (x.section === p.id && x.style) have[x.style] = (have[x.style] || 0) + 1; });
      out.push('<p class="imp-cov"><b>' + esc(p.name) + " · " + L("styles", "สไตล์") + ":</b> " + want.map(function (s) { return esc(s.en || s.th) + " ×" + (have[s.id] || 0) + (have[s.id] ? "" : " ⚠"); }).join(", ") + "</p>");
    });
    return out.length ? '<details class="imp-bpcheck" open><summary>' + L("Blueprint check (compared with step 1 — warnings only)", "ตรวจกับแบบร่าง (เทียบกับขั้นที่ 1 — แค่เตือน)") + "</summary>" + out.join("") + "</details>" : "";
  }
  function dupBlock(r, skip) {
    var rows = (r.rows || []).filter(function (x) { return x.dup; }), c = r.counts || {};
    if (!rows.length) return '<p class="imp-ok">' + L("No duplicates: nothing in this pack matches the item bank.", "ไม่มีข้อซ้ำกับคลังข้อสอบ") + "</p>";
    return '<details class="imp-dups" open><summary>' + L("Duplicates", "ข้อซ้ำ") + ": " + (c.dupExact || 0) + L(" already in the bank (left out)", " มีในคลังแล้ว (ไม่นำเข้า)") + " · " + (c.dupNear || 0) + L(" very similar", " คล้ายมาก") + "</summary><ul>" +
      rows.map(function (x) {
        var d = x.dup, ex = d.match === "exact";
        return "<li><b>#" + x.n + "</b> " + esc(x.label) + " — " + (ex ? L("already in the bank", "มีในคลังแล้ว") : L("similar (" + Math.round(d.score * 100) + "%) to", "คล้าย (" + Math.round(d.score * 100) + "%) กับ")) + " " + (d.where === "pack" ? L("item in this pack: ", "ข้อในชุดนี้: ") : "") + "<i>" + esc(d.label) + "</i>" +
          (ex ? "" : ' <label class="imp-skip"><input type="checkbox" data-skip="' + esc(x.id) + '"' + (skip[x.id] ? " checked" : "") + "> " + L("skip", "ข้าม") + "</label>") + "</li>";
      }).join("") + "</ul></details>";
  }
  function filesBlock(r) {
    var need = (r.counts || {}).needFiles || [];
    if (!need.length) return "";
    return '<div class="imp-files"><b>' + L("Pictures to attach", "รูปที่ต้องแนบ") + " (" + need.length + "):</b> " + need.map(esc).join(", ") +
      '<p class="muted">' + L("Choose the files (PNG, JPEG or WebP, at most 2 MB each). They are matched by file name; an item cannot be approved until its picture is attached.", "เลือกไฟล์รูป (PNG, JPEG หรือ WebP ไม่เกิน 2 MB) ระบบจับคู่ตามชื่อไฟล์ ข้อที่ยังไม่มีรูปจะอนุมัติไม่ได้") + "</p>" +
      '<label class="btn btn--sm imp-file">' + L("Attach pictures…", "แนบรูป…") + '<input type="file" accept="image/png,image/jpeg,image/webp" multiple data-attach></label></div>';
  }
  function report(r, bp, g, skip) {
    if (!r.ok && !r.counts) return '<div class="imp-bad" role="alert"><b>' + L("This pack cannot be imported:", "นำเข้าชุดนี้ไม่ได้:") + "</b><ul>" + (r.errors || []).map(function (e) { return "<li>" + esc(e) + "</li>"; }).join("") + "</ul></div>";
    var c = r.counts, rows = r.rows || [];
    return (r.errors && r.errors.length ? '<div class="imp-bad" role="alert"><b>' + L("Fix these first:", "ต้องแก้ก่อน:") + "</b><ul>" + r.errors.map(function (e) { return "<li>" + esc(e) + "</li>"; }).join("") + "</ul></div>" : "") +
      ((r.warnings || []).length ? '<div class="imp-warn"><ul>' + r.warnings.map(function (e) { return "<li>" + esc(e) + "</li>"; }).join("") + "</ul></div>" : "") +
      (r.already ? '<p class="imp-warn">' + L("This exact pack was imported before — importing again adds nothing.", "ชุดนี้เคยนำเข้าแล้ว — นำเข้าอีกครั้งจะไม่เพิ่มอะไร") + (r.alreadyArchived ? " " + L("(Its set is in the archive.)", "(ชุดข้อสอบนี้อยู่ในที่เก็บถาวร)") : "") + "</p>" : "") +
      '<dl class="imp-sum"><div><dt>' + L("Title", "ชื่อ") + "</dt><dd>" + esc(r.title.en) + (r.title.th ? "<br><small>" + esc(r.title.th) + "</small>" : "") + "</dd></div>" +
      "<div><dt>" + L("Items · questions", "รายการ · ข้อ") + "</dt><dd>" + c.items + " · " + c.questions + (c.skipped ? " <small>(" + L(c.skipped + " left out", "ไม่นำเข้า " + c.skipped) + ")</small>" : "") + "</dd></div>" +
      "<div><dt>" + L("Types", "ประเภท") + "</dt><dd>" + Object.keys(c.byType).map(function (k) { return esc(k) + " ×" + c.byType[k]; }).join(", ") + "</dd></div>" +
      "<div><dt>" + L("Time", "เวลา") + "</dt><dd>" + (r.minutes ? r.minutes + L(" min", " นาที") : "–") + (r.forward ? " · " + L("forward only", "ย้อนกลับไม่ได้") : "") + (r.hasNotes ? " · " + L("with lesson notes", "มีโน้ตบทเรียน") : "") + "</dd></div></dl>" +
      dupBlock(r, skip || {}) + filesBlock(r) + blueprintCheck(r, bp, g) +
      (r.sections && r.sections.length ? '<ol class="imp-secs">' + r.sections.map(function (s) { return "<li>" + esc(s.title) + " · " + s.count + (s.minutes ? " · " + s.minutes + L(" min", " นาที") : "") + (s.route ? " · <i>" + (s.route === "harder" ? L("harder module 2", "โมดูล 2 ยาก") : L("easier module 2", "โมดูล 2 ง่าย")) + "</i>" : "") + "</li>"; }).join("") + "</ol>" : "") +
      (c.withProblems ? '<p class="imp-warn">' + L(c.withProblems + " item(s) have problems. You can import them, but they cannot be approved until they are fixed in the item bank.", "มี " + c.withProblems + " รายการที่มีปัญหา นำเข้าได้ แต่จะอนุมัติไม่ได้จนกว่าจะแก้ในคลังข้อสอบ") + "</p>" : "") +
      '<details class="imp-rows"' + (c.withProblems ? " open" : "") + "><summary>" + L("Every item", "ทุกรายการ") + '</summary><div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>' + L("Item", "รายการ") + "</th><th>" + L("Type", "ประเภท") + "</th><th>" + L("Problems", "ปัญหา") + "</th></tr></thead><tbody>" +
      rows.map(function (x) { return "<tr" + (x.problems.length && !x.skipped ? ' class="imp-row--bad"' : x.skipped ? ' class="imp-row--skip"' : "") + "><td>" + x.n + "</td><td>" + esc(x.label) + (x.media && x.media.length ? ' <small class="imp-tag">' + esc(x.media.join(" · ")) + "</small>" : "") + "</td><td>" + esc(x.type) + (x.section ? " · " + esc(x.section) : "") + (x.cefr ? " · " + esc(x.cefr) : "") + "</td><td>" + (x.skipped ? L("left out (duplicate)", "ไม่นำเข้า (ซ้ำ)") : x.problems.length ? esc(x.problems.join("; ")) : "✓") + "</td></tr>"; }).join("") +
      "</tbody></table></div></details>" +
      ((r.notesMedia || []).length ? "<h3>" + L("Figures for the lesson notes", "ภาพประกอบโน้ตบทเรียน") + "</h3>" + media(r.notesMedia) : "") +
      ((r.preview || []).length ? "<h3>" + L("Items as learners will see them (answers marked for you)", "ตัวอย่างข้อ (มีเครื่องหมายคำตอบสำหรับครู)") + "</h3>" + r.preview.map(function (it, i) { return '<div class="imp-prev">' + previewItem(it, r.kind, i) + "</div>"; }).join("") : "");
  }

  /* ------------------------------------------------------------ zip upload in pieces (each request stays small) */
  function b64(buf) { var s = "", u = new Uint8Array(buf); for (var i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
  function uploadZip(file) {
    var CH = 6 * 1024 * 1024, total = Math.max(1, Math.ceil(file.size / CH)), id = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(10)), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
    if (file.size > 25 * 1024 * 1024) return Promise.reject(new Error(L("The zip is larger than 25 MB.", "ไฟล์ zip ใหญ่เกิน 25 MB")));
    function part(i) {
      return file.slice(i * CH, (i + 1) * CH).arrayBuffer().then(function (buf) { return A.api("POST", "exam/media-up", { upload: id, index: i, total: total, data: b64(buf) }); })
        .then(function (r) { return i + 1 < total ? part(i + 1) : r; });
    }
    return part(0);
  }
  function uploadImage(file) {
    if (file.size > 2 * 1024 * 1024) return Promise.reject(new Error(file.name + ": " + L("larger than 2 MB", "ใหญ่เกิน 2 MB")));
    return file.arrayBuffer().then(function (buf) { return A.api("POST", "exam/media-up", { name: file.name, data: b64(buf) }); });
  }

  /* ------------------------------------------------------------ the import window */
  A.importPack = function () {
    var dlg = document.createElement("dialog");
    dlg.className = "modal imp";
    dlg.setAttribute("aria-labelledby", "imp-h");
    dlg.innerHTML = '<div class="modal__box imp__box"><header><h2 id="imp-h">' + L("Make a test with AI", "สร้างข้อสอบด้วย AI") + '</h2><button type="button" class="ibtn" data-x aria-label="' + esc(L("Close", "ปิด")) + '">✕</button></header>' +
      '<section class="imp-step"><h3>1 · ' + L("Build the exam and ask the AI", "ออกแบบข้อสอบแล้วสั่ง AI") + "</h3>" +
      '<p class="muted">' + L("Choose the subject, exam, level and parts — everything can be changed; suggestions come from DeepDistrict's exam guide and show why. Copy the prompt into Claude or another AI. Read what it writes: you are responsible for the content.", "เลือกวิชา ข้อสอบ ระดับ และตอนต่าง ๆ — แก้ได้ทุกช่อง ข้อแนะนำมาจากคู่มือข้อสอบของ DeepDistrict พร้อมเหตุผล คัดลอกคำสั่งไปวางใน Claude หรือ AI อื่น อ่านสิ่งที่ AI เขียนก่อนใช้ ครูเป็นผู้รับผิดชอบเนื้อหา") + "</p>" +
      '<div data-bp></div>' +
      '<label class="imp-lbl" for="imp-prompt">' + L("Prompt", "คำสั่ง") + '</label><textarea id="imp-prompt" class="imp-prompt" rows="9" readonly></textarea>' +
      '<p class="btnrow"><button type="button" class="btn btn--primary" data-copy>📋 ' + L("Copy prompt", "คัดลอกคำสั่ง") + '</button>' +
        '<button type="button" class="btn" data-claude>' + L("Copy & open Claude.ai ↗", "คัดลอกแล้วเปิด Claude.ai ↗") + '</button><small class="muted" data-plen></small></p>' +
      '<ol class="imp-how"><li>' + L("Copy the prompt and paste it into a new chat at claude.ai (or another AI).", "คัดลอกคำสั่ง แล้ววางในแชตใหม่ที่ claude.ai (หรือ AI อื่น)") + "</li><li>" +
        L("Claude writes the test as JSON — ask it for a downloadable .json file if it is long.", "Claude จะเขียนข้อสอบเป็น JSON — ถ้ายาว ให้ขอเป็นไฟล์ .json ให้ดาวน์โหลด") + "</li><li>" +
        L("Come back here: paste it, or open the file, in step 2, then Check and Import.", "กลับมาที่นี่: วาง หรือเปิดไฟล์ในขั้นที่ 2 แล้วกด ตรวจ และ นำเข้า") + "</li></ol></section>" +
      '<section class="imp-step"><h3>2 · ' + L("Paste what the AI wrote", "วางสิ่งที่ AI เขียน") + "</h3>" +
      '<label class="imp-lbl" for="imp-json">' + L("Pack (JSON)", "ชุดข้อมูล (JSON)") + '</label><textarea id="imp-json" class="imp-json" rows="8" spellcheck="false" placeholder="{&quot;format&quot;: &quot;deepdistrict-pack&quot;, …}"></textarea>' +
      '<p class="btnrow"><label class="btn imp-file">' + L("…or open a .json or .zip file", "…หรือเปิดไฟล์ .json หรือ .zip") + '<input type="file" accept=".json,.zip,application/json,application/zip" data-file></label>' +
      '<button type="button" class="btn btn--primary" data-check>' + L("Check (nothing is saved)", "ตรวจ (ยังไม่บันทึก)") + '</button><small class="muted" data-zipinfo></small></p></section>' +
      '<section class="imp-step" data-out hidden aria-live="polite"><h3>3 · ' + L("Check and import", "ตรวจและนำเข้า") + '</h3><div data-report></div>' +
      '<label class="mf-check imp-rights"><input type="checkbox" data-rights> <span>' + L("I have read these items. They are original DeepDistrict content (not copied from real exam papers or books) and we may use them.", "ครูอ่านข้อสอบเหล่านี้แล้ว เป็นเนื้อหาของ DeepDistrict เอง (ไม่ได้คัดลอกจากข้อสอบจริงหรือหนังสือ) และใช้ได้") + "</span></label>" +
      '<p class="muted">' + L("Items are saved as \"review\" and the set stays closed to learners until every item is approved (Question sets → Approve all, or one by one in the item bank).", "ข้อสอบจะถูกบันทึกเป็น \"รอตรวจ\" และนักเรียนยังทำชุดนี้ไม่ได้จนกว่าจะอนุมัติครบทุกข้อ (ชุดข้อสอบ → อนุมัติทั้งหมด หรือทีละข้อในคลังข้อสอบ)") + "</p>" +
      '<p class="btnrow"><button type="button" class="btn btn--primary" data-import disabled>' + L("Import", "นำเข้า") + "</button></p></section>" +
      '<footer><span class="spacer"></span><button type="button" class="btn" data-x>' + L("Close", "ปิด") + "</button></footer></div>";
    document.body.appendChild(dlg);
    var ta = dlg.querySelector(".imp-json"), out = dlg.querySelector("[data-out]"), btn = dlg.querySelector("[data-import]"), pr = dlg.querySelector(".imp-prompt");
    var last = null, files = {}, skip = {}, ctl = null, seenNear = {};
    function close() { dlg.close(); dlg.remove(); }
    function drawPrompt() { if (!ctl) return; pr.value = ctl.prompt(); dlg.querySelector("[data-plen]").textContent = pr.value.length.toLocaleString() + L(" characters", " ตัวอักษร"); }
    if (A.Blueprint) ctl = A.Blueprint.mount(dlg.querySelector("[data-bp]"), function () { drawPrompt(); });
    else pr.value = packPrompt({ exam: "sat-m", count: 10, minutes: 20 });
    $$("[data-x]", dlg).forEach(function (b) { b.addEventListener("click", close); });
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
    dlg.querySelector("[data-copy]").addEventListener("click", function () {
      drawPrompt();
      (navigator.clipboard ? navigator.clipboard.writeText(pr.value) : Promise.reject()).then(function () { A.toast(L("Prompt copied", "คัดลอกคำสั่งแล้ว")); })
        .catch(function () { pr.focus(); pr.select(); A.toast(L("Press Ctrl+C to copy", "กด Ctrl+C เพื่อคัดลอก")); });
    });
    dlg.querySelector("[data-claude]").addEventListener("click", function () {
      drawPrompt();
      function go() { window.open("https://claude.ai/new", "_blank", "noopener"); }
      (navigator.clipboard ? navigator.clipboard.writeText(pr.value) : Promise.reject()).then(function () { A.toast(L("Prompt copied — paste it in Claude (Ctrl+V)", "คัดลอกคำสั่งแล้ว — วางใน Claude ได้เลย (Ctrl+V)")); go(); })
        .catch(function () { pr.focus(); pr.select(); A.toast(L("Press Ctrl+C to copy, then paste it in Claude", "กด Ctrl+C เพื่อคัดลอก แล้ววางใน Claude")); go(); });
    });
    function reset() { last = null; btn.disabled = true; }
    dlg.querySelector("[data-file]").addEventListener("change", function (e) {
      var f = e.target.files[0], info = dlg.querySelector("[data-zipinfo]"); if (!f) return;
      if (/\.zip$/i.test(f.name) || f.type === "application/zip") {
        info.textContent = L("Reading the zip…", "กำลังอ่าน zip…");
        uploadZip(f).then(function (r) {
          ta.value = JSON.stringify(r.pack, null, 1); files = Object.assign(files, r.files || {}); reset();
          info.textContent = L(Object.keys(r.files || {}).length + " picture(s) from the zip", "รูปจาก zip " + Object.keys(r.files || {}).length + " ไฟล์") + ((r.skipped || []).length ? " · " + L("skipped: ", "ข้าม: ") + r.skipped.join(", ") : "");
          return send(true);
        }).catch(function (err) { info.textContent = ""; A.toast(err.message, "err"); });
        e.target.value = "";
        return;
      }
      if (f.size > 3 * 1024 * 1024) { A.toast(L("The file is too large (max 3 MB).", "ไฟล์ใหญ่เกินไป (สูงสุด 3 MB)"), "err"); return; }
      var rd = new FileReader();
      rd.onload = function () { ta.value = String(rd.result || ""); reset(); };
      rd.readAsText(f, "utf-8");
    });
    ta.addEventListener("input", reset);
    function parse() {
      var txt = ta.value.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");   // AIs often wrap JSON in a code fence
      var a = txt.indexOf("{"), b = txt.lastIndexOf("}");
      if (a > 0 && b > a) txt = txt.slice(a, b + 1);
      try { return JSON.parse(txt); } catch (e) { return { __err: e.message }; }
    }
    function bindReport() {
      var rep = dlg.querySelector("[data-report]");
      if (M) M.hydrate(rep, M.fetcher(A.api));
      $$("[data-skip]", rep).forEach(function (cb) { cb.addEventListener("change", function () { if (cb.checked) skip[cb.getAttribute("data-skip")] = 1; else delete skip[cb.getAttribute("data-skip")]; }); });
      var at = rep.querySelector("[data-attach]");
      if (at) at.addEventListener("change", function () {
        var list = Array.prototype.slice.call(at.files || []);
        Promise.all(list.map(function (f) { return uploadImage(f).then(function (r) { files[f.name] = r.src; return 1; }).catch(function (e) { A.toast(e.message, "err"); return 0; }); }))
          .then(function (ok) { var n = ok.reduce(function (a, b) { return a + b; }, 0); if (n) A.toast(L(n + " picture(s) attached", "แนบรูปแล้ว " + n + " รูป")); return send(true); });
      });
    }
    function send(dry) {
      var pack = parse();
      out.hidden = false;
      if (pack.__err) { dlg.querySelector("[data-report]").innerHTML = '<div class="imp-bad" role="alert"><b>' + L("This is not valid JSON:", "นี่ไม่ใช่ JSON ที่ถูกต้อง:") + "</b> " + esc(pack.__err) + "<br>" + L("Ask the AI to \"reply with the JSON object only\" and paste again.", "บอก AI ว่า \"ตอบเป็น JSON อย่างเดียว\" แล้ววางใหม่") + "</div>"; btn.disabled = true; return Promise.resolve(); }
      return A.api("POST", "exam/import", { pack: pack, dryRun: dry, rightsOk: dlg.querySelector("[data-rights]").checked, files: files, skip: Object.keys(skip) }).then(function (r) {
        last = r;
        (r.rows || []).forEach(function (x) { if (x.dup && x.dup.match === "near" && !seenNear[x.id]) { seenNear[x.id] = 1; skip[x.id] = 1; } });   // near copies: "skip" ticked by default
        dlg.querySelector("[data-report]").innerHTML = report(r, ctl && ctl.get(), ctl && ctl.guide(), skip);
        bindReport();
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
      (x.hasNotes ? '<button type="button" class="btn btn--sm" data-acc-notes>' + L("Notes PDF", "PDF โน้ตบทเรียน") + "</button>" : "") + "</p>" +
      '<p class="btnrow qacc__pdf"><button type="button" class="btn btn--sm" data-acc-ed="student">' + L("Student PDF (no answers)", "PDF นักเรียน (ไม่มีเฉลย)") + '</button><label class="qacc__lines">' + L("lines", "บรรทัด") + ' <input type="number" min="0" max="20" value="6" data-acc-lines aria-label="' + esc(L("Writing lines under written questions", "บรรทัดเขียนใต้ข้อเขียนตอบ")) + '"></label>' +
      '<button type="button" class="btn btn--sm" data-acc-ed="teacher">' + L("Teacher PDF (answers, reasons)", "PDF ครู (เฉลย เหตุผล)") + "</button>" +
      '<button type="button" class="btn btn--sm" data-acc-present>🖥 ' + L("Present (no answers)", "นำเสนอ (ไม่มีเฉลย)") + "</button>" +
      (imp ? '<button type="button" class="btn btn--sm" data-acc-attach>' + L("Attach pictures…", "แนบรูป…") + '</button><input type="file" accept="image/png,image/jpeg,image/webp" multiple hidden data-acc-files>' : "") + "</p></details>";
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
      $$("[data-acc-ed]", d).forEach(function (eb) {
        eb.addEventListener("click", function () {
          var ed = eb.getAttribute("data-acc-ed"); eb.disabled = true;
          A.api("POST", "doc/paper", { setId: x.id, edition: ed, withKey: ed === "teacher", lines: +(d.querySelector("[data-acc-lines]") || {}).value || 6 })
            .then(function (p) { A.toast(L("Creating PDF ", "กำลังสร้าง PDF ") + p.code + "…"); return window.DDPDF.save(p, A.api); })
            .then(function () { eb.disabled = false; }).catch(function (e) { A.toast(e.message, "err"); eb.disabled = false; });
        });
      });
      d.querySelector("[data-acc-present]").addEventListener("click", function () { window.open("present.html?set=" + encodeURIComponent(x.id), "dd-present-" + x.id); });
      var atb = d.querySelector("[data-acc-attach]"), atf = d.querySelector("[data-acc-files]");
      if (atb) atb.addEventListener("click", function () {
        A.api("POST", "exam/import", { attachSet: x.id, list: true }).then(function (r) {
          if (!r.missing.length) { A.toast(L("No pictures are missing in this set", "ชุดนี้ไม่มีรูปที่ขาด")); return; }
          A.toast(L("Missing: ", "ยังขาด: ") + r.missing.join(", "));
          atf.click();
        }).catch(function (e) { A.toast(e.message, "err"); });
      });
      if (atf) atf.addEventListener("change", function () {
        var fl = {};
        Promise.all(Array.prototype.slice.call(atf.files || []).map(function (f) { return uploadImage(f).then(function (r) { fl[f.name] = r.src; }).catch(function (e) { A.toast(e.message, "err"); }); }))
          .then(function () { return A.api("POST", "exam/import", { attachSet: x.id, files: fl }); })
          .then(function (r) { A.toast(L(r.attached + " item(s) got their picture", "แนบรูปให้ " + r.attached + " ข้อ") + (r.missing.length ? " · " + L("still missing: ", "ยังขาด: ") + r.missing.join(", ") : ""), r.missing.length ? "err" : ""); atf.value = ""; redraw(); })
          .catch(function (e) { A.toast(e.message, "err"); });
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
