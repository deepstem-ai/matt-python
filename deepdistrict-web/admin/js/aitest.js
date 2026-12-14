/* ==========================================================================
   DeepDistrict back office — "Make a test with AI" (one page, three steps).
   1 Choose — start from a ready-made test (school subjects, O-NET, school entrance, TCAS, SAT, IELTS, TOEFL,
     Cambridge, IGCSE, olympiads …) or from scratch; ✨ Auto fills every menu and the teacher adds or removes:
     subjects, levels, topics (a searchable tree for the chosen levels), parts (format, count, minutes, style),
     what to measure, question style, difficulty, target schools and tracks, time, languages and extras.
   2 Summary + prompt to copy into Claude (or another AI) outside the app; it asks for one .json pack file.
   3 Import that file: checked on the server first (nothing saved), then imported as "review".
   Menus come from admin/data/aitest-catalog.json (loaded when the page opens). The older detailed builder
   (blueprint.js) stays under "Advanced".
   ========================================================================== */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc;
  function T(x) { return !x ? "" : Array.isArray(x) ? L(x[0], x[1]) : typeof x === "object" ? (A.lang === "th" && x.th ? x.th : x.en || x.th || "") : String(x); }
  function EN(x) { return !x ? "" : Array.isArray(x) ? x[0] : typeof x === "object" ? x.en || x.th || "" : String(x); }

  /* ------------------------------------------------------------ fixed menus */
  var LEVELS = [["P1", ["P.1", "ป.1"]], ["P2", ["P.2", "ป.2"]], ["P3", ["P.3", "ป.3"]], ["P4", ["P.4", "ป.4"]], ["P5", ["P.5", "ป.5"]], ["P6", ["P.6", "ป.6"]],
    ["M1", ["M.1", "ม.1"]], ["M2", ["M.2", "ม.2"]], ["M3", ["M.3", "ม.3"]], ["M4", ["M.4", "ม.4"]], ["M5", ["M.5", "ม.5"]], ["M6", ["M.6", "ม.6"]], ["UNI", ["University / adult", "มหาวิทยาลัย / ผู้ใหญ่"]]];
  var LV_GROUPS = [[["Lower primary", "ประถมต้น"], ["P1", "P2", "P3"]], [["Upper primary", "ประถมปลาย"], ["P4", "P5", "P6"]], [["Lower secondary", "ม.ต้น"], ["M1", "M2", "M3"]], [["Upper secondary", "ม.ปลาย"], ["M4", "M5", "M6"]]];
  var GROUPS = [["all", ["All", "ทั้งหมด"]], ["school", ["In school", "ในโรงเรียน"]], ["entrance", ["School entrance", "สอบเข้า"]], ["tcas", ["TCAS", "TCAS"]],
    ["english", ["English tests", "ข้อสอบภาษาอังกฤษ"]], ["intl", ["International", "ต่างประเทศ"]], ["comp", ["Competitions", "แข่งขัน"]]];
  var TRACKS = [["regular", ["Regular", "ห้องปกติ"]], ["ep", ["EP", "EP"]], ["mep", ["MEP", "MEP"]], ["iep", ["IEP", "IEP"]], ["gifted-sci", ["Gifted science", "Gifted วิทย์"]],
    ["gifted-math", ["Gifted maths", "Gifted คณิต"]], ["gifted-eng", ["Gifted English", "Gifted อังกฤษ"]], ["sci-math", ["Science–maths", "วิทย์–คณิต"]], ["robotics", ["Robotics / engineering / computing", "หุ่นยนต์ / วิศวะ / คอม"]],
    ["arts-lang", ["Arts–languages", "ศิลป์–ภาษา"]], ["intl", ["International", "นานาชาติ"]], ["sport", ["Sport", "กีฬา"]]];
  var MEASURE = [["recall", ["Knowledge / recall", "ความรู้ความจำ"]], ["understand", ["Understanding", "ความเข้าใจ"]], ["apply", ["Applying", "การนำไปใช้"]], ["analyse", ["Analysing", "การวิเคราะห์"]],
    ["evaluate", ["Evaluating / judging", "การประเมินค่า"]], ["create", ["Creating", "การคิดสร้างสรรค์"]], ["calc", ["Calculation", "การคิดคำนวณ"]], ["problem", ["Problem solving", "การแก้โจทย์ปัญหา"]],
    ["read", ["Reading & interpretation", "การอ่านจับใจความ / ตีความ"]], ["reason", ["Reasoning", "การใช้เหตุผล"]], ["inquiry", ["Experiments & inquiry", "การทดลองและสืบเสาะ"]],
    ["communicate", ["Communication", "การสื่อสาร"]], ["listen", ["Listening", "การฟัง"]]];
  var QSTYLE = [["direct", ["Short, direct questions", "คำถามตรง สั้น กระชับ"]], ["real", ["Real-life situations", "สถานการณ์ในชีวิตจริง"]], ["passage", ["Read a passage first", "อ่านบทความก่อนตอบ"]],
    ["visual", ["Tables, graphs & diagrams", "ตาราง กราฟ แผนภาพ"]], ["dialogue", ["Dialogues", "บทสนทนา"]], ["error", ["Find the error", "หาข้อผิด"]], ["cloze", ["Gap-fill in a passage (cloze)", "เติมคำในบทความ"]],
    ["order", ["Put in order", "เรียงลำดับ"]], ["compare", ["Compare / classify", "เปรียบเทียบ / จำแนก"]], ["experiment", ["Experiments", "การทดลอง"]], ["multistep", ["Multi-step problems", "โจทย์หลายขั้นตอน"]],
    ["shared", ["Sets sharing one stimulus", "ชุดโจทย์ใช้ข้อมูลร่วมกัน"]], ["olympiad", ["Competition / olympiad style", "แนวแข่งขัน / โอลิมปิก"]], ["listening", ["Listening (audio script)", "การฟัง (บทพูด)"]]];
  var FORMATS = [["mcq4", ["Multiple choice · 4", "ปรนัย 4 ตัวเลือก"]], ["mcq5", ["Multiple choice · 5", "ปรนัย 5 ตัวเลือก"]], ["mcq3", ["Multiple choice · 3", "ปรนัย 3 ตัวเลือก"]],
    ["tf", ["True / False / Not given", "ถูก / ผิด / ไม่ระบุ"]], ["fill", ["Fill in a word / number", "เติมคำ / ตัวเลข"]], ["match", ["Matching", "จับคู่"]], ["order", ["Ordering", "เรียงลำดับ"]],
    ["short", ["Short written answer", "เขียนตอบสั้น"]], ["calc", ["Show working", "แสดงวิธีทำ"]], ["essay", ["Essay / long writing", "เรียงความ / เขียนยาว"]], ["speak", ["Speaking (teacher-marked)", "พูด (ครูให้คะแนน)"]]];
  var DIFF = [["easy", ["Mostly easy", "ง่ายเป็นส่วนใหญ่"], [60, 30, 10]], ["balanced", ["Balanced", "สมดุล"], [30, 50, 20]], ["hard", ["Mostly hard", "ยากเป็นส่วนใหญ่"], [10, 40, 50]], ["comp", ["Competition", "แข่งขัน"], [0, 30, 70]]];
  var QLANG = [["auto", ["Usual for the subject", "ตามปกติของวิชา"]], ["th", ["Thai", "ไทย"]], ["en", ["English", "อังกฤษ"]], ["both", ["Thai + English", "สองภาษา"]]];
  var EXPL = [["both", ["Thai + English", "ไทย + อังกฤษ"]], ["th", ["Thai", "ไทย"]], ["en", ["English", "อังกฤษ"]]];
  var EXTRAS = [["theory", ["Short theory for each question", "ทฤษฎีสั้น ๆ ทุกข้อ"]], ["wrong", ["Why each wrong choice is wrong", "เหตุผลที่ตัวเลือกผิด"]], ["translate", ["Thai translation of questions", "คำแปลไทยของโจทย์"]],
    ["notes", ["Lesson notes to read before the test", "สรุปเนื้อหาก่อนสอบ"]], ["media", ["Tables / charts / diagrams where useful", "ตาราง / กราฟ / แผนภาพ เมื่อเหมาะสม"]]];
  var CONF = { official: ["Official structure", "โครงสร้างทางการ"], reported: ["Widely reported", "ข้อมูลที่รายงานทั่วไป"], suggestion: ["DeepDistrict suggestion", "ข้อแนะนำของ DeepDistrict"] };

  function name(list, id) { var x = list.filter(function (o) { return o[0] === id; })[0]; return x ? T(x[1]) : id || ""; }
  function enName(list, id) { var x = list.filter(function (o) { return o[0] === id; })[0]; return x ? x[1][0] : id || ""; }
  function uniq(a) { var s = {}, out = []; a.forEach(function (x) { if (x != null && x !== "" && !s[x]) { s[x] = 1; out.push(x); } }); return out; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ------------------------------------------------------------ the catalogue */
  var CAT = null, catP = null;
  function loadCat() {
    if (catP) return catP;
    catP = fetch("data/aitest-catalog.json", { credentials: "same-origin" }).then(function (r) { if (!r.ok) throw new Error("catalogue " + r.status); return r.json(); }).then(function (d) {
      var c = { subjects: d.subjects || [], presets: d.presets || [], schools: d.schools || [], sub: {}, node: {}, parent: {}, preset: {}, school: {} };
      c.subjects.forEach(function (s) {
        c.sub[s.id] = s;
        (function walk(list, par) { (list || []).forEach(function (n) { c.node[n.id] = n; c.parent[n.id] = par; n._s = s.id; if (n.sub && n.sub.length) walk(n.sub, n.id); }); })(s.topics, null);
      });
      c.presets.forEach(function (p) { c.preset[p.id] = p; });
      c.schools.forEach(function (s) { c.school[s.id] = s; });
      CAT = c; return c;
    });
    catP.catch(function () { catP = null; });
    return catP;
  }
  function isLeaf(n) { return !(n.sub && n.sub.length); }
  function lvOk(n, lv) { return !lv.length || !n.lv || !n.lv.length || n.lv.some(function (x) { return lv.indexOf(x) !== -1; }); }
  function leavesOf(n, lv) { var out = []; (function walk(x) { if (!lvOk(x, lv)) return; if (isLeaf(x)) out.push(x.id); else x.sub.forEach(walk); })(n); return out; }
  function subjLeaves(sid, lv) { var s = CAT.sub[sid]; return s ? [].concat.apply([], (s.topics || []).map(function (n) { return leavesOf(n, lv); })) : []; }
  function expand(ids) { var out = []; (ids || []).forEach(function (id) { var n = CAT.node[id]; if (n) out = out.concat(leavesOf(n, [])); }); return uniq(out); }

  /* ------------------------------------------------------------ state (a draft is kept in this browser) */
  var KEY = "ddAiTestDraft2";
  function blank() {
    return { v: 2, preset: "", subjects: [], levels: [], topics: [], topicsOther: "", parts: [], measure: [], measureOther: "", qstyle: [], qstyleOther: "",
      diff: "balanced", schools: [], schoolsOther: "", tracks: [], purpose: "", title: "", minutes: 0, qlang: "auto", expl: "both",
      extras: ["theory", "wrong", "translate", "media"], note: "", advanced: false };
  }
  function load() { try { var x = JSON.parse(localStorage.getItem(KEY) || "null"); if (x && x.v === 2) return Object.assign(blank(), x); } catch (e) { /* no storage */ } return blank(); }
  function save(b) { try { localStorage.setItem(KEY, JSON.stringify(b)); } catch (e) { /* no storage */ } }
  function total(b) { return b.parts.reduce(function (t, p) { return t + (+p.count || 0); }, 0); }
  function partMinutes(b) { return b.parts.reduce(function (t, p) { return t + (+p.minutes || 0); }, 0); }
  function minutes(b) { return +b.minutes || partMinutes(b) || Math.max(10, Math.round(total(b) * 1.5)); }
  function subjName(id, en) { var s = CAT && CAT.sub[id]; return s ? (en ? s.en : T(s)) : id; }
  function codeOf(id) { var s = CAT && CAT.sub[id]; return s ? s.code : "eng"; }
  function qlang(b) {
    if (b.qlang !== "auto") return b.qlang;
    var p = CAT && CAT.preset[b.preset];
    if (p && p.qlang) return p.qlang;
    if (b.subjects.length && b.subjects.every(function (s) { return s === "eng"; })) return "en";
    if (b.tracks.some(function (t) { return /^(ep|mep|iep|intl)$/.test(t); })) return "en";
    return "th";
  }

  /* ------------------------------------------------------------ ✨ automatic choices (the teacher adds or removes after) */
  /* ✨ Auto ticks the ordinary syllabus for the levels; special branches (competitions, other countries' syllabuses,
     aptitude, exam question types) are left for the teacher or a ready-made test to tick. */
  var SPECIAL = /competition|olympiad|international|igcse|a level|ib |sat\b|ssat|isee|aptitude|exam question|exam task|problem solving process/i;
  function autoTopics(b) {
    var out = [];
    b.subjects.forEach(function (sid) { var s = CAT.sub[sid]; (s ? s.topics || [] : []).forEach(function (n) { if (!SPECIAL.test(n.en || "")) out = out.concat(leavesOf(n, b.levels)); }); });
    return uniq(out);
  }
  function autoParts(b) {
    var n = b.subjects.length || 1, each = Math.max(5, Math.round(30 / n)), out = [];
    b.subjects.forEach(function (s) {
      var code = codeOf(s), nm = CAT.sub[s];
      if (code === "math" || code === "sci") {
        out.push({ en: nm.en + " — multiple choice", th: nm.th + " — ปรนัย", subject: s, format: "mcq4", count: Math.round(each * 0.75), minutes: Math.round(each * 0.75 * 1.6), qstyle: [], measure: [] });
        out.push({ en: nm.en + " — fill in the answer", th: nm.th + " — เติมคำตอบ", subject: s, format: "fill", count: each - Math.round(each * 0.75), minutes: (each - Math.round(each * 0.75)) * 2, qstyle: [], measure: [] });
      } else out.push({ en: nm.en, th: nm.th, subject: s, format: "mcq4", count: each, minutes: Math.round(each * 1.3), qstyle: [], measure: [] });
    });
    return out;
  }
  function autoMeasure(b) {
    var hi = b.levels.some(function (l) { return /^(M4|M5|M6|UNI)$/.test(l); }), lo = b.levels.every(function (l) { return /^P/.test(l); }) && b.levels.length;
    var out = lo ? ["recall", "understand", "apply"] : ["understand", "apply", "analyse"];
    if (hi) out.push("evaluate");
    if (b.subjects.some(function (s) { return codeOf(s) === "math"; })) out.push("calc", "problem");
    if (b.subjects.some(function (s) { return codeOf(s) === "sci"; })) out.push("inquiry");
    if (b.subjects.some(function (s) { return /^(eng|thai|social)$/.test(codeOf(s)); })) out.push("read");
    if (b.diff === "comp") out.push("reason", "problem");
    return uniq(out);
  }
  function autoStyle(b) {
    var out = ["direct", "real"];
    b.subjects.forEach(function (s) {
      var c = codeOf(s);
      if (c === "eng") out.push("passage", "dialogue", "cloze", "error");
      if (c === "thai" || c === "social") out.push("passage");
      if (c === "math") out.push("visual", "multistep");
      if (c === "sci") out.push("visual", "experiment");
      if (c === "comp" || c === "apt") out.push("visual");
    });
    return uniq(out);
  }
  function applyPreset(b, p) {
    var keep = { qlang: "auto", expl: b.expl, extras: b.extras, advanced: false };
    var n = Object.assign(blank(), keep);
    n.preset = p.id; n.title = T(p);
    n.subjects = uniq((p.subjects || []).filter(function (s) { return CAT.sub[s]; }));
    n.levels = (p.levels || []).slice();
    n.parts = (p.parts || []).map(function (x) { return { en: x.en || "", th: x.th || "", subject: x.subject || n.subjects[0] || "", format: x.format || "mcq4", count: +x.count || 0, minutes: +x.minutes || 0,
      qstyle: (x.qstyle || []).slice(), measure: (x.measure || []).slice(), topics: (x.topics || []).slice(), note: x.note || null }; });
    var t = expand(p.topics);
    n.topics = t.length ? t : autoTopics(n);
    n.measure = (p.measure || []).length ? p.measure.slice() : autoMeasure(n);
    n.qstyle = (p.qstyle || []).length ? p.qstyle.slice() : autoStyle(n);
    n.diff = p.diff || "balanced";
    n.minutes = +p.minutes || 0;
    n.schools = (p.schools || []).filter(function (s) { return CAT.school[s]; });
    if (!n.parts.length) n.parts = autoParts(n);
    return n;
  }
  function autoAll(b) {
    if (!b.topics.length) b.topics = autoTopics(b);
    if (!b.parts.length) b.parts = autoParts(b);
    if (!b.measure.length) b.measure = autoMeasure(b);
    if (!b.qstyle.length) b.qstyle = autoStyle(b);
  }

  /* ------------------------------------------------------------ topic text (compact: a whole branch becomes one line) */
  function topicLines(b, en) {
    var sel = {}, lines = [];
    b.topics.forEach(function (id) { sel[id] = 1; });
    b.subjects.forEach(function (sid) {
      var s = CAT.sub[sid]; if (!s) return;
      var parts = [];
      (function walk(list, depth) {
        (list || []).forEach(function (n) {
          if (!lvOk(n, b.levels)) return;
          var lv = leavesOf(n, b.levels); if (!lv.length) return;
          var on = lv.filter(function (id) { return sel[id]; });
          if (!on.length) return;
          if (on.length === lv.length || isLeaf(n)) { parts.push((en ? n.en : T(n)) + (isLeaf(n) ? "" : en ? " (all)" : L(" (all)", " (ทั้งหมด)"))); return; }
          walk(n.sub, depth + 1);
        });
      })(s.topics, 0);
      if (parts.length) lines.push([en ? s.en : T(s), parts]);
    });
    return lines;
  }
  function countSel(b, sid) { var all = subjLeaves(sid, b.levels), sel = {}; b.topics.forEach(function (id) { sel[id] = 1; }); return [all.filter(function (id) { return sel[id]; }).length, all.length]; }

  /* ------------------------------------------------------------ the prompt */
  var RULE = {
    mcq4: '"choices": [4 different options], "answer": index of the correct one (0 = first).',
    mcq5: '"choices": [5 different options], "answer": index (0 = first).',
    mcq3: '"choices": [3 different options], "answer": index (0 = first).',
    tf: 'a statement to judge; "choices": [TF], "answer": index.',
    fill: '"type": "fill", "accept": ["the answer", "other accepted forms"], optional "unit". One word or one number.',
    match: 'write each pair to match as ONE multiple-choice question with 4 options ("choices", "answer").',
    order: 'list the jumbled parts in the stem as (1) (2) (3) (4); the 4 options are different orders such as "2-4-1-3"; "answer": index.',
    short: '"type": "written", "answerFormat": "short", "marks": 1–5, "model": {"en", "th"} full model answer, "rubric": {"en", "th"}.',
    calc: '"type": "written", "answerFormat": "calc", "marks": 2–10, "model": worked solution step by step, "rubric": marks per step.',
    essay: '"type": "written", "answerFormat": "essay", "marks": 5–20, "model": a model answer, "rubric": criteria and marks.',
    speak: '"type": "written", "answerFormat": "speaking", "marks": 1–10, "stem": what the teacher asks, "model": a good spoken answer, "rubric": marking points.'
  };
  function prompt(b) {
    var lang = qlang(b), N = total(b), d = (DIFF.filter(function (x) { return x[0] === b.diff; })[0] || DIFF[1])[2], p = CAT.preset[b.preset];
    var lines = [];
    lines.push("You are writing ORIGINAL test material for DeepDistrict, a tutoring centre in Thailand. Write everything yourself: do not copy or paraphrase questions, passages or names from real exam papers, school papers or books, and do not use exam logos or trademarks.");
    lines.push("", "MAKE ONE TEST:");
    if (p) lines.push("- Modelled on: " + p.en + (p.about ? " — " + EN(p.about) : "") + " (copy the structure and level only, never real questions).");
    if (b.purpose.trim()) lines.push("- Purpose: " + b.purpose.trim());
    lines.push("- Subject(s): " + b.subjects.map(function (s) { return subjName(s, true); }).join(", "));
    lines.push("- Level(s): " + b.levels.map(function (l) { return enName(LEVELS, l); }).join(", ") + (b.tracks.length ? " · track(s): " + b.tracks.map(function (t) { return enName(TRACKS, t); }).join(", ") : ""));
    var sch = b.schools.map(function (id) { var s = CAT.school[id]; return s ? s.en + (s.style ? " (" + EN(s.style) + ")" : "") : id; }).concat(b.schoolsOther.trim() ? [b.schoolsOther.trim()] : []);
    if (sch.length) lines.push("- Target school(s): " + sch.join("; ") + " — model the general style and level only; never claim it is a school's official format and never reproduce its papers.");
    if (b.title.trim()) lines.push("- Title: " + b.title.trim());
    lines.push("- Total: " + N + " questions in " + minutes(b) + " minutes.");
    var ms = b.measure.map(function (x) { return enName(MEASURE, x); }).concat(b.measureOther.trim() ? [b.measureOther.trim()] : []);
    if (ms.length) lines.push("- What to measure (spread across these): " + ms.join("; "));
    var qs = b.qstyle.map(function (x) { return enName(QSTYLE, x); }).concat(b.qstyleOther.trim() ? [b.qstyleOther.trim()] : []);
    if (qs.length) lines.push("- Question styles: " + qs.join("; "));
    lines.push("- Difficulty: easy " + d[0] + "%, medium " + d[1] + "%, hard " + d[2] + '% — tag each item "difficulty": "e" | "m" | "h"; order easy → hard within each part.');
    lines.push("- Language of the questions: " + { en: "English", th: "Thai", both: "Thai, with key terms also in English" }[lang] + '. Tag each item "lang": "' + (lang === "en" ? "en" : "th") + '".');
    lines.push("- Explanations: " + { both: 'English ("en") and Thai ("th")', th: 'Thai ("th"), key terms also in English', en: 'English ("en") only, simple wording' }[b.expl] + ".");
    if (b.note.trim()) lines.push("- Teacher's note: " + b.note.trim());
    var tl = topicLines(b, true);
    lines.push("", "CONTENT — use only these points, cover each at least once and spread the questions evenly; tag each item \"topic\": {\"en\", \"th\"} with the point it tests:");
    if (tl.length) tl.forEach(function (x) { lines.push("- " + x[0] + ": " + x[1].join("; ")); });
    else lines.push("- the usual content of these levels");
    if (b.topicsOther.trim()) lines.push("- Also: " + b.topicsOther.trim());

    lines.push("", "PARTS — one section per part, in this order; every item names its \"section\":");
    b.parts.forEach(function (x, i) {
      var st = (x.qstyle || []).map(function (q) { return enName(QSTYLE, q); }), me = (x.measure || []).map(function (q) { return enName(MEASURE, q); });
      var tp = expand(x.topics || []).map(function (id) { return CAT.node[id] && CAT.node[id].en; }).filter(Boolean);
      lines.push((i + 1) + '. section "p' + (i + 1) + '" — ' + (x.en || x.th || "Part " + (i + 1)) + " · subject " + subjName(x.subject, true) + ' ("subject": "' + codeOf(x.subject) + '") · ' +
        x.count + " question(s) · " + enName(FORMATS, x.format) + (x.minutes ? " · " + x.minutes + " min" : "") + (st.length ? " · style: " + st.join(", ") : "") + (me.length ? " · measures: " + me.join(", ") : "") + ".");
      if (x.note && EN(x.note)) lines.push("   " + EN(x.note));
      if (tp.length) lines.push("   Content for this part: " + tp.slice(0, 40).join("; "));
      if (x.format === "speak" || (x.qstyle || []).indexOf("listening") !== -1) lines.push('   Listening / speaking: put the audio script in "passage" (the teacher reads it aloud or records it) and say so in the stem.');
    });
    lines.push("Sections in the pack: " + JSON.stringify(b.parts.map(function (x, i) { var o = { id: "p" + (i + 1), title: { en: x.en || "", th: x.th || "" } }; if (+x.minutes) o.minutes = +x.minutes; return o; })));

    lines.push("", "HOW EACH ANSWER FORMAT IS WRITTEN:");
    var tf = lang === "en" ? '"True", "False", "Not Given"' : '"ถูก", "ผิด", "ไม่ระบุ"';
    uniq(b.parts.map(function (x) { return x.format; })).forEach(function (f) { lines.push("- " + enName(FORMATS, f) + ": " + RULE[f].replace("TF", tf)); });
    lines.push('Every item: {"section": "<part id>", "subject": "<the part\'s subject code>", "difficulty": "e" | "m" | "h", "lang": "' + (lang === "en" ? "en" : "th") + '", "passage": "optional text the question uses", "stem": "the question", ' +
      '"topic": {"en", "th"}, "skill": {"en", "th"} (what it measures), "explanation": {"en", "th"} (why the answer is right — name choices by their words, never by letter: options are shuffled)' +
      (b.extras.indexOf("theory") !== -1 ? ', "theory": {"en", "th"} (the rule or idea in 1–3 sentences)' : "") +
      (b.extras.indexOf("wrong") !== -1 ? ', "wrongWhy": ["why option 1 is wrong", …] (one per option, "" for the correct one)' : "") +
      (b.extras.indexOf("translate") !== -1 && lang !== "th" ? ', "translation": {"stem": "Thai", "passage": "Thai (if any)", "choices": ["Thai", …]}' : "") + "}.");
    lines.push("Maths and science in plain text: x^2, sqrt(x), 3/4, pi, H2O, m/s^2.");
    lines.push('A shared passage, table or chart for several items: "stimuli": [{"id": "s1", "passage": "...", "media": [...]}] and each item says "stimulus": "s1".');
    if (b.extras.indexOf("media") !== -1) {
      lines.push("", "TABLES, CHARTS AND DIAGRAMS — prefer these over pictures; \"media\": [ ... ] (at most 4) on an item or a stimulus:");
      lines.push('- table: {"type": "table", "caption": "...", "header": ["A", "B"], "rows": [["1", "2"]]}');
      lines.push('- chart: {"type": "chart", "chart": "bar" | "line" | "pie" | "scatter", "title": "...", "labels": ["Mon", "Tue"], "series": [{"name": "...", "values": [3, 5]}], "xAxis": "...", "yAxis": "..."}');
      lines.push('- diagram: {"type": "diagram", "alt": "what it shows", "svg": "<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 300 120\'>…</svg>"} — simple shapes, lines and text only.');
      lines.push('- picture (only when nothing else works): {"type": "image", "file": "q3.png", "alt": "...", "imagePrompt": "a prompt for an image generator"} — the teacher adds the file later.');
    }
    if (b.extras.indexOf("notes") !== -1) lines.push("", 'LESSON NOTES: "notes": {"en", "th"} — a short handout teaching what the test covers ("# " headings, "- " bullets, "> " tips, **bold**).');
    lines.push("", "REPLY FORMAT — one JSON object, exactly this shape:");
    lines.push('{"format": "deepdistrict-pack", "version": 1, "exam": "custom", "title": {"en": "...", "th": "..."}, "minutes": ' + minutes(b) +
      ', "note": {"en": "short note for teachers", "th": "..."}' + (b.extras.indexOf("notes") !== -1 ? ', "notes": {"en": "...", "th": "..."}' : "") + ', "sections": [...], "stimuli": [...], "items": [...]}');
    lines.push("", "Check before you answer: valid JSON; exactly " + N + " items with the counts per part above; every item has its answer (or model answer and rubric) and explanation; no two items test the same thing the same way.");
    lines.push("If the test is long, you may split it: send part 1 now as a complete JSON file, then continue with the next parts when asked — each file has the same \"title\" and its own \"items\".");
    lines.push("Give the JSON as ONE downloadable file named deepdistrict-test.json (JSON only — no text before or after it). If you cannot make files, reply with the JSON only, without a code fence.");
    return lines.join("\n");
  }

  /* ------------------------------------------------------------ the page */
  A.pages.aitest = function (q) {
    if (!A.isStaff()) return A.pages.home(new URLSearchParams());
    return { title: L("Make a test with AI", "สร้างข้อสอบด้วย AI"), html: '<div class="ai-wiz" data-ai><p class="muted">' + esc(L("Loading the menus…", "กำลังโหลดเมนู…")) + "</p></div>",
      after: function () {
        var root = document.querySelector("[data-ai]");
        loadCat().then(function () { mount(root, +(q && q.get("step")) || 1); })
          .catch(function (e) { root.innerHTML = '<p class="imp-bad">' + esc(L("Could not load the menus: ", "โหลดเมนูไม่ได้: ") + e.message) + "</p>"; });
      } };
  };

  function chip(nameAttr, id, label, on, type, extra) {
    return '<label class="ai-chip"><input type="' + (type || "checkbox") + '" name="' + nameAttr + '" value="' + esc(id) + '"' + (on ? " checked" : "") + (extra || "") + "><span>" + esc(label) + "</span></label>";
  }
  function chips(list, sel, attr, type) {
    return '<div class="ai-chips">' + list.map(function (o) { return chip(attr, o[0], T(o[1]), type === "radio" ? sel === o[0] : sel.indexOf(o[0]) !== -1, type); }).join("") + "</div>";
  }
  function card(id, n, title, hint, body, opts) {
    opts = opts || {};
    return '<section class="ai-card" id="ai-' + id + '"><header class="ai-card__h"><h3><span class="ai-n">' + n + "</span>" + esc(title) + (opts.req ? ' <small class="ai-req">' + esc(L("required", "ต้องเลือก")) + "</small>" : "") + "</h3>" +
      (opts.auto ? '<button type="button" class="btn btn--sm ai-auto" data-auto="' + id + '">✨ ' + esc(L("Auto", "อัตโนมัติ")) + "</button>" : "") +
      (opts.clear ? '<button type="button" class="btn btn--sm btn--ghost" data-clear="' + id + '">' + esc(L("Clear", "ล้าง")) + "</button>" : "") + "</header>" +
      (hint ? '<p class="muted ai-hint">' + hint + "</p>" : "") + '<div class="ai-card__b" data-sec="' + id + '">' + body + "</div></section>";
  }
  function other(attr, v, ph) { return '<input type="text" class="ai-other" data-f="' + attr + '" value="' + esc(v || "") + '" placeholder="' + esc(ph || L("Other — type your own", "อื่น ๆ — พิมพ์เอง")) + '">'; }
  function opts(list, v) { return list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === v ? " selected" : "") + ">" + esc(T(o[1])) + "</option>"; }).join(""); }

  function mount(root, step) {
    var b = load(), ctl = null, open = {}, find = "", pgroup = "all", pfind = "", sfind = "";
    b.subjects = b.subjects.filter(function (s) { return CAT.sub[s]; });
    step = Math.max(1, Math.min(3, step || 1));

    function draw() {
      root.innerHTML =
        '<ol class="ai-steps">' + [[1, L("Choose", "เลือกสิ่งที่ต้องการ")], [2, L("Summary & copy to Claude", "สรุป แล้วคัดลอกไปสร้างใน Claude")], [3, L("Import the file", "นำไฟล์เข้าระบบ")]].map(function (s) {
          return '<li><button type="button" class="ai-step' + (s[0] === step ? " is-on" : s[0] < step ? " is-done" : "") + '" data-go="' + s[0] + '"' + (s[0] === step ? ' aria-current="step"' : "") + '><span class="ai-n">' + (s[0] < step ? "✓" : s[0]) + "</span>" + esc(s[1]) + "</button></li>";
        }).join("") + "</ol>" + '<div class="ai-body" data-body></div>';
      root.querySelectorAll("[data-go]").forEach(function (x) { x.addEventListener("click", function () { go(+x.getAttribute("data-go")); }); });
      var body = root.querySelector("[data-body]");
      if (step === 1) drawChoose(body); else if (step === 2) drawSummary(body); else drawImport(body);
    }
    function go(n) {
      if (n > 1 && step === 1 && !ok()) return;
      step = n; save(b); draw();
      try { history.replaceState(null, "", "#/aitest?step=" + n); } catch (e) { /* ignore */ }
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    function missing() {
      var m = [];
      if (!b.subjects.length) m.push(L("subject", "วิชา"));
      if (!b.levels.length) m.push(L("level", "ระดับชั้น"));
      if (!total(b)) m.push(L("parts with a number of questions", "ตอนของข้อสอบพร้อมจำนวนข้อ"));
      return m;
    }
    function ok() {
      if (b.advanced && ctl) return true;
      var m = missing();
      if (m.length) { A.toast(L("Please choose: ", "กรุณาเลือก: ") + m.join(", "), "err"); return false; }
      return true;
    }

    /* ---- step 1 */
    function sec(id) { return root.querySelector('[data-sec="' + id + '"]'); }
    function drawChoose(body) {
      body.innerHTML = '<div class="ai-cols"><div class="ai-main">' +
        '<section class="ai-hero"><div><h2>' + esc(L("Start from a ready-made test", "เริ่มจากข้อสอบสำเร็จรูป")) + "</h2><p>" +
          esc(L("Pick one and every menu below is filled in for you — then add or remove anything. Or choose the subject and level yourself and press ✨ Auto.", "เลือก 1 ชุด ระบบจะกรอกทุกเมนูด้านล่างให้ — แล้วเพิ่มหรือลดได้ตามต้องการ หรือเลือกวิชาและระดับเอง แล้วกด ✨ อัตโนมัติ")) + "</p></div>" +
          '<div class="ai-hero__btns"><button type="button" class="btn btn--primary" data-autoall>✨ ' + esc(L("Auto-fill everything", "เลือกให้อัตโนมัติทั้งหมด")) + '</button><button type="button" class="btn" data-reset>↺ ' + esc(L("Start again", "เริ่มใหม่")) + "</button></div>" +
          '<div class="ai-presets" data-sec="presets"></div></section>' +
        card("subjects", 1, L("Subjects", "วิชา"), esc(L("Choose one or more.", "เลือกได้หลายวิชา")), "", { req: 1 }) +
        card("levels", 2, L("Levels", "ระดับชั้น"), esc(L("Choose one or more — the content below follows the levels.", "เลือกได้หลายระดับ — เนื้อหาด้านล่างจะเปลี่ยนตามระดับที่เลือก")), "", { req: 1, clear: 1 }) +
        card("topics", 3, L("Content", "เนื้อหา / หัวข้อ"), esc(L("Open a heading to see its points. Ticking a heading ticks everything under it.", "กดหัวข้อเพื่อดูหัวข้อย่อย ติ๊กหัวข้อใหญ่ = เลือกทุกข้อย่อยด้านใน")), "", { auto: 1, clear: 1 }) +
        card("parts", 4, L("Parts of the test", "ตอนของข้อสอบ (พาร์ท)"), esc(L("Each part: subject, answer format, number of questions, minutes and style. Add, remove or reorder.", "แต่ละตอนกำหนด วิชา รูปแบบคำตอบ จำนวนข้อ เวลา และรูปแบบโจทย์ เพิ่ม ลบ หรือเลื่อนลำดับได้")), "", { req: 1, auto: 1, clear: 1 }) +
        card("measure", 5, L("What to measure", "วิธีการวัด / สิ่งที่วัด"), "", "", { auto: 1, clear: 1 }) +
        card("qstyle", 6, L("Question style", "รูปแบบโจทย์"), "", "", { auto: 1, clear: 1 }) +
        card("diff", 7, L("Difficulty", "ความยาก"), "", "") +
        card("schools", 8, L("Target schools and tracks", "โรงเรียนเป้าหมาย และสายการเรียน"), esc(L("Optional — choose any number.", "ไม่บังคับ — เลือกได้หลายโรงเรียน")), "", { clear: 1 }) +
        card("more", 9, L("Time, title and languages", "เวลา ชื่อชุด และภาษา"), "", "") +
        card("extras", 10, L("Extras and note to the AI", "สิ่งที่ให้มาด้วย และข้อความถึง AI"), esc(L("Every question always has its answer and an explanation.", "ทุกข้อมีเฉลยและคำอธิบายเสมอ")), "") +
        '<details class="ai-adv"' + (b.advanced ? " open" : "") + '><summary>' + esc(L("Advanced: the older detailed exam-guide builder (English, Maths, Physics)", "ขั้นสูง: ตัวออกแบบละเอียดแบบเดิม (อังกฤษ คณิต ฟิสิกส์)")) + "</summary>" +
          '<label class="mf-check"><input type="checkbox" data-adv' + (b.advanced ? " checked" : "") + "> <span>" + esc(L("Use it for the prompt instead of the menus above", "ใช้ตัวนี้สร้างคำสั่งแทนเมนูด้านบน")) + '</span></label><div data-bp></div></details>' +
        '</div><aside class="ai-live" data-live aria-live="polite"></aside></div>' +
        '<div class="ai-nav ai-nav--sticky"><span class="ai-nav__info" data-navinfo></span><span class="spacer"></span><button type="button" class="btn btn--primary btn--lg" data-next>' + esc(L("Next: see the summary →", "ถัดไป: ดูสรุป →")) + "</button></div>";
      ["presets", "subjects", "levels", "topics", "parts", "measure", "qstyle", "diff", "schools", "more", "extras"].forEach(function (k) { drawSec(k); });
      drawLive();
      bindChoose(body);
    }
    function drawSec(k) {
      var el = sec(k); if (!el) return;
      if (k === "presets") {
        var list = CAT.presets.filter(function (p) {
          if (pgroup !== "all" && p.group !== pgroup) return false;
          if (!pfind) return true;
          var s = (p.en + " " + p.th + " " + (p.subjects || []).join(" ")).toLowerCase();
          return pfind.toLowerCase().split(/\s+/).every(function (w) { return s.indexOf(w) !== -1; });
        });
        el.innerHTML = '<div class="ai-ptabs" role="tablist">' + GROUPS.map(function (g) {
            var n = g[0] === "all" ? CAT.presets.length : CAT.presets.filter(function (p) { return p.group === g[0]; }).length;
            return n ? '<button type="button" role="tab" class="ai-ptab' + (pgroup === g[0] ? " is-on" : "") + '" data-pgroup="' + g[0] + '" aria-selected="' + (pgroup === g[0]) + '">' + esc(T(g[1])) + " <small>" + n + "</small></button>" : "";
          }).join("") + "</div>" +
          '<input type="search" class="ai-search" data-pfind value="' + esc(pfind) + '" placeholder="' + esc(L("Search: SAT, IELTS, O-NET, M.4 entrance, A-Level physics …", "ค้นหา: SAT, IELTS, O-NET, สอบเข้า ม.4, A-Level ฟิสิกส์ …")) + '">' +
          '<div class="ai-pgrid">' + list.map(function (p) {
            var q = (p.parts || []).reduce(function (t, x) { return t + (+x.count || 0); }, 0), c = CONF[p.confidence] || CONF.suggestion;
            return '<button type="button" class="ai-pcard' + (b.preset === p.id ? " is-on" : "") + '" data-preset="' + esc(p.id) + '"><b>' + esc(T(p)) + "</b>" +
              "<small>" + esc((p.subjects || []).map(function (s) { return subjName(s); }).join(" · ")) + " · " + esc((p.levels || []).map(function (l) { return name(LEVELS, l); }).join(" ")) + "</small>" +
              "<small>" + (p.parts || []).length + L(" parts · ", " ตอน · ") + q + L(" questions", " ข้อ") + (p.minutes ? " · " + p.minutes + L(" min", " นาที") : "") + "</small>" +
              '<span class="ai-conf ai-conf--' + esc(p.confidence || "suggestion") + '">' + esc(T(c)) + "</span></button>";
          }).join("") + (list.length ? "" : '<p class="muted">' + esc(L("No ready-made test matches.", "ไม่พบข้อสอบสำเร็จรูปที่ตรงกัน")) + "</p>") + "</div>";
      } else if (k === "subjects") {
        el.innerHTML = '<div class="ai-chips">' + CAT.subjects.map(function (s) { return chip("subjects", s.id, T(s), b.subjects.indexOf(s.id) !== -1); }).join("") + "</div>";
      } else if (k === "levels") {
        el.innerHTML = '<div class="ai-chips">' + LEVELS.map(function (o) { return chip("levels", o[0], T(o[1]), b.levels.indexOf(o[0]) !== -1); }).join("") + "</div>" +
          '<div class="ai-quick">' + LV_GROUPS.map(function (g, i) { return '<button type="button" class="btn btn--sm btn--ghost" data-lvgroup="' + i + '">+ ' + esc(T(g[0])) + "</button>"; }).join("") + "</div>";
      } else if (k === "topics") drawTopics(el);
      else if (k === "parts") drawParts(el);
      else if (k === "measure") el.innerHTML = chips(MEASURE, b.measure, "measure") + other("measureOther", b.measureOther);
      else if (k === "qstyle") el.innerHTML = chips(QSTYLE, b.qstyle, "qstyle") + other("qstyleOther", b.qstyleOther);
      else if (k === "diff") el.innerHTML = '<div class="ai-chips">' + DIFF.map(function (o) { return chip("diff", o[0], T(o[1]) + " (" + o[2].join(" / ") + ")", b.diff === o[0], "radio"); }).join("") + "</div>" +
        '<p class="muted ai-hint">' + esc(L("easy / medium / hard, in %", "ง่าย / กลาง / ยาก เป็น %")) + "</p>";
      else if (k === "schools") drawSchools(el);
      else if (k === "more") {
        el.innerHTML = '<div class="ai-grid"><label>' + esc(L("Total minutes (0 = add up the parts)", "เวลารวม นาที (0 = รวมจากแต่ละตอน)")) + '<input type="number" min="0" max="400" data-f="minutes" value="' + esc(b.minutes || 0) + '"></label>' +
          "<label>" + esc(L("Title (optional)", "ชื่อชุดข้อสอบ (ไม่บังคับ)")) + '<input type="text" data-f="title" value="' + esc(b.title) + '"></label>' +
          "<label>" + esc(L("Purpose (optional)", "จุดประสงค์ (ไม่บังคับ)")) + '<input type="text" data-f="purpose" value="' + esc(b.purpose) + '" placeholder="' + esc(L("e.g. midterm revision, mock exam", "เช่น ทบทวนก่อนสอบกลางภาค, ข้อสอบเสมือนจริง")) + '"></label>' +
          "<label>" + esc(L("Language of the questions", "ภาษาของโจทย์")) + '<select data-f="qlang">' + opts(QLANG, b.qlang) + "</select></label>" +
          "<label>" + esc(L("Language of the explanations", "ภาษาของคำอธิบายเฉลย")) + '<select data-f="expl">' + opts(EXPL, b.expl) + "</select></label></div>";
      } else if (k === "extras") {
        el.innerHTML = chips(EXTRAS, b.extras, "extras") + '<textarea class="ai-other" rows="2" data-f="note" placeholder="' + esc(L("Note to the AI (optional), e.g. use Thai names and places, no trick questions", "ข้อความถึง AI (ไม่บังคับ) เช่น ใช้ชื่อคนและสถานที่ไทย ไม่เอาโจทย์หลอก")) + '">' + esc(b.note) + "</textarea>";
      }
    }
    function drawTopics(el) {
      if (!b.subjects.length) { el.innerHTML = '<p class="muted">' + esc(L("Choose a subject first.", "เลือกวิชาก่อน")) + "</p>" + other("topicsOther", b.topicsOther); return; }
      var sel = {}; b.topics.forEach(function (id) { sel[id] = 1; });
      var q = find.trim().toLowerCase();
      function match(n) { return !q || ((n.en || "") + " " + (n.th || "")).toLowerCase().indexOf(q) !== -1; }
      function anyMatch(n) { return match(n) || (n.sub || []).some(function (c) { return lvOk(c, b.levels) && anyMatch(c); }); }
      function node(n, depth) {
        if (!lvOk(n, b.levels) || !anyMatch(n)) return "";
        if (isLeaf(n)) return chip("tleaf", n.id, T(n), !!sel[n.id], "checkbox", n.hint ? ' title="' + esc(T(n.hint)) + '"' : "");
        var lv = leavesOf(n, b.levels), on = lv.filter(function (id) { return sel[id]; }).length;
        if (!lv.length) return "";
        var isOpen = open[n.id] || !!q, kids = n.sub.filter(function (c) { return isLeaf(c); }), deeper = n.sub.filter(function (c) { return !isLeaf(c); });
        return '<details class="ai-tn ai-tn--' + depth + '" data-node="' + esc(n.id) + '"' + (isOpen ? " open" : "") + '><summary><label class="ai-tn__c"><input type="checkbox" data-tnode="' + esc(n.id) + '"' +
          (on && on === lv.length ? " checked" : "") + (on && on < lv.length ? ' data-mixed="1"' : "") + "></label><span class=\"ai-tn__t\">" + esc(T(n)) + '</span><small class="ai-tn__n' + (on ? " is-on" : "") + '">' + on + "/" + lv.length + "</small></summary>" +
          (kids.length ? '<div class="ai-chips">' + kids.map(function (c) { return node(c, depth + 1); }).join("") + "</div>" : "") + deeper.map(function (c) { return node(c, depth + 1); }).join("") + "</details>";
      }
      el.innerHTML = '<input type="search" class="ai-search" data-tfind value="' + esc(find) + '" placeholder="' + esc(L("Search a topic, e.g. quadratic, present perfect, ราชาศัพท์", "ค้นหาหัวข้อ เช่น สมการกำลังสอง, present perfect, ราชาศัพท์")) + '">' +
        b.subjects.map(function (sid) {
          var s = CAT.sub[sid], c = countSel(b, sid);
          return '<div class="ai-tsub"><h4>' + esc(T(s)) + ' <small class="muted">' + esc(L("chosen ", "เลือก ")) + c[0] + " / " + c[1] + "</small>" +
            '<button type="button" class="btn btn--sm btn--ghost" data-tall="' + esc(sid) + '">' + esc(L("All", "เลือกทั้งหมด")) + '</button><button type="button" class="btn btn--sm btn--ghost" data-tnone="' + esc(sid) + '">' + esc(L("None", "ไม่เลือก")) + "</button></h4>" +
            ((s.topics || []).map(function (n) { return node(n, 0); }).join("") || '<p class="muted">' + esc(L("No topics for these levels — add your own below.", "ไม่มีหัวข้อสำหรับระดับนี้ — พิมพ์เองด้านล่าง")) + "</p>") + "</div>";
        }).join("") + other("topicsOther", b.topicsOther, L("Other content, e.g. chapter 3 of the school book", "เนื้อหาอื่น เช่น บทที่ 3 ในหนังสือเรียน"));
      el.querySelectorAll("[data-mixed]").forEach(function (x) { x.indeterminate = true; });
    }
    function drawParts(el) {
      var subjOpts = function (v) { return b.subjects.concat(v && b.subjects.indexOf(v) === -1 ? [v] : []).map(function (s) { return '<option value="' + esc(s) + '"' + (s === v ? " selected" : "") + ">" + esc(subjName(s)) + "</option>"; }).join(""); };
      el.innerHTML = (b.parts.length ? '<div class="ai-parts">' + b.parts.map(function (p, i) {
        return '<div class="ai-part" data-pi="' + i + '"><div class="ai-part__top"><span class="ai-part__n">' + (i + 1) + '</span>' +
          '<input type="text" class="ai-part__name" data-pk="name" value="' + esc(A.lang === "th" ? p.th || p.en : p.en || p.th) + '" placeholder="' + esc(L("Part name", "ชื่อตอน")) + '">' +
          '<span class="ai-part__tools"><button type="button" class="ibtn" data-pmove="-1" aria-label="' + esc(L("Move up", "เลื่อนขึ้น")) + '"' + (i ? "" : " disabled") + '>↑</button><button type="button" class="ibtn" data-pmove="1" aria-label="' + esc(L("Move down", "เลื่อนลง")) + '"' + (i < b.parts.length - 1 ? "" : " disabled") + '>↓</button>' +
          '<button type="button" class="ibtn" data-pdel aria-label="' + esc(L("Remove", "ลบ")) + '">✕</button></span></div>' +
          '<div class="ai-part__grid"><label>' + esc(L("Subject", "วิชา")) + '<select data-pk="subject">' + subjOpts(p.subject) + "</select></label>" +
          "<label>" + esc(L("Answer format", "รูปแบบคำตอบ")) + '<select data-pk="format">' + opts(FORMATS, p.format) + "</select></label>" +
          "<label>" + esc(L("Questions", "จำนวนข้อ")) + '<input type="number" min="0" max="200" data-pk="count" value="' + esc(p.count) + '"></label>' +
          "<label>" + esc(L("Minutes", "นาที")) + '<input type="number" min="0" max="300" data-pk="minutes" value="' + esc(p.minutes || 0) + '"></label>' +
          "<label>" + esc(L("Style", "รูปแบบโจทย์")) + '<select data-pk="qstyle"><option value="">' + esc(L("— as chosen below —", "— ตามที่เลือกด้านล่าง —")) + "</option>" + opts(QSTYLE, (p.qstyle || [])[0] || "") + "</select></label></div>" +
          (p.note && T(p.note) ? '<p class="muted ai-part__note">' + esc(T(p.note)) + "</p>" : "") + "</div>";
      }).join("") + "</div>" : '<p class="muted">' + esc(L("No parts yet — press ✨ Auto or + Add a part.", "ยังไม่มีตอน — กด ✨ อัตโนมัติ หรือ + เพิ่มตอน")) + "</p>") +
        '<div class="ai-parts__foot"><button type="button" class="btn btn--sm" data-padd>+ ' + esc(L("Add a part", "เพิ่มตอน")) + '</button><span class="ai-total" data-total></span></div>';
      drawTotal();
    }
    function drawSchools(el) {
      var q = sfind.trim().toLowerCase(), chosen = b.schools.map(function (id) { return CAT.school[id]; }).filter(Boolean);
      var entry = b.levels.filter(function (l) { return /^(P1|M1|M4)$/.test(l); });
      var rest = CAT.schools.filter(function (s) { return b.schools.indexOf(s.id) === -1 && (!q || (s.en + " " + s.th).toLowerCase().indexOf(q) !== -1); });
      if (!q && entry.length) rest.sort(function (x, y) { var a = (x.entry || []).some(function (e) { return entry.indexOf(e) !== -1; }), c = (y.entry || []).some(function (e) { return entry.indexOf(e) !== -1; }); return a === c ? 0 : a ? -1 : 1; });
      var shown = q ? rest : rest.slice(0, 24);
      el.innerHTML = '<input type="search" class="ai-search" data-sfind value="' + esc(sfind) + '" placeholder="' + esc(L("Search a school (" + CAT.schools.length + " in the list)", "ค้นหาโรงเรียน (มี " + CAT.schools.length + " โรงเรียน)")) + '">' +
        '<div class="ai-chips">' + chosen.map(function (s) { return chip("schools", s.id, T(s), true, "checkbox", s.style ? ' title="' + esc(T(s.style)) + '"' : ""); }).join("") +
        shown.map(function (s) { return chip("schools", s.id, T(s), false, "checkbox", s.style ? ' title="' + esc(T(s.style)) + '"' : ""); }).join("") + "</div>" +
        (!q && rest.length > shown.length ? '<p class="muted ai-hint">' + esc(L("Showing " + shown.length + " — search to see all.", "แสดง " + shown.length + " โรงเรียน — พิมพ์ค้นหาเพื่อดูทั้งหมด")) + "</p>" : "") +
        other("schoolsOther", b.schoolsOther, L("Another school (type its name)", "โรงเรียนอื่น (พิมพ์ชื่อ)")) +
        '<h4 class="ai-h4">' + esc(L("Tracks / rooms", "สาย / ห้องเรียน")) + "</h4>" + chips(TRACKS, b.tracks, "tracks");
    }
    function drawTotal() {
      var el = root.querySelector("[data-total]"), t = total(b);
      if (el) el.innerHTML = esc(L("Total: ", "รวม: ")) + "<b>" + t + "</b> " + esc(L("questions", "ข้อ")) + " · <b>" + minutes(b) + "</b> " + esc(L("minutes", "นาที"));
      drawLive();
    }
    function rowsOf() {
      var tl = topicLines(b, false);
      return [
        [L("Ready-made test", "ข้อสอบสำเร็จรูป"), b.preset && CAT.preset[b.preset] ? T(CAT.preset[b.preset]) : L("— (own choice)", "— (เลือกเอง)")],
        [L("Subjects", "วิชา"), b.subjects.map(function (s) { return subjName(s); }).join(" · ")],
        [L("Levels", "ระดับชั้น"), b.levels.map(function (l) { return name(LEVELS, l); }).join(" · ") + (b.tracks.length ? " · " + b.tracks.map(function (t) { return name(TRACKS, t); }).join(" · ") : "")],
        [L("Content", "เนื้อหา"), tl.length ? tl.map(function (x) { return x[0] + ": " + x[1].join(", "); }).join(" | ") + (b.topicsOther ? " | " + b.topicsOther : "") : b.topicsOther || L("Usual content for these levels", "เนื้อหาตามปกติของระดับชั้น")],
        [L("Parts", "ตอน"), b.parts.map(function (p, i) { return (i + 1) + ". " + (A.lang === "th" ? p.th || p.en : p.en || p.th) + " — " + p.count + L(" q", " ข้อ") + " · " + name(FORMATS, p.format); }).join(" | ")],
        [L("Total", "รวม"), total(b) + L(" questions · ", " ข้อ · ") + minutes(b) + L(" minutes", " นาที")],
        [L("What to measure", "สิ่งที่วัด"), b.measure.map(function (x) { return name(MEASURE, x); }).concat(b.measureOther ? [b.measureOther] : []).join(" · ") || "—"],
        [L("Question style", "รูปแบบโจทย์"), b.qstyle.map(function (x) { return name(QSTYLE, x); }).concat(b.qstyleOther ? [b.qstyleOther] : []).join(" · ") || "—"],
        [L("Difficulty", "ความยาก"), name(DIFF, b.diff)],
        [L("Schools", "โรงเรียน"), b.schools.map(function (id) { return CAT.school[id] ? T(CAT.school[id]) : id; }).concat(b.schoolsOther ? [b.schoolsOther] : []).join(" · ") || "—"],
        [L("Languages", "ภาษา"), L("questions: ", "โจทย์: ") + name(QLANG, qlang(b)) + " · " + L("explanations: ", "คำอธิบาย: ") + name(EXPL, b.expl)],
        [L("Extras", "สิ่งที่ให้มาด้วย"), [L("answer + explanation", "เฉลย + คำอธิบาย")].concat(b.extras.map(function (x) { return name(EXTRAS, x); })).join(" · ")]
      ].concat(b.title ? [[L("Title", "ชื่อชุด"), b.title]] : []).concat(b.purpose ? [[L("Purpose", "จุดประสงค์"), b.purpose]] : []).concat(b.note ? [[L("Note to the AI", "ข้อความถึง AI"), b.note]] : []);
    }
    function drawLive() {
      var el = root.querySelector("[data-live]"), info = root.querySelector("[data-navinfo]"), m = missing();
      if (el) el.innerHTML = "<h3>" + esc(L("Your choices", "สิ่งที่เลือก")) + "</h3><dl>" + rowsOf().map(function (r) {
        var v = r[1] || "", short = v.length > 220 ? v.slice(0, 220) + "…" : v;
        return "<dt>" + esc(r[0]) + "</dt><dd" + (v ? "" : ' class="ai-miss"') + ">" + esc(short || L("not chosen yet", "ยังไม่ได้เลือก")) + "</dd>";
      }).join("") + "</dl>";
      if (info) info.textContent = m.length ? L("Still to choose: ", "ยังต้องเลือก: ") + m.join(", ") : "✓ " + L("Ready — ", "พร้อมแล้ว — ") + total(b) + L(" questions · ", " ข้อ · ") + minutes(b) + L(" min", " นาที");
    }
    function changed(keys) { save(b); (keys || []).forEach(drawSec); drawLive(); }

    function bindChoose(body) {
      bindOnce(body);
      body.querySelector("[data-next]").addEventListener("click", function () { go(2); });
      var adv = body.querySelector(".ai-adv");
      adv.addEventListener("toggle", function () { if (adv.open) mountBp(body); });
      if (b.advanced || adv.open) mountBp(body);
    }
    function bindOnce(body) {
      if (body._aiBound) return;              // the page body stays; its contents are redrawn — listen once
      body._aiBound = true;
      body.addEventListener("click", function (e) {
        if (step !== 1) return;
        var x = e.target.closest("button"); if (!x) return;
        if (x.hasAttribute("data-preset")) {
          var p = CAT.preset[x.getAttribute("data-preset")];
          if (b.subjects.length && b.preset !== p.id && !window.confirm(L("Replace your current choices with “" + p.en + "”?", "แทนที่สิ่งที่เลือกอยู่ด้วย “" + p.th + "” ไหม?"))) return;
          b = applyPreset(b, p); open = {}; find = "";
          A.toast(L("Filled in from “" + p.en + "” — change anything you like", "กรอกให้จาก “" + p.th + "” แล้ว — แก้ไขได้ทุกอย่าง"));
          drawChoose(body); save(b);
          var t = root.querySelector("#ai-subjects"); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }
        if (x.hasAttribute("data-pgroup")) { pgroup = x.getAttribute("data-pgroup"); drawSec("presets"); return; }
        if (x.hasAttribute("data-autoall")) {
          if (!b.subjects.length) { A.toast(L("Choose a subject (and levels) first — or pick a ready-made test.", "เลือกวิชา (และระดับชั้น) ก่อน — หรือเลือกข้อสอบสำเร็จรูป"), "err"); return; }
          b.topics = autoTopics(b); b.parts = autoParts(b); b.measure = autoMeasure(b); b.qstyle = autoStyle(b);
          A.toast(L("Filled in automatically — add or remove anything", "เลือกให้อัตโนมัติแล้ว — เพิ่มหรือลดได้")); changed(["topics", "parts", "measure", "qstyle"]); return;
        }
        if (x.hasAttribute("data-reset")) { if (!window.confirm(L("Clear every choice and start again?", "ล้างทุกอย่างแล้วเริ่มใหม่ไหม?"))) return; b = blank(); open = {}; find = ""; save(b); drawChoose(body); return; }
        if (x.hasAttribute("data-auto")) {
          var k = x.getAttribute("data-auto");
          if (!b.subjects.length) { A.toast(L("Choose a subject first.", "เลือกวิชาก่อน"), "err"); return; }
          if (k === "topics") b.topics = autoTopics(b);
          if (k === "parts") b.parts = autoParts(b);
          if (k === "measure") b.measure = autoMeasure(b);
          if (k === "qstyle") b.qstyle = autoStyle(b);
          changed([k]); return;
        }
        if (x.hasAttribute("data-clear")) {
          var c = x.getAttribute("data-clear");
          if (c === "levels") b.levels = [];
          if (c === "topics") { b.topics = []; b.topicsOther = ""; }
          if (c === "parts") b.parts = [];
          if (c === "measure") { b.measure = []; b.measureOther = ""; }
          if (c === "qstyle") { b.qstyle = []; b.qstyleOther = ""; }
          if (c === "schools") { b.schools = []; b.schoolsOther = ""; b.tracks = []; }
          changed(c === "levels" ? ["levels", "topics", "schools"] : [c]); return;
        }
        if (x.hasAttribute("data-lvgroup")) { b.levels = uniq(b.levels.concat(LV_GROUPS[+x.getAttribute("data-lvgroup")][1])); sortLv(); changed(["levels", "topics", "schools"]); return; }
        if (x.hasAttribute("data-tall")) { b.topics = uniq(b.topics.concat(subjLeaves(x.getAttribute("data-tall"), b.levels))); changed(["topics"]); return; }
        if (x.hasAttribute("data-tnone")) { var none = subjLeaves(x.getAttribute("data-tnone"), []); b.topics = b.topics.filter(function (id) { return none.indexOf(id) === -1; }); changed(["topics"]); return; }
        if (x.hasAttribute("data-padd")) { var s0 = b.subjects[0] || ""; b.parts.push({ en: "Part " + (b.parts.length + 1), th: "ตอนที่ " + (b.parts.length + 1), subject: s0, format: "mcq4", count: 10, minutes: 15, qstyle: [], measure: [] }); changed(["parts"]); return; }
        var pi = x.closest("[data-pi]");
        if (pi) {
          var i = +pi.getAttribute("data-pi");
          if (x.hasAttribute("data-pdel")) { b.parts.splice(i, 1); changed(["parts"]); return; }
          if (x.hasAttribute("data-pmove")) { var j = i + +x.getAttribute("data-pmove"); if (j < 0 || j >= b.parts.length) return; var t2 = b.parts[i]; b.parts[i] = b.parts[j]; b.parts[j] = t2; changed(["parts"]); return; }
        }
      });
      body.addEventListener("toggle", function (e) { var d = e.target; if (d.matches && d.matches("details[data-node]")) { if (d.open) open[d.getAttribute("data-node")] = 1; else delete open[d.getAttribute("data-node")]; } }, true);
      body.addEventListener("change", function (e) {
        if (step !== 1) return;
        var x = e.target, n = x.name;
        if (n === "subjects") {
          b.subjects = Array.prototype.map.call(body.querySelectorAll('input[name="subjects"]:checked'), function (i) { return i.value; });
          var keep = {}; b.subjects.forEach(function (s) { keep[s] = 1; });
          b.topics = b.topics.filter(function (id) { return CAT.node[id] && keep[CAT.node[id]._s]; });
          if (x.checked) b.topics = uniq(b.topics.concat(autoTopics({ subjects: [x.value], levels: b.levels })));
          b.parts = b.parts.filter(function (p) { return keep[p.subject]; });
          if (x.checked && !b.parts.some(function (p) { return p.subject === x.value; })) { var one = { subjects: [x.value], levels: b.levels }; b.parts = b.parts.concat(autoParts(Object.assign({}, b, one))); }
          if (!b.measure.length) b.measure = autoMeasure(b);
          if (!b.qstyle.length) b.qstyle = autoStyle(b);
          b.preset = b.preset && CAT.preset[b.preset] && (CAT.preset[b.preset].subjects || []).every(function (s) { return keep[s]; }) ? b.preset : "";
          changed(["topics", "parts", "measure", "qstyle"]); return;
        }
        if (n === "levels") {
          b.levels = Array.prototype.map.call(body.querySelectorAll('input[name="levels"]:checked'), function (i) { return i.value; }); sortLv();
          if (x.checked) b.topics = uniq(b.topics.concat(autoTopics({ subjects: b.subjects, levels: [x.value] })));
          changed(["topics", "schools"]); return;
        }
        if (n === "tleaf") { if (x.checked) b.topics = uniq(b.topics.concat([x.value])); else b.topics = b.topics.filter(function (id) { return id !== x.value; }); changed(["topics"]); return; }
        if (x.hasAttribute("data-tnode")) {
          var lv = leavesOf(CAT.node[x.getAttribute("data-tnode")], b.levels);
          if (x.checked) b.topics = uniq(b.topics.concat(lv)); else b.topics = b.topics.filter(function (id) { return lv.indexOf(id) === -1; });
          changed(["topics"]); return;
        }
        if (n === "measure" || n === "qstyle" || n === "extras" || n === "schools" || n === "tracks") {
          b[n] = Array.prototype.map.call(body.querySelectorAll('input[name="' + n + '"]:checked'), function (i) { return i.value; });
          changed(n === "schools" ? ["schools"] : []); return;
        }
        if (n === "diff") { b.diff = x.value; changed(); return; }
        if (x.hasAttribute("data-adv")) { b.advanced = x.checked; if (b.advanced) mountBp(body); changed(); return; }
        var pk = x.getAttribute("data-pk"), pe = x.closest("[data-pi]");
        if (pk && pe) {
          var p = b.parts[+pe.getAttribute("data-pi")];
          if (pk === "subject" || pk === "format") p[pk] = x.value;
          if (pk === "qstyle") p.qstyle = x.value ? [x.value] : [];
          changed(); return;
        }
        if (x.tagName === "SELECT" && x.getAttribute("data-f")) { b[x.getAttribute("data-f")] = x.value; changed(); }
      });
      body.addEventListener("input", function (e) {
        if (step !== 1) return;
        var x = e.target, f = x.getAttribute("data-f"), pk = x.getAttribute("data-pk"), pe = x.closest("[data-pi]");
        if (x.hasAttribute("data-tfind")) { find = x.value; var pos = x.selectionStart; drawSec("topics"); var nx = sec("topics").querySelector("[data-tfind]"); nx.focus(); try { nx.setSelectionRange(pos, pos); } catch (er) { /* ignore */ } return; }
        if (x.hasAttribute("data-pfind")) { pfind = x.value; var ps = x.selectionStart; drawSec("presets"); var px = sec("presets").querySelector("[data-pfind]"); px.focus(); try { px.setSelectionRange(ps, ps); } catch (er) { /* ignore */ } return; }
        if (x.hasAttribute("data-sfind")) { sfind = x.value; var ss = x.selectionStart; drawSec("schools"); var sx = sec("schools").querySelector("[data-sfind]"); sx.focus(); try { sx.setSelectionRange(ss, ss); } catch (er) { /* ignore */ } return; }
        if (pk && pe) {
          var p = b.parts[+pe.getAttribute("data-pi")];
          if (pk === "name") { if (A.lang === "th") p.th = x.value; else p.en = x.value; if (!p.en) p.en = x.value; if (!p.th) p.th = x.value; }
          if (pk === "count" || pk === "minutes") p[pk] = Math.max(0, Math.min(pk === "count" ? 200 : 300, parseInt(x.value, 10) || 0));
          save(b); drawTotal(); return;
        }
        if (f && x.tagName !== "SELECT") { b[f] = f === "minutes" ? Math.max(0, +x.value || 0) : x.value; save(b); if (f === "minutes") drawTotal(); else drawLive(); }
      });
    }
    function sortLv() { var ord = LEVELS.map(function (o) { return o[0]; }); b.levels.sort(function (x, y) { return ord.indexOf(x) - ord.indexOf(y); }); }
    function mountBp(body) {
      var el = body.querySelector("[data-bp]");
      if (!el || el.childNodes.length || !A.Blueprint) return;
      ctl = A.Blueprint.mount(el, function () { });
    }

    /* ---- step 2 */
    function drawSummary(body) {
      var useBp = b.advanced && ctl, text = useBp ? ctl.prompt() : prompt(b);
      var rows = useBp ? bpRows(ctl.get()) : rowsOf();
      body.innerHTML =
        '<section class="ai-card"><h3><span class="ai-n">✓</span>' + esc(L("Your test", "ข้อสอบที่เลือก")) + '</h3><table class="ai-sum">' +
          rows.map(function (r) { return "<tr><th>" + esc(r[0]) + "</th><td>" + esc(r[1]) + "</td></tr>"; }).join("") + "</table>" +
          '<p><button type="button" class="btn btn--sm" data-go2="1">✎ ' + esc(L("Change the choices", "แก้ไขสิ่งที่เลือก")) + "</button></p></section>" +
        '<section class="ai-card ai-copy"><h3><span class="ai-n">2</span>' + esc(L("Copy the prompt and make the test in Claude", "คัดลอกคำสั่ง แล้วไปสร้างข้อสอบใน Claude")) + "</h3>" +
          '<ol class="ai-how"><li>' + esc(L("Press the big button: the prompt is copied and claude.ai opens in a new tab.", "กดปุ่มใหญ่ด้านล่าง: ระบบคัดลอกคำสั่งให้ และเปิด claude.ai ในแท็บใหม่")) + "</li><li>" +
            esc(L("In a new chat, paste (Ctrl+V) and send.", "ในแชตใหม่ กดวาง (Ctrl+V) แล้วกดส่ง")) + "</li><li>" +
            esc(L("Claude makes a file deepdistrict-test.json — download it. (A long test may come in several files: import each one.)", "Claude จะสร้างไฟล์ deepdistrict-test.json — กดดาวน์โหลด (ข้อสอบยาวอาจแบ่งเป็นหลายไฟล์: นำเข้าทีละไฟล์)")) + "</li><li>" +
            esc(L("Come back here and press “Next: import the file”.", "กลับมาที่หน้านี้ แล้วกด “ถัดไป: นำไฟล์เข้าระบบ”")) + "</li></ol>" +
          '<p class="ai-big"><button type="button" class="btn btn--primary btn--lg" data-claude>📋 ' + esc(L("Copy the prompt & open Claude.ai", "คัดลอกคำสั่ง แล้วเปิด Claude.ai")) + "</button>" +
            '<button type="button" class="btn" data-copy>' + esc(L("Copy only", "คัดลอกอย่างเดียว")) + '</button><button type="button" class="btn" data-dl>⬇ ' + esc(L("Save the prompt as .txt", "บันทึกคำสั่งเป็นไฟล์ .txt")) + "</button></p>" +
          '<details><summary>' + esc(L("See the full prompt", "ดูคำสั่งทั้งหมด")) + ' <small class="muted">(' + text.length.toLocaleString() + L(" characters", " ตัวอักษร") + ')</small></summary><textarea class="imp-prompt" rows="14" readonly>' + esc(text) + "</textarea></details></section>" +
        '<div class="ai-nav"><button type="button" class="btn" data-go2="1">← ' + esc(L("Back", "ย้อนกลับ")) + '</button><span class="spacer"></span><button type="button" class="btn btn--primary btn--lg" data-go2="3">' + esc(L("Next: import the file →", "ถัดไป: นำไฟล์เข้าระบบ →")) + "</button></div>";
      body.querySelectorAll("[data-go2]").forEach(function (x) { x.addEventListener("click", function () { go(+x.getAttribute("data-go2")); }); });
      function copy(then) {
        var ta = body.querySelector(".imp-prompt");
        (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { A.toast(L("Prompt copied — paste it in Claude (Ctrl+V)", "คัดลอกคำสั่งแล้ว — วางใน Claude ได้เลย (Ctrl+V)")); if (then) then(); })
          .catch(function () { ta.closest("details").open = true; ta.focus(); ta.select(); A.toast(L("Press Ctrl+C to copy", "กด Ctrl+C เพื่อคัดลอก")); if (then) then(); });
      }
      body.querySelector("[data-copy]").addEventListener("click", function () { copy(); });
      body.querySelector("[data-claude]").addEventListener("click", function () { copy(function () { window.open("https://claude.ai/new", "_blank", "noopener"); }); });
      body.querySelector("[data-dl]").addEventListener("click", function () {
        var a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
        a.download = "deepdistrict-prompt.txt"; document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      });
    }
    function bpRows(x) {
      return [[L("Built with", "สร้างด้วย"), L("the detailed exam-guide builder", "ตัวออกแบบละเอียดแบบเดิม")], [L("Subject", "วิชา"), x.subject || ""], [L("Exam", "ข้อสอบ"), x.exam + (x.school ? " · " + x.school : "")],
        [L("Grade / track", "ชั้น / สาย"), (x.grade || "") + " · " + (x.track || "")], [L("Total", "รวม"), A.Blueprint.totalQ(x) + L(" questions · ", " ข้อ · ") + (x.minutes || "") + L(" minutes", " นาที")],
        [L("Parts", "ตอน"), (x.parts || []).map(function (p) { return (p.name || p.type) + (p.count != null ? " " + p.count : ""); }).join(" · ") || "—"]];
    }

    /* ---- step 3 */
    function drawImport(body) {
      body.innerHTML = '<section class="ai-card"><h3><span class="ai-n">3</span>' + esc(L("Import the file Claude made", "นำไฟล์ที่ Claude สร้างเข้าระบบ")) + '</h3><div data-imp></div></section>' +
        '<div class="ai-nav"><button type="button" class="btn" data-back>← ' + esc(L("Back to the prompt", "กลับไปหน้าคำสั่ง")) + "</button></div>";
      body.querySelector("[data-back]").addEventListener("click", function () { go(2); });
      if (!A.mountImport) return;
      A.mountImport(body.querySelector("[data-imp]"), {
        bp: function () { return b.advanced ? ctl : null; },
        done: function (r) {
          body.innerHTML = '<section class="ai-card ai-done"><h3>🎉 ' + esc(r.already ? L("This file was imported before — nothing new was added.", "ไฟล์นี้เคยนำเข้าแล้ว — ไม่ได้เพิ่มอะไรใหม่") : L(r.added + " questions imported", "นำเข้าแล้ว " + r.added + " ข้อ")) + "</h3>" +
            "<p>" + esc(L("They wait as “review”. Open Question sets, read them, then press “Approve all” so learners can take the set.", "ข้อสอบอยู่ในสถานะ “รอตรวจ” เปิดหน้าชุดข้อสอบ อ่านทวน แล้วกด “อนุมัติทั้งหมด” นักเรียนจึงจะทำได้")) + "</p>" +
            '<p class="btnrow"><a class="btn btn--primary" href="#/sets">' + esc(L("Open Question sets", "เปิดหน้าชุดข้อสอบ")) + '</a><button type="button" class="btn" data-more>' + esc(L("Import another file", "นำเข้าไฟล์ถัดไป")) + '</button><button type="button" class="btn" data-again>' + esc(L("Make another test", "สร้างข้อสอบชุดใหม่")) + "</button></p></section>";
          body.querySelector("[data-again]").addEventListener("click", function () { go(1); });
          body.querySelector("[data-more]").addEventListener("click", function () { drawImport(body); });
        }
      });
    }
    draw();
  }

  A.aiTest = { prompt: function (b) { return prompt(b); }, blank: blank, load: loadCat, applyPreset: function (b, p) { return applyPreset(b, p); }, autoAll: autoAll };
})();
