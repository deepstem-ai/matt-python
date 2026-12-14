# Import from AI — pack format and prompt / นำเข้าจาก AI — รูปแบบไฟล์และคำสั่ง

A **pack** is one JSON file written by an AI (Claude, ChatGPT…) from our prompt. The back office checks it, shows a
preview and imports it as bank items plus **one question set**.
**แพ็ก** คือไฟล์ JSON หนึ่งไฟล์ที่ AI เขียนจากคำสั่งของเรา ระบบหลังบ้านจะตรวจ แสดงตัวอย่าง แล้วนำเข้าเป็นข้อสอบในคลัง พร้อม **ชุดข้อสอบหนึ่งชุด**

## Staff steps / ขั้นตอนสำหรับครู

1. Question sets → **Import from AI**. Choose the test, topic, number and minutes, then **Copy prompt**.
   ชุดข้อสอบ → **นำเข้าจาก AI** เลือกข้อสอบ หัวข้อ จำนวน และเวลา แล้วกด **คัดลอกคำสั่ง**
2. Paste the prompt into Claude or ChatGPT. Read the answer it writes. Copy the JSON.
   วางคำสั่งใน Claude หรือ ChatGPT อ่านสิ่งที่ AI เขียน แล้วคัดลอก JSON
3. Paste the JSON (or open a `.json` file) and press **Check**. Nothing is saved yet. Read the counts, the problems
   list and the first items.
   วาง JSON (หรือเปิดไฟล์ `.json`) แล้วกด **ตรวจ** ยังไม่มีการบันทึก ดูจำนวนข้อ รายการปัญหา และข้อแรก ๆ
4. Tick "I have read these items…" only if they are original, then press **Import**. The items are saved as
   **To review**, with origin "ai".
   ติ๊ก "ครูอ่านข้อสอบเหล่านี้แล้ว…" เมื่อแน่ใจว่าเป็นเนื้อหาของเราเอง แล้วกด **นำเข้า** ข้อสอบจะอยู่ในสถานะ **รอตรวจ**
5. In the set's **Access and sharing** panel, press **Approve all**. Items that still have problems stay in review;
   fix them in the item bank. Learners cannot start an imported set until every item is approved.
   ในแผง **การเปิดให้ทำและลิงก์** ของชุด กด **อนุมัติทั้งหมด** ข้อที่ยังมีปัญหาจะค้างอยู่ ให้แก้ในคลังข้อสอบ
   นักเรียนจะเริ่มทำชุดที่นำเข้าไม่ได้จนกว่าจะอนุมัติครบทุกข้อ
6. Turn the set **on**, and set opening and closing times (Bangkok time) and attempts per learner. Use **Publish**
   to list the set under Online tests, or **Make a share link** and send `…/admin/exam.html?share=…` to signed-in
   learners. **New link** stops the old link; **Link off** stops sharing.
   เปิดชุดข้อสอบ ตั้งเวลาเปิด-ปิด (เวลาไทย) และจำนวนครั้งต่อคน จะกด **เผยแพร่** ให้แสดงในหน้าข้อสอบออนไลน์ หรือกด **สร้างลิงก์แชร์**
   แล้วส่งให้นักเรียนที่มีบัญชี ก็ได้ **สร้างลิงก์ใหม่** ทำให้ลิงก์เดิมใช้ไม่ได้ ส่วน **ปิดลิงก์** คือหยุดแชร์
7. If the pack has lesson notes, **Notes PDF** prints a handout: the notes, the questions without answers, lined pages
   and the usual verify code / QR.
   ถ้าแพ็กมีโน้ตบทเรียน ปุ่ม **PDF โน้ตบทเรียน** จะพิมพ์เอกสาร: โน้ต ข้อสอบ (ไม่มีเฉลย) หน้าบรรทัดสำหรับจด และรหัสตรวจสอบ / QR

Importing the same pack again adds nothing; the check says "imported before". Imports never change or delete existing
items, sets or learners' results.
นำเข้าแพ็กเดิมซ้ำจะไม่เพิ่มอะไร (ระบบแจ้งว่า "เคยนำเข้าแล้ว") การนำเข้าไม่แก้ไขหรือลบข้อสอบ ชุดข้อสอบ หรือผลสอบของนักเรียนที่มีอยู่

**Content rule / กติกาเนื้อหา:** Everything must be DeepDistrict's own writing. Do not copy, translate or closely
adapt real exam papers, official guides or books, and do not use exam logos.
ทุกอย่างต้องเป็นงานเขียนของ DeepDistrict เอง ห้ามคัดลอก แปล หรือดัดแปลงจากข้อสอบจริง คู่มือทางการ หรือหนังสือ และห้ามใช้โลโก้ของข้อสอบ

## Pack format / รูปแบบแพ็ก

```json
{
  "format": "deepdistrict-pack",
  "version": 1,
  "exam": "sat-rw | sat-m | ielts-r | toefl-r | ep | m1 | tgat | alevel | custom",
  "level": "M1 | M2 | M4",
  "title": {"en": "Set name", "th": "ชื่อชุด"},
  "minutes": 30,
  "note": {"en": "short note printed on PDFs", "th": "…"},
  "notes": {"en": "lesson notes (see below)", "th": "…"},
  "navigation": "free | forward",
  "sections": [{"id": "s1", "title": {"en": "Part 1", "th": "ตอนที่ 1"}, "minutes": 20, "route": "easier | harder"}],
  "items": [ {"section": "s1", "...": "item fields by exam, below"} ]
}
```

| Field | Meaning / ความหมาย |
|---|---|
| `exam` | Which test. `ep` / `m1` = English Programme entrance (use `level`); `tgat`, `alevel`, `custom` use the same item shape. ประเภทข้อสอบ |
| `level` | `ep` / `m1` only: M1, M2 or M4. ระดับชั้น (เฉพาะ EP) |
| `minutes` | Whole set; when there are sections, their minutes are used. เวลาทั้งชุด |
| `sections` | Optional timed parts in order. Every item names its `section`. At most 12. ตอนย่อยที่จับเวลาแยก |
| `route` | Adaptive module 2: give two sections after module 1, one `"easier"` and one `"harder"`. A learner gets one of them, depending on their score in the part before (60% or more → harder). โมดูล 2 แบบปรับระดับ |
| `navigation` | `"forward"`: no going back (TOEFL default). ย้อนกลับไม่ได้ |
| `notes` | Optional lesson notes for the handout PDF. โน้ตบทเรียน (ไม่บังคับ) |

At most 300 items in one pack. Ids are made from the pack's content, so the same pack always gives the same items.
ไม่เกิน 300 รายการต่อแพ็ก

### Items by exam / รูปแบบข้อแยกตามข้อสอบ

**SAT Reading and Writing** (`sat-rw`)
```json
{"domain": "cs", "skill": "words-in-context", "difficulty": "m",
 "passage": "25–150 words", "stem": "As used in the text, what does the word \"…\" most nearly mean?",
 "choices": ["…", "…", "…", "…"], "answer": 0,
 "explanation": {"en": "…", "th": "…"}}
```
Domains and skills: `cs` (words-in-context, text-structure, cross-text) · `ii` (central-ideas, evidence-textual,
evidence-quantitative, inferences) · `sec` (boundaries, form-structure-sense) · `eoi` (transitions, rhetorical-synthesis).
Quantitative evidence needs `"table": {"title": "…", "rows": [["header", "…"], ["cell", "…"]]}`.

**SAT Math** (`sat-m`)
```json
{"format": "mcq", "domain": "alg", "skill": "linear equations", "difficulty": "e",
 "stem": "If 3x + 4 = 19, what is the value of x?", "choices": ["3", "5", "7", "15"], "answer": 1,
 "explanation": {"en": "…", "th": "…"}}
{"format": "spr", "domain": "adv", "skill": "quadratics", "difficulty": "h",
 "stem": "…", "accept": ["7/2"], "explanation": {"en": "…", "th": "…"}}
```
Domains: `alg`, `adv`, `psda`, `geo`. Write powers as `x^2` and roots as `sqrt(x)`; the player shows them as maths.
About 3 in 4 items are four-choice and 1 in 4 are typed answers (`spr`).
**Typed-answer rules** (the same rules learners see in the player):
- A number, decimal or fraction only. No units, `%`, `$`, commas or mixed numbers (`3 1/2` → `7/2` or `3.5`).
- At most 5 characters for a positive answer, 6 with a minus sign.
- Any equivalent form is accepted (`1/2`, `.5`, `0.5`, `2/4`). A long decimal that fills the box may be cut off or rounded
  (`2/3` → `.6666`, `.6667`, `0.666`, `0.667`).
- Give one simplest form in `accept`; add more only when there are several different correct answers.
- กติกาเติมคำตอบ: จำนวน ทศนิยม หรือเศษส่วนเท่านั้น ห้ามมีหน่วย % $ จุลภาค หรือจำนวนคละ ยาวได้ 5 ตัวอักษร (6 ถ้ามีเครื่องหมายลบ)
  รูปแบบที่เท่ากันถือว่าถูก

**IELTS Academic Reading** (`ielts-r`): one item = one passage
```json
{"title": "…", "difficulty": 2, "topic": {"en": "…", "th": "…"},
 "paragraphs": ["A …", "B …"],
 "groups": [
   {"type": "tfng", "instructions": "Do the following statements agree with the information given in the passage? …",
    "questions": [{"text": "…", "answer": "TRUE"}]},
   {"type": "sentence-completion", "instructions": "Complete the sentences below. Choose NO MORE THAN TWO WORDS from the passage for each answer.",
    "wordLimit": {"words": 2}, "questions": [{"text": "… ______ …", "answer": ["two words"]}]},
   {"type": "mcq", "instructions": "Choose the correct letter, A, B, C or D.",
    "questions": [{"text": "…", "options": [{"key": "A", "text": "…"}, {"key": "B", "text": "…"}, {"key": "C", "text": "…"}, {"key": "D", "text": "…"}], "answer": ["B"]}]}
 ]}
```
700–1,000 words (550–1,150 allowed), about 13 questions (8–16). Types: tfng, ynng, mcq, mcq-multi, headings,
matching-info, matching-features, sentence-endings, summary-box, sentence-completion, summary-completion,
note-completion, table-completion, flowchart-completion, short-answer.

**TOEFL iBT Reading, 2026 format** (`toefl-r`)
```json
{"task": "ctw", "title": "Morning markets", "difficulty": "m",
 "text": "Farmers arr{ive} early and the first buy{ers} come before the sun is high."}
{"task": "daily", "title": "Library notice", "difficulty": "e", "text": "25–250 words",
 "questions": [{"text": "…", "choices": ["…", "…", "…", "…"], "answer": 0, "explanation": {"en": "…", "th": "…"}}]}
{"task": "academic", "title": "…", "difficulty": "h", "text": "150–320 words", "questions": ["3–6 like above"]}
```
- **Complete the Words** (`ctw`): a 40–200 word paragraph with 3–25 cut words. The visible start of the word comes
  first, then the missing letters in braces: `wa{ter}`. Use `{ter|tre}` if two spellings are correct. Learners type one
  letter per box.
  เติมคำ: ส่วนต้นของคำตามด้วยตัวอักษรที่หายไปในวงเล็บปีกกา เช่น `wa{ter}`
- **Read in Daily Life** (`daily`): a notice, e-mail, menu or post with 1–4 questions.
- **Read an Academic Passage** (`academic`): 3–6 questions.
- Score: percent correct is turned into an estimated band from 1 to 6, using DeepDistrict's own table, with the CEFR
  level and the comparable 0–120 range shown. This is an estimate, not an ETS score.
  คะแนน: band 1–6 โดยประมาณจากตารางของ DeepDistrict พร้อมระดับ CEFR และช่วงคะแนน 0–120 ที่เทียบได้ (ไม่ใช่คะแนน ETS)

**EP / M.1 / M.2 / M.4 / TGAT / A-Level / custom** (`ep`, `m1`, `tgat`, `alevel`, `custom`)
```json
{"section": "vg", "part": "grammar", "difficulty": "m",
 "passage": "optional", "stem": "She ______ to school by bus every morning.",
 "choices": ["goes", "go", "going", "gone"], "answer": 0,
 "skill": {"en": "Present simple", "th": "Present simple"}, "topic": {"en": "Daily routine", "th": "กิจวัตร"},
 "explanation": {"en": "…", "th": "…"}}
{"type": "fill", "stem": "Write the plural of \"child\".", "accept": ["children"], "...": "…"}
```
Parts: conversation, conversation-short, conversation-long, vocabulary, grammar, error, cloze, reading,
reading-academic, reading-ads, reading-review, reading-news, reading-visual, reading-article, text-completion,
paragraph. For error identification, mark the four underlined parts in the stem with `[[double brackets]]`.
Use `sections` with the minutes of each part of the real paper; the player times every part separately and
the result shows the score per part.

**Everyone / ทุกข้อสอบ:** exactly 4 different choices, one correct; explanations in English and Thai; explanations name a
choice by its words, never by its letter (the order is shuffled for each learner).

### Lesson notes / โน้ตบทเรียน

```
# Heading
## Sub-heading
- bullet point
> Tip shown in a box
Normal paragraph with **bold** words.
```
Leave a blank line between paragraphs. `notes` can be one text or `{"en": "…", "th": "…"}` (both are printed).

## The prompt / คำสั่งสำหรับ AI

The Import window builds this prompt for the chosen test (with the exact item fields above). A general version you can
copy:
หน้าต่างนำเข้าจะสร้างคำสั่งนี้ให้ตามข้อสอบที่เลือก หรือคัดลอกฉบับทั่วไปด้านล่าง

```text
You are writing ORIGINAL practice material for DeepDistrict, a tutoring centre in Thailand. Write everything yourself:
do not copy or paraphrase questions, passages or names from real exam papers, official guides or test-prep books,
and do not use exam logos or trademarks.

Make one practice pack for: <TEST, e.g. SAT Math>.
Topic / focus: <TOPIC>. Number of items: <N>. Time: <MINUTES> minutes.
Learners are Thai students; English is the test language. Every explanation has English ("en") and Thai ("th").
Answer choices must all be plausible and only one correct. Explanations name a choice by its words, never by its
letter (we shuffle the order).

Reply with ONE JSON object only (no markdown fence, no comments), exactly in this format:
{"format": "deepdistrict-pack", "version": 1, "exam": "<sat-rw|sat-m|ielts-r|toefl-r|ep|tgat|alevel|custom>",
 "title": {"en": "...", "th": "..."}, "minutes": <MINUTES>, "note": {"en": "short note for teachers", "th": "..."},
 "notes": {"en": "lesson notes", "th": "..."}, "items": [...]}

<PASTE THE ITEM SHAPE FOR YOUR TEST FROM docs/AI-PACK-TEMPLATE.md>

Lesson notes ("notes") are optional: a short handout teaching the skills tested. Use "# " for a heading, "## " for a
sub-heading, "- " for bullet points, "> " for a tip, **bold**, and a blank line between paragraphs.
Check before you answer: valid JSON, every item has an answer and a bilingual explanation, the counts and word limits
above are met.
```

Sample packs (DeepDistrict's own writing, used by `tools/test_import.py`): `tools/sample_packs/*.json`.

## Blueprint builder / ตัวสร้างพิมพ์เขียวข้อสอบ

Import from AI → **Blueprint**. Choose the subject (English, maths, physics), the exam family and the level (for
example an M1 school-entrance style, TGAT, SAT, IELTS, a physics olympiad style). The builder fills the parts,
counts, minutes, answer formats and suggested grammar / vocabulary / topics from the exam guide. Change anything,
then **Copy prompt**. **Save blueprint** keeps it under a name (same name = replaced); starters are read-only.
นำเข้าจาก AI → **พิมพ์เขียว** เลือกวิชา (อังกฤษ คณิต ฟิสิกส์) ข้อสอบ และระดับ ระบบจะเติมตอน จำนวนข้อ เวลา รูปแบบคำตอบ
และหัวข้อที่แนะนำให้ แก้ได้ทุกช่อง แล้วกด **คัดลอกคำสั่ง** กด **บันทึกพิมพ์เขียว** เพื่อเก็บไว้ใช้ซ้ำ (ชื่อเดิม = แทนที่ของเดิม)

- School profiles show a **confidence badge** (official, reported, commonly reported, suggestion, inferred) and a
  **disclaimer**. School styles are our own reading of public information, never an official format.
  โปรไฟล์โรงเรียนมีป้ายความน่าเชื่อถือ และคำเตือนว่า "ไม่ใช่รูปแบบทางการ"
- Counts or minutes that are not published show **"not published"**; fill them in yourself.
  จำนวนข้อหรือเวลาที่ไม่มีการประกาศ จะแสดงว่า "ไม่ได้ประกาศ" ให้ครูกรอกเอง
- After **Check**, the preview compares the pack with the blueprint (counts per part, CEFR mix, answer formats).
  หลังกด **ตรวจ** ตัวอย่างจะเทียบแพ็กกับพิมพ์เขียว

### Exam guide files / ไฟล์คู่มือข้อสอบ

`admin/data/exam-guide.json` (English), `exam-guide-math.json`, `exam-guide-physics.json`:
`{format, version, notes, cefrLevels, styleBank, grammarBank, vocabBank, topicBank, textTypeBank, families: [...]}`.
A family has `levels`; a level may have `parts` (`name, count, minutes, questionType, answerFormat, choices,
styles, scoring, overview`), `grammarIds` / `vocabIds` (area ids) and `grammarRecommended` / `vocabRecommended`
(sub-pattern ids), `styleProfile`, `variantOf`, `sharedTopic`, `stemPatterns`, `sampleItems`, `confidence`,
`disclaimer`, `sources`, `idRange`, `overview`, `sprRules`. Parts may name styles by a short `styleBank` id.
Every field is optional; `null` counts and minutes mean "not published". Families with the same id in several files
are merged.

## Media, stimuli and extra fields / สื่อ ข้อความร่วม และช่องเสริม

An item (or a stimulus, or the pack's `media` list for the notes) can carry up to 4 `media`:

```json
{"type": "table", "caption": "…", "header": ["Drink", "Mon"], "rows": [["Water", "40"]]}
{"type": "chart", "chart": "bar | line | pie | scatter", "title": "…", "labels": ["Mon"], "series": [{"name": "Books", "values": [12]}], "xAxis": "Day", "yAxis": "Books"}
{"type": "diagram", "svg": "<svg viewBox='0 0 300 200'>…</svg>", "alt": "what it shows"}
{"type": "image", "file": "fig1.png", "alt": "what it shows", "imagePrompt": "prompt for an image tool"}
```

- Diagrams: plain SVG shapes and text only (no scripts, links or styles), at most 150 KB.
- Pictures: PNG / JPG / WebP up to 2 MB each. Attach them in the preview, or import a **.zip** holding the pack
  `.json` plus the pictures (up to 25 MB, 200 files). Learners never see `imagePrompt`.
- `stimuli: [{"id", "passage", "media"}]` share one passage or figure; items name it with `"stimulus": "id"`.
- `tags` (up to 5), `cefr`, `topicId`, `grammar`, `vocab`, `style` feed the blueprint check.
- Teaching fields: `theory` {en, th}; `translation` {stem, choices}; `wrongWhy` (one {en, th} per choice, empty for
  the answer). They move with the choices when the order is shuffled and print on the teacher PDF.
- Written answers: `"type": "written"` (also short / calc / proof / essay), `"marks": 1–20`, `"model"` {en, th} (a
  model answer with working) and `"rubric"` {en, th}. They print with writing lines (more for more marks); they are
  not auto-marked: the player says "A teacher marks this answer" and the score counts them as 0 for now.
- 3, 4 or 5 choices are allowed where the blueprint says so.

รูปภาพแนบในหน้าตัวอย่าง หรือส่งเป็นไฟล์ .zip (JSON + รูป) ก็ได้ ข้อเขียนจะพิมพ์พร้อมบรรทัดสำหรับเขียน และครูเป็นผู้ให้คะแนน
ระบบจะเตือนข้อที่ซ้ำกับคลัง (ซ้ำทั้งข้อ หรือคล้ายกันมาก) และติ๊ก "ข้าม" ไว้ให้ ครูเอาติ๊กออกได้

## Present mode and PDFs / โหมดนำเสนอและ PDF

- **Present** (set panel, or Live class → Present mode ↗) opens `present.html?set=…` for Zoom: big questions, no
  answers in the page. **Answer screen** opens a second window (keep it off the shared screen) that follows the
  presenter; untick "follow" to look ahead.
  โหมดนำเสนอสำหรับ Zoom: แชร์เฉพาะหน้าคำถาม ส่วนหน้าเฉลยเปิดอีกหน้าต่างหนึ่งและไม่ต้องแชร์
- **Student PDF**: questions with figures, name/class/date, section headers with minutes and an answer sheet.
  **Teacher PDF**: answers, explanations, theory and why each wrong choice is wrong. **Notes PDF**: notes with
  `{{media:id}}` figures.
