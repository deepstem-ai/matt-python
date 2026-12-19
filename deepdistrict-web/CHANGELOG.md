# Changelog

## 6.5 r77.050 — 21 Dec 2026, 18:00 (Bangkok)

- Fix: lesson summaries did not go to LINE after a lesson unless someone opened the back office (the free server has
  no clock of its own). Now it runs by itself, three ways:
  - the server sets its own alarm for the moment the next lesson ends (and for the summary's wait), records the lesson
    and sends the summary — no visit needed;
  - a small Cloudflare timer ("deepdistrict-timer", tools/cloudflare/timer.js) calls /api/tick every minute;
  - any visit to the site or back office also runs the whole timer job (before, it only sent what was already waiting).
- /api/tick needs no key: it starts the same work any visit starts, at most once every 50 seconds, and returns no data.
  The lesson-summary page shows "✅ Timer is running" when it is called.

## 6.5 r77.049 — 21 Dec 2026, 14:00 (Bangkok)

- New (owner LINE): move a booked lesson to another date and time. Tap a lesson → "🕒 Move" → LINE's own date and time
  picker → pick a reason → saved. The same fields as the back office (the first time and the reason are kept and shown
  on the lesson, the family is told as set up, noted in the activity log). It refuses a time in the past and a time that
  overlaps another lesson of the same learner or teacher, and shows which lesson.
- Owner LINE: when two student records have the same name or nickname, a student's page shows "Another record, same
  name" with its courses (tap to open), and the list and search show the full name and every course — a child entered
  twice is easy to spot. Nothing is merged by itself: move the course to the right learner in the back office.
- Owner LINE: the students list shows everyone (15 per card, up to 150), not only the first 50.

## 6.5 r77.048 — 21 Dec 2026, 10:00 (Bangkok)

- Fix (owner LINE): some courses were missing from the students list and a student's page in LINE. LINE now uses the
  same rule as the back-office students page: every course that is not finished shows, with its status.
- New (owner LINE): tap a course to see its whole timetable — every lesson numbered, ✓ done / ✗ no-show / • booked /
  ✕ cancelled, hours done and left; tap a lesson to mark or cancel it. Finished courses can be opened too.
- New (owner LINE): "📤 Send to family" sends the course timetable to the parent and the learner (each in their own
  language; by LINE, or email / inbox for people without LINE), after a confirm card that shows who gets it and the
  LINE messages used this month. Noted in the activity log. "Needs attention" also lists courses that ended in the last
  30 days, so the final timetable can be checked and sent.
- The calendar in LINE starts the week on Sunday. Shorter button words so LINE never cuts them.

## 6.5 r77.047 — 20 Dec 2026, 23:00 (Bangkok)

- Fix: the owner menu did not appear in LINE. LINE allows at most 14 characters on the menu bar, and r77.046 used 15
  ("เจ้าของ · Owner"), so LINE refused to make the menu. The bar now says "เมนูเจ้าของ" / "Owner menu".
- Settings → Owner LINE now shows whether LINE took the owner menu (or what LINE said) and has
  "🔄 Send the owner menu again". Typing เจ้าของ in LINE also brings the menu back.
- New: the calendar in LINE looks like the back-office month view — 7 columns (Mon–Sun), today marked, the number of
  lessons on each day, ◀ ▶ months; tap a day for its lessons. "📋 14-day list" keeps the list view, and
  "🗓 Full back-office calendar" opens the real calendar inside LINE (sign in once).

## 6.5 r77.046 — 20 Dec 2026, 21:00 (Bangkok)

- New: **Super User on LINE** — run the centre from your own LINE. Settings → "👑 Owner LINE · Super User" → make a code →
  type "เจ้าของ 123456" (or "owner 123456") in your LINE chat with DeepDistrict. That LINE gets its own navy-and-gold menu
  at the bottom of the chat: Today · Calendar · Students · Attention · Waiting · Back office.
- In LINE: today's / tomorrow's lessons, this week, a 14-day calendar (tap a day), every student in a course (tap for
  courses, hours left, next lessons, last lesson, parent, contacts with a call button), "student <name>" to find someone,
  courses with ≤ 2 hours left or nothing booked, LINE messages waiting for staff and requests waiting for approval.
- Changes from LINE, one at a time, always with a confirm step: mark a lesson done or no-show (today or earlier), cancel a
  lesson with a reason (its hours wait to be booked again), mark a waiting message as replied. They go through the same
  checks, history and family notices as the back office and are saved as the admin who made the code. Nothing is deleted
  from LINE; moving lessons, payments and people's records stay in the back office (each card has a button to the page).
- Levels kept apart from back-office roles: 👑 Super User (everything + adds / changes / removes other LINE users from
  LINE: 🔐 LINE access → ➕ Add a person sends a one-time code), 🛠 Manager (see all with contacts, change lessons, close
  waiting items), 👀 View only. At least one Super User always stays. After the first Super User, back-office admins can
  only see the list and remove a LINE (e.g. a lost phone). Codes last 10 minutes, one use, cancelled after 5 wrong tries.
- Language and festival menus no longer replace the owner menu; switching to English gives the English owner menu.

## 6.5 r77.045 — 20 Dec 2026, 18:00 (Bangkok)

- LINE check: the "An automatic answer was refused by LINE" note goes away by itself once a later automatic answer gets
  through (it used to stay for 7 days, even after the fix in r77.044).
- Back office: the look (◐) and text-size (Aa) buttons sit side by side; opening one closes the other, and both close when
  you click anywhere else. The ⋯ menus close the same way.
- Website footer: "© 2026 DeepDistrict.si · Operated by iMatthio Co., Ltd. · All rights reserved." (Thai: ดำเนินงานโดย
  บริษัท ไอแมทธิโอ จำกัด · สงวนลิขสิทธิ์).

## 6.5 r77.044 — 20 Dec 2026, 16:00 (Bangkok)

- LINE: fixed "not allowed to mix different bubble size in a carousel" (HTTP 400). Every card set now uses one card size,
  so the recommended-path, test and article cards are delivered again.
- LINE: every button was tested in Thai and English (122 / 128 buttons). The special-menu buttons "🔥 Popular courses",
  "IELTS · TOEFL · SAT", "Coaching" and "All categories" now always answer with real content, even when no course set
  uses that word. English cards no longer show Thai words. Button labels fit LINE's 20-character limit.
- Pop-ups close when you click outside them. They stay open (with a short note) for confirmations, time-clash
  warnings, the signature pad and forms with unsaved changes. Selecting text by dragging never closes a pop-up. On
  iPad and phone, the side menu and small drop-downs close when you tap elsewhere.
- Students page redesigned: tiles that count and filter with one tap (studying now, almost out of hours, no lesson
  booked, finished, LINE not connected); a card view with the learner's photo (or a coloured first letter), grade,
  school, courses with progress, total hours left and next lesson; a list view to switch to; and search by name,
  nickname, phone, school, grade, course or parent's name. A learner with many courses shows the 2 most urgent and
  "+ N more courses", which opens inside the card.

## 6.5 r77.043 — 20 Dec 2026, 12:00 (Bangkok)

- Blog fact check: five kept articles corrected with the latest official information (IELTS is computer-only since
  mid-2026; BAScii CU-AAT Math minimum 650 for the Aug 2027 intake; UCAS 2027 deadline 13 Jan 2027, 18:00 UK time;
  Mahidol international dentistry dates; BISTech/BBTech science score not confirmed for 2027). The corrected versions
  replace the old ones on the website and in the LINE "Recommended" menu; staff edits are never overwritten.
- Six new bilingual news posts (16–19 Dec 2026): ESA ministers' meeting, the FTC–Google settlement for schools,
  the Education Ministry's "All-In for Education" budget plan, two first-stars discoveries, US early admission results.
  A seventh (four US states suing AI developers) waits in Review for staff to check before it goes live.
- LINE "Recommended" menu checked: every course code, free practice test and article group exists.

## 6.5 r77.042 — 20 Dec 2026, 03:00 (Bangkok)

- Colour themes look clearly different: each palette now colours the back-office sidebar and top bar, and on the website
  the hero (a see-through colour shade over the night-city picture), the footer and the page — in light and dark.
- PDPA: 🔒 Personal data on a learner's page (also for the parent) makes one readable file with everything kept about the
  person, from every place it is stored, with where each record came from; never passwords or links. Settings → Download my
  data lets anyone signed in get their own data. New register of personal-data requests (Settings) with the 15-day check
  and 30-day answer dates of the PDPC rule in force since 14 Sep 2026; refusals and extensions need a reason; rows kept.
- Security: a teacher can no longer get a sign-in link for an account (only by email, only for a learner with no password
  yet; parents' links from an admin). Forgot password works again (it failed once email was set up). Rate limits now see
  each visitor behind the Cloudflare worker (update worker.js), so one person cannot lock everyone out. Old import batches
  cannot run once data is frozen. Cookie-consent log limited per visitor. LINE link codes: site-wide limit on wrong codes.
  Safer email attachments, calendar text and link checks.
- Fixed: saving a course's details without touching its days could move all coming lessons. Now the stored days are kept
  as they are, and changing the days always asks before moving lessons (make-ups and moved lessons stay put).
- Fixed: opening Edit on website content and pressing Cancel no longer stores a copy of the built-in content.
- Google Calendar (no API) window: Esc closes it cleanly, Copy works on every device, "Update now" says what happens.

## 6.5 r77.041 — 20 Dec 2026, 01:00 (Bangkok)

- Lesson log window: even margins on both sides (nothing touches the edge, no empty strip on the right), fits phones,
  and the Save button stays visible at the bottom while scrolling.

## 6.5 r77.040 — 20 Dec 2026, 00:30 (Bangkok)

- Fixed: the calendar-links window (and the Google Calendar settings, add-person and PDF test windows) squeezed its text and
  buttons on top of each other on shorter screens — they now scroll normally.
- Course → 🔄 Google (without the API): **📲 Send the calendar link to the parent on LINE** — the child's own link (all their courses),
  updates by itself, never doubles, wrong / removed lessons disappear. "Update now" on the course does not change the parent's link.

## 6.5 r77.039 — 19 Dec 2026, 23:30 (Bangkok)

- **Documents are issued and signed in the name of DeepDistrict** (header, signature, footer). The company (legal name, tax ID)
  appears **only on receipts**, and only when "Show the company name and tax ID on receipts" is on (Company page → Edit; on by default).
- **🔄 Google on a course works without the Google API**: when the API is not connected, the course gets its own calendar link
  (Add to Google Calendar). Google shows exactly that course — changed, removed and new lessons. **Update now** makes a new link
  that Google reads at once; the old link turns empty. With the API connected, the button updates Google directly as before.

## 6.5 r77.038 — 19 Dec 2026, 22:30 (Bangkok)

- **🔄 Google button on every course card** (Courses in progress) and on the course page: puts that course's latest timetable
  in Google Calendar — changed times are corrected, cancelled / deleted lessons and old imported copies are removed, new lessons added.
  Other courses and people's own events are not touched. The result shows the course and what changed.

## 6.5 r77.037 — 19 Dec 2026, 22:00 (Bangkok)

- Lesson log (📝) of a finished lesson: **📲 Send the summary now** — sends the summary card + timeline picture to the parent
  right away (for lessons that ended before this update, or to send again). Only when LINE is connected.

## 6.5 r77.036 — 19 Dec 2026, 21:30 (Bangkok)

- **Lesson summary to parents now goes out by itself after every lesson** — also for lessons the system records automatically
  (before, only when the teacher saved the lesson log). Only lessons that ended in the last 12 hours, never old ones.
- **Timeline picture in LINE**: with the summary card, parents get a picture like the schedule report — learner, course, this lesson,
  hours done / booked / left / total, progress bar, every lesson of the course in colour (done, booked, absent, moved, this lesson),
  what was done today, the next lesson. Drawn on the server (Thai or English, by the family's language), private link.
- Every message says clearly that it was **sent automatically** after the lesson.
- Lesson summaries page: on/off for "every finished lesson" and "attach the picture", **See an example**, and a timer status
  (when the every-minute timer last ran, with the Cloudflare steps if it is not running).
- Cloudflare worker: a `scheduled` part that opens the timer link every minute (secret `CRON_URL`, Cron Trigger `* * * * *`).
- Screens: fixed content running off the screen on phones (tables, long buttons, links, LINE test page, settings, signature seal);
  the calendar hover timeline shrinks to fit on short screens.
- No records are changed by this update.

## 6.5 r77.035 — 19 Dec 2026, 20:00 (Bangkok)

- Calendar: point the mouse at any lesson (month, week or list) to see that course's whole timeline in a tooltip — every lesson from first to last in the same colours as the learning report (learned, coming, date changed, not updated), the pointed lesson outlined, hours learned / left and the first → last date. No window opens; a tap or click still opens the lesson.

## 6.5 r77.034 — 19 Dec 2026, 19:00 (Bangkok)

- **Google Calendar follows the back office strictly.** Each update now also:
  - removes old copies of DeepDistrict lessons that were imported into the calendar from a downloaded .ics file (they never update and show old, wrong times) — only events whose ID is DeepDistrict's; people's own events are never touched;
  - checks every event's real title, start, end and place, so an event changed by hand in Google is put back to the back office's version.
- Course page: **Google Calendar** box with "Update Google Calendar now" and "Link for the parent".
- Calendar strip (not connected): explains that a calendar link refreshes only every 8–24 h and cannot remove old copies, and offers to connect for instant updates.

## 6.5 r77.033 — 19 Dec 2026, 18:00 (Bangkok)

- Calendar: each lesson shows its start–end time on the first line, learner · course on the second.
- Courses in progress redesigned: summary tiles (courses, lessons in 7 days, hours left, ending soon) and one card per course with hours-left ring, next lesson (date and time), regular days & times, teacher, flags and quick buttons (Timetable, Renew, Payment).
- Lesson summaries to LINE: the log shows status with date & time (sent at / will send at), who it went to (LINE ✓ or inbox), which lesson (learner, course, date, time) and what was sent, with View message / Send again.
- Home shows "Lesson summaries to LINE — today" (sent / waiting, to whom, when) with a link to the page; the lesson log says when summaries are off and links to turn them on.

## 6.5 r77.032 — 19 Dec 2026, 17:00 (Bangkok)

- **Course days & times and the calendar now always change together.** Saving new regular days & times on a course (Edit enrolment) moves the coming lessons to the new days in the same save: same total hours, lessons already taught stay, moved lessons show ✎ with the old date and "Regular days & times changed". Google Calendar is updated right after, as with any lesson change. A time clash still asks first.
- Moving one lesson in the calendar stays a one-off change and does not change the course's regular days.

## 6.5 r77.031 — 19 Dec 2026, 16:00 (Bangkok)

- **Messages now show on top of open windows.** In the timetable window, "Please choose a reason" appeared behind the window, so Save looked like it did nothing and the lessons were not moved. Messages now show inside the window (top right).
- Timetable boxes: changed dates are solid blue with white text, added dates have a green outline with "+"; learned stays solid green. Easy to read in the planner and in documents.
- Calendar month view shows up to 6 lessons a day (was 4) and "+N … see all"; the searched or chosen learner comes first in each day.
- Course page: **📅 See in calendar** opens the calendar on that learner, at the month of the next lesson.

## 6.5 r77.030 — 19 Dec 2026, 14:00 (Bangkok)

- **Changing a course's days now moves its lessons.** Editing an enrolment's days & times used to save only the days; the lessons in the calendar stayed where they were. After saving new days, the timetable planner now opens with the coming lessons on the new days — check and press Save.
- Courses whose coming lessons do not follow their saved days are listed at the top of the calendar (and on the course page) with one button: **Move the coming lessons to these days**. Nothing is moved until staff press Save.
- Google Calendar strip always shows on top of the calendar: connected → **Update Google Calendar now**; not connected → **Connect for instant updates**. Header button renamed "Update Google Calendar".
- **Lesson summaries to LINE** has its own page in the menu (Today's work, right under Calendar): on/off, wait (seconds/minutes, "1 minute" button), who gets it, absences, Save — all on one screen.

## 6.5 r77.029 — 19 Dec 2026, 09:00 (Bangkok)

- **Calendar: 🔄 Update calendar button, and changes never get lost.**
  - The Calendar page has an **🔄 Update calendar** button (admins). It sends every lesson change to Google Calendar now.
  - Fixed: a lesson changed while an update was already running was skipped, so Google kept the old time. Now that run goes round once more and picks the change up.
  - A safety net: if the host stops before the few-second wait ends, the timer link (or the local server) finishes the update within minutes.
  - When automatic updates are off, the "Update now?" notice has an **Always update by itself** button.
- **Lesson summary to parents by itself after each lesson (Beta).**
  - The wait can be set in seconds or minutes (back office → LINE settings & main menu → Lesson summaries → Edit). Ready-made value for new set-ups: 1 minute.
  - The wait starts when the lesson has ended and the teacher has logged it, whichever is later — so a summary never goes out before the lesson is over.
  - It goes out on time on hosting too (a timer wakes up when the wait ends).
  - Every summary in LINE ends with "🧪 Beta · sent automatically".
- **Pop-ups no longer pile up.** Short messages, the Google Calendar status and LINE alerts sit in one stack in the corner, one above the other (at most 3 short messages). On phones they sit above the bottom bar. Dialogs taller than the screen scroll inside themselves.
- **Website theme menu fits the screen.** On narrow screens (big phones, iPad split view) it opens as a full-width panel under the header; on short screens it scrolls inside. Tap outside or press Esc to close it.

## 6.5 r77.028 — 18 Dec 2026, 01:30 (Bangkok)

- **Menu under the LINE chat: always clear which one is on.**
  - LINE shows one menu under the chat at a time: either the standard 6-button menu or a menu you designed. The box at the top of "LINE menu & course cards" now shows the one in use (name, picture, everyone or chosen people, end date) and checks with LINE that customers really see it.
  - When you use your own menu, the box offers **Change this menu**; the standard menu is a secondary choice.
  - Putting the standard menu in LINE while your own menu is on now asks first. If you go ahead, your menu is ended properly (it stays in the library), so the back office never says it is still on.
  - The box explains that LINE folds the menu down while the customer types, and that tapping the bar at the bottom opens it again.

## 6.5 r77.027 — 18 Dec 2026, 00:30 (Bangkok)

- **The main LINE menu is easy to find.**
  - "LINE menu & course cards" now opens with a box "🧩 Main menu under the chat": it shows whether the menu is set, and has the **Put this menu in LINE** button.
  - The settings page is now in the left sidebar: LINE & customers → **LINE settings & main menu**. The menu box is at the top of that page.
- **Card sets and cards: add, edit, copy, delete and put back.**
  - Every set in the library has Send · Edit · Copy · 🗑 Delete in plain sight.
  - Delete moves the set to a **🗑 Trash** under the library, with **Put back** and **Delete for good**. The trash keeps the last 20.
  - Ready-made sets already in the library have **Edit** and **Take out**; once taken out, **＋ Add** appears again.
  - Inside a set, each card has ↑ ↓ **⧉ Copy** and **✕ Take out**. Cards taken out are listed above the cards with **↩** to put them back.
- The trash is a new optional field of the LINE library setting. No learner, lesson or payment record is touched.

## 6.5 r77.026 — 17 Dec 2026, 23:30 (Bangkok)

- **🏫 School guides corrected.** All six were checked again against each school's own website and latest admission notice:
  - Suankularb: adds the M.1 Robotic Science class (ห้องเรียนวิทยาศาสตร์หุ่นยนต์) and the 2570 dates.
  - Triam Udom, Satit Prasarnmit and KVIS: the official 2570 intake, dates, places and subjects.
  - Satit Pathumwan: programmes and dates from the school's own pages; MWIT: history and rounds corrected.
  - Where a school's site could not be reached, the guide says so and names its sources.
  - Neutral wording throughout; no ranking claims.
  - Every guide (website and LINE cards) now carries "⚠️ Please check with the school · last updated from the school's own website and announcements, December 2026".
  - The corrected articles are new posts. The earlier six are hidden from the public list, and their old links open the corrected articles. No existing record is changed.
- **LINE menu without typing "menu".**
  - A greeting (สวัสดี, hi, hello …) or a sticker opens the main menu.
  - A message the chat cannot answer gets "sent to staff" plus the menu, at most once every 12 hours; staff are still alerted.
  - New words: เมนูหลัก, main menu.
- Menu designer: school buttons show the updated programme names.

## 6.5 r77.025 — 17 Dec 2026, 21:30 (Bangkok)

- **🏫 School guides — on the website and in the LINE chat.**
  - Six new articles on the website (News blog), one per school:
    - Suankularb Wittayalai, Triam Udom Suksa, Satit Pathumwan, Satit Prasarnmit, MWIT and KVIS.
  - Each covers: where it is, a short history, why it is popular, the study programmes, the admission rounds, the subjects and what the papers look like, applicants, seats and the competition ratio (with the year), how to prepare step by step, the courses that help and a free practice test where there is one.
  - Every number names its year and comes from a listed source. Numbers we could not confirm are left out, and figures from tutoring schools are labelled as such.
  - The articles are marked **keep**: they are never removed automatically. They appear under "Recommended articles → School guides".
  - In LINE: 🧭 แนะนำ → **🏫 แนะนำโรงเรียน** lists the six schools. Tapping a school opens a 5-page swipe card: overview → programmes → the entrance test → applicants & seats → how to prepare. The last page has buttons to read the full guide on the website, try a free test, ask staff or pick another school.
  - Typing works too: แนะนำโรงเรียน, สวนกุหลาบ, เตรียมอุดม, MWIT, KVIS … (English: path schools).
- **Menu designer:** a new ready-made menu "🏫 โรงเรียน" with one button per school; the guide words in every button's list now include the schools.
- Article links to our own course and test pages now work inside articles.
- Adds new articles only. No existing article or record is changed.

## 6.5 r77.024 — 17 Dec 2026, 17:50 (Bangkok)

- **🧭 แนะนำ in the LINE chat — learning paths, tests and recommended articles.**
  - Tapping 🧭 แนะนำ opens a card with four learning paths, "Which tests are there" and "Recommended articles".
    - The four paths are ม.ต้น, ม.ปลาย, สายหมอ and สายวิศวะ.
  - Each path opens its own card. It shows the plan year by year, the tests and the courses that fit (each opens its page on the website), plus related articles.
  - "Which tests are there" lists seven test groups:
    - M.1 entrance, M.4 entrance;
    - TGAT/TPAT/A-Level;
    - TPAT1/TBAT/UCAT;
    - CU-AAT/CU-ATS;
    - SAT;
    - IELTS/TOEFL.
    Each opens what it is, the courses that help, a free practice test where there is one, and articles.
  - "Recommended articles" groups the blog posts staff keep (the ones never removed automatically). Tapping a group opens its articles as cards with a Read button.
  - 🧭 แนะนำ is also on the ☰ menu card and in the quick buttons under every reply. Typing works too: แนะนำ, สายหมอ, มีสอบอะไรบ้าง, บทความแนะนำ (English: paths, path medicine …).
- **Menu designer:**
  - New ready-made menu "🧭 แนะนำ" with six buttons: ม.ต้น, ม.ปลาย, สายหมอ, สายวิศวะ, มีสอบอะไรบ้าง and บทความแนะนำ.
  - Every button's list has the guide words under "🧭 แนะนำในแชท".
- Reads published blog posts only. No stored record is changed.

## 6.5 r77.023 — 17 Dec 2026, 13:40 (Bangkok)

- **The site no longer freezes (Cloudflare error 524).**
  - Website files (pictures, styles, scripts) never wait for the database any more.
  - A request that cannot get the database within 20 seconds gets "busy, try again" at once, instead of hanging until Cloudflare gives up.
  - The timer link (/api/cron) now starts its work in the background and answers at once, so it never keeps a web worker busy.
  - The daily backup copy runs without blocking the site.
  - Calls to LINE give up sooner (6–8 s), and "Load LINE friends" stops after 20 seconds.
  - Slow work is written to the error log ("SLOW LOCK", "SLOW REQUEST", "LOCK BUSY") so the cause can be found.
- **Back office never stays on "Loading…".**
  - Every request has a time limit (30 s to read, 90 s to save). A busy server is asked once more after 4 seconds.
  - If a page still cannot load, it shows "This part didn't load" with a Try again button. Messages are in plain Thai or English.
- **New message box.** The small browser box ("deepdistrict.si says") is replaced by a large, readable box with an OK button.
- Lighter background checks: staff alerts every 45 s (paused when the tab is hidden), LINE chat every 15 s, screen refresh every 60 s.
- No stored record is changed.

## 6.5 r77.022 — 17 Dec 2026, 12:55 (Bangkok)

- **Theme menu moved to the website header.**
  - One palette icon replaces the sun/moon button, so the header has no extra buttons.
  - It opens a small panel with three parts: Mode (System, Light, Dark), Style (6 styles) and Colours (10 colour sets). The panel closes after a style or colour is picked.
  - The footer keeps only Install the app and Back to top. On phones the same choices are in the ☰ menu.
- The default colour set is now called simply "Original / แบบเดิม".
- No stored record is changed.

## 6.5 r77.021 — 17 Dec 2026, 12:53 (Bangkok)

- **Theme names are in one language at a time.**
  - Thai: แบบเดิม, เรียบง่าย, นุ่มนวล, จัดจ้าน, กระจกใส, นิตยสาร; colours เอไอ, เจนซี, เด็ก, วายทูเค.
  - English: Original, Clean, Soft, Bold, Glass, Editorial.
  - The back office now uses the same names as the website.
- **English pages use the company's English name, iMatthio Co., Ltd. (iMatthio Company Limited).**
  - Website: footer, legal page and trademark notice.
  - Back office: English documents and test papers, unless an English legal name is set in Company.
- No stored record is changed.

## 6.5 r77.020 — 17 Dec 2026, 12:52 (Bangkok)

- **Copyright and trademark notices now name the registered company.**
  - Website: legal page and footer notice.
  - Back office: test papers and the schedule report.
  - They read "© บริษัท ไอแมทธิโอ จำกัด", operator of DeepDistrict.si. A brand name or web address is not a legal person, so it cannot own rights.
- Removed a repeated list of names in the English trademark paragraph.
- No stored record is changed.

## 6.5 r77.019 — 17 Dec 2026, 12:42 (Bangkok)

- **Smaller sign-in card.** It fits a laptop screen without scrolling: a smaller logo and heading, tighter spacing, and a compact LINE box. On short screens the QR code is hidden.
- **The ✍️ button on documents works on that document only.**
  - *✓ Signed* / *Sign* shows or hides the signature on the open document, so you can send a copy without the signature.
  - If there is no signature yet, *Add signature* opens the signature maker on top of the document. The document then shows the new signature at once, without leaving the page.
- No stored record is changed.

## 6.5 r77.018 — 17 Dec 2026, 12:18 (Bangkok)

- **Staff alerts from LINE and the enrol form.** These raise an alert:
  - a customer taps *Contact staff*;
  - an enrol form is sent;
  - a question the bot cannot answer.

  The dashboard shows a "Waiting for a reply" panel, with Reply on LINE, Open form and Done for each item. While the back office is open there is also a chime, a pop-up and a count on the browser tab. Alerts can go to the LINE and email of chosen staff (Settings → Staff alerts, with a test button). An alert closes by itself when staff reply from the back office.
- **Design styles for the website and the back office:** Original (default), Clean, Soft, Bold, Glass AI and Editorial. Each style changes fonts, corners, borders, shadows and the page frame, and works with every colour theme in light and dark. Choose under *Theme* in the website footer or *Look* in the back office.
- **New back-office sidebar:**
  - shortcut tiles at the top;
  - each group has its own colour, icon and a short hint;
  - the group you are in is highlighted;
  - red badges for new items, and a wider menu.
- **Bank accounts as cards with the bank's logo.**
  - When you add or edit an account, pick from 17 Thai banks plus PromptPay. The bank name fills in by itself.
  - You can upload the bank's own logo file.
  - Older accounts show their logo from the bank name.
  - The account number is shown in large type, with a copy button.
- **Clearer dialogs.** The email dialog says whether email is ready to send directly.
- **Footer headings in Title Case.** The brand is always written "DeepDistrict".
- **Fixes from a full button check:**
  - The Exam item bank page no longer stops at "Loading…" (subjects such as Social studies are now known).
  - Emailing a schedule report puts the report text in the message, not program code.
  - Menu badges update straight away after a LINE chat is read.
- No stored record is changed.

## 6.5 r77.016 — 17 Dec 2026, 11:25 (Bangkok)

- **New colour themes:** AI (indigo, violet, cyan), Gen Z (lavender and lime), Kids (sunny yellow, sky blue, coral) and Y2K (silver, hot pink, aqua). Each one works in light and dark.
  - The website still opens in its original colours. Visitors can pick a theme from *Colours* in the footer, and the site remembers it.
  - The same themes are in the back office *Look* menu.
- **Footer redesign:** brand, contact and social icons on the left, then four link groups (Courses, Tests & admissions, SI & research, DeepDistrict). Below them sit one row for Install app, light/dark and Colours, then the legal links. On phones the link groups fold into tap-to-open sections.
- **Facebook, Instagram, TikTok icons:** set the links on the Company page under *Social media on the website*. An icon appears in the footer and the menu only once its link is saved (https only).
- No stored record is changed.

## 6.5 r77.015 — 17 Dec 2026, 11:17 (Bangkok)

- **Bank accounts for payments:** a new box, *Bank accounts for payments*, on the Company page. Admins can add, edit and delete accounts and choose the default (★).
  - Until an admin saves the list, it shows the company account (Kasikornbank, The Mall Bangkae branch, บจก.ไอแมทธิโอ, 244-1-65455-6) as the default, then the account used before. Nothing stored changes.
  - Payment notices and enrolment confirmations have a bar to tick one account or several. With several, the notice says "any one of these accounts".
  - Every notice asks the family to take a photo or screenshot of the transfer slip and send it on LINE to confirm the payment.
- **Backup by email:** Settings → *Backup by email*. A .zip of all records (no passwords) is emailed every 6 hours from 00:00 Thailand time to imthhq@gmail.com.
  - Admins can change the addresses, the start time and the interval (1 hour to 1 week). Changing the addresses asks for the admin's password.
  - It needs Email (SMTP) to be set up. It is sent at the first visit after each planned time. *Send a backup now* sends one at once.
- **Import the emailed backup:** *Import a backup from email (.zip)* in the same box, and *Restore from a backup file* in Backup & restore, now take the .zip directly. A copy with no passwords keeps everyone's current password.
- **The website as an app:** visitors can add DeepDistrict to their phone's home screen, or install it on a computer. It opens full screen with no address bar.
  - Use *Add DeepDistrict to your home screen* in the menu, or *Install app* in the footer. Where the browser can't install directly, short steps for iPhone, Android or computer are shown.
- **Security:**
  - Teachers can no longer change a learner's or parent's email. A teacher is no longer given someone else's sign-up link; an admin sends it, or it goes by email.
  - Wrong passwords can no longer lock the real owner out of their account.
  - A visitor can no longer fake their address to get round the sign-in limits.
  - A teacher can no longer move another teacher's requests.
  - Only staff can write to the activity log.
  - Blog cover addresses are escaped.
- **Fix:** the *Close* button on documents (receipts, notices, schedules) works again for admins.
- No stored record is changed.

## 6.5 r77.014 — 17 Dec 2026, 10:32 (Bangkok)

- **Faster start after idle:** the server no longer rebuilds about 80 database safety triggers every time it starts. On PythonAnywhere the first page after a quiet spell took 15–27 seconds; now it opens as fast as any other page.
- **Renewal and payment messages wait for an admin:** receipts and "hours running low" messages to learners and parents are held (⏸ on the dashboard). An admin can read and edit each one, then press Send or Don't send. Nothing in this group goes out by itself.
- **Company details:** a new page, *Company, receipts & signature*, under Money. It holds the document signature and the operating company (บริษัท ไอแมทธิโอ จำกัด), address and tax ID. Receipts and reports show "operated by …". The website footer and privacy notice name the company as data controller.
- **Students list:** you can group by grade, course, hours left, family or LINE, and sort A→Z or Z→A. The rows are cleaner, with a compact LINE status and a report icon.
- **Payments, redesigned:**
  - Totals for this month, the current view and outstanding.
  - Period tabs (this month, last month, 3 months, this year, all, or dates) and a search.
  - Grouped by month with month totals, or by method or course.
  - Each payment sits on one clean line. "Cancel payment…" now lives in the quiet ⋯ menu instead of a red button on every row.
- **Courses in progress, redesigned:**
  - One hours column, and a "Needs attention" column that speaks only when something needs doing: owing, fee not set, paused, timetable ≠ package, no lessons booked, or ending soon.
  - "Ending soon" courses get a ↻ Renew button.
  - Group by ending soon, learner, course or teacher.
- **Calendar, redesigned:**
  - One toolbar: ‹ Today ›, the month, a search box, Month / Week / List, and the teacher and learner filters.
  - Search lights up the matching lessons and dims the rest.
  - The long colour legend folds away under "Colour & symbol key".
  - Lesson chips show only the start time, the learner and the course code; past lessons are faded.
  - The two Google Calendar buttons and .ics now sit in one "Sync & export" menu.
- **LINE:** when a parent asks for the latest lesson summary (สรุป), finished courses are no longer included, only courses in progress or about to start (ตาราง and ชั่วโมง already worked this way).
- **Back-office menu:** every section is open and has a plain heading (no fold-out blocks), the stars are quieter, and the menu search hides empty sections.
- **Colour palettes:** Classic, Academic, Pastel, Vibrant, Cool and Warm paper, each with light and dark versions.
  - Website visitors choose one in the footer or the menu.
  - Staff choose one in the back office from the new top-bar "Look" menu, which also holds light / dark / auto.
- **New courses:**
  - Vibe Coding Intensive 1–3 (VIB110/210/310)
  - Python Intermediate and Advanced (PY210/310)
  - AI Edge Computing (EDG250) and Physical AI (PAI320)
  - MMI Foundations / Intensive / English (MMI210/310/320)
  - CU-ATS Physics & Chemistry (ATS300)
  - Site search on every page: a search button in the header (and in the mobile menu; or press / or Ctrl+K) finds courses, articles and pages in one box, in Thai or English; links like ?find=IELTS open it straight away
  - LINE: typing "ค้นหา" / "search" plus a word (ค้นหา IELTS, ค้นหา หมอ, ค้นหา ม.4 คณิต) replies with the matching course cards and a button to the same search on the website; "ค้นหา" alone shows topic buttons; the chat menu has a search tile
  - Course finder redesigned (Programs page): one search box that understands Thai and English (ม4, หมอ, วิศวะ, IELTS, Python…), chips for grade, subject/goal and level — pick several at once — and every result in a scannable list grouped by subject (no more side-scrolling shelves); choices stay in the link
  - Intensive English: ENG160 (M.1–M.3, strong before M.4) and ENG260 (M.4–M.6: A-Level, IELTS, TOEFL)
  - Advanced Maths and Physics, one step above the existing intensive courses: MTH160 / PHY160 (M.1–M.3), MTH260 / PHY260 (M.4–M.6: A-Level, SAT, CU-AAT, TPAT3, CU-ATS)
  - CU-AAT requirements updated for EBA, Integrated Innovation and JIPP.
- **Your mentor:** every course window now says which kind of mentor we match and links to the right mentoring programme.
- **LINE course cards:**
  - New ready set "🚀 Coding with AI and robots", added to the library once by itself.
  - MMI and CU-ATS cards added.
  - A card with no description shows a helpful line instead of an empty box.
  - "Course details" opens in the chat's language (?lang=th|en). A course that no longer exists opens a short "ask us" window instead of an empty page.
  - Staff can press "Fill details from the website" to complete old cards.
- **News blog:**
  - An article can be marked 📌 Keep. Kept articles are never removed by the automatic clean-up; only an admin removes them, with "Delete for good".
  - New kept articles: learning paths for medicine, dentistry, pharmacy, nursing, engineering, business, computer engineering, AI & robotics, law, architecture and international schools, the Triam Udom M.4 entrance pathway, a CU-AAT / CU-ATS guide, student research and publishing (levels, why it matters, why students should do it), and test techniques for SAT Math, SAT Reading & Writing and IELTS.
- No stored record is changed.

## 6.5 r77.013 — 16 Dec 2026, 20:26 (Bangkok)

- **New: 🧪 Test LINE** (LINE → 🧪 Test LINE), for testing on the live site with nothing installed.
  - Pick any learner or parent and press ตาราง / ชั่วโมง / สรุป / เมนู, or "latest lesson summary".
  - You see exactly what LINE would answer them, in a phone preview, in Thai or English.
  - It also shows whether they are connected, which children the answer covers, and who lesson summaries go to.
  - Nothing is sent and nothing is changed.
- **See what was sent:** automatic messages (lesson summaries, reminders, changes) are now kept in full in the LINE chat, so staff can read exactly what the family got. Before, only the first line was kept.
- **Lesson summaries reach the family's LINE** even when the LINE is connected to the learner's record and the setting says "send to the parent" (or the other way round).
- No stored record is changed.

## 6.5 r77.012 — 16 Dec 2026, 20:14 (Bangkok)

- **Students list, redesigned:**
  - Each row shows a coloured initial, the parent and grade under the name, and a progress bar per course. Hours left turn orange at 5 h or less and red at 2 h or less.
  - A **Hours left** column shows the total across courses and the next lesson date.
  - The phone shows the parent's number when the learner has none, and tapping it calls.
- **Sort the students list:** name A→Z / Z→A, nickname, hours left (fewest or most first), next lesson, enrol date (newest or oldest) or most courses. The choice is remembered.
- **Connect LINE from the students list:**
  - Each row shows **✅ LINE connected** (learner / parent).
  - A row that is not connected shows a green **📲 Connect LINE** button. It opens the parent's code when the learner has a parent in the system, else the learner's own.
- **Everyone on LINE: "＋ Connect another child"** on a LINE that is already connected. It adds a brother or sister to the same LINE at once.
  - Nothing is sent and the parent is not asked again; it is recorded as confirmed by staff.
- **📲 LINE code window:** choose **💌 Invitation** or **🛡️ PDPA consent request**, in Thai or English, then one **Copy** button.
  - The PDPA text says what is sent, what data is used, that it is never shared or used for advertising, and how to withdraw ("หยุด").
  - It ends with the link and code, or "reply ยินยอม and staff will connect you".
- No stored record is changed.

## 6.5 r77.011 — 16 Dec 2026, 20:10 (Bangkok)

- **A parent with several children can connect them all on one LINE.** Before, if a parent sent a second child's code before tapping "ยินยอม", the second code replaced the first and only one child was connected. Now every code waits, and one "ยินยอม" connects them all ("Connected to A, B").
  - The same applies when staff ask a LINE contact to confirm, or connect someone directly.
- **Hours / schedule in LINE:** finished courses (all hours used, nothing booked) are no longer listed, the same as in Courses in progress. Lesson summaries still include them.
- **"Disconnect" is now behind a small ⋯ button**, away from "Send message", so it is not pressed by mistake. This applies on Everyone on LINE and on Lesson summaries & settings. It still asks before disconnecting.
- No stored record is changed.

## 6.5 r77.010 — 16 Dec 2026, 17:49 (Bangkok)

- **📲 LINE code: a full message ready to send, for each person.** The code window now writes the whole invitation with the parent's child (or the learner's) name, the tap-to-connect link and that person's own code, plus the Beta note. Staff press **📋 คัดลอกข้อความ (ไทย)** or **📋 Copy (English)** and paste it in a chat — nothing to fill in.
- No stored record is changed.

## 6.5 r77.009 — 16 Dec 2026, 17:30 (Bangkok)

- **See why someone got no answer in LINE.** When a person types ตาราง / ชั่วโมง / สรุป and gets nothing, their chat in the back office (LINE → Chats) now shows a ⚠️ note with the reason:
  - LINE refused the answer (with LINE's own error), so the person saw nothing;
  - the contact is hidden in the back office;
  - the LINE is not connected to a learner yet;
  - the person has not tapped "ยินยอม" yet.
- The LINE check box also shows "LINE refused an automatic answer" for 7 days after it happens.
- No stored record is changed.

## 6.5 r77.008 — 16 Dec 2026, 17:27 (Bangkok)

- **"ชั่วโมง" / "ตาราง" / "สรุป" in LINE show every learner connected to that LINE.** Before, when one LINE was connected to more than one person (e.g. a parent and a learner, or staff testing), the chat only read the first one, which could answer "No active course" even when the others had courses.
- When there really is no active course, the card now says who the LINE is connected to, and to ask staff to connect the right learner.
- No stored record is changed.

## 6.5 r77.007 — 16 Dec 2026, 17:17 (Bangkok)

- **LINE menu shows for every student again.**
  - People who had tapped a tab of an older menu were stuck on that old menu.
  - "Set this menu on LINE" now resets everyone known to the back office, and so do the start and end of a special menu.
  - After updating, press it once more. Students may need to close and reopen the chat.
- **No more false "this back office is a copy" alarm.** deepdistrict.si and its PythonAnywhere address are the same server.
- **See what customers got.** Automatic answers such as hours left or schedule now show their full wording in the LINE chat, so staff see exactly what the customer saw.
- **Courses in progress: sort.** Sort by learner, course, enrol date, hours left or days to the last lesson, either way. Each row also shows the enrol date and the days to the last lesson.
- **New course FDE310 — FDE: Forward Deployed Engineering with AI** (30 h, level 3, Coding with AI agents track). It has full details, is in the website highlights and in the back office. The "🌟 คอร์สหลัก" LINE card links to it.
- New LINE OA profile pictures for "DEEP District" in assets/images/line/profile-*.png. They are made with tools/render_line_profile.js.
- No stored record is changed.

## 6.5 r77.006 — 16 Dec 2026, 16:47 (Bangkok)

- **See everyone on DeepDistrict's LINE.** LINE gives the friends list only to verified (badge) accounts, so "Load LINE friends" found only people who had already written.
  - New: **📣 Send to every friend** (Everyone on LINE). One card goes to every friend of the account with a "tap to connect" button. Whoever taps shows up in the list at once; then press 🔗 Connect.
  - Before sending, it shows how many friends LINE counts and how many messages are left this month (from LINE itself).
- **Clearer LINE check box:**
  - It now says when LINE messages are refused because the saved Channel secret does not match. When that happens, no chats, menu replies or new people get in.
  - It also says when this back office is a copy (e.g. on this computer) and LINE sends people and chats to another address, with a button to open that back office.
- **Chat menu:** "📅 ตารางเรียน · ของลูก / ของฉัน" is on every version of the menu. People not connected yet are told to reply with the learner's name.
- **Special menu sender:** the "Give every button a name" error is fixed. Only the buttons that show count, and a button with a message but no name uses the message as its name.
- **Display (Aa):** the sliders no longer stick while dragging. Brightness now really makes the screen darker or brighter (50–140%).
- **Back-office menu, simpler:**
  - LINE is right under Home.
  - Only one group is open at a time (the one you are in).
  - The "recently opened" list is gone.
- **New ready-made card set "🌟 คอร์สหลัก DeepDistrict"** (added to the library by itself, no hours): IELTS, SAT Math, SAT EBRW, English for M.1 entrance (Suankularb · Prasarnmit), English for M.4 entrance (Triam Udom · Suankularb), STEM & AI research project, STEM & AI, Python Coding, VIBE Coding, FDE.
- The LINE menu page lists the new "เมนูทั้งหมด" button instead of "เว็บไซต์".
- No stored record is changed.

## 6.5 r77.005 — 16 Dec 2026, 16:09 (Bangkok)

- **LINE bottom menu has a new look.** Bright pastel cards with big, clear words, made for young learners and their parents.
  - The middle button is now **☰ เมนูทั้งหมด / All menus**. It opens the full chat menu, so nobody has to type "เมนู".
  - The website is still one tap away inside that menu.
  - The English menu has the same look.
  - To show it in LINE, press **ตั้งเมนูนี้ใน LINE** once (LINE → Lesson summaries & settings). People who chose English get the new English menu at the same time.
- **"Everyone on LINE" (was "Parents on LINE").** The page opens on everyone and shows the counts at the top (everyone · connected · not connected).
  - **📨 Ask them to connect** sends one short LINE message to everyone not connected yet, asking them to reply with the learner's name. Staff then press 🔗 Connect.
  - People who stopped the news, or already have a request waiting, are not asked.
  - Before sending, it shows how many LINE messages it uses and how many are left.
- **Display button (Aa) on the website and in the back office:**
  - brightness slider;
  - text-size slider;
  - font choice (standard · rounded · the device's own);
  - "Back to normal".
  - In the back office it is remembered on that computer. On the website it is remembered only if the visitor allowed preferences in the cookie settings.
- No stored record is changed.

## 6.5 r77.004 — 16 Dec 2026, 14:36 (Bangkok)

- **Urgent fix: the website opens again.**
  - In r77.003, pages opened at the hosting address were sent on to deepdistrict.si. The hosting company passes every visit through that same address, so deepdistrict.si kept redirecting to itself ("redirected you too many times").
  - That redirect is removed.
  - Links sent to customers still always use https://deepdistrict.si: the final link check on LINE and e-mail stays in place.
- No stored record is changed.

## 6.5 r77.003 — 16 Dec 2026, 13:38 (Bangkok)

- **No more stopping lesson news by accident.**
  - The "หยุดรับข้อความ" button is gone from the ☰ menu card. Stopping now lives in **⚙️ ตั้งค่า**, as a small grey line.
  - Stopping always asks "หยุดรับข่าวการเรียน?". The big button is **ไม่ใช่ · รับข่าวต่อ**; only **ใช่ หยุดรับ** stops.
  - Typing `หยุด`, `ยกเลิก` or `stop` also asks first.
- **Clearer language switch.** The menu card shows `🌐 ✓ ไทย | English`: the language in use is filled in, and the other one is tapped to switch. ⚙️ ตั้งค่า sits at the far end of the same row.
- **Connect LINE people without a code.** In ผู้ปกครองใน LINE, press **🔗 เชื่อม**, choose 👪 ผู้ปกครอง or 🎓 นักเรียนเอง, then tap the learner's name.
  - The connection is made at once. Nothing is sent to the person and no LINE message is used.
  - Choosing a parent connects the parent's record, which covers all their children.
  - The old "ask them to confirm" way is kept as a small link.
- **Everyone on the LINE account is pulled in automatically** when the page opens, 150 at a time until all are loaded. LINE allows the full friends list only for verified accounts; otherwise people appear as soon as they add or write to the account, and the page says so.
- **Links always go to https://deepdistrict.si.**
  - Every link sent on LINE, in e-mails, PDFs (verify QR), exam share links, calendar feeds, live-class links and sign-up links uses deepdistrict.si.
  - A final check before anything goes to LINE or e-mail replaces any hosting address (pythonanywhere.com, localhost) with deepdistrict.si, even in text typed by staff.
- No stored record is changed.

## 6.5 r77.002 — 16 Dec 2026, 13:09 (Bangkok)

- **LINE in English or Thai, any time.**
  - Customers tap **🌐 English** or **🌐 ภาษาไทย**, or type `EN` / `ไทย` / `language`. The replies, cards, buttons and ☰ menu card all switch.
  - The menu at the bottom of the chat switches too, using an English copy of DeepDistrict's own menu.
  - The first language comes from the language of the customer's LINE app.
  - The choice is kept in its own table; learner and parent records are not touched.
- **Staff can switch a customer's language in the chat inbox** with the small TH / EN button next to their name.
- **Chat-menu designer: English version made automatically.**
  - Step 3 has a collapsed "🌐 เวอร์ชันภาษาอังกฤษ" section with the English picture. Every word is filled in; type only to change it.
  - Not made for your own uploaded pictures or 2-tab menus.
- **Ready-made card sets in English.** New sets carry English names and lines. For sets already in the library, the library shows one line, "เติมภาษาอังกฤษ ›", which adds English and changes nothing else.
- **The coaching set is added to the library by itself, once.** If staff delete it, it stays deleted.
- Custom cards without English keep their Thai text, with English buttons.
- No stored record is changed.

## 6.5 r77.001 — 16 Dec 2026, 12:49 (Bangkok)

- **LINE chat inbox in the back office.** Open it from LINE → 💬 แชท, or from the sidebar → แชท LINE.
  - Every conversation is listed with an unread count.
  - Customer messages, automatic replies and staff replies are kept as history from this version on.
  - Staff can reply with text, ready-made phrases, or one tap: category menu / help me choose / enrol link / main menu.
  - Staff replies count toward the LINE monthly quota; automatic replies are free.
  - History is deleted only when staff delete it for one person.
- **Coaching & mentoring for university entry (M.2–M.6).** Six new services: the main programme, medicine & health, engineering & technology, business & economics, study abroad, and other tracks. Plus a new "แนะแนว" card set (`coach`).
- **TOEFL Junior (TFJ120)** is added to the English, international-tests and popular sets. Cards show no hours.
- **"Talk to staff" is always there.** It is under every automatic reply and on the help-me-choose card.
- **Chat menus are easier to rebuild.**
  - Each button can move up or down, be copied or be removed. Use "＋ เพิ่มปุ่ม" to add one.
  - The picture layout follows the number of buttons (2–6). There is a new 5-button layout.
  - **⧉ บันทึกเป็นเมนูใหม่** keeps the old menu and saves the changes as a new one.
- **Version shown with "beta"** in small type: in the sidebar, on the LINE pages, on the ☰ menu card and in the corner of the menu picture.
- **Fix:** the menu picture no longer shows "DeepDistrict" twice.
- **New version numbering:** a dot number after r77 (r77.001, r77.002 …).
- No stored record is changed.

## 6.5 r77 — 16 Dec 2026, 12:36 (Bangkok)

- **Ready-made course-card sets (12).** Find them in LINE → เมนูและคอร์สในแชท → ชุดการ์ดสำเร็จรูป.
  - The sets: popular, M.1 entrance, M.4 entrance, lower secondary, upper secondary, English, maths, science, international tests, TCAS & medicine, STEM & AI, research & innovation.
  - Tap ＋ to add one set, or "add all"; then 🚀 send it.
  - Nothing goes into the library until staff tap.
  - The cards show no hours.
- **Customers find courses without typing.**
  - A colourful category menu opens from "📚 เลือกหมวดคอร์ส", which is under every reply and on the ☰ menu card.
  - **🧭 ช่วยเลือกให้** asks one question (the learner's level) and shows only the 2–4 categories that fit.
  - "All courses" opens the full catalogue on the website instead of filling the chat.
- **Short words, Thai or English, mistakes forgiven.**
  - Examples: `course` / `คอร์ส`, `math` / `คณิต`, `m1` / `ม.1`, `ielts`, `ai` / `เอไอ`.
  - Capitals, spaces, dots, small typos (`maht`, `คนิต`) and English typed on a Thai keyboard (`ทฟะ้`) all work.
  - Ordinary chat (`สวัสดีค่ะ`) still goes to staff.
- **Bottom-of-chat category menu.** The menu designer has a new ready-made "📚 หมวดคอร์ส" (6 picture buttons), so the categories stay on screen all the time.
- **Welcome for new friends who have not registered.** The welcome offers: help me choose, browse categories, enrol, talk to staff. Families already at the centre get a small "connect" link.
- **Tomorrow's lesson reminder is a graphic card.**
  - Big date and time, place (or Zoom), teacher, and hours left.
  - Buttons: ตารางเรียน / ชั่วโมง / แจ้งลา.
- **12 new courses in the catalogue:** MTH120, ENG120, SCI130, SKM110, SKM140, CHM230, BIO230, STM120, ENG140, MTH115, MTH145, TOF200.
- No stored record is changed.

## 6.5 r76 — 16 Dec 2026, 12:08 (Bangkok)

- **Lesson summaries on LINE are a graphic card.** Applies to the automatic summary after each lesson and to the `สรุป` reply.
  - Coloured header with the learner, course, date and a "came / did not come" badge.
  - Blocks for what was done, notes / homework, hours left with a progress bar, and the next lesson.
  - Buttons: ตารางเรียน · ชั่วโมง · open DeepDistrict.
  - Pictures still follow the card, and PDF links follow as a short text.
  - E-mail keeps the text version.
- **No more Windows "Security Warning" for new kits.** The kit menu adds a Desktop icon **อัปเดต DeepDistrict**. After downloading a new kit zip, double-click the icon: it finds the newest kit in Downloads, marks it as yours, unpacks it and opens the menu. No Extract All, no warning.
- No stored record is changed.

## 6.5 r75 — 16 Dec 2026, 12:01 (Bangkok)

- **Every automatic LINE reply is now a graphic card with buttons** — no more plain-text lists of words to type:
  - welcome for new friends: greeting card with 4 big buttons (courses, enrol, connect, talk to staff);
  - `ตาราง`: next 3 lessons per course, the next one highlighted;
  - `ชั่วโมง`: big "hours left" number, done / total and a progress bar per course;
  - talk to staff, "not connected yet", wrong / expired code, under-10, "no thanks", course interest: small cards with a matching button.
- Each card has buttons for the other services and the tap-buttons row underneath.
- The old plain-text service list ("บริการทาง LINE ของ DeepDistrict …") is removed.
- No stored record is changed.

## 6.5 r74 — 16 Dec 2026, 11:58 (Bangkok)

- **LINE library.** Every chat menu and set of course cards is saved in one library: send it again, edit, copy or delete (behind ⋯, always asks first). The LINE page opens on a simple home: 3 steps, what is live now, the library, and how customers call each item.
- **Words customers type.** Any library item can have its own word (e.g. "โปร"); `เมนู` replies with a graphic card of big buttons plus a button for every word; every automatic reply now carries tap-buttons.
- **Links use deepdistrict.si**, never the pythonanywhere address.
- **Enrolment form tied to LINE.** "📝 สมัครเรียน" in a chat gives the customer their own link: no LINE ID to type, refilling it corrects the first form, they get a "received" note, and staff answer in the same chat. Staff can correct contact details; the forms page explains the 3 ways to hand the form out, with a QR code.
- **Stopped / reconnect.** People who typed หยุด show as "หยุดรับแล้ว" in LINE contacts with an "ขอเชื่อมใหม่" button; customers can type เชื่อมอีกครั้ง. Stop now stops every person linked to that LINE. Connected / stopped / how-to messages are graphic cards with buttons.
- **Safer lists.** The 🗑 buttons on the enrolments list and the student page are gone or moved into a ⋯ menu; removing always asks first.
- **Sidebar.** Each group has a solid coloured header bar, clear gaps, and a marked active item (light and dark).
- When LINE refuses a menu, the message now shows LINE's exact reason.
- No learner, lesson, payment or settings record is changed by this update.

## 6.5 r73 — 16 Dec 2026, 11:23 (Bangkok)

- **Fixed: LINE course cards page froze Chrome.** Each redraw stacked the click handlers again, so one click ran many times — courses were added twice or more, buttons misbehaved, and the browser became unresponsive. Handlers are now set once.
- **Fixed: "Chosen people" picker** did not open when sending course cards; sending now asks once and sends once.
- A course can only be added once; unsaved card changes are kept when switching between the four LINE tools.
- "One colour for all cards" shows which colour is in use; swatches have a ring so dark colours are visible in dark mode.
- **Sidebar groups are easier to tell apart**: each group is its own panel with a colour edge, a bold heading and an icon (light and dark).
- Course groups in the card checklist have clear sticky headings.

## 6.5 r72 — 16 Dec 2026, 11:09 (Bangkok)

- **New LINE page "LINE menu & course cards"** (LINE → 📲) with four tools: rich menu, course cards, auto reply, enrolment forms.
- **Rich menu wizard** in 4 steps with a phone preview: 6 picture styles (incl. bold block, minimal), 9 colour themes + your own 3 colours, 5 fonts, 5 button layouts (6 / 1 big + 3 / 4 / 3 tall / 2 big), and an optional **2-tab menu** (tab A your courses, tab B the usual services) switched in LINE.
- **Course cards (Flex carousel)**: up to 10 cards, 5 templates, title size, button style, colours per card or one for all; send to everyone or chosen parents. Buttons: Enrol, Course details, Ask.
- **Auto reply with quick-reply buttons**: when someone types words like "คอร์ส", LINE answers with a button per course; "คอร์ส CODE" sends that card.
- **Online enrolment form** (`/pages/enrol.html`) opened from the cards; requests land in the back office (new / contacted / done, staff note). It never adds learners by itself.
- **Back-office sidebar**: search menus (Ctrl+K or /), ⭐ pinned menus, recently opened, compact icon mode.
- No existing records are changed; new settings and enquiries are stored separately.

## 6.5 r71 — 16 Dec 2026, 10:43 (Bangkok)

- **Courses in the learner list.** Learners → the "Courses now" column lists each course being taken (code · name · hours left,
  tap to open it) and the finished ones by name; the search box also finds learners by course.
- **Choose courses for the LINE menu.** Step 2 → "📚 Courses on the menu": tick up to 5 courses from the course list and they fill
  buttons 1–5 (button 6 stays for questions); long course names are shortened on the picture.
- **Check with LINE.** A new "🔍 Check with LINE" button asks LINE which menu everyone gets and which menu each linked person
  sees now (special / normal / none) — read-only. It warns when LINE has no menu for everyone.
- **Tell them in the chat (optional).** Step 5 sends a short chat message with the new menu, so people open the chat and see it
  (counts towards the LINE message plan; changing the menu alone does not). A note explains that menus show only in the LINE app
  on a phone or tablet, after the chat is opened again.
- **Update log redesigned**: a summary card (installed release, total, this month, minor fixes), filters (all / new features /
  minor fixes), a timeline grouped by month, each change with its headline, and long releases folded behind "show all".

## 6.5 r70 — 16 Dec 2026, 09:02 (Bangkok)

- **Gen Z picture styles for LINE menus**: "Picture style" chips under the occasions — 🔥 Pop (neo-brutalist bento: cream dot grid,
  bright tiles with thick black outlines and hard shadows, HOT stickers), 🌌 Neon (dark glass with glowing colour blobs and grain,
  gradient headline), 🍬 Pastel (soft Y2K gradients, white rounded tiles, sparkles) and the earlier Classic. Course menus start in Pop.
  The AI image prompt follows the chosen style.
- New self-hosted font **Kanit** (Cadson Demak, SIL OFL 1.1) — 600, 800 and 900 italic — for the bold type on the pictures.

## 6.5 r69 — 16 Dec 2026, 08:59 (Bangkok)

- **New course SKT140 — English for the M.4 entrance · Suankularb (GATE / EPLUS+) & Triam Udom** on the website (Programs →
  Standard Tests & Admissions) with modules, outcomes and the test facts; it appears in the back office course list too.
  IELTS (IEL200), SAT Math (SAT210), SAT EBRW (SAT220), Physics M.1–3 (PHY130) and M.4–6 (PHY230) were already in the catalogue.
- **Ready-made LINE course menus** (Festival menus → 📚 Recommended courses → step 2): ✨ Recommended · 🇬🇧 English ·
  🎓 IELTS · SAT · 🔬 Physics · Maths · 🤖 AI · STEM · 🏫 M.1 / M.4 entrance. One tap fills the six buttons, the headline and the picture;
  every button can still be changed. A course that is closed falls back to a message to staff.

## 6.5 r68 — 16 Dec 2026, 08:51 (Bangkok)

- **Course menu in LINE.** The festival / special menu can now show chosen courses instead of the six normal buttons:
  new occasion "📚 Recommended courses", step 2 "The six buttons" → *Choose courses / my own buttons*. Each of the six buttons is a
  course from the back office (opens its page on the website; a course added only in the back office sends "สนใจคอร์ส …" in the chat),
  a free test, a normal button, or your own message to staff. Name, small line, icon and a 🔥 "Popular" badge per button; the picture is drawn to match.
- Ready set: English M.1 / lower secondary (ENG130) · English for the M.4 entrance (Suankularb / Triam Udom, a message to staff) ·
  AI Innovation (INNO) · STEM AI (EDG220) · free M.4 practice tests · talk to staff. The top band opens all courses.
- LINE replies to "สนใจ…" messages with a short thank-you so the family knows staff will answer.
- Promotion links can also be a page of our own website ("/pages/…").

## 6.5 r67 — 16 Dec 2026, 08:44 (Bangkok)

- **🎉 Festival & special LINE menus.** LINE and notifications → a new section under the normal menu. Make a second
  menu for New Year, Chinese New Year, Songkran, back to school, exams, Mother's / Father's Day, Loy Krathong,
  Christmas, a promotion, or your own occasion:
  - the picture is drawn for you (headline, small line, festive decoration, the same six buttons) — 🎲 for another
    decoration, or use your own picture (a ready prompt for AI image tools is included);
  - an optional promotion button with a link: tapping the headline band opens it;
  - send it to **everyone on LINE**, or to **chosen people** (search, all parents, all learners, LINE friends not
    linked yet) — everyone else keeps the normal menu;
  - an optional last day: after it the normal menu comes back by itself; "Back to the normal menu now" any time.
- Only LINE settings change; no learner, lesson or payment records are touched.

## 6.5 r66 — 16 Dec 2026, 08:07 (Bangkok)

- **📤 Send to LINE (beta).** Every document (learner report, receipt, schedule, enrolment confirmation, payment
  notice) has a new admin button: the document is turned into a picture and sent to the parent and the learner on
  LINE with a short message. Choose who gets it and edit the message first; people without LINE get it in the
  inbox / by email.
- The picture carries a small note at the bottom, in Thai and English: "Beta version · made automatically by our
  system (please confirm the latest, correct information with our admin)". The message says the same.
- Fixed: PNG / PDF export failed on reports that show moved or replaced lessons (a colour the picture library
  could not read). Exports now convert those colours first.
- Nothing in the centre's records changes; the picture is stored like any other LINE attachment.

## 6.5 r65 — 16 Dec 2026, 07:59 (Bangkok)

- Signature: **"Admin" is now the default.** A new signature starts with the words "Admin", the signer's name
  "Admin" and the Admin quick pick already chosen — documents go out from the admin. A saved signature keeps its own name.
- Choosing another quick pick (ครูหนุ่ม, KruNuum, แอดมิน) also changes the name under the line when that name was a quick pick.

## 6.5 r64 — 16 Dec 2026, 07:50 (Bangkok)

- Signature → "From the name": **quick-pick buttons** ครูหนุ่ม · KruNuum · แอดมิน · Admin. One tap puts the words
  in the box and draws all the handwriting styles for them (Thai words get the Thai handwriting fonts).
  If the signer's name is still empty, it is filled in too.

## 6.5 r63 — 16 Dec 2026, 07:46 (Bangkok)

- **Signatures that look truly handwritten.** "From the name" now offers 16 handwriting styles at once
  (20 handwriting fonts: 16 for English, 4 for Thai). Each one is drawn the way people really sign: a natural slant,
  a slightly rising line, squeezed letters, sometimes a bigger first letter, an uneven baseline and a pen
  flourish (underline swoosh, loop back, tail, double line) that is thin at the ends and full in the middle.
- **🎲 New styles** makes a fresh set every time it is pressed; the one you picked stays in the first box.
- Thai words get four Thai handwriting fonts, each drawn four different ways.
- Choice cards draw at half size, so they appear quickly. Nothing else changed; no records are touched.

## 6.5 r62 — 16 Dec 2026, 07:01 (Bangkok)

- **Signature on documents.** Settings → ✍️ Signature on documents: make a signature from the signer's name
  in six handwriting styles (Thai and English), sign on the screen with a finger, pen or mouse, or upload a
  photo of a real signature (paper turns transparent). Choose the ink colour and see a live preview.
- The signature appears above the signing line on reports, receipts and timetables, with the signer's name
  and position under the line. The seal is unchanged.
- Admin only; stored as a small PNG in settings (no learner records are touched). Remove it any time.
- Handwriting fonts self-hosted under the SIL Open Font License (Great Vibes, Allura, Charmonman, Sriracha).

## 6.5 r61 — 16 Dec 2026, 06:35 (Bangkok)

- **LINE consent card**: the PDPA invitation is now a designed LINE card (Flex Message) instead of plain text — logo
  picture, what is sent (summaries, reminders and changes, hours left), what is used and how to stop, and big buttons
  "✅ ยินยอม" / "ไม่ยินยอม" (or "ไม่ใช่" for a staff match), plus a link to the privacy policy. The buttons send the same
  words as before, so answers are handled exactly as typed ones. Quick-reply buttons stay as well.
- **LINE menu (rich menu) built in**: a ready-made 6-button menu under the chat — Schedule, Hours left, Lesson summary,
  Free practice tests, Website, Talk to our staff. One press in the back office (Lesson summaries & LINE settings →
  Menu in LINE, or the ⚡ status box) creates it, uploads the picture and shows it to everyone; press again to replace,
  or remove it. "Use my own picture…" accepts any picture (fitted to 2500 × 1686, under 1 MB), and a ready prompt is
  included for making one with an AI image tool. Menus made by hand in LINE OA Manager are left alone.
- New LINE words: "สรุป" (latest lesson summary for linked people), "ติดต่อเจ้าหน้าที่" (polite reply; staff answer in
  the chat). People not linked yet who press Schedule / Hours / Summary are told how to connect.
- The LINE status box also shows whether the menu is set (with a "set it automatically" button).
- **Back-office menu regrouped by daily work**: Today's work · Students & courses · Payments & reports ·
  LINE & notifications · Tests · Website · Settings & data, each with an icon and a line between groups.
- **Seal**: back to the original D mark in the circle.
- Pictures: `node tools/render_line_art.js` (assets/images/line/). New endpoint `POST /api/line/richmenu` (admin only).
- No data is changed.

## 6.5 r60.1 — 16 Dec 2026, 06:04 (Bangkok)

- **Logo put right everywhere**: the logo is the owner's "DEEP [D]ISTRICT" under the glowing horizon. The r54 file has
  white letters, which did not show on a white background, so r54 left them out. Now rebuilt as a sharp vector with the
  letters traced from the owner's file: light letters (ice blue → white → soft pink) for dark backgrounds, deep blue →
  violet letters for light backgrounds and paper. Transparent background. Used in the site header and footer, back-office
  sign-in, reports, documents, exams and the link-preview image (og-image).
- **Official seal (circle stamp)**: now shows the horizon arc, the D and the DEEP DISTRICT letters of the logo.
- Masters: `assets/images/brand/logo-horizon.svg` and `logo-horizon-white.svg`; PNGs from `node tools/render_logo.js`.
  Logo links carry `?v=601`, so browsers fetch the new files.
- No data is changed.

## 6.5 r60 — 15 Dec 2026, 21:48 (Bangkok)

- **Clearer back-office menu**: the staff menu is now grouped by job — Students & parents · Timetable & teaching ·
  Payments & courses · LINE & notifications · Tests & online classes · Website · Reports & system. Rarely used groups
  start folded; each group remembers open/closed, and a folded group shows the total of its badges. The heading above
  each page says which group it is in. Learners' and parents' menus are unchanged.
- **LINE connection is checked automatically** whenever "Parents on LINE" or "Lesson summaries & LINE settings" opens:
  account and token, webhook on and pointing here, channel secret, last message received, messages this month.
  Each problem has a fix button (⚡ Fix automatically / paste a new token). New read-only endpoint `GET /api/line/check` (admin only).
- **LINE pages joined by tabs**: Parents on LINE · Lesson summaries & settings · My notifications. "How it works" is
  folded at the bottom; lesson summaries are now at the top of the settings page.
- No data is changed.

## 6.5 r59 — 15 Dec 2026, 21:29 (Bangkok)

- **Connecting LINE without codes**: the LINE welcome now asks parents to type the learner's full name (no 6-digit
  code). When someone writes a learner's name or a phone number that is on file, LINE contacts shows
  "💡 Looks like … — ✓ Yes, send confirmation" (a learner with a parent suggests the parent). One click, then the parent
  taps ยินยอม. Nothing is linked automatically.
- **Menu badge**: "LINE contacts" shows how many new people are waiting to be matched and appears under Everyday when
  there are any.
- 6-digit codes still work (portal "Connect LINE", the learner page) but are now only a backup.

## 6.5 r58.2 — 15 Dec 2026, 21:24 (Bangkok)

- LINE automatic replies are quieter and more formal: ordinary messages get **no** automatic answer (staff reply in
  the LINE OA chat); only exact words get one — "เมนู/menu" (list of services), "ตาราง/schedule", "ชั่วโมง/hours", "หยุด/stop".
  People not yet connected get a formal welcome at most once a week. "Lesson" or "hour" inside a normal sentence no
  longer triggers a reply.
- The LINE test-message error now says where Connect LINE is (Notifications → My settings & LINE), in Thai and English.

## 6.5 r58.1 — 15 Dec 2026, 20:58 (Bangkok)

- LINE settings: the token is checked with LINE **before** it is saved (a wrong or expired token is refused with a clear
  message), the channel secret must be 32 characters, and the browser can no longer fill a saved password into the token
  field. The form says which LINE Developers tab each value is on.

## 6.5 r58 — 15 Dec 2026, 20:43 (Bangkok)

- **⚡ Set up LINE automatically** (Notifications & LINE, admin): with the saved Channel access token the website
  checks the token, fills in the LINE ID, sets its own webhook URL in LINE and reports whether "Use webhook" is on —
  no copying of URLs. Runs automatically right after the LINE settings are saved. Must be pressed on the live website (https).
- **LINE → website** status: shows when the last message from LINE arrived, so it is easy to see the webhook works.
- **⬇️ Load all LINE friends** (LINE contacts): brings in the LINE name and picture of every current friend of the
  account (150 per press). LINE allows this only for verified / premium accounts; otherwise a clear note explains that
  people appear when they add or write to the account.
- Calls to LINE for these run without holding the site lock. Admin only. No existing records are changed.

## 6.5 r57 — 15 Dec 2026, 20:29 (Bangkok)

- **LINE contacts** (new menu, admin): everyone who added or wrote to the centre's LINE account, with their LINE name,
  picture and last message. Filter (to match / waiting / connected / all / blocked us / hidden) and search.
- **Match to a parent or learner**: choose the person (a parent covers all their children; under-10 learners must be
  matched through the parent), tick "I checked in the chat" and send ONE confirmation message with "ยินยอม / ไม่ใช่"
  buttons. They are connected only after they tap ยินยอม (PDPA consent recorded); "ไม่ใช่" cancels.
- **Hide / Show again / Delete** a contact. Hide stops automatic replies and messages (and any connection); Delete removes
  the LINE name, picture and last message (consent records stay as proof). Blocking is done in the LINE OA app.
- **Send pictures and PDFs on LINE**: the Send window (from LINE contacts, a learner's page, or Notifications) can attach
  up to 4 pictures / PDFs. Pictures show in the LINE chat (shrunk in the browser first); PDFs go as a private link.
  Files sit behind a long random link that stops working after 90 days, when the file is removed.
- **Lesson log: optional picture / PDF** that goes out with the automatic lesson summary (e.g. a photo of the work).
- Contact endpoints are admin-only; teachers may upload files only for their lesson summaries.
- Privacy notice updated (LINE contacts and files). No existing records are changed.

## 6.5 r56.1 — 15 Dec 2026, 13:53 (Bangkok)

- **Test data for trying the system for real.** `tools/test_data/test-2-learners.json`: two fictional learners with
  their parents and a test teacher — เตย (M.5, IELTS IEL200, Tue/Thu 17:00–18:30) and ภู (P.4, age 9, Scratch SCR090,
  Sat 10:00–12:00) — with lessons from 1 Dec, some already logged with activities, and payments. Add it with
  More menus → Data → Add records from a file; every record is tagged "Example", so More menus → Data →
  Remove all example data takes it all out again. Nothing already in the system is changed.
- Example (test) learners and parents can now get a sign-up link (to try the parent pages) and appear in the
  People & LINE list with their "Example" tag. Example lessons still never go to the Google Calendar.

## 6.5 r56 — 15 Dec 2026, 13:50 (Bangkok)

- **Lesson summaries on LINE, automatically.** When a teacher saves the lesson log (📝), DeepDistrict waits a few
  minutes (default 10, time to fix a typo) and sends a short summary to the parent's LINE: date and time, attended
  or not, what was done, note / homework, teacher, hours used and left, next lesson. Lessons recorded automatically
  are not sent; a later edit is not sent twice ("Send again" re-sends). The lesson log shows where it will go
  ("📲 Summary goes to parent … on LINE in 10 min"). Settings (More menus → Notifications & LINE → Lesson summaries):
  on/off, to parent / learner / both, wait time, absences. Each person can switch summaries off in their own settings.
- **Connecting LINE is easy.** Staff press "📲 LINE code" on a learner's page or in the People & LINE list: a QR to
  scan, the code (valid 7 days) and a ready message to copy into a chat. Parents can also press "Connect LINE" on
  their home page. The People & LINE list shows who is connected, with search.
- **PDPA consent, one tap.** After the code, LINE shows a short, friendly note (what is sent, what is used, how to
  stop, link to the privacy notice) with "ยินยอม / ไม่ยินยอม" buttons. Nothing is linked or sent before "ยินยอม".
  Each agreement and each stop is recorded (who, when, which notice, how). Stop any time: type "หยุด"/"stop",
  Disconnect in the portal, or block the account. Learners under 10 are connected by a parent. People linked before
  this release get no LINE messages until they tap "ยินยอม" once. Too many wrong codes from one LINE account are
  blocked for an hour.
- **Send a message.** Admins send to chosen people, a whole course (parents and/or learners), everyone connected,
  or every friend of the LINE account. People without LINE see it in their inbox (and email if set up).
- Privacy notice: new section "Lesson news on LINE". No stored records are changed: links, consents and summary
  status are kept in their own new tables.

## 6.5 r55.3 — 15 Dec 2026, 12:13 (Bangkok)

- **Full version number everywhere.** The back office (side menu, sign-in screen, Update log) cut the dot
  number off — "v6.5 r55" instead of "v6.5 r55.2". It now always shows the full number, and the Update log
  reads "Release 55.3 (v6.5 r55.3)".
- Windows tools (Fix-All, Cleanup, the kit menu's clean-up) now understand dot numbers, so
  "…r55.2.zip" counts as newer than "…r55.zip" and the newest download is always the one kept and used.

## 6.5 r55.2 — 15 Dec 2026, 12:02 (Bangkok)

- **Lesson log: ready-made picks.** Two one-tap buttons at the top: **↺ Same as last lesson** (copies what was
  logged for this learner's previous lesson) and **⚡ My usual** (the teacher's most-used activities; at first:
  review, new content, exercises, homework given). **✕ Clear** empties the choices.
- Choosing nothing is fine — the lesson is still saved as learned / did not come. The button then reads
  "📝 Edit log", so the teacher can come back and fill it in or change it any time.
- Checked as a teacher on a copy of the data: sign-in ~0.4 s, the log opens in under 0.1 s, saving takes
  under 0.2 s (phone and computer).

## 6.5 r55.1 — 15 Dec 2026, 11:54 (Bangkok)

- **Quick lesson log for teachers.** "Mark done" and the new "📝 Log" button open one small window: tap
  **Learned** or **Did not come**, tap what you did (16 common choices: review, new content, vocabulary,
  grammar, reading, listening, speaking, writing, exercises, practice test, answers, homework checked/given,
  Q&A, coding, hands-on), add your own item if needed (it is remembered for next time, marked ★), and an
  optional note or homework. Save — done in a few taps. "Edit log" changes it later.
- The lesson's activities show as small tags in the course page, the lessons log and the parent's
  "Recently learned". Lessons recorded automatically can be logged properly with "📝 Log".
- **Release numbers.** The update log now reads "Release 55", "Release 55.1" (minor update) with the full
  version beside it. New features = a new release number; small changes = a dot number.
- Existing lessons are not changed; activities are a new optional field.

## 6.5 r55 — 15 Dec 2026, 11:44 (Bangkok)

- **Lesson notes are right.** A lesson that was moved or cancelled no longer shows "Regular lesson (recorded automatically)". Every lesson marked as learned shows "Regular lesson" (or "… (recorded automatically)"). Stored records are not changed; a future move also clears the automatic text.
- **New tabs.** The website's sign-in buttons open the back office in a new tab, and the back office's website links open the website in a new tab.
- **Update log.** A new admin menu, "Update log", lists every version with its full number, date and time (Bangkok) and what changed, with search. Past entries got their exact release time. Small fixes from now on get a dot number (e.g. r55.1).
- **Student record.** New fields: photo, date of birth (age shown), contact number, school, grade and expected goal. Parent details on the student form create and link a parent account automatically, so the parent can see the timetable. Without parent details, the screen and the log say so, and a parent can be linked later.
- **A colour for every learner's course.** The calendar gives each student + course its own colour, the same as Google Calendar's event colours, in the order each one started. The colour key shows nickname · course code.
- **Fresh news.** Four new posts (13–15 Dec 2026) and only the 10 newest published posts are kept. A starter post that is not ready is kept for review and never stops the site from starting.

## 6.5 r54 — 15 Dec 2026, 10:20 (Bangkok)

- **Google Calendar updates within seconds.** With the instant update (⚡ Google Calendar) connected, a lesson change is written to Google about 4 seconds after saving. A box in the corner shows "Updating… / Updated / Failed — Try again". When automatic updates are off, it asks "Update Google Calendar now?". The calendar page shows a status bar with **Update Google Calendar now**, and a plain message when Google refuses (for example, a key that no longer works).
- **No more duplicate copies from old calendar links.** A calendar link that was stopped or replaced now returns an empty calendar, so Google clears the old copy by itself. The link screen warns to add each link only once, and not together with the instant update.
- **Parents see every child's lessons on one page.** The home page gets "All my children's lessons": the next 4 weeks, one colour per child, with a filter for each child.
- **New logo.** The D and swoosh are redrawn as a sharp vector with depth (raised edge, bevel light, swoosh cut through cleanly) on a transparent background. Every logo file, app icon, favicon and the share image was rebuilt. The official stamp uses the new mark in one ink.
- **Blog keeps only the 10 newest posts.** Older published and archived posts are removed automatically, along with their old copies in the history archive. Each news source keeps its 10 newest headlines. The database file shrinks once afterwards. Drafts, posts in review and scheduled posts are never touched; the centre's records stay protected as before.

## 6.5 r53 — 14 Dec 2026, 18:48 (Bangkok)

- **Many sign-ins at once no longer slow the site:** the password check now runs outside the site's shared lock
  (at most 4 at a time). Test: 60 sign-ins at once — other pages answered in 6 ms (before: up to 4.6 s).
- **Change / skip lessons — simpler screen that saves:**
  - **Tap a lesson** in "New timetable" to skip that day (no class); the lessons after it move on by one. Tap again
    to put it back. Skipped days show as a red dashed "no class" box.
  - The left side is short: 1 No class on · 2 Reason · ⚙ Change days & times, start date (folded away).
  - Reasons are one dropdown (grouped: teacher, learner, parent, technical, centre) plus a details box —
    the same in every lesson form.
  - "What changes" lists only the lessons that change. On phones the timetable comes first.
  - Save is never silently greyed out: it says what is missing (nothing changed yet / choose a reason / days),
    and shows an error if saving fails.
- Existing records are not changed.

## 6.5 r52 — 14 Dec 2026, 18:31 (Bangkok)

- **Create a new account (self sign-up), approved by an admin:** More menus → **Sign-up requests** has a switch that
  shows or hides "Create a new account" on the sign-in screen (off by default). Students and parents fill in a short
  form (no password). Nothing is added until an admin approves; approving adds one new person and sends a one-time
  link to their email to create their own password (without email set up, the link is shown to the admin to send
  privately). The form gives the same answer whether or not an email has an account; a second request for the same
  email never replaces the first; an email that already has an account cannot be approved; nobody can ask to be staff.
  Admins get one alert per hour when requests arrive. Requests are not kept in the permanent archive.
- **LINE contact:** "Chat with us on LINE" (https://lin.ee/32rcXU1) on the website buttons, the contact page with the
  LINE QR code, course details, and the back-office sign-in and sign-up screens (QR + button).
- **Security check fixes:** learners can no longer download a test paper before the test opens, for live-only sets or
  sets under review; sign-in attempts are also limited per visitor address (no trying one password on every account);
  teachers can email only their own learners and parents; new records need a plain id; search results escape ids.
- Existing records are not changed.

## 6.5 r51 — 14 Dec 2026, 17:46 (Bangkok)

- **Sign-up links (secure accounts):** staff no longer type passwords for learners or parents. On the person's page,
  **✉️ Sign-up link** makes a one-time link (valid 7 days) where the learner / parent creates their own password.
  If email is set up, the link is emailed and never shown to staff; otherwise it is shown once to copy and send privately.
  **New password link** does the same for an existing account. The server refuses staff-set learner / parent passwords.
- **Learners and parents see only their own things:** the menu no longer lists staff pages; the calendar has no
  student filter for learners, and "All my children" for parents. All data was already filtered on the server
  to the learner's own courses (parents: their children's) — checked again.
- Existing records are not changed.

## 6.5 r50 — 14 Dec 2026, 13:21 (Bangkok)

- **Kit menu:** press a number directly (no Enter; 1 then 0 = 10), or move with ↑ ↓ and press Enter. Typing still works.
- **Make a test with AI:**
  - **Total questions** box (and 10 – 100 quick buttons): the total is shared out over the parts in their present
    proportions; change any part afterwards. Each part shows its share in %.
  - **Question plan** under the parts, updated as you type: questions, % and minutes by part, by subject, by
    difficulty, by CEFR level (English) and by class level.
  - **Difficulty** is typed as % (easy / medium / hard) with quick mixes and the number of questions for each.
  - **English level mix (CEFR)** Pre-A1 – C2 in %, ✨ Auto from the levels, track (EP / MEP / gifted) and the test.
  - **Visuals per part:** tables, charts, diagrams, maps / floor plans, notices / posters / adverts / flyers,
    timetables / menus, forms / tickets, emails / messages, infographics, pictures, geometry figures, graphs —
    chosen automatically for the kind of part and editable.
  - **Deeper prompt:** the AI first studies the target exam, level, school and track (structure, wording, passages,
    visuals, distractors and traps, how the track and school change the paper), writes that analysis and the question
    plan into the teacher note, then writes to the exact numbers per part, difficulty and CEFR, using the visuals.

## 6.5 r49 — 14 Dec 2026, 12:48 (Bangkok)

- **Make a test with AI, redesigned (English and Maths first):**
  - **Ready-made tests** (114) in tabs with a search box: school unit, midterm and final tests for every level, O-NET,
    M.1 / M.4 entrance (regular, gifted, EP/MEP), TCAS (TGAT1, TGAT2, TPAT3, A-Level English, Maths 1 and 2), SAT
    Reading & Writing and SAT Math, IELTS Academic and General, TOEFL iBT / Junior / Primary, Duolingo, Cambridge
    YLE to C1, CU-TEP, TU-GET, IGCSE, A Level, IB, AP, SSAT, ISEE, AMC, Kangaroo and olympiad styles. Each one shows how
    sure its structure is (official / widely reported / suggestion) and fills in every menu; then add or remove anything.
  - **✨ Auto** fills content, parts, what to measure and question style from the chosen subjects and levels.
  - **Several subjects, levels and schools at once** (86 schools with a search box), plus tracks.
  - **Content tree** — about 1,100 points for English and Maths from P.1 to university, filtered by the chosen levels,
    with search, tick-a-heading-to-tick-all and counts.
  - **Parts table** — each part has its own subject, answer format (incl. 3-choice and speaking), number of
    questions, minutes and style; add, remove and reorder. The prompt follows the parts exactly.
- **Live class:**
  - The join link is the centre's own short address **deepdistrict.si/live** (never the hosting address); the share
    screen shows a large QR code, the link and the code. The teacher panel has **Copy join link**, **Copy invite
    message** and **🔄 New code**.
  - Every class gets a code never used before; a code works only for a running class started in the last 12 hours;
    10 wrong codes in 10 minutes make a learner wait.
- **Question sets — how learners take it:** "live class AND on their own" (as before) or **"only in a live class with
  the teacher"** — Online tests and the share link stay closed for that set; it runs only when the teacher goes live.

## 6.5 r48 — 14 Dec 2026, 12:16 (Bangkok)

- **Make a test with AI** is now its own page with three clear steps (Everyday menu, and the 🤖 button on Question sets):
  1. **Choose** from separate menus — subject (English, Maths, Science, Physics, Chemistry, Biology, Earth & space, Thai,
     Social studies, Computing, Aptitude), level (P.4 – M.6, university), content points for that subject and level,
     what to measure, question style, answer formats with how many of each, difficulty, purpose / exam (school, O-NET,
     school entrance, TCAS TGAT/TPAT/A-Level, olympiads, English tests, SAT/IGCSE …), target school, track, time,
     languages and extras. Every menu also takes the teacher's own words; a live summary sits beside the menus.
  2. **Summary & copy** — a plain summary of the choices and one button that copies the prompt and opens Claude.ai
     (or copy only / save as .txt). The prompt asks Claude for a deepdistrict-test.json file.
  3. **Import** — choose or drag the file in; it is checked first, then imported as "review".
  The detailed exam-guide builder is still there under "Advanced". New question subjects: Social studies, Computing,
  Aptitude (teacher's own tests).

## 6.5 r47 — 14 Dec 2026, 11:44 (Bangkok)

- New menu item **Make a test with AI** (More menus › Tests & classes): opens the exam builder straight away —
  choose the exam, copy the prompt (or **Copy & open Claude.ai**), let Claude write the test as a .json file,
  then paste or open it in step 2, Check and Import. The same dialog is on Question sets
  ("🤖 Make a test with AI (prompt → import)"), with three short steps written under the prompt.

## 6.5 r46 — 14 Dec 2026, 11:40 (Bangkok)

- Back-office calendar: every course now has its own colour and mark (🔵 🟢 🟠 🟣 🔴 🟡 …) in the month and week views,
  the same as in the calendar links — before, lessons were coloured by teacher, so with one teacher they all looked the same.
  The legend above the calendar lists the courses. Teachers are still shown by name.

## 6.5 r45 — 14 Dec 2026, 11:32 (Bangkok)
- **Sign-in**: after every website update, admins and teachers sign in again; the back office stays signed in while you
  work and signs out after 3 hours without use (learners and parents unchanged).
- **Calendar**: the easy way is now the main button — "Google Calendar (auto-updating link)": make a link, press Add to
  Google Calendar, done (teacher, class, lesson n/N, colour mark, no duplicates; Google refreshes every few hours).
  "Make one link per course" gives each course its own colour in Google. The Google API way stays as "advanced".
## 6.5 r44 — 14 Dec 2026, 11:14 (Bangkok)
- **Exam blueprint builder** (Question sets → Import from AI → Blueprint): pick subject (English, Maths, Physics), exam and
  level — school classes P.4–M.6, M.1 / M.4 entrance, TGAT/TPAT/A-Level, MUIC, CU-TEP, TU-GET, SAT, IELTS, TOEFL,
  Duolingo, SSAT/ISEE, IGCSE/AP, olympiad — with parts, item counts, answer formats, number of choices, item styles and
  scoring. Grammar is broken into 383 sub-patterns with CEFR levels (e.g. 25 kinds of subject–verb agreement), plus
  vocabulary, topics, text types and maths/physics skill trees. **School style profiles** (Triam Udom, Suankularb
  EP / gifted / regular, Samsen, Prasarnmit, Satriwit, Horwang, MWIT and more) show how the same content is asked there,
  with a confidence badge (official / reported / inferred) and a note that formats change every year. Save your own
  blueprints; the prompt you copy into Claude / ChatGPT carries all of it.
- **Pictures in AI packs**: tables, charts, SVG diagrams (cleaned) and pictures (from a .zip). **Duplicate check** flags
  questions already in the bank (exact or near copies) and skips them.
- **Present mode for Zoom**: share a page with questions only; the answers, reasons, theory and translation open in a
  separate window that follows along.
- **PDFs for every set**: student copy (answer sheet, writing lines, figures, no answers), teacher copy (key, why each
  wrong choice is wrong, theory, translation) and the notes handout.
- **Google Calendar — Update now** (Calendar → Update Google Calendar): connects with a Google service-account key and
  updates the real calendar directly — one event per lesson (no duplicates), course colour, teacher, class name and
  lesson number (ครั้งที่ n/N); cancelled or moved lessons are removed; optional automatic update after changes.
- **Back-office menu**: sections are grouped and the current section is highlighted, with a "where am I" line above
  the page title.
- **News**: 20 more suggested sources (IEEE, ACM, CNN, BBC, WHO, NIH, engineering, medicine, bioengineering, TCAS, อว.,
  innovation) added with one click in News sources; five layouts on the news page (cards, magazine, list, headlines,
  timeline). **Add articles from a file** (with pictures and charts) in News blog. 18 new articles (world tech, medicine,
  TCAS70, อว., IEEE, ACM, AI with charts); 4 wait for review. The AI writer can take several topic areas and start from a
  headline; it stays off until switched on.
## 6.5 r43 — 14 Dec 2026, 09:24 (Bangkok)
- **Import from AI** (Question sets): copy a ready prompt into Claude or ChatGPT, paste back the JSON pack, check the
  preview, tick the rights box and import (items go to review; the same pack twice adds nothing). Template:
  docs/AI-PACK-TEMPLATE.md; samples in tools/sample_packs. Exams: SAT Reading & Writing, SAT Math (typed answers with
  the SAT entry rules, calculator, reference sheet, adaptive module 2), IELTS Reading, TOEFL Reading 2026 (Complete the
  Words letter boxes, daily-life and academic tasks, band 1–6 estimate), M.1/M.2/M.4 EP, TGAT, A-Level, custom.
- **Access and sharing** per set: on/off, opens/closes, attempt limit, a share link for signed-in learners (copy, new link,
  link off), Approve all, and a **Notes PDF** handout (notes, questions without answers, lined space).
- **Google Calendar**: lesson titles show the teacher; each course has its own colour mark (and an optional link per course
  to give it its own Google colour); changes update the same event (SEQUENCE / LAST-MODIFIED) — no duplicates.
- **Reasons** for cancel / move / time change: 20 grouped choices (teacher, learner, parent, technical, centre) and free
  text after the chosen reason.
- **Readability**: contrast fixes across the back office and the website in light and dark.
- Lesson boxes show the full date (day month year) on one line and the time on its own line.
## 6.5 r42 — 13 Dec 2026, 20:50 (Bangkok)
- Menu 7 / 8 (website update) now switches off PythonAnywhere's own "Password protection" when it is on: it put a browser
  "Sign in" box in front of the whole site, so visitors never reached the home page. DeepDistrict's back office keeps its
  own sign-in.
## 6.5 r41 — 13 Dec 2026, 20:35 (Bangkok)
- **Forgot password?** on the back-office sign-in: type your email and get a one-time link (30 minutes) to set a new
  password; the account is signed out everywhere else. Needs email set up in Settings → Email; without it the page says to
  ask the admin (menus 4 / 10 stay for the owner). Links always use https://deepdistrict.si (or localhost on this computer).
- **Backup & restore** (Settings): "Download backup (.json)" and "Restore from a backup file…". Restore now shows what is
  in the file next to what is in the system now (fewer records in red), offers to download the current data first, asks
  you to type RESTORE / กู้คืน, makes a checked safety copy (server/data/backups/before-restore-*.db) and only then
  replaces the data. Backup files up to 120 MB (admin only; refused before upload for anyone else).
- **Security**: teachers can change only their own learners and those learners' parents (not others', not the sign-in
  email of an account, not archived records); sign-in no longer reveals which emails have accounts; attempt limits work
  per account (behind Cloudflare everyone can share one address) and cannot fill the server's memory; small bodies only
  on the sign-in pages; email settings are staff-only; the last admin cannot be closed. Cloudflare: TLS 1.2 minimum,
  Always HTTPS, strict certificate check; the Worker drops visitor-supplied forwarding headers.
## 6.5 r40 — 13 Dec 2026, 20:26 (Bangkok)
- **New look for students**: flat bright colours (blue, lime, pink, tangerine, lilac), thick ink outlines and
  sticker-style cards and buttons that press down, a hand-drawn underline in the home headline, sticker labels, coloured
  step numbers. New self-hosted fonts: Bricolage Grotesque (English headings) and IBM Plex Sans (English text); Thai keeps
  Anuphan and IBM Plex Sans Thai. All in assets/css/finish.css, loaded last.
- Removed the generic effects: gradient text, glowing aurora backgrounds, the moving network in the hero (also taken out
  of the hero picture), word-by-word and fade-in animations, cursor glow and tilt. Pages show at once.
- **Google Calendar links**: cancelled and moved-away lessons now disappear from the calendar by themselves instead of
  staying as crossed-out events; the new lesson still shows where it moved from. Each lesson stays one event (no copies).
  Nothing stored is changed — only what the link sends.
## 6.5 r39 — 13 Dec 2026, 20:19 (Bangkok)
- **Shorter, easier home page**: smaller headings and spacing, 4 practice tests and 4 courses instead of 8, the Innovation
  Lab banner and the news ticker taken off the home page (about 30% shorter on computers and phones).
- **No contact form any more**: the Contact page shows a LINE Official Account card and the email address. Every page has
  a green LINE button (hero, footer, track band). Until the LINE name is bought it reads "LINE @ · coming soon" and opens
  the Contact page; put the name in assets/js/config.js → contact.lineId (for example "@deepdistrict") and every button
  opens a chat with it.
- Privacy policy wording updated (email or LINE, no form).
## 6.5 r38 — 13 Dec 2026, 19:54 (Bangkok)
- **Forgot the website admin password** (DeepDistrict.bat → 10): brings the website up to this version if needed, saves a
  checked copy of the website's data on this computer, lists the staff accounts, asks for the new password (hidden) and
  sends only a salted hash. The website applies it once (within 15 minutes, staff accounts only), deletes the request,
  signs that account out everywhere and notes it in the audit log; the menu then signs in with the new password to prove
  it works. Menu 4 stays for the copy on this computer. The sign-in page names both.
- Menu 7 uses the one website already on the PythonAnywhere account (for example one made by hand) instead of
  trying to make another.

## 6.5 r37 — 13 Dec 2026, 19:07 (Bangkok)
- **The centre's own address, free**: tools/cloudflare/worker.js — a Cloudflare Worker (free plan) that serves the website
  at https://deepdistrict.si (www.deepdistrict.si comes there too); the pages still come from PythonAnywhere, and the address
  bar stays deepdistrict.si. Sign-in cookies, uploads and redirects work through it. Step-by-step Thai guide:
  docs/CLOUDFLARE-DOMAIN-TH.md.
- Links the back office shows (LINE webhook, timer link) use the address people see when served through Cloudflare.

## 6.5 r36 — 13 Dec 2026, 18:30 (Bangkok)
- **Own domain from the menu** (DeepDistrict.bat → 9, e.g. deepdistrict.si → www.deepdistrict.si): checks the PythonAnywhere
  plan first (the free plan cannot use an own domain: it stops and changes nothing), saves a checked copy of the website's
  data on this computer, replaces the free web app with www.<domain> (program and data folders stay where they are; if
  PythonAnywhere refuses, the old web app is put back), points it at the program, prints the one DNS record to add at
  the domain company, and turns on the free auto-renewing HTTPS certificate by itself as soon as DNS points there (menu 7
  retries). Menu 7, 8 and the menu header then use the own domain.

## 6.5 r35 — 13 Dec 2026, 18:05 (Bangkok)
- **Put DeepDistrict online from the menu** (DeepDistrict.bat → 7, PythonAnywhere): asks for the PythonAnywhere username
  and API token once (kept only on this computer, in the user folder's .deepdistrict), then creates the web app,
  uploads the program, uploads a checked copy of the data **only the first time and only when the website has no data**
  (asks first, checked byte for byte; stops without uploading if the website has backup copies but no data), writes the
  WSGI file, turns on HTTPS, reloads and checks that the website answers with this version.
  Later runs upload only the program files that changed; the website's data is never replaced.
- **Automatic website updates** (menu 8, on/off): after menu 1 or 2 brings this computer to a new version, the website
  gets the same program by itself — never any data. Does nothing when it is off or the website already runs this version.
- **New-look menu**: clean screen for every choice, coloured number badges, grouped (Every day · New version · Website ·
  Help), shows whether DeepDistrict is open and the website's auto-update state.
- On a host (PythonAnywhere) the automatic copies go to one folder and keep 7 days + the 1st of the last 3 months, so
  they fit the free 512 MB disk. On this computer nothing changes (30 days + every 1st of the month).

## 6.5 r34 — 13 Dec 2026, 17:43 (Bangkok)
- **Excel file in one click**: Raw data & backups (and Settings → backups) → "Excel file .xlsx": one file, one tab each for
  students & parents, courses, lessons, payments and requests, with the learner's name next to every id; header frozen
  and filterable. Opens in Excel, Google Sheets, LibreOffice and Numbers. Written with the standard library only.
- **Readable copies every day, automatically**: deepdistrict-YYYY-MM-DD.xlsx and .json next to the daily .db in
  DeepDistrict Backups (30 days + the 1st of every month). These two leave out password hashes and keys.
- **Upload automatically to Google Drive or OneDrive**: Raw data & backups → "Upload automatically" lists the Google Drive
  (My Drive / ไดรฟ์ของฉัน) and OneDrive folders found on this computer; one click turns it on. The newest copy (every
  10 minutes when something changed) and the daily .db + Excel + .json are copied there and the Drive / OneDrive app
  uploads them. Only a detected Drive folder can be chosen. Home shows "· ☁ Google Drive" when it is on.

## 6.5 r33 — 13 Dec 2026, 17:08 (Bangkok)
- **Menu 1 closes an old DeepDistrict that is still running** (since r31 it runs minimized, so it was easy to miss):
  it was the reason the browser kept showing the old version after an update. Then it updates, starts and checks
  that the NEW version is the one running ("✓ DeepDistrict v6.5 r33 is running"), or says clearly that it is not.
- Includes everything in r32 (to-do Home, labelled lesson boxes with Thai | English, report language, Sunday-first
  calendar, automatic backups).

## 6.5 r32 — 13 Dec 2026, 17:00 (Bangkok)
- **Home is one to-do list**: today's lessons (✓ Learned), past lessons not marked yet, requests, timetables that do
  not match the package, fees owed and low hours — each with one button. Then one search box and three buttons
  (add a student, enrol, record a payment). The next 7 days are folded away; the figures and activity log moved off Home.
- **Lesson boxes say what they show**: "Lesson 1 · 7 Dec · 2026 · 18:00" in every box, readable in dark mode, with a
  Thai | English switch above them (remembered; independent of the screen language).
- **Schedule report in Thai or English**: a ไทย | English switch in the report window (remembered).
- **Calendar weeks start on Sunday** (month and week views).
- **Backups redesigned**: checked copies (integrity + record count) in  <user folder>\DeepDistrict Backups , outside the
  program folder — automatically at start and every 10 minutes when something changed (deepdistrict-latest.db), daily
  copies for 30 days plus the 1st of every month. Home shows "✓ Data backed up N min ago". Kit menu 6 "Back up my
  data now"; updates use the same checked copy. Records are only read.
- **Hosting (PythonAnywhere)**: the timer link also makes the backups; the "sign in again after every start" rule only
  applies on your own computer. The guide now moves the data as the database file itself.

## 6.5 r31 — 12 Dec 2026, 12:35 (Bangkok)
- **Menu 1 "Start" updates first**: if the program folder that holds your data is older than the kit, it is brought up
  to this version (data backed up first and checked byte for byte), then started. No more starting an old copy by mistake.
- **Starts quietly**: the server window opens minimized and the browser goes straight to the back-office sign-in page.
  The Desktop icon does the same. No "Security Warning" pop-ups for the program's own files (they are unblocked).
- **Staff sign in every time**: admin and teacher sign-ins end when DeepDistrict is started again or the browser is
  closed, so the e-mail and password are always asked. Parents and learners keep the 12-hour sign-in.

## 6.5 r30 — 12 Dec 2026, 12:25 (Bangkok)
- **Readable in dark mode**: the date, time, hours and status boxes in "Single lessons" and the timetable planner were
  white with light text; they now use the dark theme colours.
- **One unzip, one file to double-click**: the kit is a single folder. Open it and double-click **DeepDistrict.bat**
  for a menu: 1 Start · 2 Update / repair (keeps data) · 3 Data on a USB drive · 4 Forgot password · 5 Clean up old
  downloads. The other tools sit in the _files folder; there is no second zip to extract.
- Clean up moves only old release zips and old kit folders that hold no data to the Recycle Bin, after asking.

## 6.5 r29 — 12 Dec 2026, 12:14 (Bangkok)
- **Fix-All can set DeepDistrict up again when the program folder is gone**: it looks everywhere in the user folder
  (Downloads, Desktop, Documents, OneDrive, and the deepdistrict-data-backup-* copies the update tools made) for the
  newest copy that has learners, installs this version in  <user folder>\DeepDistrict  and puts an identical COPY of
  that data in it (checked file by file and record count by record count). The original copy is never moved or
  changed. START and Update also look in  <user folder>\DeepDistrict.

## 6.5 r28 — 12 Dec 2026, 12:09 (Bangkok) · fixes the update itself
- **Updates from r21 to r27 never reached the computer**: their release zips had one folder level too many
  (deepdistrict-web/deepdistrict-web/…), so the update tools stopped or copied the program into a sub-folder and the
  program stayed on r20. The zip is built correctly again, and the tools now accept either layout.
- **Fix-All / Update / START pick the right folder**: copies with real learners (the biggest database) come first, so
  a fresh, empty copy is never taken for the real data; Update asks "Update THIS folder?" and shows its path.
- **The tools check the result**: if the program folder does not show the new version afterwards they stop with a
  clear message (data untouched). A stray inner copy from an older kit is pointed out.
- **Version shown** in the back office (sidebar and sign-in page), e.g. "v6.5 r28".
- **The first-run "create admin" screen warns** that this copy has no data and tells you to start from the
  DeepDistrict icon instead — that screen is why no admin sign-in appeared.
- Contains everything from r21–r27 (simpler back office, timetable fixing with − / +, finished courses apart,
  website redesign).

## 6.5 r27 — 12 Dec 2026, 12:00 (Bangkok) · everything since r25 in one update
- Includes all of 6.5 r26 (simpler back office).
- **Website, more professional and calmer**: tidier type and spacing, thin-bordered cards, solid buttons, quiet
  section labels, cleaner header and footer, light and dark checked, no sideways scroll on phones.
- **Home page first screen**: one headline and line, one main button (free consultation) and one secondary (free
  practice test), and the four focus tiles (standardized tests · test prep · STEM · AI innovation) right under it;
  the news ticker moved into the news section.
- **Admissions page much shorter** (about 12,000 px → 4,900 px on desktop): 4 steps to apply, 6 test cards with
  format, categories, university finder and all courses folded underneath (links such as #finder open them),
  olympiads / online practice / portfolio as three cards, the first 5 FAQ questions.
- **Blog**: four new articles (12 and 11 Dec 2026); date and time shown everywhere (e.g. "12 Dec 2026 · 09:30",
  Bangkok time), newest first by time.
- **Starter posts are only ever added**: the server no longer rewrites or re-dates existing blog posts on start-up;
  new starter posts are added with new ids, deleted ones stay deleted.

## 6.5 r26 — 12 Dec 2026, 11:55 (Bangkok) · back office
- **Simpler menu**: Home · Students · Courses in progress · Calendar · Payments · Requests · Completed courses; the
  rest is under More menus.
- **Home starts with "Who are you working on?"** — type a name, press Enter, the learner's page opens (everything
  about them is there). Warnings (timetable ≠ package, past lessons to update) sit right under the box; then the
  next lessons with a "Learned" button; tiles and numbers below.
- **Course controls on the course page and the learner page**: Total hours [ − ] 12 h [ + ] (one lesson less / more,
  with a short card showing the lesson, the package change and an optional fee update), and one button per job —
  Days & times · No class on… · Start / restart date · Edit one lesson · Past lessons to update · Fit to package.
  Each opens a small window with only that question and the new timetable.
- **Dates beside the logo, signature and seal** on documents and reports are always written in English.

## 6.5 r25 — 12 Dec 2026, 11:36 (Bangkok)
- **Total hours − / + always in sight**: the planner shows "Total hours [− 1 lesson] 12 h [+ 1 lesson]" at the top
  of the new timetable, so it is never hidden below the fold.
- **Past lessons not updated** (date passed, still "scheduled") can be sorted out in the planner: for each one, or all
  at once — learned ✓, no-show, move to a new date (goes into the new plan), cancel (not counted, frees its hours) or
  leave as is. The preview shows the result before saving.
- **Finished courses are not mixed with courses in progress**: the dashboard counts (active students, active
  enrolments, low on hours), the Students list ("2 in progress · left 10 h", "🎓 1 finished" on its own line), the
  progress report (default "Courses in progress"; "Finished courses only" or one course to choose) and the
  parents' / learners' page (finished courses as one short line with their hours and a report link).

## 6.5 r24 — 12 Dec 2026, 11:26 (Bangkok)
- **Fit the timetable — reduce or increase.** The fitted planner shows two choices, "Package 12 h" and "Keep every
  booked lesson — 33 h" (doubles counted once), plus − / + in step 4 for any other total; days, times, start date and
  no-class days can still be changed and the new timetable updates at once. Saving a different total changes the
  package (fee optional) and the reason says "Total hours 12 → 14".
- **Fit all**: each course has a tick (leave it out), − / + total hours (changes the package), the change preview
  updates as you go, and 🗓 opens that course's planner to change days and times.

## 6.5 r23 — 12 Dec 2026, 11:22 (Bangkok)
- **Timetable ≠ package, fixed in one press.** When the lessons of a course add up to more (or less) than the package
  hours, or a lesson was entered twice on the same date and time, the course page and the learner page show a plain
  warning ("43 h booked, but the package is 12 h · 10 lessons entered twice") with **Fit the timetable to 12 h**. It
  opens the planner already fitted: lessons learned stay, lessons already on a planned date stay (the first one
  entered when there are doubles), extra ones are archived (restorable), missing ones are added. Check and Save.
- **Enrolments list**: courses that need it are marked "⚠ timetable ≠ package", with a **Needs fixing** tab and
  **Fit all N to their packages…** — one summary of every change (removed / doubles / added / new date), one
  confirmation. Nothing changes until staff confirm.
- **Edit course details**: after changing the hours purchased, the planner opens fitted to the new package.

## 6.5 r22 — 12 Dec 2026, 11:11 (Bangkok)
- **Timetable planner** (one 🗓 Timetable button on every course): four plain questions — start from when, which days
  and times (each day its own time and length), which days there is no class (holidays, exams, trips), and the total
  hours (− / + buttons, optional fee update). The right side shows the new timetable at once: numbered lessons by
  month, every lesson old date → new date, what is moved / added / removed, and the new last day. Lessons already
  learned never change; extra lessons are archived (restorable); missing ones are added. "Edit single lessons" is
  still there for one-off changes. Days off are kept on the course for the next re-plan.
- **Renew — next round**: a comparison card, last round vs this round (course, teacher, days & times, lessons, hours,
  rate, fee, dates) with ✓ same / changed tags; − / + lessons, fee "same as last round" or "by hours", and "back to
  last round's settings".
- **Completed courses** are only in their own menu: the Enrolments list and the learner page show courses in
  progress; finished ones are linked to the Completed courses menu.
- **Course timeline** is simpler: one numbered square per lesson, grouped by month, a red line for today; the same
  on the course page, the schedule report and documents. Course page buttons: Timetable · Renew · Record payment ·
  Documents · More.
- **Website**: home page with four focus tiles (standardized tests · test prep · STEM · AI innovation), 8 popular
  courses, newest news first (own articles and publisher headlines mixed by date, with the "Updated" date); the blog
  page shows the newest headlines first, then our articles. About, admissions, innovation, partners, programs,
  research, SI and STEM pages are shorter and calmer (nothing deleted — extra sections are hidden).
- No stored record is changed by this update.

## 6.5 r21 — 12 Dec 2026, 10:51 (Bangkok)
- **Completed courses** (new menu): every course whose lessons are all taught, or that was closed, is kept here by
  year — search, open the 📄 report any time, ✓ close a course, ↻ renew. Active lists stay short. Nothing is moved:
  "finished" is worked out from the lessons.
- **Edit timetable** (🗓 on the enrolment page and on each course of the learner's page): change any lesson's date,
  time, hours or status, add or delete lessons — also after the course started. The timetable revises itself:
  the list stays in date order, later lessons move with a changed date, and deleted / shortened lessons are made up
  at the end on the regular days so the package hours stay right (both can be switched off). Review card before
  saving; changed lessons show ✎ with the old date and the reason; deleted lessons are archived (restorable).
  Every report and the calendar use the new timetable at once.
- **Schedule report**: new A4 layout — learner & course, schedule & fees, progress figures with timeline, full
  lesson record (status, topic, changes, running totals), list of timetable changes, signature and seal; PDF pages
  break between rows and carry page numbers.
- **Sharper logo** (vector mark) and a new black-and-white **official seal** stamped on every document and report.
- **Raw data & backups** (new menu, admin, view only): overview with counts and a health check, where every data
  file is, "Back up now", download the database (.db), all data (.json) or spreadsheets (.csv), list and download
  the daily copies, and a raw record viewer with search.
- **Easy start**: `start.bat` puts a **DeepDistrict** icon on the Desktop and in the Start menu; the kit has
  `START-DeepDistrict.bat` at the top, which finds the folder with the newest data and starts it.
  `Backup-Now.bat` copies all data to Documents\DeepDistrict-Backups and writes a quick-look page
  (`tools/quicklook.py`, read only) that opens in any browser even if the program will not start.
- **Website**: shorter, focused home page (two tracks, tests, Innovation Lab, courses, how it works, news, mission);
  calmer heading sizes and spacing.
- No stored record is changed by this update.

## 6.5 r20 — 28 Nov 2026, 21:01 (Bangkok)
- **Change the start date** (📅 on the enrolment page and on each course of the learner's page): pick the new first
  day (and new days / times if needed); every lesson not yet taught gets a new date in order, filling the same hours;
  a preview shows each old → new date before you confirm (clash check included). Taught lessons never move. If the
  course has already started, moved lessons show ✎ with the old date and the reason.
- **Remove an enrolment** (🗑) from the enrolment page, from each course on the learner's page, and from each row of
  the Enrolments list — a card shows how many lessons / payments go with it; archived and restorable.
- The download kit now uses plain English file names only, so Windows "Extract All" opens it.

## 6.5 r19 — 28 Nov 2026, 20:49 (Bangkok)
- **Remove an enrolment from where it is:** enrolment page → Edit → "Archive" takes a wrong enrolment out with its
  lessons and payments (asks again if it has payments; restorable from Data: remove & restore). If a learner just
  stopped, set Status to Cancelled instead — that keeps the history.

## 6.5 r18 — 27 Nov 2026, 11:00 (Bangkok)
- **Payment notice for a new course:** the notice now tells a renewal (same course, next round) from a new course.
  A learner starting a different course gets "Payment notice · new course" with a thank-you for their continued
  trust (or a welcome for a first course), "Course dates" instead of "New round", and "pay before the first lesson".
  Renewals keep their wording. Nothing in the data changes — the kind is worked out when the notice is made.

## 6.5 r17 — 27 Nov 2026, 10:39 (Bangkok)
- **Find your data** (`tools/find_data.py`, read only): lists every DeepDistrict database on the computer — program
  folder, version, last change (from the records), learners / lessons / payments, admin accounts, recent actions —
  newest first; can write the records older copies have and the newest lacks, to add them (add only).
- **Forgot password** (`tools/reset_password.py`): on the computer that holds the data, set a new password for an
  account (backup first; that account is signed out everywhere).
- **Fix everything in one go** (`DeepDistrict-Fix-All.bat` + `tools/fix_all.py`): finds the newest data, backs it up,
  updates that folder to the newest release without touching `server/data` (checked byte for byte), adds records only
  older copies have (asks), offers a new password, and starts DeepDistrict.

## 6.5 r16 — 21 Nov 2026, 15:43 (Bangkok)
- **Clean up old release zips** (`tools/windows/DeepDistrict-Cleanup.bat` + `.ps1`, also offered at the end of
  DeepDistrict-Update): only files named exactly `deepdistrict-web-v<x>.<y>r<n>.zip` next to the tool; the newest
  version is always kept; the rest go to the **Recycle Bin** (restorable) after you confirm. Folders — the program,
  `server\data`, backup folders — are never touched.

## 6.5 r15 — 21 Nov 2026, 15:32 (Bangkok)
- **Cancel a payment recorded by mistake, right where it is:** in the Payments table of an enrolment (and on the
  Payments page) admins have *Cancel payment…*; give a reason (pre-filled "Recorded by mistake — not paid yet") and
  the payment is archived with that reason — restorable in Data — and the balance is due again.

## 6.5 r14 — 21 Nov 2026, 15:15 (Bangkok)
- **Payment notice for a round that has already started:** it says how many lessons were already taught (with the
  dates) and asks to pay **before the next lesson** instead of "before the first lesson"; the text for LINE matches.

## 6.5 r13 — 21 Nov 2026, 15:05 (Bangkok)
- `CLAUDE.md` now ships inside the program folder, so a Claude Code session on the owner's own computer follows the
  same rules: real data is frozen, records are only ever added with `tools/add_records.py`, backups first.

## 6.5 r12 — 21 Nov 2026, 15:03 (Bangkok)
- **One-click update on Windows** (`tools/windows/DeepDistrict-Update.bat` + `.ps1`): put them next to the new zip
  (and an optional `deepdistrict-add-*.json`) in Downloads and double-click. It stops if DeepDistrict is still
  running, copies `server\data` to a dated backup folder, extracts the program into `deepdistrict-web` without ever
  touching `server\data`, checks the database file is byte-for-byte the same, adds the records file (add only,
  asks first) and offers to start DeepDistrict.

## 6.5 r11 — 21 Nov 2026, 15:01 (Bangkok)
- `tools/add_records.py <file.json>`: add records from a prepared file on the computer that holds the data —
  backup first (`server/data/backups/before-add-*.db`, never overwritten), add only new ids, then a byte-for-byte
  check of every existing record (anything different → rolled back). The Data page button uses the same check.

## 6.5 r10 — 21 Nov 2026, 14:47 (Bangkok)
- **Add records from a file** (More menus → Data, admins): upload a DeepDistrict records file (.json); the system shows
  what will be added and asks to confirm. It only ADDS learners, enrolments, lessons and courses that are not there
  yet — every existing record stays exactly as it is, and uploading the same file again adds nothing.

## 6.5 r9 — 21 Nov 2026, 14:35 (Bangkok)
- **Enrol with specific dates** (Enrol → Timetable → Ends: *Specific dates*): type or paste the lesson dates
  (Thai or Western years, e.g. 15/9/69, 2026-09-15), set the start time, and tick *dates before today were already
  taught* to record an earlier round as learned. Unreadable dates are pointed out. Useful for entering a round that
  was taught before the system was used. Existing records are never changed.

## 6.5 r8 — 13 Nov 2026, 20:15 (Bangkok)
- **Real data is frozen.** Updates never change the centre's records: once the real records are in, the server
  marks the data frozen and never imports, updates or archives anything by itself again. Release zips no longer
  carry any learner data; moving data to a new server is done only with *Settings → Export / Import backup*.
  (Recording past lessons as done stays a setting staff control in Settings.)

## 6.5 r7 — 13 Nov 2026, 19:57 (Bangkok)
- **Every changed lesson is marked, everywhere** (calendar, lesson tables, learner page, dashboard, My learning,
  schedule report, enrolment pack, progress report, text exports and the Google Calendar link), with one colour and
  symbol per kind: **✕ red** cancelled (reason and the new lesson), **↪ purple** moved away (to when, why),
  **↺ / ↩ green** make-up or moved-in lesson (**which date and time it replaces, and why**), **✎ amber** time
  changed (the original time and why). Timelines ring replacement lessons; the calendar has a legend.
- **Reasons:** 10 ready-made reasons to tap (sick, family, school exam, travel, public holiday, teacher unavailable,
  internet / Zoom, rain / traffic, parent asked, timetable adjustment) or type your own — in the cancel, move and
  change-time forms. A reason is required whenever a lesson is cancelled, moved or its date / time changes.
- Moved lessons stay listed (not counted) on the learner page and in documents.

## 6.5 r6 — 13 Nov 2026, 19:37 (Bangkok)
- **Moving a lesson works like cancelling:** the new date is prepared on the next regular day and time after the
  course's last lesson (shown under the date), and a confirm card asks **Confirm** or **Change date / time**.
  A parent's move request still uses the date they asked for.
- The course's last lesson is worked out with the lesson being moved, so moving the very last lesson puts it after
  itself, and every replacement or move lands after the latest lesson.

## 6.5 r5 — 13 Nov 2026, 19:28 (Bangkok)
- **Cancel a lesson properly:** every lesson that can still change has *Move / reschedule…* and *Cancel this lesson…*.
  Cancelling asks why (learner, teacher, holiday, DeepDistrict, other) and for details, and prepares a **new lesson
  after the course's last lesson** on the regular day and time. A confirm card shows the cancelled lesson and the
  prepared one, with **Confirm** or **Change date / time**. The cancelled lesson keeps its reason and links to the
  new one; the course keeps its number of lessons. Unticking the option leaves the hours "to schedule".
- **Lessons the system recorded by itself can be moved or cancelled** (before, only "scheduled" lessons could).
- Approving a parent's cancel request uses the same form, with their note as the reason.
- Teachers who are not the teacher on an enrolment now get a clear message (ask an admin to assign them).

## 6.5 r4 — 08 Nov 2026, 08:49 (Bangkok)
- Track names: **AI · Coding · STEM · Research & Innovation** (AI · โค้ด · STEM · วิจัยและนวัตกรรม) and
  **Standardized Test & Admissions Prep** (ติวข้อสอบมาตรฐานและสอบเข้า). The top menu keeps short labels
  (AI · STEM · Innovation, Test Prep) and each menu opens with the full track name.

## 6.5 r3 — 08 Nov 2026, 08:43 (Bangkok)
- **Phone menu redesigned:** compact and colourful — a *Free consultation* button, the two tracks as colour cards
  with icon links in two columns, small chips for Home, All courses and About, and the theme (System / Light / Dark)
  and language switches inside the menu.
- **Light / dark fixed for the menu:** it used to stay dark in light mode; it now follows the theme, and the header
  over it switches to dark text and the dark logo.

## 6.5 r2 — 08 Nov 2026, 08:31 (Bangkok)
- Learning summaries (schedule report, enrolment pack, progress report) now open in the **Full** version by default;
  *Summary* is one click away in the viewer or the Documents menu.

## 6.5 r1 — 08 Nov 2026, 08:28 (Bangkok)
- **Two tracks everywhere:** *AI · Coding · STEM* and *Test Prep*. The home page opens with "Your own Mentor. Real
  skills, real scores." and two big track cards; one word — *Mentor* — explains the person who plans, teaches,
  builds projects with the learner and keeps parents posted.
- **Short menu:** AI · Coding · STEM ▾ · Test Prep ▾ · All courses · About ▾, with icons and a *Free consultation*
  button.
- **New course page:** pick a track (two colourful tiles), browse *Popular right now* and one shelf per track, filter
  by topic, search and level; clean cards with group, level, hours and a clear *Details* button.
- **Every inner page** carries its track colour and ends with the two tracks and a free consultation.
- **Why research** (Research page, teaser on Home): five ideas in DeepDistrict's own words — grades vs. curiosity,
  research in every subject, one project for the whole application, myths that stop students, what research gives.
- **English by default** on the website and back office; the TH / EN switch remembers the choice.
- **AI Literacy & Ethics (AI100) removed** from the catalogue and learning paths.
- **Documents:** every learning summary — schedule report, enrolment pack, progress report — comes as a one-page
  **Summary** or the **Full** version (switch in the viewer / report), each with a bold timeline: start and finish
  flags, numbered lessons, a filled bar up to today. Text exports start with the DeepDistrict name and show a text
  timeline; the online test results page carries the logo.

## 6.4 r8 — 08 Nov 2026, 06:17 (Bangkok)
- **Home page: mentoring, coaching and tutoring first.** A new hero ("Mentors, coaches & tutors beside every
  learner") and four new sections in DeepDistrict's own words: *One learner, one whole team* (lead mentor, subject
  tutor, research & project coach, learning coordinator), *Four areas* (standardised tests & entrance exams,
  STEM & AI research and innovation, mathematics, English), *How it works* (free consultation → diagnostic →
  personal roadmap → learn & build → results), and *Ages 10–14* (start early). Every earlier section, course,
  track and page stays as it was.
- Menu: *Mentoring, coaching & tutoring* and *How it works* under Courses; *Contact · free consultation*; the
  contact form has a *Free consultation* topic.

## 6.4 r7 — 07 Nov 2026, 10:57 (Bangkok)
- **Google Calendar that updates by itself** (Calendar → *Google Calendar (auto-update)*, admins): make a secret
  calendar link for all lessons, one teacher or one learner (learner page → *Calendar link for parents*), then
  *Add to Google Calendar* (or copy it into Apple / Outlook). New, moved and cancelled lessons appear by themselves
  (Google re-reads the link every few hours). A new link stops the old one; example records are never in a link.
  The link works once the site is online (e.g. PythonAnywhere).
- **The current records are now the ones to use:** the prepared real-data file is marked final — after this update
  it never changes those records again, so everything is managed in the back office from now on.

## 6.4 r6 — 06 Nov 2026, 14:31 (Bangkok)
- Two English courses in the real records are now **12 hours** (12 lessons of 1 h) instead of 16; fees unchanged.
  On restart, the four extra future lessons of each are taken out of use (kept in the archive, restorable in
  *Data: remove & restore*); lessons already taught and payments are not touched. 62 real lessons in all.

## 6.4 r5 — 06 Nov 2026, 14:22 (Bangkok)
- **Renew into the next course:** the renewal page opens with a *next round* card — keep the same course or pick
  the next one, and choose the new start date. The learner, teacher, days, times and lesson count are carried over
  (a different course takes that course's price; everything stays editable).
- **Real fees recorded as paid:** the six real enrolments are paid in full (bank transfer, 6 Nov 2026) with
  receipts. A payment already entered by hand for the same enrolment is never counted twice, and receipt numbers
  never clash.

## 6.4 r4 — 06 Nov 2026, 14:09 (Bangkok)
- The two Intensive Claude Code learners now have their timetable (Sundays 09:00–11:00 and Tuesdays
  20:00–22:00, 10 × 2 h each): restarting after the update adds the 20 lessons to the calendar. Nothing already
  recorded is changed or removed (70 real lessons in all).

## 6.4 r3 — 06 Nov 2026, 14:07 (Bangkok)
- **Renew a course (ต่อคอร์ส)** on the enrolment page and on each learner's timetable: the next round reuses the
  learner, course, teacher, price, days and times, and the number of lessons, starting the day after the last
  lesson (all changeable before saving). The earlier round is never changed.
- **Polite payment notice for renewals (แจ้งชำระค่าเรียน):** saving a renewal opens a courteous TH/EN notice with
  the new round, the amount to pay before the first lesson and the bank account (TTB, account name and number,
  editable in Settings → Organisation); PDF, image, print, email or plain text for LINE. Also in Documents ▾, and
  every fee notice now shows the bank account when a balance is due.
- **Learner timetable** (People → a learner): every course from the first to the last day, timeline and the full
  lesson list. Lessons whose time is not known yet show "time to be confirmed".
- **Example data is kept** (archived examples from r2 are restored); updated prepared files refresh records nobody
  has edited, and never delete anything.

## 6.4 r2 — 06 Nov 2026, 13:26 (Bangkok)
- **The real records appear by themselves.** On the first start after the update, every prepared file in
  `server/real_data/` is imported once (no button to press), and the example learners are archived the first time
  real records arrive (restorable in More menus → Data: remove & restore). Restarting never adds anything twice.

## 6.4 r1 — 06 Nov 2026, 13:17 (Bangkok)
- **Enrol on one page** (Dashboard → *Enrol in a course*, Enrolments → *Enrol a student*): 1 student (existing or new,
  with parent) · 2 course & teacher · 3 timetable — tap the days, give each day its start time, hours per lesson,
  the first day, and when it ends (hours used up, a number of lessons, or a last date) with a live preview of every
  lesson date and any clash · 4 fee & payment. A summary stays on the side; one Save puts every lesson in the calendar.
  **Teachers** can enrol their own students too (fees and payments stay with admins).
- **Learning timeline** on each enrolment: every lesson from the first to the last day, today and an
  **as-of date** you choose, with learned / left (hours and lessons), total, first–last lesson and hours not booked
  yet; a PDF *as of this date*. *Book more lessons* can now end by hours, a number of lessons or a date.
- **Learning schedule report (ใบรายงานวันเวลาเรียน)** redesigned: colourful header with the DeepDistrict logo,
  registration details, progress tiles, timeline, full lesson list, double border, copyright and disclaimer;
  exports as PDF, image (PNG), print, email and **plain text** (copied for LINE).
- **Real data is kept; removing is only in the system menu** (More menus → *Data: remove & restore*, admins):
  remove the example data (and remove it for good), take a record out of use, restore, remove an archived record
  for good. The everyday screens have no delete buttons, and the server refuses deletes from anyone but an admin.
- **Import prepared records**: the first real enrolments of November 2026 (6 students, 44 lessons, 4 new courses)
  are in `server/real_data/batch-2026-11.json` — one click in *Data: remove & restore*; importing again adds nothing.
- New course **SKB110 · BOOTCAMP Intensive GATE / EPLUS+ · Suankularb M.1**; enrolments without a fee show
  "fee not set" instead of "paid"; enrolment page tidied (header card, Documents menu); phones no longer scroll
  sideways on the About page.

## 6.3 r1 — 31 Oct 2026, 13:02 (Bangkok)
- **Adding students is simple.** Students never sign up themselves — the admin adds them:
  - Dashboard → big **Add a student** button (also *Enrol in a course*, *Record a payment*, *Calendar*).
  - The student form asks only for the name; nickname, phone, school, grade and parent are optional, and a
    **new parent** can be typed right there (name + phone). Email, password, PDPA date and notes sit
    under *More details (optional)*. After saving, the system offers to enrol the student straight away.
  - The enrolment form has **+ New student** at the top of the student list (with parent name and phone),
    so a parent who walks in can be enrolled, paid and scheduled in one form. Rate, discount, status, first
    lesson date and goal moved under *More details*.
- **Cleaner menu:** each role sees only its everyday pages (admin: Dashboard, Students & parents,
  Enrolments, Calendar, Payments, Requests, Online tests, News blog, Settings); everything else is folded
  under **More menus** (remembered, and opened automatically when you are on one of those pages).
  "People" is now **Students & parents**.

## 6.2 r1 — 31 Oct 2026, 10:42 (Bangkok)
- **Regular lessons are recorded automatically.** When a scheduled lesson's time has passed and nobody
  updated it, it becomes *done — regular lesson (recorded automatically)*, so hours, the portal and the
  schedule PDF are always current. Nothing is sent to parents for these. Paused / finished enrolments and
  dates covered by a time-off request are skipped. Staff can press **Not learned** (or edit the lesson) to put
  it back — it is then never recorded automatically again. Switch: Settings → Organisation.
- **Schedule PDF** shows "Learned: N lessons (latest …) · Still to come: M (next …, last …)" and marks
  regular lessons recorded automatically.
- **News from other sources (RSS):** headlines, a short excerpt, the date and a link to the full story from
  15 publishers (MIT Technology Review, MIT News, Google DeepMind, Google Research, OpenAI, IEEE Spectrum,
  ScienceDaily, NASA, BBC Science, Nature, Ars Technica, The Verge, Blognone, Techsauce), always naming
  the publisher; home page section, news-page section with category filters (AI, SI, STEM, science, space,
  tech), and mixed into the headline ticker. Admin: News blog → *News from other sources (RSS)* — on/off,
  add/remove sources, status of each feed, fetch now. Headlines are kept (never deleted).
- **10 more credited news articles** on AI, SI, technology and STEM (autumn 2026 AI launches, AI in science,
  humanoid robots, AI in Thailand, Starship, quantum computing, Thailand's solar subsidy, Android developer
  rules, prime editing), each from 4–6 publishers with a *Sources and credits* section. The superintelligence
  article waits in **Review** until staff confirm its sources.
- Blog "Delete", exam-item "Delete" and question-set "Delete" now archive / retire instead (nothing is deleted).

## 6.1 r1 — 31 Oct 2026, 07:42 (Bangkok)
- **Passwords (all roles — admin, teacher, student, parent):** never stored, only a salted
  PBKDF2-HMAC-SHA256 hash, now with 600,000 rounds (was 200,000). Older passwords are upgraded
  automatically at the next sign-in; old hashes are not kept in the archive.
- **Data survives every update:** the database is copied each day to `server/data/backups/` **and** to a
  folder outside the website folder (`~/deepdistrict-safe-copies`, or `DD_SAFE_DIR`), last 30 days plus the
  1st of every month. If a new version is installed without `server/data/`, the newest safe copy is
  restored automatically. On hosting (WSGI) the copy is made by the first request of each day.
- **Sign-in button** (นักเรียน ผู้ปกครอง ครู ผู้ดูแลระบบ) in the header of every public page and in the menu.
- **Security:** Content-Security-Policy (only the site's own scripts run; no inline scripts), Permissions-Policy,
  HSTS on https, Cross-Origin-Opener-Policy; inline handlers removed.
- **Test and live-class protection:** a watermark with the learner's name, email and time over the whole
  screen; copy, cut, right-click, drag, Ctrl/⌘+C/P/S/U and Print Screen are blocked; printing shows a
  notice; the questions are hidden while the window is in the background, and every time the learner
  leaves the test screen is counted and shown to the teacher with the result. (No website can stop a
  phone camera — the watermark makes any leak traceable.) Test header now shows the right school.
- **News:** 10 new real news articles (TCAS70 registration, SAT class of 2026, IELTS 2026, DPST
  scholarships, กสพท. 2027, PISA 2025, Thai olympiad medals, ChatGPT for Teens rating, NARIT moon
  instrument, Swift Student Challenge winner), each 1,300+ words in English and a full Thai version, with
  sources. The older guides move behind them.
- **Home page:** a moving "ข่าวล่าสุด / Latest news" headline ticker at the top of the hero, and the news
  slider now moves for everyone (pause button always there; with "reduce motion" it jumps instead of
  gliding). Posts without their own photo show a **real free-licence photograph from Wikimedia Commons**
  (CC0 / public domain / CC BY / CC BY-SA only, with photographer and licence), looked up by the visitor's
  browser; new editorial drawn covers are the fallback.

## 6.0 r1 — 30 Oct 2026, 20:06 (Bangkok)
- **Every school and test has its own English paper — never combined.** 3 original papers each, every
  question labelled with what it measures and its topic, difficulty rising from paper 1 to 3:
  | Paper | Questions · time | Parts | Level |
  |---|---|---|---|
  | Suankularb M.1 (GATE / EPLUS+ — EPLUS+ needs the higher score) | 40 · 50 min | conversation 8 · vocabulary 8 · grammar 8 · cloze 6 · reading 10 | A2+ → B1+ |
  | Satit Prasarnmit M.1 (reading and reasoning) | 50 · 60 min | conversation 6 · vocabulary 8 · grammar 8 · reading 28 | B1 → B2 |
  | Suankularb M.4 (GATE / EPLUS+) | 50 · 60 min | conversation 6 · vocabulary 8 · grammar 10 · error 6 · cloze 8 · reading 12 | B1+ → B2 |
  | Satit Prasarnmit M.4 (standardised-test style) | 50 · 60 min | vocabulary 10 · grammar 12 · error 8 · academic reading 20 | B2 → C1 |
  | Triam Udom Suksa M.4 (cloze + reading core) | 50 · 60 min | conversation 5 · error 10 · cloze 15 · reading 20 | B2 → C1 |
  | A-Level English (TCAS, official blueprint) | 80 · 90 min | short conv. 12 · long conv. 8 · ads 6 · review 6 · news 8 · visuals 8 · articles 12 · text completion 15 · paragraph organisation 5 | B1+ → C1 |
  Practice targets: Suankularb GATE 70 % / EPLUS+ 85 %, Satit 75 %, Triam Udom 80 %, A-Level 70 %. The
  earlier combined papers are replaced automatically on start (past results kept).
- **Nothing is ever deleted.** Database triggers copy every earlier version and every removed row into
  a permanent archive (the archive itself refuses changes). "Delete" in the back office now **archives**
  a person, enrolment, lesson, payment or request; **Settings → Archive & history** lists and restores
  them, and the **History** button on a record shows its earlier versions. "Erase all data" is gone,
  restoring a backup archives instead of removing, the consent log is kept, and the database copy from
  the 1st of each month is kept for good.
- **5 example learners** (with parents, 2 example teachers, enrolments, payments, a pending request and
  lessons placed from their weekly days and times) are added once on start, tagged with an amber
  **Example** label in lists, the enrolment page and the calendar.
- **Schedule PDF: full or remaining.** Each enrolment (back office and the parent / learner portal) prints
  the full schedule from the first lesson or only the remaining lessons from today, at any time.
- Home page shows all 8 free full tests; test pages, menus and reports use the new papers.

## 5.9 r1 — 30 Oct 2026, 15:44 (Bangkok)
- **M.1 and M.4 entrance papers are now English only** — 60 four-choice questions in six parts, 3 papers each:
  | Paper | A conv. | B vocab. | C grammar | D error | E cloze | F reading | Time |
  |---|---|---|---|---|---|---|---|
  | M.1 Suankularb (GATE + EP on one paper) | 8 | 10 | 12 | 6 | 8 | 16 | 60 min |
  | M.1 Satit Prasarnmit | 10 | 10 | 12 | 6 | 7 | 15 | 60 min |
  | M.4 Suankularb (GATE + EP on one paper) | 6 | 10 | 12 | 8 | 8 | 16 | 75 min |
  | M.4 Triam Udom Suksa (cloze, reading, error weighted) | 4 | 8 | 10 | 10 | 12 | 16 | 75 min |
  | M.4 top schools (general) | 8 | 10 | 12 | 8 | 8 | 14 | 75 min |
  Part mixes follow tutor summaries (schools do not publish papers). Difficulty rises from set 1 to set 3;
  answer positions are balanced; every question has what it measures and its topic.
- **Error identification:** four underlined parts in the sentence (`[[text]]`), choices kept in sentence order.
- **Results by part (A–F)** on screen, in score reports and PDFs; practice targets GATE 65 % / EP 80 %
  (Suankularb M.1 and M.4), Satit 70 %, Triam Udom 75 %, top schools 70 %.
- Test screens show part headings and part tabs; the public tests page, menus and home cards list the
  M.1 / M.4 English papers. The earlier multi-subject M.1 papers are replaced automatically on start
  (past results kept).

## 5.8 r1 — 30 Oct 2026, 13:24 (Bangkok)
- **All test sets rewritten — harder, longer, in each test's real style and full length.** Every set
  was checked by `tools/check_sets.py`; every maths and science answer was verified by script.
  - **SAT Reading and Writing:** 3 full tests of 54 questions (Module 1 + the harder Module 2,
    32 minutes each, cs 7 · ii 7 · sec 7 · eoi 6 per module), College Board style, real-test vocabulary,
    support/weaken, data-table and punctuation items.
  - **IELTS Academic:** 3 full tests — Reading 3 passages (~2,700 words, exactly 40 questions, 10–11
    question types per test) + Writing Task 1 and Task 2.
  - **Suankularb M.1 — GATE and English Program on one paper** (as the school does: EP applicants need a
    higher English score): 3 papers × 120 questions in 3 hours — Maths 40 (10 written answers), Science
    40 (5 written answers), English 20 (B1–B2, cloze, long reading), Thai 20.
  - **New: Satit Prasarnmit M.1 (Trilingual Plus+):** 3 papers × 185 questions — Maths 25 (5 in English),
    Science 50 (10 in English), Thai 60, English 50. Format from public tutor summaries.
  - **Every question says what it measures and what it is about** (`skill` and `topic`); results group
    by subject, topic and skill.
  - **Written answers (อัตนัย)** for M.1 papers: typed numbers/words, accepted in equivalent forms
    (13/28 = 26/56, "35 %" = 35).
  - Updated sets **replace their previous version automatically** on the next start (old items retired,
    past results kept); the removed EP-only sets are taken down.
- **Free tests page:** set 1 of every exam is free **in full**, with a large on-screen timer (SAT as two
  timed modules, IELTS Reading then Writing); sets 2–3 have samples. Larger, easier-to-read type and
  subject colours.
- **Results summary on screen** (public page and student portal): score, GATE/EP and Satit practice
  targets, by subject, by topic (weakest first), SAT by skill, IELTS by question type, and a table of every
  question — what it measures, its topic, your answer and the key — then explanations.
- **PDFs:** question paper, paper with answer key and results summary on the public page; in the portal
  every set has a "⬇ PDF" button for learners (student copy with notes column) and the score-report PDF
  now lists topics, targets and every question.
- **Student portal test screen:** larger type and choices, colourful header, big timer (h:mm:ss, red in
  the last minute), subject tabs and grouped question map for M.1 papers, full SAT sets run as two timed
  modules.
- **Menus grouped:** public top menu has dropdowns (Courses · Tests & admissions · About) with short
  descriptions; the back office has a "Tests & classes" group with all test pages together.
- Starter news updated for the new sets.

## 5.7 r2 — 30 Oct 2026, 12:36 (Bangkok)
- **Free practice tests on the public website — no sign-in** (`pages/tests.html`, menu "Free tests",
  and a new "Try SAT, IELTS and Suankularb M.1 questions now" section on the home page). Each of the 12
  ready-made sets has free sample questions: SAT 6, GATE/EP 10, IELTS a full Reading passage with every
  question type plus both Writing tasks. Answers are checked in the browser with explanations; the full
  timed sets stay in the student portal ("Sign in & take the full test").
- **News and tests now show even without the server** (opening `index.html` directly or plain static
  hosting): `assets/data/news.js` and `assets/data/tests.js`, built by `tools/build_public_data.py`.
- **Real photos on the news.** On the computer that runs the server, starter posts swap their drawn
  cover for a free-licence photo from Openverse (CC0, public domain, or CC BY / BY-SA with the credit on
  the card and under the article). Without internet the drawn covers stay.
- **Longer starter articles** (about 700–1,000 words in each language) and three new ones. Starter
  posts that staff have not edited are upgraded automatically; edited or deleted ones are left alone.
- Top menu: "Partners" moved to the menu drawer and footer to make room for "Free tests".

## 5.7 r1 — 30 Oct 2026, 12:06 (Bangkok)
- **Every page is in the menu; rights follow the user level.**
  - The back-office menu is grouped (Learning · Teaching · Administration · General). Pages a person
    cannot open show a lock; clicking one explains which level is needed. Typing the address also lands
    on that page.
  - **Settings → Menu & permissions** (admins): untick a box to take a page away from teachers,
    students or parents, and choose whether locked pages are shown at all. Rights can only be
    limited — a level never gets more than it was built for, and admins always keep every page.
  - The server enforces it for the online-test, item-bank, marking, question-set, live-class, PDF,
    blog and AI routes (`server/access.py`); core records keep their own server rules.
- **News slider on the home page**, right below the hero: the latest 8 posts as cards with cover
  pictures that move on every 5.5 seconds. Each card opens its article on the blog page; "All news" goes
  to the blog. It stops while the pointer or keyboard focus is on it, has previous / next / dots /
  pause, swipes on phones, and does not move by itself for people who ask for reduced motion.
- **Seven starter news posts** (both branches, Thai and English, with drawn covers): Suankularb M.1
  GATE/EP practice sets, the Digital SAT RW format, IELTS Reading question types, TCAS70 Round 1,
  Swift Student Challenge, using AI for homework, and live classes. Published once on first start;
  staff can edit, archive or delete them.
- **12 ready-made admission and practice test sets (3 per exam), all original:**
  - **SAT Reading and Writing** — 3 × one full 27-question module (cs 7 · ii 7 · sec 7 · eoi 6), 32 min,
    easier → harder from set 1 to set 3.
  - **IELTS Academic** — 3 × full Reading (3 passages, exactly 40 marks, 15 question types across the
    sets) + Writing Task 1 and Task 2; two sets each (Reading 60 min, Writing 60 min).
  - **Suankularb M.1 GATE Program** — 3 × 40 questions (Maths 15, Science 15, English 5, Thai 5), 90 min.
  - **Suankularb M.1 English Program (EPLUS+)** — 3 × 40 questions in English (English 20, Maths 10,
    Science 10), 90 min.
  - Loaded automatically on first start as approved bank items + published question sets, and shown
    to learners under **Online tests → Admission & practice test sets**. Each set can also run as a
    live class or print as student / teacher PDFs. **Item bank → Load ready-made sets** adds anything
    missing without overwriting edits. Every maths answer was checked by a script; `tools/check_sets.py`
    checks the format rules.
- **New exam type "M.1 entrance" (`m1`)**: four-choice questions with programme (GATE / EP) and
  subject, optional reading text / table / picture, explanations in Thai and English. Works in the bank
  editor, practice by subject, timed sets, the live class, PDFs, score reports and calibration.
- **Question sets** can now be opened to learners (timed, with their own minutes), hold up to three
  IELTS passages, hold IELTS Writing tasks, and hold M.1 questions.
- `DD_SEED=0` starts a server without the ready-made sets and starter news (used by the tests).

## 5.6 r1 — 30 Oct 2026, 10:52 (Bangkok)
- **IELTS Academic Reading now covers the real range of question types**, not only "one of four".
  - **Choice from a fixed set:** True/False/Not Given and Yes/No/Not Given.
  - **Multiple choice, one answer:** 3–5 options (A–C … A–E).
  - **Multiple choice, choose TWO or THREE letters:** from a longer list (A–E / A–G), worth one mark
    per correct letter. Choosing more letters than asked scores 0. Numbered as a range, e.g. 13–14.
  - **Lists longer than the questions:** matching headings (i, ii…), matching information (paragraph
    letters, added automatically), matching features and sentence endings.
  - **Summary completion from a box of words:** lettered list with at least 2 extra words.
  - **Completion with words from the passage:** sentence, summary, note, table and flow-chart
    completion, diagram labels and short answers. Word limits are checked, and the notes / table /
    flow-chart / summary text is shown with numbered gaps.
  - **Totals:** passage and test totals count marks; a full test is exactly 40 marks.
  - **Format checks:**
    - the official instruction wording ("Choose TWO letters", "NO MORE THAN TWO WORDS…") must match the settings
    - a word box needs extra words
    - note/table/flow-chart tasks need their text
  - **Supported everywhere:** the test player, the live class (both modes), the PDFs, the answer
    shuffle and the AI drafting instructions.
  - **Sample passage:** now includes a "Choose TWO letters" question.
- **Checked against the IELTS Academic summary (Oct 2026, `docs/IELTS-ACADEMIC-2026-TH.md`).**
  - **Reading band table:** 32–34 correct = 7.5 (was 33).
  - **Answer checking:**
    - numbers count whether written as figures or words
    - capitals don't matter
    - spelling and singular/plural must match
    - a hyphenated word counts as one word
  - **Matching rules:**
    - a heading or sentence ending can't be used twice
    - a paragraph or feature letter can be reused only when the instructions say "NB You may use any letter more than once"
    - there must be more endings than sentence beginnings
  - **Writing feedback follows the official guidance.** A short answer may not show enough for a high
    band, but there is no fixed deduction. Off-topic writing, notes or bullet points, copied text and
    memorised scripts are penalised. Task 1 needs an overview and no opinion.
  - **IELTS course info:** computer-delivered only from mid-2026 (some centres offer Writing on paper);
    results in about 3–5 days.
- **Checked against the Digital SAT Reading and Writing summary (Oct 2026, `docs/SAT-RW-2026.md`).**
  - **Already matched:**
    - 2 × 27 questions (25 scored + 2 unscored pretest), 32 minutes each
    - 4 choices, passages of 25–150 words
    - the domain blueprint (14/14/14/12 per test, inside the official ranges)
    - fixed domain order, easy → hard
    - answers locked once a module is submitted; no wrong-answer penalty
  - **Added Bluebook-style tools:** Highlights & Notes, Line Reader and Zoom, alongside Mark for Review,
    Option Eliminator, the question menu and the hideable timer. The same tools work in IELTS Reading.
  - **Graphs:** quantitative-evidence questions may use a bar or line graph image as well as a table.
  - **Results:**
    - the estimated RW score shows College Board's published percentile among SAT takers
      (600 → 72nd, 700 → 92nd, 800 → 99th)
    - the easier-module ceiling and the routing threshold are labelled as our unofficial estimates
      (College Board publishes neither) and can be adjusted in settings
  - **Error log:** after a test, learners tag each missed question (vocabulary gap, reasoning gap, grammar
    rule, misread, time, trap answer). A table by domain × cause shows what to drill first.
  - **AI drafting** builds wrong answers in the official distractor patterns (contradicts, unsupported,
    half of a two-part claim, wrong connector, real but wrong word sense) and follows the Standard English
    Conventions difficulty ladder.
  - **SAT course info:** Bluebook, 25 + 2 questions per module, 10-point steps; RW 700 ≈ 92nd percentile.
- **IELTS Writing:** tasks must carry the official instructions.
  - **Task 1:** "Summarise the information by selecting and reporting the main features…".
  - **Task 2:** "Give reasons for your answer and include any relevant examples…".
  - **Both:** "Write at least 150/250 words".
- **PDFs: clear disclaimer and legal rights.**
  - **Page 1:** a highlighted "Disclaimer & rights" box (practice material, not an official test;
    no affiliation; scores are estimates; © all rights reserved; traceable copy).
  - **Last page:** a full bilingual "Legal notice, licence and disclaimer", covering:
    - copyright and ownership (Thai Copyright Act B.E. 2537)
    - the licence granted
    - what is not allowed (including uploading to AI tools)
    - trademarks and independence
    - disclaimer of results and accuracy
    - tracking and verification
    - PDPA for score reports
    - permissions, contact and governing law
  - **Every page:** the footer states the rights and the verify link.
  - **Teacher copies:** marked confidential.
  - Have the wording reviewed by a Thai lawyer before relying on it.

## 5.5 r1 — 30 Oct 2026, 10:04 (Bangkok)
- **Question sets** (back office → Question sets; `server/qsets.py`).
  - **What a set is:** a named list of approved questions that records each question's version.
    Later edits in the bank do not change it.
  - **One set, three uses:**
    - **Student PDF:** a NOTES column beside every question, to hand out before class.
    - **Teacher PDF:** the answer key.
    - **Live class.**
    All three have the same questions in the same order with the same answer order.
- **Live class, two modes.**
  - **Teacher-led:** one question at a time.
  - **Self-paced:** learners work through the whole set on their own device, with an optional
    time limit. The teacher watches a live grid (learner × question, right/wrong, % correct per
    question; tap a column to see that question) and reveals all the answers at the end, then
    steps through them.
- **Separate share screen.** "Open the share screen" opens a window for Zoom or the projector.
  - **Share screen:** questions, join code and progress only. No learner names, and the key is
    never sent to it before reveal.
  - **Teacher panel:** keeps the key, every learner's answers and the grid.
- **Shuffled answer order, same questions.**
  - **What is shuffled:** SAT choices, IELTS multiple-choice options and the lists for matching
    headings, features and sentence endings (relabelled i, ii… / A, B…).
  - **What stays fixed:** True/False/Not Given, paragraph letters and completion answers, because
    their order is part of the task.
  - **When the order changes:**
    - every online test gets its own order
    - every quick live class gets its own order
    - a question set keeps one order for its PDFs and live class; "New answer order" makes a new
      version, and the PDF shows which version it is
  - Can be switched off in the item bank's settings.
- **Stricter format checks.**
  - **SAT:** explanations must not refer to letters (answers are shuffled); questions must end with "?".
  - **IELTS Reading:** completion and short-answer instructions must state the word limit, and it
    must match the set limit.
  - **IELTS Writing:** tasks must say "Write at least 150/250 words".
- **Scheduled item drafting** (Exam item bank → Settings & schedule).
  - **Schedule:** chosen days and hour.
  - **Amounts each time:** SAT questions per domain, IELTS passages and Writing tasks.
  - **Status:** everything arrives as a draft for a teacher to check and approve. Runs from the
    same timer URL as the blog.

## 5.4 r1 — 30 Oct 2026, 09:35 (Bangkok)
- **Live class** (back office → Live class; `admin/live.html`, `server/live.py`).
  - **Teacher screen:** for the projector. Shows a 6-letter join code, the same question on
    every screen, live answer bars, the roster of who has answered, and the controls
    Open / Close / Show answer / Next / End.
  - **Teacher options:** an optional timer per question, and "hide key" for the projector.
  - **Learners:** join from Online tests → "Join a live class". They see whether they were right,
    and the explanation, after the reveal; at the end they see their score.
  - **Content:** SAT questions or the questions of an IELTS Reading passage.
  - **How it runs:** screens poll every 1.5 s, which works on any WSGI host.
  - **Answer key:** sent only to the teacher until the reveal.
- **Audited PDFs** (back office → PDF documents; `server/exports.py`, `admin/js/audit-pdf.js`).
  - **Two kinds:** test papers made from approved items, with an optional teacher copy that has
    the answer key; and learner score reports, available from the results page.
  - **What every PDF carries:**
    - the logo
    - who created it and when, and who generated this copy and when (Bangkok time)
    - a verification code and QR code
    - usage instructions
    - the legal, copyright and trademark notice (plus a PDPA note on reports)
  - **On every page:** a footer with the code, date and page number, and a faint watermark of the code.
  - **What the server records:** the exact item versions used (so a re-download is identical) and
    every download. Admins can revoke a document.
  - **Public verify page** (`pages/verify.html`): shows whether a printed copy is genuine, with
    names partly masked and no questions.
- **Difficulty from real results** (Exam item bank → "Results & difficulty"; `server/calibrate.py`).
  - **Data used:** finished tests and live classes; staff previews are not counted.
  - **Per question:** p (share correct) and r (discrimination).
  - **Suggestions:** easy, medium or hard (SAT) and level 1–3 (IELTS passages), shown once
    there are enough answers (default 20).
  - **Flags:** very hard (check the key), too easy, weak discrimination.
  - **Applying:** apply one or all suggestions; each change becomes a new item version with the
    evidence in its note. Pretest items with enough data can be switched to scored.
- **Other:** backup, restore and erase include live classes, documents and their logs.
  Added `docs/LOCAL-TEST-TH.md`, a Thai checklist for testing everything on your own computer
  first. QR codes use qrcode-generator (MIT) in `admin/vendor`.

## 5.3 r1 — 30 Oct 2026, 09:10 (Bangkok)
- **News blog written with AI, checked by people** (`server/blog.py`, `pages/blog.html`, back office → News blog).
  - Two branches: **STEM, AI & SI technologies** (AI & SI, coding & Apple tech, STEM & innovation,
    research & competitions) and **Standard tests & higher education** (TCAS, SAT, IELTS & English,
    medicine, study abroad, scholarships). Categories are editable.
  - **Write with AI:** give a topic and scope. Or leave the topic empty and the AI picks a recent one.
    - Claude searches only the trusted sites of that branch and writes Thai + English versions in our tone.
    - Only sources the search really returned are kept.
    - The draft waits in "review".
  - **Automatic writer:** chosen days and hour, 1–3 posts each time, taking turns between categories.
    "Auto-publish" can be allowed per category, and only when every check passes.
  - **Cover images:**
    - a free-licence photo from Openverse (CC0, public domain, CC BY, CC BY-SA), with the credit shown under it
    - or an AI drawing (SVG, rebuilt from a safe allow-list)
    - or an upload
  - **Checks before publishing:**
    - both languages and a full text
    - at least one source for AI posts
    - no banned phrase
    - photo credit present
  - **Status flow:** idea → drafting → review → scheduled/published → archived/rejected, with history and audit.
  - **Public pages:** a "News" link in the menu, the blog page with branch tabs and category chips,
    an article page (sources, AI label, "check the official site" note), and latest-news cards on the
    home and admissions pages.
- **Online tests: SAT Reading & Writing, IELTS Academic Reading and Writing** (`server/exams.py`,
  back office → Online tests / Exam item bank / Writing marking, full-screen `admin/exam.html`).
  - **SAT R&W full test:** 2 adaptive modules × 27 questions × 32 minutes.
    - Domain order and easy→hard inside each skill group.
    - Up to 2 unscored pretest items per module.
    - Module 2 is harder or easier depending on module 1.
    - Answers can change only inside the current module.
    - Mark for review, answer eliminator, question navigator, "check your work".
    - Score estimate 200–800, with the easier-route ceiling.
  - **IELTS Reading full test:** 3 passages, exactly 40 questions, 2,150–2,750 words, 60 minutes.
    - All official question types.
    - Spelling and word limits are checked.
    - Band estimate from the 40 answers.
  - **IELTS Writing full test:** Task 1 (150+) and Task 2 (250+) in 60 minutes.
    - Live word count, no spell-check.
    - AI suggests a band per criterion; a teacher confirms it.
    - Task 2 counts twice as much as Task 1.
  - **Practice modes:** SAT by topic, one reading passage, one writing task.
  - **Timing and data:** time is kept by the server and answers save automatically. Answer keys
    reach the browser only after the end. Every attempt keeps a snapshot of its items.
  - **Item bank:**
    - statuses draft → review → approved → retired, every version kept
    - checks follow the real format
    - an "original content" confirmation is needed to approve
    - AI drafts items, teachers approve
    - readiness meter
    - 11 original sample items
  - **Results:** parents see their children's results; teachers see their students'.
- **AI settings** (back office): model, effort, monthly job and dollar limits, prices, and a log of
  every call with tokens, searches and cost.
  - The API key stays in the server environment (`ANTHROPIC_API_KEY`).
  - Refused requests fall back to Anthropic's recommended model.
- Backups and restore include blog posts, exam items, attempts and their settings.
  "Erase all" clears them too. Pop-ups can also target the News page.
- `docs/PLAN-AI-BLOG-SAT-IELTS.md` and `server/DEPLOY.md` (AI set-up) updated.

## 5.2 r1 — 30 Oct 2026, 06:54 (Bangkok)
- **"Minimum score or winning score?"** (Admissions page), in our own words:
  - the three ways scores are used: entry ticket, ranking score, whole-person review
  - how to read an admission announcement
  - how each system uses scores: Thai international programmes, TCAS Round 3, UK, US,
    Singapore
  - a table of published minimums vs. our target scores, and our rule of thumb
- Every test-prep course summary now says that a minimum lets you apply but does not
  guarantee a place. New FAQ on "IELTS 6.5 — does everyone with 6.5 get in?".
- `server/DEPLOY.md`: PythonAnywhere 2026 plans:
  - the Developer plan is about $10
  - new free accounts have no scheduled tasks or MySQL
  - this app is a WSGI app, so it does not depend on the ASGI beta
- `docs/TECH-REVIEW-2026-10.md`: review of the React/Next.js/Vercel vs. Django/PythonAnywhere advice.

## 5.1 r1 — 30 Oct 2026, 06:13 (Bangkok)
- **Test prep by category** (Admissions page, `assets/data/prep.js`), six categories as briefed:
  - **International High School Equivalency:** GED, IGCSE, A-Level (Cambridge/Edexcel), IB
  - **University Admission Requirements:** SAT, ACT, CU-ATS, CU-AAT, MUIC entrance, IELTS,
    TOEFL, Duolingo, CU-TEP, TU-GET
  - **International Demonstration Schools:** MUIDS, SPIP, KMIDS
  - **Medical Prep:** TBAT, UCAT, AKAT, TPAT1, IELTS, CU-AAT, Portfolio & MMI
  - **Engineering / Science:** SAT, ACT, CU-ATS, IELTS, TGAT·TPAT3, A-Level (TCAS),
    TMUA·ESAT, COMPAS·POSN
  - **Others:** Art & Design, ASEAN Scholarship, AFS, General English/Maths, TOEIC, Interview
  - Each item opens its course summary, or the contact form when there is no fixed course.
- **Everything is stored in the database with a status.**
  - **Courses:**
    - status Open / Closed for now / Cancelled
    - Shown or Hidden on the website
    - only open courses can take new enrolments
    - the website shows badges, a waiting-list note in the summary, and hides hidden courses
  - **Test-prep catalogue** (back office → Website content): categories and items with
    status and shown/hidden; add, edit, reorder, delete; reset to the built-in content.
  - **University finder** (back office → Website content → University finder): add any
    university or programme, edit, hide or delete. The website states that the list is a
    sample of popular programmes, not the full list.
  - Public `GET /api/catalog` sends only what is shown. Hidden entries never leave the
    server, and links are checked. Writes are admin only, and everything is included in
    backup and restore.
- `config.js` `live` switch for hosting without the server; the checker loads `prep.js`.

## 5.0 r1 — 30 Oct 2026, 05:58 (Bangkok)
- **One path, two strengths.** STEM & AI and test prep are shown as one plan:
  core academics → STEM & AI → tests & competitions → university. This appears on the home
  page and the Admissions page (`D.journey`).
- **New group: Core Academics — Maths · Physics · English** (intensive, level by level):
  - MTH130, PHY130, ENG130 for M.1–M.3
  - MTH230, PHY230, ENG230 for M.4–M.6, aimed at A-Level Maths 1 and Physics, SAT/CU-AAT,
    TPAT3, TBAT, TGAT1 and the IELTS/SAT bridge
- **New test courses**, each with test facts (where it is used, round, validity, scores):
  - TGT220 TGAT & TPAT3
  - ALV240 A-Level intensive
  - TPT310 TPAT1 (กสพท) & MMI
  - UCT300 UCAT, for Ramathibodi Portfolio, CICM and UK/ANZ medicine
  - UKT320 TMUA & ESAT for Cambridge, Imperial and Oxford
- **University & test finder** on the Admissions page:
  - 7 fields × Thai track / international programmes / abroad
  - Thai programmes: Chula, Mahidol (Ramathibodi, MUIC, pharmacy), Thammasat (CICM, BBA,
    SIIT), KMITL, KMUTT, Chiang Mai, Chulabhorn Royal Academy (PSCM), Phramongkutklao, the
    กสพท route, CU-MEDi (graduate entry)
  - Abroad: the USA, UK, Australia and Singapore
  - Each card shows the tests, key requirements, the courses that prepare for them, and a
    source link
- **TCAS in brief:** the 4 rounds and TGAT, TPAT1–5 and A-Level, with the TCAS70 dates.
- The Admissions page is reorganised: path → finder → TCAS → test details → TBAT → all branch
  courses grouped by goal → computing exams → portfolio → method → timeline → FAQ. The old goal
  chooser is replaced by the finder, and two FAQs are added.
- `tools/check_catalogue.js` also loads `pathways.js`: 79 courses, 11 tracks, 7 groups and
  298 course references are checked.

## 4.9 r1 — 29 Oct 2026, 21:34 (Bangkok)
- **Pop-up promotions on the public website** (`assets/js/popup.js`):
  - Shows image, title, text and a button in Thai/English.
  - Appears only after the visitor has answered the cookie bar, so the two never stack.
  - At most one per visit; never on the privacy page.
  - Esc, ✕ or a click outside closes it. Respects reduced motion and works on phones.
- **Back office → Pop-ups** (`admin/js/popups.js`, admin only):
  - Create, edit, duplicate, preview and delete pop-ups, with a picture upload that is resized
    in the browser.
  - A **global on/off switch** plus a switch per pop-up.
  - **Scheduling:**
    - start and end date/time (Bangkok)
    - weekdays
    - a daily time window, which may cross midnight
  - Settings per pop-up:
    - pages: all, or chosen pages
    - frequency: every visit / once a day / only once
    - delay
    - priority
  - Each pop-up shows its live status: showing now · scheduled · outside its days/hours ·
    ended · off.
- **Server** (`server/popups.py`):
  - Validates every pop-up: links (no `javascript:`), images (PNG/JPEG/WebP or https),
    times, at most 50 pop-ups.
  - Decides what is live. `GET /api/popups?page=` is public and returns only display fields.
  - `GET/POST /api/popups-admin` is for admins.
  - Pop-ups are included in backup and restore, and re-checked on restore.
- Form fields for the whole back office: image upload and multi-choice checkboxes.
- Cookie policy table lists `dd-promo-…`. Without preference consent it lasts only until the
  tab closes.

## 4.8 r1 — 29 Oct 2026, 21:13 (Bangkok)
- **Short course summary on click:**
  - Each summary has the course in one line, a few key facts and a short list of what you
    will learn.
  - Key facts: **approximate length as a range** (hours and weeks; it depends on level and
    pace), level and starting point, and how you can study.
  - Then what you'll be able to do and the final project.
  - A **"Want the details? Contact our staff."** box links to the contact form and email,
    plus phone and LINE once they are set in `assets/js/config.js` → `contact`.
- **Standard-test courses** also show "About the test", checked October 2026:
  - what the test measures and its format
  - a table of **where you can use it** (university · faculty/programme · admission round),
    e.g. TBAT → Chula Medicine and Dentistry and Khon Kaen Medicine, TCAS70 Round 1 Portfolio
  - **how long the result lasts**
  - **which score for which target**, e.g. IELTS 6.0–7.5 for TU/Chula BBA, Melbourne and the
    UK; SAT/CU-AAT minimums for Chula ISE, BBA and BBTECH; TBAT/CU-AAT for Chula Dentistry;
    COMPAS pass and AWARD rules; POSN camps and quotas
  - each with a note to ask our staff for the current announcement, and the official site
- **Essential foundations** (PY101, AI100, MTH110, DSA210, WEB101, SQL120, GIT110, SCR090) are
  shown right after the new-era picks.
- **Programs page simplified** from 11 sections to 6:
  - hero → catalogue → how we teach → study modes → plan builder → FAQ
  - the catalogue overview is now a compact directory of all courses by group, not 18 big
    cards; the format filter is removed
  - COMPAS/HKICO exams and the exam method moved to the Admissions page; domain paths moved
    to the Research page
- Fix: switching theme during a page change no longer throws an unhandled error.
- `tools/check_catalogue.js` also checks that every test-prep course has complete test
  information.

## 4.7 r1 — 29 Oct 2026, 20:38 (Bangkok)
- **Cookie consent bar (PDPA):**
  - A full-width bar at the bottom of the screen with a clear explanation, a link to the
    cookie policy, and **Cookie Settings · Reject All · Accept All**. Reject All and Accept All
    look identical, so refusing is as easy as agreeing.
  - Nothing is pre-selected, and the site stays usable behind the bar (no cookie wall).
  - Shown at the **start of every visit, on whichever page the visitor lands**, with the
    current choice. It is not asked again on later pages of the same visit.
  - The settings dialog also has Reject All / Accept All / Save my choices. Withdrawal is
    always available from "Cookies" in the footer.
- **Proof of consent:**
  - Every choice is logged on the server (`POST /api/consent`, table `consent_log`): a random
    reference, the time, the policy version and the choices. No name, email or IP address.
  - Records are deleted after 3 years.
  - Admins can download the log as CSV in Settings → Cookie consent records. "Erase all
    data" clears it.
- Consent policy version is now 5, so everyone is asked again. The privacy page and cookie
  table are updated.

## 4.6 r2 — 29 Oct 2026, 20:22 (Bangkok)
- **Always the current version in the browser.**
  - Every stylesheet and script link carries `?v=<version>`, so browsers cannot keep showing an
    older release from cache.
  - `tools/set_version.py "x.y rN"` updates VERSION, the footer and all links in one step.
- **Start-up fixes.**
  - `start.sh` / `start.bat` used to open the browser before the server started. If an older
    DeepDistrict was still running on port 8000, the browser showed that old site.
  - Now the server opens the browser itself, once it is listening.
  - If 8000 is busy, it says so and uses the next free port (8001, …).
  - On Windows a second server can no longer share the same port.
  - The start-up message and `/api/status` show the version.

## 4.6 r1 — 29 Oct 2026, 19:58 (Bangkok)
- **Course groups** above tracks, used in the catalogue, the home page and the back office:
  - Foundation Programming
  - Software & App Development
  - AI & Data Science
  - Hardware, Robotics & Edge AI
  - Research & Innovation
  - Standard Tests & Admissions
- **12 new-era picks**, shown first on the home page and in the catalogue (★ filter):
  - Vibe Coding (ACE110), AI agents for code (ACE220)
  - STEM AI on Raspberry Pi 5 (EDG220), frontier AI agents (SI410)
  - Swift & SwiftUI Playgrounds (SWF110), Swift Student Challenge (SSC250)
  - Apple Intelligence & on-device AI (IOS340), Apple Vision Pro & visionOS (VOS350)
  - Innovation Lab (INNO), competitions (RES330)
  - POSN computer olympiad (EXM230), COMPAS-PY1 (EXM210)
- **11 new courses** and a new track, "Cloud, Security & DevOps":
  - SCR090 Scratch & creative coding, CP230 competitive programming
  - SQL120 databases & SQL, GEN120 generative AI for students, RL340 reinforcement learning
  - SEC220 cybersecurity & CTF, CLD230 cloud/Linux/DevOps
  - INN120 design thinking, ENT230 tech entrepreneurship
  - EXM230 POSN (สอวน.) prep, VOS350 Apple Vision Pro & visionOS
- **Updated courses**:
  - ACE110 is now "Vibe Coding: Build Real Apps with AI"
  - SWF110 is now "Swift & SwiftUI Playgrounds"
  - IOS340 now covers Apple's Foundation Models framework, the Vision framework and Core ML
  - the Apple track covers Apple Intelligence and visionOS
  - the plan builder suggests the new courses
- **Catalogue**:
  - The overview groups the courses: the picks first, then each group.
  - Group chips lead to that group's track chips.
  - Links such as `?group=` and `?track=` select the right group.
- **Back office**:
  - The Courses page shows one table per group.
  - Course drop-downs are grouped.
  - Custom courses have a "Group" field, saved in the database (records without one show
    under "Other / custom").
- `tools/check_catalogue.js` checks every course, track, group and course-code reference.

## 4.5 r1 — 29 Oct 2026, 19:32 (Bangkok)
- New branch **DeepDistrict Admissions** (`pages/admissions.html`): preparation for IELTS
  Academic, Digital SAT Math, Digital SAT Reading & Writing (EBRW), **TBAT**, CU-AAT Math and
  CU-AAT Verbal, plus an admissions portfolio, personal statement and interview course.
  - Test explorer: format, timing, scoring, key facts, official links, and the date the facts
    were checked.
  - "Where are you applying?" chooser: Thai international programmes, Thai international
    medicine & health, UK/Europe/Australia, US.
  - A note that the BMAT was discontinued and replaced by the TBAT, the portfolio building
    blocks, a 6-step method, an M.4–M.6 timeline and an FAQ.
  - A prominent **"rules change fast, ask us for the latest update"** notice, also shown in
    every course dialog in this branch.
  - New track and 7 courses (IEL200, SAT210, SAT220, TBT300, AAT210, AAT220, PFL200), also
    available for enrolments in the back office.
  - New contact topic "Admissions & test prep"; the request is pre-filled with the chosen goal
    and courses.
- **Cookie consent (PDPA)**:
  - The home page asks on every visit (once per browser session) and shows the current choice.
  - "No thanks" and "OK" now look the same; nothing is pre-selected.
  - Policy version raised to 4, so everyone is asked again.
  - Cookie policy updated: the session flag, free choice, withdrawal, and children under 10.
- Header: the menu collapses below 1300 px and the header button shows from 1640 px, so the
  navigation never overflows.

## 4.4 r1 — 29 Oct 2026, 18:27 (Bangkok)
- **Notifications** in the app (bell + inbox), by **email** and by **LINE Official Account**
  (free plan): enrolment & schedule, receipt, new request (admins), request decided, lesson
  moved/cancelled, lesson completed with hours left, reminder the day before, hours running low.
- Personal settings: topics, channels, Thai/English. **Connect LINE** with a 6-digit code; the
  LINE chat answers "schedule" and "hours" for free.
- Admin: topics on/off, reminder time, monthly LINE limit with usage meter (several messages to
  one person are grouped into one push), LINE setup, test message, sent log, a timer link for
  hosts without background jobs.
- **Installable app (PWA)** for Android and iPhone: manifest, app icons, offline app shell,
  bottom tab bar on phones. No app store needed.
- New transparent **horizon logo** (`logo-horizon*.png`) for dark and light backgrounds.
- Plan for posting news from the portal: `docs/NEWS-POSTING-PLAN.md`.

## 4.3 r1 — 29 Oct 2026, 16:18 (Bangkok)
- Enrolment form with **regular days & times per day** (different time/room each day) that
  creates all lessons automatically until the hours are used, records a payment, and opens an
  **enrolment confirmation** (schedule + fees + receipts).
- **Clash detection** (same teacher, learner or room) with a confirm-or-go-back pop-up on every
  create / edit / move / generate / approve.
- Calendar **week time-grid**: colour per teacher, overlapping lessons side by side with
  start–end, course, learner, teacher, mode and room; red outline for same-teacher overlaps;
  teachers see other teachers' slots without learner details.
- **Requests approved by DeepDistrict** (admins; optional for teachers); new **time off**
  request with postpone/cancel; stored result shown to parents; requests report.
- **Documents with logo + official stamp**: receipt (Thai/English amount in words, numbered),
  learning schedule, enrolment confirmation, reports, search results.
- **Email** documents as PDF/PNG via SMTP (Settings → Email), with share/mail-app fallback.
- **Search** across lessons, enrolments, people, payments and requests with export.
- Fix: changes made while a previous save was still running could be skipped; screens now also
  refresh when moving between pages.

## 4.2 r1 — 29 Oct 2026, 15:41 (Bangkok)
- **Server** (`server/app.py`, Python standard library + SQLite): sign-in for admins, teachers,
  students and parents; role-based data access enforced on the server; HttpOnly session cookie,
  PBKDF2 passwords, login throttling, CSRF header; daily database backups; backup/restore API;
  WSGI entry point for free hosting (PythonAnywhere). `start.sh` / `start.bat` now start it.
- **Hours** shown everywhere as Total · Learned · Remaining · Booked · To schedule, with a
  two-part progress bar and a "hours without a lesson" alert.
- **Move / reschedule lessons**: original kept as "Moved", new lesson linked; a shorter lesson's
  missing hours can go to the next regular lesson, a make-up lesson, or stay "to schedule".
- **Change requests** from students and parents; teachers/admins approve (move form pre-filled)
  or decline with a reply.
- **Learner / parent portal** ("My learning"): hours, next lessons, recently learned, fees,
  reports as PDF/PNG, requests, calendar.
- Reports include "Still to book" and "Schedule changes".
- Demo data reproduces the Monday→Tuesday (1 h) case.

## 4.1 r2 — 29 Oct 2026, 14:15 (Bangkok)
- No fixed course hours on the public site: cards show the track, the course overview says
  "Length: tailored to you", the plan builder shows levels, the fees FAQ and the curriculum
  document no longer list hours. Default hours stay in the back office for building packages.

## 4.1 r1 — 29 Oct 2026, 14:09 (Bangkok)
- **Back office** (`admin/`): staff sign-in with roles (admin, teacher), people, enrolments with
  hours purchased / used / left / booked, lessons log with what was learned, weekly scheduling,
  payments and balances, course prices and availability, dashboard alerts, month/week/list
  calendar with `.ics` export, learner reports exported as PDF, PNG, TXT, CSV or print, backup
  export/import, Thai/English, light/dark.
- Course catalogue simplified: one row of track chips, one filter line (search + level + format),
  cleaner cards, first 12 courses with "Show all", and a one-screen course overview.
- Consent made friendly: a small card with one sentence and two buttons; settings list only what
  is used. Contact form needs a single consent tick.
- Privacy notice: learner records section. Footer: Staff link.

## 4.0 r1 — 28 Oct 2026, 20:39 (Bangkok)
- New palette "Sapphire & Saffron" (sapphire/indigo, aqua, saffron-gold accent) for both themes.
- Light/dark fixed: header button flips light ↔ dark; footer offers System / Light / Dark; former
  always-dark sections now follow the theme.
- Fonts self-hosted (Inter, Sora, Michroma, IBM Plex Sans Thai, Anuphan — SIL OFL); Google Fonts removed.
- Footer redesigned: one CTA strip, brand + three link columns, single bottom bar with version,
  collapsible trademark notice.
- SI explained simply: plain-words steps, "Isn't today's AI enough?", why start now.
- 16 new courses (50 total) and 2 new tracks: Git, React & Next.js, Swift Playgrounds, shipping
  apps for iPhone/iPad/Mac, Raspberry Pi 5 AI HAT+, Arduino UNO Q & VENTUNO Q, Jetson Orin Nano
  generative AI, NVIDIA RAPIDS / NIM & NeMo / Isaac, AI Co-Engineering I–III, COMPAS-PY1,
  COMPAS-CPP1 and HKICO prep.
- Exam & olympiad section with TCAS70 portfolio information and the Plan · Edge · Trace · Test method.
- Six future skills (STEM page); STEM + SI research projects by field (Research and Innovation pages).
- Course outlines marked as indicative and adapted per learner.
- Regeneron ISEF removed from venues; COMPAS and HKICO added.
- Contact form can send to a configured endpoint with email-app fallback; privacy notice v3.
- Neural animation on every page hero; new original exam illustration.

## 3.x — earlier
- SI-first rewrite, personalised courses, PDPA consent, Thai/English, light/dark.
