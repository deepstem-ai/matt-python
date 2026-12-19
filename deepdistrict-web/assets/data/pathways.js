/* ==========================================================================
   DeepDistrict.si — university pathways and core academics
   (loads after catalogue.js)
   --------------------------------------------------------------------------
   • Core academics group: intensive Mathematics, Physics and English from
     lower secondary (M.1) up — the base for STEM & AI and for every test.
   • Thai entrance-exam courses (TGAT/TPAT3, A-Level, TPAT1) and UCAT,
     TMUA/ESAT for medicine and UK applications.
   • D.pathways: which tests each popular programme uses (Thai track,
     international track, abroad). Researched October 2026 from
     university announcements and Thai admissions news; anything not
     confirmed is written as "check with us". Requirements change every year.
   ========================================================================== */
(function () {
  var D = window.DD_CONTENT;
  function L(en, th) { return { en: en, th: th }; }
  function m(list) { return list.map(function (x) { return L(x[0], x[1]); }); }
  var ALL = ["online", "onsite", "hybrid"];

  /* ------------------------------------------------------------ group + track: core academics */
  D.tracks.push({
    id: "acad", icon: "book", name: L("Maths, Physics & English", "คณิตศาสตร์ ฟิสิกส์ และภาษาอังกฤษ"),
    text: L("Intensive core subjects from M.1 to M.6 — the base for STEM, AI and every entrance test.", "วิชาแกนแบบเข้มข้นตั้งแต่ ม.1 ถึง ม.6 ฐานของ STEM, AI และการสอบเข้าทุกสนาม"),
    tech: ["Mathematics", "Physics", "English", "M.1–M.6"]
  });
  D.groups.unshift({
    id: "core", icon: "book", tracks: ["acad"],
    name: L("Core Academics: Maths · Physics · English", "วิชาแกน: คณิต · ฟิสิกส์ · อังกฤษ"),
    text: L("Intensive, level-by-level teaching from lower secondary up, so STEM projects and entrance tests both come easily.", "สอนเข้มข้นทีละระดับตั้งแต่ ม.ต้น เพื่อให้ทั้งโครงงาน STEM และการสอบเข้าเป็นเรื่องง่าย")
  });

  var add = [
    { code: "MTH130", track: "acad", level: 1, hours: 48,
      title: L("Intensive Mathematics · M.1–M.3", "คณิตศาสตร์เข้มข้น ม.1–ม.3"),
      text: L("Number sense, algebra, geometry and data taught for understanding, with problem solving one step beyond school — ready for M.4 science-maths classes and olympiad camps.", "จำนวน พีชคณิต เรขาคณิต และสถิติ เรียนให้เข้าใจจริง พร้อมโจทย์ที่ก้าวเกินบทเรียนในโรงเรียนหนึ่งขั้น พร้อมสำหรับห้องวิทย์-คณิต ม.4 และค่ายโอลิมปิก"),
      tools: ["Problem sets", "Visual maths", "Monthly check-ups"] },
    { code: "PHY130", track: "acad", level: 1, hours: 36,
      title: L("Physics Foundations · M.2–M.3", "ฟิสิกส์พื้นฐาน ม.2–ม.3"),
      text: L("Motion, forces, energy, electricity and waves through experiments, graphs and simple algebra — physics that makes sense before M.4.", "การเคลื่อนที่ แรง พลังงาน ไฟฟ้า และคลื่น ผ่านการทดลอง กราฟ และพีชคณิตเบื้องต้น ให้ฟิสิกส์เข้าใจได้ก่อนขึ้น ม.4"),
      tools: ["Lab kits", "Sensors", "Graphing"] },
    { code: "ENG130", track: "acad", level: 1, hours: 48,
      title: L("English Foundations · M.1–M.3", "ภาษาอังกฤษพื้นฐาน ม.1–ม.3"),
      text: L("Grammar that sticks, reading longer texts, clear paragraphs and confident speaking — the base for IELTS, SAT and TGAT later.", "ไวยากรณ์ที่ใช้ได้จริง การอ่านบทความยาวขึ้น การเขียนย่อหน้าที่ชัดเจน และการพูดอย่างมั่นใจ ฐานของ IELTS, SAT และ TGAT ในอนาคต"),
      tools: ["Graded readers", "Writing feedback", "Speaking club"] },
    { code: "MTH230", track: "acad", level: 2, hours: 60,
      title: L("Intensive Mathematics · M.4–M.6 (A-Level Maths 1 · SAT · CU-AAT)", "คณิตศาสตร์เข้มข้น ม.4–ม.6 (A-Level คณิต 1 · SAT · CU-AAT)"),
      text: L("Functions, trigonometry, sequences, vectors, matrices, calculus, probability and statistics — one programme that serves A-Level Maths 1, SAT/CU-AAT Math, TPAT3 and later TMUA.", "ฟังก์ชัน ตรีโกณมิติ ลำดับ เวกเตอร์ เมทริกซ์ แคลคูลัส ความน่าจะเป็น และสถิติ หลักสูตรเดียวที่ใช้ได้ทั้ง A-Level คณิต 1, SAT/CU-AAT Math, TPAT3 และต่อยอดสู่ TMUA"),
      tools: ["Past-style papers", "Error log", "Desmos"] },
    { code: "PHY230", track: "acad", level: 2, hours: 60,
      title: L("Intensive Physics · M.4–M.6 (A-Level Physics · TPAT3 · TBAT)", "ฟิสิกส์เข้มข้น ม.4–ม.6 (A-Level ฟิสิกส์ · TPAT3 · TBAT)"),
      text: L("Mechanics, waves, electricity and magnetism, thermal and modern physics with real problem-solving method — in Thai and English for A-Level, TPAT3, TBAT and ESAT.", "กลศาสตร์ คลื่น ไฟฟ้าและแม่เหล็ก ความร้อน และฟิสิกส์ยุคใหม่ พร้อมวิธีแก้โจทย์อย่างเป็นระบบ ทั้งภาษาไทยและอังกฤษ สำหรับ A-Level, TPAT3, TBAT และ ESAT"),
      tools: ["Problem method", "Lab data", "Bilingual notes"] },
    { code: "ENG230", track: "acad", level: 2, hours: 60,
      title: L("Academic English · M.4–M.6 (TGAT1 · A-Level · IELTS/SAT bridge)", "ภาษาอังกฤษเชิงวิชาการ ม.4–ม.6 (TGAT1 · A-Level · ปูทาง IELTS/SAT)"),
      text: L("Academic vocabulary, fast accurate reading, grammar for tests, essay writing and presentation — for TGAT1 and A-Level English, and the bridge into IELTS and SAT.", "คำศัพท์เชิงวิชาการ การอ่านเร็วและแม่น ไวยากรณ์สำหรับข้อสอบ การเขียนเรียงความ และการนำเสนอ สำหรับ TGAT1 และ A-Level ภาษาอังกฤษ และปูทางสู่ IELTS และ SAT"),
      tools: ["Reading sprints", "Essay feedback", "Mock tests"] },
    // Thai entrance exams
    { code: "TGT220", track: "admit", level: 2, hours: 36,
      title: L("TGAT & TPAT3 (Science, Technology & Engineering)", "TGAT และ TPAT3 (วิทยาศาสตร์ เทคโนโลยี วิศวกรรมศาสตร์)"),
      text: L("The general aptitude test every Thai applicant takes, plus TPAT3 for engineering, science and technology programmes in TCAS.", "ข้อสอบความถนัดทั่วไปที่ผู้สมัครทุกคนต้องสอบ และ TPAT3 สำหรับวิศวกรรม วิทยาศาสตร์ และเทคโนโลยีในระบบ TCAS"),
      tools: ["Timed mocks", "Spatial practice", "Mechanics reasoning"] },
    { code: "ALV240", track: "admit", level: 2, hours: 72,
      title: L("A-Level Intensive: Maths 1, Physics, Chemistry, Biology, English", "A-Level เข้มข้น: คณิต 1 ฟิสิกส์ เคมี ชีววิทยา อังกฤษ"),
      text: L("Exam-focused revision of the A-Level subjects used by TCAS Round 3 — including the seven subjects of the medical (กสพท) route — with full mock papers.", "ทบทวนแบบเน้นข้อสอบในวิชา A-Level ที่ใช้ใน TCAS รอบ 3 รวมทั้ง 7 วิชาของเส้นทางแพทย์ (กสพท) พร้อมข้อสอบจำลองเต็มฉบับ"),
      tools: ["Full mock papers", "Topic drills", "Score tracking"] },
    { code: "TPT310", track: "admit", level: 3, hours: 30,
      title: L("Thai Medical Route: TPAT1 (กสพท) & MMI Interview", "เส้นทางแพทย์ไทย: TPAT1 (กสพท) และการสัมภาษณ์ MMI"),
      text: L("Reasoning, medical ethics and connections — the three parts of TPAT1 — plus multiple-mini-interview practice for medicine, dentistry, pharmacy and veterinary routes.", "เชาวน์ปัญญา จริยธรรมทางการแพทย์ และความคิดเชื่อมโยง ซึ่งเป็นสามส่วนของ TPAT1 พร้อมฝึกสัมภาษณ์แบบ MMI สำหรับแพทย์ ทันตะ เภสัช และสัตวแพทย์"),
      tools: ["Ethics cases", "Reasoning sets", "Mock MMI"] },
    // r77.014: MMI (Multiple Mini Interview) for medicine — three levels
    { code: "MMI210", track: "admit", level: 2, hours: 16,
      title: L("MMI Foundations: Think and Speak Like a Future Doctor (M.4–M.5)", "MMI พื้นฐาน: คิดและสื่อสารแบบว่าที่แพทย์ (ม.4–ม.5)"),
      text: L("The habits every MMI station looks for — ethical reasoning, clear communication, empathy, teamwork and knowing today's health issues — built early, together with the experiences that will fill your portfolio.",
              "สร้างทักษะที่ทุกสถานี MMI มองหาตั้งแต่เนิ่น ๆ ทั้งการคิดเชิงจริยธรรม การสื่อสารที่ชัดเจน ความเห็นอกเห็นใจ การทำงานเป็นทีม และความรู้เรื่องสุขภาพในปัจจุบัน ควบคู่กับการสร้างประสบการณ์สำหรับพอร์ตโฟลิโอ"),
      tools: ["Ethics frameworks", "Role-play", "Reflection journal"] },
    { code: "MMI310", track: "admit", level: 3, hours: 20,
      title: L("MMI Intensive: Station-by-Station Practice for Thai Medical Schools (M.6)", "MMI เข้มข้น: ฝึกทีละสถานีสำหรับคณะแพทย์ไทย (ม.6)"),
      text: L("Timed mock circuits in Thai and English with interviewer-style scoring and video feedback: ethics dilemmas, role-play, picture and data stations, teamwork tasks and 'why medicine?'.",
              "วงจรสัมภาษณ์จำลองแบบจับเวลา ภาษาไทยและอังกฤษ ให้คะแนนแบบกรรมการจริงพร้อมวิดีโอฟีดแบ็ก ครอบคลุมโจทย์จริยธรรม บทบาทสมมติ สถานีภาพและข้อมูล งานกลุ่ม และคำถาม “ทำไมอยากเป็นแพทย์”"),
      tools: ["Timed mock circuits", "Video feedback", "Scoring rubric"] },
    { code: "MMI320", track: "admit", level: 3, hours: 16,
      title: L("MMI & Panel Interviews in English: International Programmes and the UK", "MMI และสัมภาษณ์แบบคณะกรรมการภาษาอังกฤษ: หลักสูตรนานาชาติและสหราชอาณาจักร"),
      text: L("For international medical programmes in Thailand and medical schools abroad: confident English answers, personal statement links, NHS/WHO-style health topics and full mock interviews.",
              "สำหรับหลักสูตรแพทย์นานาชาติในไทยและคณะแพทย์ต่างประเทศ ตอบเป็นภาษาอังกฤษอย่างมั่นใจ เชื่อมโยงกับ Personal Statement ประเด็นสุขภาพระดับสากล และสัมภาษณ์จำลองเต็มรูปแบบ"),
      tools: ["English mock panels", "Personal statement", "Health-topic briefings"] },
    { code: "UCT300", track: "admit", level: 3, hours: 30,
      title: L("UCAT: Medicine in Thailand and the UK", "UCAT: แพทย์ในไทยและสหราชอาณาจักร"),
      text: L("Verbal reasoning, decision making, quantitative reasoning and situational judgement at real speed — used by Ramathibodi and Thammasat's CICM as well as UK medical schools.", "Verbal Reasoning, Decision Making, Quantitative Reasoning และ Situational Judgement ด้วยความเร็วตามจริง ใช้ทั้งที่แพทย์รามาฯ และ CICM ธรรมศาสตร์ รวมถึงโรงเรียนแพทย์ในสหราชอาณาจักร"),
      tools: ["Timed question banks", "SJ frameworks", "Full mocks"] },
    { code: "UKT320", track: "admit", level: 3, hours: 30,
      title: L("UK Admissions Tests: TMUA & ESAT", "ข้อสอบเข้ามหาวิทยาลัยสหราชอาณาจักร: TMUA และ ESAT"),
      text: L("The maths and science tests now used by Cambridge, Imperial, Oxford and others for engineering, sciences, mathematics, computer science and economics.", "ข้อสอบคณิตศาสตร์และวิทยาศาสตร์ที่ Cambridge, Imperial, Oxford และอีกหลายแห่งใช้กับวิศวกรรม วิทยาศาสตร์ คณิตศาสตร์ วิทยาการคอมพิวเตอร์ และเศรษฐศาสตร์"),
      tools: ["Timed papers", "Non-calculator maths", "Proof & logic"] }
  ];
  add.forEach(function (c) { D.courses.push(c); });

  var det = {
    MTH130: { modes: ALL, modules: m([["Numbers, fractions, ratio & percentage — fast and exact", "จำนวน เศษส่วน อัตราส่วน และร้อยละ อย่างรวดเร็วและแม่นยำ"], ["Algebra: expressions, equations, inequalities", "พีชคณิต: นิพจน์ สมการ และอสมการ"], ["Geometry: angles, triangles, Pythagoras, area & volume", "เรขาคณิต: มุม สามเหลี่ยม พีทาโกรัส พื้นที่ และปริมาตร"], ["Graphs, linear functions & data", "กราฟ ฟังก์ชันเชิงเส้น และข้อมูล"], ["Word problems & proof thinking", "โจทย์ปัญหาและการคิดเชิงพิสูจน์"], ["Challenge sets towards POSN & science-maths classes", "โจทย์ท้าทายสู่ สอวน. และห้องวิทย์-คณิต"]]),
      outcomes: m([["Strong, fast basics with no gaps", "พื้นฐานแน่นและเร็ว ไม่มีช่องโหว่"], ["Explain why, not just how", "อธิบายได้ว่าทำไม ไม่ใช่แค่ทำอย่างไร"], ["Ready for M.4 enrichment classes", "พร้อมสำหรับห้องเรียนพิเศษ ม.4"]]),
      prereq: L("Ages 12–15 (M.1–M.3); a placement test first", "อายุ 12–15 ปี (ม.1–ม.3) มีแบบทดสอบวัดระดับก่อนเรียน"), project: L("A personal maths portfolio and monthly progress reports to parents", "พอร์ตคณิตศาสตร์ส่วนตัว และรายงานความก้าวหน้ารายเดือนถึงผู้ปกครอง") },
    PHY130: { modes: ALL, modules: m([["Measurement, units & graphs", "การวัด หน่วย และกราฟ"], ["Motion & forces", "การเคลื่อนที่และแรง"], ["Work, energy & power", "งาน พลังงาน และกำลัง"], ["Electricity & circuits", "ไฟฟ้าและวงจร"], ["Waves, light & sound", "คลื่น แสง และเสียง"], ["Hands-on experiments with sensors", "การทดลองจริงด้วยเซนเซอร์"]]),
      outcomes: m([["Understand physics instead of memorising", "เข้าใจฟิสิกส์แทนการท่องจำ"], ["Read and draw graphs from data", "อ่านและสร้างกราฟจากข้อมูล"], ["Start M.4 physics with confidence", "เริ่มเรียนฟิสิกส์ ม.4 อย่างมั่นใจ"]]),
      prereq: L("M.2–M.3; basic algebra", "ม.2–ม.3 และพีชคณิตเบื้องต้น"), project: L("A small experiment report with measured data", "รายงานการทดลองขนาดเล็กพร้อมข้อมูลที่วัดจริง") },
    ENG130: { modes: ALL, modules: m([["Core grammar & sentence building", "ไวยากรณ์หลักและการสร้างประโยค"], ["Vocabulary that grows every week", "คำศัพท์ที่เพิ่มขึ้นทุกสัปดาห์"], ["Reading longer texts", "การอ่านบทความที่ยาวขึ้น"], ["Writing clear paragraphs", "การเขียนย่อหน้าที่ชัดเจน"], ["Listening & speaking with confidence", "การฟังและการพูดอย่างมั่นใจ"], ["Mini presentations", "การนำเสนอสั้น ๆ"]]),
      outcomes: m([["Use grammar correctly in your own writing", "ใช้ไวยากรณ์ได้ถูกต้องในงานเขียนของตนเอง"], ["Read and write at the next level", "อ่านและเขียนได้ในระดับที่สูงขึ้น"], ["Speak up in class and in interviews", "กล้าพูดในห้องเรียนและการสัมภาษณ์"]]),
      prereq: L("M.1–M.3; level test first", "ม.1–ม.3 มีแบบทดสอบวัดระดับก่อนเรียน"), project: L("A short talk and a portfolio of corrected writing", "การพูดนำเสนอสั้น ๆ และแฟ้มงานเขียนที่ผ่านการแก้ไข") },
    MTH230: { modes: ALL, modules: m([["Functions, exponentials & logarithms", "ฟังก์ชัน เอกซ์โพเนนเชียล และลอการิทึม"], ["Trigonometry, sequences & series", "ตรีโกณมิติ ลำดับ และอนุกรม"], ["Vectors, matrices & complex numbers", "เวกเตอร์ เมทริกซ์ และจำนวนเชิงซ้อน"], ["Calculus: limits, derivatives, integrals", "แคลคูลัส: ลิมิต อนุพันธ์ และปริพันธ์"], ["Probability & statistics", "ความน่าจะเป็นและสถิติ"], ["Exam technique for A-Level Maths 1, SAT and CU-AAT", "เทคนิคข้อสอบ A-Level คณิต 1, SAT และ CU-AAT"]]),
      outcomes: m([["Cover the whole upper-secondary syllabus deeply", "ครอบคลุมหลักสูตร ม.ปลาย อย่างลึกซึ้ง"], ["Score high in A-Level Maths 1 and SAT/CU-AAT Math", "ทำคะแนนสูงใน A-Level คณิต 1 และ SAT/CU-AAT Math"], ["Be ready for engineering, medicine and data science", "พร้อมสำหรับวิศวกรรม แพทย์ และวิทยาการข้อมูล"]]),
      prereq: L("M.4–M.6 (or MTH130)", "ม.4–ม.6 (หรือผ่าน MTH130)"), project: L("Full mock papers with a personal error log", "ข้อสอบจำลองเต็มฉบับพร้อมบันทึกจุดพลาดส่วนตัว") },
    PHY230: { modes: ALL, modules: m([["Mechanics: kinematics, dynamics, momentum, rotation", "กลศาสตร์: จลนศาสตร์ พลศาสตร์ โมเมนตัม การหมุน"], ["Oscillations & waves", "การสั่นและคลื่น"], ["Electricity, magnetism & induction", "ไฟฟ้า แม่เหล็ก และการเหนี่ยวนำ"], ["Thermal physics & fluids", "ฟิสิกส์ความร้อนและของไหล"], ["Modern physics: atoms, nuclei, quanta", "ฟิสิกส์ยุคใหม่: อะตอม นิวเคลียส และควอนตัม"], ["Exam technique: A-Level, TPAT3, TBAT and ESAT", "เทคนิคข้อสอบ A-Level, TPAT3, TBAT และ ESAT"]]),
      outcomes: m([["Solve multi-step physics problems reliably", "แก้โจทย์ฟิสิกส์หลายขั้นตอนได้อย่างมั่นใจ"], ["Answer in Thai or English", "ทำข้อสอบได้ทั้งภาษาไทยและอังกฤษ"], ["Strong scores for engineering and medicine routes", "คะแนนแข็งแรงสำหรับสายวิศวกรรมและแพทย์"]]),
      prereq: L("M.4–M.6 (or PHY130); MTH230 alongside", "ม.4–ม.6 (หรือผ่าน PHY130) เรียนควบคู่ MTH230"), project: L("Topic tests and full mocks with a gap report", "ทดสอบรายบทและข้อสอบจำลองเต็มฉบับพร้อมรายงานจุดอ่อน") },
    ENG230: { modes: ALL, modules: m([["Academic vocabulary & collocations", "คำศัพท์และวลีเชิงวิชาการ"], ["Reading for main idea, inference & detail at speed", "อ่านจับใจความ อนุมาน และรายละเอียดอย่างรวดเร็ว"], ["Grammar & error recognition for tests", "ไวยากรณ์และการหาจุดผิดสำหรับข้อสอบ"], ["Essay & report writing", "การเขียนเรียงความและรายงาน"], ["Speaking: discussion & presentation", "การพูด: อภิปรายและนำเสนอ"], ["TGAT1 & A-Level English practice", "ฝึกข้อสอบ TGAT1 และ A-Level ภาษาอังกฤษ"]]),
      outcomes: m([["High TGAT1 and A-Level English scores", "คะแนน TGAT1 และ A-Level ภาษาอังกฤษสูง"], ["Ready to start IELTS or SAT preparation", "พร้อมเริ่มเตรียม IELTS หรือ SAT"], ["Write and speak like a university student", "เขียนและพูดได้แบบนักศึกษามหาวิทยาลัย"]]),
      prereq: L("M.4–M.6 (or ENG130)", "ม.4–ม.6 (หรือผ่าน ENG130)"), project: L("A researched essay and a recorded presentation", "เรียงความที่ค้นคว้าข้อมูล และการนำเสนอที่บันทึกไว้") },
    TGT220: { modes: ALL, modules: m([["How TCAS uses TGAT and TPAT", "TCAS ใช้ TGAT และ TPAT อย่างไร"], ["TGAT1 English communication", "TGAT1 การสื่อสารภาษาอังกฤษ"], ["TGAT2 critical & logical thinking", "TGAT2 การคิดอย่างมีเหตุผล"], ["TGAT3 future workforce competencies", "TGAT3 สมรรถนะการทำงาน"], ["TPAT3 numerical, spatial & mechanical aptitude", "TPAT3 ความถนัดด้านตัวเลข มิติสัมพันธ์ และเชิงกล"], ["Timed mocks", "ข้อสอบจำลองจับเวลา"]]),
      outcomes: m([["Know every question type before exam day", "รู้จักข้อสอบทุกรูปแบบก่อนวันสอบ"], ["Manage time across long papers", "บริหารเวลาในข้อสอบยาวได้"], ["Strong TGAT/TPAT3 for engineering and science", "คะแนน TGAT/TPAT3 แข็งแรงสำหรับวิศวกรรมและวิทยาศาสตร์"]]),
      prereq: L("M.5–M.6; MTH230 and PHY230 help", "ม.5–ม.6 ควรเรียนควบคู่ MTH230 และ PHY230"), project: L("Full timed mocks of TGAT and TPAT3", "ข้อสอบจำลองเต็มรูปแบบของ TGAT และ TPAT3") },
    ALV240: { modes: ALL, modules: m([["A-Level structure & scoring", "โครงสร้างและการให้คะแนนของ A-Level"], ["Maths 1 intensive", "คณิต 1 แบบเข้มข้น"], ["Physics & Chemistry intensive", "ฟิสิกส์และเคมีแบบเข้มข้น"], ["Biology for health routes", "ชีววิทยาสำหรับสายสุขภาพ"], ["English for A-Level", "ภาษาอังกฤษสำหรับ A-Level"], ["Full mock week", "สัปดาห์ข้อสอบจำลองเต็มฉบับ"]]),
      outcomes: m([["Know your score per subject before the real exam", "รู้คะแนนรายวิชาก่อนสอบจริง"], ["Close the biggest gaps first", "ปิดช่องโหว่ใหญ่ที่สุดก่อน"], ["Meet the minimums of your chosen programmes", "ผ่านเกณฑ์ขั้นต่ำของหลักสูตรที่เลือก"]]),
      prereq: L("M.6 (or late M.5)", "ม.6 (หรือปลาย ม.5)"), project: L("Mock A-Level papers with a subject-by-subject plan", "ข้อสอบ A-Level จำลองพร้อมแผนรายวิชา") },
    TPT310: { modes: ALL, modules: m([["The กสพท route and score weighting", "เส้นทาง กสพท และสัดส่วนคะแนน"], ["TPAT1 part 1: reasoning", "TPAT1 ส่วนที่ 1: เชาวน์ปัญญา"], ["TPAT1 part 2: medical ethics", "TPAT1 ส่วนที่ 2: จริยธรรมทางการแพทย์"], ["TPAT1 part 3: connections", "TPAT1 ส่วนที่ 3: ความคิดเชื่อมโยง"], ["MMI stations & communication", "สถานี MMI และการสื่อสาร"], ["Mock TPAT1 and mock MMI", "TPAT1 จำลองและ MMI จำลอง"]]),
      outcomes: m([["Approach ethics questions with a clear framework", "ตอบคำถามจริยธรรมด้วยกรอบคิดที่ชัดเจน"], ["Answer interview stations calmly", "ตอบสถานีสัมภาษณ์อย่างมีสติ"], ["A complete medical-route plan with A-Level", "แผนเส้นทางแพทย์ที่ครบพร้อม A-Level"]]),
      prereq: L("M.5–M.6 aiming at medicine, dentistry, pharmacy or veterinary science", "ม.5–ม.6 ที่มุ่งแพทย์ ทันตแพทย์ เภสัช หรือสัตวแพทย์"), project: L("Two full TPAT1 mocks and a recorded mock MMI", "TPAT1 จำลองเต็มฉบับ 2 ชุด และ MMI จำลองที่บันทึกไว้") },
    MMI210: { modes: ALL, modules: m([["What medical schools look for — and why MMI", "คณะแพทย์มองหาอะไร และทำไมต้อง MMI"], ["Ethics basics: autonomy, beneficence, justice, confidentiality", "พื้นฐานจริยธรรม: สิทธิผู้ป่วย การทำประโยชน์ ความยุติธรรม การรักษาความลับ"],
        ["Communicating clearly and kindly", "สื่อสารชัดเจนและเห็นอกเห็นใจ"], ["Thinking out loud with structure", "คิดออกเสียงอย่างมีโครงสร้าง"], ["Health issues in Thailand today", "ประเด็นสุขภาพในไทยปัจจุบัน"],
        ["Experiences that count: volunteering, shadowing, projects", "ประสบการณ์ที่มีความหมาย: จิตอาสา การติดตามแพทย์ โปรเจกต์"], ["Reflecting on what you learned", "สะท้อนสิ่งที่ได้เรียนรู้"]]),
      outcomes: m([["Answer ethics questions with a clear framework", "ตอบโจทย์จริยธรรมด้วยกรอบคิดที่ชัดเจน"], ["Speak calmly and in order under time", "พูดอย่างใจเย็นและเป็นลำดับภายใต้เวลาจำกัด"], ["A plan of experiences for your portfolio", "แผนประสบการณ์สำหรับพอร์ตโฟลิโอ"]]),
      prereq: L("M.4–M.5 interested in medicine, dentistry, pharmacy or veterinary science", "ม.4–ม.5 ที่สนใจแพทย์ ทันตแพทย์ เภสัช หรือสัตวแพทย์"), project: L("A short mock circuit and a personal development plan", "วงจรสัมภาษณ์จำลองแบบสั้น และแผนพัฒนาตนเอง") },
    MMI310: { modes: ALL, modules: m([["How Thai medical schools run MMI and interviews", "คณะแพทย์ไทยจัดสอบ MMI และสัมภาษณ์อย่างไร"], ["Ethics dilemma stations", "สถานีโจทย์จริยธรรม"],
        ["Role-play: breaking news, an upset patient or family", "บทบาทสมมติ: แจ้งข่าวร้าย ผู้ป่วยหรือญาติที่ไม่พอใจ"], ["Picture, data and critical-thinking stations", "สถานีภาพ ข้อมูล และการคิดวิเคราะห์"],
        ["Teamwork and instruction-giving tasks", "งานกลุ่มและการอธิบายให้ผู้อื่นทำตาม"], ["'Why medicine?' and your own story", "“ทำไมอยากเป็นแพทย์” และเรื่องราวของคุณ"], ["Full timed mock circuits with feedback", "วงจรจำลองเต็มรูปแบบจับเวลาพร้อมฟีดแบ็ก"]]),
      outcomes: m([["Know every common station type before the day", "รู้จักสถานีที่พบบ่อยทุกแบบก่อนวันจริง"], ["Use the time in each station well", "ใช้เวลาในแต่ละสถานีได้อย่างคุ้มค่า"], ["A clear, honest story of why you want medicine", "เล่าเหตุผลที่อยากเรียนแพทย์ได้ชัดเจนและจริงใจ"]]),
      prereq: L("M.6 applying to medicine (TPT310 alongside is ideal)", "ม.6 ที่สมัครแพทย์ (เรียนควบคู่ TPT310 ได้ดีที่สุด)"), project: L("At least three full mock circuits with scored feedback", "วงจรจำลองเต็มรูปแบบอย่างน้อย 3 รอบ พร้อมผลคะแนนและฟีดแบ็ก") },
    MMI320: { modes: ALL, modules: m([["MMI and panel formats abroad and in international programmes", "รูปแบบ MMI และคณะกรรมการในต่างประเทศและหลักสูตรนานาชาติ"], ["Answering in English with structure", "ตอบเป็นภาษาอังกฤษอย่างมีโครงสร้าง"],
        ["Linking answers to your personal statement", "เชื่อมคำตอบกับ Personal Statement"], ["Global health topics and medical ethics in English", "ประเด็นสุขภาพโลกและจริยธรรมการแพทย์เป็นภาษาอังกฤษ"],
        ["Situational judgement in interviews", "Situational Judgement ในการสัมภาษณ์"], ["Online interviews: camera, timing and presence", "สัมภาษณ์ออนไลน์: กล้อง เวลา และบุคลิก"], ["Full English mock interviews", "สัมภาษณ์จำลองภาษาอังกฤษเต็มรูปแบบ"]]),
      outcomes: m([["Confident, natural English answers", "ตอบภาษาอังกฤษได้อย่างมั่นใจและเป็นธรรมชาติ"], ["Answers that match your application", "คำตอบสอดคล้องกับใบสมัครของคุณ"], ["Ready for online and in-person interviews", "พร้อมทั้งสัมภาษณ์ออนไลน์และสัมภาษณ์ตัวจริง"]]),
      prereq: L("M.6 or gap year; IELTS 6.5+ level English helps (IEL200)", "ม.6 หรือช่วงพักก่อนเข้ามหาวิทยาลัย ภาษาอังกฤษระดับ IELTS 6.5+ จะช่วยได้มาก (IEL200)"), project: L("Two full English mock interviews with written feedback", "สัมภาษณ์จำลองภาษาอังกฤษเต็มรูปแบบ 2 รอบ พร้อมฟีดแบ็กเป็นลายลักษณ์อักษร") },
    UCT300: { modes: ALL, modules: m([["UCAT format, timing & scoring", "รูปแบบ เวลา และการให้คะแนน UCAT"], ["Verbal Reasoning at speed", "Verbal Reasoning อย่างรวดเร็ว"], ["Decision Making: logic, Venn, probability", "Decision Making: ตรรกะ แผนภาพเวนน์ ความน่าจะเป็น"], ["Quantitative Reasoning with the on-screen calculator", "Quantitative Reasoning ด้วยเครื่องคิดเลขบนจอ"], ["Situational Judgement: professional values", "Situational Judgement: คุณค่าทางวิชาชีพ"], ["Full timed mocks", "ข้อสอบจำลองเต็มรูปแบบจับเวลา"]]),
      outcomes: m([["Work at UCAT speed without panic", "ทำข้อสอบได้ทันความเร็ว UCAT โดยไม่ตื่นตระหนก"], ["A strong SJ band", "ได้ SJ Band ที่ดี"], ["A score that keeps Thai and UK options open", "คะแนนที่เปิดทางทั้งในไทยและสหราชอาณาจักร"]]),
      prereq: L("M.5–M.6; good English (ENG230 or IEL200)", "ม.5–ม.6 และภาษาอังกฤษดี (ENG230 หรือ IEL200)"), project: L("Full UCAT mocks with a section-by-section plan", "UCAT จำลองเต็มรูปแบบพร้อมแผนรายพาร์ต") },
    UKT320: { modes: ALL, modules: m([["Which UK courses use TMUA or ESAT", "สาขาใดในสหราชอาณาจักรใช้ TMUA หรือ ESAT"], ["TMUA paper 1: applications of maths", "TMUA ฉบับที่ 1: การประยุกต์คณิตศาสตร์"], ["TMUA paper 2: mathematical reasoning & proof", "TMUA ฉบับที่ 2: การให้เหตุผลและการพิสูจน์"], ["ESAT maths modules", "ESAT ส่วนคณิตศาสตร์"], ["ESAT physics, chemistry or biology modules", "ESAT ส่วนฟิสิกส์ เคมี หรือชีววิทยา"], ["Timed papers without a calculator", "ข้อสอบจับเวลาโดยไม่ใช้เครื่องคิดเลข"]]),
      outcomes: m([["Fast, accurate maths without a calculator", "คำนวณเร็วและแม่นโดยไม่ใช้เครื่องคิดเลข"], ["Spot the trick in reasoning questions", "มองเห็นกับดักในโจทย์การให้เหตุผล"], ["A competitive score for Oxbridge and Imperial", "คะแนนที่แข่งขันได้สำหรับ Oxbridge และ Imperial"]]),
      prereq: L("Strong M.5–M.6 maths (MTH230) and physics (PHY230)", "คณิต ม.5–ม.6 (MTH230) และฟิสิกส์ (PHY230) ที่แข็งแรง"), project: L("Timed full papers with worked solutions", "ข้อสอบเต็มฉบับจับเวลาพร้อมเฉลยละเอียด") }
  };
  Object.keys(det).forEach(function (k) { D.details[k] = det[k]; });

  /* ------------------------------------------------------------ v6.5 r77: more core subjects, entrance prep and STEM for younger learners */
  var add2 = [
    { code: "MTH120", track: "acad", level: 1, hours: 40,
      title: L("Mathematics · P.4–P.6 (foundation for M.1 entrance)", "คณิตศาสตร์ ป.4–ป.6 (ปูพื้นสอบเข้า ม.1)"),
      text: L("Fractions, decimals, ratio, geometry and word problems done properly, with thinking puzzles — a strong base before secondary school and its entrance tests.", "เศษส่วน ทศนิยม อัตราส่วน เรขาคณิต และโจทย์ปัญหาแบบเข้าใจจริง พร้อมโจทย์ฝึกคิด ฐานแน่นก่อนขึ้นมัธยมและสอบเข้า ม.1"),
      tools: ["Visual maths", "Thinking puzzles", "Weekly practice"] },
    { code: "ENG120", track: "acad", level: 1, hours: 40,
      title: L("English · P.4–P.6 (foundation for EP / M.1 entrance)", "ภาษาอังกฤษ ป.4–ป.6 (ปูพื้นสอบเข้า EP / ม.1)"),
      text: L("Phonics to fluent reading, everyday grammar, vocabulary games and speaking practice — confident English before English Programme and M.1 entrance tests.", "จากการออกเสียงสู่การอ่านคล่อง ไวยากรณ์ที่ใช้จริง เกมคำศัพท์ และฝึกพูด ให้มั่นใจภาษาอังกฤษก่อนสอบเข้าโครงการ EP และ ม.1"),
      tools: ["Graded readers", "Vocabulary games", "Speaking practice"] },
    { code: "SCI130", track: "acad", level: 1, hours: 48,
      title: L("Science · M.1–M.3", "วิทยาศาสตร์ ม.1–ม.3"),
      text: L("Matter, cells, forces, energy, electricity, Earth and space through experiments and clear explanations — the base for physics, chemistry and biology at M.4.", "สาร เซลล์ แรง พลังงาน ไฟฟ้า โลกและอวกาศ ผ่านการทดลองและคำอธิบายที่ชัดเจน ฐานของฟิสิกส์ เคมี และชีววิทยา ม.4"),
      tools: ["Lab activities", "Concept maps", "Practice tests"] },
    { code: "SKM110", track: "acad", level: 1, hours: 30,
      title: L("Maths & Science for M.1 Entrance (special programmes)", "คณิต-วิทย์ สอบเข้า ม.1 (ห้องเรียนพิเศษ)"),
      text: L("Exam-style maths and science for M.1 entrance to Gifted, science-maths and English programmes: speed, accuracy and timed mock papers.", "คณิตศาสตร์และวิทยาศาสตร์แนวข้อสอบเข้า ม.1 ห้องเรียนพิเศษ Gifted วิทย์-คณิต และ EP เน้นความเร็ว ความแม่นยำ และข้อสอบจำลองจับเวลา"),
      tools: ["Timed mock papers", "Error log", "Parent reports"] },
    { code: "SKM140", track: "acad", level: 2, hours: 40,
      title: L("Maths & Science for M.4 Entrance (science-maths programmes)", "คณิต-วิทย์ สอบเข้า ม.4 (ห้องเรียนพิเศษวิทย์-คณิต)"),
      text: L("Lower-secondary maths, physics, chemistry and biology at entrance-test level, with challenge problems and full timed mocks for science-maths programmes at leading schools.", "คณิตศาสตร์ ฟิสิกส์ เคมี และชีววิทยา ม.ต้น ระดับข้อสอบเข้า พร้อมโจทย์ท้าทายและข้อสอบจำลองเต็มฉบับ สำหรับห้องเรียนพิเศษวิทย์-คณิตของโรงเรียนชั้นนำ"),
      tools: ["Challenge sets", "Full mock tests", "Score tracking"] },
    { code: "CHM230", track: "acad", level: 2, hours: 60,
      title: L("Intensive Chemistry · M.4–M.6 (A-Level Chemistry · TBAT)", "เคมีเข้มข้น ม.4–ม.6 (A-Level เคมี · TBAT)"),
      text: L("Atoms, bonding, stoichiometry, gases, equilibrium, acids and bases, electrochemistry and organic chemistry — understood, then drilled for A-Level and TBAT.", "อะตอม พันธะเคมี ปริมาณสารสัมพันธ์ แก๊ส สมดุลเคมี กรด-เบส ไฟฟ้าเคมี และเคมีอินทรีย์ เข้าใจก่อนแล้วฝึกแนวข้อสอบ A-Level และ TBAT"),
      tools: ["Reaction maps", "Calculation drills", "Past-style papers"] },
    { code: "BIO230", track: "acad", level: 2, hours: 60,
      title: L("Intensive Biology · M.4–M.6 (A-Level Biology · TBAT)", "ชีววิทยาเข้มข้น ม.4–ม.6 (A-Level ชีวะ · TBAT)"),
      text: L("Cells, genetics, evolution, human body systems, plants and ecology with diagrams that make sense — for A-Level Biology, TBAT and medicine-track interviews.", "เซลล์ พันธุศาสตร์ วิวัฒนาการ ระบบร่างกายมนุษย์ พืช และนิเวศวิทยา ด้วยแผนภาพที่เข้าใจง่าย สำหรับ A-Level ชีววิทยา TBAT และสายแพทย์"),
      tools: ["Visual notes", "Mind maps", "Past-style papers"] },
    { code: "STM120", track: "ai", level: 1, hours: 24,
      title: L("STEM & AI Explorer · M.1–M.3", "STEM & AI Explorer · ม.1–ม.3"),
      text: L("Science, maths and coding come together in small projects: sensors, data, a first AI model and a demo day — the fun way into STEM and AI.", "วิทยาศาสตร์ คณิตศาสตร์ และการเขียนโค้ดมารวมกันในโปรเจกต์เล็ก ๆ ทั้งเซนเซอร์ ข้อมูล โมเดล AI ตัวแรก และวันนำเสนอผลงาน ทางเข้าสู่ STEM และ AI ที่สนุก"),
      tools: ["micro:bit", "Teachable Machine", "Python"] }
    ,{ code: "ENG140", track: "acad", level: 1, hours: 36,
      title: L("English for M.1 Entrance (EP · Gifted · special programmes)", "ติวอังกฤษสอบเข้า ม.1 (EP · Gifted · ห้องเรียนพิเศษ)"),
      text: L("Grammar, vocabulary, reading and conversation at entrance-test level, plus interview practice — for English Programme and special-programme M.1 entrance.", "ไวยากรณ์ คำศัพท์ การอ่าน และบทสนทนาระดับข้อสอบเข้า พร้อมฝึกสัมภาษณ์ สำหรับสอบเข้า ม.1 โครงการ EP และห้องเรียนพิเศษ"),
      tools: ["Timed mock papers", "Interview practice", "Vocabulary bank"] },
    { code: "MTH115", track: "acad", level: 1, hours: 36,
      title: L("Maths for M.1 Entrance", "ติวคณิตสอบเข้า ม.1"),
      text: L("P.6 maths taken to entrance-test level: number, fractions, ratio, geometry and tricky word problems, with speed techniques and timed mocks.", "คณิต ป.6 ยกระดับสู่แนวข้อสอบเข้า ทั้งจำนวน เศษส่วน อัตราส่วน เรขาคณิต และโจทย์ปัญหาพลิกแพลง พร้อมเทคนิคคิดเร็วและข้อสอบจำลองจับเวลา"),
      tools: ["Speed techniques", "Timed mock papers", "Error log"] },
    { code: "MTH145", track: "acad", level: 2, hours: 40,
      title: L("Maths for M.4 Entrance (science-maths programmes)", "ติวคณิตสอบเข้า ม.4 (ห้องวิทย์-คณิต)"),
      text: L("All of M.1–M.3 maths at entrance level — algebra, geometry, statistics and challenge problems — for M.4 science-maths and special programmes.", "คณิต ม.1–ม.3 ครบทุกบทในระดับข้อสอบเข้า ทั้งพีชคณิต เรขาคณิต สถิติ และโจทย์ท้าทาย สำหรับสอบเข้า ม.4 ห้องวิทย์-คณิตและห้องเรียนพิเศษ"),
      tools: ["Challenge sets", "Full mock tests", "Score tracking"] },
    { code: "TOF200", track: "acad", level: 2, hours: 40,
      title: L("TOEFL iBT Preparation", "ติว TOEFL iBT"),
      text: L("Reading, Listening, Speaking and Writing for TOEFL iBT, with templates for the speaking and writing tasks, timed practice and personal feedback — for study abroad and international programmes.", "ครบทั้ง Reading, Listening, Speaking และ Writing สำหรับ TOEFL iBT พร้อมโครงคำตอบ Speaking/Writing ฝึกจับเวลา และคำแนะนำรายบุคคล สำหรับเรียนต่อต่างประเทศและหลักสูตรนานาชาติ"),
      tools: ["Timed practice", "Speaking templates", "Writing feedback"] },
    { code: "ENG160", track: "acad", level: 2, hours: 60,
      title: L("Intensive English · M.1–M.3 (strong English before M.4)", "ภาษาอังกฤษเข้มข้น ม.1–ม.3 (แน่นก่อนขึ้น ม.ปลาย)"),
      text: L("For M.1–M.3 learners who want English well above school level before upper secondary: accurate grammar, wide reading, writing from paragraphs to short essays, and confident speaking. Level checks on the CEFR scale at the start and end, weekly writing feedback, and practice with M.4 entrance papers and IELTS / TOEFL Junior-style tasks.",
              "สำหรับนักเรียน ม.1–ม.3 ที่อยากมีภาษาอังกฤษสูงกว่าระดับในโรงเรียนก่อนขึ้น ม.ปลาย ไวยากรณ์แม่นยำ อ่านกว้างและลึก เขียนตั้งแต่ย่อหน้าจนถึงเรียงความสั้น และพูดได้อย่างมั่นใจ วัดระดับตามมาตรฐาน CEFR ตอนเริ่มและตอนจบ ตรวจงานเขียนทุกสัปดาห์ และฝึกข้อสอบเข้า ม.4 กับโจทย์แนว IELTS / TOEFL Junior"),
      tools: ["CEFR level checks", "Weekly writing feedback", "Speaking club", "Timed reading"] },
    { code: "ENG260", track: "acad", level: 3, hours: 80,
      title: L("Intensive English+ · A-Level, IELTS & TOEFL (M.4–M.6)", "ภาษาอังกฤษเข้มข้นพิเศษ · A-Level, IELTS และ TOEFL (ม.4–ม.6)"),
      text: L("Our strongest English course, for M.4–M.6 learners who need top scores: A-Level English for TCAS, IELTS Academic and TOEFL iBT in one plan. Academic vocabulary, reading at speed, grammar and error spotting, essays marked the way examiners mark, speaking under exam conditions, and a full timed mock every two weeks with a score tracker.",
              "คอร์สภาษาอังกฤษที่เข้มข้นที่สุดของเรา สำหรับนักเรียน ม.4–ม.6 ที่ต้องการคะแนนสูง ครบทั้ง A-Level ภาษาอังกฤษสำหรับ TCAS, IELTS Academic และ TOEFL iBT ในแผนเดียว คำศัพท์เชิงวิชาการ อ่านเร็วและแม่น ไวยากรณ์และการหาจุดผิด เรียงความที่ตรวจตามเกณฑ์ผู้ตรวจ ฝึกพูดเหมือนสอบจริง และข้อสอบจำลองเต็มฉบับจับเวลาทุกสองสัปดาห์ พร้อมกราฟติดตามคะแนน"),
      tools: ["Full mocks every 2 weeks", "Examiner-style marking", "Score tracker", "Vocabulary system"] },
    { code: "MTH160", track: "acad", level: 2, hours: 60,
      title: L("Advanced Maths · M.1–M.3 (a step above MTH130, ahead to M.4)", "คณิตศาสตร์ขั้นสูง ม.1–ม.3 (ต่อยอดจาก MTH130 นำหน้าก่อนขึ้น ม.4)"),
      text: L("For M.1–M.3 learners who want maths well above school level before upper secondary: algebra and functions done properly, geometry with proof, number and counting, and harder problems every week. It also prepares for M.4 science-maths entrance tests and gives a head start on M.4 topics.",
              "สำหรับนักเรียน ม.1–ม.3 ที่อยากมีคณิตศาสตร์สูงกว่าระดับในโรงเรียนก่อนขึ้น ม.ปลาย พีชคณิตและฟังก์ชันอย่างเข้าใจจริง เรขาคณิตพร้อมการพิสูจน์ จำนวนและการนับ และโจทย์ท้าทายทุกสัปดาห์ เตรียมสอบเข้า ม.4 ห้องวิทย์-คณิต และปูพื้นเนื้อหา ม.4 ล่วงหน้า"),
      tools: ["Challenge sets", "Proof practice", "Monthly tests", "Error log"] },
    { code: "MTH260", track: "acad", level: 3, hours: 80,
      title: L("Advanced Maths+ · M.4–M.6 for top scores (a step above MTH230)", "คณิตศาสตร์ขั้นสูง ม.4–ม.6 สำหรับคะแนนสูงสุด (ต่อยอดจาก MTH230)"),
      text: L("Our strongest maths course, one step above MTH230, for M.4–M.6 learners aiming at top scores: all of upper-secondary maths at test level for A-Level Maths 1 (TCAS), with SAT Math and CU-AAT Math for international programmes. Topic by topic, then mixed papers, with a full timed mock every two weeks and a score tracker.",
              "คอร์สคณิตศาสตร์ที่เข้มข้นที่สุดของเรา ต่อยอดจาก MTH230 สำหรับนักเรียน ม.4–ม.6 ที่ต้องการคะแนนสูง เนื้อหาคณิต ม.ปลายครบทุกบทในระดับข้อสอบ A-Level คณิต 1 (TCAS) พร้อม SAT Math และ CU-AAT Math สำหรับหลักสูตรนานาชาติ เรียนทีละบทแล้วฝึกข้อสอบรวม มีข้อสอบจำลองเต็มฉบับจับเวลาทุกสองสัปดาห์ พร้อมกราฟติดตามคะแนน"),
      tools: ["Full mocks every 2 weeks", "Topic drills", "Score tracker", "Error log"] },
    { code: "PHY160", track: "acad", level: 2, hours: 48,
      title: L("Advanced Physics · M.1–M.3 (a step above PHY130, ahead to M.4)", "ฟิสิกส์ขั้นสูง ม.1–ม.3 (ต่อยอดจาก PHY130 นำหน้าก่อนขึ้น ม.4)"),
      text: L("For M.1–M.3 learners who want physics to make sense before upper secondary: motion and graphs, forces, energy, electricity and waves, using the algebra and vectors M.4 physics needs. Hands-on experiments, problem sets at entrance-test level and a head start on M.4 mechanics.",
              "สำหรับนักเรียน ม.1–ม.3 ที่อยากเข้าใจฟิสิกส์จริงก่อนขึ้น ม.ปลาย การเคลื่อนที่และกราฟ แรง พลังงาน ไฟฟ้า และคลื่น โดยใช้พีชคณิตและเวกเตอร์ที่ฟิสิกส์ ม.4 ต้องใช้ มีการทดลองจริง โจทย์ระดับข้อสอบเข้า ม.4 และปูพื้นกลศาสตร์ ม.4 ล่วงหน้า"),
      tools: ["Experiments", "Graphs & vectors", "Problem sets", "Monthly tests"] },
    { code: "PHY260", track: "acad", level: 3, hours: 80,
      title: L("Advanced Physics+ · M.4–M.6 for top scores (a step above PHY230)", "ฟิสิกส์ขั้นสูง ม.4–ม.6 สำหรับคะแนนสูงสุด (ต่อยอดจาก PHY230)"),
      text: L("Our strongest physics course, one step above PHY230, for M.4–M.6 learners aiming at engineering, medicine or science: all of upper-secondary physics at test level for A-Level Physics (TCAS), with the physics in TPAT3 and CU-ATS Physics. Mechanics to modern physics, worked step by step, then mixed papers and a full timed mock every two weeks.",
              "คอร์สฟิสิกส์ที่เข้มข้นที่สุดของเรา ต่อยอดจาก PHY230 สำหรับนักเรียน ม.4–ม.6 ที่มุ่งวิศวะ แพทย์ หรือวิทยาศาสตร์ เนื้อหาฟิสิกส์ ม.ปลายครบทุกบทในระดับข้อสอบ A-Level ฟิสิกส์ (TCAS) พร้อมฟิสิกส์ใน TPAT3 และ CU-ATS Physics ตั้งแต่กลศาสตร์ถึงฟิสิกส์ยุคใหม่ ทำทีละขั้นแล้วฝึกข้อสอบรวม มีข้อสอบจำลองเต็มฉบับจับเวลาทุกสองสัปดาห์"),
      tools: ["Full mocks every 2 weeks", "Step-by-step solutions", "Score tracker", "Error log"] }
  ];
  add2.forEach(function (c) { D.courses.push(c); });
  var det2 = {
    MTH120: { modes: ALL, modules: m([["Fractions, decimals & percentages", "เศษส่วน ทศนิยม และร้อยละ"], ["Ratio, rate & measurement", "อัตราส่วน อัตรา และการวัด"], ["Shapes, area & volume", "รูปทรง พื้นที่ และปริมาตร"], ["Word problems step by step", "โจทย์ปัญหาทีละขั้น"], ["Thinking puzzles & patterns", "โจทย์ฝึกคิดและแบบรูป"]]),
      outcomes: m([["Fast, careful calculation", "คิดเลขเร็วและรอบคอบ"], ["Solve word problems with a plan", "แก้โจทย์ปัญหาอย่างมีขั้นตอน"], ["Ready for M.1 entrance maths", "พร้อมสำหรับคณิตสอบเข้า ม.1"]]),
      prereq: L("P.4–P.6; a short level check first", "ป.4–ป.6 มีแบบทดสอบวัดระดับสั้น ๆ ก่อนเรียน"), project: L("A maths notebook and a progress report each month", "สมุดคณิตส่วนตัวและรายงานความก้าวหน้าทุกเดือน") },
    ENG120: { modes: ALL, modules: m([["Phonics & reading aloud", "การออกเสียงและการอ่านออกเสียง"], ["Everyday grammar", "ไวยากรณ์ในชีวิตประจำวัน"], ["Vocabulary by topic", "คำศัพท์ตามหัวข้อ"], ["Short writing: sentences to paragraphs", "การเขียนสั้น: จากประโยคสู่ย่อหน้า"], ["Speaking & listening games", "เกมฝึกพูดและฟัง"]]),
      outcomes: m([["Read short stories fluently", "อ่านเรื่องสั้นได้คล่อง"], ["Speak in full sentences", "พูดเป็นประโยคเต็มได้"], ["Ready for EP and M.1 entrance English", "พร้อมสำหรับภาษาอังกฤษสอบเข้า EP และ ม.1"]]),
      prereq: L("P.4–P.6; level check first", "ป.4–ป.6 มีแบบทดสอบวัดระดับก่อนเรียน"), project: L("A reading log and a short show-and-tell", "บันทึกการอ่านและการพูดนำเสนอสั้น ๆ") },
    SCI130: { modes: ALL, modules: m([["Matter & its changes", "สารและการเปลี่ยนแปลง"], ["Cells & living things", "เซลล์และสิ่งมีชีวิต"], ["Forces, motion & energy", "แรง การเคลื่อนที่ และพลังงาน"], ["Electricity & circuits", "ไฟฟ้าและวงจร"], ["Earth, weather & space", "โลก ลมฟ้าอากาศ และอวกาศ"], ["Experiments & lab reports", "การทดลองและรายงานผล"]]),
      outcomes: m([["Explain science in your own words", "อธิบายวิทยาศาสตร์ด้วยคำพูดของตัวเอง"], ["Plan and report a fair test", "วางแผนและรายงานการทดลองได้"], ["Higher school science scores", "คะแนนวิทยาศาสตร์ในโรงเรียนสูงขึ้น"]]),
      prereq: L("M.1–M.3", "ม.1–ม.3"), project: L("A science fair–style experiment", "การทดลองแบบงานวิทยาศาสตร์") },
    SKM110: { modes: ALL, modules: m([["Number & algebra at entrance level", "จำนวนและพีชคณิตระดับข้อสอบเข้า"], ["Geometry & measurement", "เรขาคณิตและการวัด"], ["Science concepts for P.6", "แนวคิดวิทยาศาสตร์ ป.6"], ["Analytical & logic questions", "ข้อสอบวิเคราะห์และตรรกะ"], ["Timed mock papers & review", "ข้อสอบจำลองจับเวลาและเฉลยละเอียด"]]),
      outcomes: m([["Finish papers on time", "ทำข้อสอบทันเวลา"], ["Fewer careless mistakes", "พลาดจากความไม่รอบคอบน้อยลง"], ["A clear target score", "รู้คะแนนเป้าหมายที่ชัดเจน"]]),
      prereq: L("P.5–P.6", "ป.5–ป.6"), project: L("Three full mock tests with a score report", "ข้อสอบจำลองเต็มฉบับ 3 ชุดพร้อมรายงานคะแนน") },
    SKM140: { modes: ALL, modules: m([["Maths: algebra, geometry, statistics (M.1–M.3)", "คณิต: พีชคณิต เรขาคณิต สถิติ (ม.1–ม.3)"], ["Physics for entrance tests", "ฟิสิกส์แนวข้อสอบเข้า"], ["Chemistry for entrance tests", "เคมีแนวข้อสอบเข้า"], ["Biology for entrance tests", "ชีววิทยาแนวข้อสอบเข้า"], ["Challenge problems", "โจทย์ท้าทาย"], ["Full timed mocks", "ข้อสอบจำลองเต็มฉบับจับเวลา"]]),
      outcomes: m([["Cover every entrance-test topic", "ครอบคลุมทุกหัวข้อที่ออกสอบ"], ["Speed and accuracy under time", "เร็วและแม่นภายใต้เวลาจำกัด"], ["Confident on test day", "มั่นใจในวันสอบ"]]),
      prereq: L("M.2–M.3", "ม.2–ม.3"), project: L("Mock-test score tracker shared with parents", "ตารางติดตามคะแนนสอบจำลองที่ผู้ปกครองดูได้") },
    CHM230: { modes: ALL, modules: m([["Atoms, periodic table & bonding", "อะตอม ตารางธาตุ และพันธะเคมี"], ["Stoichiometry & solutions", "ปริมาณสารสัมพันธ์และสารละลาย"], ["Gases, kinetics & equilibrium", "แก๊ส อัตราการเกิดปฏิกิริยา และสมดุล"], ["Acids, bases & electrochemistry", "กรด-เบส และไฟฟ้าเคมี"], ["Organic chemistry & polymers", "เคมีอินทรีย์และพอลิเมอร์"], ["Exam technique: A-Level & TBAT", "เทคนิคข้อสอบ A-Level และ TBAT"]]),
      outcomes: m([["Do chemistry calculations with confidence", "คำนวณเคมีได้อย่างมั่นใจ"], ["Link reactions instead of memorising", "เชื่อมโยงปฏิกิริยาแทนการท่องจำ"], ["Strong A-Level Chemistry scores", "คะแนน A-Level เคมีแข็งแรง"]]),
      prereq: L("M.4–M.6 (or SCI130)", "ม.4–ม.6 (หรือผ่าน SCI130)"), project: L("Full mock papers with a personal error log", "ข้อสอบจำลองเต็มฉบับพร้อมบันทึกจุดพลาด") },
    BIO230: { modes: ALL, modules: m([["Cells & biomolecules", "เซลล์และสารชีวโมเลกุล"], ["Genetics & DNA", "พันธุศาสตร์และ DNA"], ["Evolution & diversity", "วิวัฒนาการและความหลากหลาย"], ["Human body systems", "ระบบร่างกายมนุษย์"], ["Plants & ecology", "พืชและนิเวศวิทยา"], ["Exam technique: A-Level, TBAT & medicine track", "เทคนิคข้อสอบ A-Level, TBAT และสายแพทย์"]]),
      outcomes: m([["Remember biology through understanding", "จำชีววิทยาได้เพราะเข้าใจ"], ["Answer data and diagram questions", "ตอบโจทย์ข้อมูลและแผนภาพได้"], ["Ready for medicine-track tests", "พร้อมสำหรับข้อสอบสายแพทย์"]]),
      prereq: L("M.4–M.6", "ม.4–ม.6"), project: L("Visual summary notes and full mock papers", "สรุปแบบแผนภาพและข้อสอบจำลองเต็มฉบับ") },
    STM120: { modes: ALL, modules: m([["Thinking like a scientist & engineer", "คิดแบบนักวิทยาศาสตร์และวิศวกร"], ["Sensors & micro:bit projects", "เซนเซอร์และโปรเจกต์ micro:bit"], ["Data: measure, graph, explain", "ข้อมูล: วัด สร้างกราฟ และอธิบาย"], ["First AI model with Teachable Machine", "โมเดล AI ตัวแรกด้วย Teachable Machine"], ["Intro to Python", "เริ่มต้น Python"], ["Demo day", "วันนำเสนอผลงาน"]]),
      outcomes: m([["Build and explain a working STEM project", "สร้างและอธิบายโปรเจกต์ STEM ที่ใช้งานได้จริง"], ["Understand what AI can and cannot do", "เข้าใจว่า AI ทำอะไรได้และไม่ได้"], ["Ready for Python and AI courses", "พร้อมต่อยอดคอร์ส Python และ AI"]]),
      prereq: L("M.1–M.3 (P.6 welcome); no coding needed", "ม.1–ม.3 (ป.6 ก็ได้) ไม่ต้องมีพื้นฐานโค้ด"), project: L("A sensor + AI mini project shown on demo day", "มินิโปรเจกต์เซนเซอร์ + AI นำเสนอในวันเดโม") }
  };
  det2.MTH160 = { modes: ALL, modules: m([["Level check and a personal plan", "วัดระดับและวางแผนรายบุคคล"],
      ["Algebra: expressions, equations, inequalities and word problems", "พีชคณิต: นิพจน์ สมการ อสมการ และโจทย์ปัญหา"],
      ["Functions and graphs: linear and quadratic", "ฟังก์ชันและกราฟ: เชิงเส้นและกำลังสอง"],
      ["Geometry with proof: triangles, circles, similarity, Pythagoras", "เรขาคณิตพร้อมการพิสูจน์: สามเหลี่ยม วงกลม ความคล้าย และพีทาโกรัส"],
      ["Number and counting: factors, powers, roots, ratio", "จำนวนและการนับ: ตัวประกอบ เลขยกกำลัง กรณฑ์ และอัตราส่วน"],
      ["Statistics and probability", "สถิติและความน่าจะเป็น"],
      ["Challenge problems and M.4 entrance papers, timed", "โจทย์ท้าทายและข้อสอบเข้า ม.4 แบบจับเวลา"],
      ["Head start on M.4: sets, real numbers and exponents", "ปูพื้น ม.4 ล่วงหน้า: เซต จำนวนจริง และเลขยกกำลัง"]]),
    outcomes: m([["Solve multi-step problems with a clear written method", "แก้โจทย์หลายขั้นตอนด้วยวิธีเขียนที่ชัดเจน"],
      ["Ready for M.4 science-maths entrance tests", "พร้อมสอบเข้า ม.4 ห้องวิทย์-คณิต"],
      ["Start M.4 maths ahead, not catching up", "เริ่ม ม.4 นำหน้า ไม่ต้องตามเก็บ"]]),
    prereq: L("M.1–M.3; we check the level first (MTH130 level or above works best)", "ม.1–ม.3 มีแบบทดสอบวัดระดับก่อนเรียน (ระดับ MTH130 ขึ้นไปจะได้ผลดีที่สุด)"),
    project: L("Monthly tests with a written report for parents, and a final timed entrance-style paper", "ทดสอบรายเดือนพร้อมรายงานถึงผู้ปกครอง และข้อสอบแนวสอบเข้าจับเวลาชุดสุดท้าย") };
  det2.MTH260 = { modes: ALL, modules: m([["Diagnostic in A-Level, SAT and CU-AAT formats, then one target plan", "วัดระดับด้วยข้อสอบแนว A-Level, SAT และ CU-AAT แล้ววางแผนเป้าหมายเดียว"],
      ["Sets, logic, real numbers, exponents and logarithms", "เซต ตรรกศาสตร์ จำนวนจริง เลขยกกำลัง และลอการิทึม"],
      ["Functions, trigonometry and analytic geometry", "ฟังก์ชัน ตรีโกณมิติ และเรขาคณิตวิเคราะห์"],
      ["Vectors, matrices and complex numbers", "เวกเตอร์ เมทริกซ์ และจำนวนเชิงซ้อน"],
      ["Sequences, series and calculus", "ลำดับ อนุกรม และแคลคูลัส"],
      ["Counting, probability and statistics", "การนับ ความน่าจะเป็น และสถิติ"],
      ["SAT Math and CU-AAT Math: format, speed and the guessing rule", "SAT Math และ CU-AAT Math: รูปแบบ ความเร็ว และกฎการเดา"],
      ["Full timed mocks every two weeks with an error log", "ข้อสอบจำลองเต็มฉบับจับเวลาทุกสองสัปดาห์ พร้อมบันทึกจุดพลาด"]]),
    outcomes: m([["A strong A-Level Maths 1 score for your TCAS programme", "คะแนน A-Level คณิต 1 ที่แข็งแรงสำหรับหลักสูตรที่ยื่น TCAS"],
      ["Aim for SAT Math 700–800 or your programme's CU-AAT Math minimum and above", "ตั้งเป้า SAT Math 700–800 หรือ CU-AAT Math ถึงเกณฑ์ของหลักสูตรขึ้นไป"],
      ["Know which test to take, when, and what score you need", "รู้ว่าควรสอบอะไร เมื่อไร และต้องได้คะแนนเท่าไร"]]),
    prereq: L("M.4–M.6; already strong in school maths (MTH230 level, or MTH160); we check the level first", "ม.4–ม.6 คณิตในโรงเรียนแข็งแรงแล้ว (ระดับ MTH230 หรือผ่าน MTH160) มีแบบทดสอบวัดระดับก่อนเรียน"),
    project: L("Fortnightly full mocks with a score tracker and a final test-day plan", "ข้อสอบจำลองเต็มฉบับทุกสองสัปดาห์ พร้อมกราฟคะแนนและแผนวันสอบจริง") };
  det2.PHY160 = { modes: ALL, modules: m([["Level check and a personal plan", "วัดระดับและวางแผนรายบุคคล"],
      ["Measurement, units and the maths physics needs", "การวัด หน่วย และคณิตที่ฟิสิกส์ต้องใช้"],
      ["Motion and graphs: distance, speed, acceleration", "การเคลื่อนที่และกราฟ: ระยะทาง อัตราเร็ว และความเร่ง"],
      ["Forces and Newton's laws, with simple vectors", "แรงและกฎของนิวตัน พร้อมเวกเตอร์เบื้องต้น"],
      ["Work, energy, power and pressure", "งาน พลังงาน กำลัง และความดัน"],
      ["Electricity: circuits, Ohm's law and power", "ไฟฟ้า: วงจร กฎของโอห์ม และกำลังไฟฟ้า"],
      ["Waves, sound and light", "คลื่น เสียง และแสง"],
      ["Entrance-level problem sets and a head start on M.4 mechanics", "โจทย์ระดับข้อสอบเข้า และปูพื้นกลศาสตร์ ม.4 ล่วงหน้า"]]),
    outcomes: m([["Explain each idea in words, graphs and equations", "อธิบายแต่ละเรื่องได้ทั้งด้วยคำพูด กราฟ และสมการ"],
      ["Solve multi-step physics problems with units checked", "แก้โจทย์ฟิสิกส์หลายขั้นตอนพร้อมตรวจหน่วย"],
      ["Start M.4 physics ahead, not catching up", "เริ่มฟิสิกส์ ม.4 นำหน้า ไม่ต้องตามเก็บ"]]),
    prereq: L("M.1–M.3; comfortable with basic algebra (PHY130 level or above)", "ม.1–ม.3 ใช้พีชคณิตเบื้องต้นได้คล่อง (ระดับ PHY130 ขึ้นไป)"),
    project: L("A small experiment report with graphs, plus monthly tests and a report for parents", "รายงานการทดลองพร้อมกราฟ ทดสอบรายเดือน และรายงานถึงผู้ปกครอง") };
  det2.PHY260 = { modes: ALL, modules: m([["Diagnostic in A-Level, TPAT3 and CU-ATS formats, then one target plan", "วัดระดับด้วยข้อสอบแนว A-Level, TPAT3 และ CU-ATS แล้ววางแผนเป้าหมายเดียว"],
      ["Mechanics: kinematics, forces, momentum, energy, rotation", "กลศาสตร์: การเคลื่อนที่ แรง โมเมนตัม พลังงาน และการหมุน"],
      ["Oscillations, waves, sound and light", "การสั่น คลื่น เสียง และแสง"],
      ["Heat, gases and fluids", "ความร้อน แก๊ส และของไหล"],
      ["Electricity and magnetism", "ไฟฟ้าและแม่เหล็ก"],
      ["Modern physics: atoms, nuclei and quanta", "ฟิสิกส์ยุคใหม่: อะตอม นิวเคลียส และควอนตัม"],
      ["Physics in English for CU-ATS and international programmes", "ฟิสิกส์ภาษาอังกฤษสำหรับ CU-ATS และหลักสูตรนานาชาติ"],
      ["Full timed mocks every two weeks with an error log", "ข้อสอบจำลองเต็มฉบับจับเวลาทุกสองสัปดาห์ พร้อมบันทึกจุดพลาด"]]),
    outcomes: m([["A strong A-Level Physics score for your TCAS programme", "คะแนน A-Level ฟิสิกส์ที่แข็งแรงสำหรับหลักสูตรที่ยื่น TCAS"],
      ["Confident with the physics in TPAT3 and CU-ATS Physics", "มั่นใจกับฟิสิกส์ใน TPAT3 และ CU-ATS Physics"],
      ["Know which test to take, when, and what score you need", "รู้ว่าควรสอบอะไร เมื่อไร และต้องได้คะแนนเท่าไร"]]),
    prereq: L("M.4–M.6; solid algebra and trigonometry (PHY160 or PHY230 level); we check the level first", "ม.4–ม.6 พีชคณิตและตรีโกณมิติแน่น (ระดับ PHY160 หรือ PHY230) มีแบบทดสอบวัดระดับก่อนเรียน"),
    project: L("Fortnightly full mocks with a score tracker and a final test-day plan", "ข้อสอบจำลองเต็มฉบับทุกสองสัปดาห์ พร้อมกราฟคะแนนและแผนวันสอบจริง") };
  det2.ENG160 = { modes: ALL, modules: m([["Level check (CEFR) and a personal plan", "วัดระดับตาม CEFR และวางแผนรายบุคคล"],
      ["Grammar accuracy: tenses, clauses, passive, conditionals", "ไวยากรณ์ให้แม่น: กาล อนุประโยค Passive และ Conditionals"],
      ["Vocabulary that grows every week: word families and collocations", "คำศัพท์ที่เพิ่มทุกสัปดาห์: กลุ่มคำและคำที่ใช้คู่กัน"],
      ["Reading longer texts: stories, news and science articles", "อ่านบทความยาว: เรื่องสั้น ข่าว และบทความวิทยาศาสตร์"],
      ["Writing: from clear paragraphs to a 250-word essay", "การเขียน: จากย่อหน้าที่ชัดเจนสู่เรียงความ 250 คำ"],
      ["Listening and speaking: discussions and short presentations", "การฟังและการพูด: การอภิปรายและการนำเสนอสั้น ๆ"],
      ["Test skills: M.4 entrance papers, IELTS and TOEFL Junior-style tasks", "ทักษะทำข้อสอบ: ข้อสอบเข้า ม.4 และโจทย์แนว IELTS / TOEFL Junior"],
      ["Monthly progress test with a report for parents", "ทดสอบความก้าวหน้ารายเดือนพร้อมรายงานถึงผู้ปกครอง"]]),
    outcomes: m([["Aim one CEFR step up (for example A2 → B1 or B1 → B2), checked at the start and end", "ตั้งเป้าขึ้นหนึ่งระดับ CEFR (เช่น A2 → B1 หรือ B1 → B2) วัดผลตอนเริ่มและตอนจบ"],
      ["Write a clear, well-organised essay of about 250 words", "เขียนเรียงความประมาณ 250 คำที่ชัดเจนและเป็นระบบ"],
      ["Ready for M.4 entrance English and a strong start on IELTS or TOEFL later", "พร้อมสำหรับข้อสอบอังกฤษเข้า ม.4 และเริ่ม IELTS หรือ TOEFL ได้อย่างมั่นใจในอนาคต"]]),
    prereq: L("M.1–M.3; we check the level first (ENG130 level or above works best)", "ม.1–ม.3 มีแบบทดสอบวัดระดับก่อนเรียน (ระดับ ENG130 ขึ้นไปจะได้ผลดีที่สุด)"),
    project: L("A writing portfolio with feedback, a recorded presentation and a CEFR report for parents", "แฟ้มงานเขียนพร้อมคำแนะนำ การนำเสนอที่บันทึกไว้ และรายงานระดับ CEFR ถึงผู้ปกครอง") };
  det2.ENG260 = { modes: ALL, modules: m([["Diagnostic in A-Level, IELTS and TOEFL formats, then one target plan", "วัดระดับด้วยข้อสอบแนว A-Level, IELTS และ TOEFL แล้ววางแผนเป้าหมายเดียว"],
      ["Academic vocabulary and collocations, with a spaced-review system", "คำศัพท์และวลีเชิงวิชาการ พร้อมระบบทบทวนเป็นระยะ"],
      ["Reading at speed: A-Level passages, IELTS True/False/Not Given, TOEFL academic reading", "อ่านเร็ว: บทความแนว A-Level, IELTS True/False/Not Given และ TOEFL Academic Reading"],
      ["Grammar and error identification for A-Level English", "ไวยากรณ์และการหาจุดผิดสำหรับ A-Level ภาษาอังกฤษ"],
      ["Listening: lectures, conversations and note-taking", "Listening: การบรรยาย บทสนทนา และการจดโน้ต"],
      ["Writing: IELTS Task 1 and 2, TOEFL writing tasks, marked against the official criteria", "Writing: IELTS Task 1 และ 2 และงานเขียน TOEFL ตรวจตามเกณฑ์ทางการ"],
      ["Speaking: IELTS Parts 1–3 and TOEFL speaking tasks, recorded and reviewed", "Speaking: IELTS Part 1–3 และ TOEFL Speaking บันทึกเสียงและทบทวน"],
      ["Full timed mocks every two weeks with an error log", "ข้อสอบจำลองเต็มฉบับจับเวลาทุกสองสัปดาห์ พร้อมบันทึกจุดพลาด"]]),
    outcomes: m([["Aim for IELTS Academic 7.0–7.5+ or TOEFL iBT around 100+", "ตั้งเป้า IELTS Academic 7.0–7.5+ หรือ TOEFL iBT ประมาณ 100+"],
      ["A strong A-Level English score for your TCAS programme", "คะแนน A-Level ภาษาอังกฤษที่แข็งแรงสำหรับหลักสูตรที่ยื่น TCAS"],
      ["Know which test to take, when, and what score your programmes ask for", "รู้ว่าควรสอบอะไร เมื่อไร และหลักสูตรที่ต้องการขอคะแนนเท่าไร"]]),
    prereq: L("M.4–M.6 with upper-intermediate English (about B1+; ENG160 or ENG230 level); we check the level first", "ม.4–ม.6 ภาษาอังกฤษระดับกลางค่อนสูง (ประมาณ B1 ขึ้นไป ระดับ ENG160 หรือ ENG230) มีแบบทดสอบวัดระดับก่อนเรียน"),
    project: L("Fortnightly full mocks with a score tracker and a final test-day plan", "ข้อสอบจำลองเต็มฉบับทุกสองสัปดาห์ พร้อมกราฟคะแนนและแผนวันสอบจริง") };
  det2.ENG140 = { modes: ALL, modules: m([["Grammar for entrance tests", "ไวยากรณ์แนวข้อสอบเข้า"], ["Vocabulary & word families", "คำศัพท์และกลุ่มคำ"], ["Reading comprehension", "การอ่านจับใจความ"], ["Conversation & situations", "บทสนทนาและสถานการณ์"], ["Interview practice", "ฝึกสัมภาษณ์"], ["Timed mock papers", "ข้อสอบจำลองจับเวลา"]]),
    outcomes: m([["Finish the English paper on time", "ทำข้อสอบอังกฤษได้ทันเวลา"], ["Confident in the interview", "มั่นใจในการสัมภาษณ์"], ["A clear target score", "รู้คะแนนเป้าหมายที่ชัดเจน"]]),
    prereq: L("P.5–P.6", "ป.5–ป.6"), project: L("Mock tests with a score report for parents", "ข้อสอบจำลองพร้อมรายงานคะแนนถึงผู้ปกครอง") };
  det2.MTH115 = { modes: ALL, modules: m([["Number & fractions at entrance level", "จำนวนและเศษส่วนระดับข้อสอบเข้า"], ["Ratio, percentage & speed", "อัตราส่วน ร้อยละ และความเร็ว"], ["Geometry, area & volume", "เรขาคณิต พื้นที่ และปริมาตร"], ["Tricky word problems", "โจทย์ปัญหาพลิกแพลง"], ["Speed techniques", "เทคนิคคิดเร็ว"], ["Timed mocks & review", "ข้อสอบจำลองจับเวลาและเฉลย"]]),
    outcomes: m([["Fast and accurate", "เร็วและแม่นยำ"], ["Solve unfamiliar problems", "แก้โจทย์ที่ไม่คุ้นได้"], ["Ready for M.1 entrance", "พร้อมสอบเข้า ม.1"]]),
    prereq: L("P.5–P.6", "ป.5–ป.6"), project: L("Three full mock tests with feedback", "ข้อสอบจำลองเต็มฉบับ 3 ชุดพร้อมคำแนะนำ") };
  det2.MTH145 = { modes: ALL, modules: m([["Algebra & equations", "พีชคณิตและสมการ"], ["Geometry & proof", "เรขาคณิตและการพิสูจน์"], ["Statistics & probability", "สถิติและความน่าจะเป็น"], ["Challenge problems", "โจทย์ท้าทาย"], ["Full timed mocks", "ข้อสอบจำลองเต็มฉบับจับเวลา"]]),
    outcomes: m([["Cover all M.1–M.3 maths at test level", "ครอบคลุมคณิต ม.1–ม.3 ระดับข้อสอบ"], ["Speed under time pressure", "ทำได้เร็วภายใต้เวลาจำกัด"], ["Ready for M.4 science-maths entrance", "พร้อมสอบเข้า ม.4 ห้องวิทย์-คณิต"]]),
    prereq: L("M.2–M.3", "ม.2–ม.3"), project: L("Score tracker of mock tests", "ตารางติดตามคะแนนสอบจำลอง") };
  det2.TOF200 = { modes: ALL, modules: m([["Reading: academic passages", "Reading: บทความวิชาการ"], ["Listening: lectures & conversations", "Listening: บรรยายและบทสนทนา"], ["Speaking tasks & templates", "Speaking: รูปแบบคำถามและโครงคำตอบ"], ["Writing tasks with feedback", "Writing: งานเขียนพร้อมคำแนะนำ"], ["Full timed practice tests", "แบบทดสอบเต็มฉบับจับเวลา"]]),
    outcomes: m([["Know every task type", "รู้จักข้อสอบทุกรูปแบบ"], ["Clear plan to your target score", "มีแผนชัดเจนสู่คะแนนเป้าหมาย"], ["Better academic English for study abroad", "ภาษาอังกฤษเชิงวิชาการดีขึ้นสำหรับเรียนต่อ"]]),
    prereq: L("Intermediate English (about M.4 level and up)", "ภาษาอังกฤษระดับกลาง (ประมาณ ม.4 ขึ้นไป)"), project: L("A full practice test with a personal study plan", "แบบทดสอบเต็มฉบับพร้อมแผนการเรียนรายบุคคล") };
  Object.keys(det2).forEach(function (k) { D.details[k] = det2[k]; });

  /* ------------------------------------------------------------ coaching & mentoring: M.2–M.6 to university, in Thailand and abroad */
  var FLEX = L("Flexible · monthly 1:1 mentoring", "ยืดหยุ่น · พบโค้ชรายเดือนแบบตัวต่อตัว");
  var add3 = [
    { code: "MEN200", track: "admit", level: 1, hours: FLEX,
      title: L("University Coaching & Mentoring · M.2–M.6 (Thailand & abroad)", "Coaching & Mentoring เข้ามหาวิทยาลัย ม.2–ม.6 (ในประเทศและต่างประเทศ)"),
      text: L("A personal coach from M.2 to M.6: find the right field, plan every year — school grades, tests, projects, competitions and portfolio — and arrive at the university you want, in Thailand or abroad, with no last-minute rush.", "โค้ชส่วนตัวตั้งแต่ ม.2 ถึง ม.6 ช่วยค้นหาสายที่ใช่ วางแผนทุกปีทั้งเกรด การสอบ โครงงาน การแข่งขัน และพอร์ต เพื่อเข้ามหาวิทยาลัยที่ต้องการทั้งในไทยและต่างประเทศ โดยไม่ต้องเร่งในปีสุดท้าย"),
      tools: ["1:1 mentoring", "Year-by-year roadmap", "Parent check-ins"] },
    { code: "MEN210", track: "admit", level: 2, hours: FLEX,
      title: L("Medicine & Health Track Mentoring (medicine · dentistry · pharmacy · vet)", "Mentoring สายแพทย์และสุขภาพ (แพทย์ · ทันตะ · เภสัช · สัตวแพทย์)"),
      text: L("Thai, international and overseas routes into medicine and health: which tests (TPAT1, TBAT, UCAT, A-Level), when to take them, health-related experience, the portfolio and MMI interviews.", "เส้นทางสู่คณะแพทย์และสายสุขภาพ ทั้งหลักสูตรไทย นานาชาติ และต่างประเทศ ต้องสอบอะไร (TPAT1, TBAT, UCAT, A-Level) สอบเมื่อไร สร้างประสบการณ์ด้านสุขภาพ พอร์ต และการสัมภาษณ์ MMI"),
      tools: ["Test timeline", "Health experience plan", "MMI practice"] },
    { code: "MEN220", track: "admit", level: 2, hours: FLEX,
      title: L("Engineering, Science & Technology Track Mentoring (incl. computer science & AI)", "Mentoring สายวิศวะ วิทยาศาสตร์ และเทคโนโลยี (รวมคอมพิวเตอร์และ AI)"),
      text: L("Choose among engineering, science, computer science and AI programmes; plan TGAT/TPAT3, A-Level, SAT or ESAT/TMUA, and build projects, competitions and research that admissions value.", "เลือกระหว่างวิศวกรรม วิทยาศาสตร์ วิทยาการคอมพิวเตอร์ และ AI วางแผน TGAT/TPAT3, A-Level, SAT หรือ ESAT/TMUA และสร้างโครงงาน การแข่งขัน และงานวิจัยที่กรรมการให้น้ำหนัก"),
      tools: ["Programme shortlist", "Project & competition plan", "Test plan"] },
    { code: "MEN230", track: "admit", level: 2, hours: FLEX,
      title: L("Business, Economics & Accounting Track Mentoring (BBA · international programmes)", "Mentoring สายบริหาร เศรษฐศาสตร์ และบัญชี (BBA · หลักสูตรนานาชาติ)"),
      text: L("Routes into business, economics, accounting and BBA programmes in Thailand and abroad: SAT/CU-AAT/IELTS planning, leadership and business activities, essays and interviews.", "เส้นทางสู่คณะบริหาร เศรษฐศาสตร์ บัญชี และ BBA ทั้งในไทยและต่างประเทศ วางแผน SAT/CU-AAT/IELTS กิจกรรมผู้นำและธุรกิจ เรียงความ และการสัมภาษณ์"),
      tools: ["BBA shortlist", "Leadership activities", "Essay coaching"] },
    { code: "MEN240", track: "admit", level: 2, hours: FLEX,
      title: L("Study Abroad Mentoring (US · UK · Australia · Singapore · Europe)", "Mentoring เรียนต่อต่างประเทศ (อเมริกา · อังกฤษ · ออสเตรเลีย · สิงคโปร์ · ยุโรป)"),
      text: L("Pick countries and universities that fit, plan English and admission tests, and write strong applications — UCAS, Common App and others — with deadlines, scholarships and visas in one plan.", "เลือกประเทศและมหาวิทยาลัยที่เหมาะ วางแผนสอบภาษาและสอบเข้า เขียนใบสมัครให้โดดเด่น ทั้ง UCAS, Common App และระบบอื่น พร้อมกำหนดส่ง ทุน และวีซ่าในแผนเดียว"),
      tools: ["Country & university fit", "Application timeline", "Scholarship search"] },
    { code: "MEN250", track: "admit", level: 2, hours: FLEX,
      title: L("Other Tracks Mentoring (law · political science · languages · communication · architecture & design)", "Mentoring สายอื่น ๆ (นิติ · รัฐศาสตร์ · อักษร/ภาษา · นิเทศ · สถาปัตย์และออกแบบ)"),
      text: L("For learners heading to law, political science, languages, communication arts, architecture or design: the tests each faculty uses, a portfolio that shows your work, and interview practice.", "สำหรับผู้ที่สนใจนิติศาสตร์ รัฐศาสตร์ อักษรศาสตร์/ภาษา นิเทศศาสตร์ สถาปัตยกรรม หรือการออกแบบ รู้ว่าแต่ละคณะใช้คะแนนอะไร ทำพอร์ตที่แสดงผลงาน และฝึกสัมภาษณ์"),
      tools: ["Faculty requirements", "Creative portfolio", "Interview practice"] }
  ];
  add3.push({ code: "TFJ120", track: "acad", level: 1, hours: L("Flexible · by level", "ยืดหยุ่นตามระดับ"),
    title: L("TOEFL Junior Preparation (ages 11–15)", "ติว TOEFL Junior (อายุ 11–15 ปี · ป.5–ม.3)"),
    text: L("Listening, Language Form & Meaning and Reading for TOEFL Junior Standard, with speaking and writing practice — a confident first international English score for EP/gifted programmes and the step towards TOEFL iBT and IELTS.", "Listening, Language Form & Meaning และ Reading สำหรับ TOEFL Junior Standard พร้อมฝึกพูดและเขียน ได้คะแนนภาษาอังกฤษสากลครั้งแรกอย่างมั่นใจ ใช้ยื่น EP/ห้องเรียนพิเศษ และปูทางสู่ TOEFL iBT และ IELTS"),
    tools: ["Practice tests", "Vocabulary builder", "Score report"] });
  add3.forEach(function (c) { D.courses.push(c); });
  var mentor = function (focus, extra) {
    return { modes: ALL,
      modules: m([["Discovery: strengths, interests and the right field", "ค้นหาตัวเอง: จุดแข็ง ความสนใจ และสายที่ใช่"], ["A year-by-year roadmap to admission", "แผนรายปีสู่การสมัครเข้า"], focus,
        ["Tests: which, when and target scores", "การสอบ: สอบอะไร เมื่อไร และคะแนนเป้าหมาย"], ["Portfolio, essays and interviews", "พอร์ต เรียงความ และการสัมภาษณ์"], extra]),
      outcomes: m([["A clear target list and plan", "มีรายชื่อเป้าหมายและแผนที่ชัดเจน"], ["Steady progress checked every month", "ก้าวหน้าต่อเนื่อง ติดตามทุกเดือน"], ["Confident, complete applications", "ยื่นสมัครได้ครบถ้วนและมั่นใจ"]]),
      prereq: L("M.2–M.6 (the earlier, the calmer)", "ม.2–ม.6 (เริ่มเร็ว ยิ่งไม่ต้องรีบ)"),
      project: L("A personal admission plan, reviewed with the family each term", "แผนการเข้ามหาวิทยาลัยรายบุคคล ทบทวนร่วมกับผู้ปกครองทุกภาคเรียน") };
  };
  D.details.TFJ120 = { modes: ALL, modules: m([["Listening comprehension", "การฟังจับใจความ"], ["Language Form & Meaning (grammar in context)", "Language Form & Meaning (ไวยากรณ์ในบริบท)"], ["Reading comprehension", "การอ่านจับใจความ"], ["Vocabulary for school topics", "คำศัพท์ตามหัวข้อในโรงเรียน"], ["Timed practice tests", "แบบทดสอบจับเวลา"]]),
    outcomes: m([["Know every part of the test", "รู้จักข้อสอบทุกส่วน"], ["A target score and a plan to reach it", "มีคะแนนเป้าหมายและแผนไปให้ถึง"], ["A strong base for TOEFL iBT and IELTS", "ฐานแน่นสำหรับ TOEFL iBT และ IELTS"]]),
    prereq: L("P.5–M.3; a short level check first", "ป.5–ม.3 มีแบบทดสอบวัดระดับสั้น ๆ ก่อนเรียน"), project: L("Practice tests with a score report for parents", "แบบทดสอบพร้อมรายงานคะแนนถึงผู้ปกครอง") };
  D.details.MEN200 = mentor(["Activities, projects and competitions that count", "กิจกรรม โครงงาน และการแข่งขันที่มีน้ำหนัก"], ["Thai TCAS and overseas routes compared", "เปรียบเทียบเส้นทาง TCAS และต่างประเทศ"]);
  D.details.MEN210 = mentor(["Medicine & health routes: Thai, international, overseas", "เส้นทางแพทย์และสุขภาพ: ไทย นานาชาติ ต่างประเทศ"], ["Health experience and MMI practice", "ประสบการณ์ด้านสุขภาพและฝึก MMI"]);
  D.details.MEN220 = mentor(["Engineering, science, CS & AI programmes compared", "เปรียบเทียบหลักสูตรวิศวะ วิทยาศาสตร์ คอมพิวเตอร์ และ AI"], ["Projects, olympiads and research", "โครงงาน โอลิมปิก และงานวิจัย"]);
  D.details.MEN230 = mentor(["Business, economics, accounting & BBA routes", "เส้นทางบริหาร เศรษฐศาสตร์ บัญชี และ BBA"], ["Leadership and business activities", "กิจกรรมผู้นำและธุรกิจ"]);
  D.details.MEN240 = mentor(["Countries, universities and application systems", "ประเทศ มหาวิทยาลัย และระบบการสมัคร"], ["Deadlines, scholarships and visas", "กำหนดส่ง ทุน และวีซ่า"]);
  D.details.MEN250 = mentor(["Law, politics, languages, communication, architecture & design", "นิติ รัฐศาสตร์ ภาษา นิเทศ สถาปัตย์ และออกแบบ"], ["A creative or written portfolio", "พอร์ตผลงานสร้างสรรค์หรืองานเขียน"]);

  /* ------------------------------------------------------------ test facts for the new test courses */
  function where(rows) { return rows.map(function (r) { return r.map(function (c) { return L(c[0], c[1]); }); }); }
  D.testInfo.TGT220 = { name: "TGAT · TPAT3", url: "https://www.mytcas.com",
    where: where([[["All Thai universities in TCAS", "ทุกมหาวิทยาลัยในระบบ TCAS"], ["TGAT: most programmes; TPAT3: engineering, science and technology", "TGAT: เกือบทุกหลักสูตร · TPAT3: วิศวกรรม วิทยาศาสตร์ และเทคโนโลยี"], ["Round 3 (Admission), some Round 2", "รอบ 3 (Admission) และบางโครงการรอบ 2"]]]),
    measures: L("TGAT1 English communication, TGAT2 critical and logical thinking, TGAT3 future workforce competencies; TPAT3 numerical, spatial and mechanical/physics aptitude plus interest in science and engineering.", "TGAT1 การสื่อสารภาษาอังกฤษ TGAT2 การคิดอย่างมีเหตุผล TGAT3 สมรรถนะการทำงาน และ TPAT3 ความถนัดด้านตัวเลข มิติสัมพันธ์ และเชิงกล/ฟิสิกส์ รวมถึงความสนใจด้านวิทยาศาสตร์และวิศวกรรม"),
    format: L("TCAS70: register 4–10 Nov 2026, exams 30 Jan–1 Feb 2027 on paper. TPAT3: 70 questions, 180 minutes.", "TCAS70: สมัคร 4–10 พ.ย. 2569 สอบ 30 ม.ค.–1 ก.พ. 2570 ด้วยกระดาษ TPAT3: 70 ข้อ 180 นาที"),
    validity: L("Used for that year's TCAS.", "ใช้ในระบบ TCAS ของปีที่สอบ"),
    targets: [[L("Engineering (e.g. Chula, KMITL, KMUTT, CMU)", "วิศวกรรมศาสตร์ (เช่น จุฬาฯ สจล. มจธ. มช.)"), L("TGAT + TPAT3 + A-Level Maths 1, Physics, Chemistry — weights differ by faculty", "TGAT + TPAT3 + A-Level คณิต 1 ฟิสิกส์ เคมี สัดส่วนต่างกันตามคณะ")]] };
  D.testInfo.ALV240 = { name: "A-Level", url: "https://www.mytcas.com",
    where: where([[["All Thai universities in TCAS", "ทุกมหาวิทยาลัยในระบบ TCAS"], ["Almost every faculty, incl. the medical (กสพท) route", "เกือบทุกคณะ รวมเส้นทางแพทย์ (กสพท)"], ["Round 3 (Admission), some Round 2", "รอบ 3 (Admission) และบางโครงการรอบ 2"]]]),
    measures: L("Subject knowledge at upper-secondary level: Maths 1 and 2, Science, Physics, Chemistry, Biology, Social Studies, Thai, English and other languages.", "ความรู้รายวิชาระดับ ม.ปลาย: คณิต 1 และ 2 วิทยาศาสตร์ประยุกต์ ฟิสิกส์ เคมี ชีววิทยา สังคม ไทย อังกฤษ และภาษาต่างประเทศอื่น"),
    format: L("TCAS70: register 14–20 Jan 2027, exams 13–15 Mar 2027.", "TCAS70: สมัคร 14–20 ม.ค. 2570 สอบ 13–15 มี.ค. 2570"),
    validity: L("Used for that year's TCAS.", "ใช้ในระบบ TCAS ของปีที่สอบ"),
    targets: [[L("Medicine, dentistry, pharmacy, vet (กสพท)", "แพทย์ ทันตะ เภสัช สัตวแพทย์ (กสพท)"), L("7 subjects = 70%: Maths 1, Physics, Chemistry, Biology, English, Thai, Social (minimum 30 each, as reported) + TPAT1 30%", "7 วิชา = 70%: คณิต 1 ฟิสิกส์ เคมี ชีวะ อังกฤษ ไทย สังคม (รายงานว่าขั้นต่ำวิชาละ 30) + TPAT1 30%")], [L("Engineering", "วิศวกรรมศาสตร์"), L("Maths 1, Physics, Chemistry with TGAT/TPAT3", "คณิต 1 ฟิสิกส์ เคมี ร่วมกับ TGAT/TPAT3")]] };
  D.testInfo.TPT310 = { name: "TPAT1 (กสพท)", url: "https://www.mytcas.com",
    where: where([[["Medical schools in the กสพท consortium (e.g. Chula, Siriraj, Ramathibodi, CMU, Phramongkutklao)", "คณะแพทย์ในกลุ่ม กสพท (เช่น จุฬาฯ ศิริราช รามาฯ มช. วพม.)"], ["Medicine, dentistry, pharmacy, veterinary science", "แพทย์ ทันตแพทย์ เภสัช สัตวแพทย์"], ["TCAS Round 3 (Admission) via กสพท", "TCAS รอบ 3 (Admission) ผ่าน กสพท"]], [["Phramongkutklao College of Medicine (วพม.)", "วิทยาลัยแพทยศาสตร์พระมงกุฎเกล้า (วพม.)"], ["Medicine — 110 places (TCAS70), military-medicine conditions apply", "แพทยศาสตร์ — 110 ที่นั่ง (TCAS70) มีเงื่อนไขแพทย์ทหาร"], ["Round 3 via กสพท", "รอบ 3 ผ่าน กสพท"]]]),
    measures: L("Three parts: reasoning, medical ethics and connections.", "สามส่วน: เชาวน์ปัญญา จริยธรรมทางการแพทย์ และความคิดเชื่อมโยง"),
    format: L("TCAS70: register with กสพท 1–20 Sep 2026; exam 13 Feb 2027. Interviews (often MMI) follow.", "TCAS70: สมัครผ่าน กสพท 1–20 ก.ย. 2569 สอบ 13 ก.พ. 2570 แล้วจึงสัมภาษณ์ (มักเป็น MMI)"),
    validity: L("Used for that year's กสพท admission.", "ใช้ในการคัดเลือก กสพท ของปีที่สอบ"),
    targets: [[L("กสพท medicine", "แพทย์ กสพท"), L("TPAT1 30% + 7 A-Level subjects 70% — places are very competitive", "TPAT1 30% + A-Level 7 วิชา 70% การแข่งขันสูงมาก")]] };
  D.testInfo.UCT300 = { name: "UCAT", url: "https://www.ucat.ac.uk",
    where: where([[["Mahidol — Ramathibodi", "มหิดล — รามาธิบดี"], ["Medicine (Portfolio, 70 places in 3 programmes)", "แพทยศาสตร์ (Portfolio 70 ที่นั่ง 3 โครงการ)"], ["TCAS70 Round 1 (Portfolio)", "TCAS70 รอบ 1 (Portfolio)"]], [["Thammasat — CICM", "ธรรมศาสตร์ — CICM"], ["MD International Program", "แพทยศาสตร์ หลักสูตรนานาชาติ"], ["International admission", "รอบรับสมัครนานาชาติ"]], [["UK medical & dental schools", "โรงเรียนแพทย์และทันตแพทย์ในสหราชอาณาจักร"], ["Medicine, dentistry", "แพทย์ ทันตแพทย์"], ["UCAS (October deadline)", "UCAS (ปิดรับเดือนตุลาคม)"]], [["Australia & New Zealand (UCAT ANZ)", "ออสเตรเลียและนิวซีแลนด์ (UCAT ANZ)"], ["Many undergraduate medicine programmes", "หลักสูตรแพทย์ระดับปริญญาตรีหลายแห่ง"], ["University applications", "การสมัครของแต่ละมหาวิทยาลัย"]]]),
    measures: L("Verbal Reasoning, Decision Making, Quantitative Reasoning (each 300–900) and Situational Judgement (Band 1–4); Abstract Reasoning was removed from 2025.", "Verbal Reasoning, Decision Making, Quantitative Reasoning (ส่วนละ 300–900) และ Situational Judgement (Band 1–4) ส่วน Abstract Reasoning ยกเลิกตั้งแต่ปี 2025"),
    format: L("Computer test, about 2 hours, taken in the summer before applying.", "สอบด้วยคอมพิวเตอร์ ประมาณ 2 ชั่วโมง สอบช่วงกลางปีก่อนยื่นสมัคร"),
    validity: L("Valid for one admission cycle only (e.g. CICM accepted only the 2025 UCAT for 2026 entry).", "ใช้ได้เพียงหนึ่งรอบการรับสมัคร (เช่น CICM รับเฉพาะ UCAT ปี 2025 สำหรับเข้าเรียนปี 2026)"),
    targets: [[L("Ramathibodi Portfolio (TCAS70)", "พอร์ตรามาฯ (TCAS70)"), L("UCAT required from everyone, no minimum score, SJ Band 1–3", "ทุกคนต้องมีคะแนน UCAT ไม่กำหนดขั้นต่ำ แต่ SJ ต้องได้ Band 1–3")], [L("CICM (2026 guideline)", "CICM (ประกาศปี 2569)"), L("UCAT + IELTS 6.5 (no one-skill retake) or TOEFL iBT 79 or TU-GET; English MMI", "UCAT + IELTS 6.5 (ไม่รับ One Skill Retake) หรือ TOEFL iBT 79 หรือ TU-GET และ MMI ภาษาอังกฤษ")]] };
  D.testInfo.UKT320 = { name: "TMUA · ESAT", url: "https://esat-tmua.ac.uk",
    where: where([[["University of Cambridge", "University of Cambridge"], ["ESAT: engineering, natural sciences and others; TMUA: economics, computer science and others", "ESAT: วิศวกรรม วิทยาศาสตร์ธรรมชาติ ฯลฯ · TMUA: เศรษฐศาสตร์ วิทยาการคอมพิวเตอร์ ฯลฯ"], ["UCAS (October deadline)", "UCAS (ปิดรับเดือนตุลาคม)"]], [["Imperial College London", "Imperial College London"], ["ESAT: engineering and physics", "ESAT: วิศวกรรมและฟิสิกส์"], ["UCAS", "UCAS"]], [["University of Oxford", "University of Oxford"], ["Physics, engineering, materials (ESAT replacing PAT); maths-based courses (TMUA)", "ฟิสิกส์ วิศวกรรม วัสดุศาสตร์ (ESAT แทน PAT) และสาขาที่ใช้คณิต (TMUA)"], ["UCAS — check which entry year applies", "UCAS — ตรวจสอบปีที่เริ่มใช้"]]]),
    measures: L("TMUA: mathematical thinking in two papers. ESAT: modules in Maths 1, Maths 2, Physics, Chemistry and Biology; you take the modules your course asks for. ESAT replaced NSAA, ENGAA and PAT.", "TMUA: การคิดเชิงคณิตศาสตร์สองฉบับ ESAT: ชุดวิชาคณิต 1 คณิต 2 ฟิสิกส์ เคมี และชีววิทยา โดยสอบเฉพาะชุดที่สาขากำหนด ESAT มาแทน NSAA, ENGAA และ PAT"),
    format: L("Computer tests at test centres, windows in October and January (Oxbridge applicants: October).", "สอบด้วยคอมพิวเตอร์ที่ศูนย์สอบ มีรอบเดือนตุลาคมและมกราคม (ผู้สมัคร Oxbridge ใช้รอบตุลาคม)"),
    validity: L("For that year's application cycle.", "ใช้ในรอบการสมัครของปีนั้น"),
    targets: [[L("Oxbridge & Imperial", "Oxbridge และ Imperial"), L("No fixed pass mark; competitive applicants score well above average", "ไม่มีเกณฑ์ผ่านตายตัว ผู้สมัครที่แข่งขันได้มักได้คะแนนสูงกว่าค่าเฉลี่ยมาก")]] };

  /* ------------------------------------------------------------ the Thai admission system, in short */
  D.tcasSystem = {
    rounds: [
      { n: "1", name: L("Portfolio", "Portfolio"), text: L("Portfolio plus programme tests (e.g. TBAT, CU-AAT, UCAT, SAT, IELTS, COMPAS, POSN camps). Opens Sep–Dec of M.6.", "แฟ้มสะสมผลงานร่วมกับคะแนนที่หลักสูตรกำหนด (เช่น TBAT, CU-AAT, UCAT, SAT, IELTS, COMPAS, ค่าย สอวน.) เปิดรับช่วง ก.ย.–ธ.ค. ของ ม.6") },
      { n: "2", name: L("Quota", "Quota"), text: L("Regional, school or special quotas, often with TGAT/TPAT/A-Level or olympiad camps.", "โควตาภูมิภาค โรงเรียน หรือโครงการพิเศษ มักใช้ TGAT/TPAT/A-Level หรือค่ายโอลิมปิก") },
      { n: "3", name: L("Admission", "Admission"), text: L("The big national round: TGAT, TPAT and A-Level scores; medicine through กสพท (TPAT1 + A-Level).", "รอบใหญ่ระดับประเทศ ใช้คะแนน TGAT, TPAT และ A-Level ส่วนแพทย์ผ่าน กสพท (TPAT1 + A-Level)") },
      { n: "4", name: L("Direct Admission", "Direct Admission"), text: L("Remaining places, each university's own criteria.", "ที่นั่งที่เหลือ ตามเกณฑ์ของแต่ละมหาวิทยาลัย") }
    ],
    tests: [
      { name: "TGAT", text: L("General aptitude: English, critical thinking, future workforce competencies.", "ความถนัดทั่วไป: ภาษาอังกฤษ การคิดอย่างมีเหตุผล สมรรถนะการทำงาน"), when: L("Exam 30 Jan–1 Feb 2027", "สอบ 30 ม.ค.–1 ก.พ. 2570"), code: "TGT220" },
      { name: "TPAT1–5", text: L("Professional aptitude: TPAT1 medicine (กสพท), TPAT2 arts, TPAT3 science & engineering, TPAT4 architecture, TPAT5 education.", "ความถนัดวิชาชีพ: TPAT1 แพทย์ (กสพท) TPAT2 ศิลปกรรม TPAT3 วิทยาศาสตร์และวิศวกรรม TPAT4 สถาปัตยกรรม TPAT5 ครุศาสตร์"), when: L("TPAT1: 13 Feb 2027 · TPAT2–5: 30 Jan–1 Feb 2027", "TPAT1: 13 ก.พ. 2570 · TPAT2–5: 30 ม.ค.–1 ก.พ. 2570"), code: "TPT310" },
      { name: "A-Level", text: L("Subject tests: Maths 1 & 2, Physics, Chemistry, Biology, English, Thai, Social Studies and more.", "ข้อสอบรายวิชา: คณิต 1 และ 2 ฟิสิกส์ เคมี ชีววิทยา อังกฤษ ไทย สังคม และอื่น ๆ"), when: L("Exam 13–15 Mar 2027", "สอบ 13–15 มี.ค. 2570"), code: "ALV240" }
    ]
  };

  /* ------------------------------------------------------------ pathways: which tests for which programme
     type: "thai" (Thai-language track via TCAS), "intl" (international programme in Thailand), "abroad" */
  function P(field, type, uni, prog, route, tests, req, courses, url) { return { field: field, type: type, uni: uni, prog: prog, route: route, tests: tests, req: req, courses: courses, url: url }; }
  D.pathFields = [
    { id: "med", icon: "health", name: L("Medicine", "แพทยศาสตร์") },
    { id: "health", icon: "dna", name: L("Dentistry & pharmacy", "ทันตแพทย์และเภสัช") },
    { id: "bme", icon: "chip", name: L("Biomedical engineering & science", "วิศวกรรมชีวการแพทย์และวิทยาศาสตร์") },
    { id: "comp", icon: "code", name: L("Computer engineering & ISE", "วิศวกรรมคอมพิวเตอร์และ ISE") },
    { id: "biz", icon: "chart", name: L("BBA & economics", "BBA และเศรษฐศาสตร์") },
    { id: "inno", icon: "spark", name: L("Integrated innovation", "นวัตกรรมบูรณาการ") },
    { id: "abroad", icon: "globe", name: L("Universities abroad", "มหาวิทยาลัยต่างประเทศ") }
  ];
  D.pathways = [
    // ---------- medicine
    P("med", "thai", L("กสพท consortium: Chula, Mahidol (Siriraj, Ramathibodi), CMU and others", "กลุ่ม กสพท: จุฬาฯ มหิดล (ศิริราช รามาฯ) มช. และอื่น ๆ"), L("Doctor of Medicine (Thai track)", "แพทยศาสตรบัณฑิต (ภาคไทย)"), L("TCAS Round 3 via กสพท", "TCAS รอบ 3 ผ่าน กสพท"),
      ["TPAT1", "A-Level ×7"], L("TPAT1 30% + A-Level 70% (Maths 1, Physics, Chemistry, Biology, English, Thai, Social). TCAS70: TPAT1 on 13 Feb 2027, A-Level 13–15 Mar 2027.", "TPAT1 30% + A-Level 70% (คณิต 1 ฟิสิกส์ เคมี ชีวะ อังกฤษ ไทย สังคม) TCAS70: TPAT1 วันที่ 13 ก.พ. 2570 และ A-Level 13–15 มี.ค. 2570"), ["TPT310", "ALV240", "MTH230", "PHY230"], "https://www.mytcas.com"),
    P("med", "thai", L("Phramongkutklao College of Medicine (วพม.)", "วิทยาลัยแพทยศาสตร์พระมงกุฎเกล้า (วพม.)"), L("Doctor of Medicine — military medicine", "แพทยศาสตรบัณฑิต — แพทย์ทหาร"), L("TCAS Round 3 via กสพท", "TCAS รอบ 3 ผ่าน กสพท"),
      ["TPAT1", "A-Level ×7"], L("110 places in TCAS70. Register for TPAT1 with กสพท by 20 Sep 2026 and sit all 7 A-Level subjects; extra military-college conditions and scholarship types.", "รับ 110 คนใน TCAS70 ต้องสมัคร TPAT1 กับ กสพท ภายใน 20 ก.ย. 2569 และสอบ A-Level ครบ 7 วิชา มีเงื่อนไขเพิ่มเติมของวิทยาลัยแพทย์ทหารและประเภททุน"), ["TPT310", "ALV240"], "https://pcm.ac.th/"),
    P("med", "thai", L("Chulalongkorn University", "จุฬาลงกรณ์มหาวิทยาลัย"), L("Medicine — Portfolio", "แพทยศาสตร์ — Portfolio"), L("TCAS70 Round 1", "TCAS70 รอบ 1"),
      ["TBAT", "CU-AAT", "English"], L("24 places. TBAT and CU-AAT (October 2026 session) with a high English score; no GPAX minimum.", "24 ที่นั่ง ใช้ TBAT และ CU-AAT (รอบสอบ ต.ค. 2569) ร่วมกับคะแนนภาษาอังกฤษระดับสูง ไม่กำหนด GPAX"), ["TBT300", "AAT210", "AAT220", "IEL200"], "https://www.md.chula.ac.th/"),
    P("med", "thai", L("Mahidol — Ramathibodi", "มหิดล — รามาธิบดี"), L("Medicine — Portfolio (3 programmes)", "แพทยศาสตร์ — Portfolio (3 โครงการ)"), L("TCAS70 Round 1", "TCAS70 รอบ 1"),
      ["UCAT"], L("70 places. Everyone submits UCAT; no minimum score but Situational Judgement Band 1–3.", "70 ที่นั่ง ทุกคนต้องยื่น UCAT ไม่กำหนดคะแนนขั้นต่ำ แต่ Situational Judgement ต้องได้ Band 1–3"), ["UCT300", "ENG230"], "https://www.rama.mahidol.ac.th/"),
    P("med", "thai", L("Chiang Mai University", "มหาวิทยาลัยเชียงใหม่"), L("Medicine — Portfolio (4 projects)", "แพทยศาสตร์ — Portfolio (4 โครงการ)"), L("TCAS70 Round 1", "TCAS70 รอบ 1"),
      ["Portfolio", "Olympiad"], L("75 places across 4 projects; olympiad participation or national selection in the last 3 years scores portfolio points. Check each project's criteria.", "75 ที่นั่งใน 4 โครงการ การเข้าร่วมโอลิมปิกวิชาการหรือการคัดเลือกผู้แทนประเทศภายใน 3 ปีได้คะแนนพอร์ต ต้องตรวจเกณฑ์ของแต่ละโครงการ"), ["PFL200", "EXM230"], "https://www.mytcas.com"),
    P("med", "intl", L("Thammasat — Chulabhorn International College of Medicine (CICM)", "ธรรมศาสตร์ — วิทยาลัยแพทยศาสตร์นานาชาติจุฬาภรณ์ (CICM)"), L("MD International Program (6 years)", "แพทยศาสตร์ หลักสูตรนานาชาติ (6 ปี)"), L("International admission", "รอบรับสมัครนานาชาติ"),
      ["UCAT", "IELTS 6.5"], L("2026 guideline: 32 places; UCAT (that cycle only), IELTS 6.5 with no one-skill retake / TOEFL iBT 79 / TU-GET; biology, chemistry and maths or physics in school; English MMI.", "ประกาศปี 2569: 32 ที่นั่ง ใช้ UCAT (เฉพาะรอบปีนั้น) IELTS 6.5 ไม่รับ One Skill Retake หรือ TOEFL iBT 79 หรือ TU-GET ต้องเรียนชีวะ เคมี และคณิตหรือฟิสิกส์ และสัมภาษณ์ MMI ภาษาอังกฤษ"), ["UCT300", "IEL200", "PHY230"], "https://www.cicm.tu.ac.th/"),
    P("med", "intl", L("Chulabhorn Royal Academy — Princess Srisavangavadhana College of Medicine", "ราชวิทยาลัยจุฬาภรณ์ — วิทยาลัยแพทยศาสตร์ศรีสวางควัฒน"), L("Doctor of Medicine with UCL (iBSc in London)", "แพทยศาสตรบัณฑิต ร่วมกับ UCL (iBSc ที่ลอนดอน)"), L("Own announcement each year", "ประกาศของวิทยาลัยแต่ละปี"),
      ["Ask us"], L("Six years in Thailand plus one year at University College London for an iBSc. We did not find the 2027 criteria yet — ask us and we will check the current announcement.", "เรียนในไทย 6 ปีและที่ University College London 1 ปีเพื่อรับ iBSc ยังไม่พบเกณฑ์ปี 2570 สอบถามเราเพื่อให้ช่วยตรวจประกาศล่าสุด"), ["ENG230", "MTH230", "PHY230"], "https://pscm.cra.ac.th/"),
    P("med", "intl", L("Chulalongkorn — CU-MEDi", "จุฬาฯ — CU-MEDi"), L("4-year international MD after a bachelor's degree", "แพทยศาสตร์นานาชาติ 4 ปี สำหรับผู้จบปริญญาตรีแล้ว"), L("Graduate entry", "รับผู้จบปริญญาตรี"),
      ["MCAT", "IELTS 7.0"], L("Not a school-leaver route: a bachelor's degree, MCAT and IELTS 7.0 or TOEFL iBT 85 (2025 requirements). A path after science or engineering degrees.", "ไม่ใช่เส้นทางสำหรับนักเรียน ม.6 ต้องมีปริญญาตรี MCAT และ IELTS 7.0 หรือ TOEFL iBT 85 (เกณฑ์ปี 2568) เป็นทางเลือกหลังจบวิทยาศาสตร์หรือวิศวกรรม"), ["IEL200"], "https://cu-medi.md.chula.ac.th/"),
    // ---------- dentistry & pharmacy
    P("health", "thai", L("Chulalongkorn University", "จุฬาลงกรณ์มหาวิทยาลัย"), L("Dentistry — Portfolio", "ทันตแพทยศาสตร์ — Portfolio"), L("TCAS70 Round 1", "TCAS70 รอบ 1"),
      ["TBAT", "CU-AAT"], L("TBAT total ≥ 1,500 (Biology ≥ 500, Chemistry ≥ 400) and CU-AAT ≥ 1,000; scores up to 2 years old.", "TBAT รวม ≥ 1,500 (ชีววิทยา ≥ 500 เคมี ≥ 400) และ CU-AAT ≥ 1,000 ใช้คะแนนย้อนหลังได้ไม่เกิน 2 ปี"), ["TBT300", "AAT210", "AAT220"], "https://www.dent.chula.ac.th/"),
    P("health", "thai", L("Mahidol University", "มหาวิทยาลัยมหิดล"), L("Pharmacy — Portfolio", "เภสัชศาสตร์ — Portfolio"), L("TCAS70 Round 1", "TCAS70 รอบ 1"),
      ["GPAX", "English"], L("20 places through TCASFolio only, with GPAX and English-score criteria (reported GPAX 3.50).", "20 ที่นั่ง ยื่นผ่าน TCASFolio เท่านั้น มีเกณฑ์ GPAX และคะแนนภาษาอังกฤษ (รายงานว่า GPAX 3.50)"), ["ENG230", "IEL200", "PFL200"], "https://www.mytcas.com"),
    P("health", "thai", L("Chiang Mai University", "มหาวิทยาลัยเชียงใหม่"), L("Pharmacy — Portfolio (4 projects)", "เภสัชศาสตร์ — Portfolio (4 โครงการ)"), L("TCAS70 Round 1", "TCAS70 รอบ 1"),
      ["Portfolio"], L("55 places across 4 projects; criteria differ per project.", "55 ที่นั่งใน 4 โครงการ เกณฑ์ต่างกันตามโครงการ"), ["PFL200", "ALV240"], "https://www.mytcas.com"),
    P("health", "thai", L("Pharmacy faculties in กสพท", "คณะเภสัชศาสตร์ในกลุ่ม กสพท"), L("Pharmacy (Thai track)", "เภสัชศาสตร์ (ภาคไทย)"), L("TCAS Round 3 via กสพท", "TCAS รอบ 3 ผ่าน กสพท"),
      ["TPAT1", "A-Level ×7"], L("Same route as medicine: TPAT1 + 7 A-Level subjects.", "เส้นทางเดียวกับแพทย์: TPAT1 + A-Level 7 วิชา"), ["TPT310", "ALV240"], "https://www.mytcas.com"),
    // ---------- BME & science
    P("bme", "thai", L("Mahidol, Chula, CMU, KMITL and others", "มหิดล จุฬาฯ มช. สจล. และอื่น ๆ"), L("Biomedical engineering (Thai track)", "วิศวกรรมชีวการแพทย์ (ภาคไทย)"), L("TCAS Round 3 (and Round 1 Portfolio)", "TCAS รอบ 3 (และรอบ 1 Portfolio)"),
      ["TGAT", "TPAT3", "A-Level"], L("Round 3 usually TGAT + TPAT3 + A-Level Maths 1, Physics, Chemistry. Portfolio examples ask GPAX and science/maths grades around 3.25 and IELTS about 5.5 — check each faculty.", "รอบ 3 มักใช้ TGAT + TPAT3 + A-Level คณิต 1 ฟิสิกส์ เคมี ส่วนรอบ Portfolio มีตัวอย่างกำหนด GPAX และเกรดวิทย์-คณิตประมาณ 3.25 และ IELTS ประมาณ 5.5 ต้องตรวจแต่ละคณะ"), ["TGT220", "MTH230", "PHY230", "ALV240"], "https://www.mytcas.com"),
    P("bme", "intl", L("Chulalongkorn — Faculty of Science", "จุฬาฯ — คณะวิทยาศาสตร์"), L("BBTECH / BISTECH (biotechnology, international)", "BBTECH / BISTECH (เทคโนโลยีชีวภาพ หลักสูตรนานาชาติ)"), L("International admission (2027)", "รอบรับสมัครนานาชาติ (2570)"),
      ["CU-AAT/SAT Math", "TBAT", "English"], L("Maths: CU-AAT Math ≥ 450 or SAT Math ≥ 550 or ACT Math ≥ 25; science: e.g. TBAT ≥ 1,000; weighting English 20%, Maths 20%, Science 20%, interview 40%.", "คณิต: CU-AAT Math ≥ 450 หรือ SAT Math ≥ 550 หรือ ACT Math ≥ 25 วิทยาศาสตร์: เช่น TBAT ≥ 1,000 สัดส่วน อังกฤษ 20% คณิต 20% วิทย์ 20% สัมภาษณ์ 40%"), ["AAT210", "SAT210", "TBT300", "IEL200"], "https://www.bbtech.sc.chula.ac.th/"),
    // ---------- computer engineering & ISE
    P("comp", "thai", L("Chulalongkorn — Computer Engineering", "จุฬาฯ — วิศวกรรมคอมพิวเตอร์"), L("CP and CEDT", "CP และ CEDT"), L("Round 1 Portfolio (e.g. COMPAS) · Round 3", "รอบ 1 Portfolio (เช่น COMPAS) · รอบ 3"),
      ["COMPAS", "TGAT", "TPAT3", "A-Level"], L("Portfolio: the top COMPAS scorer of a round may apply; Round 3 uses TGAT, TPAT3 and A-Level.", "Portfolio: ผู้ได้คะแนน COMPAS สูงสุดของรอบยื่นได้ รอบ 3 ใช้ TGAT, TPAT3 และ A-Level"), ["EXM210", "EXM220", "TGT220", "MTH230"], "https://compas.cp.eng.chula.ac.th/"),
    P("comp", "intl", L("Chulalongkorn — ISE", "จุฬาฯ — ISE"), L("International School of Engineering", "วิศวกรรมศาสตร์ หลักสูตรนานาชาติ (ISE)"), L("International admission", "รอบรับสมัครนานาชาติ"),
      ["SAT/CU-AAT Math", "IELTS"], L("SAT Math ≥ 620 or CU-AAT Math ≥ 480 (recent cycles) plus an English test (IELTS around 6.0+).", "SAT Math ≥ 620 หรือ CU-AAT Math ≥ 480 (รอบล่าสุด) ร่วมกับผลสอบภาษาอังกฤษ (IELTS ประมาณ 6.0 ขึ้นไป)"), ["SAT210", "AAT210", "IEL200", "MTH230"], "https://www.chula.ac.th/en/academics/admissions/undergraduate-admissions/"),
    P("comp", "intl", L("KMITL — International programmes", "สจล. — หลักสูตรนานาชาติ"), L("Software engineering, computer engineering and other engineering", "วิศวกรรมซอฟต์แวร์ วิศวกรรมคอมพิวเตอร์ และวิศวกรรมอื่น"), L("TCAS Round 1–2 international rounds", "TCAS รอบ 1–2 สำหรับหลักสูตรนานาชาติ"),
      ["IELTS 6.0", "SAT/A-Level Math"], L("2026 rounds: IELTS 6.0 minimum English; maths from A-Level Maths 1, SAT Math or ACT Math; SAT/GSAT 1020 listed as an optional academic record.", "รอบปี 2569: ภาษาอังกฤษขั้นต่ำ IELTS 6.0 คณิตใช้ A-Level คณิต 1, SAT Math หรือ ACT Math และ SAT/GSAT 1020 เป็นผลการเรียนเสริม (ไม่บังคับ)"), ["IEL200", "SAT210", "MTH230", "CP230"], "https://www.reg.kmitl.ac.th/"),
    P("comp", "intl", L("KMUTT — International programmes", "มจธ. — หลักสูตรนานาชาติ"), L("Computer science & engineering", "วิทยาการคอมพิวเตอร์และวิศวกรรม"), L("International admission", "รอบรับสมัครนานาชาติ"),
      ["IELTS", "SAT"], L("Per-programme score table (e.g. Computer Science lists IELTS ≥ 5.0); English can be waived for native speakers.", "มีตารางคะแนนรายหลักสูตร (เช่น Computer Science กำหนด IELTS ≥ 5.0) และยกเว้นภาษาอังกฤษได้สำหรับเจ้าของภาษา"), ["IEL200", "SAT210", "PY101"], "https://iadmission.kmutt.ac.th/"),
    P("comp", "intl", L("Thammasat — SIIT", "ธรรมศาสตร์ — SIIT"), L("Engineering & technology (international)", "วิศวกรรมและเทคโนโลยี (นานาชาติ)"), L("International admission", "รอบรับสมัครนานาชาติ"),
      ["SAT", "IELTS 6.0"], L("SAT (or SIIT's own exam) plus English such as IELTS 6.0, TOEFL 61 or TU-GET 500 (secondary sources — we confirm the current figures).", "SAT (หรือข้อสอบของ SIIT) ร่วมกับภาษาอังกฤษ เช่น IELTS 6.0, TOEFL 61 หรือ TU-GET 500 (ข้อมูลจากแหล่งรอง เราช่วยยืนยันเกณฑ์ปัจจุบัน)"), ["SAT210", "IEL200", "MTH230"], "https://www.mytcas.com"),
    P("comp", "thai", L("Mahidol — ICT; Thammasat — Science & Technology", "มหิดล — ICT · ธรรมศาสตร์ — วิทยาศาสตร์และเทคโนโลยี"), L("Computing quotas for POSN campers", "โควตาสายคอมพิวเตอร์สำหรับผู้ผ่านค่าย สอวน."), L("Round 2 (Mahidol ICT) · Round 1 (Thammasat)", "รอบ 2 (ICT มหิดล) · รอบ 1 (ธรรมศาสตร์)"),
      ["POSN"], L("Passing POSN camps opens dedicated quota and portfolio places.", "การผ่านค่าย สอวน. เปิดโควตาและที่นั่งพอร์ตเฉพาะ"), ["EXM230", "CP230"], "https://www.posn.or.th/"),
    // ---------- business & economics
    P("biz", "intl", L("Chulalongkorn — BBA", "จุฬาฯ — BBA"), L("Bachelor of Business Administration (international)", "บริหารธุรกิจ หลักสูตรนานาชาติ"), L("International admission (Early / Round 1–2)", "รอบรับสมัครนานาชาติ (Early / รอบ 1–2)"),
      ["SAT/CU-AAT", "IELTS 6.5"], L("IELTS 6.5 minimum (7.5+ is competitive); SAT total ≥ 1,270–1,300 (Math and EBRW from one sitting) or CU-AAT ≥ 1,200.", "IELTS ขั้นต่ำ 6.5 (ถ้าจะแข่งขันได้ควร 7.5+) SAT รวม ≥ 1,270–1,300 (Math และ EBRW จากรอบเดียวกัน) หรือ CU-AAT ≥ 1,200"), ["SAT210", "SAT220", "AAT210", "AAT220", "IEL200"], "https://www.chula.ac.th/en/academics/admissions/undergraduate-admissions/"),
    P("biz", "intl", L("Thammasat — BBA (TBS)", "ธรรมศาสตร์ — BBA (TBS)"), L("Bachelor of Business Administration (international)", "บริหารธุรกิจ หลักสูตรนานาชาติ"), L("International admission", "รอบรับสมัครนานาชาติ"),
      ["SAT", "IELTS 6.0"], L("IELTS 6.0 with no band below 5.5; SAT total about 1,280 (2026 cycle).", "IELTS 6.0 และไม่มีทักษะใดต่ำกว่า 5.5 SAT รวมประมาณ 1,280 (รอบปี 2569)"), ["SAT210", "SAT220", "IEL200"], "https://www.mytcas.com"),
    P("biz", "intl", L("Mahidol — MUIC", "มหิดล — MUIC"), L("Business & other majors (international college)", "บริหารธุรกิจและสาขาอื่น (วิทยาลัยนานาชาติ)"), L("Fast track / regular rounds", "รอบ Fast track / รอบปกติ"),
      ["IELTS 6.0", "SAT/ACT Math"], L("Fast track skips MUIC's English exam with IELTS 6.0 (Writing 6.0), TOEFL iBT 69 (Writing 22) or PTE 50; scores within 2 years. SAT or ACT Math accepted for maths.", "Fast track ยกเว้นสอบภาษาอังกฤษของ MUIC เมื่อมี IELTS 6.0 (Writing 6.0), TOEFL iBT 69 (Writing 22) หรือ PTE 50 ภายใน 2 ปี และรับ SAT หรือ ACT Math เป็นคะแนนคณิต"), ["IEL200", "SAT210"], "https://muic.mahidol.ac.th/"),
    P("biz", "intl", L("Chulalongkorn — EBA", "จุฬาฯ — EBA"), L("Economics (international)", "เศรษฐศาสตร์ หลักสูตรนานาชาติ"), L("International admission", "รอบรับสมัครนานาชาติ"),
      ["SAT", "CU-AAT", "English"], L("Strong maths required; past cycles listed SAT Math around 650 and Reading & Writing around 450 — we confirm the 2027 figures.", "ต้องการคณิตศาสตร์ที่แข็งแรง รอบก่อน ๆ กำหนด SAT Math ประมาณ 650 และ Reading & Writing ประมาณ 450 เราช่วยยืนยันเกณฑ์ปี 2570"), ["SAT210", "SAT220", "AAT210", "IEL200"], "https://www.chula.ac.th/en/academics/admissions/undergraduate-admissions/"),
    // ---------- integrated innovation
    P("inno", "intl", L("Chulalongkorn — School of Integrated Innovation (BAScii)", "จุฬาฯ — สถาบันนวัตกรรมบูรณาการ (BAScii)"), L("Integrated innovation (international)", "นวัตกรรมบูรณาการ (นานาชาติ)"), L("International admission", "รอบรับสมัครนานาชาติ"),
      ["English", "Maths test", "Portfolio"], L("Both an English test (e.g. IELTS ≥ 6.5) and a maths test are required (2026 announcement), with portfolio and interview. A strong innovation project helps most.", "ต้องมีทั้งผลสอบภาษาอังกฤษ (เช่น IELTS ≥ 6.5) และผลสอบคณิตศาสตร์ (ประกาศปี 2569) พร้อมพอร์ตและสัมภาษณ์ โครงงานนวัตกรรมที่แข็งแรงช่วยได้มากที่สุด"), ["IEL200", "SAT210", "INN120", "INNO", "PFL200"], "https://csii.chula.ac.th/"),
    // ---------- abroad
    P("abroad", "abroad", L("United States", "สหรัฐอเมริกา"), L("All majors", "ทุกสาขา"), L("Common App / university applications", "Common App / ใบสมัครของมหาวิทยาลัย"),
      ["SAT/ACT", "TOEFL/IELTS/DET"], L("Many selective universities require the SAT or ACT again (e.g. Harvard, Yale, Dartmouth, Brown, Cornell, Penn, MIT); international students also need an English test; essays and activities weigh heavily.", "มหาวิทยาลัยชั้นนำหลายแห่งกลับมากำหนด SAT หรือ ACT (เช่น Harvard, Yale, Dartmouth, Brown, Cornell, Penn, MIT) นักเรียนต่างชาติต้องมีผลสอบภาษาอังกฤษ และเรียงความกับกิจกรรมมีน้ำหนักมาก"), ["SAT210", "SAT220", "IEL200", "PFL200"], "https://satsuite.collegeboard.org/sat"),
    P("abroad", "abroad", L("United Kingdom", "สหราชอาณาจักร"), L("Medicine, engineering, sciences, maths, economics", "แพทย์ วิศวกรรม วิทยาศาสตร์ คณิตศาสตร์ เศรษฐศาสตร์"), L("UCAS", "UCAS"),
      ["A-levels/IB", "IELTS", "UCAT", "TMUA", "ESAT"], L("A-levels, IB or a foundation year; IELTS about 6.5–7.5; UCAT for medicine; TMUA and ESAT for maths, economics, computer science, engineering and sciences at Cambridge, Imperial and Oxford.", "A-levels, IB หรือ Foundation Year · IELTS ประมาณ 6.5–7.5 · UCAT สำหรับแพทย์ · TMUA และ ESAT สำหรับคณิต เศรษฐศาสตร์ คอมพิวเตอร์ วิศวกรรม และวิทยาศาสตร์ที่ Cambridge, Imperial และ Oxford"), ["IEL200", "UCT300", "UKT320", "PFL200"], "https://www.ucas.com"),
    P("abroad", "abroad", L("Australia", "ออสเตรเลีย"), L("All majors; medicine", "ทุกสาขา และแพทย์"), L("Direct university applications", "สมัครตรงกับมหาวิทยาลัย"),
      ["IELTS 6.5", "UCAT ANZ"], L("Melbourne and Sydney undergraduate: IELTS 6.5 with no band below 6.0; school results (e.g. IB, A-levels) or a foundation year; UCAT ANZ for many undergraduate medicine programmes.", "Melbourne และ Sydney ระดับปริญญาตรี: IELTS 6.5 และไม่มีทักษะใดต่ำกว่า 6.0 ใช้ผลการเรียน (เช่น IB, A-levels) หรือ Foundation Year และ UCAT ANZ สำหรับแพทย์ระดับปริญญาตรีหลายแห่ง"), ["IEL200", "UCT300"], "https://ielts.org"),
    P("abroad", "abroad", L("Singapore", "สิงคโปร์"), L("NUS, NTU, SMU", "NUS, NTU, SMU"), L("Direct university applications", "สมัครตรงกับมหาวิทยาลัย"),
      ["SAT/ACT", "A-levels/IB"], L("With an international or US-style diploma, SAT/ACT is expected (NTU lists SAT 1250 / ACT 30 minimums; admitted NUS students usually score far higher). A-level or IB holders generally do not need the SAT.", "ผู้ใช้วุฒินานาชาติหรือแบบอเมริกันต้องมี SAT/ACT (NTU ระบุขั้นต่ำ SAT 1250 / ACT 30 ส่วนผู้ที่ได้รับคัดเลือกเข้า NUS มักได้สูงกว่านี้มาก) ผู้ใช้ A-levels หรือ IB โดยทั่วไปไม่ต้องใช้ SAT"), ["SAT210", "SAT220", "MTH230"], "https://www.ntu.edu.sg/admissions")
  ];

  /* ------------------------------------------------------------ one path: how STEM & AI and test prep fit together */
  D.journey = [
    { icon: "book", name: L("Core academics", "วิชาแกน"), text: L("Intensive Maths, Physics and English from M.1 — the base for everything else.", "คณิต ฟิสิกส์ และอังกฤษแบบเข้มข้นตั้งแต่ ม.1 ฐานของทุกอย่าง"), href: "pages/programs.html?group=core#catalog", cta: L("Core courses", "คอร์สวิชาแกน") },
    { icon: "spark", name: L("STEM & AI", "STEM และ AI"), text: L("Coding, AI, electronics and real projects that show what you can build.", "เขียนโปรแกรม AI อิเล็กทรอนิกส์ และโครงงานจริงที่แสดงว่าคุณสร้างอะไรได้"), href: "pages/programs.html#catalog", cta: L("STEM & AI courses", "คอร์ส STEM และ AI") },
    { icon: "trophy", name: L("Tests & competitions", "การสอบและการแข่งขัน"), text: L("The right tests for your target: TCAS, international programmes or abroad.", "ข้อสอบที่ตรงกับเป้าหมาย ทั้ง TCAS หลักสูตรนานาชาติ หรือต่างประเทศ"), href: "pages/admissions.html#tests", cta: L("Test prep", "เตรียมสอบ") },
    { icon: "school", name: L("University", "มหาวิทยาลัย"), text: L("Portfolio, interview and a clear plan for the programmes you choose.", "พอร์ตโฟลิโอ การสัมภาษณ์ และแผนที่ชัดเจนสำหรับหลักสูตรที่เลือก"), href: "pages/admissions.html#finder", cta: L("Find your programme", "ค้นหาหลักสูตรของคุณ") }
  ];

  /* ------------------------------------------------------------ r77.014: CU-ATS (Chula international engineering & science) */
  D.courses.push({ code: "ATS300", track: "admit", level: 3, hours: 40,
    title: L("CU-ATS: Physics & Chemistry for Chula International Engineering and Science", "CU-ATS: ฟิสิกส์และเคมี สำหรับวิศวะและวิทยาศาสตร์นานาชาติ จุฬาฯ"),
    text: L("Preparation for CU-ATS, the Physics and Chemistry test (in English) used by Chula ISE, ChPE, BISTech and BBTech: the content, the paper format and timed practice.",
            "เตรียมสอบ CU-ATS ข้อสอบฟิสิกส์และเคมีภาษาอังกฤษ ที่ใช้ยื่น ISE, ChPE, BISTech และ BBTech ของจุฬาฯ ครบทั้งเนื้อหา รูปแบบข้อสอบ และการฝึกจับเวลา"),
    tools: ["Science in English", "Paper mocks", "Error log"] });
  D.details.ATS300 = { modes: ALL,
    modules: m([["CU-ATS format, scoring (two parts, 1,600 in total) and how programmes use it", "รูปแบบ CU-ATS การให้คะแนน (2 ส่วน รวม 1,600) และการนำไปใช้ของแต่ละหลักสูตร"],
      ["Physics: mechanics, energy and momentum", "ฟิสิกส์: กลศาสตร์ พลังงาน และโมเมนตัม"], ["Physics: waves, electricity, magnetism and modern physics", "ฟิสิกส์: คลื่น ไฟฟ้า แม่เหล็ก และฟิสิกส์ยุคใหม่"],
      ["Chemistry: atoms, bonding, stoichiometry and gases", "เคมี: อะตอม พันธะ ปริมาณสารสัมพันธ์ และแก๊ส"], ["Chemistry: equilibrium, acids and bases, redox and organic basics", "เคมี: สมดุล กรด-เบส รีดอกซ์ และเคมีอินทรีย์พื้นฐาน"],
      ["Scientific English and timed paper practice", "ภาษาอังกฤษทางวิทยาศาสตร์ และฝึกทำข้อสอบกระดาษจับเวลา"]]),
    outcomes: m([["Solve Physics and Chemistry questions in English at test speed", "แก้โจทย์ฟิสิกส์และเคมีภาษาอังกฤษได้ทันเวลาสอบ"], ["Know the score your programme asks for and plan the right sitting", "รู้คะแนนที่หลักสูตรต้องการ และวางแผนรอบสอบที่เหมาะสม"], ["Reach the CU-ATS minimum with a safety margin", "ทำคะแนนถึงเกณฑ์ CU-ATS พร้อมระยะเผื่อ"]]),
    prereq: L("M.4–M.5 Physics and Chemistry; reading English science text", "ฟิสิกส์และเคมี ม.4–ม.5 และอ่านเนื้อหาวิทยาศาสตร์ภาษาอังกฤษได้"),
    project: L("Two full timed mocks with a personal error log and a sitting plan", "ข้อสอบจำลองเต็มชุดจับเวลา 2 ชุด พร้อมบันทึกจุดพลาดและแผนรอบสอบ") };
  D.testInfo.ATS300 = { name: "CU-ATS", url: "https://www.atc.chula.ac.th",
    where: [[L("Chulalongkorn", "จุฬาลงกรณ์มหาวิทยาลัย"), L("Engineering — ISE (incl. ChPE, SEMI)", "วิศวกรรมศาสตร์ — ISE (รวม ChPE, SEMI)"), L("International admission (Early / Round 1–2)", "รอบรับสมัครนานาชาติ (Early / รอบ 1–2)")],
            [L("Chulalongkorn", "จุฬาลงกรณ์มหาวิทยาลัย"), L("Science — BISTech, BBTech", "วิทยาศาสตร์ — BISTech, BBTech"), L("International admission", "รอบรับสมัครนานาชาติ")]],
    measures: L("Physics and Chemistry in English (no Biology, no Maths), each part scored up to 800.", "ฟิสิกส์และเคมีเป็นภาษาอังกฤษ (ไม่มีชีววิทยาและคณิตศาสตร์) คะแนนส่วนละไม่เกิน 800"),
    format: L("Paper-based or computer-based, several sittings a year in Thailand; total up to 1,600.", "สอบแบบกระดาษหรือคอมพิวเตอร์ เปิดสอบหลายรอบต่อปีในไทย คะแนนรวมสูงสุด 1,600"),
    validity: L("2 years from the test date.", "2 ปีนับจากวันสอบ"),
    targets: [[L("Chula ISE (2027 intake)", "ISE จุฬาฯ (ปีการศึกษา 2570)"), L("Physics + Chemistry 800+ in total (A-Level or IB science grades may be accepted instead)", "ฟิสิกส์ + เคมี รวม 800 ขึ้นไป (บางกรณีใช้ผล A-Level หรือ IB แทนได้)")]] };
  D.testInfo.AAT210.targets.push([L("Chula EBA", "EBA จุฬาฯ"), L("Math 600+ and Verbal 400+ (2026 intake)", "Math 600 ขึ้นไป และ Verbal 400 ขึ้นไป (ปีการศึกษา 2569)")],
    [L("Chula Integrated Innovation (BAScii)", "นวัตกรรมบูรณาการ จุฬาฯ (BAScii)"), L("Math 620+ (2026 intake)", "Math 620 ขึ้นไป (ปีการศึกษา 2569)")],
    [L("Chula JIPP (2027 intake)", "JIPP จุฬาฯ (ปีการศึกษา 2570)"), L("CU-AAT or SAT 1,200+", "CU-AAT หรือ SAT 1,200 ขึ้นไป")]);

  /* ------------------------------------------------------------ r77.014: the mentor who fits each course
     Shown in every course window ("Your mentor"): the kind of mentor we match, and the mentoring programme
     that goes with it. No names: staff introduce the mentor after the free level check. */
  D.mentorFit = {
    track: {
      code: [L("A software engineer who writes code every day and reviews yours line by line.", "วิศวกรซอฟต์แวร์ที่เขียนโค้ดทุกวัน และรีวิวโค้ดของคุณทีละบรรทัด"), "MEN220"],
      web: [L("A full-stack developer who has shipped live web apps and APIs.", "นักพัฒนา full-stack ที่ทำเว็บแอปและ API ใช้งานจริงมาแล้ว"), "MEN220"],
      apple: [L("An app developer who works with Swift and Xcode and knows the Swift Student Challenge.", "นักพัฒนาแอปที่ใช้ Swift และ Xcode และเข้าใจการแข่งขัน Swift Student Challenge"), "MEN220"],
      ai: [L("An AI engineer or researcher who builds and tests real models.", "วิศวกรหรือนักวิจัย AI ที่สร้างและทดสอบโมเดลจริง"), "MEN220"],
      edge: [L("An embedded and robotics engineer who works with boards, sensors and on-device AI.", "วิศวกรระบบสมองกลฝังตัวและหุ่นยนต์ ที่ทำงานกับบอร์ด เซนเซอร์ และ AI บนอุปกรณ์"), "MEN220"],
      research: [L("A researcher with published work who guides you from question to paper.", "นักวิจัยที่มีผลงานตีพิมพ์ ดูแลตั้งแต่ตั้งคำถามจนเขียนบทความ"), "MEN220"],
      aieng: [L("A product engineer who builds with AI coding tools daily and teaches safe, testable habits.", "วิศวกรที่สร้างผลิตภัณฑ์ด้วยเครื่องมือเขียนโค้ด AI ทุกวัน และสอนนิสัยการทำงานที่ปลอดภัยและทดสอบได้"), "MEN220"],
      exam: [L("A coach with competitive-programming and olympiad experience.", "โค้ชที่มีประสบการณ์การแข่งขันเขียนโปรแกรมและโอลิมปิก"), "MEN220"],
      cloud: [L("A cloud and security engineer who runs real systems.", "วิศวกรคลาวด์และความปลอดภัยที่ดูแลระบบจริง"), "MEN220"],
      acad: [L("A subject specialist who teaches the Thai and international curriculum.", "ครูผู้เชี่ยวชาญรายวิชา ที่สอนทั้งหลักสูตรไทยและนานาชาติ"), "MEN200"],
      admit: [L("An admissions mentor who knows your target test and programme.", "เมนเทอร์ด้านการสมัครเรียน ที่เข้าใจข้อสอบและหลักสูตรเป้าหมายของคุณ"), "MEN200"]
    },
    code: {
      MMI: [L("A mentor with a medical degree who knows Thai medical-school interviews, plus an English speaking coach for panels.", "เมนเทอร์ที่จบแพทย์และเข้าใจการสัมภาษณ์คณะแพทย์ในไทย ร่วมกับโค้ชการพูดภาษาอังกฤษสำหรับการสัมภาษณ์แบบ panel"), "MEN210"],
      TPT: [L("A mentor with a medical degree who has been through กสพท admissions.", "เมนเทอร์ที่จบแพทย์และผ่านการคัดเลือกระบบ กสพท มาแล้ว"), "MEN210"],
      UCT: [L("A medicine-track mentor who knows UCAT and the UK route.", "เมนเทอร์สายแพทย์ที่เข้าใจ UCAT และเส้นทางเรียนต่อสหราชอาณาจักร"), "MEN210"],
      TBT: [L("A science teacher who teaches Biology, Chemistry and Physics in English, with a medicine-track mentor for the application.", "ครูวิทยาศาสตร์ที่สอนชีววิทยา เคมี และฟิสิกส์เป็นภาษาอังกฤษ ร่วมกับเมนเทอร์สายแพทย์สำหรับการยื่นสมัคร"), "MEN210"],
      BIO: [L("A Biology specialist who knows TBAT and A-Level Biology, with a medicine-track mentor.", "ครูชีววิทยาที่เข้าใจ TBAT และ A-Level Biology ร่วมกับเมนเทอร์สายแพทย์"), "MEN210"],
      CHM: [L("A Chemistry specialist who knows TBAT, CU-ATS and A-Level Chemistry.", "ครูเคมีที่เข้าใจ TBAT, CU-ATS และ A-Level Chemistry"), "MEN210"],
      ATS: [L("A Physics and Chemistry teacher who knows CU-ATS, with an engineering-track mentor.", "ครูฟิสิกส์และเคมีที่เข้าใจ CU-ATS ร่วมกับเมนเทอร์สายวิศวกรรม"), "MEN220"],
      TGT: [L("An engineering-track mentor who knows TPAT3 and the TCAS rounds.", "เมนเทอร์สายวิศวกรรมที่เข้าใจ TPAT3 และรอบ TCAS"), "MEN220"],
      PHY: [L("A Physics specialist; for M.4–M.6, an engineering-track mentor as well.", "ครูฟิสิกส์ สำหรับ ม.4–ม.6 มีเมนเทอร์สายวิศวกรรมร่วมดูแล"), "MEN220"],
      UKT: [L("A mentor who knows UK admissions tests (TMUA, ESAT) and UCAS.", "เมนเทอร์ที่เข้าใจข้อสอบเข้ามหาวิทยาลัยในสหราชอาณาจักร (TMUA, ESAT) และระบบ UCAS"), "MEN240"],
      SAT: [L("A test coach who knows the digital SAT, with a mentor for international programmes or study abroad.", "โค้ชที่เข้าใจ Digital SAT ร่วมกับเมนเทอร์สำหรับหลักสูตรนานาชาติหรือเรียนต่อต่างประเทศ"), "MEN240"],
      MTH: [L("A maths specialist who teaches Thai and international maths up to test level; for M.4–M.6, a mentor for your target programme as well.", "ครูคณิตศาสตร์ผู้เชี่ยวชาญ ที่สอนคณิตทั้งหลักสูตรไทยและนานาชาติจนถึงระดับข้อสอบ สำหรับ ม.4–ม.6 มีเมนเทอร์สายที่ต้องการร่วมดูแล"), "MEN200"],
      ENG: [L("An English specialist who teaches school and test English and marks writing and speaking against CEFR and exam criteria.", "ครูผู้เชี่ยวชาญภาษาอังกฤษ ที่สอนทั้งภาษาอังกฤษในโรงเรียนและข้อสอบ และตรวจงานเขียนและการพูดตามเกณฑ์ CEFR และเกณฑ์ข้อสอบ"), ""],
      IEL: [L("An IELTS specialist who marks Writing and Speaking against the official band descriptors.", "ผู้เชี่ยวชาญ IELTS ที่ตรวจ Writing และ Speaking ตามเกณฑ์คะแนนจริง"), "MEN240"],
      TOF: [L("A TOEFL specialist, with a study-abroad mentor.", "ผู้เชี่ยวชาญ TOEFL ร่วมกับเมนเทอร์เรียนต่อต่างประเทศ"), "MEN240"],
      AAT: [L("A CU-AAT coach, with a mentor for Chula international programmes (business, engineering or medicine).", "โค้ช CU-AAT ร่วมกับเมนเทอร์สำหรับหลักสูตรนานาชาติของจุฬาฯ (บริหาร วิศวกรรม หรือแพทย์)"), "MEN230"],
      PFL: [L("An admissions mentor matched to your field: a doctor for medicine, an engineer for engineering, a business mentor for BBA.", "เมนเทอร์ด้านการสมัครที่ตรงสาย: แพทย์สำหรับสายแพทย์ วิศวกรสำหรับสายวิศวะ และเมนเทอร์ธุรกิจสำหรับ BBA"), "MEN200"],
      MEN: [L("A mentor matched to your target field after a free first meeting.", "เมนเทอร์ที่จับคู่ตามสายที่คุณต้องการ หลังพูดคุยครั้งแรกฟรี"), ""]
    }
  };

  // give the new courses their group (catalogue.js ran before this file)
  D.courses.forEach(function (c) { var g = D.groupOf(c.track); c.group = g ? g.id : c.group; });
})();
