/* ==========================================================================
   DeepDistrict back office — "Make a test with AI" (one page, three steps).
   1 Choose: subject, level, content, what to measure, question style, answer format (with how many of each),
     difficulty, exam / school / track, time and languages — every menu also takes the teacher's own words.
   2 Summary + prompt: a plain summary of the choices and the prompt to copy into Claude (or another AI) outside
     the app. The prompt asks for one DeepDistrict pack as a .json file.
   3 Import: open the file Claude made → checked on the server (nothing saved) → import (items arrive as "review").
   The detailed exam-guide builder (blueprint.js) is still there as an option for English, Maths and Physics.
   ========================================================================== */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc;
  function T(x) { return Array.isArray(x) ? L(x[0], x[1]) : x; }

  /* ------------------------------------------------------------ menus */
  var SUBJECTS = [
    ["eng", "eng", ["English", "ภาษาอังกฤษ"]], ["math", "math", ["Mathematics", "คณิตศาสตร์"]], ["sci", "sci", ["Science (general)", "วิทยาศาสตร์ (ทั่วไป)"]],
    ["phys", "sci", ["Physics", "ฟิสิกส์"]], ["chem", "sci", ["Chemistry", "เคมี"]], ["bio", "sci", ["Biology", "ชีววิทยา"]],
    ["earth", "sci", ["Earth & space", "โลก ดาราศาสตร์ และอวกาศ"]], ["thai", "thai", ["Thai", "ภาษาไทย"]], ["social", "social", ["Social studies", "สังคมศึกษา"]],
    ["comp", "comp", ["Computing / coding", "คอมพิวเตอร์ / วิทยาการคำนวณ"]], ["apt", "apt", ["Aptitude & reasoning", "ความถนัดและการคิดเชิงเหตุผล"]]
  ];
  var LEVELS = [["P4", ["P.4", "ป.4"], "p"], ["P5", ["P.5", "ป.5"], "p"], ["P6", ["P.6", "ป.6"], "p"], ["M1", ["M.1", "ม.1"], "lo"], ["M2", ["M.2", "ม.2"], "lo"],
    ["M3", ["M.3", "ม.3"], "lo"], ["M4", ["M.4", "ม.4"], "up"], ["M5", ["M.5", "ม.5"], "up"], ["M6", ["M.6", "ม.6"], "up"], ["UNI", ["University / adult", "มหาวิทยาลัย / ผู้ใหญ่"], "up"]];
  function t2(en, th) { return [en, th]; }
  var TOPICS = {
    eng: {
      p: [t2("Phonics & spelling", "เสียงและการสะกดคำ"), t2("Vocabulary: family, school, food, animals", "คำศัพท์: ครอบครัว โรงเรียน อาหาร สัตว์"), t2("Present simple", "Present simple"), t2("Present continuous", "Present continuous"),
        t2("There is / there are", "There is / there are"), t2("Prepositions of place & time", "คำบุพบทบอกสถานที่และเวลา"), t2("Can / can't", "Can / can't"), t2("Past simple", "Past simple"), t2("Reading short texts", "อ่านข้อความสั้น"), t2("Everyday conversation", "บทสนทนาในชีวิตประจำวัน")],
      lo: [t2("Tenses: present, past, future", "Tenses: ปัจจุบัน อดีต อนาคต"), t2("Present perfect", "Present perfect"), t2("Comparatives & superlatives", "ขั้นกว่าและขั้นสุด"), t2("Modal verbs", "Modal verbs"),
        t2("Countable / uncountable, quantifiers", "นามนับได้/นับไม่ได้ และคำบอกปริมาณ"), t2("Passive voice (basic)", "Passive voice (พื้นฐาน)"), t2("Conditionals 0 / 1", "Conditionals 0 / 1"), t2("Gerunds & infinitives", "Gerund และ infinitive"),
        t2("Relative clauses (basic)", "Relative clauses (พื้นฐาน)"), t2("Vocabulary in context", "คำศัพท์ในบริบท"), t2("Reading comprehension", "การอ่านจับใจความ"), t2("Conversation & situations", "บทสนทนาและสถานการณ์"),
        t2("Error identification", "หาข้อผิด"), t2("Writing sentences & paragraphs", "การเขียนประโยคและย่อหน้า")],
      up: [t2("All tenses review", "ทบทวน tenses ทั้งหมด"), t2("Passive voice", "Passive voice"), t2("Conditionals 2 / 3 / mixed", "Conditionals 2 / 3 / ผสม"), t2("Reported speech", "Reported speech"),
        t2("Relative clauses", "Relative clauses"), t2("Wish / subjunctive", "Wish / subjunctive"), t2("Inversion", "Inversion"), t2("Participle clauses", "Participle clauses"), t2("Subject–verb agreement", "Subject–verb agreement"),
        t2("Vocabulary & collocations", "คำศัพท์และ collocations"), t2("Academic vocabulary", "คำศัพท์เชิงวิชาการ"), t2("Reading: main idea, inference, tone", "อ่าน: ใจความสำคัญ การอนุมาน น้ำเสียง"),
        t2("Cloze test", "เติมคำในบทความ (cloze)"), t2("Sentence completion", "เติมประโยคให้สมบูรณ์"), t2("Paragraph organisation", "การเรียงย่อหน้า/ประโยค"), t2("Conversation", "บทสนทนา"), t2("Essay writing", "การเขียนเรียงความ")]
    },
    math: {
      p: [t2("Whole numbers & operations", "จำนวนนับและการดำเนินการ"), t2("Fractions", "เศษส่วน"), t2("Decimals", "ทศนิยม"), t2("Percent", "ร้อยละ"), t2("Ratio", "อัตราส่วน"), t2("Measurement", "การวัด"),
        t2("Area & perimeter", "พื้นที่และความยาวรอบรูป"), t2("Volume", "ปริมาตร"), t2("Angles & shapes", "มุมและรูปเรขาคณิต"), t2("Data & graphs", "ข้อมูลและแผนภูมิ"), t2("Word problems", "โจทย์ปัญหา")],
      lo: [t2("Integers", "จำนวนเต็ม"), t2("Exponents", "เลขยกกำลัง"), t2("Real numbers & roots", "จำนวนจริงและรากที่ n"), t2("Ratio & percent", "อัตราส่วนและร้อยละ"), t2("Linear equations", "สมการเชิงเส้นตัวแปรเดียว"),
        t2("Linear inequalities", "อสมการเชิงเส้น"), t2("Systems of equations", "ระบบสมการ"), t2("Polynomials & factoring", "พหุนามและการแยกตัวประกอบ"), t2("Quadratic equations", "สมการกำลังสอง"),
        t2("Graphs & coordinates", "กราฟและพิกัด"), t2("Pythagoras", "ทฤษฎีบทพีทาโกรัส"), t2("Congruence & similarity", "ความเท่ากันทุกประการและความคล้าย"), t2("Circles", "วงกลม"),
        t2("Surface area & volume", "พื้นที่ผิวและปริมาตร"), t2("Statistics", "สถิติ"), t2("Probability", "ความน่าจะเป็น")],
      up: [t2("Sets", "เซต"), t2("Logic", "ตรรกศาสตร์"), t2("Real numbers & inequalities", "จำนวนจริงและอสมการ"), t2("Functions", "ฟังก์ชัน"), t2("Exponential & logarithmic", "เอกซ์โพเนนเชียลและลอการิทึม"),
        t2("Trigonometry", "ตรีโกณมิติ"), t2("Analytic geometry & conics", "เรขาคณิตวิเคราะห์และภาคตัดกรวย"), t2("Vectors", "เวกเตอร์"), t2("Matrices", "เมทริกซ์"), t2("Complex numbers", "จำนวนเชิงซ้อน"),
        t2("Sequences & series", "ลำดับและอนุกรม"), t2("Calculus: limits & derivatives", "แคลคูลัส: ลิมิตและอนุพันธ์"), t2("Calculus: integrals", "แคลคูลัส: ปริพันธ์"), t2("Counting & probability", "การนับและความน่าจะเป็น"), t2("Statistics", "สถิติ")]
    },
    sci: {
      p: [t2("Living things", "สิ่งมีชีวิต"), t2("Plants", "พืช"), t2("Human body", "ร่างกายมนุษย์"), t2("Materials & their properties", "วัสดุและสมบัติ"), t2("Force & motion", "แรงและการเคลื่อนที่"),
        t2("Light & sound", "แสงและเสียง"), t2("Electricity", "ไฟฟ้า"), t2("Earth & weather", "โลกและลมฟ้าอากาศ"), t2("Sun, moon & stars", "ดวงอาทิตย์ ดวงจันทร์ และดาว"), t2("Experiments", "การทดลอง")],
      lo: [t2("Cells", "เซลล์"), t2("Human body systems", "ระบบในร่างกายมนุษย์"), t2("Plants & photosynthesis", "พืชและการสังเคราะห์ด้วยแสง"), t2("Ecosystems", "ระบบนิเวศ"), t2("Genetics (basic)", "พันธุกรรม (พื้นฐาน)"),
        t2("Matter & mixtures", "สารและสารผสม"), t2("Atoms & elements", "อะตอมและธาตุ"), t2("Chemical reactions", "ปฏิกิริยาเคมี"), t2("Acids & bases", "กรดและเบส"), t2("Force & motion", "แรงและการเคลื่อนที่"),
        t2("Energy, work & heat", "พลังงาน งาน และความร้อน"), t2("Waves, light & sound", "คลื่น แสง และเสียง"), t2("Electricity & circuits", "ไฟฟ้าและวงจร"), t2("Earth & weather", "โลกและลมฟ้าอากาศ"),
        t2("Space", "อวกาศ"), t2("Scientific method", "กระบวนการทางวิทยาศาสตร์")]
    },
    phys: [t2("Units & measurement", "หน่วยและการวัด"), t2("Kinematics", "การเคลื่อนที่แนวตรง/โพรเจกไทล์"), t2("Newton's laws", "กฎการเคลื่อนที่ของนิวตัน"), t2("Work, energy & power", "งาน พลังงาน และกำลัง"),
      t2("Momentum & collisions", "โมเมนตัมและการชน"), t2("Circular motion & gravitation", "การเคลื่อนที่แบบวงกลมและความโน้มถ่วง"), t2("Simple harmonic motion", "การเคลื่อนที่แบบฮาร์มอนิกอย่างง่าย"),
      t2("Waves & sound", "คลื่นและเสียง"), t2("Light & optics", "แสงและทัศนอุปกรณ์"), t2("Heat & gases", "ความร้อนและแก๊ส"), t2("Fluids", "ของไหล"), t2("Electrostatics", "ไฟฟ้าสถิต"),
      t2("Electric circuits", "ไฟฟ้ากระแส"), t2("Magnetism & induction", "แม่เหล็กและการเหนี่ยวนำ"), t2("AC circuits", "ไฟฟ้ากระแสสลับ"), t2("Modern & nuclear physics", "ฟิสิกส์ยุคใหม่และนิวเคลียร์")],
    chem: [t2("Atomic structure", "โครงสร้างอะตอม"), t2("Periodic table", "ตารางธาตุ"), t2("Chemical bonding", "พันธะเคมี"), t2("Moles & stoichiometry", "โมลและปริมาณสัมพันธ์"), t2("Gases", "แก๊ส"),
      t2("Solutions", "สารละลาย"), t2("Reaction rates", "อัตราการเกิดปฏิกิริยา"), t2("Equilibrium", "สมดุลเคมี"), t2("Acids & bases", "กรด–เบส"), t2("Redox & electrochemistry", "รีดอกซ์และเคมีไฟฟ้า"),
      t2("Thermochemistry", "เทอร์โมเคมี"), t2("Organic chemistry", "เคมีอินทรีย์"), t2("Polymers", "พอลิเมอร์"), t2("Lab skills & safety", "ปฏิบัติการและความปลอดภัย")],
    bio: [t2("Cells", "เซลล์"), t2("Cell division", "การแบ่งเซลล์"), t2("Biomolecules", "สารชีวโมเลกุล"), t2("Genetics", "พันธุศาสตร์"), t2("DNA & biotechnology", "DNA และเทคโนโลยีชีวภาพ"), t2("Evolution", "วิวัฒนาการ"),
      t2("Classification", "การจำแนกสิ่งมีชีวิต"), t2("Plant structure & function", "โครงสร้างและการทำงานของพืช"), t2("Digestion & nutrition", "การย่อยอาหาร"), t2("Circulation & immunity", "การหมุนเวียนเลือดและภูมิคุ้มกัน"),
      t2("Respiration & excretion", "การหายใจและการขับถ่าย"), t2("Nervous system & hormones", "ระบบประสาทและฮอร์โมน"), t2("Reproduction & development", "การสืบพันธุ์และการเจริญเติบโต"), t2("Ecology", "นิเวศวิทยา"), t2("Animal behaviour", "พฤติกรรมของสัตว์")],
    earth: [t2("Earth's structure", "โครงสร้างโลก"), t2("Rocks & minerals", "หินและแร่"), t2("Plate tectonics & earthquakes", "การเคลื่อนที่ของแผ่นธรณีและแผ่นดินไหว"), t2("Weather & climate", "ลมฟ้าอากาศและภูมิอากาศ"),
      t2("Oceans & water cycle", "มหาสมุทรและวัฏจักรน้ำ"), t2("Solar system", "ระบบสุริยะ"), t2("Stars & galaxies", "ดาวฤกษ์และกาแล็กซี"), t2("Space technology", "เทคโนโลยีอวกาศ")],
    thai: [t2("Sounds, syllables & words", "เสียง พยางค์ และคำ"), t2("Parts of speech", "ชนิดของคำ"), t2("Sentences", "ประโยค"), t2("Royal vocabulary", "ราชาศัพท์"), t2("Loanwords (Pali, Sanskrit, Khmer)", "คำยืม (บาลี สันสกฤต เขมร)"),
      t2("Reading for the main idea", "การอ่านจับใจความ"), t2("Interpretation", "การตีความ"), t2("Literature", "วรรณคดีและวรรณกรรม"), t2("Thai verse forms", "ฉันทลักษณ์ (กาพย์ กลอน โคลง ฉันท์)"),
      t2("Idioms & proverbs", "สำนวน สุภาษิต คำพังเพย"), t2("Writing", "การเขียน"), t2("Using language to communicate", "การใช้ภาษาเพื่อการสื่อสาร")],
    social: [t2("Religion & morals", "ศาสนา ศีลธรรม จริยธรรม"), t2("Civics", "หน้าที่พลเมือง"), t2("Everyday law", "กฎหมายในชีวิตประจำวัน"), t2("Thai government", "การปกครองไทย"), t2("Economics", "เศรษฐศาสตร์"),
      t2("Thai history", "ประวัติศาสตร์ไทย"), t2("World history", "ประวัติศาสตร์สากล"), t2("Geography", "ภูมิศาสตร์"), t2("ASEAN & world affairs", "อาเซียนและเหตุการณ์โลก"), t2("Current events", "เหตุการณ์ปัจจุบัน")],
    comp: [t2("Computational thinking", "แนวคิดเชิงคำนวณ"), t2("Algorithms & flowcharts", "อัลกอริทึมและผังงาน"), t2("Programming basics (Python / Scratch)", "การเขียนโปรแกรมพื้นฐาน (Python / Scratch)"),
      t2("Data & information", "ข้อมูลและสารสนเทศ"), t2("Data structures", "โครงสร้างข้อมูล"), t2("Logic & Boolean", "ตรรกะและบูลีน"), t2("Networks & internet", "เครือข่ายและอินเทอร์เน็ต"),
      t2("Cybersecurity & digital citizenship", "ความปลอดภัยไซเบอร์และการเป็นพลเมืองดิจิทัล"), t2("AI basics", "พื้นฐานปัญญาประดิษฐ์"), t2("Olympiad-style problems", "โจทย์แนวโอลิมปิก (สอวน.)")],
    apt: [t2("Verbal reasoning", "การใช้เหตุผลทางภาษา"), t2("Number series", "อนุกรมตัวเลข"), t2("Analogies", "อุปมาอุปไมย"), t2("Logical reasoning", "การใช้เหตุผลเชิงตรรกะ"), t2("Spatial reasoning", "มิติสัมพันธ์"),
      t2("Data interpretation", "การตีความข้อมูล"), t2("Critical thinking", "การคิดอย่างมีวิจารณญาณ"), t2("Work-competency situations (TGAT3)", "สมรรถนะการทำงาน (TGAT3)")]
  };
  function topicsFor(subj, band) {
    var t = TOPICS[subj];
    if (!t) return [];
    if (Array.isArray(t)) return t;
    return t[band] || t[band === "up" ? "lo" : "lo"] || t.p || [];
  }
  var GOALS = [
    [["In school", "ในโรงเรียน"], [["practice", ["Practice / revision", "แบบฝึกหัด / ทบทวนบทเรียน"]], ["midterm", ["Midterm exam", "สอบกลางภาค"]], ["final", ["Final exam", "สอบปลายภาค"]], ["onet", ["O-NET", "O-NET"]]]],
    [["School entrance", "สอบเข้าโรงเรียน"], [["entr-m1", ["M.1 entrance", "สอบเข้า ม.1"]], ["entr-m4", ["M.4 entrance", "สอบเข้า ม.4"]], ["entr-ep", ["EP / MEP / IEP entrance or transfer", "สอบเข้า/ย้ายเข้า EP / MEP / IEP"]],
      ["entr-gifted", ["Gifted / special programme", "ห้องเรียนพิเศษ / Gifted"]], ["entr-intl", ["International school entrance", "สอบเข้าโรงเรียนนานาชาติ"]]]],
    [["University (TCAS)", "เข้ามหาวิทยาลัย (TCAS)"], [["tgat1", ["TGAT1 English", "TGAT1 การสื่อสารภาษาอังกฤษ"]], ["tgat2", ["TGAT2 Critical & logical thinking", "TGAT2 การคิดอย่างมีเหตุผล"]], ["tgat3", ["TGAT3 Work competencies", "TGAT3 สมรรถนะการทำงาน"]],
      ["tpat1", ["TPAT1 Medicine (กสพท)", "TPAT1 กสพท"]], ["tpat3", ["TPAT3 Science & engineering", "TPAT3 วิทยาศาสตร์ เทคโนโลยี วิศวกรรม"]], ["alevel", ["A-Level (this subject)", "A-Level (วิชานี้)"]], ["portfolio", ["Portfolio / interview prep", "เตรียมพอร์ต / สัมภาษณ์"]]]],
    [["Competitions", "แข่งขัน"], [["posn", ["POSN / Olympiad camp", "สอวน. / ค่ายโอลิมปิก"]], ["ipst", ["IPST / national competitions", "สสวท. / การแข่งขันระดับประเทศ"]], ["intl-comp", ["International competitions", "การแข่งขันนานาชาติ"]]]],
    [["English tests", "ข้อสอบภาษาอังกฤษ"], [["cambridge", ["Cambridge (YLE / KET / PET / FCE)", "Cambridge (YLE / KET / PET / FCE)"]], ["cutep", ["CU-TEP", "CU-TEP"]], ["tuget", ["TU-GET", "TU-GET"]],
      ["ielts", ["IELTS", "IELTS"]], ["toefl", ["TOEFL", "TOEFL"]], ["duolingo", ["Duolingo English Test", "Duolingo English Test"]]]],
    [["International", "หลักสูตร/ข้อสอบต่างประเทศ"], [["sat", ["SAT", "SAT"]], ["igcse", ["IGCSE / GCSE", "IGCSE / GCSE"]], ["alevel-uk", ["A Level (UK) / IB", "A Level (อังกฤษ) / IB"]], ["ap", ["AP", "AP"]], ["ssat", ["SSAT / ISEE", "SSAT / ISEE"]]]]
  ];
  var SCHOOLS = ["เตรียมอุดมศึกษา", "สวนกุหลาบวิทยาลัย", "สามเสนวิทยาลัย", "สตรีวิทยา", "หอวัง", "สาธิตประสานมิตร", "สาธิตจุฬาฯ", "สาธิตเกษตร", "สาธิตปทุมวัน",
    "มหิดลวิทยานุสรณ์", "กำเนิดวิทย์ (KVIS)", "บดินทรเดชา", "เบญจมราชูทิศ", "เทพศิรินทร์", "บดินทรเดชา (สิงห์ สิงหเสนี)", "โรงเรียนวิทยาศาสตร์จุฬาภรณราชวิทยาลัย", "KOSEN", "Bangkok Christian College", "Assumption College"];
  var TRACKS = [["regular", ["Regular", "ห้องปกติ"]], ["EP", ["EP", "EP"]], ["MEP", ["MEP", "MEP"]], ["IEP", ["IEP", "IEP"]], ["gifted", ["Gifted / special", "ห้องเรียนพิเศษ / Gifted"]],
    ["scimath", ["Science–maths", "วิทย์–คณิต"]], ["robot", ["Robotics / engineering / computing", "หุ่นยนต์ / วิศวะ / คอมพิวเตอร์"]], ["arts", ["Arts–languages", "ศิลป์–ภาษา"]], ["intl", ["International", "นานาชาติ"]]];
  var MEASURE = [["recall", ["Knowledge / recall", "ความรู้ความจำ"]], ["understand", ["Understanding", "ความเข้าใจ"]], ["apply", ["Applying", "การนำไปใช้"]], ["analyse", ["Analysing", "การวิเคราะห์"]],
    ["evaluate", ["Evaluating / judging", "การประเมินค่า / ตัดสินใจ"]], ["create", ["Creating", "การคิดสร้างสรรค์"]], ["calc", ["Calculation", "การคิดคำนวณ"]], ["problem", ["Problem solving", "การแก้โจทย์ปัญหา"]],
    ["read", ["Reading & interpretation", "การอ่านจับใจความ / ตีความ"]], ["reason", ["Reasoning", "การใช้เหตุผล"]], ["inquiry", ["Experiments & inquiry", "การทดลองและสืบเสาะ"]], ["communicate", ["Communication", "การสื่อสาร"]]];
  var QSTYLE = [["direct", ["Short, direct questions", "คำถามตรง สั้น กระชับ"]], ["real", ["Real-life situations", "สถานการณ์ในชีวิตจริง"]], ["passage", ["Read a passage first", "อ่านบทความ / ข้อความก่อนตอบ"]],
    ["visual", ["Tables, graphs & diagrams", "ตาราง กราฟ แผนภาพ"]], ["dialogue", ["Dialogues", "บทสนทนา"]], ["error", ["Find the error", "หาข้อผิด"]], ["cloze", ["Gap-fill in a passage (cloze)", "เติมคำในบทความ (cloze)"]],
    ["order", ["Put in order", "เรียงลำดับ"]], ["compare", ["Compare / classify", "เปรียบเทียบ / จำแนก"]], ["experiment", ["Experiments", "การทดลอง"]], ["multistep", ["Multi-step problems", "โจทย์หลายขั้นตอน"]],
    ["shared", ["Sets sharing one stimulus", "ชุดโจทย์ใช้ข้อมูลร่วมกัน"]], ["olympiad", ["Competition / olympiad style", "แนวแข่งขัน / โอลิมปิก"]]];
  var FORMATS = [["mcq4", ["Multiple choice, 4 options", "ปรนัย 4 ตัวเลือก"]], ["mcq5", ["Multiple choice, 5 options", "ปรนัย 5 ตัวเลือก"]], ["tf", ["True / False / Not given", "ถูก / ผิด / ไม่ระบุ"]],
    ["fill", ["Fill in a word or number", "เติมคำ / ตัวเลข"]], ["match", ["Matching (as choices)", "จับคู่ (ทำเป็นตัวเลือก)"]], ["order", ["Ordering (as choices)", "เรียงลำดับ (ทำเป็นตัวเลือก)"]],
    ["short", ["Short written answer", "เขียนตอบสั้น"]], ["calc", ["Show working", "แสดงวิธีทำ"]], ["essay", ["Essay / long writing", "เรียงความ / เขียนยาว"]]];
  var DIFF = [["easy", ["Mostly easy (60 / 30 / 10)", "ง่ายเป็นส่วนใหญ่ (60 / 30 / 10)"], [60, 30, 10]], ["balanced", ["Balanced (30 / 50 / 20)", "สมดุล (30 / 50 / 20)"], [30, 50, 20]],
    ["hard", ["Mostly hard (10 / 40 / 50)", "ยากเป็นส่วนใหญ่ (10 / 40 / 50)"], [10, 40, 50]], ["comp", ["Competition (0 / 30 / 70)", "แข่งขัน (0 / 30 / 70)"], [0, 30, 70]]];
  var QLANG = [["auto", ["Usual for this subject", "ตามปกติของวิชา"]], ["th", ["Thai", "ไทย"]], ["en", ["English", "อังกฤษ"]], ["both", ["Both (Thai + English)", "สองภาษา"]]];
  var EXPL = [["both", ["Thai + English", "ไทย + อังกฤษ"]], ["th", ["Thai", "ไทย"]], ["en", ["English", "อังกฤษ"]]];
  var EXTRAS = [["theory", ["Short theory for each question", "ทฤษฎีสั้น ๆ ทุกข้อ"]], ["wrong", ["Why each wrong choice is wrong", "เหตุผลที่ตัวเลือกผิด"]], ["translate", ["Thai translation of questions", "คำแปลไทยของโจทย์"]],
    ["notes", ["Lesson notes to read before the test", "สรุปเนื้อหาก่อนสอบ"]], ["media", ["Tables / charts / diagrams where useful", "ใส่ตาราง / กราฟ / แผนภาพเมื่อเหมาะสม"]]];

  function name(list, id) { var x = list.filter(function (o) { return o[0] === id; })[0]; return x ? T(x[1]) : id || ""; }
  function enName(list, id) { var x = list.filter(function (o) { return o[0] === id; })[0]; return x ? x[1][0] : id || ""; }
  function goalName(id, en) { var out = ""; GOALS.forEach(function (g) { g[1].forEach(function (o) { if (o[0] === id) out = en ? o[1][0] : T(o[1]); }); }); return out; }
  function subj(id) { return SUBJECTS.filter(function (s) { return s[0] === id; })[0] || SUBJECTS[0]; }
  function band(lv) { var x = LEVELS.filter(function (o) { return o[0] === lv; })[0]; return x ? x[2] : "lo"; }

  /* ------------------------------------------------------------ state (a draft is kept in this browser) */
  var KEY = "ddAiTestDraft";
  function blank() {
    return { v: 1, subject: "", level: "", topics: [], topicsOther: "", measure: ["understand", "apply"], measureOther: "", qstyle: ["direct"], qstyleOther: "",
      formats: { mcq4: 20 }, formatOther: "", diff: "balanced", goal: "practice", goalOther: "", school: "", track: "regular", title: "", minutes: 60,
      qlang: "auto", expl: "both", extras: ["theory", "wrong", "translate", "media"], note: "", advanced: false };
  }
  function load() { try { var x = JSON.parse(localStorage.getItem(KEY) || "null"); if (x && x.v === 1) return Object.assign(blank(), x); } catch (e) { /* no storage */ } return blank(); }
  function save(b) { try { localStorage.setItem(KEY, JSON.stringify(b)); } catch (e) { /* no storage */ } }
  function total(b) { return Object.keys(b.formats).reduce(function (t, k) { return t + (+b.formats[k] || 0); }, 0); }
  function qlang(b) {
    if (b.qlang !== "auto") return b.qlang;
    if (b.subject === "eng") return "en";
    if (/^(EP|MEP|IEP|intl)$/.test(b.track) || /^(sat|igcse|alevel-uk|ap|ssat|ielts|toefl|duolingo|cambridge|cutep|tuget|intl-comp|entr-intl)$/.test(b.goal)) return "en";
    return "th";
  }
  function topicLabels(b, en) {
    var list = topicsFor(b.subject, band(b.level)), out = [];
    b.topics.forEach(function (i) { var t = list[i]; if (t) out.push(en ? t[0] + (t[1] !== t[0] ? " (" + t[1] + ")" : "") : T(t)); });
    if (b.topicsOther.trim()) out.push(b.topicsOther.trim());
    return out;
  }
  function picked(list, ids, other, en) { var out = ids.map(function (id) { return en ? enName(list, id) : name(list, id); }); if (other && other.trim()) out.push(other.trim()); return out; }

  /* ------------------------------------------------------------ the prompt */
  function prompt(b) {
    var s = subj(b.subject), lang = qlang(b), N = total(b), d = (DIFF.filter(function (x) { return x[0] === b.diff; })[0] || DIFF[1])[2];
    var lvName = enName(LEVELS, b.level), goal = b.goal === "other" ? b.goalOther : goalName(b.goal, true);
    var lines = [];
    lines.push("You are writing ORIGINAL test material for DeepDistrict, a tutoring centre in Thailand. Write everything yourself: do not copy or paraphrase questions, passages or names from real exam papers, school papers or books, and do not use exam logos or trademarks.");
    lines.push("", "MAKE ONE TEST:");
    lines.push("- Subject: " + s[2][0] + " (" + s[2][1] + ")");
    lines.push("- Level: " + lvName + (b.track && b.track !== "regular" ? " · track: " + enName(TRACKS, b.track) : ""));
    lines.push("- Purpose / exam: " + (goal || "practice"));
    if (b.school.trim()) lines.push("- Target school: " + b.school.trim() + " — model the general style and level only; never claim it is the school's official format and never reproduce its papers.");
    if (b.title.trim()) lines.push("- Title: " + b.title.trim());
    lines.push("- Total: " + N + " questions in " + (+b.minutes || 60) + " minutes.");
    var tl = topicLabels(b, true);
    lines.push("- Content (cover each at least once, spread evenly): " + (tl.length ? tl.join("; ") : "the usual content for this level and purpose"));
    var ms = picked(MEASURE, b.measure, b.measureOther, true);
    if (ms.length) lines.push("- What to measure (spread questions across these thinking levels): " + ms.join("; "));
    var qs = picked(QSTYLE, b.qstyle, b.qstyleOther, true);
    if (qs.length) lines.push("- Question styles to use: " + qs.join("; "));
    lines.push("- Difficulty: easy " + d[0] + "%, medium " + d[1] + "%, hard " + d[2] + '% — tag each item "difficulty": "e" | "m" | "h" and order easy → hard within each part.');
    lines.push("- Language of the questions: " + { en: "English", th: "Thai", both: "Thai, with key terms also in English" }[lang] + '. Tag each item "lang": "' + (lang === "en" ? "en" : "th") + '".');
    lines.push("- Explanations: " + { both: 'English ("en") and Thai ("th")', th: 'Thai ("th"), key terms also in English', en: 'English ("en") only, simple wording' }[b.expl] + ".");
    if (b.note.trim()) lines.push("- Teacher's note: " + b.note.trim());
    if (b.formatOther.trim()) lines.push("- Also: " + b.formatOther.trim());

    var parts = FORMATS.filter(function (f) { return +b.formats[f[0]] > 0; });
    lines.push("", "PARTS — one section per part, in this order; every item names its \"section\":");
    parts.forEach(function (f, i) { lines.push((i + 1) + '. section "p' + (i + 1) + '" — ' + f[1][0] + ": " + b.formats[f[0]] + " question(s)."); });
    lines.push("Sections in the pack: " + JSON.stringify(parts.map(function (f, i) { return { id: "p" + (i + 1), title: { en: f[1][0], th: f[1][1] } }; })));

    lines.push("", "HOW EACH PART IS WRITTEN (the format DeepDistrict reads):");
    var tf = lang === "en" ? '"True", "False", "Not Given"' : '"ถูก", "ผิด", "ไม่ระบุ / ข้อมูลไม่เพียงพอ"';
    var rule = {
      mcq4: '- Multiple choice, 4 options: "choices": [4 different options], "answer": index of the correct one (0 = first).',
      mcq5: '- Multiple choice, 5 options: "choices": [5 different options], "answer": index (0 = first).',
      tf: '- True / False / Not given: a statement (often about a passage); "choices": [' + tf + '], "answer": index.',
      fill: '- Fill in: "type": "fill", "accept": ["the answer", "other accepted forms"], optional "unit" (e.g. "cm"). Answers are short: one word or one number.',
      match: '- Matching: write each pair as ONE multiple-choice question ("Which … matches …?") with 4 options, "choices" and "answer" as above.',
      order: '- Ordering: list the jumbled parts in the stem as (1) (2) (3) (4); the 4 options are different orders, e.g. "2-4-1-3"; "answer": index.',
      short: '- Short written answer: "type": "written", "answerFormat": "short", "marks": 1–5, "model": {"en", "th"} (a full model answer), "rubric": {"en", "th"} (how marks are given).',
      calc: '- Show working: "type": "written", "answerFormat": "calc", "marks": 2–10, "model": worked solution step by step, "rubric": marks per step.',
      essay: '- Essay: "type": "written", "answerFormat": "essay", "marks": 5–20, "model": a model answer, "rubric": criteria and marks.'
    };
    parts.forEach(function (f) { lines.push(rule[f[0]]); });
    lines.push('Every item: {"section": "<part id>", "subject": "' + s[1] + '", "difficulty": "e" | "m" | "h", "lang": "' + (lang === "en" ? "en" : "th") + '", "passage": "optional text the question uses", "stem": "the question", ' +
      '"topic": {"en", "th"} (the content point), "skill": {"en", "th"} (what it measures), "explanation": {"en", "th"} (why the answer is right — name choices by their words, never by letter: options are shuffled)' +
      (b.extras.indexOf("theory") !== -1 ? ', "theory": {"en", "th"} (the rule or idea in 1–3 sentences)' : "") +
      (b.extras.indexOf("wrong") !== -1 ? ', "wrongWhy": ["why option 1 is wrong", …] (one per option, "" for the correct one)' : "") +
      (b.extras.indexOf("translate") !== -1 && lang !== "th" ? ', "translation": {"stem": "Thai", "passage": "Thai (if any)", "choices": ["Thai", …]}' : "") + "}.");
    lines.push('Maths and science in plain text: x^2, sqrt(x), 3/4, pi, H2O, m/s^2.');
    lines.push('A shared passage, table or chart for several items: "stimuli": [{"id": "s1", "passage": "...", "media": [...]}] and each item says "stimulus": "s1".');
    if (b.extras.indexOf("media") !== -1) {
      lines.push("", "PICTURES, TABLES AND CHARTS — prefer these over pictures; put \"media\": [ ... ] (at most 4) on an item or a stimulus:");
      lines.push('- table: {"type": "table", "caption": "...", "header": ["A", "B"], "rows": [["1", "2"]]}');
      lines.push('- chart: {"type": "chart", "chart": "bar" | "line" | "pie" | "scatter", "title": "...", "labels": ["Mon", "Tue"], "series": [{"name": "...", "values": [3, 5]}], "xAxis": "...", "yAxis": "..."}');
      lines.push('- diagram: {"type": "diagram", "alt": "what it shows", "svg": "<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 300 120\'>…</svg>"} — simple shapes, lines and text only.');
      lines.push('- picture (only when nothing else works): {"type": "image", "file": "q3.png", "alt": "...", "imagePrompt": "a prompt for an image generator"} — the teacher adds the file later.');
    }
    if (b.extras.indexOf("notes") !== -1) lines.push("", 'LESSON NOTES: "notes": {"en", "th"} — a short handout teaching what the test covers. Use "# " headings, "- " bullets, "> " tips and **bold**.');
    lines.push("", "REPLY FORMAT — one JSON object, exactly this shape:");
    lines.push('{"format": "deepdistrict-pack", "version": 1, "exam": "custom", "title": {"en": "...", "th": "..."}, "minutes": ' + (+b.minutes || 60) +
      ', "note": {"en": "short note for teachers", "th": "..."}' + (b.extras.indexOf("notes") !== -1 ? ', "notes": {"en": "...", "th": "..."}' : "") + ', "sections": [...], "stimuli": [...], "items": [...]}');
    lines.push("", "Check before you answer: valid JSON; " + N + " items with the counts per part above; every item has its answer (or model answer and rubric) and explanation; no two items test the same thing in the same way.");
    lines.push("Give the whole JSON as ONE downloadable file named deepdistrict-test.json (JSON only — no text before or after it). If you cannot make files, reply with the JSON only, without a code fence.");
    return lines.join("\n");
  }

  /* ------------------------------------------------------------ the page */
  A.pages.aitest = function (q) {
    if (!A.isStaff()) return A.pages.home(new URLSearchParams());
    return { title: L("Make a test with AI", "สร้างข้อสอบด้วย AI"), html: '<div class="ai-wiz" data-ai></div>', after: function () { mount(document.querySelector("[data-ai]"), +(q && q.get("step")) || 1); } };
  };

  function chips(list, sel, attr, type) {
    return '<div class="ai-chips">' + list.map(function (o) {
      var id = o[0], on = type === "radio" ? sel === id : sel.indexOf(id) !== -1;
      return '<label class="ai-chip"><input type="' + (type || "checkbox") + '" name="' + attr + '" value="' + esc(id) + '"' + (on ? " checked" : "") + "><span>" + esc(T(o[1])) + "</span></label>";
    }).join("") + "</div>";
  }
  function card(n, title, hint, body, req) {
    return '<section class="ai-card"><h3><span class="ai-n">' + n + "</span>" + esc(title) + (req ? ' <small class="ai-req">' + esc(L("required", "ต้องเลือก")) + "</small>" : "") + "</h3>" +
      (hint ? '<p class="muted ai-hint">' + esc(hint) + "</p>" : "") + body + "</section>";
  }
  function other(attr, v, ph) { return '<input type="text" class="ai-other" data-f="' + attr + '" value="' + esc(v || "") + '" placeholder="' + esc(ph || L("Other — type your own", "อื่น ๆ — พิมพ์เอง")) + '">'; }

  function mount(root, step) {
    var b = load(), ctl = null;
    step = Math.max(1, Math.min(3, step || 1));

    function draw() {
      root.innerHTML =
        '<ol class="ai-steps">' + [[1, L("Choose", "เลือกสิ่งที่ต้องการ")], [2, L("Summary & copy to Claude", "สรุป แล้วคัดลอกไปสร้างใน Claude")], [3, L("Import the file", "นำไฟล์เข้าระบบ")]].map(function (s) {
          return '<li><button type="button" class="ai-step' + (s[0] === step ? " is-on" : s[0] < step ? " is-done" : "") + '" data-go="' + s[0] + '"' + (s[0] === step ? ' aria-current="step"' : "") + '><span class="ai-n">' + (s[0] < step ? "✓" : s[0]) + "</span>" + esc(s[1]) + "</button></li>";
        }).join("") + "</ol>" +
        '<div class="ai-body" data-body></div>';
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
    function ok() {
      if (b.advanced && ctl) return true;
      var miss = [];
      if (!b.subject) miss.push(L("subject", "วิชา"));
      if (!b.level) miss.push(L("level", "ระดับชั้น"));
      if (!total(b)) miss.push(L("at least one answer format with a number of questions", "รูปแบบคำตอบอย่างน้อย 1 แบบ พร้อมจำนวนข้อ"));
      if (miss.length) { A.toast(L("Please choose: ", "กรุณาเลือก: ") + miss.join(", "), "err"); return false; }
      return true;
    }

    /* ---- step 1 */
    function drawChoose(body) {
      var bd = band(b.level), tl = b.subject ? topicsFor(b.subject, bd) : [];
      body.innerHTML =
        '<div class="ai-cols"><div class="ai-main">' +
        '<p class="ai-intro">' + esc(L("Pick from each menu (or type your own). Only subject, level and answer format are required — the rest has sensible defaults. Your choices are kept in this browser.", "เลือกจากแต่ละเมนู (หรือพิมพ์เอง) ต้องเลือกแค่ วิชา ระดับชั้น และรูปแบบคำตอบ ที่เหลือมีค่าเริ่มต้นให้แล้ว ระบบจำสิ่งที่เลือกไว้ในเบราว์เซอร์นี้")) + "</p>" +
        card(1, L("Subject", "วิชา"), "", chips(SUBJECTS.map(function (s) { return [s[0], s[2]]; }), b.subject, "subject", "radio"), true) +
        card(2, L("Level", "ระดับชั้น"), "", chips(LEVELS, b.level, "level", "radio"), true) +
        card(3, L("Content", "เนื้อหา"), b.subject ? L("Tick the points to test — or leave empty for the usual content of this level.", "ติ๊กเนื้อหาที่ต้องการวัด — หรือไม่ติ๊กเลยเพื่อใช้เนื้อหาตามปกติของระดับชั้น") : L("Choose a subject first.", "เลือกวิชาก่อน"),
          (tl.length ? '<div class="ai-chips">' + tl.map(function (t, i) { return '<label class="ai-chip"><input type="checkbox" name="topics" value="' + i + '"' + (b.topics.indexOf(i) !== -1 ? " checked" : "") + "><span>" + esc(T(t)) + "</span></label>"; }).join("") + "</div>" : "") +
          other("topicsOther", b.topicsOther, L("Other content, e.g. chapter 3 of the school book, present perfect vs past simple", "เนื้อหาอื่น เช่น บทที่ 3 ในหนังสือเรียน, present perfect เทียบ past simple"))) +
        card(4, L("What to measure", "วิธีการวัด / สิ่งที่ต้องการวัด"), L("Thinking levels and skills the questions should check.", "ระดับการคิดและทักษะที่โจทย์ต้องวัด"), chips(MEASURE, b.measure, "measure") + other("measureOther", b.measureOther)) +
        card(5, L("Question style", "รูปแบบโจทย์"), "", chips(QSTYLE, b.qstyle, "qstyle") + other("qstyleOther", b.qstyleOther)) +
        card(6, L("Answer format and how many", "รูปแบบคำตอบ และจำนวนข้อ"), L("Type a number next to each format you want (0 = not used).", "ใส่จำนวนข้อหน้ารูปแบบที่ต้องการ (0 = ไม่ใช้)"),
          '<div class="ai-formats">' + FORMATS.map(function (f) {
            return '<label class="ai-fmt' + (+b.formats[f[0]] > 0 ? " is-on" : "") + '"><input type="number" min="0" max="200" inputmode="numeric" data-fmt="' + f[0] + '" value="' + (+b.formats[f[0]] || 0) + '"><span>' + esc(T(f[1])) + "</span></label>";
          }).join("") + '</div><p class="ai-total" data-total></p>' + other("formatOther", b.formatOther, L("Anything else about the answers (optional)", "อื่น ๆ เกี่ยวกับรูปแบบคำตอบ (ไม่บังคับ)")), true) +
        card(7, L("Difficulty (easy / medium / hard %)", "ความยาก (ง่าย / กลาง / ยาก %)"), "", chips(DIFF, b.diff, "diff", "radio")) +
        card(8, L("Purpose, school and track", "จุดประสงค์ โรงเรียน และสายการเรียน"), "",
          '<div class="ai-grid"><label>' + esc(L("Purpose / exam", "จุดประสงค์ / ข้อสอบ")) + '<select data-f="goal">' + GOALS.map(function (g) {
            return '<optgroup label="' + esc(T(g[0])) + '">' + g[1].map(function (o) { return '<option value="' + o[0] + '"' + (b.goal === o[0] ? " selected" : "") + ">" + esc(T(o[1])) + "</option>"; }).join("") + "</optgroup>";
          }).join("") + '<option value="other"' + (b.goal === "other" ? " selected" : "") + ">" + esc(L("Other (type below)", "อื่น ๆ (พิมพ์ด้านล่าง)")) + "</option></select></label>" +
          "<label>" + esc(L("Target school (optional)", "โรงเรียนเป้าหมาย (ไม่บังคับ)")) + '<input type="text" list="ai-schools" data-f="school" value="' + esc(b.school) + '" placeholder="' + esc(L("e.g. Suankularb", "เช่น สวนกุหลาบวิทยาลัย")) + '"><datalist id="ai-schools">' +
          SCHOOLS.map(function (s) { return '<option value="' + esc(s) + '">'; }).join("") + "</datalist></label>" +
          "<label>" + esc(L("Track / room", "สาย / ห้องเรียน")) + '<select data-f="track">' + TRACKS.map(function (o) { return '<option value="' + o[0] + '"' + (b.track === o[0] ? " selected" : "") + ">" + esc(T(o[1])) + "</option>"; }).join("") + "</select></label></div>" +
          '<input type="text" class="ai-other" data-f="goalOther" value="' + esc(b.goalOther) + '" placeholder="' + esc(L("Other purpose / exam, e.g. Samsen M.4 robotics room, Kosen", "จุดประสงค์ / ข้อสอบอื่น เช่น สามเสน ม.4 ห้องหุ่นยนต์, KOSEN")) + '"' + (b.goal === "other" ? "" : " hidden") + ">") +
        card(9, L("Time, title and languages", "เวลา ชื่อชุด และภาษา"), "",
          '<div class="ai-grid"><label>' + esc(L("Minutes", "เวลา (นาที)")) + '<input type="number" min="5" max="300" data-f="minutes" value="' + esc(b.minutes) + '"></label>' +
          "<label>" + esc(L("Title (optional)", "ชื่อชุดข้อสอบ (ไม่บังคับ)")) + '<input type="text" data-f="title" value="' + esc(b.title) + '"></label>' +
          "<label>" + esc(L("Language of the questions", "ภาษาของโจทย์")) + '<select data-f="qlang">' + QLANG.map(function (o) { return '<option value="' + o[0] + '"' + (b.qlang === o[0] ? " selected" : "") + ">" + esc(T(o[1])) + "</option>"; }).join("") + "</select></label>" +
          "<label>" + esc(L("Language of the explanations", "ภาษาของคำอธิบายเฉลย")) + '<select data-f="expl">' + EXPL.map(function (o) { return '<option value="' + o[0] + '"' + (b.expl === o[0] ? " selected" : "") + ">" + esc(T(o[1])) + "</option>"; }).join("") + "</select></label></div>") +
        card(10, L("Extras", "สิ่งที่ให้มาด้วย"), L("Every question always comes with its answer and an explanation.", "ทุกข้อมีเฉลยและคำอธิบายเสมอ"), chips(EXTRAS, b.extras, "extras") +
          '<textarea class="ai-other" rows="2" data-f="note" placeholder="' + esc(L("Note to the AI (optional), e.g. use Thai names and places, avoid trick questions", "ข้อความถึง AI (ไม่บังคับ) เช่น ใช้ชื่อคนและสถานที่ไทย ไม่เอาโจทย์หลอก")) + '">' + esc(b.note) + "</textarea>") +
        '<details class="ai-adv"' + (b.advanced ? " open" : "") + '><summary>' + esc(L("Advanced: the detailed exam-guide builder (English, Maths, Physics — school styles, CEFR, parts)", "ขั้นสูง: ตัวออกแบบละเอียดตามคู่มือข้อสอบ (อังกฤษ คณิต ฟิสิกส์ — สไตล์โรงเรียน CEFR ตอนต่าง ๆ)")) + "</summary>" +
          '<label class="mf-check"><input type="checkbox" data-adv' + (b.advanced ? " checked" : "") + "> <span>" + esc(L("Use the detailed builder for the prompt instead of the menus above", "ใช้ตัวออกแบบละเอียดสร้างคำสั่งแทนเมนูด้านบน")) + '</span></label><div data-bp></div></details>' +
        '</div><aside class="ai-live" data-live aria-live="polite"></aside></div>' +
        '<div class="ai-nav ai-nav--sticky"><span class="ai-nav__info" data-navinfo></span><span class="spacer"></span><button type="button" class="btn btn--primary btn--lg" data-next>' + esc(L("Next: see the summary →", "ถัดไป: ดูสรุป →")) + "</button></div>";
      bindChoose(body);
    }
    function rowsOf() {
      return [
        [L("Subject", "วิชา"), b.subject ? T(subj(b.subject)[2]) : ""],
        [L("Level", "ระดับชั้น"), b.level ? name(LEVELS, b.level) + (b.track !== "regular" ? " · " + name(TRACKS, b.track) : "") : ""],
        [L("Purpose / exam", "จุดประสงค์ / ข้อสอบ"), (b.goal === "other" ? b.goalOther : goalName(b.goal)) + (b.school ? " · " + b.school : "")],
        [L("Content", "เนื้อหา"), topicLabels(b).join(" · ") || L("Usual content for this level", "เนื้อหาตามปกติของระดับชั้น")],
        [L("What to measure", "สิ่งที่วัด"), picked(MEASURE, b.measure, b.measureOther).join(" · ") || "—"],
        [L("Question style", "รูปแบบโจทย์"), picked(QSTYLE, b.qstyle, b.qstyleOther).join(" · ") || "—"],
        [L("Answer formats", "รูปแบบคำตอบ"), FORMATS.filter(function (f) { return +b.formats[f[0]] > 0; }).map(function (f) { return T(f[1]) + " " + b.formats[f[0]] + L("", " ข้อ"); }).join(" · ") + (b.formatOther ? " · " + b.formatOther : "")],
        [L("Total", "รวม"), total(b) + L(" questions · ", " ข้อ · ") + (+b.minutes || 60) + L(" minutes", " นาที")],
        [L("Difficulty", "ความยาก"), name(DIFF, b.diff)],
        [L("Languages", "ภาษา"), L("questions: ", "โจทย์: ") + name(QLANG, qlang(b)) + " · " + L("explanations: ", "คำอธิบาย: ") + name(EXPL, b.expl)],
        [L("Extras", "สิ่งที่ให้มาด้วย"), [L("answer + explanation", "เฉลย + คำอธิบาย")].concat(picked(EXTRAS, b.extras)).join(" · ")]
      ].concat(b.title ? [[L("Title", "ชื่อชุด"), b.title]] : []).concat(b.note ? [[L("Note to the AI", "ข้อความถึง AI"), b.note]] : []);
    }
    function drawLive(body) {
      var el = body.querySelector("[data-live]"), info = body.querySelector("[data-navinfo]");
      var miss = [];
      if (!b.subject) miss.push(L("subject", "วิชา"));
      if (!b.level) miss.push(L("level", "ระดับชั้น"));
      if (!total(b)) miss.push(L("answer format", "รูปแบบคำตอบ"));
      if (el) el.innerHTML = '<h3>' + esc(L("Your choices", "สิ่งที่เลือก")) + "</h3><dl>" + rowsOf().map(function (r) {
        return "<dt>" + esc(r[0]) + "</dt><dd" + (r[1] ? "" : ' class="ai-miss"') + ">" + esc(r[1] || L("not chosen yet", "ยังไม่ได้เลือก")) + "</dd>";
      }).join("") + "</dl>" + (b.advanced ? '<p class="ai-note">' + esc(L("The detailed builder below will write the prompt.", "ตัวออกแบบละเอียดด้านล่างจะเป็นตัวสร้างคำสั่ง")) + "</p>" : "");
      if (info) info.textContent = miss.length ? L("Still to choose: ", "ยังต้องเลือก: ") + miss.join(", ") : "✓ " + L("Ready — ", "พร้อมแล้ว — ") + total(b) + L(" questions", " ข้อ");
    }
    function drawTotal(body) {
      drawLive(body);
      var t = total(b), el = body.querySelector("[data-total]");
      if (el) el.innerHTML = esc(L("Total: ", "รวม: ")) + "<b>" + t + "</b> " + esc(L("questions", "ข้อ")) + (t ? "" : ' <span class="ai-req">' + esc(L("— type a number next to at least one format", "— ใส่จำนวนข้อหน้ารูปแบบอย่างน้อย 1 แบบ")) + "</span>");
    }
    function bindChoose(body) {
      drawTotal(body);
      body.addEventListener("change", function (e) {
        var x = e.target, n = x.name;
        if (n === "subject") { b.subject = x.value; b.topics = []; save(b); drawChoose(body); return; }
        if (n === "level") { var was = band(b.level); b.level = x.value; if (band(b.level) !== was) b.topics = []; save(b); drawChoose(body); return; }
        if (n === "diff") b.diff = x.value;
        if (n === "topics" || n === "measure" || n === "qstyle" || n === "extras") {
          b[n] = Array.prototype.map.call(body.querySelectorAll('input[name="' + n + '"]:checked'), function (i) { return n === "topics" ? +i.value : i.value; });
        }
        if (x.hasAttribute("data-adv")) { b.advanced = x.checked; if (b.advanced) mountBp(body); }
        if (x.getAttribute("data-f") === "goal") { b.goal = x.value; body.querySelector('[data-f="goalOther"]').hidden = x.value !== "other"; }
        if (x.tagName === "SELECT" && x.getAttribute("data-f")) b[x.getAttribute("data-f")] = x.value;
        save(b); drawLive(body);
      });
      body.addEventListener("input", function (e) {
        var x = e.target, f = x.getAttribute("data-f");
        if (x.hasAttribute("data-fmt")) {
          var v = Math.max(0, Math.min(200, parseInt(x.value, 10) || 0));
          if (v) b.formats[x.getAttribute("data-fmt")] = v; else delete b.formats[x.getAttribute("data-fmt")];
          x.closest(".ai-fmt").classList.toggle("is-on", v > 0);
          drawTotal(body);
        } else if (f) b[f] = f === "minutes" ? (+x.value || 0) : x.value;
        save(b); drawLive(body);
      });
      body.querySelector("[data-next]").addEventListener("click", function () { go(2); });
      var adv = body.querySelector(".ai-adv");
      adv.addEventListener("toggle", function () { if (adv.open) mountBp(body); });
      if (b.advanced || adv.open) mountBp(body);
    }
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
            esc(L("Claude makes a file deepdistrict-test.json — download it.", "Claude จะสร้างไฟล์ deepdistrict-test.json — กดดาวน์โหลดไฟล์")) + "</li><li>" +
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
      return [[L("Built with", "สร้างด้วย"), L("the detailed exam-guide builder", "ตัวออกแบบละเอียดตามคู่มือข้อสอบ")], [L("Subject", "วิชา"), x.subject || ""], [L("Exam", "ข้อสอบ"), x.exam + (x.school ? " · " + x.school : "")],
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
            '<p class="btnrow"><a class="btn btn--primary" href="#/sets">' + esc(L("Open Question sets", "เปิดหน้าชุดข้อสอบ")) + '</a><button type="button" class="btn" data-again>' + esc(L("Make another test", "สร้างข้อสอบชุดใหม่")) + "</button></p></section>";
          body.querySelector("[data-again]").addEventListener("click", function () { go(1); });
        }
      });
    }
    draw();
  }

  A.aiTestPrompt = prompt;     // for checks
  A.aiTestBlank = blank;
})();
