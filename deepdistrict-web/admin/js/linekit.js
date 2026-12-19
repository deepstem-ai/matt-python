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
  /* a ⋯ menu closes on any click outside it, or once something in it is chosen */
  if (!window.__ddLkMore) {
    window.__ddLkMore = true;
    document.addEventListener("click", function (e) {
      Array.prototype.forEach.call(document.querySelectorAll("details.lk-more[open]"), function (d) {
        if (!d.contains(e.target) || (e.target.closest("button,a") && !e.target.closest("summary"))) d.open = false;
      });
    }, true);
  }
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
      hours: typeof c.hours === "number" || /^\d+$/.test(String(c.hours || "")) ? c.hours + " ชั่วโมง" : "", price: "", tag: "", img: "" };
  }

  /* ready-made card sets — staff add one to their library with a tap (nothing is written until they do). No hours on these cards. */
  var PACKS = [
    { id: "popular", e: "🔥", n: ["Most popular", "คอร์สยอดนิยม"], kw: "top", th: "ยอดนิยม", c: ["#E11D48", "#EA580C", "#7C3AED", "#1C3FAE"], tpl: "gradient",
      d: ["The courses families ask for most", "คอร์สที่ผู้ปกครองถามถึงบ่อยที่สุด"],
      k: [["ENG140", "สอบเข้า ม.1", "📝", "EP · Gifted · ห้องพิเศษ — ทำข้อสอบจริงทุกสัปดาห์"], ["MTH115", "สอบเข้า ม.1", "➗", "โจทย์คณิตสอบเข้า ม.1 ครบทุกแนว"],
        ["MTH145", "สอบเข้า ม.4", "📐", "ห้องเรียนพิเศษวิทย์-คณิต ม.4"], ["ALV240", "A-Level", "🎯", "คณิต ฟิสิกส์ เคมี ชีวะ อังกฤษ"], ["IEL200", "IELTS", "🌍", "พาไปให้ถึง Band 7.5+"],
        ["TOF200", "TOEFL", "🗽", "TOEFL iBT ครบ 4 ทักษะ"], ["TFJ120", "TOEFL Junior", "🧒", "ป.5–ม.3 · คะแนนสากล"], ["SAT210", "SAT", "🇺🇸", "Digital SAT Math เป้า 750+"], ["STM120", "STEM & AI", "🤖", "ลงมือสร้างจริง ม.1–ม.3"], ["PY101", "เริ่มเขียนโค้ด", "🐍", "Python ตั้งแต่ศูนย์"]] },
    { id: "flagship", auto: true, e: "🌟", n: ["DeepDistrict main courses", "คอร์สหลัก DeepDistrict"], kw: "main", th: "คอร์สหลัก", c: ["#1C3FAE", "#7C3AED", "#DB2777", "#0891B2", "#059669"], tpl: "gradient",
      d: ["IELTS · SAT · school entrance English · STEM & AI research · coding", "IELTS · SAT · อังกฤษสอบเข้า · STEM & AI วิจัย · เขียนโค้ด"],
      k: [["IEL200", "IELTS", "🌍", "Band 6.5 → 7.5+ ครบ 4 ทักษะ"], ["SAT210", "SAT Math", "🇺🇸", "Digital SAT · เป้า 750+"], ["SAT220", "SAT EBRW", "📖", "Reading & Writing · เป้า 700+"],
        ["SKB110", "อังกฤษสอบเข้า ม.1", "🎒", "สวนกุหลาบ · ประสานมิตร"], ["SKT140", "อังกฤษสอบเข้า ม.4", "🏫", "เตรียมอุดม · สวนกุหลาบ"],
        ["INNO", "STEM & AI วิจัย", "💡", "Innovative Research Project · ตีพิมพ์ · ประกวด"], ["STM120", "STEM & AI", "🤖", "ลงมือสร้างจริง ม.1–ม.3"],
        ["PY101", "Python Coding", "🐍", "เริ่มจากศูนย์ · สร้างงานจริง"], ["ACE110", "VIBE Coding", "⚡", "สร้างแอปจริงด้วย AI"],
        ["FDE310", "FDE", "🛠️", "ทำงานจริงกับลูกค้าด้วย AI · Forward Deployed Engineer", ["FDE — Forward Deployed Engineering", "FDE — Forward Deployed Engineering"]]] },
    { id: "tech", auto: true, e: "🚀", n: ["Coding, AI & robots — new courses", "เขียนโค้ด AI และหุ่นยนต์ — คอร์สใหม่"], kw: "tech", th: "โค้ด", c: ["#7C3AED", "#4F46E5", "#1C3FAE", "#0891B2", "#059669", "#DB2777"], tpl: "gradient",
      d: ["Vibe Coding Intensive · Python · AI Edge Computing · Physical AI", "Vibe Coding เข้มข้น · Python · AI Edge Computing · Physical AI"],
      k: [["VIB110", "Vibe Coding 1", "⚡", "พื้นฐาน · สร้างแอปแรกด้วย AI"], ["VIB210", "Vibe Coding 2", "🧩", "ระดับกลาง · ฐานข้อมูล ล็อกอิน ขึ้นออนไลน์"], ["VIB310", "Vibe Coding 3", "🚀", "ระดับสูง · AI Agent ทดสอบ เปิดตัวจริง"],
        ["PY101", "Python 1", "🐍", "เริ่มจากศูนย์ · สร้างงานจริง"], ["PY210", "Python 2", "🐍", "ระดับกลาง · ข้อมูลและงานอัตโนมัติ"], ["PY310", "Python 3", "🐍", "ระดับสูง · Async แพ็กเกจ API"],
        ["EDG250", "Edge AI", "📟", "รัน AI บนอุปกรณ์ขนาดเล็ก"], ["PAI320", "Physical AI", "🦾", "หุ่นยนต์ที่มองเห็น คิด ลงมือทำ"], ["FDE310", "FDE", "🛠️", "ทำงานจริงกับลูกค้าด้วย AI"]] },
    { id: "cu", auto: true, e: "🏛️", n: ["CU-AAT · CU-ATS · TBAT — Chula international programmes", "CU-AAT · CU-ATS · TBAT — หลักสูตรนานาชาติ จุฬาฯ"], kw: "cu", th: "จุฬา", c: ["#9D174D", "#1C3FAE", "#0F766E", "#B45309", "#4F46E5"], tpl: "gradient",
      d: ["Tests for Chula international engineering, science, business and medicine", "ข้อสอบยื่นหลักสูตรนานาชาติ จุฬาฯ สายวิศวะ วิทย์ บริหาร และแพทย์"],
      k: [["AAT210", "CU-AAT Math", "📐", "BBA · EBA · ISE · แพทย์ จุฬาฯ"], ["AAT220", "CU-AAT Verbal", "📖", "BBA · BALAC · JIPP"], ["ATS300", "CU-ATS", "⚗️", "ฟิสิกส์ + เคมี · วิศวะนานาชาติ จุฬาฯ"],
        ["TBT300", "TBAT", "🧪", "แพทย์ · ทันตะ จุฬาฯ"], ["IEL200", "IELTS", "🌍", "ภาษาอังกฤษสำหรับยื่น"]] },
    { id: "coach", auto: true, e: "🧭", n: ["University coaching & mentoring", "Coaching & Mentoring เข้ามหาลัย"], kw: "coach", th: "แนะแนว", c: ["#0F766E", "#1C3FAE", "#7C3AED", "#DB2777"], tpl: "gradient",
      d: ["M.2–M.6 · Thai & overseas universities · every track", "ม.2–ม.6 · มหาวิทยาลัยในไทยและต่างประเทศ · ทุกสาย"],
      k: [["MEN200", "ม.2–ม.6", "🧭", "โค้ชส่วนตัว วางแผนทุกปีจนเข้ามหาลัย"], ["MEN210", "สายแพทย์", "🩺", "แพทย์ ทันตะ เภสัช สัตวแพทย์"], ["MEN220", "สายวิศวะ", "⚙️", "วิศวะ วิทย์ คอมพิวเตอร์ AI"],
        ["MEN230", "สายบริหาร", "📈", "บริหาร เศรษฐศาสตร์ บัญชี BBA"], ["MEN240", "ต่างประเทศ", "✈️", "US · UK · ออสเตรเลีย · สิงคโปร์"], ["MEN250", "สายอื่น ๆ", "🎨", "นิติ รัฐศาสตร์ ภาษา นิเทศ สถาปัตย์"],
        ["PFL200", "Portfolio", "📁", "พอร์ต เรียงความ สัมภาษณ์"]] },
    { id: "m1", e: "🎒", n: ["Entrance to M.1", "ติวสอบเข้า ม.1"], kw: "m1", th: "ม.1", c: ["#0891B2", "#1C3FAE", "#7C3AED"], tpl: "gradient",
      d: ["English, maths and science for M.1 entrance", "อังกฤษ คณิต วิทย์ สำหรับสอบเข้า ม.1"],
      k: [["ENG140", "อังกฤษ ม.1", "📝", "EP · Gifted · ห้องเรียนพิเศษ"], ["MTH115", "คณิต ม.1", "➗", "เทคนิคคิดเร็ว + ข้อสอบเก่า"], ["SKM110", "คณิต-วิทย์", "🔬", "ห้องเรียนพิเศษ ม.1"],
        ["SKB110", "Bootcamp", "⚡", "GATE / EPLUS+ สวนกุหลาบ"], ["MTH120", "ป.4–ป.6", "🧮", "ปูพื้นคณิตให้แน่นก่อนสอบ"], ["ENG120", "ป.4–ป.6", "🔤", "ปูพื้นอังกฤษสู่ EP / ม.1"]] },
    { id: "m4", e: "🏫", n: ["Entrance to M.4", "ติวสอบเข้า ม.4"], kw: "m4", th: "ม.4", c: ["#7C3AED", "#DB2777", "#1C3FAE"], tpl: "gradient",
      d: ["Maths, science and English for M.4 entrance", "คณิต วิทย์ อังกฤษ สำหรับสอบเข้า ม.4"],
      k: [["MTH145", "คณิต ม.4", "📐", "ห้องวิทย์-คณิต · โจทย์ระดับแข่งขัน"], ["SKM140", "วิทย์-คณิต", "🧪", "ห้องเรียนพิเศษวิทย์-คณิต"], ["SKT140", "อังกฤษ ม.4", "📝", "GATE / EPLUS+ · เตรียมอุดม"],
        ["SCI130", "วิทย์ ม.ต้น", "🔬", "ทบทวนวิทย์ ม.1–ม.3 ให้ครบ"], ["PHY130", "ฟิสิกส์", "⚛️", "พื้นฐานฟิสิกส์ก่อนขึ้น ม.ปลาย"]] },
    { id: "lower", e: "📗", n: ["Lower secondary (M.1–M.3)", "ม.ต้น (ม.1–ม.3)"], kw: "junior", th: "ม.ต้น", c: ["#059669", "#0891B2", "#1C3FAE"], tpl: "gradient",
      d: ["School subjects for M.1–M.3", "วิชาในโรงเรียน ม.1–ม.3"],
      k: [["MTH130", "คณิต", "➗", "เข้าใจจริง ทำเกรดได้"], ["SCI130", "วิทย์", "🔬", "ทดลองจริง เข้าใจง่าย"], ["ENG130", "อังกฤษ", "🔤", "แกรมมาร์ + อ่าน + พูด"], ["PHY130", "ฟิสิกส์", "⚛️", "ม.2–ม.3"],
        ["STM120", "STEM & AI", "🤖", "สร้างโปรเจกต์ AI ของตัวเอง"], ["PY101", "เขียนโค้ด", "🐍", "Python สำหรับมือใหม่"]] },
    { id: "upper", e: "📘", n: ["Upper secondary (M.4–M.6)", "ม.ปลาย (ม.4–ม.6)"], kw: "senior", th: "ม.ปลาย", c: ["#1C3FAE", "#7C3AED", "#059669", "#DB2777"], tpl: "gradient",
      d: ["Strong school subjects + TCAS", "วิชาเข้มข้น ม.ปลาย + ปูทาง TCAS"],
      k: [["MTH230", "คณิต", "📐", "A-Level คณิต 1 · SAT · CU-AAT"], ["PHY230", "ฟิสิกส์", "⚛️", "A-Level ฟิสิกส์ · TPAT3"], ["CHM230", "เคมี", "⚗️", "A-Level เคมี · TBAT"], ["BIO230", "ชีวะ", "🧬", "A-Level ชีวะ · TBAT"],
        ["ENG230", "อังกฤษ", "📚", "TGAT1 · A-Level · ปูทาง IELTS"], ["ALV240", "A-Level", "🎯", "ติวเข้มก่อนสอบจริง"], ["TGT220", "TGAT/TPAT", "🧭", "TGAT + TPAT3 วิศวะ"]] },
    { id: "eng", e: "🔤", n: ["English", "ภาษาอังกฤษ"], kw: "eng", th: "อังกฤษ", c: ["#DB2777", "#7C3AED", "#0891B2"], tpl: "gradient",
      d: ["From primary to IELTS and TOEFL", "ตั้งแต่ประถมถึง IELTS / TOEFL"],
      k: [["ENG120", "ป.4–ป.6", "🔤", "ปูพื้นให้มั่นใจ"], ["ENG140", "สอบเข้า ม.1", "📝", "EP · Gifted · ห้องพิเศษ"], ["ENG130", "ม.ต้น", "📗", "ม.1–ม.3"], ["ENG160", "เข้มข้น ม.ต้น", "🔥", "แน่นก่อนขึ้น ม.ปลาย"], ["ENG230", "ม.ปลาย", "📘", "เชิงวิชาการ · TGAT1"], ["ENG260", "เข้มข้นพิเศษ", "🚀", "A-Level · IELTS · TOEFL"],
        ["IEL200", "IELTS", "🌍", "Band 6.5 → 7.5+"], ["TOF200", "TOEFL", "🗽", "TOEFL iBT ครบ 4 ทักษะ"], ["TFJ120", "TOEFL Junior", "🧒", "ป.5–ม.3 · คะแนนสากลครั้งแรก"], ["SAT220", "SAT", "🇺🇸", "Reading & Writing"], ["AAT220", "CU-AAT", "🏛️", "Verbal"]] },
    { id: "math", e: "➗", n: ["Maths", "คณิตศาสตร์"], kw: "math", th: "คณิต", c: ["#1C3FAE", "#0891B2", "#7C3AED"], tpl: "gradient",
      d: ["Every level, school to SAT", "ทุกระดับ ตั้งแต่ประถมถึง SAT"],
      k: [["MTH120", "ป.4–ป.6", "🧮", "ปูพื้นก่อนสอบเข้า ม.1"], ["MTH115", "สอบเข้า ม.1", "➗", "โจทย์ครบทุกแนว"], ["MTH130", "ม.ต้น", "📗", "ม.1–ม.3"], ["MTH160", "ขั้นสูง ม.ต้น", "🔥", "แน่นก่อนขึ้น ม.ปลาย"], ["MTH145", "สอบเข้า ม.4", "📐", "ห้องวิทย์-คณิต"],
        ["MTH230", "ม.ปลาย", "📘", "A-Level คณิต 1"], ["MTH260", "ขั้นสูง ม.ปลาย", "🚀", "A-Level คณิต 1 · SAT · CU-AAT"], ["SAT210", "SAT", "🇺🇸", "Digital SAT Math"], ["AAT210", "CU-AAT", "🏛️", "Math"], ["UKT320", "TMUA", "🇬🇧", "เข้ามหาวิทยาลัย UK"]] },
    { id: "sci", e: "🔬", n: ["Science", "วิทยาศาสตร์"], kw: "sci", th: "วิทย์", c: ["#059669", "#0891B2", "#7C3AED"], tpl: "gradient",
      d: ["Physics, chemistry, biology", "ฟิสิกส์ เคมี ชีวะ"],
      k: [["SCI130", "ม.ต้น", "🔬", "วิทย์ ม.1–ม.3"], ["PHY130", "ฟิสิกส์", "⚛️", "ม.2–ม.3"], ["PHY160", "ฟิสิกส์ขั้นสูง ม.ต้น", "🔥", "ม.1–ม.3 · แน่นก่อนขึ้น ม.ปลาย"], ["PHY230", "ฟิสิกส์ ม.ปลาย", "🚀", "A-Level · TPAT3"], ["PHY260", "ฟิสิกส์ขั้นสูง ม.ปลาย", "🚀", "A-Level · TPAT3 · CU-ATS"], ["CHM230", "เคมี", "⚗️", "A-Level · TBAT"],
        ["BIO230", "ชีวะ", "🧬", "A-Level · TBAT"], ["TBT300", "TBAT", "🧪", "วิทย์ภาคภาษาอังกฤษ"]] },
    { id: "tests", e: "🌏", n: ["International tests", "สอบอินเตอร์ (Standard tests)"], kw: "test", th: "ielts", c: ["#111827", "#1C3FAE", "#7C3AED"], tpl: "dark",
      d: ["IELTS, TOEFL, SAT, CU-AAT, TBAT, UCAT, TMUA", "IELTS TOEFL SAT CU-AAT TBAT UCAT TMUA"],
      k: [["IEL200", "IELTS", "🌍", "Band 7.5+"], ["TOF200", "TOEFL", "🗽", "TOEFL iBT"], ["TFJ120", "TOEFL Junior", "🧒", "ป.5–ม.3"], ["SAT210", "SAT Math", "🇺🇸", "เป้า 750+"], ["SAT220", "SAT EBRW", "📖", "Reading & Writing"],
        ["AAT210", "CU-AAT", "🏛️", "Math"], ["AAT220", "CU-AAT", "🏛️", "Verbal"], ["TBT300", "TBAT", "🧪", "วิทย์ภาคภาษาอังกฤษ"], ["UCT300", "UCAT", "🩺", "แพทย์ไทย / UK"], ["UKT320", "TMUA·ESAT", "🇬🇧", "มหาวิทยาลัย UK"]] },
    { id: "tcas", e: "🎓", n: ["TCAS & medicine", "TCAS และสายแพทย์"], kw: "tcas", th: "แพทย์", c: ["#DB2777", "#E11D48", "#7C3AED"], tpl: "gradient",
      d: ["A-Level, TGAT/TPAT, medicine, portfolio", "A-Level TGAT/TPAT แพทย์ พอร์ต"],
      k: [["ALV240", "A-Level", "🎯", "5 วิชาหลัก"], ["TGT220", "TGAT/TPAT3", "🧭", "วิศวะ · วิทย์"], ["TPT310", "กสพท", "🩺", "TPAT1 + สัมภาษณ์ MMI"], ["MMI210", "MMI พื้นฐาน", "🗣️", "ม.4–ม.5 · คิดและสื่อสารแบบว่าที่แพทย์"], ["MMI310", "MMI เข้มข้น", "⏱️", "ม.6 · ฝึกทีละสถานี จับเวลาจริง"], ["MMI320", "MMI English", "🌐", "หลักสูตรนานาชาติ · UK"], ["TBT300", "TBAT", "🧪", "หลักสูตรนานาชาติ"], ["ATS300", "CU-ATS", "⚗️", "ฟิสิกส์ + เคมี · วิศวะนานาชาติ จุฬาฯ"],
        ["UCT300", "UCAT", "🏥", "แพทย์ไทย / UK"], ["PFL200", "Portfolio", "📁", "พอร์ต · เรียงความ · สัมภาษณ์"]] },
    { id: "ai", e: "🤖", n: ["STEM & AI", "STEM & AI"], kw: "ai", th: "เอไอ", c: ["#7C3AED", "#0891B2", "#059669", "#1C3FAE"], tpl: "dark",
      d: ["Coding, AI, robots and apps", "เขียนโค้ด AI หุ่นยนต์ และแอป"],
      k: [["STM120", "STEM & AI", "🤖", "ม.1–ม.3 สร้างจริง"], ["SCR090", "เด็กเล็ก", "🧩", "Scratch สนุกเรียนโค้ด"], ["PY101", "Python", "🐍", "เริ่มจากศูนย์"], ["GEN120", "Gen AI", "✨", "ใช้ AI สร้างงานเป็น"],
        ["ACE110", "Vibe Coding", "⚡", "สร้างแอปจริงด้วย AI"], ["ML220", "ML", "🧠", "Machine Learning"], ["DS210", "Data", "📊", "วิทยาการข้อมูล"], ["ROB330", "หุ่นยนต์", "🦾", "ROS 2"], ["IOS220", "iOS app", "📱", "SwiftUI"]] },
    { id: "research", e: "💡", n: ["Research & Innovation", "วิจัยและนวัตกรรม"], kw: "research", th: "วิจัย", c: ["#CA8A04", "#EA580C", "#059669", "#7C3AED"], tpl: "gradient",
      d: ["From a question to a published project", "จากคำถาม สู่ผลงานที่ตีพิมพ์"],
      k: [["RES101", "นักวิจัยเยาว์", "🔬", "กระบวนการทางวิทยาศาสตร์"], ["INN120", "Design Thinking", "💡", "Innovation Sprint"], ["RES210", "ระเบียบวิธี", "📑", "วิจัย + ทบทวนวรรณกรรม"],
        ["RES320", "ตีพิมพ์", "✍️", "เขียนบทความวิชาการ"], ["RES330", "แข่งขัน", "🏆", "นำเสนอ + เวทีแข่งขัน"], ["ENT230", "Startup", "🚀", "ผู้ประกอบการเทคโนโลยี"], ["INNO", "1:1 Lab", "🧪", "แล็บนวัตกรรมเฉพาะบุคคล"]] }
  ];
  /* English words for the ready-made cards (shown to customers who choose English in the chat) */
  var PACK_EN_NEW = {"A-Level คณิต 1 · SAT · CU-AAT": "A-Level Maths 1 · SAT · CU-AAT", "ขั้นสูง ม.ต้น": "Advanced M.1–M.3", "ขั้นสูง ม.ปลาย": "Advanced M.4–M.6", "ฟิสิกส์ขั้นสูง ม.ต้น": "Advanced Physics M.1–M.3", "ม.1–ม.3 · แน่นก่อนขึ้น ม.ปลาย": "M.1–M.3 · strong before M.4", "ฟิสิกส์ขั้นสูง ม.ปลาย": "Advanced Physics M.4–M.6", "A-Level · TPAT3 · CU-ATS": "A-Level · TPAT3 · CU-ATS", "เข้มข้น ม.ต้น": "Intensive M.1–M.3", "แน่นก่อนขึ้น ม.ปลาย": "Strong English before M.4", "เข้มข้นพิเศษ": "Intensive+", "BBA · EBA · ISE · แพทย์ จุฬาฯ": "BBA · EBA · ISE · Chula medicine", "BBA · BALAC · JIPP": "BBA · BALAC · JIPP", "แพทย์ · ทันตะ จุฬาฯ": "Chula medicine · dentistry", "ภาษาอังกฤษสำหรับยื่น": "English score for applications", "ฟิสิกส์ + เคมี · วิศวะนานาชาติ จุฬาฯ": "Physics + Chemistry · Chula international engineering", "ม.4–ม.5 · คิดและสื่อสารแบบว่าที่แพทย์": "M.4–M.5 · think & speak like a doctor", "ม.6 · ฝึกทีละสถานี จับเวลาจริง": "M.6 · station by station, timed", "หลักสูตรนานาชาติ · UK": "International programmes · UK", "MMI พื้นฐาน": "MMI basics", "MMI เข้มข้น": "MMI intensive", "พื้นฐาน · สร้างแอปแรกด้วย AI": "Foundation · your first apps with AI", "ระดับกลาง · ฐานข้อมูล ล็อกอิน ขึ้นออนไลน์": "Intermediate · data, login, deploy", "ระดับสูง · AI Agent ทดสอบ เปิดตัวจริง": "Advanced · agents, tests, launch",
    "ระดับกลาง · ข้อมูลและงานอัตโนมัติ": "Intermediate · data & automation", "ระดับสูง · Async แพ็กเกจ API": "Advanced · async, packages, APIs", "รัน AI บนอุปกรณ์ขนาดเล็ก": "Run AI on small devices",
    "หุ่นยนต์ที่มองเห็น คิด ลงมือทำ": "Robots that see, think and act", "ทำงานจริงกับลูกค้าด้วย AI": "Real client work with AI"};
  var PACK_EN = {"Band 6.5 → 7.5+ ครบ 4 ทักษะ": "Band 6.5 → 7.5+ · all 4 skills", "Digital SAT · เป้า 750+": "Digital SAT · aim for 750+", "Reading & Writing · เป้า 700+": "Reading & Writing · aim for 700+", "อังกฤษสอบเข้า ม.1": "M.1 entrance English", "สวนกุหลาบ · ประสานมิตร": "Suankularb · Prasarnmit", "อังกฤษสอบเข้า ม.4": "M.4 entrance English", "เตรียมอุดม · สวนกุหลาบ": "Triam Udom · Suankularb", "STEM & AI วิจัย": "STEM & AI research", "Innovative Research Project · ตีพิมพ์ · ประกวด": "Innovative Research Project · publish · compete", "เริ่มจากศูนย์ · สร้างงานจริง": "From zero to real projects", "ทำงานจริงกับลูกค้าด้วย AI · Forward Deployed Engineer": "Real AI work with real clients · Forward Deployed Engineer", "สอบเข้า ม.1": "M.1 entrance", "EP · Gifted · ห้องพิเศษ — ทำข้อสอบจริงทุกสัปดาห์": "EP · Gifted · special classes — real tests every week", "โจทย์คณิตสอบเข้า ม.1 ครบทุกแนว": "Every kind of M.1 entrance maths problem", "สอบเข้า ม.4": "M.4 entrance", "ห้องเรียนพิเศษวิทย์-คณิต ม.4": "M.4 science-maths programmes", "คณิต ฟิสิกส์ เคมี ชีวะ อังกฤษ": "Maths, physics, chemistry, biology, English", "พาไปให้ถึง Band 7.5+": "Aim for Band 7.5+", "TOEFL iBT ครบ 4 ทักษะ": "TOEFL iBT — all 4 skills", "ป.5–ม.3 · คะแนนสากล": "Grades 5–9 · an international score", "Digital SAT Math เป้า 750+": "Digital SAT Math — aim for 750+", "ลงมือสร้างจริง ม.1–ม.3": "Build real projects · M.1–M.3", "เริ่มเขียนโค้ด": "Start coding", "Python ตั้งแต่ศูนย์": "Python from zero", "ม.2–ม.6": "M.2–M.6", "โค้ชส่วนตัว วางแผนทุกปีจนเข้ามหาลัย": "A personal coach, every year until university", "สายแพทย์": "Medicine", "แพทย์ ทันตะ เภสัช สัตวแพทย์": "Medicine, dentistry, pharmacy, vet", "สายวิศวะ": "Engineering", "วิศวะ วิทย์ คอมพิวเตอร์ AI": "Engineering, science, computing, AI", "สายบริหาร": "Business", "บริหาร เศรษฐศาสตร์ บัญชี BBA": "Business, economics, accounting, BBA", "ต่างประเทศ": "Abroad", "US · UK · ออสเตรเลีย · สิงคโปร์": "US · UK · Australia · Singapore", "สายอื่น ๆ": "Other tracks", "นิติ รัฐศาสตร์ ภาษา นิเทศ สถาปัตย์": "Law, politics, languages, media, architecture", "พอร์ต เรียงความ สัมภาษณ์": "Portfolio, essays, interviews", "อังกฤษ ม.1": "M.1 English", "EP · Gifted · ห้องเรียนพิเศษ": "EP · Gifted · special classes", "คณิต ม.1": "M.1 maths", "เทคนิคคิดเร็ว + ข้อสอบเก่า": "Fast methods + past papers", "คณิต-วิทย์": "Maths-science", "ห้องเรียนพิเศษ ม.1": "M.1 special programmes", "GATE / EPLUS+ สวนกุหลาบ": "GATE / EPLUS+ Suankularb", "ป.4–ป.6": "Grades 4–6", "ปูพื้นคณิตให้แน่นก่อนสอบ": "Strong maths basics before the exam", "ปูพื้นอังกฤษสู่ EP / ม.1": "English basics for EP / M.1", "คณิต ม.4": "M.4 maths", "ห้องวิทย์-คณิต · โจทย์ระดับแข่งขัน": "Science-maths classes · contest-level problems", "วิทย์-คณิต": "Science-maths", "ห้องเรียนพิเศษวิทย์-คณิต": "Science-maths programmes", "อังกฤษ ม.4": "M.4 English", "GATE / EPLUS+ · เตรียมอุดม": "GATE / EPLUS+ · Triam Udom", "วิทย์ ม.ต้น": "Lower secondary science", "ทบทวนวิทย์ ม.1–ม.3 ให้ครบ": "All of M.1–M.3 science", "ฟิสิกส์": "Physics", "พื้นฐานฟิสิกส์ก่อนขึ้น ม.ปลาย": "Physics basics before M.4", "คณิต": "Maths", "เข้าใจจริง ทำเกรดได้": "Real understanding, better grades", "วิทย์": "Science", "ทดลองจริง เข้าใจง่าย": "Hands-on and easy to follow", "อังกฤษ": "English", "แกรมมาร์ + อ่าน + พูด": "Grammar + reading + speaking", "ม.2–ม.3": "M.2–M.3", "สร้างโปรเจกต์ AI ของตัวเอง": "Build your own AI project", "เขียนโค้ด": "Coding", "Python สำหรับมือใหม่": "Python for beginners", "A-Level คณิต 1 · SAT · CU-AAT": "A-Level Maths 1 · SAT · CU-AAT", "A-Level ฟิสิกส์ · TPAT3": "A-Level Physics · TPAT3", "เคมี": "Chemistry", "A-Level เคมี · TBAT": "A-Level Chemistry · TBAT", "ชีวะ": "Biology", "A-Level ชีวะ · TBAT": "A-Level Biology · TBAT", "TGAT1 · A-Level · ปูทาง IELTS": "TGAT1 · A-Level · on the way to IELTS", "ติวเข้มก่อนสอบจริง": "Intensive before the real exam", "TGAT + TPAT3 วิศวะ": "TGAT + TPAT3 engineering", "ปูพื้นให้มั่นใจ": "Confident basics", "EP · Gifted · ห้องพิเศษ": "EP · Gifted · special classes", "ม.ต้น": "M.1–M.3", "ม.1–ม.3": "M.1–M.3", "ม.ปลาย": "M.4–M.6", "เชิงวิชาการ · TGAT1": "Academic · TGAT1", "ป.5–ม.3 · คะแนนสากลครั้งแรก": "Grades 5–9 · a first international score", "ปูพื้นก่อนสอบเข้า ม.1": "Basics before M.1 entrance", "โจทย์ครบทุกแนว": "Every kind of problem", "ห้องวิทย์-คณิต": "Science-maths classes", "A-Level คณิต 1": "A-Level Maths 1", "เข้ามหาวิทยาลัย UK": "UK university entry", "วิทย์ ม.1–ม.3": "Science M.1–M.3", "ฟิสิกส์ ม.ปลาย": "Upper secondary physics", "วิทย์ภาคภาษาอังกฤษ": "Science in English", "ป.5–ม.3": "Grades 5–9", "เป้า 750+": "Aim for 750+", "แพทย์ไทย / UK": "Medicine in Thailand / UK", "มหาวิทยาลัย UK": "UK universities", "5 วิชาหลัก": "5 core subjects", "วิศวะ · วิทย์": "Engineering · science", "กสพท": "Thai medical schools (กสพท)", "TPAT1 + สัมภาษณ์ MMI": "TPAT1 + MMI interview", "หลักสูตรนานาชาติ": "International programmes", "พอร์ต · เรียงความ · สัมภาษณ์": "Portfolio · essays · interviews", "ม.1–ม.3 สร้างจริง": "M.1–M.3 · build for real", "เด็กเล็ก": "Young learners", "Scratch สนุกเรียนโค้ด": "Coding is fun with Scratch", "เริ่มจากศูนย์": "From zero", "ใช้ AI สร้างงานเป็น": "Make things with AI", "สร้างแอปจริงด้วย AI": "Build a real app with AI", "วิทยาการข้อมูล": "Data science", "หุ่นยนต์": "Robotics", "นักวิจัยเยาว์": "Young researchers", "กระบวนการทางวิทยาศาสตร์": "The scientific method", "ระเบียบวิธี": "Methods", "วิจัย + ทบทวนวรรณกรรม": "Research + literature review", "ตีพิมพ์": "Publishing", "เขียนบทความวิชาการ": "Write an academic paper", "แข่งขัน": "Competitions", "นำเสนอ + เวทีแข่งขัน": "Presenting + competitions", "ผู้ประกอบการเทคโนโลยี": "Tech entrepreneurs", "แล็บนวัตกรรมเฉพาะบุคคล": "A personal innovation lab"};
  function enOf(t) { return PACK_EN[t] || PACK_EN_NEW[t] || (/[\u0E00-\u0E7F]/.test(t || "") ? "" : t || ""); }
  function enTitle(code) { var c = A.course(code); return c && c.title && typeof c.title === "object" ? String(c.title.en || "").slice(0, 60) : ""; }
  function enDesc(code) { var sc = siteCourse(code), t = sc && sc.text && typeof sc.text === "object" ? String(sc.text.en || "") : ""; return t.length > 200 ? t.slice(0, 200).replace(/\s+\S*$/, "") + "…" : t; }
  function packName(p) { return p.n[1]; }
  function packItem(p) {
    var cards = p.k.filter(function (x) { return A.course(x[0]) || x[4]; }).slice(0, 10).map(function (x, i) {
      var c = cardFor(x[0], i);
      if (!A.course(x[0]) && x[4]) c.title = x[4][1];          // a card for a programme that is not in the course list (e.g. FDE)
      c.color = p.c[i % p.c.length]; c.tag = x[1]; c.emoji = x[2]; c.line = x[3]; c.hours = ""; c.price = "";
      c.en = packCardEn(x);
      return c;
    });
    return { id: "", kind: "cards", name: packName(p), keyword: p.kw, data: { cards: cards, look: { tpl: p.tpl, size: "lg", btn: "fill" }, intro: p.e + " " + p.n[1] + " — " + p.d[1], en: packEn(p) } };
  }
  function packCardEn(x) { return { title: enTitle(x[0]) || (x[4] ? x[4][0] : ""), tag: enOf(x[1]).slice(0, 16), line: enOf(x[3]), desc: enDesc(x[0]) }; }
  function packEn(p) { return { name: p.n[0], intro: p.e + " " + p.n[0] + " — " + p.d[0] }; }
  /* sets added before English existed: the same set with English added (nothing else changes) */
  /* r77.014: cards made before a course had its text on the website (e.g. FDE) — staff fill them in one tap */
  function gapsOf(it) { return (it.data.cards || []).filter(function (c) { var sc = siteCourse(c.code); return sc && (!c.desc || (c.en && !c.en.desc)); }).length; }
  function needFill() { return S.lib.filter(function (it) { return it.kind === "cards" && gapsOf(it); }); }
  function fillCards(it) {
    var d = JSON.parse(JSON.stringify(it.data));
    d.cards.forEach(function (c) {
      var sc = siteCourse(c.code); if (!sc) return;
      if (!c.desc) { var t = th(sc.text); c.desc = t.length > 200 ? t.slice(0, 200).replace(/\s+\S*$/, "") + "…" : t; }
      if (!c.title || c.title === c.code || /^FDE — /.test(c.title)) c.title = th(sc.title).slice(0, 60);
      c.en = c.en || {}; if (!c.en.desc) c.en.desc = enDesc(c.code); if (!c.en.title) c.en.title = enTitle(c.code);
    });
    return A.api("POST", "line/lib/save", { id: it.id, kind: "cards", name: it.name, keyword: it.keyword, data: d }).then(function (r) { S.lib = S.lib.map(function (z) { return z.id === it.id ? r.item : z; }); });
  }
  function needEn() { return PACKS.map(function (p) { return [p, S.lib.filter(function (it) { return it.kind === "cards" && it.name === packName(p) && !(it.data.en && it.data.en.name); })[0]]; }).filter(function (x) { return x[1]; }); }
  function addEn(p, it) {
    var by = {}; p.k.forEach(function (x) { by[x[0]] = x; });
    var d = JSON.parse(JSON.stringify(it.data));
    d.cards.forEach(function (c) { if (by[c.code] && !c.en) c.en = packCardEn(by[c.code]); });
    d.en = packEn(p);
    return A.api("POST", "line/lib/save", { id: it.id, kind: "cards", name: it.name, keyword: it.keyword, data: d }).then(function (r) {
      S.lib = S.lib.map(function (z) { return z.id === it.id ? r.item : z; });
    });
  }
  /* a new ready-made set marked auto goes into the library by itself, once (deleted stays deleted) */
  function autoPacks(done) {
    var todo = PACKS.filter(function (p) { return p.auto && done.indexOf(p.id) < 0; });
    return todo.reduce(function (pr, p) {
      return pr.then(function () { return A.api("POST", "line/lib/autopack", { pack: p.id, item: packItem(p) }).then(function (r) {
        if (r.item) { S.lib.unshift(r.item); A.toast("✅ " + L("New set added to your library: ", "เพิ่มชุดใหม่เข้าคลังให้แล้ว: ") + L(p.n[0], p.n[1])); }
      }, function () {}); });
    }, Promise.resolve());
  }
  function packHas(p) { return S.lib.some(function (it) { return it.kind === "cards" && it.name === packName(p); }); }
  function addPack(p) {
    var it = packItem(p);
    var save = function (kw) { return A.api("POST", "line/lib/save", { id: "", kind: "cards", name: it.name, keyword: kw, data: it.data }); };
    return save(it.keyword).then(function (r) { return { r: r, kw: it.keyword }; }, function (e) {
      if (/word/i.test(e.message || "") || /คำ/.test(e.message || "")) return save("").then(function (r) { return { r: r, kw: "" }; });
      throw e;
    }).then(function (x) { if (x.r && x.r.item) S.lib.unshift(x.r.item); return x; });
  }
  function trashed(it) {
    S.lib = S.lib.filter(function (z) { return z.id !== it.id; }); if (S.main === it.id) S.main = "";
    S.trash.unshift(Object.assign({}, it, { deletedAt: Date.now() / 1000 }));
    A.toast("🗑 " + L("Moved to the trash — “Put back” is under the library", "ย้ายไปถังขยะแล้ว — กด “ใส่กลับ” ได้ใต้คลัง"));
  }
  function packsHtml() {
    var left = PACKS.filter(function (p) { return !packHas(p); }).length;
    return '<section class="box lk-packs"><header class="lk-lib__h"><h3>🎁 ' + L("Ready-made card sets", "ชุดการ์ดสำเร็จรูป") + ' <small class="muted">' + PACKS.length + L(" sets", " ชุด") + "</small></h3>" +
      (left ? '<button type="button" class="btn btn--primary" data-lk-packall>＋ ' + L("Add all " + left + " to my library", "เพิ่มทั้งหมด " + left + " ชุดเข้าคลัง") + "</button>" : "") + "</header>" +
      (needFill().length ? '<p class="lk-packs__en">📝 ' + L(needFill().length + " of your card sets have cards with no course details — customers see only the title.", "มี " + needFill().length + " ชุดในคลังที่การ์ดบางใบไม่มีรายละเอียดคอร์ส — ลูกค้าเห็นแค่ชื่อ") +
        ' <button type="button" class="linkbtn" data-lk-fill>' + L("Fill in from the website", "เติมรายละเอียดจากเว็บไซต์") + " ›</button></p>" : "") +
      (needEn().length ? '<p class="lk-packs__en">🌐 ' + L(needEn().length + " of your sets have no English yet — customers who choose English will see Thai cards.", "มี " + needEn().length + " ชุดในคลังที่ยังไม่มีภาษาอังกฤษ — ลูกค้าที่เลือกภาษาอังกฤษจะเห็นการ์ดภาษาไทย") +
        ' <button type="button" class="linkbtn" data-lk-adden>' + L("Add English", "เติมภาษาอังกฤษ") + " ›</button></p>" : "") +
      '<p class="muted small">' + L("Made for you: tap ＋ to put a set in your library, then 🚀 Send it — or customers type its word. You can edit every card after adding. No hours are shown.",
        "ทำไว้ให้แล้ว: กด ＋ เพื่อเพิ่มเข้าคลัง แล้วกด 🚀 ส่ง — หรือให้ลูกค้าพิมพ์คำเรียกเอง แก้ไขการ์ดได้ทุกใบหลังเพิ่ม (การ์ดไม่แสดงจำนวนชั่วโมง)") + "</p>" +
      '<div class="lk-packs__how"><div><b>👀 ' + L("How customers see them — always", "ลูกค้าเห็นได้ตลอด ไม่ต้องจำคำ") + "</b><ol>" +
        "<li>" + L("A “📚 Choose a category” button sits under every automatic reply, and on the ☰ menu card", "ปุ่ม “📚 เลือกหมวดคอร์ส” อยู่ใต้ทุกข้อความตอบกลับ และในการ์ด ☰ เมนู") + "</li>" +
        "<li>" + L("Or type a short word, Thai or English — small typos are fine: course / คอร์ส, math / คณิต, m1 / ม.1", "หรือพิมพ์คำสั้น ๆ ไทยหรืออังกฤษก็ได้ พิมพ์ผิดนิดหน่อยก็เข้าใจ: course / คอร์ส, math / คณิต, m1 / ม.1") + "</li>" +
        "<li>" + L("Best: put the category menu at the bottom of the chat — always on screen", "แนะนำ: ตั้งเมนูหมวดคอร์สไว้ด้านล่างแชท — เห็นตลอดเวลา") + "</li></ol></div>" +
        '<a class="btn btn--primary" href="#/linekit?t=menu&p=cats">📲 ' + L("Make the category menu", "ทำเมนูหมวดคอร์สด้านล่างแชท") + " ›</a></div>" +
      '<div class="lk-packs__g">' + PACKS.map(function (p) {
        var has = packHas(p), codes = p.k.filter(function (x) { return A.course(x[0]); });
        return '<article class="lk-pack' + (has ? " is-in" : "") + '" style="--a:' + p.c[0] + ";--b:" + (p.c[1] || darker(p.c[0])) + '">' +
          '<div class="lk-pack__top"><span class="lk-pack__e">' + p.e + "</span><span class=\"lk-pack__n\">" + codes.length + L(" cards", " ใบ") + "</span></div>" +
          "<h4>" + esc(L(p.n[0], p.n[1])) + "</h4><p>" + esc(L(p.d[0], p.d[1])) + "</p>" +
          '<div class="lk-pack__chips">' + codes.slice(0, 5).map(function (x) { return "<i>" + x[2] + " " + esc(x[1]) + "</i>"; }).join("") + (codes.length > 5 ? "<i>+" + (codes.length - 5) + "</i>" : "") + "</div>" +
          '<div class="lk-pack__f"><span>⌨️ <code>' + esc(p.kw) + "</code> " + L("or", "หรือ") + " <code>" + esc(p.th) + "</code></span>" +
          (has ? '<span class="lk-pack__ok">✓ ' + L("In my library", "อยู่ในคลังแล้ว") + '</span><span class="lk-pack__acts"><a class="btn btn--xs" href="#/linekit?t=cards&id=' + esc((S.lib.filter(function (z) { return z.kind === "cards" && z.name === packName(p); })[0] || {}).id || "") + '">✏️ ' + L("Edit", "แก้ไข") + '</a><button type="button" class="btn btn--xs btn--ghost" data-lk-packout="' + p.id + '">' + L("Take out", "เอาออก") + "</button></span>" : '<button type="button" class="btn btn--sm" data-lk-pack="' + p.id + '">＋ ' + L("Add", "เพิ่มเข้าคลัง") + "</button>") + "</div></article>";
      }).join("") + "</div></section>";
  }

  A.pages.linekit = function (params) {
    if (!A.isAdmin()) return A.pages.dashboard(new URLSearchParams());
    var g = function (k) { return (params && params.get && params.get(k)) || ""; };
    var tool = g("t") || "home", id = g("id"), go = g("go");
    return {
      title: L("LINE: menu & course cards", "LINE: เมนูและคอร์สในแชท"),
      html: A.lineTabs("linekit") + '<div class="lk" data-lk><p class="muted">' + L("Loading…", "กำลังโหลด…") + "</p></div>",
      after: function () {
        Promise.all([A.api("GET", "line/lib"), A.api("GET", "line/kit")]).then(function (x) {
          var lib = x[0], d = x[1];
          S = { lib: lib.items, trash: lib.trash || [], removed: [], rm: null, main: lib.main, season: lib.season, conf: d.config, cfg: d.config, enquiries: d.enquiries, people: d.people || [], site: d.site || lib.site || "",
            tool: tool, go: go, pre: g("p") === "cats" ? "cats" : "", picked: {}, q: "", filter: "new", dirty: false, to: "all", kind: "all", item: null };
          A.db.enquiriesNew = d.enquiries.filter(function (q) { return q.status === "new"; }).length;
          if (tool === "cards") {
            var it = S.lib.filter(function (z) { return z.id === id && z.kind === "cards"; })[0];
            S.item = it ? JSON.parse(JSON.stringify(it)) : { id: "", kind: "cards", name: "", keyword: "", data: { cards: [], look: { tpl: "gradient", size: "lg", btn: "fill" }, intro: "" } };
            S.cfg = { cards: S.item.data.cards, look: S.item.data.look || {}, intro: S.item.data.intro || "", form: d.config.form, qr: d.config.qr };
          }
          if (tool === "menu") S.item = S.lib.filter(function (z) { return z.id === id && z.kind === "menu"; })[0] || null;
          draw();
          if (tool === "home") autoPacks(lib.autoPacks || []).then(function () { if (S.tool === "home") draw(); });
        }).catch(function (e) { var el = $("[data-lk]"); if (el) el.innerHTML = '<p class="alert">' + esc(e.message) + "</p>"; });
      }
    };
  };

  /* ------------------------------------------------------------ page frame */
  function draw() {
    var el = $("[data-lk]"); if (!el || !S) return;
    var T = { cards: ["🃏", L("Course-card set", "ชุดการ์ดคอร์ส")], menu: ["📲", L("Menu at the bottom of the chat", "เมนูด้านล่างแชท")], reply: ["💬", L("Words customers type", "คำที่ลูกค้าพิมพ์")], forms: ["📝", L("Enrolment forms", "ใบสมัครเรียน")] };
    if (S.tool === "home" || !T[S.tool]) { el.innerHTML = '<div data-lk-body></div>'; home($("[data-lk-body]", el)); return; }
    el.innerHTML = '<div class="lk-crumb"><a href="#/linekit" class="btn btn--sm" data-lk-back>‹ ' + L("Back to my LINE library", "กลับไปที่คลัง LINE") + '</a><b>' + T[S.tool][0] + " " + esc(T[S.tool][1]) +
      (S.item && S.item.name ? ' · <span class="muted">' + esc(S.item.name) + "</span>" : "") + "</b></div><div data-lk-body></div>";
    $("[data-lk-back]", el).onclick = function (e) { if (S.dirty && !confirm(L("Leave without saving?", "ออกโดยไม่บันทึกไหม? การแก้ไขที่ยังไม่บันทึกจะหายไป"))) e.preventDefault(); };
    var body = $("[data-lk-body]", el);
    body.oninput = body.onchange = body.onclick = body.onkeydown = null;   // each tool sets its own handlers
    if (S.tool === "menu") {
      body.innerHTML = '<section class="box sea" data-sea></section>';
      A.seasonMount($("[data-sea]", body), { item: S.item, go: +S.go || 0, preset: S.pre || "", onSaved: function (it) { S.item = it; history.replaceState(null, "", "#/linekit?t=menu&id=" + it.id); } });
    }
    else if (S.tool === "cards") cardsTool(body);
    else if (S.tool === "reply") { S.cfg = S.conf; replyTool(body); }
    else { S.cfg = S.conf; formsTool(body); }
  }

  /* ------------------------------------------------------------ 🏠 home: what customers see now + my library */
  function ago(ts) { if (!ts) return ""; try { return new Date(ts * 1000).toLocaleDateString(A.lang === "th" ? "th-TH" : "en-GB", { day: "numeric", month: "short", year: "numeric" }); } catch (e) { return ""; } }
  function miniCards(it) {
    var cs = (it.data && it.data.cards || []).slice(0, 3);
    if (!cs.length) return '<span class="lk-it__empty">🃏</span>';
    return '<span class="lk-it__cards">' + cs.map(function (c, k) { return '<i style="background:linear-gradient(135deg,' + c.color + "," + darker(c.color) + ");--k:" + k + '"><em>' + esc(c.emoji || "📘") + "</em><b>" + esc(shortT(c.title, 16)) + "</b></i>"; }).join("") + "</span>";
  }
  function bottomMenuHtml() {      // what is under the chat right now — one menu at a time
    var se = S.season, it = se && se.libId ? S.lib.filter(function (z) { return z.id === se.libId; })[0] : null;
    var pic = se ? (it && it.thumb ? it.thumb : "") : "../assets/images/line/richmenu.jpg?v=77005";
    return '<section class="box lk-rm">' + (pic ? '<img src="' + esc(pic) + '" alt="" class="lk-rm__pic">' : '<span class="lk-rm__pic lk-rm__pic--own">📲</span>') +
      '<div class="lk-rm__b"><p class="lk-rm__k">' + L("Menu under the chat now", "เมนูด้านล่างแชทตอนนี้") + ' <span class="lk-rm__st" data-lk-rmst>…</span></p>' +
      "<h3>" + (se ? "🎨 " + esc(se.title) + ' <small class="muted">' + L("your own menu", "เมนูที่ออกแบบเอง") + " · " + (se.mode === "all" ? L("everyone", "ทุกคน") : L(se.count + " people", se.count + " คน")) + (se.until ? " · " + L("until ", "ถึง ") + esc(se.until) : "") + "</small>"
        : "🧩 " + L("Standard menu · 6 buttons", "เมนูมาตรฐาน 6 ปุ่ม")) + "</h3>" +
      '<p class="muted small">' + L("LINE shows one menu under the chat at a time. It folds down while the customer types — tapping the bar at the bottom (“" + (se ? se.title : "เมนู · Menu").slice(0, 14) + "”) opens it again.",
        "LINE แสดงเมนูด้านล่างแชทได้ทีละ 1 เมนู เมื่อลูกค้าเปิดคีย์บอร์ดพิมพ์ เมนูจะพับลง แตะแถบ “" + (se ? se.title : "เมนู · Menu").slice(0, 14) + "” ด้านล่างสุดเพื่อเปิดอีกครั้ง") + "</p>" +
      '<div class="btnrow">' + (se
        ? '<a class="btn btn--primary" href="#/linekit?t=menu' + (se.libId ? "&id=" + esc(se.libId) : "") + '">✏️ ' + L("Change this menu", "แก้ไขเมนูนี้") + "</a>" +
          '<button type="button" class="btn btn--ghost" data-act="line-richmenu">' + L("Use the standard 6-button menu instead", "เปลี่ยนเป็นเมนูมาตรฐาน 6 ปุ่ม") + "</button>"
        : '<button type="button" class="btn btn--primary" data-act="line-richmenu">🧩 ' + L("Put the standard menu in LINE", "ตั้งเมนูมาตรฐานใน LINE") + "</button>" +
          '<a class="btn btn--ghost" href="#/linekit?t=menu">🎨 ' + L("Use my own menu", "ใช้เมนูที่ออกแบบเอง") + " ›</a>") + "</div></div></section>";
  }
  function bottomMenuState(root) {         // asks LINE what customers really see
    var el = $("[data-lk-rmst]", root); if (!el) return;
    A.api("GET", "line/season?check=1&quick=1").then(function (r) {
      var se = S.season, want = se && se.mode === "all" ? "festival" : "normal";
      if (!r.ok) { el.className = "lk-rm__st is-no"; el.textContent = L("LINE not connected", "ยังไม่ได้เชื่อม LINE"); return; }
      if (r.default === "none") { el.className = "lk-rm__st is-bad"; el.textContent = "⚠️ " + L("no menu in LINE — customers see nothing", "ไม่มีเมนูใน LINE — ลูกค้าไม่เห็นเมนู"); return; }
      if (se && se.mode !== "all") { el.className = "lk-rm__st is-ok"; el.textContent = "✓ " + L("in LINE", "ใช้อยู่ใน LINE"); return; }
      el.className = "lk-rm__st " + (r.default === want ? "is-ok" : "is-bad");
      el.textContent = r.default === want ? "✓ " + L("checked with LINE: showing", "ตรวจกับ LINE แล้ว: แสดงอยู่") : "⚠️ " + L("LINE shows a different menu — press the button again", "LINE แสดงเมนูอื่นอยู่ — กดปุ่มด้านล่างอีกครั้ง");
    }).catch(function () { el.textContent = ""; });
  }
  function trashHtml() {
    if (!S.trash.length) return "";
    return '<details class="box lk-trash"' + (S.trashOpen ? " open" : "") + '><summary>🗑 ' + L("Trash", "ถังขยะ") + ' <small class="muted">' + S.trash.length + L(" items · put back any time", " รายการ · ใส่กลับได้ตลอด") + "</small></summary>" +
      '<ul class="lk-trash__l">' + S.trash.map(function (it) {
        return '<li data-lk-tr="' + esc(it.id) + '"><span>' + (it.kind === "menu" ? "📲" : "🃏") + " <b>" + esc(it.name) + '</b> <small class="muted">' + L("deleted ", "ลบเมื่อ ") + esc(ago(it.deletedAt)) + "</small></span>" +
          '<button type="button" class="btn btn--sm btn--primary" data-lk-restore>↩ ' + L("Put back", "ใส่กลับ") + "</button>" +
          '<button type="button" class="btn btn--sm btn--ghost is-danger" data-lk-purge>' + L("Delete for good", "ลบถาวร") + "</button></li>";
      }).join("") + "</ul></details>";
  }
  function home(body) {
    var se = S.season, n = S.enquiries.filter(function (q) { return q.status === "new"; }).length;
    var items = S.lib.filter(function (it) { return S.kind === "all" || it.kind === S.kind; });
    var words = S.lib.filter(function (it) { return it.keyword; });
    body.innerHTML =
      bottomMenuHtml() +
      '<section class="lk-how"><h2>' + L("Your LINE in 3 steps", "LINE ของ DeepDistrict ใน 3 ขั้น") + '</h2><ol>' +
        "<li><b>1</b><span><strong>" + L("Make", "สร้าง") + "</strong>" + L("a chat menu or a set of course cards", "เมนูด้านล่างแชท หรือชุดการ์ดคอร์ส") + "</span></li>" +
        "<li><b>2</b><span><strong>" + L("Keep", "เก็บในคลัง") + "</strong>" + L("use again, change, copy or delete any time", "ใช้ซ้ำ แก้ไข ทำสำเนา หรือลบได้ตลอด") + "</span></li>" +
        "<li><b>3</b><span><strong>" + L("Send", "ส่ง") + "</strong>" + L("to everyone / chosen people — or customers type its word", "ให้ทุกคน / บางคน — หรือให้ลูกค้าพิมพ์คำเรียกเอง") + "</span></li></ol></section>" +
      '<section class="lk-now">' +
        '<a class="lk-now__t" href="#/linekit?t=menu' + (se && se.libId ? "&id=" + esc(se.libId) : "") + '"><span>📲</span><div><small>' + L("Chat menu now", "เมนูด้านล่างแชทตอนนี้") + "</small><b>" + (se ? esc(se.title) : L("Normal menu", "เมนูปกติ")) + "</b><em>" + (se ? (se.mode === "all" ? L("everyone", "ทุกคน") : L(se.count + " people", se.count + " คน")) : L("everyone", "ทุกคน")) + "</em></div></a>" +
        '<a class="lk-now__t" href="#/linekit?t=reply"><span>💬</span><div><small>' + L("Words customers type", "คำที่ลูกค้าพิมพ์เรียก") + "</small><b>" + (words.length ? words.length + L(" words", " คำ") : L("none yet", "ยังไม่มี")) + "</b><em>" + esc(words.slice(0, 3).map(function (w) { return "“" + w.keyword + "”"; }).join(" ")) + "</em></div></a>" +
        '<a class="lk-now__t' + (n ? " is-hot" : "") + '" href="#/linekit?t=forms"><span>📝</span><div><small>' + L("Enrolment forms", "ใบสมัครเรียน") + "</small><b>" + (n ? n + L(" new", " ใบใหม่") : L("no new forms", "ไม่มีใบใหม่")) + "</b><em>" + (S.conf.form.on ? L("form open", "เปิดรับอยู่") : L("form closed", "ปิดรับอยู่")) + "</em></div></a></section>" +
      '<section class="box lk-lib"><header class="lk-lib__h"><h3>📚 ' + L("My LINE library", "คลังของฉัน") + ' <small class="muted">' + S.lib.length + L(" items", " รายการ") + "</small></h3>" +
        '<div class="btnrow"><a class="btn btn--primary" href="#/linekit?t=menu">＋ 📲 ' + L("New chat menu", "เมนูใหม่") + '</a><a class="btn btn--primary" href="#/linekit?t=cards">＋ 🃏 ' + L("New course cards", "ชุดการ์ดใหม่") + "</a></div></header>" +
        '<nav class="lk__filter">' + [["all", L("All", "ทั้งหมด")], ["menu", "📲 " + L("Menus", "เมนู")], ["cards", "🃏 " + L("Course cards", "การ์ดคอร์ส")]].map(function (k) {
          return '<button type="button" class="chip' + (S.kind === k[0] ? " is-on" : "") + '" data-lk-kind="' + k[0] + '">' + k[1] + "</button>"; }).join("") + "</nav>" +
        (items.length ? '<div class="lk-items">' + items.map(function (it) {
          var main = it.kind === "cards" && S.main === it.id, live = it.kind === "menu" && se && se.libId === it.id;
          return '<article class="lk-it lk-it--' + it.kind + '" data-lk-it="' + esc(it.id) + '">' +
            '<a class="lk-it__pic" href="#/linekit?t=' + it.kind + "&id=" + esc(it.id) + '">' + (it.thumb ? '<img alt="" src="' + esc(it.thumb) + '">' : miniCards(it)) + "</a>" +
            '<div class="lk-it__b"><p class="lk-it__type">' + (it.kind === "menu" ? "📲 " + L("Chat menu", "เมนูด้านล่างแชท") : "🃏 " + L("Course cards", "การ์ดคอร์ส") + " · " + (it.data.cards || []).length + L("", " ใบ")) +
              (main ? ' <span class="lk-badge lk-badge--main">⭐ ' + L("main set", "ชุดหลัก") + "</span>" : "") + (live ? ' <span class="lk-badge lk-badge--live">● ' + L("in LINE now", "ใช้อยู่ตอนนี้") + "</span>" : "") + "</p>" +
              "<h4>" + esc(it.name) + "</h4>" +
              '<p class="lk-it__kw">' + (it.keyword ? L("Customers type ", "ลูกค้าพิมพ์ ") + "<code>" + esc(it.keyword) + "</code>" + L(" to get it", " เพื่อเรียก") : '<span class="muted">' + L("No word yet — only sent by staff", "ยังไม่มีคำเรียก — ส่งโดยเจ้าหน้าที่เท่านั้น") + "</span>") + "</p>" +
              '<p class="muted small">' + L("Changed ", "แก้ล่าสุด ") + esc(ago(it.updated)) + (it.sent ? " · " + L("sent ", "ส่งล่าสุด ") + esc(ago(it.sent.at)) : "") + "</p></div>" +
            '<div class="lk-it__act"><a class="btn btn--sm btn--primary" href="#/linekit?t=' + it.kind + "&id=" + esc(it.id) + "&go=" + (it.kind === "menu" ? "4" : "send") + '">🚀 ' + L("Send", "ส่ง") + "</a>" +
              '<a class="btn btn--sm" href="#/linekit?t=' + it.kind + "&id=" + esc(it.id) + '">✏️ ' + L("Edit", "แก้ไข") + "</a>" +
              '<button type="button" class="btn btn--sm" data-lk-copyit>⧉ ' + L("Copy", "ทำสำเนา") + "</button>" +
              '<button type="button" class="btn btn--sm btn--ghost lk-del" data-lk-delit title="' + esc(L("Move to the trash — you can put it back", "ย้ายไปถังขยะ — ใส่กลับได้")) + '">🗑 ' + L("Delete", "ลบ") + "</button>" +
              (it.kind === "cards" && !main ? '<details class="lk-more"><summary class="btn btn--sm btn--ghost" title="' + esc(L("More", "เพิ่มเติม")) + '">⋯</summary><div class="lk-more__m">' +
                '<button type="button" data-lk-main>⭐ ' + L("Use for auto reply & form", "ใช้เป็นชุดหลัก (ตอบอัตโนมัติ/ใบสมัคร)") + "</button></div></details>" : "") + "</div></article>";
        }).join("") + "</div>"
          : '<div class="lk-emptylib"><p>' + L("Nothing saved yet. Make your first menu or set of course cards — it is kept here to use again.", "ยังไม่มีอะไรในคลัง สร้างเมนูหรือชุดการ์ดแรกได้เลย จะเก็บไว้ที่นี่ใช้ซ้ำได้") + "</p></div>") + "</section>" + trashHtml() + packsHtml() +
      '<section class="box lk-ask"><h3>🙋 ' + L("How customers get them — without staff", "ลูกค้าเรียกเองได้ยังไง — ไม่ต้องรอเจ้าหน้าที่") + "</h3>" +
        '<div class="lk-ask__g"><div><ol class="lk-ask__l">' +
          "<li><code>เมนู</code> → " + L("a card with big buttons + a button for every item that has a word", "การ์ดปุ่มใหญ่ + ปุ่มของทุกรายการในคลังที่มีคำเรียก") + "</li>" +
          (words.length ? words.map(function (w) { return "<li><code>" + esc(w.keyword) + "</code> → " + (w.kind === "menu" ? "📲 " + L("the menu picture to tap", "รูปเมนูที่แตะได้") : "🃏 " + L("the course cards", "การ์ดคอร์ส")) + " “" + esc(w.name) + "”</li>"; }).join("")
            : "<li class=\"muted\">" + L("Give an item a word (Edit → word customers type) and it appears here.", "ใส่คำเรียกให้รายการในคลัง (แก้ไข → คำที่ลูกค้าพิมพ์) แล้วจะขึ้นที่นี่") + "</li>") +
          (words.filter(function (w) { return w.kind === "cards"; }).length > 1 ? "<li><code>course</code> · <code>คอร์ส</code> · <code>หมวด</code> → 📚 " + L("a colourful tile menu of every card set — tap a tile to see its courses", "เมนูหมวดคอร์สแบบแตะได้ (ทุกชุดการ์ดที่มีคำเรียก) แตะหมวดไหนก็เปิดการ์ดชุดนั้น") + "</li>" : "") +
          "<li><code>สมัครเรียน</code> → 📝 " + L("their own form link (no LINE ID to type)", "ลิงก์ใบสมัครของเขาเอง (ไม่ต้องพิมพ์ LINE ID)") + "</li>" +
          "<li><code>ตาราง</code> · <code>ชั่วโมง</code> · <code>สรุป</code> → " + L("for connected parents and learners", "สำหรับผู้ปกครอง/นักเรียนที่เชื่อม LINE แล้ว") + "</li></ol>" +
          '<p class="muted small">' + L("Every automatic reply has tap-buttons under it, so customers rarely need to type. Replies are free.", "ทุกคำตอบอัตโนมัติมีปุ่มให้แตะด้านล่าง ลูกค้าแทบไม่ต้องพิมพ์ การตอบกลับไม่เสียโควตา") + "</p></div>" +
          phone('<p class="phone__msg phone__msg--me">เมนู</p><div class="phone__card"><b>สวัสดีค่ะ 👋</b><div class="phone__tiles"><i>📚 คอร์สแนะนำ</i><i>📝 สมัครเรียน</i><i>🔗 เชื่อมข้อมูล</i><i>💬 เจ้าหน้าที่</i></div></div>',
            '<div class="phone__qr">' + words.slice(0, 6).map(function (w) { return "<span>" + (w.kind === "menu" ? "📲 " : "🃏 ") + esc(shortT(w.name, 16)) + "</span>"; }).join("") + "<span>📝 สมัครเรียน</span><span>💬 คุยกับเจ้าหน้าที่</span></div>") + "</div></section>";
    bottomMenuState(body);
    body.onclick = function (e) {
      var tr = e.target.closest("[data-lk-restore],[data-lk-purge]");
      if (tr) {
        var tid = tr.closest("[data-lk-tr]").getAttribute("data-lk-tr"), tit = S.trash.filter(function (z) { return z.id === tid; })[0];
        if (tr.hasAttribute("data-lk-purge") && !confirm(L("Delete “" + tit.name + "” for good? This cannot be undone.", "ลบ “" + tit.name + "” ถาวรไหม? ลบแล้วกู้คืนไม่ได้"))) return;
        tr.disabled = true; S.trashOpen = true;
        A.api("POST", tr.hasAttribute("data-lk-purge") ? "line/lib/purge" : "line/lib/restore", { id: tid }).then(function (r) {
          S.trash = S.trash.filter(function (z) { return z.id !== tid; });
          if (r.item) { S.lib.unshift(r.item); A.toast("↩ " + L("Put back in the library", "ใส่กลับเข้าคลังแล้ว") + (tit.keyword && !r.item.keyword ? " · " + L("its word is used by another item — add a new word", "คำเรียกซ้ำกับรายการอื่น ใส่คำใหม่ได้ที่ แก้ไข") : "")); }
          else A.toast("🗑 " + L("Deleted for good", "ลบถาวรแล้ว"));
          home(body);
        }).catch(function (er) { tr.disabled = false; A.toast(er.message, "err"); });
        return;
      }
      var po = e.target.closest("[data-lk-packout]");
      if (po) {
        var pp = PACKS.filter(function (p) { return p.id === po.getAttribute("data-lk-packout"); })[0], pit = pp && S.lib.filter(function (z) { return z.kind === "cards" && z.name === packName(pp); })[0];
        if (!pit || !confirm(L("Take “" + pit.name + "” out of your library? It goes to the trash — you can put it back or add it again.", "เอา “" + pit.name + "” ออกจากคลังไหม? จะย้ายไปถังขยะ ใส่กลับหรือเพิ่มใหม่ได้"))) return;
        po.disabled = true;
        A.api("POST", "line/lib/delete", { id: pit.id }).then(function () { trashed(pit); home(body); }).catch(function (er) { po.disabled = false; A.toast(er.message, "err"); });
        return;
      }
      var k = e.target.closest("[data-lk-kind]"); if (k) { S.kind = k.getAttribute("data-lk-kind"); home(body); return; }
      var fb = e.target.closest("[data-lk-fill]");
      if (fb) {
        fb.disabled = true; fb.textContent = L("Filling…", "กำลังเติม…");
        needFill().reduce(function (pr, it) { return pr.then(function () { return fillCards(it); }); }, Promise.resolve())
          .then(function () { A.toast("✅ " + L("Course details added — your own words were kept", "เติมรายละเอียดคอร์สแล้ว — ข้อความที่แก้เองยังอยู่ครบ")); draw(); })
          .catch(function (er) { A.toast(er.message, "err"); draw(); });
        return;
      }
      var ae = e.target.closest("[data-lk-adden]");
      if (ae) {
        ae.disabled = true; ae.textContent = L("Adding…", "กำลังเติม…");
        needEn().reduce(function (pr, x) { return pr.then(function () { return addEn(x[0], x[1]); }); }, Promise.resolve())
          .then(function () { A.toast("✅ " + L("English added — nothing else changed", "เติมภาษาอังกฤษแล้ว — ส่วนอื่นเหมือนเดิม")); draw(); })
          .catch(function (er) { A.toast(er.message, "err"); draw(); });
        return;
      }
      var pk = e.target.closest("[data-lk-pack],[data-lk-packall]");
      if (pk) {
        var list = pk.hasAttribute("data-lk-packall") ? PACKS.filter(function (p) { return !packHas(p); }).reverse() : PACKS.filter(function (p) { return p.id === pk.getAttribute("data-lk-pack"); });
        pk.disabled = true; pk.textContent = "⏳ " + L("Adding…", "กำลังเพิ่ม…");
        var noWord = [], n = 0;
        list.reduce(function (pr, p) { return pr.then(function () { return addPack(p).then(function (x) { n++; if (!x.kw) noWord.push(p.n[1]); }); }); }, Promise.resolve()).then(function () {
          A.toast("✅ " + L("Added " + n + " set(s) to your library", "เพิ่มเข้าคลังแล้ว " + n + " ชุด") + (noWord.length ? " · " + L("word already used for: ", "คำเรียกซ้ำกับของเดิม ใส่คำใหม่เองได้: ") + noWord.join(", ") : ""));
          home(body);
        }).catch(function (er) { A.toast(er.message, "err"); home(body); });
        return;
      }
      var t = e.target.closest("[data-lk-copyit],[data-lk-delit],[data-lk-main]"); if (!t) return;
      var art = t.closest("[data-lk-it]"), id = art.getAttribute("data-lk-it"), it = S.lib.filter(function (z) { return z.id === id; })[0];
      if (t.hasAttribute("data-lk-delit")) {
        if (!confirm(L("Delete “" + it.name + "”?\nIt goes to the trash at the bottom of the library — you can put it back.", "ลบ “" + it.name + "” ไหม?\nจะย้ายไปถังขยะ (ใต้คลัง) ใส่กลับได้"))) return;
      }
      t.disabled = true;
      var call = t.hasAttribute("data-lk-copyit") ? A.api("POST", "line/lib/copy", { id: id }) : t.hasAttribute("data-lk-main") ? A.api("POST", "line/lib/main", { id: id }) : A.api("POST", "line/lib/delete", { id: id });
      call.then(function (r) {
        if (t.hasAttribute("data-lk-copyit")) { S.lib.unshift(r.item); A.toast("✅ " + L("Copied — the copy is first in the list", "ทำสำเนาแล้ว — สำเนาอยู่บนสุด")); }
        else if (t.hasAttribute("data-lk-main")) { S.main = id; A.toast("⭐ " + L("Main set changed", "ตั้งเป็นชุดหลักแล้ว")); }
        else trashed(it);
        home(body);
      }).catch(function (er) { t.disabled = false; A.toast(er.message, "err"); });
    };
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
    body.innerHTML = '<div class="lk-ed"><label class="field lk-ed__name"><span>' + L("Name of this set (only staff see it)", "ชื่อชุดนี้ (เห็นเฉพาะเจ้าหน้าที่)") + '</span><input data-lk-name maxlength="60" value="' + esc(S.item.name) + '" placeholder="' + esc(L("e.g. Lower-secondary courses", "เช่น คอร์ส ม.ต้น")) + '"></label>' +
      '<label class="field lk-ed__kw"><span>' + L("Word customers type to get these cards (optional)", "คำที่ลูกค้าพิมพ์เพื่อเรียกการ์ดชุดนี้ (ไม่ใส่ก็ได้)") + '</span><input data-lk-kw maxlength="30" value="' + esc(S.item.keyword) + '" placeholder="' + esc(L("e.g. M.1", "เช่น ม.ต้น")) + '"></label>' +
      '<button type="button" class="btn btn--primary" data-lk-save>💾 ' + L("Save to my library", "บันทึกลงคลัง") + '</button><span class="muted small" data-lk-saved>' + (S.dirty ? L("Not saved yet", "ยังไม่ได้บันทึก") : S.item.id ? "✓ " + L("Saved", "บันทึกแล้ว") : L("Not saved yet", "ยังไม่ได้บันทึก")) + "</span></div>" +
      '<div class="lk__grid"><div class="lk__main">' +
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
      (S.removed.length ? '<div class="lk__undo"><span>' + L("Taken out:", "เอาออกแล้ว:") + "</span>" + S.removed.map(function (r, k) { return '<button type="button" class="btn btn--xs" data-lk-putback="' + k + '">↩ ' + esc(r.c.title) + "</button>"; }).join("") + "</div>" : "") +
      (S.cfg.cards.length ? '<div class="lk__cards">' + S.cfg.cards.map(function (c, i) {
        return '<details class="lk__card" data-lk-card="' + i + '"><summary><span class="lk__dot" style="background:' + esc(c.color) + '">' + esc(c.emoji) + "</span><b>" + esc(c.title) + "</b><code>" + esc(c.code) + "</code>" +
          '<span class="lk__mv"><button type="button" class="btn btn--xs" data-lk-mv="-1" title="' + esc(L("Move up", "เลื่อนขึ้น")) + '">↑</button><button type="button" class="btn btn--xs" data-lk-mv="1" title="' + esc(L("Move down", "เลื่อนลง")) + '">↓</button><button type="button" class="btn btn--xs" data-lk-dup title="' + esc(L("Copy this card", "ทำสำเนาการ์ดนี้")) + '">⧉</button><button type="button" class="btn btn--xs btn--ghost" data-lk-rm title="' + esc(L("Take out (you can put it back)", "เอาออก (ใส่กลับได้)")) + '">✕</button></span></summary>' +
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
      "</section>" +
      '<section class="box" id="lk-send"><h3 class="lk__h"><i>4</i>' + L("Send the cards in the chat", "ส่งการ์ดเข้าแชท") + "</h3>" +
      '<p class="muted small">' + L("Saved cards are also the answers of the auto reply — people can see them any time, free. Sending them now is a push message: it counts one message per person in your LINE plan.",
        "การ์ดที่บันทึกแล้วจะใช้ตอบอัตโนมัติด้วย ลูกค้าเรียกดูเองได้ตลอดโดยไม่เสียโควตา การส่งตอนนี้เป็นข้อความ push นับโควตาคนละ 1 ข้อความ") + "</p>" +
      sendTo() + '<div class="btnrow"><button type="button" class="btn btn--primary" data-lk-send>🚀 ' + L("Send the cards now", "ส่งการ์ดตอนนี้") + "</button></div></section>" +
      '</div>' + '<div class="lk__side" data-lk-pv>' + cardsPreview() + "</div></div>";
    peopleList(body);
    wireCards(body);
    if (S.go === "send") { S.go = ""; setTimeout(function () { var x = document.getElementById("lk-send"); if (x) x.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60); }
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
  var WORD_ERR = { "word used": ["Another item already uses this word — choose another word", "คำนี้มีรายการอื่นใช้แล้ว — เปลี่ยนเป็นคำอื่น"], "word reserved": ["This word is used by the system (e.g. stop, schedule) — choose another", "คำนี้ระบบใช้อยู่แล้ว (เช่น หยุด ตาราง) — เปลี่ยนเป็นคำอื่น"] };
  function save(root, btn, then) {
    btn.disabled = true;
    if (S.tool === "cards") {
      var nm = $("[data-lk-name]", root), kw = $("[data-lk-kw]", root);
      S.item.name = (nm && nm.value.trim()) || (S.cfg.cards[0] ? L("Course cards", "การ์ดคอร์ส") + " · " + shortT(S.cfg.cards[0].title, 24) : L("Course cards", "การ์ดคอร์ส"));
      S.item.keyword = kw ? kw.value.trim() : S.item.keyword;
      return A.api("POST", "line/lib/save", { id: S.item.id, kind: "cards", name: S.item.name, keyword: S.item.keyword, data: { cards: S.cfg.cards, look: S.cfg.look, intro: S.cfg.intro } }).then(function (r) {
        S.item = r.item; S.main = r.main; S.cfg.cards = r.item.data.cards; S.cfg.look = r.item.data.look; S.dirty = false; btn.disabled = false;
        if (nm) nm.value = S.item.name;
        history.replaceState(null, "", "#/linekit?t=cards&id=" + S.item.id);
        A.toast("✅ " + L("Saved in my library", "บันทึกลงคลังแล้ว"));
        var sv = $("[data-lk-saved]", root); if (sv) sv.textContent = "✓ " + L("Saved", "บันทึกแล้ว");
        if (then) then();
      }).catch(function (e) { btn.disabled = false; var w = WORD_ERR[e.message]; A.toast(w ? L(w[0], w[1]) : e.message, "err"); });
    }
    return A.api("POST", "line/kit", S.cfg).then(function (r) {
      S.cfg = S.conf = r.config; S.dirty = false; btn.disabled = false; A.toast("✅ " + L("Saved", "บันทึกแล้ว"));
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
      if (t.matches("[data-lk-name],[data-lk-kw]")) { dirty(root); return; }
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
      var t = e.target.closest("[data-lk-color],[data-lk-mv],[data-lk-rm],[data-lk-dup],[data-lk-putback],[data-lk-save],[data-lk-send],[data-lk-look],[data-lk-allc]"); if (!t) return;
      if (t.hasAttribute("data-lk-look")) { S.cfg.look = S.cfg.look || {}; S.cfg.look[t.getAttribute("data-lk-look")] = t.getAttribute("data-v"); dirty(root); cardsTool(root); return; }
      if (t.hasAttribute("data-lk-allc")) { var v = t.getAttribute("data-lk-allc"); S.cfg.cards.forEach(function (c, k) { c.color = v === "mix" ? COLORS[k % COLORS.length] : v; }); dirty(root); cardsTool(root); return; }
      var cd = t.closest("[data-lk-card]"), i = cd ? +cd.getAttribute("data-lk-card") : -1;
      if (t.hasAttribute("data-lk-color")) { S.cfg.cards[i].color = t.getAttribute("data-lk-color"); $$("[data-lk-color]", cd).forEach(function (b) { b.classList.toggle("is-on", b === t); }); $(".lk__dot", cd).style.background = S.cfg.cards[i].color; dirty(root); refreshPreview(root); }
      else if (t.hasAttribute("data-lk-mv")) { e.preventDefault(); var j = i + +t.getAttribute("data-lk-mv"); if (j < 0 || j >= S.cfg.cards.length) return; var x = S.cfg.cards[i]; S.cfg.cards[i] = S.cfg.cards[j]; S.cfg.cards[j] = x; dirty(root); cardsTool(root); }
      else if (t.hasAttribute("data-lk-rm")) { e.preventDefault(); S.removed.unshift({ c: S.cfg.cards.splice(i, 1)[0], at: i }); S.removed = S.removed.slice(0, 10); dirty(root); cardsTool(root); }
      else if (t.hasAttribute("data-lk-dup")) {
        e.preventDefault(); if (S.cfg.cards.length >= 10) { A.toast(L("Up to 10 cards", "ได้สูงสุด 10 การ์ด"), "err"); return; }
        var cp = JSON.parse(JSON.stringify(S.cfg.cards[i])); cp.title = (cp.title + L(" (copy)", " (สำเนา)")).slice(0, 60); S.cfg.cards.splice(i + 1, 0, cp); dirty(root); cardsTool(root);
        A.toast("⧉ " + L("Copied — the copy is right below", "ทำสำเนาแล้ว — สำเนาอยู่ถัดลงมา"));
      }
      else if (t.hasAttribute("data-lk-putback")) {
        if (S.cfg.cards.length >= 10) { A.toast(L("Up to 10 cards — take one out first", "ได้สูงสุด 10 การ์ด เอาออกก่อน 1 ใบ"), "err"); return; }
        var r = S.removed.splice(+t.getAttribute("data-lk-putback"), 1)[0]; S.cfg.cards.splice(Math.min(r.at, S.cfg.cards.length), 0, r.c); dirty(root); cardsTool(root);
      }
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
      A.api("POST", "line/kit/send", { id: S.item && S.item.id || "", to: S.to === "some" ? keys : "all", intro: S.cfg.intro || "" }).then(function (r) {
        btn.disabled = false; btn.textContent = "🚀 " + L("Send the cards now", "ส่งการ์ดตอนนี้");
        if (r.ok) A.toast("✅ " + L("Sent to ", "ส่งให้ ") + who); else alert(L("Not sent: ", "ส่งไม่สำเร็จ: ") + r.info);
      }).catch(function (e) { btn.disabled = false; btn.textContent = "🚀 " + L("Send the cards now", "ส่งการ์ดตอนนี้"); A.toast(e.message, "err"); });
    };
    if (S.dirty || (S.tool === "cards" && !S.item.id)) save(root, $("[data-lk-save]", root), go); else go();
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
    var words = S.lib.filter(function (it) { return it.keyword; });
    body.innerHTML = '<div class="lk__grid"><div class="lk__main"><section class="box lk-words"><h3>🔤 ' + L("Words that bring up your library items", "คำเรียกของรายการในคลัง") + "</h3>" +
      (words.length ? '<table class="tbl tbl--sm"><thead><tr><th>' + L("Customer types", "ลูกค้าพิมพ์") + "</th><th>" + L("They get", "ได้รับ") + "</th><th></th></tr></thead><tbody>" + words.map(function (w) {
        return "<tr><td><code>" + esc(w.keyword) + "</code></td><td>" + (w.kind === "menu" ? "📲 " : "🃏 ") + esc(w.name) + '</td><td><a class="btn btn--xs" href="#/linekit?t=' + w.kind + "&id=" + esc(w.id) + '">✏️ ' + L("Change", "เปลี่ยน") + "</a></td></tr>"; }).join("") + "</tbody></table>"
        : '<p class="muted">' + L("No words yet. Open an item in the library → Edit → “word customers type”.", "ยังไม่มีคำเรียก เปิดรายการในคลัง → แก้ไข → ช่อง “คำที่ลูกค้าพิมพ์”") + "</p>") +
      '<p class="muted small">' + L("Always on: เมนู (big-button card + all words), สมัครเรียน (personal form link), ตาราง · ชั่วโมง · สรุป (connected people), หยุด (stop).", "ใช้ได้เสมอ: เมนู (การ์ดปุ่มใหญ่ + ปุ่มทุกคำเรียก), สมัครเรียน (ลิงก์ใบสมัครส่วนตัว), ตาราง · ชั่วโมง · สรุป (คนที่เชื่อมแล้ว), หยุด (หยุดรับข้อความ)") + "</p></section>" +
      '<section class="box"><h3>💬 ' + L("Course buttons for general questions", "ปุ่มคอร์สเมื่อลูกค้าถามทั่วไป") + "</h3>" +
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
  function qrSvg(text) {
    if (!window.qrcode) return "";
    try { var q = window.qrcode(0, "M"); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (e) { return ""; }
  }
  function formsTool(body) {
    var link = A.SITE + "/pages/enrol.html";
    var list = S.enquiries.filter(function (q) { return S.filter === "all" || q.status === S.filter; });
    var cnt = function (k) { return S.enquiries.filter(function (q) { return k === "all" || q.status === k; }).length; };
    body.innerHTML = '<section class="box lk__formbar"><label class="lk__switch"><input type="checkbox" data-lk-fon' + (S.cfg.form.on ? " checked" : "") + '><span class="lk__knob"></span><span><b>' + L("Enrolment form is open", "เปิดรับใบสมัครเรียน") + "</b><small>" +
        L("A form is only a request: nothing is added to the learner list until staff do it.", "ใบสมัครเป็นแค่คำขอ ระบบจะไม่เพิ่มรายชื่อนักเรียนเอง เจ้าหน้าที่เป็นผู้เพิ่ม") + "</small></span></label></section>" +
      '<section class="box lk-ways"><h3>📮 ' + L("How customers get the form", "ลูกค้าได้ใบสมัครทางไหน") + '</h3><div class="lk-ways__g">' +
        '<div class="lk-way"><b>1</b><h4>💬 ' + L("In the LINE chat (best)", "ในแชท LINE (ดีที่สุด)") + "</h4><p>" + L("They tap “📝 สมัครเรียน” on a course card, or type สมัครเรียน. LINE answers with their own link, so the form is tied to their LINE: no LINE ID to type or get wrong, you reply in the same chat, and they get a “received” note.",
          "ลูกค้าแตะ “📝 สมัครเรียน” บนการ์ดคอร์ส หรือพิมพ์ สมัครเรียน ระบบตอบลิงก์ส่วนตัวให้ ใบสมัครจึงผูกกับ LINE ของเขา ไม่ต้องพิมพ์ LINE ID (พิมพ์ผิดไม่ได้) เจ้าหน้าที่ตอบในแชทเดิมได้เลย และลูกค้าได้ข้อความ “ได้รับใบสมัครแล้ว”") + "</p></div>" +
        '<div class="lk-way"><b>2</b><h4>🔗 ' + L("Link or QR code", "ลิงก์ หรือ QR code") + "</h4><p>" + L("Post it on Facebook, the website, a poster. They type a phone or LINE ID themselves.", "โพสต์ใน Facebook เว็บไซต์ หรือโปสเตอร์ ลูกค้ากรอกเบอร์โทร/LINE ID เอง") + "</p>" +
          '<div class="lk__link"><code>' + esc(link) + '</code><button type="button" class="btn btn--sm" data-lk-copy>📋 ' + L("Copy", "คัดลอก") + '</button><a class="btn btn--sm" target="_blank" rel="noopener" href="../pages/enrol.html">↗ ' + L("Open", "เปิดดู") + "</a></div></div>" +
        '<div class="lk-way lk-way--qr"><div class="lk-qr">' + qrSvg(link) + '</div><small class="muted">' + L("Scan with a phone camera · right-click to save", "สแกนด้วยกล้องมือถือ · คลิกขวาเพื่อบันทึกรูป") + "</small></div></div>" +
        '<p class="muted small">❓ ' + L("Wrong phone or LINE ID? Press ✏️ Correct on the form below. A customer who used the LINE link can simply fill in the form again — it updates their first one.",
          "เบอร์หรือ LINE ID ผิด? กด ✏️ แก้ไขข้อมูล ที่ใบสมัครด้านล่าง ลูกค้าที่กรอกจากลิงก์ใน LINE กรอกใหม่ได้เลย ระบบจะแก้ใบเดิมให้") + "</p></section>" +
      '<nav class="lk__filter">' + ["new", "contacted", "done", "all"].map(function (k) { return '<button type="button" class="chip' + (S.filter === k ? " is-on" : "") + '" data-lk-f="' + k + '">' + esc(k === "all" ? L("All", "ทั้งหมด") : L(ST[k][0], ST[k][1])) + " <b>" + cnt(k) + "</b></button>"; }).join("") + "</nav>" +
      (list.length ? '<div class="lk__enq">' + list.map(function (q) {
        var rows = [[L("Course", "คอร์ส"), (q.courseCode ? q.courseCode + " · " : "") + (q.course || "")], [L("Grade", "ชั้น"), q.grade], [L("School", "โรงเรียน"), q.school], [L("Parent", "ผู้ปกครอง"), q.parent],
          [L("Online / onsite", "เรียนแบบ"), { online: L("Online", "ออนไลน์"), onsite: L("At the centre", "ที่ศูนย์"), either: L("Either", "ได้ทั้งสองแบบ") }[q.mode] || ""], [L("Days & times", "วัน/เวลาที่สะดวก"), q.days], [L("Note", "ข้อความ"), q.note], ["LINE ID", q.line], [L("Email", "อีเมล"), q.email]].filter(function (r) { return r[1]; });
        var tel = String(q.phone || "").replace(/[^\d+]/g, "");
        var F = [["learner", L("Learner", "ชื่อผู้เรียน")], ["nick", L("Nickname", "ชื่อเล่น")], ["grade", L("Grade", "ชั้น")], ["parent", L("Parent", "ผู้ปกครอง")], ["phone", L("Phone", "เบอร์โทร")], ["line", "LINE ID"], ["email", L("Email", "อีเมล")]];
        return '<article class="lk__q is-' + esc(q.status) + '" data-lk-qid="' + esc(q.id) + '"><header><b>' + esc(q.learner) + (q.nick ? " (" + esc(q.nick) + ")" : "") + '</b><span class="lk__st">' + esc(L(ST[q.status][0], ST[q.status][1])) + "</span>" +
          '<span class="muted small">' + esc(when(q.at)) + " · " + (q.src === "line" ? "LINE" : L("website", "เว็บไซต์")) + (q.edited ? " · " + L("edited", "แก้ไขแล้ว") : "") + "</span></header>" +
          (q.lineLinked ? '<p class="lk-linked">💚 ' + L("Sent from LINE", "ส่งมาจาก LINE") + (q.lineName ? " · <b>" + esc(q.lineName) + "</b>" : "") + ' — ' + L("you can answer in their chat", "ตอบในแชทของเขาได้เลย") + "</p>" : "") +
          (q.phone ? '<a class="lk__tel" href="tel:' + esc(tel) + '">📞 ' + esc(q.phone) + "</a>" : "") +
          '<dl class="su-dl">' + rows.map(function (r) { return "<dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>"; }).join("") + "</dl>" +
          (q.lineLinked ? '<div class="lk-reply"><textarea data-lk-ltext rows="2" maxlength="2000" placeholder="' + esc(L("Write to them in LINE… e.g. Thank you! Is Saturday 10:00 good for a trial lesson?", "พิมพ์ข้อความถึงลูกค้าใน LINE… เช่น ขอบคุณค่ะ สะดวกทดลองเรียนเสาร์ 10:00 ไหมคะ")) + '"></textarea><button type="button" class="btn btn--sm btn--primary" data-lk-lsend>💬 ' + L("Send in LINE", "ส่งใน LINE") + "</button></div>" : "") +
          '<input class="lk__note" data-lk-note maxlength="300" placeholder="' + esc(L("Staff note (e.g. called, trial on Sat 10:00)", "บันทึกของเจ้าหน้าที่ (เช่น โทรแล้ว นัดทดลองเรียนเสาร์ 10:00)")) + '" value="' + esc(q.staffNote || "") + '">' +
          '<details class="lk-fix"><summary>✏️ ' + L("Correct contact details", "แก้ไขข้อมูลติดต่อ") + '</summary><div class="lk-fix__g">' + F.map(function (f) { return '<label class="field"><span>' + esc(f[1]) + '</span><input data-fx="' + f[0] + '" value="' + esc(q[f[0]] || "") + '"></label>'; }).join("") +
            '</div><button type="button" class="btn btn--sm btn--primary" data-lk-fixsave>💾 ' + L("Save the correction", "บันทึกการแก้ไข") + "</button></details>" +
          '<div class="btnrow">' + (q.status !== "contacted" ? '<button type="button" class="btn btn--sm" data-lk-mark="contacted">📞 ' + L("Contacted", "ติดต่อแล้ว") + "</button>" : "") +
            (q.status !== "done" ? '<button type="button" class="btn btn--sm btn--primary" data-lk-mark="done">✓ ' + L("Done", "เสร็จแล้ว") + "</button>" : '<button type="button" class="btn btn--sm" data-lk-mark="new">↩ ' + L("Back to new", "กลับเป็นใหม่") + "</button>") +
            '<details class="lk-more"><summary class="btn btn--sm btn--ghost" title="' + esc(L("More", "เพิ่มเติม")) + '">⋯</summary><div class="lk-more__m"><button type="button" class="is-danger" data-lk-del>🗑 ' + L("Delete this form…", "ลบใบสมัครนี้…") + "</button></div></details></div></article>";
      }).join("") + "</div>" : A.empty(S.filter === "new" ? "No new enrolment forms." : "Nothing here.", S.filter === "new" ? "ยังไม่มีใบสมัครใหม่" : "ไม่มีรายการ")) +
      '<p class="muted small">' + L("To make a learner from a form: add them in Students (the form is only a request), then mark it Done.", "ต้องการเพิ่มเป็นนักเรียน: เพิ่มที่เมนู นักเรียน (ใบสมัครเป็นแค่คำขอ) แล้วกด เสร็จแล้ว") + "</p>";
    body.onclick = function (e) {
      var t = e.target.closest("[data-lk-f],[data-lk-mark],[data-lk-del],[data-lk-copy],[data-lk-lsend],[data-lk-fixsave]"); if (!t) return;
      if (t.hasAttribute("data-lk-copy")) { (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { A.toast(L("Copied", "คัดลอกแล้ว")); }, function () { prompt("", link); }); return; }
      if (t.hasAttribute("data-lk-f")) { S.filter = t.getAttribute("data-lk-f"); formsTool(body); return; }
      var art = t.closest("[data-lk-qid]"), id = art.getAttribute("data-lk-qid"), note = $("[data-lk-note]", art).value, q = S.enquiries.filter(function (x) { return x.id === id; })[0];
      if (t.hasAttribute("data-lk-lsend")) {
        var tx = $("[data-lk-ltext]", art).value.trim(); if (!tx) { A.toast(L("Write a message first", "พิมพ์ข้อความก่อน"), "err"); return; }
        t.disabled = true;
        A.api("POST", "enquiries/line", { id: id, text: tx }).then(function (r) {
          t.disabled = false;
          if (!r.ok) { alert(L("Not sent: ", "ส่งไม่สำเร็จ: ") + r.info); return; }
          A.toast("✅ " + L("Sent in LINE — marked as contacted", "ส่งใน LINE แล้ว — ทำเครื่องหมายว่าติดต่อแล้ว")); q.status = "contacted"; formsTool(body);
        }).catch(function (er) { t.disabled = false; A.toast(er.message, "err"); });
        return;
      }
      if (t.hasAttribute("data-lk-fixsave")) {
        var dat = {}; $$("[data-fx]", art).forEach(function (x) { dat[x.getAttribute("data-fx")] = x.value; });
        t.disabled = true;
        A.api("POST", "enquiries/edit", { id: id, data: dat }).then(function () { Object.keys(dat).forEach(function (k) { q[k] = dat[k]; }); q.edited = true; A.toast("✅ " + L("Corrected", "แก้ไขแล้ว")); formsTool(body); })
          .catch(function (er) { t.disabled = false; A.toast(er.message, "err"); });
        return;
      }
      if (t.hasAttribute("data-lk-del") && !confirm(L("Delete the form of “" + q.learner + "”?\nIt cannot be brought back.", "ลบใบสมัครของ “" + q.learner + "” ไหม?\nลบแล้วกู้คืนไม่ได้"))) return;
      t.disabled = true;
      var call = t.hasAttribute("data-lk-del") ? A.api("POST", "enquiries/delete", { id: id }) : A.api("POST", "enquiries/mark", { id: id, status: t.getAttribute("data-lk-mark"), note: note });
      call.then(function (r) {
        A.db.enquiriesNew = r["new"];
        if (t.hasAttribute("data-lk-del")) S.enquiries = S.enquiries.filter(function (x) { return x.id !== id; });
        else { q.status = t.getAttribute("data-lk-mark"); q.staffNote = note; }
        draw();
      }).catch(function (er) { t.disabled = false; A.toast(er.message, "err"); });
    };
    body.onchange = function (e) {
      if (e.target.matches("[data-lk-fon]")) { S.cfg.form.on = e.target.checked; A.api("POST", "line/kit", S.cfg).then(function (r) { S.cfg = S.conf = r.config; A.toast(S.cfg.form.on ? L("Form is open", "เปิดรับใบสมัครแล้ว") : L("Form is closed", "ปิดรับใบสมัครแล้ว")); draw(); }).catch(function (er) { A.toast(er.message, "err"); }); }
      else if (e.target.matches("[data-lk-note]")) {
        var art = e.target.closest("[data-lk-qid]"), id = art.getAttribute("data-lk-qid"), q = S.enquiries.filter(function (x) { return x.id === id; })[0];
        A.api("POST", "enquiries/mark", { id: id, status: q.status, note: e.target.value }).then(function () { q.staffNote = e.target.value; A.toast("✓ " + L("Note saved", "บันทึกแล้ว")); }).catch(function (er) { A.toast(er.message, "err"); });
      }
    };
  }
})();
