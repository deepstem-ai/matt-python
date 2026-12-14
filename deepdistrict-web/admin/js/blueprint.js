/* ==========================================================================
   DeepDistrict back office — exam blueprint builder (inside "Import from AI").
   Staff choose subject → exam family → level, school, track, grade, parts (type, answer format, options, count,
   minutes, styles, scoring, media), CEFR or difficulty mix, topics / grammar / vocabulary / text types / question
   types / skills, explanation language, variants, difficulty spread and things to avoid. Every field stays editable;
   the exam guide (admin/data/exam-guide*.json, loaded when the builder opens) only SUGGESTS, with the reason and a
   confidence label. The result is a prompt for Claude / another AI that asks for exactly one DeepDistrict pack.
   Blueprints are saved by name (kv "examBlueprints"); starters ship in admin/data/starter-blueprints.json.
   ========================================================================== */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc;
  var CEFR = ["Pre-A1", "A1", "A2", "A2+", "B1", "B1+", "B2", "C1", "C2"];
  var LEVELS = ["basic", "standard", "advanced", "olympiad"];
  var LEVEL_N = { basic: ["Basic", "พื้นฐาน"], standard: ["Standard", "มาตรฐาน"], advanced: ["Advanced", "ขั้นสูง"], olympiad: ["Olympiad", "โอลิมปิก"] };
  var CONF = { official: ["Official", "ทางการ"], reported: ["Widely reported", "มีรายงานแพร่หลาย"], suggestion: ["DeepDistrict suggestion", "ข้อแนะนำของ DeepDistrict"], inferred: ["Inferred", "อนุมานจากแหล่งข้อมูล"], "commonly-reported": ["Commonly reported", "มีรายงานทั่วไป"] };
  function confKey(c) { c = String(c || "suggestion").toLowerCase().trim().replace(/[\s_]+/g, "-"); return CONF[c] ? c : /report/.test(c) ? "reported" : /official/.test(c) ? "official" : /infer/.test(c) ? "inferred" : "suggestion"; }
  var SUBJECTS = [["english", ["English", "ภาษาอังกฤษ"]], ["math", ["Mathematics", "คณิตศาสตร์"]], ["physics", ["Physics", "ฟิสิกส์"]]];
  var EXAMS = [["ep", ["School entrance English (M.1 / M.2 / M.4)", "สอบเข้าโรงเรียน ภาษาอังกฤษ (ม.1 / ม.2 / ม.4)"]], ["tgat", ["TGAT1 English (TCAS)", "TGAT1 ภาษาอังกฤษ (TCAS)"]],
    ["alevel", ["A-Level English (TCAS)", "A-Level ภาษาอังกฤษ (TCAS)"]], ["sat-rw", ["SAT Reading and Writing", "SAT Reading and Writing"]], ["sat-m", ["SAT Math", "SAT Math"]],
    ["ielts-r", ["IELTS Academic Reading", "IELTS Academic Reading"]], ["toefl-r", ["TOEFL iBT Reading (2026)", "TOEFL iBT Reading (2026)"]], ["custom", ["Other test / maths / physics (custom)", "ข้อสอบอื่น / คณิต / ฟิสิกส์ (กำหนดเอง)"]]];
  var TRACKS = [["EP", "EP"], ["MEP", "MEP"], ["IEP", "IEP"], ["regular", ["Regular", "ห้องปกติ"]], ["gifted-science", ["Gifted science", "ห้องเรียนพิเศษวิทย์"]], ["international", ["International", "นานาชาติ"]], ["other", ["Other", "อื่น ๆ"]]];
  var GRADES = ["", "P4", "P5", "P6", "M1", "M2", "M3", "M4", "M5", "M6", "UNI"];
  var SCHOOLS = ["Suankularb Wittayalai", "Triam Udom Suksa", "Satit Prasarnmit", "Satit Chula", "Bangkok Christian College", "Assumption College", "Mahidol Wittayanusorn", "Kasetsart Laboratory School"];
  var FORMATS = ["choice", "fill", "written", "short", "calc", "proof", "essay", "matching", "order", "truefalse", "spr", "speaking"];
  var FORMAT_N = { choice: ["Choose an option", "เลือกตอบ"], fill: ["Fill in a word / number", "เติมคำ / ตัวเลข"], written: ["Written answer", "เขียนตอบ"], short: ["Short answer", "ตอบสั้น"],
    calc: ["Calculation (show working)", "คำนวณ (แสดงวิธีทำ)"], proof: ["Proof", "พิสูจน์"], essay: ["Essay", "เรียงความ"], matching: ["Matching", "จับคู่"], order: ["Put in order", "เรียงลำดับ"],
    truefalse: ["True / False / Not given", "ถูก / ผิด / ไม่ระบุ"], spr: ["Typed number (SAT style)", "พิมพ์ตัวเลข (แบบ SAT)"], speaking: ["Speaking (teacher-marked)", "พูด (ครูให้คะแนน)"] };
  var MEDIA = [["", ["none", "ไม่มี"]], ["passage", ["passage", "บทอ่าน"]], ["table", ["table", "ตาราง"]], ["chart", ["chart / graph", "กราฟ"]], ["diagram", ["diagram (SVG)", "แผนภาพ (SVG)"]], ["image", ["picture", "รูปภาพ"]]];
  var PARTS_EN = ["conversation", "conversation-short", "conversation-long", "vocabulary", "grammar", "error", "cloze", "reading", "reading-academic", "reading-ads", "reading-review", "reading-news", "reading-visual", "reading-article", "text-completion", "paragraph"];
  var TYPES = { m1: PARTS_EN.concat(["writing", "interview", "listening", "synonym", "analogy", "sentence-completion", "mcq", "fill", "short", "calc", "proof", "other"]), "sat-rw": ["words-in-context", "text-structure", "cross-text", "central-ideas", "evidence-textual", "evidence-quantitative", "inferences", "boundaries", "form-structure-sense", "transitions", "rhetorical-synthesis"],
    "sat-m": ["mcq", "spr"], "ielts-r": ["tfng", "ynng", "mcq", "mcq-multi", "headings", "matching-info", "matching-features", "sentence-endings", "summary-box", "sentence-completion", "summary-completion", "note-completion", "table-completion", "flowchart-completion", "short-answer"], "toefl-r": ["ctw", "daily", "academic"] };
  var CATS = [["topics", "topic", ["Topics", "หัวข้อ"]], ["grammar", "grammar", ["Grammar points", "ไวยากรณ์"]], ["vocabulary", "vocab", ["Vocabulary themes", "หมวดคำศัพท์"]],
    ["textTypes", "textType", ["Text types", "ประเภทข้อความ"]], ["questionTypes", "questionType", ["Question types", "รูปแบบคำถาม"]], ["skills", "skill", ["Skills", "ทักษะ"]]];
  function kindOf(ex) { return ex === "ep" || ex === "tgat" || ex === "alevel" || ex === "custom" ? "m1" : ex; }
  function bil(x) { return Array.isArray(x) ? L(x[0], x[1]) : x; }
  function lab(o) { return o ? (A.lang === "th" && o.th ? o.th : o.en || o.th || o.id || "") : ""; }
  function why(o) { return o && o.why ? lab(o.why) : ""; }
  function conf(c) { c = confKey(c); var x = CONF[c]; return '<span class="bp-conf bp-conf--' + esc(c) + '">' + esc(L(x[0], x[1])) + "</span>"; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function uid(p) { return (p || "my-") + Math.random().toString(36).slice(2, 8); }
  function opt(list, v) { return list.map(function (o) { var k = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? bil(o[1]) : o; return '<option value="' + esc(k) + '"' + (String(k) === String(v) ? " selected" : "") + ">" + esc(t || "—") + "</option>"; }).join(""); }

  /* ------------------------------------------------------------ the exam guide (lazy, cached, several files merged) */
  var guideP = null, G = null;
  function loadGuide() {
    if (guideP) return guideP;
    var files = ["data/exam-guide.json", "data/exam-guide-math.json", "data/exam-guide-physics.json"];
    guideP = Promise.all(files.map(function (f) { return fetch(f, { credentials: "same-origin" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); })).then(function (all) {
      var g = { families: [], banks: {}, files: [], styleBank: {}, styleIx: {}, cefrLevels: [] };
      function indexOf(banks) { var out = {}; Object.keys(banks).forEach(function (k) { var ix = out[k] = {}; (function walk(list) { list.forEach(function (n) { if (n && n.id) { if (!ix[n.id]) ix[n.id] = n; if (n.sub) walk(n.sub); } }); })(banks[k]); }); return out; }
      all.forEach(function (d) {
        if (!d || !Array.isArray(d.families)) return;
        var F = { banks: {}, subject: d.subject || (d.families[0] && d.families[0].subject) || "english" }, fi = g.files.length;
        g.files.push(F);
        d.families.forEach(function (f) {          // each family / level remembers its file, so its ids resolve in that file's banks first
          f.subject = f.subject || d.subject || "english";
          Object.defineProperty(f, "_f", { value: fi, enumerable: false });
          (f.levels || []).forEach(function (l) { if (l) Object.defineProperty(l, "_f", { value: fi, enumerable: false }); });
          var same = g.families.filter(function (x) { return x.id === f.id; })[0];
          if (same) {                              // the same family in two files (e.g. SAT Math): one family, levels from both
            (f.levels || []).forEach(function (l) { if (!(same.levels || []).some(function (x) { return x.id === l.id; })) (same.levels = same.levels || []).push(l); });
            return;
          }
          g.families.push(f);
        });
        ["grammarBank", "topicBank", "vocabBank", "textTypeBank", "skillBank", "questionTypeBank"].forEach(function (k) { if (Array.isArray(d[k])) { F.banks[k] = d[k]; g.banks[k] = (g.banks[k] || []).concat(d[k]); } });
        var sb = d.styleBank;                    // {questionType: [styles]} (or a plain list)
        if (Array.isArray(sb)) sb = sb.reduce(function (o, x) { if (x && x.id) (o[x.questionType || "_"] = o[x.questionType || "_"] || []).push(x); return o; }, {});
        if (sb && typeof sb === "object") Object.keys(sb).forEach(function (qt) { if (!Array.isArray(sb[qt])) return; g.styleBank[qt] = (g.styleBank[qt] || []).concat(sb[qt]); sb[qt].forEach(function (x) { if (x && x.id && !g.styleIx[x.id]) g.styleIx[x.id] = x; }); });
        if (Array.isArray(d.cefrLevels)) g.cefrLevels = d.cefrLevels;
      });
      g.files.forEach(function (F) { F.index = indexOf(F.banks); });
      g.index = indexOf(g.banks);
      G = g;
      return g;
    });
    return guideP;
  }
  var startersP = null;
  function loadStarters() { return startersP || (startersP = fetch("data/starter-blueprints.json", { credentials: "same-origin" }).then(function (r) { return r.ok ? r.json() : { items: [] }; }).catch(function () { return { items: [] }; })); }

  function variantsOf(lv) { return lv ? (lv.variants || lv.styleVariants || []).filter(function (v) { return v && v.id; }) : []; }
  function styleOf(b, lv) {                     // the chosen school / track style (or the level's own style profile)
    var v = variantsOf(lv).filter(function (x) { return x.id === b.styleVariant; })[0];
    return v || profileOf(lv);
  }
  function sampleText(x) {
    if (typeof x === "string") return x;
    if (!x || typeof x !== "object") return "";
    var st = txt(x.stem || x.text || x.en || ""), ch = Array.isArray(x.choices) ? x.choices : Array.isArray(x.options) ? x.options : null;
    var ans = typeof x.answer === "number" && ch ? String.fromCharCode(65 + x.answer) : txt(x.answer);
    return st + (ch ? " — " + ch.map(function (c, i) { var t = txt(c); return /^[A-E][.)]\s/.test(t) ? t : String.fromCharCode(65 + i) + ") " + t; }).join(" ") : "") +
      (ans ? " → " + ans : "") + (x.note ? " (" + txt(x.note) + ")" : "");
  }
  function levelAny(id) { var hit = null; ((G && G.families) || []).forEach(function (f) { (f.levels || []).forEach(function (l) { if (l.id === id && !hit) hit = l; }); }); return hit; }
  function family(g, id) { return (g.families || []).filter(function (f) { return f.id === id; })[0] || null; }
  function level(g, fid, lid) { var f = family(g, fid); return f && (f.levels || []).filter(function (l) { return l.id === lid; })[0] || null; }
  function fileOf(g, lv, subj) {
    if (lv && g.files && g.files[lv._f]) return g.files[lv._f];
    return (g.files || []).filter(function (F) { return F.subject === (subj || "english"); })[0] || g;
  }
  function catNodes(g, lv, cat, all, subj) {     // the items a level offers for one list (inline, or ids into a bank, or the whole bank)
    var c = CATS.filter(function (x) { return x[0] === cat; })[0], bankKey = c[1] + "Bank", F = fileOf(g, lv, subj);
    var bank = (F.banks || {})[bankKey] || [], ix = (F.index || {})[bankKey] || {}, gix = (g.index || {})[bankKey] || {};
    if (all && bank.length) return bank;
    var out = (lv && Array.isArray(lv[cat]) ? lv[cat] : []).slice();
    var ids = lv && (lv[c[1] + "Ids"] || (cat === "vocabulary" ? lv.vocabularyIds : null));
    if (Array.isArray(ids)) ids.forEach(function (id) { var n = ix[id] || gix[id]; if (n && out.indexOf(n) === -1) out.push(n); });
    if (!out.length && !lv && bank.length) return bank;
    return out;
  }
  function recommended(lv, cat) {
    var c = CATS.filter(function (x) { return x[0] === cat; })[0];
    var r = lv && (lv[c[1] + "Recommended"] || (cat === "vocabulary" ? lv.vocabularyRecommended : null));
    if (r) return r;
    var out = [];
    (function walk(list) { (list || []).forEach(function (n) { if (n && n.id) { out.push(n.id); if (n.sub) walk(n.sub); } }); })(lv && Array.isArray(lv[cat]) ? lv[cat] : []);
    return out;
  }

  /* ------------------------------------------------------------ the blueprint itself */
  function blank() {
    return { v: 1, subject: "english", family: "", level: "", exam: "ep", school: "", track: "regular", grade: "M1", title: "", minutes: 60, count: 20,
      parts: [], mix: { cefr: {}, level: {} }, spread: { e: 30, m: 50, h: 20 }, sel: {}, custom: {}, filter: [], showAll: {},
      freeTopics: "", grammarNote: "", avoid: "", explLang: "both", variants: 1, variant: 1, starter: "", disclaimer: null, styleVariant: "" };
  }
  function partFrom(p, i) {
    return { id: p.id || "p" + (i + 1), name: lab(p) || p.name || "", nameTh: p.th || "", type: p.questionType || p.type || "", answerFormat: p.answerFormat || (p.questionType === "spr" ? "spr" : "choice"),
      count: p.count == null ? null : +p.count, minutes: p.minutes == null ? null : +p.minutes, choices: p.choices === undefined ? 4 : p.choices, media: p.media || "", route: p.route || "",
      styleOpts: styleList(p), styles: [], scoring: p.scoring ? lab(p.scoring) : "", why: why(p), confidence: p.confidence || "", note: p.note || "" };
  }
  function styleList(p) {                       // a part's styles: full objects, short ids into the guide's styleBank, or the bank's list for its type
    var bank = (G && G.styleBank) || {}, ix = (G && G.styleIx) || {}, qt = p.questionType || p.type || "";
    var list = Array.isArray(p.styles) && p.styles.length ? p.styles : (bank[qt] || []);
    return list.map(function (x) {
      if (x && typeof x === "object") return clone(x);
      var hit = (bank[qt] || []).filter(function (y) { return y.id === x; })[0] || ix[x];
      return hit ? clone(hit) : { id: String(x), en: String(x), th: "" };
    }).filter(function (x) { return x && x.id; });
  }
  function fmtName(f) { return FORMAT_N[f] || [f, f]; }
  function txt(v) { return v == null ? "" : typeof v === "string" || typeof v === "number" ? String(v) : Array.isArray(v) ? v.map(txt).join(" / ") : (A.lang === "th" && v.th ? v.th : v.en || v.th || v.text || ""); }
  function profileOf(lv) {                       // a school / programme style profile on a level (styleProfile object, or the level's own fields)
    if (!lv) return null;
    if (lv.styleProfile && typeof lv.styleProfile === "object") return Object.assign({ en: lv.en, th: lv.th, sources: lv.sources }, lv.styleProfile);
    if (lv.stemPatterns || lv.sampleItems || lv.variantOf || lv.sharedTopic) return lv;
    return null;
  }
  function fixParts(b) { (b.parts || []).forEach(function (p, i) { p.id = p.id || "p" + (i + 1); p.styles = p.styles || []; p.styleOpts = p.styleOpts || []; }); }
  function totalQ(b) { return (b.parts || []).reduce(function (t, p) { return t + (+p.count || 0); }, 0) || +b.count || 0; }
  function isEnglish(b) { return (b.subject || "english") === "english"; }
  function mixKey(b) { return isEnglish(b) ? "cefr" : "level"; }
  function mixKeys(b) { return isEnglish(b) ? CEFR : LEVELS; }
  function mixTotal(b) { var m = b.mix[mixKey(b)] || {}; return mixKeys(b).reduce(function (t, k) { return t + (+m[k] || 0); }, 0); }

  /* ------------------------------------------------------------ the prompt */
  var SHAPE = {
    "sat-rw": 'Each item: {"domain": "cs" | "ii" | "sec" | "eoi", "skill": the part\'s skill, "difficulty": "e" | "m" | "h", "passage": "25–150 words", "stem": "a full question ending with ?", "choices": [4 different choices], "answer": 0-3}. ',
    "sat-m": 'Each item is either four-choice {"format": "mcq", "domain": "alg" | "adv" | "psda" | "geo", "skill": "short skill name", "difficulty": "e" | "m" | "h", "stem": "...", "choices": [4], "answer": 0-3} or typed answer {"format": "spr", same fields, "accept": ["1/2"]} with NO choices (a number, decimal or fraction only, at most 5 characters, 6 with a minus sign). Write powers as x^2 and roots as sqrt(x). ',
    "ielts-r": 'Each item is one passage: {"title", "difficulty": 1-3, "topic": {"en", "th"}, "paragraphs": ["paragraph A", ...] (700–1,000 words in total), "groups": [{"type": the part\'s question type, "instructions": "exam-style instructions (state the word limit for completion tasks)", "wordLimit": {"words": 2} (completion only), "options": [{"key": "A", "text": "..."}] (choice and matching tasks), "questions": [{"text", "answer": "TRUE" | ["B"] | ["two words"]}]}]} with about 13 questions per passage. ',
    "toefl-r": 'Items by "task": Complete the Words {"task": "ctw", "title", "difficulty", "text": "a 40–200 word paragraph where 3–25 words are cut in half: the shown start, then the missing letters in braces, e.g. wa{ter}"}; Read in Daily Life {"task": "daily", "title", "difficulty", "text": "a notice, e-mail, menu or post of 25–250 words", "questions": [1–4 of {"text", "choices": [4], "answer": 0-3, "explanation", "theory", "translation", "wrongWhy"}]}; Read an Academic Passage {"task": "academic", "title", "difficulty", "text": "150–320 words", "questions": [3–6 like above]}. '
  };
  function m1Format(p) {
    var f = p.answerFormat || "choice";
    if (f === "fill" || f === "spr") return "fill";
    if (/^(written|short|calc|proof|essay|speaking)$/.test(f) || /^(writing|interview)/.test(p.type || "")) return "written";
    return "mcq";
  }
  function nodeLabel(n) { return lab(n) + (n.cefr ? " [" + n.cefr + "]" : n.level ? " [" + n.level + "]" : "") + " (id: " + n.id + ")"; }
  function chosenLines(b, g, cat) {             // the chosen points, grouped under their top-level heading
    var lv = g && level(g, b.family, b.level), sel = {}, lines = [];
    (b.sel[cat] || []).forEach(function (id) { sel[id] = 1; });
    var nodes = withCustom(catNodes(g || { banks: {}, index: {} }, lv, cat, (b.showAll || {})[cat], b.subject), b, cat);
    nodes.forEach(function (n) {
      var picked = [];
      (function walk(list) { (list || []).forEach(function (s) { if (sel[s.id] && !(s.sub && s.sub.length)) picked.push(s); if (s.sub) walk(s.sub); }); })(n.sub);
      if (picked.length) lines.push("- " + lab(n) + ": " + picked.map(nodeLabel).join("; "));
      else if (sel[n.id]) lines.push("- " + nodeLabel(n));
    });
    return lines;
  }
  function spreadCounts(total, pct, keys) {      // largest remainder: whole questions per level that add up to the total
    var raw = keys.map(function (k) { return { k: k, v: total * (+pct[k] || 0) / 100 }; }), out = {}, used = 0;
    raw.forEach(function (r) { out[r.k] = Math.floor(r.v); used += out[r.k]; });
    raw.sort(function (a, b) { return (b.v - Math.floor(b.v)) - (a.v - Math.floor(a.v)); }).forEach(function (r) { if (used < total && r.v > 0) { out[r.k]++; used++; } });
    return out;
  }
  function prompt(b, g) {
    var kind = kindOf(b.exam), en = isEnglish(b), lines = [], N = totalQ(b), lv = g && level(g, b.family, b.level), fam = g && family(g, b.family);
    var exName = (EXAMS.filter(function (e) { return e[0] === b.exam; })[0] || [b.exam, [b.exam, b.exam]])[1][0];
    var subj = { english: "English", math: "Mathematics", physics: "Physics" }[b.subject || "english"];
    lines.push("You are writing ORIGINAL practice material for DeepDistrict, a tutoring centre in Thailand. Write everything yourself: do not copy or paraphrase questions, passages or names from real exam papers, official guides, school papers or test-prep books, and do not use exam logos or trademarks.");
    if (b.school) lines.push("The teacher is preparing learners for " + b.school + ". Model the general style only; do NOT claim this is the school's official format or reproduce any of its papers.");
    lines.push("", "Make ONE practice pack: " + (b.title || exName) + ".");
    lines.push("Subject: " + subj + ". Test: " + exName + (fam ? " — " + lab(fam) : "") + (lv ? " · " + lab(lv) : "") + (b.grade ? ". Grade / entry level: " + b.grade : "") + (b.track ? ". Track: " + b.track : "") + ".");
    lines.push("Total time: " + (b.minutes || "as in the real test") + " minutes. Total questions: " + N + ".");
    if (b.variants > 1) lines.push("This is variant " + b.variant + " of " + b.variants + ": use different passages, contexts and numbers from the other variants, at the same level and with the same structure.");
    lines.push("Learners are Thai students. " + (en ? "English is the test language." : "Write questions in English unless the teacher asks otherwise; maths in plain text: x^2, sqrt(x), 3/4, pi."));
    lines.push("Explanations: " + { both: 'English ("en") and Thai ("th")', th: 'Thai ("th"), with key terms also in English', en: 'English ("en") only, simple wording' }[b.explLang || "both"] + ".");
    if (b.parts.length) {
      lines.push("", "PARTS — one section per part, in this order (every item names its \"section\"):");
      b.parts.forEach(function (p, i) {
        var f = kind === "m1" ? m1Format(p) : "", st = (p.styleOpts || []).filter(function (s) { return (p.styles || []).indexOf(s.id) !== -1; });
        lines.push((i + 1) + '. section "' + p.id + '" — ' + (p.name || "Part " + (i + 1)) + ": " + (p.count != null ? p.count + " question(s)" : "about " + Math.max(1, Math.round(N / b.parts.length)) + " questions") +
          (p.minutes ? ", " + p.minutes + " minutes" : "") + (p.type ? ', question type "' + p.type + '"' : "") + (p.answerFormat ? ", answer format: " + fmtName(p.answerFormat)[0].toLowerCase() : "") +
          (f === "mcq" || kind !== "m1" && p.choices ? (p.choices ? ", exactly " + p.choices + " options per question" : "") : "") + (p.route ? ', "route": "' + p.route + '"' : "") +
          (p.media ? ", needs a " + ({ passage: "reading passage", table: "data table", chart: "chart / graph", diagram: "diagram", image: "picture" }[p.media] || p.media) + " (see MEDIA)" : "") + ".");
        if (/^listening/.test(p.type)) lines.push('   Listening: write the audio script as the item\'s "passage" (the teacher reads it aloud or records it) and say so in the stem.');
        if (/^(interview|speaking)/.test(p.type) || p.answerFormat === "speaking") lines.push('   Speaking / interview: give the question the teacher asks as the stem; "model" is a good spoken answer and "rubric" the marking points.');
        if (/^det-/.test(p.type)) lines.push('   This mirrors a Duolingo-style task (' + p.type + '): write DeepDistrict\'s own version of the task, not copied content.');
        if (st.length) lines.push('   Styles — spread the questions across these and tag each item with "style": ' + st.map(function (s) { return lab(s) + ' ("' + s.id + '")' + (s.example ? " e.g. " + txt(s.example) : ""); }).join("; ") + ".");
        if (p.scoring) lines.push("   Scoring: " + p.scoring);
        if (p.note) lines.push("   Teacher's note: " + p.note);
      });
      lines.push("Sections in the pack: " + JSON.stringify(b.parts.map(function (p) { var o = { id: p.id, title: { en: p.name || "", th: p.nameTh || "" } }; if (p.minutes) o.minutes = +p.minutes; if (p.route) o.route = p.route; return o; })));
    } else lines.push("Number of " + (b.exam === "ielts-r" ? "passages" : "items") + ": " + (b.count || 10) + ".");
    var sty = styleOf(b, lv);
    if (sty && ((sty.stemPatterns || []).length || (sty.sampleItems || []).length)) {
      lines.push("", "STYLE" + (sty !== lv ? " — " + lab(sty) : "") + ": write the questions in this style so each point is asked the way this school / track asks it. These are patterns and short invented samples — do NOT copy them; write new questions.");
      (sty.stemPatterns || []).forEach(function (x) { lines.push("- pattern: " + txt(x) + (x && x.trap ? " (trap: " + txt(x.trap) + ")" : "")); });
      (sty.distractorStyles || []).forEach(function (x) { lines.push("- distractor style: " + txt(x)); });
      (sty.sharedPointExamples || []).slice(0, 8).forEach(function (x) { lines.push("- how " + (x.grammarId || x.topicId || "this point") + " is asked: " + txt(x)); });
      if (sty.sharedTopic) lines.push("- how " + (sty.sharedTopic.topicId || "the topic") + " is asked: " + txt(sty.sharedTopic.how));
      (sty.sampleItems || []).slice(0, 8).forEach(function (x) { lines.push("- sample: " + sampleText(x)); });
    }
    if (sty && (sty.disclaimer || sty.confidence)) lines.push("This style outline is " + (CONF[confKey(sty.confidence)] || CONF.suggestion)[0].toLowerCase() + ", not an official format" + (sty.disclaimer ? ": " + (sty.disclaimer.en || txt(sty.disclaimer)) : ".") );
    if (lv && lv.sprRules) lines.push("", "TYPED-ANSWER RULES: " + (lv.sprRules.en || txt(lv.sprRules)));
    var mk = mixKey(b), mix = b.mix[mk] || {};
    if (mixTotal(b) === 100) {
      var cnt = spreadCounts(N, mix, mixKeys(b));
      lines.push("", (en ? "CEFR LEVEL MIX" : "DIFFICULTY MIX") + " (of the " + N + " questions): " + mixKeys(b).filter(function (k) { return cnt[k]; }).map(function (k) { return k + " " + mix[k] + "% ≈ " + cnt[k]; }).join(", ") + ".");
      lines.push(en ? 'Tag every question with its level: "cefr": one of ' + CEFR.join(", ") + "." : 'Tag every question with "level": basic | standard | advanced | olympiad.');
    }
    var sp = b.spread || {};
    if ((+sp.e || 0) + (+sp.m || 0) + (+sp.h || 0) === 100) lines.push('Difficulty spread: easy ' + sp.e + "%, medium " + sp.m + "%, hard " + sp.h + '% ("difficulty": "e" | "m" | "h"); order easy → hard within each part.');
    var tl = chosenLines(b, g, "topics");
    if (tl.length || b.freeTopics) {
      lines.push("", 'TOPICS — use only these; tag each item with "topicId" (the id in brackets):');
      lines = lines.concat(tl);
      if (b.freeTopics) lines.push("- Also: " + b.freeTopics + ' (topicId: a short kebab-case id you choose)');
    }
    var gl = chosenLines(b, g, "grammar");
    if (gl.length || b.grammarNote) {
      lines.push("", (en ? "GRAMMAR POINTS" : "CONTENT POINTS") + ' to test, grouped — tag each item with "grammar": [the id(s) it tests]. Cover every point at least once:');
      lines = lines.concat(gl);
      if (b.grammarNote) lines.push("- Also: " + b.grammarNote);
    }
    [["vocabulary", 'VOCABULARY THEMES — tag with "vocab": [ids]:'], ["textTypes", "TEXT TYPES to use for passages and stimuli:"], ["questionTypes", "QUESTION TYPES to include:"], ["skills", "SKILLS to test:"]].forEach(function (c) {
      var x = chosenLines(b, g, c[0]);
      if (x.length) { lines.push("", c[1]); lines = lines.concat(x); }
    });
    if (b.avoid) lines.push("", "AVOID: " + b.avoid);
    lines.push("", "Reply with ONE JSON object only (no markdown fence, no comments), exactly in this format:");
    var sub = kind === "m1" ? ', "subject": "' + ({ english: "eng", math: "math", physics: "sci" }[b.subject || "english"]) + '"' : "";
    lines.push('{"format": "deepdistrict-pack", "version": 1, "exam": "' + b.exam + '"' + (b.exam === "ep" ? ', "level": "' + ((b.grade || "M1").replace(/^M([124])$/, "M$1").match(/^M[124]$/) ? b.grade : "M1") + '"' : "") +
      ', "title": {"en": "...", "th": "..."}, "minutes": ' + (+b.minutes || 30) + ', "note": {"en": "short note for teachers", "th": "..."}, "notes": {"en": "lesson notes", "th": "..."}, "sections": [...], "stimuli": [...], "media": [...], "items": [...]}');
    lines.push("");
    if (kind === "m1") {
      lines.push('Each item: {"section": "<part id>"' + sub + ', "part": the part\'s question type when it is one of ' + PARTS_EN.join(", ") + ', "difficulty": "e" | "m" | "h", "passage": "optional text", "stem": "...", "skill": {"en", "th"}, "topic": {"en", "th"}, "explanation": {"en", "th"}, ...} and by answer format:');
      lines.push('- choose an option: "choices": [exactly the part\'s number of options, 3–5, all different], "answer": index of the correct choice (0 = first). True/False/Not given parts use the three choices "True", "False", "Not Given".');
      lines.push('- fill in a word or number: "type": "fill", "accept": ["answer", "other accepted spelling"], optional "unit".');
      lines.push('- written / short / calculation / proof / essay / speaking: "type": "written", "marks": 1–20, "model": {"en", "th"} (a full model answer, with working for calculations), "rubric": {"en", "th"} (how marks are given). A teacher marks these.');
      lines.push("Error-identification stems mark the four underlined parts with [[double brackets]] and the choices repeat those parts.");
    } else lines.push(SHAPE[kind] || "");
    lines.push('Every item (and every TOEFL question) also carries: "theory": {"en", "th"} — the rule or idea behind it in 1–3 sentences; "translation": {"stem": "Thai", "passage": "Thai (if any)", "choices": ["Thai", ...]}' + (en ? "" : " (only if the item is in English)") + '; "wrongWhy": [one short reason per option, in option order, "" for the correct one]; "explanation" names choices by their words, never by letter (we shuffle the order).');
    lines.push('Tags on every item: ' + (en ? '"cefr"' : '"level"') + ', "topicId", "grammar": [ids]' + (b.sel.vocabulary && b.sel.vocabulary.length ? ', "vocab": [ids]' : "") + ', "style" (when the part lists styles).');
    lines.push("", "MEDIA — tables, charts and drawings make the pack self-contained. PREFER a table, chart or SVG diagram; use a picture only for photos or drawings a chart or SVG cannot show. Put \"media\": [ ... ] (at most 4) on an item, or on a shared stimulus that several items use.");
    lines.push('- table: {"type": "table", "caption": "Bus times", "header": ["Stop", "Time"], "rows": [["Market", "07:10"], ["School", "07:25"]]} — plain text cells, the same number of cells in every row.');
    lines.push('- chart: {"type": "chart", "chart": "bar" | "line" | "pie" | "scatter", "title": "Books read", "labels": ["Mon", "Tue"], "series": [{"name": "Class A", "values": [3, 5]}], "xAxis": "Day", "yAxis": "Books"} — one value per label; scatter values are [x, y] pairs; pie has one series.');
    lines.push('- diagram: {"type": "diagram", "alt": "what it shows, in words", "svg": "<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 300 120\'><rect x=\'10\' y=\'40\' width=\'80\' height=\'40\' fill=\'none\' stroke=\'black\'/><text x=\'50\' y=\'65\' text-anchor=\'middle\'>A</text></svg>"} — only svg, g, path, rect, circle, ellipse, line, polyline, polygon, text, tspan, defs, marker, title, desc with presentation attributes (no style, script, links, images or CSS); under 150 KB; black lines on a transparent background.');
    lines.push('- picture: {"type": "image", "file": "q3-market.png", "alt": "a busy floating market at dawn", "imagePrompt": "a detailed prompt for an image generator"} — the teacher makes and attaches the file later.');
    lines.push('A shared passage or stimulus: "stimuli": [{"id": "s1", "passage": "...", "media": [...]}] and each item that uses it says "stimulus": "s1".');
    lines.push("", 'Lesson notes ("notes") are optional: a short handout teaching what the pack tests. Use "# " for a heading, "## " for a sub-heading, "- " for bullets, "> " for a tip, **bold**, a blank line between paragraphs, and a line {{media:ID}} to place a figure from the top-level "media" list (give it an "id").');
    lines.push("Check before you answer: valid JSON; the counts per part, options per question, level mix and every listed point are met; every item has an answer (or model answer and rubric), explanation, theory, translation and wrongWhy.");
    return lines.join("\n");
  }

  /* ------------------------------------------------------------ tree of points (topics, grammar …) */
  function withCustom(nodes, b, cat) {
    var mine = (b.custom || {})[cat] || [];
    if (!mine.length) return nodes;
    var out = clone(nodes);
    var ix = {};
    (function walk(list) { list.forEach(function (n) { ix[n.id] = n; if (n.sub) walk(n.sub); }); })(out);
    mine.forEach(function (c) { var n = Object.assign({ mine: true }, c); if (c.parent && ix[c.parent]) (ix[c.parent].sub = ix[c.parent].sub || []).push(n); else out.push(n); ix[n.id] = n; });
    return out;
  }
  function leaves(n, pass) { var out = []; (function walk(x) { if (!(x.sub && x.sub.length)) { if (!pass || pass(x)) out.push(x.id); } else x.sub.forEach(walk); })(n); return out; }

  function chosen(b, g, cat) {                   // selected leaf points [{id, label}] for the coverage check
    var lv = g && level(g, b.family, b.level), sel = {}, out = [];
    (b.sel[cat] || []).forEach(function (id) { sel[id] = 1; });
    (function walk(list) { (list || []).forEach(function (n) { if (sel[n.id] && !(n.sub && n.sub.length)) out.push({ id: n.id, label: lab(n), cefr: n.cefr || n.level || "" }); if (n.sub) walk(n.sub); }); })(withCustom(catNodes(g || { banks: {}, index: {} }, lv, cat, (b.showAll || {})[cat], b.subject), b, cat));
    return out;
  }

  /* ------------------------------------------------------------ the builder UI */
  A.Blueprint = {
    load: loadGuide, starters: loadStarters, prompt: prompt, chosen: chosen, totalQ: totalQ, mixTotal: mixTotal, blank: blank, cefr: CEFR, levels: LEVELS, kindOf: kindOf, isEnglish: isEnglish, mixKey: mixKey, mixKeys: mixKeys,
    mount: function (root, onChange) {
      var b = blank(), g = { families: [], banks: {}, index: {} }, starters = [], saved = [], open = {}, q = {}, dirty = false;
      root.innerHTML = '<div class="bp"><p class="muted">' + esc(L("Loading the exam guide…", "กำลังโหลดคู่มือข้อสอบ…")) + "</p></div>";
      function changed(soft) { if (!soft) dirty = true; if (onChange) onChange(b); var pr = root.querySelector("[data-bp-total]"); if (pr) pr.textContent = totalQ(b); }
      function lvNow() { return level(g, b.family, b.level); }
      function applyLevel(force) {
        var lv = lvNow(), fam = family(g, b.family);
        if (!lv || (dirty && !force)) return;
        if (fam && fam.packExam) b.exam = fam.packExam;
        if (lv.grade) b.grade = lv.grade;
        if (lv.track) b.track = lv.track;
        if (lv.minutes) b.minutes = lv.minutes;
        b.parts = (lv.parts || []).map(partFrom);
        b.parts.forEach(function (p) { p.styles = (p.styleOpts || []).map(function (s) { return s.id; }); });
        b.mix = { cefr: Object.assign({}, lv.cefrMix || {}), level: Object.assign({}, lv.difficultyMix || lv.levelMix || {}) };
        b.filter = isEnglish(b) ? CEFR.filter(function (k) { return +(b.mix.cefr[k] || 0) > 0; }) : LEVELS.filter(function (k) { return +(b.mix.level[k] || 0) > 0; });
        var rg = lv.idRange || {}, i0 = CEFR.indexOf(rg.from), i1 = CEFR.indexOf(rg.to);
        if (isEnglish(b) && !b.filter.length && i0 !== -1 && i1 >= i0) b.filter = CEFR.slice(i0, i1 + 1);
        b.sel = {};
        CATS.forEach(function (c) { b.sel[c[0]] = recSel(c[0]); });
        if (!b.title) b.title = lab(lv);
        dirty = false;
      }
      function findNode(cat, id) { var hit = null; (function walk(list) { (list || []).forEach(function (n) { if (n.id === id) hit = n; else if (n.sub) walk(n.sub); }); })(nodes(cat)); return hit; }
      function nodes(cat) { return withCustom(catNodes(g, lvNow(), cat, (b.showAll || {})[cat], b.subject), b, cat); }
      function recSel(cat) {                       // suggested ids → the points to tick (an area id ticks its sub-points)
        var out = {};
        recommended(lvNow(), cat).forEach(function (id) {
          var n = findNode(cat, id); if (!n || !passes(n)) return;
          out[n.id] = 1;
          if (n.sub && n.sub.length) { leaves(n, passes).forEach(function (x) { out[x] = 1; }); (function walk(x) { (x.sub || []).forEach(function (c) { if (c.sub && c.sub.length) { out[c.id] = 1; walk(c); } }); })(n); }
        });
        return Object.keys(out);
      }
      function passes(n) {
        if (!n || !b.filter || !b.filter.length) return true;
        if (isEnglish(b)) return !n.cefr || b.filter.indexOf(n.cefr) !== -1;
        return !n.level || b.filter.indexOf(n.level) !== -1;
      }
      function selSet(cat) { var s = {}; (b.sel[cat] || []).forEach(function (id) { s[id] = 1; }); return s; }
      function state(n, s) { if (!(n.sub && n.sub.length)) return s[n.id] ? 1 : 0; var lf = leaves(n), k = lf.filter(function (id) { return s[id]; }).length; return k === 0 ? 0 : k === lf.length ? 1 : 0.5; }

      function rowHtml(cat, n, depth, s, rec) {
        var has = n.sub && n.sub.length, st = state(n, s), isOpen = open[cat + ":" + n.id], hint = why(n);
        var count = has ? leaves(n).length : 0;
        return '<li class="bp-node' + (passes(n) ? "" : " bp-node--out") + '" style="--d:' + depth + '"><div class="bp-row">' +
          (has ? '<button type="button" class="bp-tog" data-tog="' + esc(n.id) + '" aria-expanded="' + !!isOpen + '" aria-label="' + esc(L("Show sub-points", "แสดงหัวข้อย่อย")) + '">' + (isOpen ? "▾" : "▸") + "</button>" : '<span class="bp-tog bp-tog--x"></span>') +
          '<label><input type="checkbox" data-pick="' + esc(n.id) + '"' + (st === 1 ? " checked" : "") + (st === 0.5 ? ' data-ind="1"' : "") + "> <span>" + esc(lab(n)) + "</span></label>" +
          (n.cefr ? '<span class="bp-cefr">' + esc(n.cefr) + "</span>" : "") + (n.level ? '<span class="bp-cefr bp-cefr--lv">' + esc(L(LEVEL_N[n.level] ? LEVEL_N[n.level][0] : n.level, LEVEL_N[n.level] ? LEVEL_N[n.level][1] : n.level)) + "</span>" : "") + (n.grade ? '<span class="bp-cefr bp-cefr--lv">' + esc(n.grade) + "</span>" : "") + (typeof n.difficulty === "string" ? '<span class="bp-cefr bp-cefr--df">' + esc(L(n.difficulty, { easy: "ง่าย", medium: "กลาง", hard: "ยาก" }[n.difficulty] || n.difficulty)) + "</span>" : "") +
          (has ? '<small class="muted">' + count + "</small>" : "") + (n.mine ? '<span class="bp-mine">' + esc(L("Yours", "ของครู")) + '</span><button type="button" class="bp-x" data-unmine="' + esc(n.id) + '" aria-label="' + esc(L("Remove", "ลบ")) + '">✕</button>' : rec[n.id] ? '<span class="bp-sug">' + esc(L("Suggested", "แนะนำ")) + "</span>" + conf(n.confidence) : "") +
          '<button type="button" class="bp-add" data-addunder="' + esc(n.id) + '" title="' + esc(L("Add your own point under this one", "เพิ่มหัวข้อย่อยของครู")) + '">＋</button></div>' +
          (hint ? '<small class="bp-why">' + esc(hint) + "</small>" : "") +
          (has && isOpen ? '<ul class="bp-tree">' + n.sub.map(function (c) { return rowHtml(cat, c, depth + 1, s, rec); }).join("") + "</ul>" : "") + "</li>";
      }
      function treeHtml(cat) {
        var list = nodes(cat), s = selSet(cat), rec = {}, qq = (q[cat] || "").trim().toLowerCase();
        recommended(lvNow(), cat).forEach(function (id) { rec[id] = 1; });
        if (!list.length) return '<p class="muted bp-empty">' + esc(L("No suggestions for this level — add your own below.", "ไม่มีข้อแนะนำสำหรับระดับนี้ — เพิ่มของครูเองด้านล่าง")) + "</p>";
        if (qq) {
          var hits = [];
          (function walk(ls, path) { ls.forEach(function (n) { var t = (lab(n) + " " + (n.en || "") + " " + (n.th || "") + " " + n.id).toLowerCase(); if (t.indexOf(qq) !== -1) hits.push([n, path]); if (n.sub) walk(n.sub, path.concat(lab(n))); }); })(list, []);
          return '<ul class="bp-tree bp-tree--flat">' + hits.slice(0, 150).map(function (h) { return rowHtml(cat, Object.assign({}, h[0], { sub: null }), 0, s, rec).replace('<div class="bp-row">', '<div class="bp-row">' + (h[1].length ? '<small class="bp-path">' + esc(h[1].join(" › ")) + "</small>" : "")); }).join("") + "</ul>" +
            (hits.length > 150 ? '<p class="muted">' + esc(L("Showing 150 of " + hits.length + " — type more to narrow.", "แสดง 150 จาก " + hits.length + " — พิมพ์เพิ่มเพื่อกรอง")) + "</p>" : !hits.length ? '<p class="muted">' + esc(L("Nothing matches.", "ไม่พบ")) + "</p>" : "");
        }
        return '<ul class="bp-tree">' + list.map(function (n) { return rowHtml(cat, n, 0, s, rec); }).join("") + "</ul>";
      }
      function catHtml(c) {
        var cat = c[0], n = (b.sel[cat] || []).length;
        return '<details class="bp-cat" data-cat="' + cat + '"' + (open["@" + cat] ? " open" : "") + '><summary><b>' + esc(bil(c[2])) + '</b> <span class="bp-count" data-count="' + cat + '">' + n + " " + esc(L("chosen", "ที่เลือก")) + "</span></summary>" +
          '<div class="bp-cat__bar"><input type="search" data-q="' + cat + '" value="' + esc(q[cat] || "") + '" placeholder="' + esc(L("Search…", "ค้นหา…")) + '" aria-label="' + esc(L("Search", "ค้นหา") + " " + bil(c[2])) + '">' +
          '<button type="button" class="btn btn--sm" data-sugg="' + cat + '">' + esc(L("Select suggested for this level", "เลือกตามที่แนะนำ")) + '</button><button type="button" class="btn btn--sm" data-clear="' + cat + '">' + esc(L("Clear", "ล้าง")) + "</button>" +
          '<label class="bp-all"><input type="checkbox" data-all="' + cat + '"' + ((b.showAll || {})[cat] ? " checked" : "") + "> " + esc(L("Whole list (all levels)", "ทั้งหมด (ทุกระดับ)")) + "</label></div>" +
          '<div class="bp-treebox" data-tree="' + cat + '">' + treeHtml(cat) + "</div>" +
          '<div class="bp-addrow"><input data-new="' + cat + '" placeholder="' + esc(L("Add your own…", "เพิ่มของครู…")) + '" aria-label="' + esc(L("Add your own", "เพิ่มของครู")) + '"><select data-newlv="' + cat + '" aria-label="' + esc(L("Level", "ระดับ")) + '">' + opt([""].concat(isEnglish(b) ? CEFR : LEVELS), "") + '</select><button type="button" class="btn btn--sm" data-addnew="' + cat + '">' + esc(L("Add", "เพิ่ม")) + "</button></div></details>";
      }
      function styleHtml(lv) {
        var vs = variantsOf(lv), st = styleOf(b, lv);
        if (!vs.length && !st) return "";
        return '<div class="bp-style">' + (vs.length ? "<label>" + esc(L("School / track style", "สไตล์ของโรงเรียน / สายการเรียน")) + '<select data-f="styleVariant"><option value="">' + esc(L("— general (no school style) —", "— ทั่วไป (ไม่ระบุสไตล์) —")) + "</option>" +
          vs.map(function (v) { return '<option value="' + esc(v.id) + '"' + (v.id === b.styleVariant ? " selected" : "") + ">" + esc(lab(v)) + "</option>"; }).join("") + "</select></label>" : "") +
          (st ? '<div class="bp-style__box">' + (st !== lv ? "<b>" + esc(lab(st)) + "</b> " : "<b>" + esc(L("School / programme style", "แนวข้อสอบของโรงเรียน / โครงการ")) + "</b> ") + conf(st.confidence) +
            (st.disclaimer ? '<p class="bp-disc" role="note">' + esc(txt(st.disclaimer)) + "</p>" : "") +
            (st.variantOf ? "<p><small>" + esc(L("Style of: ", "แนวของ: ")) + esc(lab(levelAny(st.variantOf)) || st.variantOf) + "</small></p>" : "") +
            (st.basedOn ? "<p><small>" + esc(L("Based on: ", "อ้างอิงจาก: ")) + esc(lab(levelAny(st.basedOn)) || st.basedOn) + "</small></p>" : "") +
            (st.difficulty ? "<p><small>" + esc(L("Difficulty: ", "ความยาก: ")) + esc(txt(st.difficulty)) + "</small></p>" : "") +
            (st !== lv && (st.note || st.notes || st.overview) ? "<p>" + esc(txt(st.note || st.notes || st.overview)) + "</p>" : "") +
            (st.sharedTopic ? "<p><small><b>" + esc(L("How a shared topic is asked here", "เรื่องเดียวกันถามแบบนี้")) + ":</b> " + esc(st.sharedTopic.topicId || "") + " — " + esc(txt(st.sharedTopic.how)) + "</small></p>" : "") +
            ((st.sharedPointExamples || []).length ? '<p class="bp-h5">' + esc(L("How shared points are asked", "หัวข้อเดียวกันถามแบบนี้")) + '</p><ul class="bp-pat">' + st.sharedPointExamples.map(function (x) { return "<li>" + (x.grammarId || x.topicId ? "<code>" + esc(x.grammarId || x.topicId) + "</code> " : "") + esc(txt(x)) + "</li>"; }).join("") + "</ul>" : "") +
            ((st.distractorStyles || []).length ? '<p class="bp-h5">' + esc(L("Distractor styles", "ลักษณะตัวลวง")) + '</p><ul class="bp-pat">' + st.distractorStyles.map(function (x) { return "<li>" + esc(txt(x)) + "</li>"; }).join("") + "</ul>" : "") +
            ((st.stemPatterns || []).length ? '<p class="bp-h5">' + esc(L("Stem patterns", "รูปแบบคำถาม")) + '</p><ul class="bp-pat">' + st.stemPatterns.map(function (x) { return "<li>" + esc(txt(x)) + (x && x.trap ? ' <small class="muted">· ' + esc(L("trap: ", "กับดัก: ")) + esc(txt(x.trap)) + "</small>" : "") + "</li>"; }).join("") + "</ul>" : "") +
            ((st.sampleItems || []).length ? '<details><summary>' + esc(L("Sample items (DeepDistrict's own, for style only)", "ตัวอย่างข้อ (ของ DeepDistrict เพื่อดูสไตล์เท่านั้น)")) + " (" + st.sampleItems.length + ')</summary><ol class="bp-pat">' + st.sampleItems.map(function (x) { return "<li>" + esc(sampleText(x)) + "</li>"; }).join("") + "</ol></details>" : "") +
            ((st.sources || []).length && st !== lv ? '<details><summary>' + esc(L("Sources", "แหล่งข้อมูล")) + "</summary><ul>" + st.sources.map(function (x) { return "<li>" + esc(txt(x)) + " " + (x.confidence ? conf(x.confidence) : "") + (x.note ? " — " + esc(txt(x.note)) : "") + "</li>"; }).join("") + "</ul></details>" : "") + "</div>" : "") + "</div>";
      }
      function partHtml(p, i) {
        var kind = kindOf(b.exam), types = TYPES[kind] || [];
        return '<li class="bp-part" data-part="' + i + '"><div class="bp-part__grid">' +
          '<label class="bp-part__name">' + esc(L("Part name", "ชื่อตอน")) + '<input data-pf="name" value="' + esc(p.name) + '"></label>' +
          "<label>" + esc(L("Question type", "รูปแบบ")) + '<input data-pf="type" list="bp-types" value="' + esc(p.type) + '"></label>' +
          "<label>" + esc(L("Answer format", "วิธีตอบ")) + '<select data-pf="answerFormat">' + opt(FORMATS.concat(p.answerFormat && FORMATS.indexOf(p.answerFormat) === -1 ? [p.answerFormat] : []).map(function (f) { return [f, fmtName(f)]; }), p.answerFormat) + "</select></label>" +
          "<label>" + esc(L("Options", "ตัวเลือก")) + '<select data-pf="choices">' + opt([["", "—"], [3, "3"], [4, "4"], [5, "5"]], p.choices == null ? "" : p.choices) + "</select></label>" +
          "<label>" + esc(L("Questions", "จำนวนข้อ")) + '<input type="number" min="0" max="300" data-pf="count" value="' + (p.count == null ? "" : p.count) + '" placeholder="' + esc(L("not published", "ไม่เผยแพร่")) + '"></label>' +
          "<label>" + esc(L("Minutes", "นาที")) + '<input type="number" min="0" max="240" data-pf="minutes" value="' + (p.minutes == null ? "" : p.minutes) + '" placeholder="' + esc(L("not published", "ไม่เผยแพร่")) + '"></label>' +
          "<label>" + esc(L("Needs", "ต้องมี")) + '<select data-pf="media">' + opt(MEDIA, p.media) + "</select></label>" +
          (kind === "sat-m" || kind === "sat" || kind === "sat-rw" || kind === "toefl-r" ? "<label>" + esc(L("Adaptive", "ปรับระดับ")) + '<select data-pf="route">' + opt([["", "—"], ["easier", ["easier module 2", "โมดูล 2 ง่าย"]], ["harder", ["harder module 2", "โมดูล 2 ยาก"]]], p.route) + "</select></label>" : "") +
          '<button type="button" class="ibtn bp-part__x" data-delpart="' + i + '" aria-label="' + esc(L("Remove part", "ลบตอน")) + '">✕</button></div>' +
          (p.why ? '<small class="bp-why">' + esc(p.why) + " " + conf(p.confidence) + "</small>" : "") +
          ((p.styleOpts || []).length ? '<div class="bp-chips" role="group" aria-label="' + esc(L("Styles", "สไตล์")) + '">' + p.styleOpts.map(function (s) { var on = (p.styles || []).indexOf(s.id) !== -1; return '<button type="button" class="bp-chip' + (on ? " on" : "") + '" aria-pressed="' + on + '" data-style="' + esc(s.id) + '" title="' + esc((why(s) || "") + (s.example ? " · e.g. " + txt(s.example) : "")) + '">' + esc(lab(s)) + "</button>"; }).join("") + "</div>" : "") +
          '<div class="bp-part__more"><input data-pf="newstyle" placeholder="' + esc(L("+ style", "+ สไตล์")) + '" aria-label="' + esc(L("Add a style", "เพิ่มสไตล์")) + '"><input data-pf="scoring" value="' + esc(p.scoring || "") + '" placeholder="' + esc(L("Scoring (e.g. 1 mark each)", "การให้คะแนน (เช่น ข้อละ 1 คะแนน)")) + '" aria-label="' + esc(L("Scoring", "การให้คะแนน")) + '"></div></li>';
      }
      function draw() {
        var lv = lvNow(), fams = (g.families || []).filter(function (f) { return (f.subject || "english") === (b.subject || "english"); }), fam = family(g, b.family);
        var mk = mixKey(b), mix = b.mix[mk] || (b.mix[mk] = {}), tot = mixTotal(b), sugMix = lv && (isEnglish(b) ? lv.cefrMix : lv.difficultyMix || lv.levelMix);
        var sugParts = lv ? (lv.parts || []).filter(function (p) { return !b.parts.some(function (x) { return x.id === p.id; }); }) : [];
        var kind = kindOf(b.exam);
        root.innerHTML = '<div class="bp">' +
          '<div class="bp-top"><label>' + esc(L("Start from", "เริ่มจาก")) + '<select data-start><option value="">' + esc(L("— choose a starter or a saved blueprint —", "— เลือกแบบร่างตั้งต้นหรือที่บันทึกไว้ —")) + "</option>" +
          '<optgroup label="' + esc(L("Starters", "แบบร่างตั้งต้น")) + '">' + starters.map(function (s) { return '<option value="s:' + esc(s.id) + '"' + (b.starter === "s:" + s.id ? " selected" : "") + ">" + esc(lab(s)) + "</option>"; }).join("") + "</optgroup>" +
          '<optgroup label="' + esc(L("Saved", "ที่บันทึกไว้")) + '">' + saved.map(function (s) { return '<option value="b:' + esc(s.id) + '"' + (b.starter === "b:" + s.id ? " selected" : "") + ">" + esc(s.name) + (s.ownerName && A.isAdmin && A.isAdmin() ? " · " + esc(s.ownerName) : "") + "</option>"; }).join("") + "</optgroup>" +
          '<option value="blank">' + esc(L("Blank", "ว่าง")) + "</option></select></label>" +
          '<div class="bp-save"><input data-bpname placeholder="' + esc(L("Blueprint name", "ชื่อแบบร่าง")) + '" value="' + esc(b.savedName || "") + '" aria-label="' + esc(L("Blueprint name", "ชื่อแบบร่าง")) + '">' +
          '<button type="button" class="btn btn--sm" data-bpsave>' + esc(L("Save", "บันทึก")) + '</button><button type="button" class="btn btn--sm" data-bpcopy>' + esc(L("Duplicate", "ทำสำเนา")) + "</button>" +
          (b.starter && b.starter.indexOf("b:") === 0 ? '<button type="button" class="btn btn--sm btn--danger" data-bpdel>' + esc(L("Delete", "ลบ")) + "</button>" : "") + "</div></div>" +
          (b.disclaimer ? '<p class="bp-disc" role="note">' + esc(b.disclaimer.en) + " / " + esc(b.disclaimer.th) + "</p>" : "") +
          '<div class="bp-grid">' +
          "<label>" + esc(L("Subject", "วิชา")) + '<select data-f="subject">' + opt(SUBJECTS, b.subject) + "</select></label>" +
          "<label>" + esc(L("Exam family", "กลุ่มข้อสอบ")) + '<select data-f="family"><option value="">—</option>' + fams.map(function (f) { return '<option value="' + esc(f.id) + '"' + (f.id === b.family ? " selected" : "") + ">" + esc(lab(f)) + "</option>"; }).join("") + "</select></label>" +
          "<label>" + esc(L("Level / grade", "ระดับ / ชั้น")) + '<select data-f="level"><option value="">—</option>' + (fam ? (fam.levels || []).map(function (l) { return '<option value="' + esc(l.id) + '"' + (l.id === b.level ? " selected" : "") + ">" + esc(lab(l)) + "</option>"; }).join("") : "") + "</select></label>" +
          "<label>" + esc(L("Exam type (pack)", "ประเภทข้อสอบ")) + '<select data-f="exam">' + opt(EXAMS, b.exam) + "</select></label>" +
          "<label>" + esc(L("School", "โรงเรียน")) + '<input data-f="school" list="bp-schools" value="' + esc(b.school) + '" placeholder="' + esc(L("free text", "พิมพ์ได้")) + '"></label>' +
          "<label>" + esc(L("Track / programme", "สายการเรียน / โครงการ")) + '<select data-f="track">' + opt(TRACKS.concat(b.track && !TRACKS.some(function (t) { return t[0] === b.track; }) ? [[b.track, b.track]] : []), b.track) + "</select></label>" +
          "<label>" + esc(L("Grade / entry level", "ชั้น / ระดับที่สอบเข้า")) + '<select data-f="grade">' + opt(GRADES.concat(b.grade && GRADES.indexOf(b.grade) === -1 ? [b.grade] : []).map(function (x) { return [x, x || "—"]; }), b.grade) + "</select></label>" +
          '<label class="bp-wide">' + esc(L("Title", "ชื่อชุด")) + '<input data-f="title" value="' + esc(b.title) + '"></label>' +
          "<label>" + esc(L("Total minutes", "เวลารวม (นาที)")) + '<input type="number" min="0" max="240" data-f="minutes" value="' + esc(b.minutes) + '"></label></div>' +
          (lv && lv.minutes == null ? '<p class="bp-np">' + esc(L("Total time for this level is not published — set your own.", "ไม่มีการเผยแพร่เวลาของระดับนี้ — กำหนดเองได้")) + "</p>" : "") +
          (fam && fam.note && !lv ? '<p class="bp-overview">' + esc(txt(fam.note)) + "</p>" : "") +
          (lv && (lv.overview || lv.idRange || lv.sprRules) ? '<div class="bp-overview">' + (lv.overview ? "<p>" + esc(txt(lv.overview)) + " " + (lv.confidence || (profileOf(lv) || {}).confidence ? conf(lv.confidence || profileOf(lv).confidence) : "") + "</p>" : "") +
            (lv.idRange && lv.idRange.from ? "<p><small>" + esc(L("CEFR range", "ช่วง CEFR")) + ": <b>" + esc(lv.idRange.from) + "–" + esc(lv.idRange.to || "") + "</b></small></p>" : "") +
            (lv.sprRules ? "<p><small><b>" + esc(L("Typed-answer rules", "กฎการพิมพ์คำตอบ")) + ":</b> " + esc(txt(lv.sprRules)) + "</small></p>" : "") + "</div>" : "") + styleHtml(lv) +
          (lv ? '<p class="btnrow"><button type="button" class="btn btn--sm" data-apply>' + esc(L("Apply all suggestions for this level", "ใช้ข้อแนะนำทั้งหมดของระดับนี้")) + "</button>" +
            ((lv.sources || []).length ? '<details class="bp-src"><summary>' + esc(L("Sources", "แหล่งข้อมูล")) + " (" + lv.sources.length + ")</summary><ul>" + lv.sources.map(function (s) { return "<li>" + esc(lab(s)) + " " + conf(s.confidence) + (s.note ? " — " + esc(lab(s.note)) : "") + (s.checked ? ' <small class="muted">' + esc(s.checked) + "</small>" : "") + "</li>"; }).join("") + "</ul></details>" : "") + "</p>" : "") +
          '<h4 class="bp-h">' + esc(L("Parts", "ตอน")) + ' · <span data-bp-total>' + totalQ(b) + "</span> " + esc(L("questions", "ข้อ")) + "</h4>" +
          (sugParts.length ? '<div class="bp-chips">' + sugParts.map(function (p) { return '<button type="button" class="bp-chip bp-chip--sug" data-addsug="' + esc(p.id) + '" title="' + esc(why(p)) + '">＋ ' + esc(lab(p)) + " · " + (p.count != null ? p.count : esc(L("count not published", "ไม่เผยแพร่จำนวน"))) + "</button>"; }).join("") + "</div>" : "") +
          '<ol class="bp-parts">' + b.parts.map(partHtml).join("") + "</ol>" +
          '<p class="btnrow"><button type="button" class="btn btn--sm" data-addpart>＋ ' + esc(L("Add a part", "เพิ่มตอน")) + "</button>" +
          (!b.parts.length ? '<label class="bp-inline">' + esc(L("…or just a number of items", "…หรือกำหนดจำนวนข้อ")) + ' <input type="number" min="1" max="300" data-f="count" value="' + esc(b.count) + '"></label>' : "") + "</p>" +
          '<datalist id="bp-types">' + (TYPES[kind] || []).map(function (t) { return '<option value="' + esc(t) + '">'; }).join("") + '</datalist><datalist id="bp-schools">' + SCHOOLS.map(function (s) { return '<option value="' + esc(s) + '">'; }).join("") + "</datalist>" +
          '<h4 class="bp-h">' + esc(isEnglish(b) ? L("CEFR mix (%)", "สัดส่วน CEFR (%)") : L("Difficulty mix (%)", "สัดส่วนความยาก (%)")) + ' <span class="bp-total' + (tot === 100 ? " ok" : "") + '" data-mixtotal aria-live="polite">' + esc(L("total ", "รวม ")) + tot + "%" + (tot === 100 ? " ✓" : " — " + L("must be 100", "ต้องเท่ากับ 100")) + "</span></h4>" +
          '<div class="bp-mix">' + mixKeys(b).map(function (k) { var cd = isEnglish(b) && (g.cefrLevels || []).filter(function (c) { return c.id === k; })[0]; return '<label' + (cd && cd.canDo ? ' title="' + esc(txt(cd.canDo)) + '"' : "") + '><span>' + esc(isEnglish(b) ? k : L(LEVEL_N[k][0], LEVEL_N[k][1])) + '</span><input type="number" min="0" max="100" step="5" data-mix="' + esc(k) + '" value="' + (+mix[k] || 0) + '"></label>'; }).join("") + "</div>" +
          (sugMix ? '<p class="bp-sugline"><button type="button" class="btn btn--sm" data-usemix>' + esc(L("Use suggested mix", "ใช้สัดส่วนที่แนะนำ")) + "</button> <small>" + esc(Object.keys(sugMix).filter(function (k) { return sugMix[k]; }).map(function (k) { return k + " " + sugMix[k] + "%"; }).join(" · ")) + "</small> " + conf(lv.cefrConfidence || lv.mixConfidence) + (lv.cefrWhy ? ' <small class="bp-why">' + esc(lab(lv.cefrWhy)) + "</small>" : "") + "</p>" : "") +
          '<div class="bp-filter" role="group" aria-label="' + esc(L("Show points at these levels", "แสดงหัวข้อระดับ")) + '"><small>' + esc(L("Show points at:", "แสดงหัวข้อระดับ:")) + "</small>" + mixKeys(b).map(function (k) { var on = (b.filter || []).indexOf(k) !== -1; return '<button type="button" class="bp-chip' + (on ? " on" : "") + '" aria-pressed="' + on + '" data-filt="' + esc(k) + '">' + esc(isEnglish(b) ? k : L(LEVEL_N[k][0], LEVEL_N[k][1])) + "</button>"; }).join("") + "</div>" +
          '<div class="bp-cats">' + CATS.map(catHtml).join("") + "</div>" +
          '<div class="bp-grid">' +
          '<label class="bp-wide">' + esc(L("More topics (free text)", "หัวข้อเพิ่มเติม (พิมพ์เอง)")) + '<input data-f="freeTopics" value="' + esc(b.freeTopics) + '"></label>' +
          '<label class="bp-wide">' + esc(isEnglish(b) ? L("More grammar points", "ไวยากรณ์เพิ่มเติม") : L("More content points", "เนื้อหาเพิ่มเติม")) + '<input data-f="grammarNote" value="' + esc(b.grammarNote) + '"></label>' +
          "<label>" + esc(L("Explanations in", "ภาษาของคำอธิบาย")) + '<select data-f="explLang">' + opt([["both", ["Thai and English", "ไทยและอังกฤษ"]], ["th", ["Thai", "ไทย"]], ["en", ["English", "อังกฤษ"]]], b.explLang) + "</select></label>" +
          "<label>" + esc(L("Variants", "จำนวนชุด")) + '<input type="number" min="1" max="10" data-f="variants" value="' + esc(b.variants) + '"></label>' +
          (b.variants > 1 ? "<label>" + esc(L("This prompt is variant", "คำสั่งนี้คือชุดที่")) + '<input type="number" min="1" max="' + b.variants + '" data-f="variant" value="' + esc(b.variant) + '"></label>' : "") +
          '<fieldset class="bp-spread"><legend>' + esc(L("Difficulty spread (%)", "ความยากง่าย (%)")) + "</legend>" + [["e", ["easy", "ง่าย"]], ["m", ["medium", "กลาง"]], ["h", ["hard", "ยาก"]]].map(function (x) { return "<label>" + esc(bil(x[1])) + '<input type="number" min="0" max="100" step="5" data-spread="' + x[0] + '" value="' + (+b.spread[x[0]] || 0) + '"></label>'; }).join("") + "</fieldset>" +
          '<label class="bp-wide">' + esc(L("Things to avoid", "สิ่งที่ไม่ต้องการ")) + '<input data-f="avoid" value="' + esc(b.avoid) + '" placeholder="' + esc(L("e.g. no violence, no brand names, no idioms above B2", "เช่น ไม่มีความรุนแรง ไม่มีชื่อแบรนด์")) + '"></label></div></div>';
        root.querySelectorAll("[data-ind]").forEach(function (x) { x.indeterminate = true; });
        bind();
        changed(true);
      }
      function redrawTree(cat) {
        var box = root.querySelector('[data-tree="' + cat + '"]');
        if (box) { box.innerHTML = treeHtml(cat); box.querySelectorAll("[data-ind]").forEach(function (x) { x.indeterminate = true; }); }
        var c = root.querySelector('[data-count="' + cat + '"]'); if (c) c.textContent = (b.sel[cat] || []).length + " " + L("chosen", "ที่เลือก");
      }
      function bind() {
        var $ = function (s) { return root.querySelector(s); }, $$ = function (s) { return Array.prototype.slice.call(root.querySelectorAll(s)); };
        $$("[data-f]").forEach(function (el) {
          el.addEventListener("change", function () {
            var k = el.getAttribute("data-f"), v = el.type === "number" ? (el.value === "" ? "" : +el.value) : el.value;
            b[k] = v;
            if (k === "subject") { b.family = ""; b.level = ""; b.filter = []; }
            if (k === "level" || k === "family" || k === "subject") b.styleVariant = "";
            if (k === "family") { b.level = ""; var f = family(g, b.family); if (f && f.packExam) b.exam = f.packExam; if (f && (f.levels || []).length === 1) { b.level = f.levels[0].id; applyLevel(); } }
            if (k === "level") applyLevel();
            if (k === "variants") b.variant = Math.min(b.variant || 1, b.variants || 1);
            dirty = dirty || !/^(family|level|subject)$/.test(k);
            if (/^(subject|family|level|exam|variants|styleVariant)$/.test(k)) draw(); else changed();
          });
          if (el.tagName === "INPUT" && el.type !== "number") el.addEventListener("input", function () { b[el.getAttribute("data-f")] = el.value; changed(); });
        });
        var ap = $("[data-apply]"); if (ap) ap.addEventListener("click", function () { applyLevel(true); draw(); });
        $$("[data-mix]").forEach(function (el) { el.addEventListener("input", function () { b.mix[mixKey(b)][el.getAttribute("data-mix")] = +el.value || 0; var t = mixTotal(b), x = $("[data-mixtotal]"); x.textContent = L("total ", "รวม ") + t + "%" + (t === 100 ? " ✓" : " — " + L("must be 100", "ต้องเท่ากับ 100")); x.classList.toggle("ok", t === 100); changed(); }); });
        var um = $("[data-usemix]"); if (um) um.addEventListener("click", function () { var lv = lvNow(); b.mix[mixKey(b)] = Object.assign({}, isEnglish(b) ? lv.cefrMix : lv.difficultyMix || lv.levelMix); draw(); });
        $$("[data-spread]").forEach(function (el) { el.addEventListener("input", function () { b.spread[el.getAttribute("data-spread")] = +el.value || 0; changed(); }); });
        $$("[data-filt]").forEach(function (el) { el.addEventListener("click", function () { var k = el.getAttribute("data-filt"), i = b.filter.indexOf(k); if (i === -1) b.filter.push(k); else b.filter.splice(i, 1); draw(); }); });
        $$(".bp-part").forEach(function (li) {
          var p = b.parts[+li.getAttribute("data-part")];
          li.querySelectorAll("[data-pf]").forEach(function (el) {
            var k = el.getAttribute("data-pf");
            el.addEventListener(el.tagName === "SELECT" ? "change" : "input", function () {
              if (k === "newstyle") return;
              p[k] = k === "count" || k === "minutes" ? (el.value === "" ? null : +el.value) : k === "choices" ? (el.value === "" ? null : +el.value) : el.value;
              if (k === "count") { var t = $("[data-bp-total]"); if (t) t.textContent = totalQ(b); }
              changed();
            });
            if (k === "newstyle") el.addEventListener("keydown", function (e) { if (e.key !== "Enter" || !el.value.trim()) return; e.preventDefault(); var id = (el.value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "style") + "-" + Math.random().toString(36).slice(2, 5); p.styleOpts.push({ id: id || uid("s-"), en: el.value.trim(), th: "", mine: true }); p.styles.push(id); draw(); });
          });
          li.querySelectorAll("[data-style]").forEach(function (el) { el.addEventListener("click", function () { var id = el.getAttribute("data-style"), i = p.styles.indexOf(id); if (i === -1) p.styles.push(id); else p.styles.splice(i, 1); el.classList.toggle("on", i === -1); el.setAttribute("aria-pressed", i === -1); changed(); }); });
        });
        $$("[data-delpart]").forEach(function (el) { el.addEventListener("click", function () { b.parts.splice(+el.getAttribute("data-delpart"), 1); draw(); }); });
        $("[data-addpart]").addEventListener("click", function () { b.parts.push(partFrom({ id: "p" + (b.parts.length + 1) + Math.random().toString(36).slice(2, 4), en: L("Part ", "ตอนที่ ") + (b.parts.length + 1), questionType: "", count: 10, minutes: null, answerFormat: "choice" }, b.parts.length)); dirty = true; draw(); });
        $$("[data-addsug]").forEach(function (el) { el.addEventListener("click", function () { var lv = lvNow(), p = (lv.parts || []).filter(function (x) { return x.id === el.getAttribute("data-addsug"); })[0]; if (p) { var np = partFrom(p, b.parts.length); np.styles = np.styleOpts.map(function (s) { return s.id; }); b.parts.push(np); } draw(); }); });
        $$(".bp-cat").forEach(function (d) { d.addEventListener("toggle", function () { open["@" + d.getAttribute("data-cat")] = d.open; }); });
        $$("[data-q]").forEach(function (el) { el.addEventListener("input", function () { q[el.getAttribute("data-q")] = el.value; redrawTree(el.getAttribute("data-q")); }); });
        $$("[data-sugg]").forEach(function (el) { el.addEventListener("click", function () { var cat = el.getAttribute("data-sugg"); b.sel[cat] = recSel(cat); redrawTree(cat); changed(); }); });
        $$("[data-clear]").forEach(function (el) { el.addEventListener("click", function () { b.sel[el.getAttribute("data-clear")] = []; redrawTree(el.getAttribute("data-clear")); changed(); }); });
        $$("[data-all]").forEach(function (el) { el.addEventListener("change", function () { b.showAll = b.showAll || {}; b.showAll[el.getAttribute("data-all")] = el.checked; redrawTree(el.getAttribute("data-all")); changed(); }); });
        $$("[data-addnew]").forEach(function (el) { el.addEventListener("click", function () { addMine(el.getAttribute("data-addnew"), null); }); });
        $$("[data-new]").forEach(function (el) { el.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); addMine(el.getAttribute("data-new"), null); } }); });
        $$("[data-tree]").forEach(function (box) {
          var cat = box.getAttribute("data-tree");
          box.addEventListener("click", function (e) {
            var t = e.target.closest("[data-tog],[data-addunder],[data-unmine]"); if (!t) return;
            if (t.hasAttribute("data-tog")) { var k = cat + ":" + t.getAttribute("data-tog"); open[k] = !open[k]; redrawTree(cat); }
            else if (t.hasAttribute("data-addunder")) { var name = window.prompt(L("Your own point under “", "หัวข้อย่อยของครูใต้ “") + lab(findNode(cat, t.getAttribute("data-addunder"))) + "”:"); if (name && name.trim()) { open[cat + ":" + t.getAttribute("data-addunder")] = true; addMine(cat, t.getAttribute("data-addunder"), name.trim()); } }
            else { var id = t.getAttribute("data-unmine"); b.custom[cat] = (b.custom[cat] || []).filter(function (x) { return x.id !== id && x.parent !== id; }); b.sel[cat] = (b.sel[cat] || []).filter(function (x) { return x !== id; }); redrawTree(cat); changed(); }
          });
          box.addEventListener("change", function (e) {
            var el = e.target.closest("[data-pick]"); if (!el) return;
            var n = findNode(cat, el.getAttribute("data-pick")); if (!n) return;
            var s = selSet(cat), on = state(n, s) !== 1, ids = [n.id].concat(n.sub && n.sub.length ? leaves(n, passes) : []);
            if (n.sub) (function walk(x) { (x.sub || []).forEach(function (c) { if (c.sub && c.sub.length) { ids.push(c.id); walk(c); } }); })(n);
            ids.forEach(function (id) { if (on) s[id] = 1; else delete s[id]; });
            b.sel[cat] = Object.keys(s);
            redrawTree(cat); changed();
          });
        });
        $("[data-start]").addEventListener("change", function (e) {
          var v = e.target.value; if (!v) return;
          if (dirty && !confirm(L("Replace the current blueprint?", "แทนที่แบบร่างปัจจุบัน?"))) { e.target.value = b.starter || ""; return; }
          if (v === "blank") { b = blank(); }
          else if (v.indexOf("s:") === 0) { var s = starters.filter(function (x) { return "s:" + x.id === v; })[0]; b = Object.assign(blank(), clone(s.data)); b.disclaimer = s.disclaimer || null; b.savedName = ""; }
          else { var x = saved.filter(function (y) { return "b:" + y.id === v; })[0]; b = Object.assign(blank(), clone(x.data)); b.savedName = x.name; }
          b.starter = v === "blank" ? "" : v; fixParts(b); dirty = false; draw();
        });
        function save(name) {
          return A.api("POST", "exam/blueprints", { name: name, data: Object.assign(clone(b), { starter: "", savedName: "" }) }).then(function (r) { saved = r.items || saved; b.savedName = r.item.name; b.starter = "b:" + r.item.id; A.toast(L("Blueprint saved", "บันทึกแบบร่างแล้ว")); dirty = false; draw(); }).catch(function (e) { A.toast(e.message, "err"); });
        }
        $("[data-bpsave]").addEventListener("click", function () {
          var n = $("[data-bpname]").value.trim(); if (!n) { $("[data-bpname]").focus(); A.toast(L("Type a name first", "ใส่ชื่อก่อน"), "err"); return; }
          if (saved.some(function (s) { return s.name.toLowerCase() === n.toLowerCase(); }) && b.savedName !== n && !confirm(L("Replace the saved blueprint “" + n + "”?", "แทนที่แบบร่าง “" + n + "”?"))) return;
          save(n);
        });
        $("[data-bpcopy]").addEventListener("click", function () { var n = window.prompt(L("Name for the copy:", "ชื่อสำเนา:"), ($("[data-bpname]").value || b.title || "Blueprint") + L(" (copy)", " (สำเนา)")); if (n && n.trim()) save(n.trim()); });
        var del = $("[data-bpdel]"); if (del) del.addEventListener("click", function () {
          if (!confirm(L("Delete this saved blueprint?", "ลบแบบร่างนี้?"))) return;
          A.api("POST", "exam/blueprints", { delete: b.starter.slice(2) }).then(function (r) { saved = r.items || []; b.starter = ""; b.savedName = ""; A.toast(L("Deleted", "ลบแล้ว")); draw(); }).catch(function (e) { A.toast(e.message, "err"); });
        });
      }
      function addMine(cat, parent, name) {
        var inp = root.querySelector('[data-new="' + cat + '"]'), lv = root.querySelector('[data-newlv="' + cat + '"]');
        name = name || (inp && inp.value.trim()); if (!name) return;
        var id = "my-" + (name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "point") + "-" + Math.random().toString(36).slice(2, 5);
        var x = { id: id, en: name, th: "", parent: parent || null }, l = lv && lv.value;
        if (l) { if (isEnglish(b)) x.cefr = l; else x.level = l; }
        (b.custom[cat] = b.custom[cat] || []).push(x);
        (b.sel[cat] = b.sel[cat] || []).push(id);
        if (inp && !parent) inp.value = "";
        redrawTree(cat); changed();
      }
      Promise.all([loadGuide(), loadStarters(), A.api("GET", "exam/blueprints").catch(function () { return { items: [] }; })]).then(function (r) {
        g = r[0]; starters = r[1].items || []; saved = r[2].items || [];
        draw();
      });
      return { get: function () { return b; }, guide: function () { return g; }, prompt: function () { return prompt(b, g); },
        set: function (x) { b = Object.assign(blank(), clone(x)); fixParts(b); draw(); } };
    }
  };
})();
