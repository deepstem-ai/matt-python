/* ==========================================================================
   DeepDistrict.si — shared header, menu drawer and footer (bilingual)
   Each page sets <body data-base="">  (root) or  <body data-base="../">.
   ========================================================================== */
(function () {
  "use strict";

  var ORG = "DeepDistrict.si";
  var LEGAL = "บริษัท ไอแมทธิโอ จำกัด", LEGAL_EN = "iMatthio Co., Ltd.";          // the registered company that operates DeepDistrict.si
  var EMAIL = "info@deepdistrict.si";
  var FOUNDED = 2026;

  // Top menu: similar pages are grouped under one item (opens on hover, click or keyboard).
  // Top menu: the two tracks first, then all courses and about (short on purpose — easy to scan on any screen)
  var NAV = [
    { en: "AI · STEM · Innovation", th: "AI · STEM · นวัตกรรม", full: ["AI · Coding · STEM · Research & Innovation", "AI · โค้ด · STEM · วิจัยและนวัตกรรม"], key: "stem", cls: "nav-trk nav-trk--stem", wide: true, children: [
      { href: "pages/programs.html?main=stem#catalog", icon: "code", en: "Coding & apps", th: "เขียนโค้ดและสร้างแอป", desc: ["Scratch, Python, web, iPhone apps", "Scratch, Python, เว็บ, แอป iPhone"] },
      { href: "pages/programs.html?group=ai#catalog", icon: "spark", en: "AI & data", th: "AI และข้อมูล", desc: ["Machine learning, LLMs, AI agents", "Machine Learning, LLM, AI Agent"] },
      { href: "pages/stem.html", icon: "robot", en: "STEM & robotics · ages 10+", th: "STEM และหุ่นยนต์ · 10 ขวบขึ้นไป", desc: ["Hands-on projects and competitions", "ลงมือทำโครงงานและแข่งขัน"] },
      { href: "pages/innovation.html", icon: "rocket", en: "Innovation projects", th: "โครงงานนวัตกรรม", desc: ["Build it, pitch it, enter it", "สร้าง นำเสนอ และส่งประกวด"] },
      { href: "pages/research.html", icon: "microscope", en: "Research & publishing", th: "วิจัยและตีพิมพ์", desc: ["From question to paper", "จากคำถามสู่บทความวิจัย"] },
      { href: "pages/si.html", icon: "network", en: "What is SI?", th: "SI คืออะไร", desc: ["Where AI is heading next", "ก้าวต่อไปของ AI"] }
    ] },
    { en: "Test Prep", th: "ติวสอบ", full: ["Standardized Test & Admissions Prep", "ติวข้อสอบมาตรฐานและสอบเข้า"], key: "prep", cls: "nav-trk nav-trk--prep", wide: true, children: [
      { href: "pages/tests.html", icon: "trophy", en: "Free practice tests", th: "ลองทำข้อสอบฟรี", desc: ["Timed, with instant scores", "จับเวลา รู้คะแนนทันที"] },
      { href: "pages/admissions.html#courses", icon: "school", en: "School entrance · M.1 / M.4", th: "สอบเข้า ม.1 / ม.4", desc: ["GATE, EPLUS+, gifted programmes", "GATE, EPLUS+, ห้องเรียนพิเศษ"] },
      { href: "pages/admissions.html#tests", icon: "globe", en: "SAT · IELTS · TOEFL", th: "SAT · IELTS · TOEFL", desc: ["International test scores", "คะแนนสอบระดับนานาชาติ"] },
      { href: "pages/admissions.html", icon: "academy", en: "University admissions", th: "สอบเข้ามหาวิทยาลัย", desc: ["TCAS, TBAT, CU-AAT, A-Level", "TCAS, TBAT, CU-AAT, A-Level"] },
      { href: "pages/admissions.html#exams", icon: "chart", en: "Maths & science olympiads", th: "แข่งขันคณิตและวิทยาศาสตร์", desc: ["POSN, COMPAS, HKICO", "สอวน., COMPAS, HKICO"] },
      { href: "pages/admissions.html#portfolio", icon: "pen", en: "Portfolio", th: "พอร์ตโฟลิโอ", desc: ["TCAS round 1 and abroad", "TCAS รอบ 1 และต่างประเทศ"] }
    ] },
    { href: "pages/programs.html", en: "All courses", th: "คอร์สทั้งหมด", cls: "nav-all" },
    { en: "About", th: "เกี่ยวกับเรา", key: "about", children: [
      { href: "pages/about.html", icon: "users", en: "About us", th: "เกี่ยวกับเรา" },
      { href: "index.html#journey", icon: "rocket", en: "How it works", th: "ขั้นตอนการเรียน" },
      { href: "pages/blog.html", icon: "book", en: "Articles & news", th: "บทความและข่าวสาร" },
      { href: "pages/partners.html", icon: "building", en: "Partners", th: "พันธมิตร" },
      { href: "pages/contact.html", icon: "mail", en: "Contact", th: "ติดต่อเรา" },
      { href: "pages/verify.html", icon: "shield", en: "Verify a document", th: "ตรวจสอบเอกสาร" }
    ] }
  ];


  /* r77.015: social links (Facebook, Instagram, TikTok) — set in the back office; each icon shows once it has a link */
  var SOCIAL = [
    ["facebook", "Facebook", '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8v3h2.6V21h2.9Z"/></svg>'],
    ["instagram", "Instagram", '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none"/></svg>'],
    ["tiktok", "TikTok", '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.6 3c.3 2.2 1.6 3.6 3.9 3.8v2.6c-1.4.1-2.6-.3-3.9-1.1v5.6c0 3.6-2.6 6.1-6 6.1-3.3 0-5.8-2.6-5.6-5.9.2-3 2.9-5.4 6.2-5v2.8c-.4-.1-.8-.2-1.2-.1-1.4.2-2.3 1.2-2.2 2.5.1 1.3 1.1 2.2 2.5 2.1 1.3-.1 2.2-1.1 2.2-2.5V3h4.1Z"/></svg>']];
  function socialRow(cls) {
    return '<div class="social ' + (cls || "") + '" data-social hidden>' + SOCIAL.map(function (x) {
      return '<a class="social__a" data-social-net="' + x[0] + '" href="#" target="_blank" rel="noopener" aria-label="' + x[1] + '" title="' + x[1] + '" hidden>' + x[2] + "</a>";
    }).join("") + "</div>";
  }

  var COLS = [         // r77.015: four short columns instead of one long one
    { en: "Courses", th: "คอร์สเรียน", links: [
      { href: "pages/programs.html?main=stem#catalog", en: "AI · Coding · STEM", th: "AI · โค้ด · STEM" },
      { href: "pages/programs.html?main=prep#catalog", en: "Test & admissions prep", th: "ติวสอบและสอบเข้า" },
      { href: "pages/stem.html", en: "Youth STEM", th: "STEM เยาวชน" },
      { href: "pages/programs.html#planner", en: "Plan my path", th: "ออกแบบเส้นทางเรียน" },
      { href: "pages/programs.html#catalog", en: "All courses", th: "รายวิชาทั้งหมด" }
    ] },
    { en: "Tests & Admissions", th: "สอบและยื่นมหาวิทยาลัย", links: [
      { href: "pages/admissions.html", en: "IELTS · SAT · TBAT · CU-AAT", th: "IELTS · SAT · TBAT · CU-AAT" },
      { href: "pages/admissions.html#exams", en: "COMPAS · HKICO · POSN", th: "COMPAS · HKICO · สอวน." },
      { href: "pages/admissions.html#portfolio", en: "Admissions portfolio", th: "พอร์ตยื่นมหาวิทยาลัย" },
      { href: "pages/tests.html", en: "Free practice tests", th: "ลองทำข้อสอบฟรี" },
      { href: "pages/admissions.html#online-tests", en: "Online SAT & IELTS practice", th: "ฝึก SAT และ IELTS ออนไลน์" }
    ] },
    { en: "SI & Research", th: "SI และวิจัย", links: [
      { href: "pages/si.html", en: "What is SI?", th: "SI คืออะไร" },
      { href: "pages/innovation.html", en: "Innovation Lab", th: "แล็บนวัตกรรม" },
      { href: "pages/research.html#pathway", en: "Research pathway", th: "เส้นทางวิจัย" },
      { href: "pages/research.html#venues", en: "Publish & compete", th: "ตีพิมพ์และแข่งขัน" },
      { href: "pages/blog.html", en: "Articles & news", th: "บทความและข่าวสาร" }
    ] },
    { en: "DeepDistrict", th: "DeepDistrict", links: [
      { href: "pages/about.html", en: "About us", th: "เกี่ยวกับเรา" },
      { href: "pages/partners.html", en: "Partners", th: "พันธมิตร" },
      { href: "pages/contact.html", en: "Contact", th: "ติดต่อเรา" },
      { href: "pages/verify.html", en: "Verify a document", th: "ตรวจสอบเอกสาร" }
    ] }
  ];

  var body = document.body;
  var base = body.getAttribute("data-base") || "";
  var current = body.getAttribute("data-page") || "";

  function bi(en, th) { return '<span lang="en">' + en + '</span><span lang="th">' + th + "</span>"; }

  // LINE Official Account: one setting (assets/js/config.js → contact.lineId, e.g. "@deepdistrict").
  // Empty = the name is not bought yet: buttons say "LINE @ · coming soon" and lead to the contact page.
  var LINE_ID = String(((window.DD_CONFIG || {}).contact || {}).lineId || "").trim();
  var LINE_URL = String(((window.DD_CONFIG || {}).contact || {}).lineUrl || "").trim();
  if (!/^https:\/\/(lin\.ee|line\.me)\//.test(LINE_URL)) LINE_URL = "";
  var LINE_ICO = '<svg class="line-ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3C6.5 3 2 6.6 2 11c0 3.9 3.5 7.2 8.3 7.9.3.1.8.2.9.5.1.3.1.7 0 1l-.1.9c0 .3-.2 1 .9.5 1.1-.5 5.9-3.5 8-5.9C21.4 14.3 22 12.7 22 11c0-4.4-4.5-8-10-8Z"/></svg>';
  function lineHref() { return LINE_URL || (LINE_ID ? "https://line.me/R/ti/p/" + encodeURIComponent(LINE_ID) : base + "pages/contact.html#line"); }
  function lineLabel() { return LINE_ID ? bi("Chat on LINE " + LINE_ID, "แชท LINE " + LINE_ID) : LINE_URL ? bi("Chat with us on LINE", "แชทกับเราทาง LINE") : bi("LINE @ · coming soon", "LINE @ · เร็ว ๆ นี้"); }
  function lineBtn(cls) {
    return '<a class="btn btn--line ' + (cls || "") + '" href="' + lineHref() + '"' + (LINE_ID || LINE_URL ? ' target="_blank" rel="noopener"' : "") + ">" + LINE_ICO + lineLabel() + "</a>";
  }
  window.DD_LINE = { id: LINE_ID, url: LINE_URL, href: lineHref, button: lineBtn };
  function link(item, cls) {
    var name = item.href.replace("pages/", "").replace(/\.html.*$/, "");
    var aria = name === current && item.href.indexOf("#") === -1 ? ' aria-current="page"' : "";
    var c = [cls, item.cls].filter(Boolean).join(" ");
    return '<a href="' + base + item.href + '"' + aria + (c ? ' class="' + c + '"' : "") + ">" + bi(item.en, item.th) + "</a>";
  }
  function navItem(n) {
    if (!n.children) return link(n);
    var on = n.children.some(function (c) { return c.href.replace("pages/", "").replace(/\.html.*$/, "") === current; });
    return '<div class="nav-menu' + (n.cls ? " " + n.cls : "") + (n.wide ? " nav-menu--wide" : "") + (on ? " is-current" : "") + '"><button type="button" class="nav-menu__btn" aria-expanded="false" aria-haspopup="true">' + bi(n.en, n.th) +
      ' <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><div class="nav-menu__panel" role="menu">' + (n.full ? '<p class="nav-full">' + bi(n.full[0], n.full[1]) + "</p>" : "") +
      n.children.map(function (c) { return '<a role="menuitem" href="' + base + c.href + '">' + (c.icon ? '<i class="nav-ico">' + ico(c.icon) + "</i>" : "") + '<span class="nav-txt"><b>' + bi(c.en, c.th) + "</b>" + (c.desc ? "<small>" + bi(c.desc[0], c.desc[1]) + "</small>" : "") + "</span></a>"; }).join("") + "</div></div>";
  }
  function ico(name) { return '<img src="' + base + "assets/images/icons/" + name + '.svg" alt="">'; }
  var ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var SUN = '<svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var MOON = '<svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>';
  var AUTO = '<svg class="i-auto" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg>';

  var USER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>';
  var header =
    '<a class="skip-link" href="#main">' + bi("Skip to content", "ข้ามไปยังเนื้อหา") + "</a>" +
    '<div class="scroll-progress" aria-hidden="true"></div>' +
    '<header class="site-header" id="site-header">' +
    '  <div class="container">' +
    '    <a class="brand" href="' + base + 'index.html" aria-label="' + ORG + '">' +
    '      <img class="brand__on-dark" src="' + base + 'assets/images/brand/logo-horizontal-white.png?v=601" alt="DeepDistrict" width="303" height="36">' +
    '      <img class="brand__on-light" src="' + base + 'assets/images/brand/logo-horizontal.png?v=601" alt="" width="303" height="36">' +
    "    </a>" +
    '    <nav class="nav-primary" aria-label="Primary">' + NAV.map(navItem).join("") + "</nav>" +
    '    <div class="header-actions">' +
    '      <button class="icon-btn find-btn" type="button" data-find aria-label="Search / ค้นหา" title="Search · ค้นหา  ( / )"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg></button>' +
    '      <details class="hdr-theme"><summary class="icon-btn" aria-label="Theme / ธีม" title="Theme · ธีม"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-.5-.2-.8-.4-1.1-.3-.3-.4-.6-.4-1 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5C21 6.4 17 3 12 3Z"/><circle cx="7.5" cy="11" r="1.2" fill="currentColor"/><circle cx="10" cy="7" r="1.2" fill="currentColor"/><circle cx="14.5" cy="7" r="1.2" fill="currentColor"/></svg></summary>' +
    '        <div class="pal-pop" role="dialog" aria-label="Theme / ธีม">' + themeBox(true) + "</div></details>" +
    '      <div class="lang-switch" role="group" aria-label="Language / ภาษา">' +
    '        <button type="button" data-set-lang="th" aria-pressed="false" title="ภาษาไทย">TH</button>' +
    '        <button type="button" data-set-lang="en" aria-pressed="false" title="English">EN</button>' +
    "      </div>" +
    '      <a class="btn btn--sm header-signin" href="' + base + 'admin/index.html" rel="nofollow noopener" target="_blank" title="Students, parents, teachers and admin / นักเรียน ผู้ปกครอง ครู และผู้ดูแลระบบ">' + USER + '<span class="header-signin__txt">' + bi("Sign in", "เข้าสู่ระบบ") + "</span></a>" +
    '      <a class="btn btn--primary btn--sm header-cta" data-magnetic href="' + base + 'pages/contact.html">' + bi("Contact us", "ติดต่อเรา") + "</a>" +
    '      <button class="icon-btn menu-toggle" type="button" aria-controls="nav-drawer" aria-expanded="false" aria-label="Menu"><span></span></button>' +
    "    </div>" +
    "  </div>" +
    "</header>" +
    '<div class="scrim" data-close-menu></div>' +
    '<nav class="nav-drawer" id="nav-drawer" aria-label="Menu" aria-hidden="true">' +
    // v6.5: compact, colourful, follows light / dark — the two tracks as cards, everything else as small chips
    '<button type="button" class="dr-find" data-find><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>' + bi("Search courses, articles…", "ค้นหาคอร์ส บทความ…") + "</button>" +
    '<a class="dr-cta" href="' + base + 'pages/contact.html">' + bi("Contact us", "ติดต่อเรา") + " " + ARROW + "</a>" +
    '<button type="button" class="dr-install" data-install>📲 ' + bi("Add DeepDistrict to your home screen", "ติดตั้งแอป DeepDistrict บนหน้าจอโฮม") + "</button>" +
    NAV.filter(function (n) { return n.wide; }).map(function (n) {
      return '<section class="dr-trk dr-trk--' + n.key + '"><a class="dr-trk__head" href="' + base + "pages/programs.html?main=" + n.key + '#catalog"><b>' + bi((n.full || [n.en])[0], (n.full || [0, n.th])[1]) + "</b><span>" + bi("All courses", "ดูคอร์สทั้งหมด") + " " + ARROW + "</span></a>" +
        '<div class="dr-grid">' + n.children.map(function (c) { return '<a href="' + base + c.href + '">' + (c.icon ? '<i class="nav-ico">' + ico(c.icon) + "</i>" : "") + "<span>" + bi(c.en, c.th) + "</span></a>"; }).join("") + "</div></section>";
    }).join("") +
    '<div class="dr-chips">' + [{ href: "index.html", en: "Home", th: "หน้าแรก", icon: "rocket" }, { href: "pages/programs.html", en: "All courses", th: "คอร์สทั้งหมด", icon: "book" }]
      .concat(NAV.filter(function (n) { return n.key === "about"; })[0].children)
      .map(function (c) { return '<a href="' + base + c.href + '">' + (c.icon ? ico(c.icon) : "") + bi(c.en, c.th) + "</a>"; }).join("") + "</div>" +
    socialRow("dr-social") +
    '<div class="dr-prefs"><div class="theme-seg dr-theme" role="group" aria-label="Theme">' + themeBtn("auto", AUTO, "System", "ตามระบบ") + themeBtn("light", SUN, "Light", "สว่าง") + themeBtn("dark", MOON, "Dark", "มืด") + "</div>" +
    '<div class="lang-switch dr-lang" role="group" aria-label="Language / ภาษา"><button type="button" data-set-lang="en" aria-pressed="false">EN</button><button type="button" data-set-lang="th" aria-pressed="false">TH</button></div></div>' +
    '<p class="dr-pal-h">' + bi("Style", "สไตล์") + "</p>" + lookPick() + '<p class="dr-pal-h">' + bi("Colours", "ชุดสี") + "</p>" + palPick() +
    '<a class="dr-signin" href="' + base + 'admin/index.html" rel="nofollow noopener" target="_blank">' + USER + bi("Sign in — students, parents, teachers", "เข้าสู่ระบบ — นักเรียน ผู้ปกครอง ครู") + "</a>" +
    '<p class="dr-foot"><a href="mailto:' + EMAIL + '">' + EMAIL + "</a> · " + bi("Bangkok, Thailand", "กรุงเทพฯ") + "</p>" +
    "</nav>";

  var year = new Date().getFullYear();
  var years = year > FOUNDED ? FOUNDED + "–" + year : String(FOUNDED);

  var VERSION = (window.DD_PREFS && window.DD_PREFS.SITE_VERSION) || "";
  function row(icon, html) { return '<li>' + ico(icon) + "<span>" + html + "</span></li>"; }
  /* r77.017: design themes — the shape of the whole site (type, corners, borders, shadows); colours stay with the palette */
  function lookPick() {
    var LOOKS = [["original", "Original", "แบบเดิม"], ["clean", "Clean", "เรียบง่าย"], ["soft", "Soft", "นุ่มนวล"], ["bold", "Bold", "จัดจ้าน"], ["glass", "Glass", "กระจกใส"], ["editorial", "Editorial", "นิตยสาร"]];
    return '<ul class="look-pick" role="group" aria-label="Style / สไตล์">' + LOOKS.map(function (l) {
      return '<li><button type="button" data-look="' + l[0] + '" aria-pressed="false"><span class="look-sw look-sw--' + l[0] + '"><i></i><b></b></span>' + bi(l[1], l[2]) + "</button></li>";
    }).join("") + "</ul>";
  }
  function modeRow() {
    function b(v, svg, en, th) { return '<button type="button" data-theme-set="' + v + '" aria-pressed="false">' + svg + bi(en, th) + "</button>"; }
    return '<p class="pal-h">' + bi("Mode", "โหมด") + '</p><div class="mode-pick" role="group">' + b("auto", AUTO, "System", "ตามระบบ") + b("light", SUN, "Light", "สว่าง") + b("dark", MOON, "Dark", "มืด") + "</div>";
  }
  function themeBox(mode) {
    return (mode ? modeRow() : "") + '<p class="pal-h">' + bi("Style", "สไตล์") + "</p>" + lookPick() + '<p class="pal-h">' + bi("Colours", "ชุดสี") + "</p>" + palPick();
  }
  /* r77.014: colour palettes; each swatch shows the palette's paper, accent and second accent */
  function palPick() {
    var PALS = [["classic", "Original", "แบบเดิม", "#ffffff", "#3b5bff", "#c8f53c"], ["academic", "Academic", "วิชาการ", "#f8f5ee", "#1e3a6e", "#8c2f39"],
      ["pastel", "Pastel", "พาสเทล", "#fcf9fd", "#6a4fc8", "#f7bdd8"], ["vibrant", "Vibrant", "สดใส", "#fffdf7", "#2343f0", "#ff7a00"],
      ["cool", "Cool", "โทนเย็น", "#f3f6f7", "#0e6f6a", "#2f5fb3"], ["warm", "Warm paper", "กระดาษอุ่น", "#faf6f1", "#a8461f", "#5d6b2f"], ["ai", "AI", "เอไอ", "#0f1235", "#7c4dff", "#22d3ee"], ["genz", "Gen Z", "เจนซี", "#f7f3ff", "#6a3df0", "#d4ff3a"], ["kids", "Kids", "เด็ก", "#fffbea", "#1f6fd6", "#ffc94d"], ["y2k", "Y2K", "วายทูเค", "#eef0f4", "#c2186b", "#5ce6f5"]];
    return '<div class="pal-pick" role="group" aria-label="Colours / สีของเว็บไซต์">' + PALS.map(function (p) {
      return '<button type="button" data-pal="' + p[0] + '" aria-pressed="false"><i><b style="background:' + p[4] + '"></b><b style="background:' + p[3] + '"></b><b style="background:' + p[5] + '"></b></i>' + bi(p[1], p[2]) + "</button>";
    }).join("") + "</div>";
  }
  function themeBtn(v, svg, en, th) { return '<button type="button" data-theme-set="' + v + '" aria-pressed="false" title="' + en + " / " + th + '">' + svg + '<span class="visually-hidden">' + bi(en, th) + "</span></button>"; }

  var footer =
    '<footer class="site-footer">' +
    '  <div class="container">' +
    '    <div class="footer-cta">' +
    "      <div><h2>" + bi("Questions? Talk to us", "มีคำถาม? คุยกับเราได้เลย") + "</h2>" +
    "      <p>" + bi("Free advice on the right course — Zoom, onsite or hybrid.", "ปรึกษาฟรีว่าคอร์สไหนเหมาะ เรียนผ่าน Zoom ที่แล็บ หรือไฮบริด") + "</p></div>" +
    '      <div class="footer-cta__acts">' + lineBtn() + '<a class="btn" href="mailto:' + (((window.DD_CONFIG || {}).contact || {}).email || "info@deepdistrict.si") + '">' + bi("Email us", "อีเมล") + "</a></div>" +
    "    </div>" +
    '    <div class="footer-main">' +
    '      <div class="footer-brand">' +
    '        <img class="on-light" src="' + base + 'assets/images/brand/logo-horizontal.png?v=601" alt="DeepDistrict" width="303" height="36">' +
    '        <img class="on-dark" src="' + base + 'assets/images/brand/logo-horizontal-white.png?v=601" alt="DeepDistrict" width="303" height="36">' +
    "        <p>" + bi("Learning & research lab for STEM, AI and Super Intelligence. Bangkok, Thailand.", "แล็บการเรียนรู้และวิจัยด้าน STEM, AI และ Super Intelligence กรุงเทพฯ") + "</p>" +
    '        <ul class="footer-contact" role="list">' +
    row("mail", '<a href="mailto:' + EMAIL + '">' + EMAIL + "</a>") +
    row("video", bi("Zoom · Onsite · Hybrid · Bangkok", "Zoom · ที่แล็บ · ไฮบริด · กรุงเทพฯ")) +
    "        </ul>" + socialRow("footer-social") +
    "      </div>" +
    '      <nav class="footer-cols" aria-label="Footer">' +
    COLS.map(function (col) {
      return '<details class="footer-col" open><summary><h3>' + bi(col.en, col.th) + '</h3></summary><ul role="list">' +
        col.links.map(function (l) { return "<li>" + link(l) + "</li>"; }).join("") + "</ul></details>";
    }).join("") +
    "      </nav>" +
    "    </div>" +
    '    <div class="footer-bar">' +
    '      <button type="button" class="footer-install" data-install>' + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M12 7.5v7M9 11.5l3 3 3-3"/></svg>' + bi("Install the app", "ติดตั้งแอป") + "</button>" +
    '      <div class="footer-tools">' +
        '        <button type="button" class="icon-btn to-top" data-to-top aria-label="Back to top"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button>' +
    "      </div>" +
    "    </div>" +
    '    <div class="footer-bottom">' +
    '      <p class="footer-copy">&copy; ' + years + " " + ORG + " · " + bi("Operated by " + LEGAL_EN + " · All rights reserved.", "ดำเนินงานโดย " + LEGAL + " · สงวนลิขสิทธิ์") + (VERSION ? ' <span class="footer-ver">v' + VERSION + "</span>" : "") + "</p>" +
    '      <div class="footer-legal">' +
    '        <a href="' + base + 'pages/legal.html#privacy">' + bi("Privacy (PDPA)", "ความเป็นส่วนตัว (PDPA)") + "</a>" +
    '        <button type="button" data-open-consent>' + bi("Cookies", "คุกกี้") + "</button>" +
    '        <a href="' + base + 'pages/legal.html#terms">' + bi("Terms", "ข้อกำหนด") + "</a>" +
    '        <a href="' + base + 'admin/index.html" rel="nofollow noopener" target="_blank">' + bi("Staff", "เจ้าหน้าที่") + "</a>" +
    "      </div>" +
    "    </div>" +
    '    <details class="footer-tm"><summary>' + bi("Trademarks & independence notice", "เครื่องหมายการค้าและความเป็นอิสระ") + "</summary><p>" + bi(
      "DeepDistrict and its logo are trademarks of " + LEGAL_EN + ", the company that operates DeepDistrict.si. Product and organisation names on this site — including Apple, Swift, Swift Playgrounds, Xcode, iPhone, iPad, Mac; NVIDIA, Jetson, CUDA, TensorRT, DeepStream, Isaac, NIM, NeMo; Raspberry Pi; Arduino; Claude and Claude Code (Anthropic); Codex and ChatGPT (OpenAI); Cursor (Anysphere); GitHub and GitHub Copilot (GitHub/Microsoft); Git; React (Meta); Next.js (Vercel); Zoom; COMPAS (Chulalongkorn University); HKICO — belong to their owners and are used only to describe course content. DeepDistrict is independent and is not affiliated with, sponsored or endorsed by any of them.",
      "DeepDistrict และโลโก้เป็นเครื่องหมายการค้าของ " + LEGAL + " ผู้ดำเนินการ DeepDistrict.si ชื่อผลิตภัณฑ์และองค์กรบนเว็บไซต์นี้ เช่น Apple, Swift, Swift Playgrounds, Xcode, iPhone, iPad, Mac; NVIDIA, Jetson, CUDA, TensorRT, DeepStream, Isaac, NIM, NeMo; Raspberry Pi; Arduino; Claude และ Claude Code (Anthropic); Codex และ ChatGPT (OpenAI); Cursor (Anysphere); GitHub และ GitHub Copilot (GitHub/Microsoft); Git; React (Meta); Next.js (Vercel); Zoom; COMPAS (จุฬาลงกรณ์มหาวิทยาลัย); HKICO เป็นของเจ้าของแต่ละราย ใช้เพื่ออธิบายเนื้อหาหลักสูตรเท่านั้น DeepDistrict เป็นองค์กรอิสระ ไม่มีส่วนเกี่ยวข้อง ไม่ได้รับการสนับสนุนหรือรับรองจากองค์กรเหล่านี้"
    ) + "</p></details>" +
    "  </div>" +
    "</footer>";

  body.insertAdjacentHTML("afterbegin", header);
  /* r77.015: footer columns fold on phones (open on wider screens) */
  (function () {
    var mq = window.matchMedia && matchMedia("(max-width: 640px)");
    function set() { Array.prototype.forEach.call(document.querySelectorAll(".footer-col"), function (d) { d.open = !(mq && mq.matches); }); }
    setTimeout(set, 0); if (mq && mq.addEventListener) mq.addEventListener("change", set);
  })();
  document.addEventListener("click", function (e) {      // the colour menu closes after a choice or a click elsewhere
    var m = document.querySelector(".pal-menu[open], .hdr-theme[open]"); if (!m) return;
    if (!m.contains(e.target) || (e.target.closest && e.target.closest("[data-pal], [data-look]"))) m.open = false;
  });
  window.DDSocial = function (links) {
    links = links || {};
    Array.prototype.forEach.call(document.querySelectorAll("[data-social]"), function (row) {
      var any = false;
      Array.prototype.forEach.call(row.querySelectorAll("[data-social-net]"), function (a) {
        var u = String(links[a.getAttribute("data-social-net")] || "");
        if (/^https:\/\/[^\s"'<>]+$/.test(u)) { a.href = u; a.hidden = false; any = true; } else a.hidden = true;
      });
      row.hidden = !any;
    });
  };
  /* r77.015: the website as an app on the home screen (opens full screen, no address bar) */
  (function () {
    var standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
    if (standalone) { document.documentElement.classList.add("is-app"); return; }
    var ask = null;
    window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); ask = e; });
    window.addEventListener("appinstalled", function () { ask = null; document.documentElement.classList.add("is-app"); });
    document.addEventListener("click", function (ev) {
      var b = ev.target.closest && ev.target.closest("[data-install]"); if (!b) return;
      if (ask) { ask.prompt(); ask.userChoice.then(function () { ask = null; }); return; }
      var ua = navigator.userAgent, ios = /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
      var steps = ios
        ? [bi("Open this site in <b>Safari</b>.", "เปิดเว็บนี้ใน <b>Safari</b>"), bi("Tap <b>Share</b> (the square with an arrow ⬆).", "แตะปุ่ม <b>แชร์</b> (สี่เหลี่ยมมีลูกศร ⬆)"), bi("Choose <b>Add to Home Screen</b>, then <b>Add</b>.", "เลือก <b>เพิ่มไปยังหน้าจอโฮม</b> แล้วแตะ <b>เพิ่ม</b>")]
        : /android/i.test(ua)
          ? [bi("Open this site in <b>Chrome</b>.", "เปิดเว็บนี้ใน <b>Chrome</b>"), bi("Tap the menu <b>⋮</b> at the top right.", "แตะเมนู <b>⋮</b> มุมขวาบน"), bi("Choose <b>Install app</b> or <b>Add to Home screen</b>.", "เลือก <b>ติดตั้งแอป</b> หรือ <b>เพิ่มลงในหน้าจอหลัก</b>")]
          : [bi("In Chrome or Edge, click the install icon <b>⊕</b> at the right end of the address bar.", "ใน Chrome หรือ Edge คลิกไอคอนติดตั้ง <b>⊕</b> ท้ายช่องที่อยู่เว็บ"), bi("Or open the menu <b>⋮</b> → <b>Cast, save and share</b> → <b>Install page as app</b>.", "หรือเปิดเมนู <b>⋮</b> → <b>แคสต์ บันทึก และแชร์</b> → <b>ติดตั้งหน้าเว็บเป็นแอป</b>")];
      var d = document.createElement("dialog"); d.className = "inst";
      d.innerHTML = '<img src="' + base + 'assets/images/brand/apple-touch-icon.png" alt="" width="64" height="64"><h2>' + bi("DeepDistrict on your home screen", "DeepDistrict บนหน้าจอโฮม") + "</h2><p>" + bi("One tap opens it full screen, like an app.", "แตะไอคอนเดียว เปิดเต็มจอเหมือนแอป") + "</p><ol>" + steps.map(function (x) { return "<li>" + x + "</li>"; }).join("") + '</ol><button type="button" class="btn btn--primary" data-inst-x>' + bi("Got it", "เข้าใจแล้ว") + "</button>";
      document.body.appendChild(d);
      d.addEventListener("click", function (e) { if (e.target === d || e.target.closest("[data-inst-x]")) { d.close(); d.remove(); } });
      d.addEventListener("close", function () { if (d.parentNode) d.remove(); });
      d.showModal();
    });
  })();
  // v6.5: every inner page carries its track colour and ends with the two tracks + a free consultation
  var TRK = { stem: "stem", innovation: "stem", research: "stem", si: "stem", admissions: "prep", tests: "prep" }[current];
  if (TRK) body.classList.add("trk-page", "trk-page--" + TRK);
  if (["about", "admissions", "blog", "innovation", "partners", "research", "si", "stem", "tests"].indexOf(current) !== -1) {
    var main = document.getElementById("main") || body;
    main.insertAdjacentHTML("beforeend",
      '<section class="section trk-band" aria-label="Two tracks"><div class="container">' +
      '<div class="trk-band__head"><h2>' + bi("Ready when you are", "พร้อมเริ่มเมื่อไหร่ก็ได้") + "</h2><p>" + bi("Pick a track — or message us for free advice and let a Mentor plan it with you.", "เลือกแทร็กที่ใช่ หรือทักมาปรึกษาฟรี ให้เมนเทอร์ช่วยวางแผนกับคุณ") + "</p></div>" +
      '<div class="trk-home trk-home--sm">' +
      '<a class="trk-big trk-big--stem" href="' + base + 'pages/programs.html?main=stem#catalog"><span class="trk-big__tag">' + bi("Track 1", "แทร็ก 1") + "</span><h3>" + bi("AI · Coding · STEM · Research &amp; Innovation", "AI · โค้ด · STEM · วิจัยและนวัตกรรม") + "</h3><p>" + bi("Code, apps, AI, robots, research and innovation projects.", "เขียนโค้ด แอป AI หุ่นยนต์ งานวิจัย และโครงงานนวัตกรรม") + '</p><span class="trk-big__go">' + bi("See courses", "ดูคอร์ส") + " " + ARROW + "</span></a>" +
      '<a class="trk-big trk-big--prep" href="' + base + 'pages/programs.html?main=prep#catalog"><span class="trk-big__tag">' + bi("Track 2", "แทร็ก 2") + "</span><h3>" + bi("Standardized Test &amp; Admissions Prep", "ติวข้อสอบมาตรฐานและสอบเข้า") + "</h3><p>" + bi("Entrance exams, SAT, IELTS, A-Level, TCAS, maths and English.", "สอบเข้า ม.1 / ม.4, SAT, IELTS, A-Level, TCAS คณิต และอังกฤษ") + '</p><span class="trk-big__go">' + bi("See courses", "ดูคอร์ส") + " " + ARROW + "</span></a>" +
      '</div><p class="trk-band__cta">' + lineBtn() + "</p></div></section>");
  }
  body.insertAdjacentHTML("beforeend", footer);
  Array.prototype.forEach.call(document.querySelectorAll("[data-line]"), function (el) { el.outerHTML = lineBtn(el.getAttribute("data-line")); });
  Array.prototype.forEach.call(document.querySelectorAll("[data-line-id]"), function (el) { el.textContent = LINE_ID || (LINE_URL ? "DeepDistrict" : "@ —"); });
  Array.prototype.forEach.call(document.querySelectorAll("[data-line-qr]"), function (el) { el.hidden = !(LINE_ID || LINE_URL); });

  // grouped top-menu items: open on click / Enter / Space, close with Escape or a click elsewhere
  var menus = Array.prototype.slice.call(document.querySelectorAll(".nav-menu"));
  function closeAll(except) { menus.forEach(function (m) { if (m !== except) { m.classList.remove("is-open"); m.querySelector(".nav-menu__btn").setAttribute("aria-expanded", "false"); } }); }
  menus.forEach(function (m) {
    var btn = m.querySelector(".nav-menu__btn");
    btn.addEventListener("click", function (e) { e.stopPropagation(); var open = !m.classList.contains("is-open"); closeAll(m); m.classList.toggle("is-open", open); btn.setAttribute("aria-expanded", String(open)); if (open) { var f = m.querySelector("a"); if (f && e.detail === 0) f.focus(); } });
    m.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeAll(); btn.focus(); } });
    m.addEventListener("focusout", function (e) { if (!m.contains(e.relatedTarget)) { m.classList.remove("is-open"); btn.setAttribute("aria-expanded", "false"); } });
  });
  document.addEventListener("click", function () { closeAll(); });
})();
